// Exercise both layouts from a clean profile. Only UI and pad samples change the flight.
import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:[]});
try{
 const zh=process.argv.includes('--zh');
 const page=await browser.newPage({viewport:{width:1024,height:640},locale:zh?'zh-CN':'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
 });
 const wait=f=>page.waitForFunction(f,null,{timeout:30000});
 async function button(i,on){await page.evaluate(([i,on])=>pad.buttons[i]={pressed:on,value:+on},[i,on]);await page.waitForFunction(([i,on])=>__cosmos.input.previous[i]===on,[i,on]);}
 async function tap(i){await button(i,true);await button(i,false);}
 async function focus(selector){for(let i=0;i<32;i++){if(await page.evaluate(s=>document.activeElement.matches(s),selector))return;await tap(13);}assert.fail(`Cannot reach ${selector}`);}
 const panel=view=>page.waitForFunction(v=>!document.querySelector('#panel').hidden&&document.querySelector('#panel').dataset.view===v,view);
 async function guide(classic){
  await tap(9);await panel('pause');assert.ok(await page.locator('.pad-menu-hint').isVisible());await tap(3);await panel('guide');
  assert.equal(await page.locator('[data-device=gamepad]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByText(zh?'前进 / 后退':'Forward / backward flight',{exact:true}).locator('+ dd').textContent(),classic?'RT / LT':zh?'左摇杆前推 / 后拉':'Left stick ↑ / ↓');
  const figure=page.locator('.pad-diagram');assert.ok(await figure.isVisible());assert.ok(await figure.getByText(classic?(zh?'前进':'Move forward'):(zh?'上升':'Rise'),{exact:true}).count());
  if(process.env.COSMOS_PAD_GUIDE_SHOT&&!classic)await page.screenshot({path:process.env.COSMOS_PAD_GUIDE_SHOT});
  await page.evaluate(()=>pad.axes[3]=1);await wait(()=>document.querySelector('#control-reference').scrollTop>20);await page.evaluate(()=>pad.axes[3]=0);
  await tap(1);await panel('pause');
 }
 async function choose(classic){
  await focus('[data-action=settings]');await tap(0);await panel('settings');await focus('#settings-tab-flight');await tap(0);
  await focus('#padLayout');await tap(classic?15:14);assert.equal(await page.locator('#padLayout').inputValue(),classic?'classic':'standard');
  await tap(1);await panel('pause');await tap(1);await wait(()=>__cosmos.game.mode==='play');
 }
 await page.goto(BASE_URL+'/?test=1');await wait(()=>window.__cosmos);await tap(0);await wait(()=>__cosmos.game.stage==='launch');await tap(12);await wait(()=>__cosmos.game.stage==='encounter');
 const caption=page.locator('#journey-caption');assert.match(await caption.textContent(),/left stick forward|向前推左摇杆/i);
 await guide(false);await choose(true);await wait(()=>/Hold RT|按住 RT/.test(document.querySelector('#journey-caption').textContent));
 await guide(true);await tap(1);await wait(()=>__cosmos.game.mode==='play');
 await button(7,true);await wait(()=>__cosmos.game.drive.z<-.4&&__cosmos.game.drive.y===0);await button(7,false);await tap(9);await panel('pause');
 await page.reload();await wait(()=>window.__cosmos);await focus('#continue');await tap(0);await wait(()=>__cosmos.game.mode==='play');assert.equal(await page.evaluate(()=>__cosmos.input.padLayout.id),'classic');
 await page.evaluate(()=>pad.axes[1]=-1);await wait(()=>__cosmos.game.drive.y>.4&&__cosmos.game.drive.z===0);await page.evaluate(()=>pad.axes[1]=0);await tap(9);await panel('pause');await choose(false);
 await page.evaluate(()=>pad.axes[1]=-1);await wait(()=>__cosmos.game.drive.z<-.4&&__cosmos.game.drive.y===0);await page.evaluate(()=>pad.axes[1]=0);await wait(()=>__cosmos.game.drive.lengthSq()===0);
 await button(7,true);await wait(()=>__cosmos.game.drive.y>.4&&__cosmos.game.drive.z===0);await button(7,false);assert.deepEqual(errors,[]);
 console.log('Compact Chrome: Standard and Classic prompts, real thrust axes, controller diagram, right-stick guide scrolling, pause shortcut and persisted layout passed.');
}finally{await browser.close();}
