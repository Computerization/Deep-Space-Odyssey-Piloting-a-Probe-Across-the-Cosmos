import test from 'node:test';import assert from 'node:assert/strict';
import {Vector3,Quaternion} from '../vendor/three/three.core.js';
import {initialiseEncounter,stepManualFlight,seedEncounterCoast} from '../src/flight-controller.js';
import {rotationClocks,FlightHistory} from '../src/flight-history.js';
import {surfaceRotation,BODY_DATA} from '../src/mission.js';
const sample={lateral:0,vertical:0,thrust:0,yaw:0,pitch:0,roll:0};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function setup(){const world={bodyPositions:{jupiter:new Vector3(),io:new Vector3(4e5,0,0)}};
 const g={chapter:1,player:{position:new Vector3(0,0,140000),velocity:new Vector3(),quaternion:new Quaternion()},look:new Quaternion(),angular:new Vector3(),elapsed:0,chapterTime:0,idle:0,stable:0};initialiseEncounter(g,world);seedEncounterCoast(g,world);return {g,step:(mode,input)=>stepManualFlight(g,world,{...sample,...input},.1,mode)};}
test('rotation pace is presentation only; held fast coast replaces it, and pause freezes the phase',()=>{
 const a=setup(),b=setup();for(let i=0;i<100;i++){a.step();b.step('reference');}near(a.g.spinTime,240);near(b.g.spinTime,10);near(a.g.moonTime,240);
 for(const ctrl of [{coastTime:true},{thrust:1},{lateral:.5},{brake:true}]){const prev=a.g.spinTime;a.step(undefined,ctrl);b.step('reference',ctrl);near(a.g.spinTime-prev,ctrl.coastTime?12:2.4);assert.deepEqual(a.g.player,b.g.player);near(a.g.localSeconds,b.g.localSeconds);}
 const t=a.g.spinTime;a.step('reference');near(a.g.spinTime,t+.1);a.g.timePaused=true;a.step();near(a.g.spinTime,t+.1);
 for(const id of ['earth','moon','jupiter','io','saturn','titan'])near(surfaceRotation(BODY_DATA[id],BODY_DATA[id].rotationPeriod/4)-surfaceRotation(BODY_DATA[id],0),-.25);
});
test('stored phase survives review and restore; pre-0.121 lunar and Io views were stationary',()=>{
 const {g,step}=setup(),h=new FlightHistory();g.view='probe';h.reset(g);step();h.record(g,1);const first=rotationClocks(g,g.localSeconds);step();h.record(g,1);const saved=h.serialize(g);const copy=new FlightHistory();assert.ok(copy.hydrate(saved,g));assert.ok(copy.restore(g,1));assert.deepEqual(rotationClocks(g,g.localSeconds),first);
 for(const s of saved.samples){delete s.spinTime;delete s.moonTime;}h.samples=saved.samples;h.restore(g,2);near(g.spinTime,g.localSeconds);near(g.moonTime,0);g.timePaused=false;step();near(g.moonTime,2.4);
});
