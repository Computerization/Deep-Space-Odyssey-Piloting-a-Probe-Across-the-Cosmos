// A single voyage. Drive the real input sampler; never set the ship's pose or force a discovery.
import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:[]});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
 });
 const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
 await page.goto(BASE_URL+'/?test=1');await wait(()=>window.__cosmos);
 if(process.argv.includes('--offline')){
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
  await wait(()=>navigator.serviceWorker.controller);await page.context().setOffline(true);await page.reload();await wait(()=>window.__cosmos&&!navigator.onLine);
 }
 async function button(i,v){await page.evaluate(([i,v])=>{pad.buttons[i]={value:+v,pressed:v};},[i,v]);await page.waitForFunction(([i,v])=>__cosmos.input.previous[i]===v,[i,v]);}
 async function tap(i){await button(i,true);await button(i,false);}
 const stage=async(name)=>page.waitForFunction(s=>__cosmos.game.stage===s,name);
 async function leg(){await tap(12);await stage('transit');await tap(12);await stage('encounter');}
 await tap(0);await stage('launch');await tap(12);await stage('encounter');
 await tap(13);await wait(()=>__cosmos.game.tracking==='earth');await tap(13);await wait(()=>!__cosmos.game.tracking);
 await tap(9);await wait(()=>__cosmos.game.mode==='panel');await tap(13);
 assert.ok(await page.evaluate(()=>document.activeElement!==document.querySelector('[data-action=resume]')));await tap(1);await wait(()=>__cosmos.game.mode==='play');
 await leg();await wait(()=>__cosmos.game.chapter===1);await leg();await wait(()=>__cosmos.game.study==='titan');
 await button(13,true);await wait(()=>!document.querySelector('#pilot-window').hidden);await button(13,false);
 assert.equal(await page.textContent('#pilot-call-title'),'Fly from daylight into haze');
 assert.equal(await page.evaluate(()=>__cosmos.game.tracking),'titan');
 const end=Date.now()+90000;let last='',bright=false,backlit=false;
 while(Date.now()<end){
  const {command,label}=await page.evaluate(()=>({command:document.querySelector('#pilot-command').textContent,label:document.querySelector('#pilot-target').textContent}));
  bright||=label.startsWith('Daylit');backlit||=label.startsWith('Backlit');if(command==='Pass complete')break;
  if(command!==last){await page.evaluate(c=>{
   pad.axes[0]=c.includes('→')?1:c.includes('←')?-1:0;pad.axes[1]=c.includes('↑')?-1:c.includes('↓')?1:0;
   for(const [i,key] of [[1,'B'],[6,'LT'],[7,'RT']])pad.buttons[i]={value:+(c===key),pressed:c===key};
  },command);last=command;}
  await page.waitForTimeout(85);
 }
 const result=await page.evaluate(()=>({finished:__cosmos.game.pilot.finished,angle:document.querySelector('#pilot-value').textContent,command:document.querySelector('#pilot-command').textContent}));
 assert.ok(bright&&backlit&&result.finished.includes('titan'),JSON.stringify(result));
 if(process.env.COSMOS_CONTROLLER_SHOT)await page.screenshot({path:process.env.COSMOS_CONTROLLER_SHOT});
 await page.evaluate(()=>{pad.axes.fill(0);for(const b of pad.buttons){b.value=0;b.pressed=false;}});
 await leg();await wait(()=>__cosmos.game.chapter===2&&!__cosmos.game.study);assert.equal(await page.evaluate(()=>__cosmos.archive.memory.size),0);
 assert.deepEqual(errors,[]);console.log('Earth → Jupiter → Titan → Saturn, controller tap/hold, two visible Titan phases and onward travel passed.');
}finally{await browser.close();}
