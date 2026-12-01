import {gamepadLayout} from './gamepad-layout.js';
import {Quaternion,Vector3} from '../vendor/three/three.core.js';
import {encounterContext} from './encounter-context.js';
import {PAD_GLIDE_SECONDS} from './flight-controller.js';
import {BODY_DATA} from './mission.js';
import {createDomWriter} from './ui/dom.js';
const RAD=180/Math.PI;
const names={earth:'Bank the blue horizon',earthDusk:'Cross into Earth’s twilight',jupiter:'Catch the drift window',saturn:'Fly the rings edge-on',titan:'Fly from daylight into haze'};
const endings={earth:'Your hands banked the blue horizon, then set it level again.',earthDusk:'You flew across the sunset line. Below Voyager, the Sun slipped beneath Earth’s horizon.',jupiter:'You cut the thrust. A world kept turning beneath you.',saturn:'For a moment, all those rings fitted inside a line.',titan:'You circled from Titan’s orange disc into a backlit crescent. Sunlight scattered through the haze along its rim.'};
export const maneuverEcho=pilot=>endings[pilot?.finished?.at(-1)];
export const bankDegrees=(z,w)=>Math.abs(((2*Math.atan2(z,w)*RAD+540)%360)-180);
export function storedPilot(value){return {introStep:Math.max(0,Math.min(5,Number.isInteger(value?.introStep)?value.introStep:0)),skills:{...value?.skills},finished:(Array.isArray(value?.finished)?value.finished:[]).filter(id=>Object.hasOwn(names,id))};}
export const controlCues={
 roll:['Q / E · Roll the horizon','LB / RB · Roll the horizon'],rise:['R / F · Rise or descend',null],circle:['A / D · Circle the world','Left stick sideways · Circle the world'],
 track:['L · Follow a world while you fly','Tap D-pad ↓ · Follow a world'],boost:['Shift while moving · Faster flight','LB + RB while moving · Faster flight'],
 brake:['Space · Brake against your drift','Hold B · Brake against your drift'],zoom:['Scroll · Change the lens','D-pad ← / → · Change the lens'],
 view:['C · Change camera without moving the probe','Y · Change camera without moving the probe'],look:['V · Look without turning the probe','Press right stick · Look without turning the probe'],
 precision:['Z · Fine control for close approaches','Menu → Settings · Fine control'],interact:['X · Work the science station','X · Work the science station']
};
export function noteControl(game,id){if(!game.pilot)return;if(!game.pilot.skills[id])game.pilot.skills[id]=true;if(game.practice===id){game.practice=null;game.practiceCompleteUntil=performance.now()+1600;}}
// Choose by the actual situation; time alone never rotates these labels.
export function flightTip(game,pad,layout=gamepadLayout()){
 const s=game.pilot?.skills||{},outer=game.chapter>=3,cue=id=>pad&&id==='rise'?`${layout.rise.pair} · Rise or descend`:controlCues[id][pad?1:0];
 if(game.practice)return cue(game.practice);
 if(game.practiceCompleteUntil>performance.now())return 'Control practised';
 if(!game.guidance||game.chapter===3)return ''; // The portrait already has its own sighting cue.
 if(outer&&!s.interact)return cue('interact');
 if(game.tracking&&!s.circle)return cue('circle');
 if(!s.brake&&!game.thrust&&game.player.velocity.lengthSq()>40000)return cue('brake');
 if(!s.roll)return cue('roll');
 if(!s.rise&&!outer)return cue('rise');
 if(!s.track&&!outer)return cue('track');
 if(!s.boost&&!outer)return cue('boost');
 for(const id of ['zoom','view','precision','look'])if(!s[id]&&!(id==='precision'&&outer))return cue(id);
 return '';
}
export function createPilotSchool({game,world,ui,input,follow,release,save,cue}){
 const dom=createDomWriter(ui),radial=new Vector3(),start=new Vector3(),normal=new Vector3(),tangent=new Vector3(),orientation=new Quaternion(),reference=new Quaternion(),inv=new Quaternion();
 let newTask=true,autoRun=false,completeTime=0,brakedInWindow=false;
 let releaseBank=null,run=null,lastDraw=-Infinity,readout=0,progress=0,target=0,span=0,msg='',control='',readyTime=0,phase=0,cleared=false;
 const subject=()=>run==='earthDusk'?'earth':run;
 function offered(){
  if(game.stage!=='encounter'||game.study&&game.study!=='titan')return null;
  const body=encounterContext(game).body;
  if(body==='earth'&&(game.tracking==='earth'||game.pilot.finished.includes('earth')&&!game.pilot.finished.includes('earthDusk')))return 'earthDusk';
  return Object.hasOwn(names,body)?body:null;
 }
 const available=()=>names[offered()];
 function reset(){newTask=false;game.practice=null;run=null;lastDraw=-Infinity;dom.toggle('hud','flying-call',false);dom.hidden('pilot-window',true);dom.text('pilot-command','');dom.text('pilot-target','');}
 function newVisit(){reset();newTask=true;}
 function toggle(){if(run){reset();return;}begin(false);}
 function begin(automatic){
  const title=available();if(!title)return;newTask=false;autoRun=automatic;completeTime=0;brakedInWindow=false;
  run=offered();const id=subject();phase=0;releaseBank=null;readyTime=0;cleared=false;msg=control='';lastDraw=-Infinity;
  start.copy(game.player.position).sub(world.bodyPositions[id]).normalize();reference.copy(game.player.quaternion).invert();
  if(!automatic){if(run!=='earth')follow(id);else if(game.tracking)release();}
  dom.text('pilot-call-title',title);dom.toggle('hud','flying-call',true);
 }
 function moveKey(dir){tangent.copy(dir).applyQuaternion(inv.copy(world.camera.quaternion).invert());return Math.abs(tangent.x)>Math.abs(tangent.y)?(tangent.x>0?'D':'A'):(tangent.y>0?'R':'F');}
 // normal points from the world towards the Sun. Project it onto the local
 // tangent plane, then show the direction in the pilot's actual camera frame.
 function sunwardKey(towards){
  tangent.copy(normal).addScaledVector(radial,-normal.dot(radial));
  if(tangent.lengthSq()<1e-8)return 'A / D';
  return moveKey(towards?tangent:tangent.negate());
 }
 function tick(dt,sample){
  if(sample.brake)noteControl(game,'brake');if(sample.roll)noteControl(game,'roll');if(sample.vertical)noteControl(game,'rise');if(sample.lateral&&game.tracking)noteControl(game,'circle');if(sample.boost&&(sample.lateral||sample.vertical||sample.thrust))noteControl(game,'boost');
  if(newTask&&game.guidance&&game.showHud&&!game.practice&&game.chapterTime>=1&&['jupiter','titan','saturn'].includes(offered())&&!game.pilot.finished.includes(offered()))begin(true);
  if(run&&autoRun&&!game.guidance){reset();return;}
  if(cleared&&run&&autoRun&&(completeTime+=dt)>5){reset();return;}
  if(!run||game.timePaused||cleared)return;if(!available()||subject()!==encounterContext(game).body){reset();return;}
  control='';const center=world.bodyPositions[subject()];radial.copy(game.player.position).sub(center);const range=radial.length();radial.normalize();
  const rate=game.player.velocity.length()/range*RAD;let inside=false;
  if(run==='earth'){
   orientation.copy(reference).multiply(game.player.quaternion);
   readout=bankDegrees(orientation.z,orientation.w);target=phase?0:30;span=phase?4:5;progress=60;
   // Reject a yaw/pitch reversal masquerading as roll from the back hemisphere.
   inside=orientation.x*orientation.x+orientation.y*orientation.y<.08&&Math.abs(readout-target)<=span&&game.angular.length()<.19;
   msg=phase?'Roll back to level, then let go.':'Bank to 30° either way, then let go.';control='Q / E';releaseBank=null;
   if(input.device==='gamepad'&&!game.freeLook&&orientation.x**2+orientation.y**2<.08){
    const signed=((2*Math.atan2(orientation.z,orientation.w)*RAD+540)%360)-180;
    const landing=signed+game.angular.z*PAD_GLIDE_SECONDS*RAD,goal=phase?0:(signed<0?-30:30);
    if(!sample.brake)releaseBank=Math.abs(landing);
    if(Math.abs(landing-goal)<=span*(sample.roll ? .65 : 1)){
     control=sample.roll?'Release bumper':'';msg=sample.roll?'Let go now. Let the horizon glide into the band.':'Watch the horizon settle.';
    }else{
     control=!phase&&Math.abs(signed)<1?'LB / RB':landing<goal?'LB':'RB';
     msg=phase?'Bring the horizon level. The dot shows where releasing will leave it.':'Bank the blue rim. Release when the dot reaches the band.';
    }
   }
   if(game.freeLook){inside=false;msg='Return to flight control to bank the probe.';control='V';}else if(orientation.x*orientation.x+orientation.y*orientation.y>=.08){msg='Turn back to your entry heading before levelling.';control='Mouse';}
  }else if(run==='earthDusk'){
   normal.copy(world.bodyPositions.sun).sub(center).normalize();
   // Solar elevation on the spherical ground directly beneath the probe.
   readout=Math.asin(Math.max(-1,Math.min(1,radial.dot(normal))))*RAD;
   target=phase?-9:49;span=phase?4:41;progress=90;
   const view=world.observationFraming('earth',game.player);
   inside=view.visible&&Math.abs(readout-target)<=span;
   if(!view.bounds||view.bounds.halfHeight<.16){inside=false;control='W';msg='Approach until you can see the curve of the day-night line.';}
   else if(inside){if(phase&&rate>=1.4)inside=false;control='Space';msg=phase?'Catch your drift over the dark side of the line.':'Hold the daylit ground in view.';}
   else{control=sunwardKey(readout<target);msg=!phase?'Circle back over sunlit ground first.':readout<target-span?'Turn back towards the last light.':'Fly sideways. Watch the day-night line move beneath you.';}
  }else if(run==='jupiter'){
   readout=radial.angleTo(start)*RAD;target=26;span=5;progress=52;
   const inWindow=Math.abs(readout-target)<=span;
   brakedInWindow=inWindow&&(brakedInWindow||sample.brake);inside=brakedInWindow&&rate<1.4;
   if(readout<target-span){msg='Build sideways speed. Release to coast into the band.';control=readout<1?'A / D':moveKey(normal.copy(start).addScaledVector(radial,-start.dot(radial)).negate());}
   else if(readout>target+span){msg='Past the window. Reverse the arc and try again.';control=moveKey(normal.copy(start).addScaledVector(radial,-start.dot(radial)));}
   else{msg='Brake inside the band; hold the view steady.';control='Space';}
  }else if(run==='titan'){
   // The angle is measured at Titan: 0° faces the Sun, 180° looks back into it.
   normal.copy(center).negate().normalize();readout=radial.angleTo(normal)*RAD;
   target=phase?152:50;span=phase?12:50;progress=180;
   const bounds=world.observationFraming(run,game.player).bounds;
   const framed=bounds&&bounds.halfHeight>=.10&&Math.abs(bounds.x)+bounds.halfWidth<=1&&Math.abs(bounds.y)+bounds.halfHeight<=1;
   inside=framed&&Math.abs(readout-target)<=span;
   if(!framed){control=bounds&&bounds.halfHeight<.10?'W':'S';msg='Keep the whole orange disc in view at the ordinary lens.';}
   else if(inside){control='Space';msg=phase?'Hold the bright rim in view.':'Hold the daylit disc in view.';}
   else{
    control=sunwardKey(readout>target);
    msg=phase?'Circle towards the night side. Watch the orange disc narrow.':'Circle towards the sunlit face first.';
   }
  }else{
   normal.set(0,1,0).applyQuaternion(world.bodies.saturn.group.quaternion);readout=Math.asin(Math.max(-1,Math.min(1,radial.dot(normal))))*RAD;target=0;span=3;progress=45;
   if(Math.abs(readout)>6)phase=1;
   const clear=range/BODY_DATA.saturn.radius>=2.45;
   inside=phase&&clear&&Math.abs(readout)<=span&&rate<1.4;
   if(!clear){msg='Back away beyond the outer rings first.';control='S';}
   else if(!phase||Math.abs(readout)>span){msg=phase?'Move towards the ring plane until the ellipse becomes a line.':'Climb to open the rings, then approach their edge.';control=moveKey(tangent.copy(normal).addScaledVector(radial,-normal.dot(radial)).multiplyScalar((readout>=0?1:-1)*(phase?-1:1)));}
   else{msg='Brake with the rings edge-on.';control='Space';}
  }
  if(run!=='earth'&&game.tracking!==subject()){control='L';msg='Face the world to begin your pass.';inside=false;}
  readyTime=inside?readyTime+dt:0;
  if(readyTime>.6){readyTime=0;if((run==='earth'||run==='titan'||run==='earthDusk')&&!phase){phase=1;cue('mode');}else{cleared=true;const done=game.pilot.finished;game.pilot.finished=[...done.filter(x=>x!==run),run];cue('complete');save();}}
 }
 function draw(){
  const supported=available(),visible=game.showHud&&!!supported&&(!!run||game.guidance&&!game.quietHud&&game.chapterTime>3&&!game.pilot.finished.includes(offered()));
  const pad=input.device==='gamepad';
  dom.hidden('pilot-offer',!visible||!!run||!ui('journey-action').hidden);dom.hidden('pilot-window',!visible||!run);if(!visible)return;
  const key=pad?'Hold D-pad ↓':'Tap Y';dom.text('pilot-offer-key',key);dom.text('pilot-offer-label',supported);
  if(!run)return;const now=performance.now();if(now-lastDraw<(pad&&run==='earth'?40:90))return;lastDraw=now;
  const left=run==='saturn'||run==='earthDusk'?-progress:0,right=progress,pct=v=>100*Math.min(1,Math.max(0,(v-left)/(right-left)));
  dom.style('pilot-band','left',pct(target-span)+'%');dom.style('pilot-band','width',(pct(target+span)-pct(target-span))+'%');dom.style('pilot-needle','left',pct(readout).toFixed(1)+'%');dom.text('pilot-value',`${Math.round(readout)}°`);dom.text('pilot-target',run==='earth'?(phase?'Level · 0°':'Bank · 30°'):run==='earthDusk'?(phase?'Sun below horizon · −9°':'Sun above horizon · ≥8°'):run==='jupiter'?'Coast window · 21–31°':run==='titan'?(phase?'Backlit crescent · 140–164°':'Daylit disc · 0–100°'):'Ring opening · ±3°');
  dom.hidden('pilot-release',releaseBank==null||cleared);if(releaseBank!=null)dom.style('pilot-release','left',pct(releaseBank).toFixed(1)+'%');
  const command=pad?(input.padLayout.keys[control]||control):control;
  if(cleared){dom.text('pilot-instruction',endings[run]);dom.text('pilot-command','Pass complete');}else{dom.text('pilot-instruction',msg);dom.text('pilot-command',command);}
  dom.text('pilot-close-key',key);dom.text('pilot-close-label',cleared?'Back to exploring':'Leave maneuver');
 }
 return {reset,newVisit,toggle,tick,draw,available,get subject(){return subject();},get active(){return !!run;}};
}
