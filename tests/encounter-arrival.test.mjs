import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.core.js';
import {arrivalPosition,arrivalTarget} from '../src/encounter-arrival.js';
import {BODY_DATA,CHAPTERS} from '../src/mission.js';

// A tilted frame and separated centres make a wrong axis, parent or radius visible.
const world={
 bodyPositions:{jupiter:new Vector3(800,500,300),io:new Vector3(300,-900,150),titan:new Vector3(-20,70,18),voyager:new Vector3(15,62,781)},
 getFrame(body){return {center:this.bodyPositions[body],y:new Vector3(0,0,1)};},
 fromFrame({center},[x,y,z],radius){return center.clone().addScaledVector(new Vector3(x,-z,y),radius);}
};

test('a resumed Io observation uses the moon’s frame and radius within the Jupiter chapter',()=>{
 const last=CHAPTERS[1].tasks.find(t=>t.frameBody==='io'),[x,y,z]=last.point;
 const entry=arrivalPosition(world,{chapter:1},last);
 assert.deepEqual(entry,world.bodyPositions.io.clone().addScaledVector(new Vector3(x,-z,y),BODY_DATA.io.radius));
});

test('Titan uses its playable entry and horizon even when Saturn task history is present',()=>{
 const titan=world.bodyPositions.titan.clone(),visit={chapter:2,study:'titan'};
 const fromPassage=arrivalPosition(world,visit),fromChapter=arrivalPosition(world,visit,{point:[9,9,9],frameBody:'saturn'});
 assert.deepEqual(fromChapter,fromPassage);
 assert.deepEqual(fromPassage,titan.clone().addScaledVector(new Vector3(.55,-2.3,.17),BODY_DATA.titan.radius));
 assert.deepEqual(arrivalTarget(world,'titan'),titan.clone().addScaledVector(new Vector3(0,0,1),.51*BODY_DATA.titan.radius));
 assert.deepEqual(world.bodyPositions.titan,titan);
});

test('outer stops start at the historical probe position without sharing its mutable vector',()=>{
 for(const chapter of [3,4,5]){
  const entry=arrivalPosition(world,{chapter});
  assert.deepEqual(entry,world.bodyPositions.voyager);assert.notEqual(entry,world.bodyPositions.voyager);
 }
});
