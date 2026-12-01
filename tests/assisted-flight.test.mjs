import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion} from '../vendor/three/three.core.js';
import {stepManualFlight,initialiseEncounter,seedEncounterCoast,stepAttitude,CLOSE_PASS,localGravity} from '../src/flight-controller.js';
import {BODY_DATA} from '../src/mission.js';
import {GM} from '../src/propulsion.js';
import {encounterContext} from '../src/encounter-context.js';
const idle={thrust:0,lateral:0,vertical:0,yaw:0,pitch:0,roll:0,brake:false,boost:false};
function setup(){
 const world={bodyPositions:{earth:new Vector3(),moon:new Vector3(400000,0,0)}};
 const game={chapter:0,player:{position:new Vector3(0,0,BODY_DATA.earth.radius*5),velocity:new Vector3(),quaternion:new Quaternion()},look:new Quaternion(),angular:new Vector3(),elapsed:0,chapterTime:0,idle:0,stable:0};
 initialiseEncounter(game,world);return {game,world};
}
const advance=(state,sample,seconds,fps=60)=>{for(let i=0;i<Math.round(seconds*fps);i++)stepManualFlight(state.game,state.world,{...idle,...sample},1/fps);};
const coastImpulse=(s,seconds)=>{const impulse=new Vector3(),g=new Vector3(),field=()=>localGravity(s.game.player.position,s.world.bodyPositions,encounterContext(s.game).region,g);for(let i=0;i<seconds*120;i++){impulse.addScaledVector(field(),1/240);advance(s,{},1/120,120);impulse.addScaledVector(field(),1/240);}return impulse;};
test('thrust builds momentum gradually and release keeps a genuine coast',()=>{
 const s=setup();advance(s,{thrust:1},.2);const first=s.game.player.velocity.length();advance(s,{thrust:1},.8);assert.ok(s.game.player.velocity.length()>first*3);
 const velocity=s.game.player.velocity.clone(),position=s.game.player.position.clone();
 const expected=coastImpulse(s,1);
 assert.ok(s.game.player.velocity.clone().sub(velocity).distanceTo(expected)<1e-8);assert.ok(s.game.player.position.distanceTo(position.clone().add(velocity))<.001);
});
test('Space brakes opposite momentum even when the camera faces another direction',()=>{
 const s=setup();s.game.player.velocity.set(2000,600,0);s.game.player.quaternion.setFromAxisAngle(new Vector3(0,1,0),Math.PI*.5);
 const direction=s.game.player.velocity.clone().normalize();advance(s,{brake:true},.2);assert.ok(s.game.player.velocity.length()<Math.hypot(2000,600));assert.ok(s.game.player.velocity.clone().normalize().distanceTo(direction)<1e-6);
 advance(s,{brake:true},3);assert.ok(s.game.player.velocity.length()<1);assert.ok(s.game.localSeconds>3,'braking does not freeze the simulation');
});
test('Shift builds extra thrust progressively while diagonals share the acceleration budget',()=>{
 const a=setup(),b=setup(),c=setup();advance(a,{thrust:1},.2);advance(b,{thrust:1,boost:true},.2);advance(c,{thrust:1,lateral:1,vertical:1},.2);
 assert.ok(b.game.player.velocity.length()>a.game.player.velocity.length()*1.5);assert.ok(b.game.player.velocity.length()<a.game.player.velocity.length()*2.5);assert.ok(Math.abs(c.game.player.velocity.length()/a.game.player.velocity.length()-1)<.01);
});
test('new thrust redirects a coast rather than snapping momentum to the camera',()=>{
 const s=setup();s.game.player.velocity.set(0,0,-1000);advance(s,{lateral:1},.1);assert.ok(s.game.player.velocity.x>0);assert.ok(s.game.player.velocity.z < -1000 && s.game.player.velocity.z > -1000.001);
});
test('inertial flight is stable across 30 and 120 fps and pause holds its state',()=>{
 const a=setup(),b=setup();advance(a,{thrust:1},1,30);advance(b,{thrust:1},1,120);assert.ok(a.game.player.velocity.distanceTo(b.game.player.velocity)/b.game.player.velocity.length()<.015);
 a.game.timePaused=true;const p=a.game.player.position.clone(),v=a.game.player.velocity.clone();advance(a,{thrust:1,boost:true},1);assert.deepEqual(a.game.player.position,p);assert.deepEqual(a.game.player.velocity,v);
});

test('the same mouse travel produces the same angle at 10 through 120 fps',()=>{
 for(const fps of [10,20,30,60,120]){
  const {game}=setup();
  for(let i=0;i<fps;i++)stepAttitude(game,{...idle,yaw:.4/fps},1/fps);
  for(let i=0;i<fps;i++)stepAttitude(game,idle,1/fps);
  const expected=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.4);
  assert.ok(game.player.quaternion.angleTo(expected)<1e-7,`${fps} fps preserves mouse angle`);
 }
 // A long mouse-input frame followed by fast settling (and the reverse)
 // catches end-of-frame integration changing the total requested turn.
 for(const [inputHz,settleHz] of [[10,120],[120,10]]){
  const {game}=setup();stepAttitude(game,{...idle,yaw:.4},1/inputHz);
  for(let i=0;i<settleHz*2;i++)stepAttitude(game,idle,1/settleHz);
  assert.ok(game.player.quaternion.angleTo(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.4))<1e-7);
 }

});
test('heavy rendered frames retain the same thrust and braking response',()=>{
 const a=setup(),b=setup();
 for(const [sample,seconds] of [[{thrust:1},1],[{thrust:1,boost:true},.5],[{},.5],[{brake:true},1]]){
  advance(a,sample,seconds,10);advance(b,sample,seconds,120);
 }
 assert.ok(a.game.player.velocity.distanceTo(b.game.player.velocity)<1e-7);
 assert.ok(a.game.player.position.distanceTo(b.game.player.position)<1e-7);
 assert.ok(Math.abs(a.game.localSeconds-3)<1e-8);
});
test('releasing Shift and thrust preserves a boosted coast without extra thrust',()=>{
 const s=setup();advance(s,{thrust:1,boost:true},1);const velocity=s.game.player.velocity.clone();
 const expected=coastImpulse(s,1);assert.ok(s.game.player.velocity.clone().sub(velocity).distanceTo(expected)<1e-8);
 assert.equal(s.game.drive.length(),0);
});

test('camera following cannot capture an escaping probe or change its momentum',()=>{
 const a=setup(),b=setup();a.game.tracking='earth';for(const s of [a,b])s.game.player.velocity.set(25,0,0);
 advance(a,{},60,20);advance(b,{},60,120);assert.ok(a.game.player.position.distanceTo(b.game.player.position)<1e-6);assert.ok(a.game.player.velocity.distanceTo(b.game.player.velocity)<1e-9);
 assert.ok(a.game.player.position.length()>31920);assert.ok(a.game.player.velocity.z<0);
});
test('a new near-body coast is tangential, and from rest no orbit is manufactured',()=>{
 const s=setup(),p=s.game.player.position;seedEncounterCoast(s.game,s.world);
 assert.equal(p.dot(s.game.player.velocity),0);assert.ok(Math.abs(s.game.player.velocity.length()-Math.sqrt(GM.earth/p.length()))<1e-12);
 s.game.player.velocity.set(0,0,0);s.world.bodyPositions.moon.set(0,0,1e15);advance(s,{},10);assert.equal(s.game.player.velocity.x,0);assert.ok(s.game.player.velocity.z<0);
});
test('live no-input flight closes an equatorial J2 circular orbit at its analytical period',()=>{
 const s=setup(),r=9000,mu=GM.earth,center=s.world.bodyPositions.earth.set(1.36e8,2e7,-5.2e7);s.world.bodyPositions.moon.set(0,0,1e15);const start=center.clone().add(new Vector3(0,0,r));s.game.player.position.copy(start);
 const v=Math.sqrt(mu/r*(1+1.5*.00108263*(6378.137/r)**2)),T=2*Math.PI*r/v;s.game.player.velocity.set(v,0,0);
 const n=Math.ceil(T/.1);for(let i=0;i<n;i++)stepManualFlight(s.game,s.world,idle,T/n);
 assert.ok(s.game.player.position.distanceTo(start)<.002);assert.ok(s.game.player.velocity.distanceTo(new Vector3(v,0,0))<2e-6);
});
test('close-pass assistance removes inward drift while retaining escape and sideways movement',()=>{
 const s=setup(),r=BODY_DATA.earth.radius;s.game.player.position.set(0,0,r*(CLOSE_PASS.earth+.02));s.game.player.velocity.set(500,0,-600);
 advance(s,{thrust:1},4);
 assert.ok(s.game.player.position.length()>=r*CLOSE_PASS.earth-1e-6);
 assert.ok(s.game.player.position.x>500,'the boundary preserves at least one second of the initial sideways drift');
 const before=s.game.player.position.length();advance(s,{thrust:-1},2);
 assert.ok(s.game.player.position.length()>before,'retreat works immediately');
});

test('a giant takes longer to circle while covering a larger physical distance',()=>{
 const earth=setup(),giant=setup();
 giant.game.chapter=1;giant.world.bodyPositions={};giant.world.bodyPositions.jupiter=new Vector3();giant.world.bodyPositions.io=new Vector3(1000000,0,0);
 const results=[];
 for(const [state,body] of [[earth,'earth'],[giant,'jupiter']]){
  const r=BODY_DATA[body].radius;state.game.tracking=body;state.game.player.position.set(0,0,r*2);
  advance(state,{lateral:1},1);const p=state.game.player.position;
  results.push({angle:p.angleTo(new Vector3(0,0,1)),speed:state.game.player.velocity.length()});
 }
 assert.ok(results[1].angle<results[0].angle*.45,'giants do not orbit like a scaled-up small ball');
 assert.ok(results[1].speed>results[0].speed*2,'the longer crossing still covers more kilometres');
});

test('local gravity follows inverse square, points inward and subtracts external frame acceleration',()=>{
 const earth=new Vector3(),centres={earth},region={body:'earth',worlds:['earth']};
 const g=r=>localGravity(new Vector3(r,0,0),centres,region,new Vector3());
 for(const r of [10000,20000])assert.ok(Math.abs(g(r).x+GM.earth/r**2*(1+1.5*.00108263*(6378.137/r)**2))<1e-14);
 const pole=localGravity(new Vector3(0,10000,0),centres,region,new Vector3());assert.ok(Math.abs(pole.y+GM.earth/1e8*(1-3*.00108263*(6378.137/10000)**2))<1e-14);
 const external={earth,moon:new Vector3(400000,0,0)};
 const withMoon=localGravity(earth,external,{body:'earth',worlds:['moon']},new Vector3());
 assert.ok(withMoon.length()<1e-14,'the external pull at the frame origin cancels');
});
test('released from rest accelerates towards Earth, and braking can hold station',()=>{
 const s=setup(),start=s.game.player.position.clone();advance(s,{},2);
 assert.ok(s.game.player.velocity.z<0);assert.ok(s.game.player.position.z<start.z);
 advance(s,{brake:true},1);assert.ok(s.game.player.velocity.length()<.00001);
});

test('opposing thrust removes the old heading before building the reverse coast',()=>{
 const s=setup();s.game.player.velocity.set(1500,0,0);const before=s.game.player.velocity.clone();
 advance(s,{lateral:-1},.08);const reverse=before.x-s.game.player.velocity.x;
 s.game.player.velocity.copy(before);s.game.drive.set(0,0,0);advance(s,{lateral:1},.08);
 assert.ok(reverse>(s.game.player.velocity.x-before.x)*1.8);
});
test('coast clock does not accelerate controls or persist after a pilot override',()=>{
 const s=setup();seedEncounterCoast(s.game,s.world);const q=s.game.player.quaternion.clone();advance(s,{coastTime:true},.5);
 assert.equal(s.game.actualRate,120);assert.ok(Math.abs(s.game.localSeconds-60)<1e-8&&Math.abs(s.game.chapterTime-.5)<1e-8);assert.deepEqual(s.game.player.quaternion,q);
 for(const control of [{yaw:.01},{thrust:1},{roll:.1},{brake:true},{observe:true}]){
  advance(s,{coastTime:true,...control},1/60);assert.equal(s.game.actualRate,1);advance(s,{coastTime:true},1/60);assert.equal(s.game.actualRate,1);
  advance(s,{},1/60);advance(s,{coastTime:true},1/60);assert.equal(s.game.actualRate,120);
 }
 s.game.timePaused=true;const pos=s.game.player.position.clone();advance(s,{coastTime:true},1/30);assert.equal(s.game.actualRate,0);assert.deepEqual(s.game.player.position,pos);
});
test('fast coast drops to normal before either boundary even with a high assisted velocity',()=>{
 for(const outer of [false,true]){
  const s=setup(),r=outer?encounterContext(s.game).region.radius:BODY_DATA.earth.radius*CLOSE_PASS.earth;
  s.game.player.position.set(0,0,r+(outer?-200:200));s.game.player.velocity.set(0,0,outer?1500:-1500);
  advance(s,{coastTime:true},.1);assert.equal(s.game.actualRate,1);assert.ok(Math.abs(s.game.localSeconds-.1)<1e-9);assert.ok(!s.game.proximityLimited&&!s.game.explorationBoundary.limited);
 }
 const s=setup();s.game.chapter=3;s.world.bodyPositions.voyager=new Vector3();advance(s,{coastTime:true},.1);assert.equal(s.game.actualRate,1);
});

test('pad attitude builds, glides, counter-steers and brakes independently of frame rate',()=>{
 const hzs=[10,30,60,120],paths=[];
 for(const hz of hzs){
  function pilot(freeLook=false){const {game}=setup();game.freeLook=freeLook;
   const fly=(seconds,rate=0,brake=false,padTurn=2)=>{for(let i=0;i<Math.round(seconds*hz);i++)stepAttitude(game,{...idle,yaw:rate/hz,padTurn,brake},1/hz);};
   return {game,fly};}
  const {game,fly}=pilot();fly(.1,1.53);assert.ok(game.angular.y>.8&&game.angular.y<1);fly(.9,1.53);
  const atRelease=game.player.quaternion.clone();fly(.2);assert.ok(game.angular.y>.57&&game.angular.y<.66);const glide=game.player.quaternion.angleTo(atRelease);
  assert.ok(glide>.19&&glide<.21);fly(.1,-1.53);assert.ok(game.angular.y<-.6);paths.push(game.player.quaternion.clone());
  const braked=pilot(true),ship=braked.game.player.quaternion.clone();braked.fly(1,1.53);const release=braked.game.look.clone();braked.fly(.2,0,true);
  assert.ok(braked.game.angular.y<.013);assert.ok(braked.game.look.angleTo(release)<glide/3);assert.ok(braked.game.player.quaternion.angleTo(ship)<1e-7);
 }
 for(const q of paths)assert.ok(q.angleTo(paths[0])<1e-7);
});
test('a new mouse turn takes back just its axis while released controller roll keeps gliding',()=>{
 const {game}=setup(),dt=1/60;
 for(let i=0;i<60;i++)stepAttitude(game,{...idle,yaw:dt,roll:.68,padTurn:6},dt);
 for(let i=0;i<6;i++)stepAttitude(game,{...idle,yaw:-dt},dt);
 assert.ok(game.angular.y<-.9);assert.ok(game.angular.z>.4&&game.angular.z<.5);
});

test('an unpowered approach eases before either exploration limit without stopping a sideways pass',()=>{
 for(const outer of [false,true]){
  const s=setup(),edge=outer?encounterContext(s.game).region.radius:BODY_DATA.earth.radius*CLOSE_PASS.earth;
  s.game.player.position.set(0,0,edge+(outer?-240:240));s.game.player.velocity.set(80,0,outer?900:-900);
  advance(s,{},.15);assert.ok(Math.abs(s.game.player.velocity.z)<800);assert.ok(Math.abs(s.game.player.velocity.z)>50);assert.ok(s.game.player.velocity.x>75);
  assert.ok(outer?s.game.player.position.length()<edge:s.game.player.position.length()>edge);
 }
});

test('two seconds retreating from the arrival view stay within five percent of starting range',()=>{
 for(const [chapter,id,other,distance] of [[0,'earth','moon',1.8],[1,'jupiter','io',1.67]]){
  const state=setup(),{game,world}=state,r=BODY_DATA[id].radius;
  game.chapter=chapter;world.bodyPositions={[id]:new Vector3(),[other]:new Vector3(1e6,0,0)};
  game.player.position.set(0,0,r*distance);game.tracking=id;const start=game.player.position.length();advance(state,{thrust:-1},2);
  const change=game.player.position.length()/start-1;assert.ok(change>0&&change<.05,`${id}: ${(change*100).toFixed(2)}%`);
  advance(state,{brake:true},3);assert.ok(game.player.velocity.length()<1);
 }
});
