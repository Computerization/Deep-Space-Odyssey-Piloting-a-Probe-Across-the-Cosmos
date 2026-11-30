// Real desktop Chrome, rendered camera and native key bindings, including the
// existing local simulation (not the upstream quiet HUD or camera transport).
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {chromium,BASE_URL} from './browser.mjs';
const out='tests/screenshots/distance-port';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1050,height:700}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});await page.waitForFunction(()=>window.__cosmos,null,{timeout:180000});
 const ruler=page.locator('#surface-ruler'),length=page.locator('#surface-length'),context=page.locator('#span-context');
 await page.evaluate(()=>{__cosmos.startChapter(1);__cosmos.game.view='probe';});await ruler.waitFor();await page.waitForFunction(()=>document.querySelector('#span-context').textContent.includes('个地球直径'));
 const arrival=await length.textContent();assert.match(arrival,/千米/);await page.screenshot({path:`${out}/jupiter.png`});
 await page.evaluate(()=>{__cosmos.game.chapterTime=9;});await ruler.waitFor({state:'hidden'});
 await page.keyboard.press('l');await ruler.waitFor();await page.keyboard.press('l');await ruler.waitFor({state:'hidden'});
 await page.keyboard.press('z');await ruler.waitFor();await page.evaluate(()=>{__cosmos.game.timePaused=true;});
 const numeric=()=>length.evaluate(n=>Number(n.textContent.replace(/[^0-9]/g,'')));const wide=await numeric();
 await page.evaluate(()=>__cosmos.world.setFov(28));await page.waitForFunction(wide=>Number(document.querySelector('#surface-length').textContent.replace(/[^0-9]/g,''))<wide*.8,wide);const narrow=await numeric();
 await page.keyboard.press('h');await ruler.waitFor({state:'hidden'});await page.keyboard.press('h');await ruler.waitFor();
 await page.evaluate(async()=>{const {game:g}=__cosmos,{Vector3}=await import('three');g.look.setFromAxisAngle(new Vector3(0,1,0),Math.PI);});await ruler.waitFor({state:'hidden'});
 await page.evaluate(async()=>{const a=__cosmos,g=a.game,w=a.world,{Vector3,Matrix4}=await import('three');a.startChapter(2);g.view='probe';g.timePaused=true;g.precision=true;const b=w.bodies.saturn,c=w.bodyPositions.saturn;g.player.position.copy(new Vector3(1.8,2,0).multiplyScalar(b.data.radius).applyQuaternion(b.group.quaternion).add(c));const target=new Vector3(1.8,0,0).multiplyScalar(b.data.radius).applyQuaternion(b.group.quaternion).add(c),up=new Vector3(0,0,-1).applyQuaternion(b.group.quaternion);g.player.quaternion.setFromRotationMatrix(new Matrix4().lookAt(g.player.position,target,up));});
 await page.waitForFunction(()=>!document.querySelector('#surface-ruler').hidden&&document.querySelector('#span-context').textContent==='环平面');await page.screenshot({path:`${out}/rings.png`});
 await page.evaluate(()=>{__cosmos.startChapter(0,0,'moon');__cosmos.game.precision=true;__cosmos.game.view='probe';});await ruler.waitFor();await context.waitFor({state:'hidden'});
 await page.evaluate(()=>__cosmos.startChapter(5));await ruler.waitFor({state:'hidden'});assert.deepEqual(errors,[]);console.log({arrival,wide,narrow,rings:true,moon:true,lookAway:true,deepSpace:true,errors});
}finally{await browser.close();}
