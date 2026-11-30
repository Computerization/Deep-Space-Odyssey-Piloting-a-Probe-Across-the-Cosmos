import {chromium,BASE_URL} from './browser.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:[]});
const dir=process.env.COSMOS_REVIEW_DIR;if(dir)await mkdir(dir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},locale:'en-US',reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});const key=k=>page.keyboard.press(k),wait=f=>page.waitForFunction(f,null,{timeout:90000});
 await page.goto(BASE_URL+'/?test=1');await wait(()=>window.__cosmos);
 if(process.argv.includes('--offline')){await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});await wait(()=>navigator.serviceWorker.controller);await page.context().setOffline(true);await page.reload();await wait(()=>window.__cosmos&&!navigator.onLine);}
 await page.click('#begin');await key('n');await key('i');await page.click('[data-action=gravity-coast]');await page.click('#coast-step');const fall=await page.locator('#coast-gap').innerText();assert.match(fall,/^15\d m$/);
 await page.click('[data-speed="100"]');await page.click('#coast-play');await page.waitForTimeout(400);assert.notEqual(await page.locator('#coast-time').innerText(),'0 s');await page.click('#coast-finish');assert.match(await page.locator('#coast-reading').innerText(),/One turn/);if(dir)await page.screenshot({path:dir+'/coast.jpg'});await page.locator('#coast-speed').fill('140');await page.click('#coast-finish');assert.match(await page.locator('#coast-reading').innerText(),/Still climbing/);await page.click('[data-action=resume]');
 const stats=await page.evaluate(async()=>{const a=__cosmos,g=a.game,w=a.world,results=[],{trajectoryState}=await import('/src/trajectory.js');
  const revisit={chapter:2,study:'titan',name:'Titan'};
  for(const [c,study,target] of [[0,null],[1,null],[2,'titan'],[2,null],[3,null],[4,null],[2,null,revisit]]){a.startChapter(c,0,study);g.view='probe';w.setFov(43);const entry=g.player.position.clone(),att=g.player.quaternion.clone().multiply(g.look);a.beginTransit(0,target);g.timePaused=true;const t=g.transit;
   const departingCaption=document.querySelector('#passage-caption').textContent;let ephemerisError=0;
   let q=att.clone(),maxTurn=0,minRange=Infinity,when=0;const before=g.player.position.distanceTo(entry),entryAngle=q.angleTo(g.player.quaternion.clone().multiply(g.look));
   for(let i=0;i<1001;i++){t.progress=i/1000;a.updateFlight(0,a.zeroInput);if(target&&i===500){for(const id of ['earth','moon','jupiter','io','saturn','titan']){const rows=[3,2].map(k=>{const r=w.ephemeris.objects[id][k];return [r.jd,...r.position,...r.velocity];});const [x,y,z]=trajectoryState(rows,t.jd).position;const v=w.bodyPositions[id];ephemerisError=Math.max(ephemerisError,Math.hypot(v.x-x,v.y-z,v.z+y));}}
    const orientation=g.player.quaternion.clone().multiply(g.look);const turn=q.angleTo(orientation)*180/Math.PI;if(turn>maxTurn){maxTurn=turn;when=i;}q=orientation;for(const id of ['earth','jupiter','saturn','titan','moon','io'])minRange=Math.min(minRange,g.player.position.distanceTo(w.bodyPositions[id])/w.bodies[id].data.radius);}
   if(target&&!departingCaption.includes('Rewinding'))throw Error(departingCaption);
   results.push({ephemerisError,name:target?'Titan revisit':t.name,minRange,maxTurn,when,before,entryAngle,arrival:g.player.position.distanceTo(t.arrival),stage:g.stage});
  }
  a.startChapter(0,0,'moon');a.beginTransit();if(document.querySelector('#passage-caption').textContent.includes('oceans'))throw Error('Earth departure caption on a lunar departure');
  return results;});console.table(stats);for(const s of stats){assert.equal(s.stage,'encounter');assert.ok(s.before<.001&&s.entryAngle<1e-6&&s.arrival<.001,JSON.stringify(s));assert.ok(s.maxTurn<2&&s.minRange>1&&s.ephemerisError<.001,JSON.stringify(s));}
 await page.evaluate(()=>{__cosmos.startChapter(0);__cosmos.game.view='probe';});await key('n');await wait(()=>__cosmos.game.transit.progress>.012);await key('Space');await wait(()=>__cosmos.game.timePaused);
 const hold=await page.evaluate(()=>__cosmos.game.transit.progress);await page.waitForTimeout(220);assert.equal(await page.evaluate(()=>__cosmos.game.transit.progress),hold);assert.equal(await page.evaluate(()=>__cosmos.world.lastRender.options.view),'probe');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cosmos-voyager-save-v2')));await page.reload();await wait(()=>window.__cosmos);await page.click('#continue');await wait(()=>__cosmos.game.stage==='transit');
 const restored=await page.evaluate(()=>[__cosmos.game.player.position.toArray(),__cosmos.game.transit.progress,__cosmos.game.view,__cosmos.game.timePaused,__cosmos.game.experience.seen]);assert.deepEqual(restored.slice(0,4),[saved.position,hold,'probe',true]);assert.ok(restored[4].includes('orbit-earth'));
 await key('Space');await wait(()=>!__cosmos.game.timePaused);await wait(()=>__cosmos.game.transit.progress>.045);
 if(dir)for(const p of [0,.08,.16,.3,.5,.8,.91,.965,.995]){await page.evaluate(p=>{const a=__cosmos;a.game.timePaused=true;a.game.transit.progress=p;a.updateFlight(0,a.zeroInput);},p);await page.waitForTimeout(130);await page.screenshot({path:dir+'/pass-'+String(Math.round(1000*p)).padStart(3,'0')+'.jpg'});}
 await key('n');await wait(()=>__cosmos.game.chapter===1&&__cosmos.game.stage==='encounter');
 // Exercise the actual Explore route and let the rendered shot reach Titan on its own clock.
 await page.evaluate(()=>{__cosmos.startChapter(2);__cosmos.game.view='probe';});await key('m');await page.locator('.encounter-studies summary').click();await page.click('[data-action=study][data-value=titan]');
 await wait(()=>__cosmos.game.stage==='transit'&&__cosmos.game.transit.progress>.35);assert.equal(await page.evaluate(()=>__cosmos.world.lastRender.options.view),'probe');
 await key('Space');await wait(()=>__cosmos.game.timePaused);const pose=()=>page.evaluate(()=>[__cosmos.game.transit.jd,...__cosmos.game.player.position.toArray(),...__cosmos.game.player.quaternion.toArray()]);const held=await pose();
 await key('m');await page.locator('#panel[data-view=map] .chart-route').waitFor();assert.match(await page.locator('.chart-route').innerText(),/Titan/);await key('Escape');await wait(()=>__cosmos.game.mode==='play');assert.deepEqual(await pose(),held);await key('Space');
 await wait(()=>__cosmos.game.stage==='encounter'&&__cosmos.game.study==='titan');const range=await page.evaluate(()=>{const w=__cosmos.world;return __cosmos.game.player.position.distanceTo(w.bodyPositions.titan)/w.bodies.titan.data.radius;});assert.ok(range>2.3&&range<2.5,`Titan arrival: ${range} radii`);
 if(dir)await page.screenshot({path:dir+'/titan-revisit-arrival.jpg'});
 assert.deepEqual(errors,[]);console.log('Six forward legs and the Saturn–Titan revisit, camera handoff, live playback, hold/skip and gravity coast passed.');
}finally{await browser.close();}
