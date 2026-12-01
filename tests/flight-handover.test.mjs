import test from 'node:test';import assert from 'node:assert/strict';
import {Quaternion,Vector3} from '../vendor/three/three.core.js';
import {createFirstFlight} from '../src/ui/first-flight.js';import {gamepadLayout} from '../src/gamepad-layout.js';
import {createPassageHelm} from '../src/passage-helm.js';
const layout=gamepadLayout(),idle={thrust:0,lateral:0,vertical:0,padTurn:0};
test('first flight waits indefinitely for the current action, a real release, and time to read the acknowledgement',()=>{
 const tick=createFirstFlight(),pilot={};const frames=(n,s)=>{let last;for(let i=0;i<n;i++)last=tick(pilot,{...idle,...s},layout,.1);return last;};
 assert.equal(frames(300,{padTurn:7}).number,'01 / 05');frames(2,{thrust:1});assert.ok(!frames(10,{}).done);
 assert.ok(!frames(8,{thrust:1}).done);assert.ok(frames(20,{}).done);assert.equal(pilot.introStep,undefined);frames(11,{});assert.equal(pilot.introStep,1);
 for(const s of [{lateral:1},{vertical:-1},{padTurn:2,padSteer:.5},{padTurn:4}]){const initial=pilot.introStep;assert.ok(frames(20,s).done);assert.equal(pilot.introStep,initial);frames(51,{});assert.equal(pilot.introStep,initial+1);}
 assert.equal(tick(pilot,idle,layout,.1),null);const resumed={introStep:2};assert.match(createFirstFlight()(resumed,idle,gamepadLayout('classic'),.1).cue,/left stick/);
});
test('tiny right-stick drift does not complete a turn while the pilot reads',()=>{
 const pilot={introStep:3},step=createFirstFlight();for(let i=0;i<150;i++)assert.ok(!step(pilot,{...idle,padTurn:2,padSteer:.008},layout,.1).done);
 assert.equal(pilot.introStep,3);let cue;for(let i=0;i<8;i++)cue=step(pilot,{...idle,padTurn:2,padSteer:.12},layout,.1);assert.ok(cue.done);
});
const world={bodyPositions:{earth:new Vector3(0,0,-70000)}};
const game=()=>({player:{position:new Vector3(),quaternion:new Quaternion()},look:new Quaternion(),angular:new Vector3()});
test('passage pace, strafe and inertial turns integrate consistently at 10, 30 and 120 Hz',()=>{
 function simulate(fps){const h=createPassageHelm(),g=game(),dt=1/fps;let elapsed=0;h.takeControls(g);
  for(let i=0;i<fps*2;i++){g.player.position.set(0,0,0);g.player.quaternion.identity();const on=i<fps;elapsed+=h.clock(on?1:0,dt)*dt;h.apply(g,world,{lateral:on?.7:0},dt);}
  const first=h.checkpoint();for(let i=0;i<fps*2;i++){g.player.position.set(0,0,0);g.player.quaternion.identity();h.apply(g,world,{yaw:i<fps?dt:0,padTurn:2},dt);}return {elapsed,first,q:g.player.quaternion};}
 const a=simulate(120);for(const fps of [10,30]){const b=simulate(fps);assert.ok(Math.abs(a.elapsed-b.elapsed)<1e-9);assert.ok(Math.abs(a.first.offset[0]-b.first.offset[0])<1e-8);assert.ok(a.q.angleTo(b.q)<1e-6);}
});
test('a held track still allows steering; releasing the stick retains the heading and a saved pilot owns it after reload',()=>{
 const g=game(),h=createPassageHelm();g.timePaused=true;h.takeControls(g);for(let i=0;i<60;i++)h.apply(g,world,{yaw:.012,padTurn:2,lateral:1},1/60);
 const saved=h.checkpoint(),restored=createPassageHelm(saved);assert.ok(saved.spin[1]>.5);assert.deepEqual(saved.offset,[0,0,0]);
 g.player.quaternion.identity();restored.apply(g,world,{},0);assert.ok(g.player.quaternion.angleTo(new Quaternion(...saved.attitude))<1e-6);
 restored.recenter();for(let i=0;i<120;i++){g.player.quaternion.identity();restored.apply(g,world,{},1/60);}assert.ok(!restored.manual);
});
