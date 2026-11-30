import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,BASE_URL} from './browser.mjs';
const baseline=process.argv.includes('--baseline'),view=process.argv.includes('--chase')?'chase':'probe';
const out=`tests/screenshots/lunar-pilot/${baseline?'before':'after'}${view==='chase'?'-chase':''}`;
await fs.mkdir(out,{recursive:true});const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({locale:'en-US',viewport:{width:1000,height:640}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${BASE_URL}/?test=1`,{waitUntil:'commit'});await page.waitForFunction(()=>window.__cosmos,null,{timeout:180000});
 await page.addStyleTag({content:'#toast{visibility:hidden!important}'});
 await page.evaluate(async view=>{
  const {world:w,game:g,startChapter}=__cosmos,{Matrix4,Vector3}=await import('three');startChapter(0,0,'moon');g.view=view;
  const m=w.bodyPositions.moon;g.player.position.copy(m).addScaledVector(m.clone().normalize(),g.radius*2.3);
  g.player.quaternion.setFromRotationMatrix(new Matrix4().lookAt(g.player.position,m,new Vector3(0,1,0)));w.followReady=false;
  // Tangential coast on the night side; do not hold the simulation clock.
  const tangent=new Vector3(1,0,0).applyQuaternion(g.player.quaternion);g.player.velocity.copy(tangent).multiplyScalar(.8);
 },view);
 await page.keyboard.press('h');await page.waitForFunction(()=>!__cosmos.game.showHud&&getComputedStyle(document.querySelector('#hud')).opacity==='0');
 const frames=n=>page.evaluate(n=>new Promise(r=>{const tick=()=>--n?requestAnimationFrame(tick):r();requestAnimationFrame(tick);}),n);
 const state=()=>page.evaluate(()=>{const {game:g,world:w}=__cosmos;return {position:g.player.position.toArray(),attitude:g.player.quaternion.toArray(),camera:w.camera.quaternion.toArray(),track:g.tracking,locked:!!document.pointerLockElement,stage:g.stage};});
 const first=await state();await frames(7);const coast=await state();assert.deepEqual(coast.attitude,first.attitude);assert.notDeepEqual(coast.position,first.position);assert.equal(coast.track,null);
 const picture=await page.screenshot({path:`${out}/moon-night.png`});
 const terrain=await page.evaluate(async base64=>{const image=await createImageBitmap(new Blob([Uint8Array.from(atob(base64),x=>x.charCodeAt(0))],{type:'image/png'}));const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.drawImage(image,400,220,200,200,0,0,128,128);image.close();const p=ctx.getImageData(0,0,128,128).data,values=[];for(let i=0;i<p.length;i+=4)values.push(p[i]);values.sort((a,b)=>a-b);return {low:values[1638],median:values[8192],high:values[14745]};},picture.toString('base64'));
 await page.keyboard.press('Escape');await page.locator('#panel[data-view=pause]').waitFor();await page.click('[data-action=resume]');await frames(5);
 const resume=await state();console.log({baseline,view,terrain,lockedAfterResume:resume.locked});
 if(!baseline){assert.equal(resume.locked,false,'resuming must not capture the mouse');assert.ok(terrain.high<=3,'unlit terrain must occult the stars; no synthetic fill: '+JSON.stringify(terrain));}
 if(!baseline){
  const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,v,i)=>s+v*b[i],0))));
  await page.mouse.move(360,300);await frames(3);const resting=await state();assert.ok(angle(resting.camera,coast.camera)<.002,'crossing the menu boundary must not change the sightline');
  await page.mouse.move(470,300,{steps:5});await frames(20);const turned=await state();assert.ok(angle(turned.camera,resting.camera)>.12,'button-free mouse steering');
  await page.mouse.click(470,300);await page.waitForFunction(()=>document.pointerLockElement===__cosmos.world.canvas);
  await page.keyboard.press('l');await frames(4);assert.equal((await state()).track,'moon');
  await page.mouse.move(530,310,{steps:4});await frames(24);const manual=await state();assert.equal(manual.track,null);assert.equal(manual.stage,'encounter');
  await frames(20);const settled=await state();assert.ok(angle(settled.camera,manual.camera)<.003,'no return to a target while coasting');
  await page.screenshot({path:`${out}/moon-after-turn.png`});
  await page.evaluate(()=>document.exitPointerLock());await page.locator('#panel[data-view=pause]').waitFor();
  await page.click('[data-action=resume]');await frames(5);assert.equal((await state()).locked,false,'no recapture after explicit unlock');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
