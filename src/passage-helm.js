import {Quaternion,Vector3} from '../vendor/three/three.core.js';
import {turnAttitude} from './flight-controller.js';
import {BODY_DATA} from './mission.js';
const vec=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const v=a=>vec(a,3)?new Vector3(...a):new Vector3(),q=a=>vec(a,4)?new Quaternion(...a).normalize():new Quaternion();

// The ephemeris supplies the nominal track. The helm adds an assisted local
// displacement and owns the sightline only after the pilot deliberately turns.
export function createPassageHelm(saved={}){
 const offset=v(saved.offset),drift=v(saved.drift),desired=new Vector3(),frame=new Quaternion();
 const pilot={player:{quaternion:q(saved.attitude)},look:q(saved.look),angular:v(saved.spin),padTurn:saved.padTurn|0,stable:0};
 let manual=vec(saved.attitude,4),returning=manual&&saved.returning===true,pace=Math.max(.35,Math.min(2,Number(saved.pace)||1));
 function clock(thrust,dt){
  const target=1+(thrust||0)*(thrust<0?.65:1),difference=pace-target,k=-Math.expm1(-dt*3);
  pace-=difference*k;return dt>0?target+difference*k/(3*dt):pace;
 }
 function takeControls(game,displayed=game.player.quaternion){
  if(!manual){pilot.player.quaternion.copy(displayed);pilot.look.copy(game.look);pilot.angular.copy(game.angular);pilot.padTurn=game.padTurn|0;}
  manual=true;returning=false;
 }
 function apply(game,world,sample,dt){
  // The caller has just sampled the nominal pose, including older save joins.
  if(manual){
   if(returning){const k=-Math.expm1(-dt*5);pilot.player.quaternion.slerp(game.player.quaternion,k);pilot.look.slerp(game.look,k);
    if(pilot.player.quaternion.angleTo(game.player.quaternion)<.002&&pilot.look.angleTo(game.look)<.002){manual=returning=false;}
   }else{
    pilot.freeLook=pilot.look.angleTo(identity)>.001;
    if(dt>0)turnAttitude(pilot,{...sample,pitch:sample.pitch||0,yaw:sample.yaw||0,roll:sample.roll||0},dt);
   }
   if(manual){game.player.quaternion.copy(pilot.player.quaternion);game.look.copy(pilot.look);}
  }
  if(!offset.lengthSq()&&!drift.lengthSq()&&!sample.lateral&&!sample.vertical)return;
  let gap=Infinity;
  for(const id of Object.keys(world.bodyPositions)){if(BODY_DATA[id]?.radius&&id!=='voyager')gap=Math.min(gap,game.player.position.distanceTo(world.bodyPositions[id])-BODY_DATA[id].radius);}
  const limit=Math.max(0,Math.min(2000,gap*.18));
  if(!game.timePaused&&dt>0){
   frame.copy(game.player.quaternion).multiply(game.look);
   desired.set(sample.lateral||0,sample.vertical||0,0).clampLength(0,1).applyQuaternion(frame).multiplyScalar(Math.min(750,limit*.65));
   // Ease outward commands near the exploration edge; the pilot can always
   // turn inwards or sideways. Integrate the velocity ramp over the frame.
   const distance=offset.length(),outward=desired.dot(offset),edge=Math.min(1,Math.max(0,(distance/Math.max(1,limit)-.55)/.45));
   if(outward>0&&edge>0)desired.addScaledVector(offset,-outward*edge*edge*(3-2*edge)/offset.lengthSq());
   const response=sample.lateral||sample.vertical?4:2.3,k=-Math.expm1(-dt*response),carry=k/response;
   offset.addScaledVector(drift,carry).addScaledVector(desired,dt-carry);
   drift.lerp(desired,k);if(drift.lengthSq()<1e-6)drift.set(0,0,0);
  }
  offset.clampLength(0,limit);game.player.position.add(offset);
 }
 const identity=new Quaternion();
 return {clock,apply,takeControls,get manual(){return manual;},get turning(){return returning||manual&&pilot.angular.lengthSq()>0;},
  recenter(){if(manual){returning=true;pilot.angular.set(0,0,0);}},
  arrival:()=>({spin:manual?pilot.angular.clone():new Vector3(),padTurn:pilot.padTurn,drift:drift.clone()}),
  checkpoint:()=>({offset:offset.toArray(),drift:drift.toArray(),pace,...(manual?{attitude:pilot.player.quaternion.toArray(),look:pilot.look.toArray(),spin:pilot.angular.toArray(),padTurn:pilot.padTurn,returning}:{})})};
}
