import test from 'node:test';import assert from 'node:assert/strict';
import {gravityCoast} from '../src/gravity-coast.js';import {GM} from '../src/propulsion.js';import {BODY_DATA} from '../src/mission.js';
for(const id of ['earth','moon','jupiter','io','saturn','titan'])test(`${id}: free fall, circular orbit and escape share one scale and clock`,()=>{
 const R=BODY_DATA[id].radius,r=1.8*R,mu=GM[id],drop=gravityCoast(mu,r,R,0),orbit=gravityCoast(mu,r,R,1),fast=gravityCoast(mu,r,R,1.5);
 assert.ok(Math.abs(drop.at(10).separation/(.5*mu/r**2*100)-1)<.0002);assert.ok(drop.hit);assert.ok(drop.at(drop.seconds).altitude<1e-6);
 const analytic=Math.sqrt(r**3/(2*mu))*(Math.acos(Math.sqrt(R/r))+Math.sqrt(R/r*(1-R/r)));assert.ok(Math.abs(drop.seconds/analytic-1)<1e-5);
 assert.equal(orbit.hit,false);assert.ok(Math.abs(orbit.seconds/(2*Math.PI*Math.sqrt(r**3/mu))-1)<1e-12);const end=orbit.at(orbit.seconds);assert.ok(Math.hypot(end.x,end.y+1)<.00015);assert.ok(!fast.hit&&fast.at(fast.seconds).altitude>r);
});
