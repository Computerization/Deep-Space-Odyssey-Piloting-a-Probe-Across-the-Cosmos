// A private Chrome context. Real reloads run the page's unload handler.
import {chromium,BASE_URL} from './browser.mjs';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist']});
const checks=[],issues=[],errors=[],reportDir=process.env.COSMOS_REVIEW_DIR||'tests';await fs.mkdir(reportDir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(e.message));
 const load=async()=>{await page.goto(BASE_URL+'/?test=1');await page.waitForFunction(()=>window.__cosmos,null,{timeout:90000});};
 const reload=async()=>{await page.reload();await page.waitForFunction(()=>window.__cosmos,null,{timeout:90000});};
 const titleOption=async id=>{if(!await page.locator(id).isVisible())await page.click('#studio-options summary');await page.click(id);};
 const stored=()=>page.evaluate(()=>localStorage.getItem('cosmos-voyager-save-v2'));
 const check=(yes,message)=>{(yes?checks:issues).push(message);console.log(yes?'PASS':'FAIL',message);};
 await load();await titleOption('#landing-notes');await reload();check(await stored()===null,'About on a first visit creates no flight');
 await page.evaluate(()=>__cosmos.startChapter(1));await page.keyboard.press('Escape');await page.locator('#panel[data-view=pause]').waitFor();await reload();
 const saved=await stored();await titleOption('#chapter-select');await reload();check(await stored()===saved,'title encounter menu preserves an existing checkpoint byte for byte');
 await titleOption('#begin');await page.locator('#panel[data-view=replace-voyage]').waitFor();await page.keyboard.press('Enter');check(await stored()===saved&&await page.locator('#landing').isVisible(),'cancelling a new voyage retains the previous flight');
 await titleOption('#chapter-select');await page.click('[data-action=chapter][data-value="2"]');await page.locator('#panel[data-view=replace-voyage]').waitFor();await page.keyboard.press('Escape');check(await stored()===saved,'cancelling a title chapter jump retains the previous flight');
 await titleOption('#chapter-select');const atlas=await page.locator('.route-row strong').allTextContents();check(atlas.join('|')==='Earth|Jupiter|Titan|Saturn|Pale Blue Dot|Interstellar space|One light-day','encounter atlas follows all seven actual stops');await page.click('[data-action=chapter][data-value=titan]');await page.click('[data-action=replace-voyage]');await page.waitForFunction(()=>__cosmos.game.mode==='play'&&__cosmos.game.study==='titan');check(await page.locator('#chapter-title').textContent()==='Titan','title encounter selection opens the actual Titan flyby');
 const sample=()=>page.evaluate(()=>{const g=__cosmos.game;return {p:g.player.position.toArray(),q:g.player.quaternion.toArray(),l:g.look.toArray(),v:g.player.velocity.toArray(),fov:__cosmos.world.camera.fov,jd:g.transit.jd,progress:g.transit.progress,paused:g.timePaused};});
 const same=(a,b)=>{const gap=(u,v)=>Math.hypot(...u.map((n,i)=>n-v[i])),aligned=(u,v)=>Math.abs(u.reduce((s,n,i)=>s+n*v[i],0))>.999999999;
  return b.paused&&a.progress===b.progress&&a.jd===b.jd&&gap(a.p,b.p)<.00005&&gap(a.v,b.v)<1e-9&&Math.abs(a.fov-b.fov)<1e-8&&aligned(a.q,b.q)&&aligned(a.l,b.l);};
 const resume=async()=>{await page.click('#continue');await page.waitForFunction(()=>__cosmos.game.stage==='transit');return sample();};
 for(const [study,next,p,format='current'] of [['moon',0,.42],[null,1,.16],[null,1,.83],['moon',0,.53,'unversioned'],[null,1,.13,'incomplete v2'],[null,1,.31,'invalid departure'],[null,1,.12,'missing lens'],['titan',2,.71,'v2 revisit']]){
  await page.evaluate(({study,next,p})=>{const a=__cosmos;a.startChapter(study==='titan'?2:0);a.world.setFov(36);a.game.player.position.addScaledVector(a.world.getFrame('earth').x,2500);a.game.look.setFromAxisAngle(a.world.getFrame('earth').y,.27);a.beginTransit(p,{chapter:next,study,name:study==='titan'?'Titan':study?'Moon':'Jupiter'});a.game.timePaused=true;},{study,next,p});
  const before=await sample();await reload();
  if(format!=='current'){
   // The title screen is read-only. Alter the on-disk checkpoint, then cold-load it.
   const pose=await page.evaluate(format=>{const key='cosmos-voyager-save-v2',s=JSON.parse(localStorage.getItem(key)),t=s.transit;
    if(format==='invalid departure')t.orientation[1]=null;
    else if(format==='missing lens')delete t.fov;
    else if(format==='v2 revisit')t.version=2;
    else {for(const k of ['origin','orientation','look','segmentStart'])delete t[k];if(format==='unversioned')delete t.version;else t.version=2;}
    // The old shot need not coincide with the current shot at the same percentage.
    s.position[0]+=12345;s.velocity[1]+=1.25;s.fov=32;s.attitude=[0,.6,0,.8];s.look=[0,0,0,1];localStorage.setItem(key,JSON.stringify(s));return {p:s.position,v:s.velocity,q:s.attitude,l:s.look,fov:s.fov};
   },format);Object.assign(before,pose);await reload();
  }
  const after=await resume();check(same(before,after),`resume ${format} ${study==='moon'?'local':'dated'} passage at the saved pose, velocity, lens and clock (${p})`);
  if(format!=='current'){
   await page.evaluate(()=>{const a=__cosmos;a.game.transit.progress+=.06;a.updateFlight(0,a.zeroInput);});const joining=await sample();await reload();check(same(joining,await resume()),`reload during ${format} passage recovery`);
  }
 }
 const heldProgress=await page.evaluate(()=>__cosmos.game.transit.progress);await page.keyboard.press('Space');await page.waitForFunction(p=>__cosmos.game.transit.progress>p,heldProgress);check(await page.evaluate(()=>!__cosmos.game.timePaused),'Space resumes a held passage restored from disk');
 await page.evaluate(()=>{const a=__cosmos;a.startChapter(5);a.game.view='probe';});await page.keyboard.press('n');await page.locator('#panel[data-view=ending]').waitFor();await page.locator('.end-last').click();await page.click('[data-action=resume]');check(await page.evaluate(()=>!__cosmos.game.timePaused&&__cosmos.game.view==='probe'),'Stay with Voyager retains the lens mode and returns to active flight');
 await page.keyboard.press('Escape');await page.locator('#panel[data-view=pause]').waitFor();await page.click('[data-action=home]');await page.waitForTimeout(300);check(await page.evaluate(()=>__cosmos.game.mode==='landing'&&!document.pointerLockElement),'returning to title releases mouse control');
 await titleOption('#begin');await page.click('[data-action=replace-voyage]');await page.waitForFunction(()=>__cosmos.game.stage==='launch'&&__cosmos.game.mode==='play');check(await page.locator('#launch-film').isVisible(),'confirmed restart opens the launch film');
 assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);await fs.writeFile(`${reportDir}/continuity-Chrome-results.json`,JSON.stringify({checks,errors},null,2)+'\n');
}finally{await browser.close();}
