import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';

const offline=process.argv.includes('--offline');
const browser=await chromium.launch({channel:'chrome'});
try{
 const ctx=await browser.newContext({locale:'en-US',viewport:{width:1100,height:700}});
 const page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(BASE_URL).origin)external.push(r.url());});
 const wait=fn=>page.waitForFunction(fn,null,{timeout:120000});
 const at=(id,text)=>page.waitForFunction(([id,text])=>document.querySelector(id)?.textContent.includes(text),[id,text]);
 const back=async()=>{await page.keyboard.press('Escape');await wait(()=>__cosmos.game.mode==='play');};
 const shot=name=>page.screenshot({path:`tests/screenshots/outer-${name}.png`});
 const seen=()=>page.evaluate(()=>__cosmos.game.experience.seen);
 await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});await wait(()=>window.__cosmos);
 if(offline){
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
  await wait(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);
  await page.reload({waitUntil:'commit'});await wait(()=>window.__cosmos);
  const archive=await page.evaluate(async()=>{
   const still=await fetch('assets/archive/plasma-spectrum.jpg');const img=await createImageBitmap(await still.blob());
   const wave=await fetch('assets/archive/interstellar-plasma-compact.mp4',{headers:{Range:'bytes=0-1023'}});
   return [img.width,wave.status,(await wave.arrayBuffer()).byteLength,navigator.onLine];
  });assert.deepEqual(archive,[550,206,1024,false]);
 }
 await at('#begin','New voyage');await page.click('#studio-options summary');await page.click('#landing-language');await at('#begin','开始新航程');
 assert.equal(await page.getAttribute('html','lang'),'zh-CN');await shot('landing');
 await page.click('#chapter-select');await page.locator('[data-action=chapter][data-value="3"]').click();
 await wait(()=>__cosmos.world.earthPoint.visible&&__cosmos.world.earthInFinder(__cosmos.game.player));
 await at('#sun-bearing','太阳');assert.equal(await page.locator('#route-flight').getAttribute('data-stop'),'3');assert.equal(await page.locator('#route-flight').getAttribute('data-next'),'4');assert.ok(await page.locator('#outer-station').isHidden());await shot('pale');
 // Check actual rendered pixels, not just the presence of the scene object. Compare
 // a held camera with and without the point kernel at the projected Earth position.
 const gain=await page.evaluate(()=>{
  const {world:w}=__cosmos,{player,options}=w.lastRender,canvas=w.canvas,patch=document.createElement('canvas');patch.width=patch.height=9;
  const ctx=patch.getContext('2d',{willReadFrequently:true}),e=w.project(w.bodyPositions.earth,player);
  const x=Math.round((1+e.x)*canvas.width/2)-4,y=Math.round((1-e.y)*canvas.height/2)-4;
  const read=pale=>{w.update(player,0,{...options,pale});ctx.drawImage(canvas,x,y,9,9,0,0,9,9);return ctx.getImageData(0,0,9,9).data;};
  const off=read(false),on=read(true);return Math.max(...on.filter((v,i)=>i%4===2).map((v,i)=>Math.max(0,v-off[4*i+2])));
 });assert.ok(gain>30,`Earth point blue-channel gain: ${gain}`);
 const onSun=()=>page.evaluate(()=>{const {world:w,game:g}=__cosmos,s=w.bodies.sun.group.position.clone().project(w.camera),el=document.querySelector('#sun-bearing');return Math.hypot((parseFloat(el.style.left)/100-(1+s.x)/2)*innerWidth,(parseFloat(el.style.top)/100-(1-s.y)/2)*innerHeight);});
 assert.ok(await onSun()<2);await page.keyboard.down('ArrowRight');
 try{await wait(()=>document.querySelector('#sun-bearing').hidden);}finally{await page.keyboard.up('ArrowRight');}
 await page.keyboard.press('x');assert.ok(!(await seen()).includes('3:0'));assert.ok(await page.locator('#panel').isHidden());await shot('turn');
 await page.keyboard.press('l');await wait(()=>__cosmos.world.earthInFinder(__cosmos.game.player));
 await page.keyboard.press('x');await wait(()=>__cosmos.game.experience.seen.includes('3:0'));await at('#earth-bearing','地球');await shot('identified');
 assert.ok(await page.locator('#panel').isHidden());assert.ok(await page.locator('#earth-bearing span').isVisible());
 for(const key of ['g','h']){await page.keyboard.press(key);await wait(()=>document.querySelector('#sun-bearing').hidden&&document.querySelector('#earth-bearing').hidden);assert.ok(await page.evaluate(()=>__cosmos.world.earthPoint.visible));await page.keyboard.press(key);await wait(()=>!document.querySelector('#sun-bearing').hidden);}
 await page.keyboard.press('c');await wait(()=>__cosmos.game.view==='probe');assert.ok(await onSun()<2);
 await page.keyboard.press('n');await wait(()=>__cosmos.game.stage==='transit'&&__cosmos.game.transit.progress>.30);
 assert.ok(await page.locator('#passage-chart').isHidden());assert.ok(await page.locator('#sun-bearing span').isVisible());assert.ok(await page.locator('#earth-bearing').isHidden());assert.ok(await page.evaluate(()=>!__cosmos.world.earthPoint.visible));
 await shot('passage');await page.keyboard.press('n');await at('#outer-station h3','星际空间的音高');
 const strip=await page.locator('#outer-station').boundingBox();assert.ok(strip.y>700*.66&&strip.height<115);assert.equal(await page.locator('#outer-station img,#outer-station svg').count(),0);
 await page.keyboard.press('x');await at('#outer-result','2.1');assert.ok(!(await seen()).includes('4:0'));
 await page.click('#outer-act');await at('#outer-result','2.6');assert.ok((await seen()).includes('4:0'));await wait(()=>[...__cosmos.audio.recordings.keys()].some(m=>m.currentTime>=19&&m.readyState>=2));
 await shot('plasma');await page.keyboard.press('n');await wait(()=>__cosmos.game.stage==='transit');
 await page.keyboard.press('n');await at('#outer-station h3','去程一天');await shot('lightday');
 await page.keyboard.press('x');await page.click('#outer-act');await at('#outer-result','24');assert.ok(!(await seen()).includes('5:0'));
 await page.click('#outer-act');await at('#outer-result','地球收到了');assert.ok(await page.locator('#panel').isHidden());
 await page.keyboard.press('n');await at('#panel-title','航行仍在继续');await page.locator('.end-last').click();await page.locator('[data-action=ending-notes]').click();await page.locator('.record-sleeve summary').focus();await page.keyboard.press('Enter');
 await wait(()=>document.querySelector('.record-sleeve').open);await page.keyboard.press('Escape');await wait(()=>document.querySelector('.end-film')?.dataset.state==='finished');await shot('ending');await back();
 const discoveries=await seen();for(const id of ['3:0','4:0','5:0'])assert.equal(discoveries.filter(x=>x===id).length,1,id);
 await page.keyboard.press('Escape');assert.deepEqual(await page.locator('.pause-menu button').evaluateAll(bs=>bs.map(b=>b.dataset.action)),['resume','guide','settings']);assert.ok(await page.locator('.pause-photos').isHidden());await shot('pause');await page.click('[data-action=settings]');
 const pose=()=>page.evaluate(()=>[__cosmos.game.chapter,...['position','velocity','quaternion'].map(k=>__cosmos.game.player[k].toArray())]);
 const before=await pose();await page.selectOption('#language','en');await at('#panel-title','Settings');await at('#outer-station h3','A day each way');assert.deepEqual(await pose(),before);
 await page.selectOption('#language','zh-CN');await at('#panel-title','设置');await page.reload({waitUntil:'commit'});await wait(()=>window.__cosmos);
 await at('#continue','继续航行');await page.click('#continue');await at('#outer-station h3','去程一天');assert.deepEqual(await seen(),discoveries);
 await page.setViewportSize({width:800,height:600});await shot('compact');await page.keyboard.press('g');await wait(()=>document.querySelector('#outer-station').hidden);
 await page.keyboard.press('g');await wait(()=>!document.querySelector('#outer-station').hidden);
 // Optional saved photographs are surfaced only after the pilot takes one.
 await page.keyboard.press('p');await page.locator('#photo-receipt').waitFor();await page.keyboard.press('Escape');
 await page.locator('.pause-photos').click();await page.locator('.journal-photos').waitFor();await page.keyboard.press('Escape');await wait(()=>document.querySelector('#panel').dataset.view==='pause');await back();
 // From Earth's night side the Sun is behind solid ground, even when centred.
 await page.evaluate(()=>{const a=__cosmos;a.startChapter(0);const {game:g,world:w}=a,earth=w.bodyPositions.earth;g.timePaused=true;g.player.position.copy(earth).addScaledVector(earth.clone().normalize(),15000);g.player.quaternion.copy(w.camera.quaternion);w.camera.lookAt(w.bodyPositions.sun.clone().sub(g.player.position));g.player.quaternion.copy(w.camera.quaternion);w.followReady=false;w.needsRender=true;});
 await wait(()=>__cosmos.world.sunlightFraction===0&&document.querySelector('#sun-bearing').hidden);assert.ok(await page.evaluate(()=>__cosmos.world.project(__cosmos.world.bodyPositions.sun,__cosmos.game.player).angle<.001));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log(`Chrome ${offline?'offline':''}: route, turn, in-sky Earth, Sun bearings, plasma and radio, archive media, outlook, language switch and restored save passed`);
}finally{await browser.close();}
