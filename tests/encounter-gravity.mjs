// Real encounter entry states in desktop Chrome. Compare an actual released
// probe with the straight-line continuation of precisely the same velocity.
import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({locale:'en-US',viewport:{width:1100,height:740}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});await page.waitForFunction(()=>window.__cosmos,null,{timeout:180000});
 const result=await page.evaluate(async()=>{
  const {game:g,world:w,startChapter,zeroInput}=__cosmos,{stepManualFlight,localGravity}=await import('/src/flight-controller.js');
  const {encounterContext}=await import('/src/encounter-context.js'),{GM}=await import('/src/propulsion.js');
  const runs=[];
  for(const [chapter,study] of [[0,null],[1,null],[2,null],[0,'moon'],[1,'io'],[2,'titan']]){
   startChapter(chapter,0,study);g.mode='loading';const region=encounterContext(g).region,id=region.body,p=g.player.position,v=g.player.velocity,c=w.bodyPositions[id];
   const start=p.clone(),inward=c.clone().sub(p).normalize(),v0=v.clone(),g0=localGravity(p,w.bodyPositions,region,p.clone()),r=p.distanceTo(c),dt=.05;
   // Independent point-mass differential sum (no J2). At Io's study location
   // Jupiter's tide is material; comparing only GM_io/r² would be incorrect.
   const expected=p.clone().set(0,0,0),d=p.clone();for(const [source,mu] of Object.entries(GM)){
    const centre=w.bodyPositions[source];if(!centre)continue;d.copy(centre).sub(start);expected.addScaledVector(d,mu/d.length()**3);
    if(source!==id){d.copy(centre).sub(c);expected.addScaledVector(d,-mu/d.length()**3);}
   }
   for(let n=0;n<1200;n++)stepManualFlight(g,w,zeroInput,dt);
   const deflection=p.clone().sub(start).addScaledVector(v0,-60),bend=deflection.dot(inward),angle=v0.angleTo(v)*180/Math.PI;
   // Re-enter, coast for exactly the same local minute at 120x, compare the live states.
   const slowP=p.clone(),slowV=v.clone();startChapter(chapter,0,study);g.mode='loading';const attitude=g.player.quaternion.clone();
   for(let i=0;i<10;i++)stepManualFlight(g,w,{...zeroInput,coastTime:true},dt);
   runs.push({id,rangeKm:r,g:g0.dot(inward)*1000,pointMasses:expected.dot(inward)*1000,bendKm:bend,angleDeg:angle,seconds:g.localSeconds,rate:g.actualRate,positionErrorKm:p.distanceTo(slowP),speedError:v.distanceTo(slowV),sameAttitude:g.player.quaternion.equals(attitude)});
  }return runs;
 });
 console.table(result);for(const row of result){assert.ok(row.g>0&&Math.abs(row.g/row.pointMasses-1)<.012,row.id);assert.ok(Math.abs(row.bendKm/(.5*row.g/1000*60**2)-1)<.025&&row.angleDeg>0,row.id);assert.ok(Math.abs(row.seconds-60)<1e-7&&row.rate===120&&row.positionErrorKm<.002&&row.speedError<.00001&&row.sameAttitude);}
 // Use the actual key, render loop and ordinary lens. A moving world with an
 // unchanged camera attitude is evidence of a flyby, not an auto-pan.
 await page.evaluate(()=>{__cosmos.startChapter(1);__cosmos.game.view='probe';});
 await page.getByText('Hold Y · Coast 120×',{exact:true}).waitFor();
 const view=()=>page.evaluate(()=>{const {world:w,game:g}=__cosmos;const a=w.project(w.bodyPositions.jupiter,g.player);return {x:a.x,y:a.y,angle:g.player.quaternion.toArray(),time:g.localSeconds,rate:g.actualRate,tracking:g.tracking,fov:w.camera.fov};});
 const before=await view();await page.keyboard.down('y');await page.waitForFunction(t=>__cosmos.game.localSeconds>t+300,before.time,{timeout:60000});
 const after=await view();assert.equal(after.rate,120);assert.equal(after.fov,58);assert.deepEqual(after.angle,before.angle);assert.equal(after.tracking,null);assert.ok(Math.hypot(after.x-before.x,after.y-before.y)>.02);assert.match(await page.locator('#safety').textContent(),/120×/);
 await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>__cosmos.game.actualRate===1);await page.keyboard.up('ArrowRight');await page.keyboard.up('y');
 await page.keyboard.down('y');await page.waitForFunction(()=>__cosmos.game.actualRate===120);await page.keyboard.press('Escape');await page.keyboard.up('y');await page.keyboard.press('Escape');await page.waitForFunction(()=>__cosmos.game.mode==='play'&&__cosmos.game.actualRate===1);
 console.log('Jupiter ordinary lens change in normalized screen position:',after.x-before.x,after.y-before.y);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
