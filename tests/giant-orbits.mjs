// Independent equatorial circular-orbit solution for the two oblate giants.
// Optional argument: an old checkout for a matched, camera-only A/B experiment.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {Vector3,Quaternion} from '../vendor/three/three.core.js';
import * as live from '../src/flight-controller.js';
const old=process.argv[2]&&await import(pathToFileURL(resolve(process.argv[2],'src/flight-controller.js')));
const idle={thrust:0,lateral:0,vertical:0,yaw:0,pitch:0,roll:0,brake:false,observe:false};
for(const [id,moon,chapter,r,mu,j2,R,ra,dec] of [['jupiter','io',1,140000,126686531.9003704,.01469657,71492,268.06,64.5],['saturn','titan',2,195000,37931206.23436167,.016290573,60330,40.589,83.537]]){
 const radians=Math.PI/180,pole=new Vector3(Math.cos(dec*radians)*Math.cos(ra*radians),Math.sin(dec*radians),-Math.cos(dec*radians)*Math.sin(ra*radians));
 const radial=new Vector3(1,0,0).cross(pole).normalize(),tangent=pole.clone().cross(radial).normalize();
 // On the equator, radial acceleration is mu/r² [1+3/2 J2 (R/r)²].
 const speed=Math.sqrt(mu/r*(1+1.5*j2*(R/r)**2)),period=2*Math.PI*r/speed;
 const p0=radial.clone().multiplyScalar(r),v0=tangent.clone().multiplyScalar(speed),world={bodyPositions:{[id]:new Vector3(),[moon]:new Vector3(1e15,0,0)}};
 function run(controller,tracking,seconds,rate=1){
  const g={chapter,tracking,player:{position:p0.clone(),velocity:new Vector3(),quaternion:new Quaternion()},look:new Quaternion(),angular:new Vector3(),elapsed:0,chapterTime:0,idle:0,stable:0};
  controller.initialiseEncounter(g,world);g.player.velocity.copy(v0);
  const clock=seconds/rate,n=Math.ceil(clock/.05),dt=clock/n,sample={...idle,coastTime:rate>1};let maxRadialErrorKm=0;
  for(let i=0;i<n;i++){controller.stepManualFlight(g,world,sample,dt);maxRadialErrorKm=Math.max(maxRadialErrorKm,Math.abs(g.player.position.length()-r));}
  assert.ok(Math.abs(g.localSeconds-seconds)<1e-5);return {...g.player,maxRadialErrorKm};
 }
 const split=controller=>{const a=run(controller,null,60),b=run(controller,id,60);return a.position.distanceTo(b.position);};
 const liveSplit=split(live),oldSplit=old?split(old):null;assert.equal(liveSplit,0);if(old)assert.ok(oldSplit>.1);
 const orbit=run(live,null,period,120),closureKm=orbit.position.distanceTo(p0);
 assert.ok(closureKm<.05&&orbit.maxRadialErrorKm<.01&&orbit.velocity.distanceTo(v0)<.00001);
 console.log({id,oldCameraSplitKm:oldSplit,currentCameraSplitKm:liveSplit,periodHours:period/3600,closureKm,maxRadialErrorKm:orbit.maxRadialErrorKm});
}
