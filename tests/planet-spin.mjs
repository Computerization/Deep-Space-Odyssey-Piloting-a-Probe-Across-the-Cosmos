import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {chromium,BASE_URL} from './browser.mjs';
const out='tests/screenshots/spin-121';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1000,height:700}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});await page.waitForFunction(()=>window.__cosmos,null,{timeout:180000});
 const report=await page.evaluate(async()=>{
  const a=__cosmos,g=a.game,w=a.world,{rotationClocks}=await import('/src/flight-history.js');a.startChapter(1);g.mode='loading';
  // Same camera, illumination and center in both frames; no drift masquerading as rotation.
  const shot=(clock,player=g.player)=>{w.update(player,0,{view:'probe',time:clock.seconds,spinTime:clock.spinTime,moonTime:clock.moonTime});const cv=document.createElement('canvas');cv.width=300;cv.height=210;const ctx=cv.getContext('2d');ctx.drawImage(w.canvas,0,0,cv.width,cv.height);return {rgb:ctx.getImageData(0,0,cv.width,cv.height).data,png:w.canvas.toDataURL().split(',')[1]};};
  const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i+=4)d+=Math.abs(a[i]-b[i]);return d/(a.length/4);};
  const start={position:g.player.position.clone(),quaternion:g.player.quaternion.clone()},base=shot({seconds:0,spinTime:0,moonTime:0},start),rot0=w.bodies.jupiter.uniforms.rotation.value;
  for(let i=0;i<600;i++)a.updateFlight(.05,a.zeroInput);const end=shot({seconds:g.localSeconds,...rotationClocks(g,g.localSeconds)},start),degrees=360*(rot0-w.bodies.jupiter.uniforms.rotation.value);
  const natural=shot({seconds:30,spinTime:30,moonTime:30},start),score=diff(base.rgb,end.rgb),naturalScore=diff(base.rgb,natural.rgb);
  // Render while steering, then while coasting around the body (attitude remains pilot-owned).
  for(let i=0;i<30;i++){a.updateFlight(.05,{...a.zeroInput,yaw:i<8?.002:0,coastTime:i>8});w.update(g.player,.05,{spinTime:g.spinTime,time:g.localSeconds,moonTime:g.moonTime});}
  a.startChapter(0,0,'moon');g.mode='loading';shot({seconds:0,spinTime:0,moonTime:0});const updates=w.lunarShadow.updates;
  for(let i=1;i<=12;i++){a.updateFlight(.05,a.zeroInput);w.update(g.player,.05,{view:'probe',time:g.localSeconds,spinTime:g.spinTime,moonTime:g.moonTime});}
  const moonAngle=w.bodies.moon.group.rotation.y,reliefReady=w.bodies.moon.uniforms.reliefVisibilityReady.value,rebakes=w.lunarShadow.updates-updates;
  a.startChapter(1);return {base:base.png,end:end.png,degrees,score,naturalScore,moonAngle,rebakes,reliefReady,error:w.renderer.getContext().getError()};
 });
 for(const k of ['base','end']){await fs.writeFile(`${out}/jupiter-${k}.png`,Buffer.from(report[k],'base64'));delete report[k];}
 assert.ok(Math.abs(report.degrees-7.2544)<.03&&report.score>report.naturalScore*2,JSON.stringify(report));assert.ok(report.moonAngle>0&&report.rebakes===0&&report.reliefReady===1&&!report.error,JSON.stringify(report));
 await page.click('#pause-button');await page.click('[data-action=settings]');await page.click('[data-settings-tab=picture]');const select=page.locator('#spinMode');assert.equal(await select.inputValue(),'exploration');await page.waitForFunction(()=>document.querySelector('label[for=spinMode]').textContent.includes('天体自转'));
 const clock=()=>page.evaluate(()=>{const g=__cosmos.game;return [g.spinTime,g.localSeconds]});const held=await clock();await select.selectOption('reference');assert.deepEqual(await clock(),held);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cosmos-settings-v1')).spinMode),'reference');
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.waitForFunction(t=>__cosmos.game.localSeconds>t+.2,held[1]);const [v,t]=await clock();assert.ok(Math.abs((v-held[0])-(t-held[1]))<1e-6);
 // A v120 checkpoint must reopen with the exact previous phases, not with
 // retrospective 24x rotation, and both clocks must then continue forward.
 const restored=await page.evaluate(async()=>{const {game:g,world:w,startJourney,startChapter,updateFlight,zeroInput}=__cosmos;
  startChapter(1,0,'io');const key='cosmos-voyager-save-v2',save=JSON.parse(localStorage.getItem(key));save.localSeconds=50000;save.timePaused=true;delete save.spinTime;delete save.moonTime;delete save.history;localStorage.setItem(key,JSON.stringify(save));await startJourney(true);
  const saved=[g.spinTime,g.moonTime],p=g.player.position.toArray();g.timePaused=false;for(let i=0;i<10;i++)updateFlight(.05,zeroInput);w.update(g.player,0,{time:g.localSeconds,spinTime:g.spinTime,moonTime:g.moonTime});return {saved,after:[g.spinTime,g.moonTime],radians:w.bodies.io.group.rotation.y,restored:p.every((v,i)=>v===save.position[i])};});
 assert.deepEqual(restored.saved,[50000,0]);assert.ok(restored.restored&&Math.abs(restored.after[0]-50000.5)<1e-6&&Math.abs(restored.after[1]-.5)<1e-9&&restored.radians>0);
 assert.deepEqual(errors,[]);console.log(report,restored);
}finally{await browser.close();}
