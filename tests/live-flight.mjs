// Rendered controller handover, live reference, and manual passage on the ordinary lens.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:[]});
try{
 const zh=process.argv.includes('--zh'),padOnly=process.argv.includes('--pad-only'),dir=process.env.COSMOS_REVIEW_DIR;
 if(dir)await mkdir(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1280,height:800},locale:zh?'zh-CN':'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.pad={id:'Exhibit test controller',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});});
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:60000});
 const shot=async name=>{if(dir)await page.screenshot({path:`${dir}/${name}${zh?'-zh':''}.jpg`,quality:92});};
 const press=async (i,down)=>{await page.evaluate(([i,on])=>pad.buttons[i]={pressed:on,value:+on},[i,down]);await wait(([i,on])=>__cosmos.input.previous[i]===on,[i,down]);};
 const tap=async i=>{await press(i,true);await press(i,false);};
 const axes=values=>page.evaluate(v=>pad.axes=v,values);
 const stage=s=>wait(s=>__cosmos.game.stage===s&&__cosmos.game.mode==='play',s);
 const live=page.locator('#live-controls'),panel=page.locator('#panel');
 await page.goto(BASE_URL+'/?test=1');await wait(()=>window.__cosmos);assert.match(await page.locator('#craft-title').textContent(),/Voyager 1|旅行者 1 号/i);await page.waitForTimeout(400);assert.match(await page.locator('#begin').evaluate(e=>getComputedStyle(e,'::before').content),/A/);assert.match(await page.locator('#studio-controls').innerText(),/Menu|菜单键/);await shot('exhibit-wide');
 const stageEl=page.locator('#craft-stage');const before=await stageEl.screenshot();await axes([0,0,.8,-.25]);await page.waitForTimeout(750);await axes([0,0,0,0]);assert.ok(!before.equals(await stageEl.screenshot()));
 await tap(15);await page.waitForTimeout(1100);assert.match(await page.locator('#craft-title').textContent(),/Two encounters|两次行星飞掠/i);await tap(15);assert.ok(await page.locator('#briefing-locator').isVisible());await tap(3);assert.equal(await page.locator('#briefing-locator').getAttribute('aria-pressed'),'true');await tap(14);await tap(14);await tap(9);assert.ok(await live.isVisible());assert.ok(await page.locator('#back-to-model').isVisible());
 if(!padOnly)await page.keyboard.press('Tab');assert.ok(await page.locator('#back-to-model').evaluate(e=>e===document.activeElement));await tap(1);assert.ok(!await live.isVisible());assert.equal(await page.locator('#begin').evaluate(e=>e===document.activeElement),true);
 if(!padOnly){await page.keyboard.press('/');await wait(()=>document.querySelector('#back-to-model').checkVisibility());await page.keyboard.press('Escape');assert.ok(!await live.isVisible());}await tap(9);await tap(9);assert.ok(!await live.isVisible());
 await page.setViewportSize({width:1024,height:640});await page.waitForTimeout(900);await shot('exhibit-compact');await tap(0);await stage('launch');await tap(12);await stage('encounter');
 const lesson=page.locator('#first-flight');await lesson.waitFor();assert.ok(!await live.isVisible());await wait(()=>Number(document.querySelector('#first-flight').style.opacity)>.98);await shot('first-lesson');if(!zh)assert.match(await page.locator('#lesson-cue').innerText(),/left stick forward, then release to coast/i);await tap(3);assert.ok(await lesson.isVisible());await tap(3);
 await wait(()=>__cosmos.game.chapterTime>7.2);assert.equal(await page.locator('#lesson-number').textContent(),'01 / 05');
 await axes([0,-.65,0,0]);await page.waitForTimeout(1000);await axes([0,0,0,0]);await wait(()=>document.querySelector('#lesson-done').checkVisibility());assert.equal(await page.locator('#lesson-number').textContent(),'01 / 05');
 await wait(()=>document.querySelector('#lesson-number').textContent==='02 / 05');await wait(()=>Number(document.querySelector('#first-flight').style.opacity)>.98);assert.ok(!await page.locator('#journey-action').isVisible());assert.ok(!await page.locator('#waypoint').isVisible());assert.ok(await page.locator('#depart').isVisible());await shot('sideways');
 // A spare going to sleep leaves the lesson live. Losing the pilot's pad saves this step.
 await page.evaluate(()=>dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:{...pad,index:1,connected:false}})));
 assert.equal(await page.evaluate(()=>__cosmos.game.mode),'play');
 await page.evaluate(()=>{pad.connected=false;dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:pad}));});
 await wait(()=>document.querySelector('#panel[data-view=pause]')?.checkVisibility());
 await page.evaluate(()=>{pad.connected=true;dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:pad}));});
 assert.equal(await page.evaluate(()=>__cosmos.game.mode),'panel');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cosmos-voyager-save-v2')).pilot.introStep),1);
 await page.reload();await wait(()=>window.__cosmos);await tap(13);await tap(13);await tap(0);await stage('encounter');await wait(()=>document.querySelector('#lesson-number').textContent==='02 / 05'&&document.querySelector('#first-flight').checkVisibility());
 for(const [i,control] of [[2,'side'],[3,'lift'],[4,'turn'],[5,'roll']]){
  await wait(n=>document.querySelector('#lesson-number').textContent===`0${n} / 05`&&document.querySelector('#lesson-done').hidden,i);
  if(!zh){const cues={side:/left stick sideways/i,lift:/right trigger \(RT\).*left \(LT\)/i,turn:/right stick to turn/i,roll:/LB rolls left, RB rolls right/i};assert.match(await page.locator('#lesson-cue').innerText(),cues[control]);}
  assert.equal(await page.locator('#lesson-control .active-control').count(),({side:1,lift:2,turn:1,roll:2})[control]);
  if(control==='turn'){await axes([0,0,.16,0]);await page.waitForTimeout(850);assert.ok(await page.locator('#lesson-done').isHidden());}
  if(control==='side')await axes([.7,0,0,0]);else if(control==='turn')await axes([0,0,.6,0]);else await press(control==='lift'?7:4,true);
  await wait(()=>document.querySelector('#lesson-done').checkVisibility());await axes([0,0,0,0]);if(control==='lift'||control==='roll')await press(control==='lift'?7:4,false);
  await wait(n=>__cosmos.game.pilot.introStep>=n,i);
 }
 await wait(()=>document.querySelector('#first-flight').hidden);await shot('coast-compact');
 await press(9,true);await wait(()=>document.querySelector('#live-controls nav')?.checkVisibility());await shot('quick-reference');const time=await page.evaluate(()=>__cosmos.game.localSeconds);await axes([0,-.5,-.55,0]);await wait(t=>__cosmos.game.localSeconds>t+.15&&__cosmos.game.drive.z<0&&__cosmos.game.angular.y>.1,time);await press(9,false);await axes([0,0,0,0]);assert.ok(!await live.isVisible());assert.ok(!await panel.isVisible());
 await tap(9);await wait(()=>document.querySelector('#panel[data-view=pause]')?.checkVisibility());await tap(3);await wait(()=>document.querySelector('#panel[data-view=guide]')?.checkVisibility());await tap(1);await tap(1);await stage('encounter');
 // The mouse button and keyboard shortcuts both leave flight live. Lock persists through a glance.
 if(!padOnly){await page.click('#controls-button');await page.locator('#view-button').click();await stage('encounter');assert.equal(await page.evaluate(()=>__cosmos.game.view),'probe');await page.click('#controls-button');
 await page.locator('#universe').click({position:{x:480,y:280}});await wait(()=>document.pointerLockElement);await page.keyboard.down('/');await wait(()=>document.querySelector('#live-keys').checkVisibility());assert.ok(await page.evaluate(()=>!!document.pointerLockElement));await page.keyboard.up('/');await wait(()=>document.querySelector('#live-controls').hidden);}
 await tap(12);await stage('transit');await wait(()=>__cosmos.game.transit.progress>.015);await press(9,true);await wait(()=>document.querySelector('#live-keys').checkVisibility()&&/Passage pace|航渡速度/.test(document.querySelector('#live-keys').textContent));
 const underway=await page.evaluate(()=>__cosmos.game.transit.progress);await wait(p=>__cosmos.game.transit.progress>p+.006,underway);await press(9,false);assert.ok(!await live.isVisible());await axes([.55,-.65,.75,.25]);await wait(()=>__cosmos.game.transit.helm.manual&&__cosmos.game.transit.helm.checkpoint().pace>1.45&&Math.hypot(...__cosmos.game.transit.helm.checkpoint().offset)>15);
 await axes([0,0,0,0]);await wait(()=>Math.abs(__cosmos.game.transit.helm.checkpoint().spin[1])<.001);await tap(1);await wait(()=>__cosmos.game.timePaused);const held=await page.evaluate(()=>__cosmos.game.transit.progress);await shot('pilot-passage');
 const look=await page.evaluate(()=>__cosmos.game.player.quaternion.toArray());await axes([0,0,-.9,0]);await wait(q=>__cosmos.game.player.quaternion.toArray().some((v,i)=>Math.abs(v-q[i])>.05),look);assert.equal(await page.evaluate(()=>__cosmos.game.transit.progress),held);await axes([0,0,0,0]);await wait(()=>!__cosmos.game.transit.helm.turning);
 await tap(9);await wait(()=>__cosmos.game.mode==='panel');const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cosmos-voyager-save-v2')));assert.ok(saved.transit.helm.attitude);
 await page.reload();await wait(()=>window.__cosmos);if(padOnly){await tap(13);await tap(13);await tap(0);}else await page.click('#continue');await stage('transit');assert.equal(await page.evaluate(()=>__cosmos.game.transit.progress),held);const restored=await page.evaluate(()=>__cosmos.game.player.quaternion.toArray());
 // Restoring normalises the unit quaternion; q and -q describe the same view.
 const delta=sign=>Math.hypot(...restored.map((v,i)=>v-sign*saved.attitude[i]));assert.ok(Math.min(delta(1),delta(-1))<1e-12,'held passage restores the saved orientation');
 await tap(13);await wait(()=>!__cosmos.game.transit.helm.manual);await tap(1);await wait(()=>!__cosmos.game.timePaused);
 await axes([0,-.75,.7,0]);await wait(()=>__cosmos.game.transit.helm.manual);await tap(12);await stage('encounter');await wait(()=>__cosmos.game.drive.z<-.45&&__cosmos.game.angular.y<-.2);assert.equal(await page.evaluate(()=>__cosmos.game.chapter),1);await shot('arrival-turn');
 await axes([0,0,0,0]);await press(1,true);await tap(13);await press(1,false);await wait(()=>__cosmos.game.tracking==='jupiter'&&__cosmos.game.player.velocity.length()<1);
 const range=()=>page.evaluate(()=>__cosmos.game.player.position.distanceTo(__cosmos.world.bodyPositions.jupiter));const far=await range();await axes([0,-.6,0,0]);await wait(initial=>__cosmos.game.player.position.distanceTo(__cosmos.world.bodyPositions.jupiter)<initial-3,far);await axes([0,0,0,0]);
 await tap(12);await stage('transit');await tap(12);await wait(()=>__cosmos.game.stage==='encounter'&&__cosmos.game.study==='titan'&&__cosmos.input.titanBandEnabled);const titanView=await page.evaluate(()=>__cosmos.game.view);await press(1,true);await tap(3);await press(1,false);await wait(()=>__cosmos.world.titanIR);assert.equal(await page.evaluate(()=>__cosmos.game.view),titanView);await shot('titan-ir-in-flight');await press(1,true);await tap(3);await press(1,false);await wait(()=>!__cosmos.world.titanIR);await shot('titan-visible-in-flight');
 assert.deepEqual(errors,[]);console.log(`${zh?'Chinese':'English'}, ${padOnly?'pad only':'pad plus keyboard/mouse and pointer lock'}: opening exhibit, five prompted actions, drift rejection, checkpointed lesson, live reference during flight and passage, steering, pace, strafe, recenter, held-stick arrival and reload passed.`);
}finally{await browser.close();}
