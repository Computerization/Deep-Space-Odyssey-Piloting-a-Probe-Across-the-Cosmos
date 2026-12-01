import * as THREE from '../vendor/three/three.core.js';
import {BODY_DATA} from './mission.js';
import {encounterContext} from './encounter-context.js';
import {GM,encounterGravity} from './propulsion.js';

// This is a flyby experience. Keep close passes above the reference surface
// and within useful image coverage; these are exploration limits, not terrain.
export const CLOSE_PASS={earth:1.15,moon:1.22,io:1.22,jupiter:1.45,saturn:1.6,titan:1.015};

// Synchronous integration scratch; no temporary vector escapes a substep.
export const EXPLORATION_SPIN_RATE=24;
const inputVector=new THREE.Vector3(),turnVector=new THREE.Vector3(),relativeVector=new THREE.Vector3(),oldRadial=new THREE.Vector3();
const tangentRight=new THREE.Vector3(),tangentUp=new THREE.Vector3();
const rotation=new THREE.Quaternion(),gravityVector=new THREE.Vector3();
// Acceleration in the fixed encounter frame. Other bodies contribute their
// differential pull at the frame origin, avoiding a fictitious bulk fall of
// a planet that the historical scene deliberately holds fixed. km/s².
export function localGravity(position,centres,region,out){
 return encounterGravity(position,centres,region.body,out);
}
// Assisted attitude control, in real seconds (never fast-coast time). The
// integral of a released pad rate is omega * PAD_GLIDE_SECONDS radians.
export const PAD_GLIDE_SECONDS=.22;
const PAD_DRIVE=9,PAD_COUNTER=20,PAD_BRAKE=25,DIRECT_RESPONSE=38;
function turnAxis(game,axis,bit,target,dt,sample){
 let speed=game.angular[axis];if(!target&&!speed)return 0;
 // Keep the last actual steering source for this axis across release. A
 // throttle press or a UI modality change must not change rotational drag.
 if(target)game.padTurn=(game.padTurn&~bit)|(sample.padTurn&bit);
 const pad=game.padTurn&bit;
 let response=pad?(target?PAD_DRIVE:sample.brake?PAD_BRAKE:1/PAD_GLIDE_SECONDS):DIRECT_RESPONSE;
 let angle=0;
 if(pad&&target*speed<0){
  // Counter-steering arrests the old spin first. Split at zero so even a
  // long frame starts the opposite turn with the normal spool-up response.
  const stop=Math.log1p(-speed/target)/PAD_COUNTER;
  if(stop<dt){angle=target*stop+speed/PAD_COUNTER;speed=0;dt-=stop;}
  else response=PAD_COUNTER;
 }
 const delta=(target-speed)*-Math.expm1(-response*dt);
 game.angular[axis]=speed+delta;
 // Drop the sub-pixel tail (under .002 degrees left at the ordinary lens).
 if(!target&&Math.abs(game.angular[axis])<(pad ? .0001 : 1e-12))game.angular[axis]=0;
 return angle+target*dt-delta/response;
}
export function stepAttitude(game,sample,dt){
 game.elapsed+=dt;game.chapterTime+=dt;game.idle+=dt;
 turnAttitude(game,sample,dt);
}
// Also used by the pilot during a time-compressed passage, on real seconds.
export function turnAttitude(game,sample,dt){
 const scale=game.precision?.35:1,inv=dt>0?scale/dt:0;
 const turn=turnVector.set(turnAxis(game,'x',1,sample.pitch*inv,dt,sample),turnAxis(game,'y',2,sample.yaw*inv,dt,sample),turnAxis(game,'z',4,sample.roll*scale,dt,sample));
 game.stable=game.angular.length()<.13?game.stable+dt:0;
 const angle=turn.length();
 if(angle>1e-14){
  rotation.setFromAxisAngle(turn.multiplyScalar(1/angle),angle);
  if(game.freeLook)game.look.multiply(rotation).normalize();else game.player.quaternion.multiply(rotation).normalize();
 }
}
// An authored starting state, never a capture rule. Restoring, looking at a
// body, releasing thrust or crossing a distance threshold never calls this.
export function seedEncounterCoast(game,world){
 const {body}=encounterContext(game),mu=GM[body],p=game.player,c=world.bodyPositions[body];if(!mu||!c)return;
 const radial=relativeVector.copy(p.position).sub(c),r=radial.length();if(!r)return;radial.divideScalar(r);
 const tangent=inputVector.set(1,0,0).applyQuaternion(p.quaternion);tangent.addScaledVector(radial,-radial.dot(tangent));
 if(tangent.lengthSq()<1e-12)tangent.set(0,1,0).applyQuaternion(p.quaternion).cross(radial);
 p.velocity.copy(tangent.normalize()).multiplyScalar(Math.sqrt(mu/r));
}
export function initialiseEncounter(game,world){
 game.player.velocity.set(0,0,0);game.referenceVelocity=new THREE.Vector3();
 game.fuel=104;game.localSeconds=0;game.spinTime=0;game.moonTime=0;game.thrustAcceleration=0;game.thrustFeedback=null;
 game.recoveryBrake=false;game.coastTimeBlocked=false;game.coastPress=undefined;game.drive=new THREE.Vector3();game.cruise=1;game.brakeBlend=0;
 game.boundaryPaused=false;game.proximityLimited=false;game.assisted=true;
}
export function stepManualFlight(game,world,sample,dt,spinMode='exploration'){
 const region=encounterContext(game).region;
 // Bounded substeps keep acceleration and near-surface handling consistent
 // when rendering is expensive. Long interruptions never teleport the player.
 const duration=Math.max(0,Math.min(dt,.1)),steps=Math.max(1,Math.ceil(duration*120));
 const controls={...sample,pitch:sample.pitch/steps,yaw:sample.yaw/steps};
 for(let i=0;i<steps;i++)advanceManualFlight(game,world,controls,duration/steps,region,spinMode);
}
// Hold-to-observe only. There is no capture manoeuvre, extra acceleration or
// camera command here: at 120x each <=1/120 s control tick integrates <=1 s
// of the same free trajectory. Never fast-forward through an exploration limit.
const COAST_RATE=120;
function safeToSkip(p,world,region,seconds){
 const travel=p.velocity.length()*seconds+.05*seconds*seconds+.01; // km; conservative acceleration allowance
 if(p.position.distanceTo(world.bodyPositions[region.body])+travel>=region.radius)return false;
 return region.worlds.every(id=>p.position.distanceTo(world.bodyPositions[id])-travel>BODY_DATA[id].radius*(CLOSE_PASS[id]||1.025));
}
function advanceManualFlight(game,world,sample,frameDt,region,spinMode){
 const p=game.player;
 stepAttitude(game,sample,frameDt);
 // A quick release and re-press may occur entirely between rendered frames.
 if(game.coastPress!==sample.coastPress){game.coastTimeBlocked=false;game.coastPress=sample.coastPress;}
 if(!sample.coastTime)game.coastTimeBlocked=false;
 else if(game.timePaused||sample.thrust||sample.vertical||sample.lateral||sample.brake||sample.pitch||sample.yaw||sample.roll||sample.observe)game.coastTimeBlocked=true;
 const requested=sample.coastTime&&!game.coastTimeBlocked&&region.worlds.length>0;
 if(requested&&!safeToSkip(p,world,region,frameDt*COAST_RATE))game.coastTimeBlocked=true;
 game.actualRate=game.timePaused?0:requested&&!game.coastTimeBlocked?COAST_RATE:1;
 const dt=frameDt*game.actualRate;game.timeHeld=!game.actualRate;
 game.timeLimited=false;game.boundaryPaused=false;game.proximityLimited=false;
 game.thrust=Math.min(1,Math.hypot(sample.thrust,sample.vertical,sample.lateral));
 if(!game.actualRate)return;
 const worlds=region.worlds;let nearest=null,gap=Infinity;
 for(const id of worlds){const d=p.position.distanceTo(world.bodyPositions[id])-BODY_DATA[id].radius;if(d<gap){gap=d;nearest=id;}}
 const radius=BODY_DATA[nearest]?.radius||1000000;
 const clearance=Math.max(radius*.025,nearest?gap:1000000);
 game.cruise+=((sample.boost?3:1)-game.cruise)*(1-Math.exp(-frameDt*8));
 // Sublinear scaling makes a giant take longer to traverse than a moon.
 // Shift remains a deliberate faster cruise; local flight is still assisted.
 const scale=.72*Math.min(1.35,Math.sqrt(BODY_DATA.earth.radius/radius));
 const speed=(worlds.length ? .60:1)*scale*Math.min(80000,Math.max(radius*.025,clearance*.32))*(game.precision?.25:1)*game.cruise;
 game.boosting=!!sample.boost&&game.thrust>0;
 const camera=rotation.copy(p.quaternion).multiply(game.look);
 const demand=inputVector.set(sample.lateral,sample.vertical,-sample.thrust);
 if(demand.lengthSq()>1)demand.normalize();
 // Ease thrust changes in the control frame. Release stops propulsion at once;
 // the existing velocity remains, with no invisible damping of a coast.
 if(game.thrust&&!sample.brake)game.drive.lerp(demand,1-Math.exp(-dt*7));else game.drive.set(0,0,0);
 const anchor=game.tracking&&world.bodyPositions[game.tracking];
 if(anchor){
  // Orbit assist owns a radial W/S axis. A/D and R/F must remain tangent
  // even while the displayed chase frame catches up with the probe attitude.
  const normal=oldRadial.copy(p.position).sub(anchor).normalize();
  const attitude=world.camera?.quaternion||camera;
  tangentRight.set(1,0,0).applyQuaternion(attitude).projectOnPlane(normal);
  if(tangentRight.lengthSq()<1e-8)tangentRight.set(0,1,0).applyQuaternion(attitude).cross(normal);
  tangentRight.normalize();tangentUp.crossVectors(normal,tangentRight);
  demand.copy(tangentRight).multiplyScalar(game.drive.x).addScaledVector(tangentUp,game.drive.y).addScaledVector(normal,game.drive.z);
 }else demand.copy(game.drive).applyQuaternion(camera);
 // Thrust changes momentum; letting go leaves a coast. The local exploration
 // speed envelope is assisted, while Space supplies an explicit braking force.
 const acceleration=speed*(worlds.length ? .34:.64);game.braking=!!sample.brake;
 // Real gravitational acceleration per simulation second, independent of
 // the deliberately assisted engine. Braking actively counters the drift.
 p.velocity.addScaledVector(localGravity(p.position,world.bodyPositions,region,gravityVector),dt*.5);
 game.brakeBlend=sample.brake?1-(1-game.brakeBlend)*Math.exp(-dt*18):0;
 if(sample.brake){
  const current=p.velocity.length(),deceleration=Math.min(Math.max(speed*.9,current*2.4),current*8)*game.brakeBlend;
  const remaining=current<.05?0:Math.max(0,current-deceleration*dt);
  if(current)p.velocity.multiplyScalar(remaining/current);
 }else if(game.thrust){
  const impulse=acceleration*dt;
  // Spend extra counter-thrust only against the opposing velocity component.
  // A sideways correction leaves perpendicular momentum alone.
  const opposition=Math.max(0,-p.velocity.dot(demand)/Math.max(demand.lengthSq(),1e-8));
  p.velocity.addScaledVector(demand,impulse+Math.min(impulse,opposition));
  const magnitude=p.velocity.length();
  if(magnitude>speed)p.velocity.multiplyScalar((speed+(magnitude-speed)*Math.exp(-dt*1.8))/magnitude);
 }
 // Ease the inward component before the close-pass boundary. Sideways and
 // outward control remain available, with no abrupt freeze on arrival.
 for(const id of worlds){
  const relative=relativeVector.copy(p.position).sub(world.bodyPositions[id]),range=relative.length(),minimum=BODY_DATA[id].radius*(CLOSE_PASS[id]||1.025);
  relative.normalize();const inward=-p.velocity.dot(relative),gap=Math.max(0,range-minimum);
  if(inward>0&&gap<BODY_DATA[id].radius*.25){const safe=Math.min(Math.sqrt(2*acceleration*gap),gap*2);if(inward>safe){p.velocity.addScaledVector(relative,(inward-safe)*(1-Math.exp(-dt*12)));if(game.thrust)game.proximityLimited=true;}}
 }
 // Anticipate the outer edge as well. Remove only outward velocity; a
 // tangential coast and the first inward correction stay available.
 const outwardRadial=relativeVector.copy(p.position).sub(world.bodyPositions[region.body]),r=outwardRadial.length();
 if(r>region.radius*.9){outwardRadial.normalize();const outward=p.velocity.dot(outwardRadial),safe=Math.max(0,region.radius-r)*2;
  if(outward>safe)p.velocity.addScaledVector(outwardRadial,(safe-outward)*-Math.expm1(-dt*12));}
 // Kick-drift-kick (velocity Verlet). Following a target is camera-only.
 p.position.addScaledVector(p.velocity,dt);
 p.velocity.addScaledVector(localGravity(p.position,world.bodyPositions,region,gravityVector),dt*.5);
 if(sample.brake&&p.velocity.lengthSq()<.05**2)p.velocity.set(0,0,0);
 // A soft surface boundary slides motion along the globe. It never freezes
 // the session or forces a rewind; the player can immediately fly away.
 for(const id of worlds){
  const body=BODY_DATA[id],center=world.bodyPositions[id],relative=relativeVector.copy(p.position).sub(center),length=relative.length();
  const minimum=body.radius*(CLOSE_PASS[id]||1.025);
  if(length<minimum){
   relative.normalize();p.position.copy(center).addScaledVector(relative,minimum);
   const inward=p.velocity.dot(relative);if(inward<0)p.velocity.addScaledVector(relative,-inward);
   game.proximityLimited=true;
  }
 }
 if(region){
  const center=world.bodyPositions[region.body],relative=relativeVector.copy(p.position).sub(center),range=relative.length();
  if(range>region.radius){relative.normalize();p.position.copy(center).addScaledVector(relative,region.radius);const outward=p.velocity.dot(relative);if(outward>0)p.velocity.addScaledVector(relative,-outward);}
  const boundary=game.explorationBoundary??={};boundary.fraction=Math.min(1,range/region.radius);boundary.limited=range>=region.radius;
 }
 // Presentation clock only. 120x coasting replaces, never multiplies, the
 // 24x exploration pace. An old save can have a different phase for the two
 // moons whose surfaces used to be stationary. Neither clock feeds gravity.
 const spinDt=spinMode==='reference'?dt:Math.max(dt,EXPLORATION_SPIN_RATE*frameDt);
 game.spinTime+=spinDt;game.moonTime+=spinDt;
 game.localSeconds+=dt;game.thrustFeedback=null;
 if(nearest){const reading=game.flightReadout??={};reading.id=nearest;reading.range=p.position.distanceTo(world.bodyPositions[nearest]);reading.risk=game.proximityLimited?1:0;}else game.flightReadout=null;
}
