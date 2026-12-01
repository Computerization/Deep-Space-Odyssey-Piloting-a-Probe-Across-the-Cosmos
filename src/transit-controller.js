import * as THREE from 'three';
import {icrf} from './world.js';
import {voyagerTrack,trajectoryState,trajectoryDistance,SECONDS_PER_DAY,epochLabel,flightDuration} from './trajectory.js';
import {CHAPTERS,BODY_DATA,nextStop} from './mission.js';
import {encounterContext} from './encounter-context.js';
import {arrivalPosition,arrivalTarget} from './encounter-arrival.js';
import {signalTime,LIGHT_SPEED} from './flight.js';
import {createPassageFlight,passageClock} from './passage-flight.js';
import {createPassageHelm} from './passage-helm.js';
import {createDomWriter} from './ui/dom.js';
const V=THREE.Vector3;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Each caption describes the mission rather than the assisted camera path.
const PASSAGE_NOTES={
 Jupiter:'At Jupiter, gravity bent Voyager’s path and increased its speed relative to the Sun.',
 Titan:'Jupiter’s gravity assist carried Voyager onward to the Saturn system and Titan.',
 Saturn:'Titan’s encounter redirected Voyager above the plane of the planets.',
 'Pale Blue Dot':'In 1990, Voyager turned its cameras homeward for a final family portrait.',
 'Interstellar space':'In 2012, particle measurements revealed Voyager crossing the heliopause.',
 'One light-day':'At one light-day, a radio message takes about 24 hours to reach Earth.'
};
const PASSAGE_BEATS={
 Jupiter:['earth','Watch the oceans draw together into one blue point.','The stripes resolve before the storms do.'],
 Titan:['jupiter','The cloud belts slip astern. The turn Jupiter gave Voyager stays with it.','A moon with an atmosphere: look for the light caught around its rim.'],
 Saturn:['titan','Titan slips behind. Saturn is only hours ahead.','Watch the dark gap between the rings and the globe.'],
 'Pale Blue Dot':['saturn','Keep the rings in sight as long as you can.','Earth is on this bearing. Finding it takes a camera.'],
 'Interstellar space':['voyager','This was the last time Voyager photographed home.','No line crosses the sky here. The instruments heard the change.'],
 'One light-day':['voyager','Listen to how long the silence after a command would last.','A day for your voice to get here. Another for an answer.']
};
const tuple=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
export function createTransitController({game,world,ui,arrive,input,isSteady=()=>false}){
 const dom=createDomWriter(ui);
 function checkpoint(){
  const t=game.transit;
  return {next:t.next,targetStudy:t.targetStudy,name:t.name,progress:t.progress,segmentStart:t.segmentStart,
   fov:t.fov,version:4,helm:t.helm.checkpoint(),rejoin:t.rejoin,origin:t.origin.toArray(),orientation:t.orientation.toArray(),look:t.look.toArray()};
 }
 function begin(progress=0,target=nextStop(game),resume=null){
  if(!target)return false;
  const source=encounterContext(game),destinationContext=encounterContext(target),epoch=destinationContext.epoch;
  const epochs=world.ephemeris.objects.voyager,start=epochs[source.epoch].jd,end=epochs[epoch].jd,track=voyagerTrack(world);
  game.transit={next:target.chapter,targetStudy:target.study,name:target.name||CHAPTERS[target.chapter].title,start,end,duration:(end-start)*SECONDS_PER_DAY,seconds:0,jd:start,
   progress:Math.max(0,Math.min(1,progress)),length:trajectoryDistance(track,start,end),travelled:0,
   origin:game.player.position.clone(),fov:world.camera.fov,orientation:(game.view==='chase'&&world.followReady?world.follow:game.player.quaternion).clone(),look:game.look.clone(),sourceCenter:world.bodyPositions[source.body].clone(),sourceEpoch:source.epoch,
   arrivalEpoch:epoch,arrivalReady:false,showWorlds:true,destination:icrf(trajectoryState(track,end).position)};
  game.stage='transit';game.timePaused=!!resume?.held;game.actualRate=0;game.flightReadout=null;game.thrust=0;game.boundaryPaused=false;game.routeTarget=null;
  const t=game.transit;t.helm=createPassageHelm(resume?.helm);
  if(!resume&&game.angular.lengthSq()>1e-6)t.helm.takeControls(game,t.orientation);
  t.local=end===start;t.segmentStart=0;t.playback=t.local?8:Math.abs(end-start)<2?12:Math.abs(end-start)<1000?20:24;
  t.place=t.name==='Moon'?'the Moon':t.name;
  const hasPath=resume&&tuple(resume.origin,3)&&tuple(resume.orientation,4)&&tuple(resume.look,4);
  // Older cuts, missing departure data and v2's frozen reverse ephemeris
  // can all put the saved camera off the reconstructed track. Rejoin from it.
  const oldShot=resume&&((resume.version??1)<2||(resume.version===2&&end<start));
  if(resume&&(!hasPath||!Number.isFinite(resume.fov)||oldShot)&&t.progress>0&&t.progress<1){
   t.rejoin={p:t.progress,position:t.origin.toArray(),velocity:game.player.velocity.toArray(),attitude:game.player.quaternion.toArray(),look:game.look.toArray(),fov:world.camera.fov};
  }else if(resume?.rejoin&&tuple(resume.rejoin.position,3)&&tuple(resume.rejoin.attitude,4)&&tuple(resume.rejoin.look,4)&&Number.isFinite(resume.rejoin.p)&&resume.rejoin.p>=0&&resume.rejoin.p<=t.progress&&resume.rejoin.p<1)t.rejoin=resume.rejoin;
  if(resume){
   if(hasPath){
    if(Number.isFinite(resume.fov))t.fov=Math.max(4,Math.min(70,resume.fov));
    t.origin.fromArray(resume.origin);t.orientation.fromArray(resume.orientation);t.look.fromArray(resume.look);
    if(t.local&&Number.isFinite(resume.segmentStart))t.segmentStart=Math.max(0,Math.min(t.progress,resume.segmentStart));
   }else if(t.local){
    // Older saves contain the current pose, not the original transfer curve.
    // Finish from that pose without jumping or replaying the first part.
    t.segmentStart=t.progress;
   }else{
    // The current position may already be millions of km into cruise. Use the
    // encounter viewpoint for the missing departure, never as the resume pose.
    t.origin.copy(arrivalPosition(world,game));
   }
  }
  t.body=destinationContext.body;
  if(t.local){
   t.localView=t.orientation.clone().multiply(t.look);
   t.arrival=arrivalPosition(world,target);
   t.length=t.origin.distanceTo(t.arrival);const side=new V().crossVectors(t.arrival.clone().sub(t.origin),new V(0,1,0)).normalize();if(!side.lengthSq())side.set(1,0,0);
   t.controlA=t.origin.clone().sub(t.sourceCenter).normalize().multiplyScalar(BODY_DATA[source.body].radius*4).add(t.origin).addScaledVector(side,t.length*.3);
   t.controlB=t.arrival.clone().sub(world.bodyPositions[t.body]).normalize().multiplyScalar(BODY_DATA[t.body].radius*4).add(t.arrival).addScaledVector(side,t.length*.3);
  }else{
   // Resolve the exact playable arrival against its epoch without swapping the visible scene.
   const destination=Object.create(world);destination.bodyPositions={sun:new V()};
   for(const [id,rows] of Object.entries(world.ephemeris.objects))destination.bodyPositions[id]=icrf(rows[epoch].position);
   t.arrival=arrivalPosition(destination,target);t.arrivalLift=arrivalTarget(destination,t.body).sub(destination.bodyPositions[t.body]);
   t.flight=createPassageFlight(world,t,source.body,t.arrival);
  }
  ui('passage').classList.remove('launching');ui('launch-film').pause();ui('launch-film').hidden=true;
  ui('passage').hidden=false;refreshChart();
  t.caption=t.local?'A nearby transfer, reconstructed for exploration.':end<start?'Rewinding from Saturn to the earlier Titan encounter.':PASSAGE_NOTES[t.name]||'The dated trajectory is time-compressed; the external camera is a reconstruction.';
  const [fromBody,departure,arrival]=PASSAGE_BEATS[t.name]||[];
  t.departureCaption=!t.local&&fromBody===source.body?departure:t.caption;
  t.arrivalCaption=!t.local&&arrival?arrival:t.caption;
  t.sourceBody=source.body;
  ui('cruise-scale').hidden=true;
  update(0,{});return true;
 }
 function refreshChart(){
  dom.hidden('passage-chart',true);dom.style('passage-veil','opacity','0');
 }
 function update(dt,sample){
  const t=game.transit;if(!t)return;
  const pad=input.device==='gamepad';
  const steering=!!(sample.yaw||sample.pitch||sample.roll);
  if(steering)t.helm.takeControls(game);
  if(t.held!==game.timePaused||t.pad!==pad||t.manual!==t.helm.manual){
   t.held=game.timePaused;t.pad=pad;t.manual=t.helm.manual;
   ui('passage-keys').innerHTML=`<span>${pad?'Right stick':'Mouse'} · Steer</span>${t.manual?`<span>${pad?'Tap D-pad ↓':'L'} · Face route</span>`:''}<span>${pad?'B':'Space'} · ${t.held?'Resume':'Hold'}</span><span>${pad?'D-pad ↑':'N'} · Skip</span>`;
  }
  if(!game.timePaused)t.progress=Math.min(1,t.progress+Math.min(dt,.1)*t.helm.clock(sample.thrust,dt)/t.playback);
  if(t.progress===t.displayedProgress&&!steering&&!t.helm.turning)return;
  t.displayedProgress=t.progress;
  const p=t.progress,travel=passageClock(p);t.seconds=t.duration*travel;t.jd=t.start+(t.end-t.start)*travel;t.travelled=t.length*travel;
  dom.style('passage-progress','width',`${p*100}%`);
  dom.text('passage-detail',`${epochLabel(t.jd,!t.local&&Math.abs(t.duration)<SECONDS_PER_DAY)}${CHAPTERS[t.next].predicted?' · predicted destination':''} · ${t.local?'assisted transfer':`${flightDuration(Math.abs(t.duration))} · time compressed`}`);
  const departName=BODY_DATA[t.sourceBody]?.name;
  dom.text('passage-title',p<.22&&departName?`Leaving ${departName}`:`${p>.80?'Arriving at':'Towards'} ${t.place}`);
  dom.text('passage-caption',p<.23?t.departureCaption:p>.78?t.arrivalCaption:t.caption);
  // Preserve the local map phase on the first frame and the arrival phase on
  // the last. Cap the visible rotation during time compression to avoid aliasing.
  const spin=1800;t.surfaceSeconds=(1-smooth((p-.32)/.36))*((game.localSeconds||0)+spin*Math.tanh(t.seconds/spin))-smooth((p-.32)/.36)*spin*Math.tanh((t.duration-t.seconds)/spin);

  const steady=isSteady();
  if(t.local){
   const localProgress=t.segmentStart<1?(p-t.segmentStart)/(1-t.segmentStart):1;
   const u=smooth(localProgress),v=1-u;t.showWorlds=true;game.look.identity();if(world.camera.fov!==t.fov)world.setFov(t.fov);
   game.player.position.copy(t.origin).multiplyScalar(v*v*v).addScaledVector(t.controlA,3*v*v*u).addScaledVector(t.controlB,3*v*u*u).addScaledVector(t.arrival,u*u*u);
   const aim=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(game.player.position,world.bodyPositions[t.body],new V(0,1,0)));
   const offset=t.look.clone().slerp(new THREE.Quaternion(),smooth(localProgress/.55));
   game.player.quaternion.copy(t.localView).slerp(aim,smooth(localProgress/.75)).multiply(offset.clone().invert());game.look.copy(steady?game.player.quaternion.clone().invert().multiply(t.localView):offset);
  }else{
   const lightingEpoch=p<.55?t.sourceEpoch:t.arrivalEpoch;if(world.epoch!==lightingEpoch)world.setEpoch(lightingEpoch);
   const state=t.flight(p,steady);game.player.position.copy(state.position);game.player.velocity.copy(state.velocity);
   game.player.quaternion.copy(state.attitude);game.look.copy(state.look);if(world.camera.fov!==state.fov)world.setFov(state.fov);
  }
  if(t.rejoin){const r=t.rejoin,k=smooth((p-r.p)/Math.min(.16,1-r.p));if(k<1){
   game.player.position.lerp(new V().fromArray(r.position),1-k);game.player.quaternion.slerp(new THREE.Quaternion().fromArray(r.attitude),1-k);game.look.slerp(new THREE.Quaternion().fromArray(r.look),1-k);
   if(!t.local&&tuple(r.velocity,3))game.player.velocity.lerp(new V().fromArray(r.velocity),1-k);
   if(Number.isFinite(r.fov))world.setFov(world.camera.fov*k+r.fov*(1-k));
  }else delete t.rejoin;}
  t.helm.apply(game,world,sample,dt);
  world.follow.copy(game.player.quaternion);world.followReady=true;
  const km=game.player.position.distanceTo(world.bodyPositions.earth);dom.text('passage-signal',km<LIGHT_SPEED?`${Math.round(km/LIGHT_SPEED*1000)} ms`:signalTime(km));
  if(p===1){
   // Arrival setup changes epoch/ownership, but preserves the last drawn pose.
   const position=game.player.position.clone(),orientation=game.player.quaternion.clone(),look=game.look.clone(),fov=world.camera.fov;
   ui('passage').hidden=true;ui('passage-chart').hidden=true;ui('passage-veil').style.opacity='0';arrive(t.next,t.targetStudy,{position,orientation,look,fov,...t.helm.arrival()});
  }
 }
 return {begin,update,checkpoint,refreshChart,recenter(){game.transit?.helm.recenter();},skip(){if(game.transit){game.transit.progress=1;update(0,{});}}};
}
