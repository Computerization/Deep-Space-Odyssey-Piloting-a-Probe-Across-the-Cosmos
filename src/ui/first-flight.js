// Advance only on the requested flight input. Minimum dwell and acknowledgement
// use visible, real flight seconds, never compressed time or time spent in menus.
const lessons=[
 ['Move forward and back',l=>l.stickForward?'Push the left stick forward, then release to coast. Pull back to reverse.':'Hold RT to fly forward, then release to coast. LT reverses.',s=>s.thrust],
 ['Move sideways',()=>'Push the left stick sideways. The probe slides without turning.',s=>Math.abs(s.lateral)],
 ['Rise and descend',l=>l.stickForward?'Squeeze the right trigger (RT) to rise or the left (LT) to descend.':'Push the left stick up to rise or down to descend.',s=>Math.abs(s.vertical)],
 ['Turn towards the horizon',()=>'Move the right stick to turn. Ease it back to centre to let the turn settle.',s=>(s.padTurn&3)&&s.padSteer>.045?1:0],
 ['Roll the horizon',()=>'Press either shoulder button: LB rolls left, RB rolls right.',s=>s.padTurn&4?1:0]
];
const keyboard=[['W / S','Press W to approach and release to coast. S reverses; hold Space to brake.'],['A / D','Press A or D to slide left or right without turning.'],['R / F','Press R to rise or F to descend.'],['← ↑ ↓ →','Move the mouse or hold an arrow key to turn towards the horizon.'],['Q / E','Hold Q or E to roll. Watch the horizon tilt.']];
export function createFirstFlight(){
 let index=-1,read,worked,ack,done;
 return function step(pilot,sample,layout,dt,pad=true){
  const i=pilot.introStep||0;if(!lessons[i])return null;
  if(index!==i){index=i;read=worked=ack=0;done=false;}
  const [title,cue,axis]=lessons[i];read+=dt;
  const magnitude=!pad&&i===3?Math.min(1,Math.hypot(sample.pitch||0,sample.yaw||0)/Math.max(.001,dt)):!pad&&i===4?Math.abs(sample.roll||0):axis(sample)||0;if(magnitude>.16)worked+=dt;
  if(worked>=.55&&(i!==0||Math.abs(magnitude)<.10))done=true;
  if(done)ack+=dt;
  const leave=done?Math.max(0,Math.min(1,(read-6.4)/.6,(ack-2.4)/.6)):0;
  const result={opacity:Math.max(0,Math.min(1,read/.45,1-leave)),number:`${String(i+1).padStart(2,'0')} / 05`,title,cue:pad?cue(layout):keyboard[i][1],control:pad?[layout.stickForward?'fore':'triggers','strafe',layout.stickForward?'triggers':'fore','turn','roll'][i]:keyboard[i][0],done};
  if(read>=7&&ack>=3)pilot.introStep=i+1;
  return result;
 };
}
