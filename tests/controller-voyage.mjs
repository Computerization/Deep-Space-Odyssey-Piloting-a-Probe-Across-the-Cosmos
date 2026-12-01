// A single voyage. Drive the real input sampler; never set the ship's pose or force a discovery.
import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:[]});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(classic=>{
  if(classic&&!localStorage.getItem('cosmos-settings-v1'))localStorage.setItem('cosmos-settings-v1',JSON.stringify({padLayout:'classic'}));
  window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
 },process.argv.includes('--classic'));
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
 // Fly both sun-angle passes using only their visible instructions. Measure
 // ground illumination independently from the UI labels and completion flag.
 async function circle(){return page.evaluate(async()=>{
  const {world,game}=__cosmos,labels=new Set(),until=performance.now()+80000;
  const earthSun=()=>{const earth=world.bodyPositions.earth,ground=game.player.position.clone().sub(earth).normalize(),sun=world.bodyPositions.sun.clone().sub(earth).normalize();return 90-ground.angleTo(sun)*180/Math.PI;};
  let sunlit=false;
  while(performance.now()<until){await new Promise(requestAnimationFrame);
   const cmd=document.querySelector('#pilot-command').textContent,label=document.querySelector('#pilot-target').textContent;labels.add(label);
   if(cmd==='Pass complete')break;if(label.startsWith('Sun above')&&earthSun()>=8)sunlit=true;
   pad.axes[0]=cmd==='Left stick →'?1:cmd==='Left stick ←'?-1:0;pad.axes[1]=cmd==='Left stick ↑'?-1:cmd==='Left stick ↓'?1:0;
   for(const [i,key] of [[1,'B'],[6,'LT'],[7,'RT']])pad.buttons[i]={value:+(cmd===key),pressed:cmd===key};
  }
  pad.axes.fill(0);for(const i of [1,6,7])pad.buttons[i]={value:0,pressed:false};
  return {labels:[...labels],finished:[...game.pilot.finished],sunlit,elevation:earthSun(),cmd:document.querySelector('#pilot-command').textContent};
 });}
 await tap(0);await stage('launch');await tap(12);await stage('encounter');
 // Follow the horizon coach on rendered frames. The pilot never writes an angle.
 await button(13,true);await wait(()=>!document.querySelector('#pilot-window').hidden);await button(13,false);
 const bank=await page.evaluate(async()=>{
  const frame=()=>new Promise(requestAnimationFrame),el=id=>document.getElementById(id);
  const seen=new Set();let carried=false,releaseAt=null,releasePhase='',limit=performance.now()+30000;
  while(performance.now()<limit){await frame();const cmd=el('pilot-command').textContent,phase=el('pilot-target').textContent;
   if(cmd==='Pass complete')break;
   if(!el('pilot-release').hidden&&cmd==='Release bumper'){
    seen.add(phase);if(releaseAt===null){releaseAt=__cosmos.game.player.quaternion.clone();releasePhase=phase;}
   }
   if(releaseAt&&releasePhase===phase&&cmd==='')carried||=releaseAt.angleTo(__cosmos.game.player.quaternion)>.035;
   if(phase!==releasePhase)releaseAt=null;
   for(const [i,down] of [[4,cmd==='LB'||cmd==='LB / RB'],[5,cmd==='RB']])pad.buttons[i]={value:+down,pressed:down};
  }
  for(const i of [4,5])pad.buttons[i]={value:0,pressed:false};
  return {finished:__cosmos.game.pilot.finished,seen:[...seen],carried};
 });assert.ok(bank.finished.includes('earth')&&bank.seen.length===2&&bank.carried,JSON.stringify(bank));
 if(process.env.COSMOS_BANK_SHOT)await page.screenshot({path:process.env.COSMOS_BANK_SHOT});
 await button(13,true);await wait(()=>document.querySelector('#pilot-window').hidden);await button(13,false);
 // Observe yaw through the real chased camera, not just the input sampler.
 const motion=await page.evaluate(async()=>{
  const {game,world}=__cosmos;const fly=async t=>{const end=game.elapsed+t;while(game.elapsed<end)await new Promise(requestAnimationFrame);};
  pad.axes[2]=.8;await fly(.6);const ship=game.player.quaternion.clone(),cam=world.camera.quaternion.clone(),driven=game.angular.y;
  pad.axes[2]=0;await fly(.2);const released=game.angular.y,glide=ship.angleTo(game.player.quaternion),picture=cam.angleTo(world.camera.quaternion);
  pad.buttons[1]={pressed:true,value:1};await fly(.3);pad.buttons[1]={pressed:false,value:0};return {driven,released,glide,picture,stopped:game.angular.y};
 });assert.ok(motion.driven<-.50&&motion.driven>-.78&&motion.released<-.15&&motion.released>motion.driven&&motion.glide>.064&&motion.glide<.15&&motion.picture>.055&&Math.abs(motion.stopped)<.002,JSON.stringify(motion));
 await tap(13);await wait(()=>__cosmos.game.tracking==='earth');
 await button(13,true);await wait(()=>!document.querySelector('#pilot-window').hidden);await button(13,false);
 const dusk=await circle();assert.ok(dusk.sunlit&&dusk.finished.includes('earthDusk')&&dusk.elevation>=-13&&dusk.elevation<=-5,JSON.stringify(dusk));
 if(process.env.COSMOS_DUSK_SHOT)await page.screenshot({path:process.env.COSMOS_DUSK_SHOT});
 await button(13,true);await wait(()=>document.querySelector('#pilot-window').hidden);await button(13,false);await tap(13);await wait(()=>!__cosmos.game.tracking);
 await tap(9);await wait(()=>__cosmos.game.mode==='panel');await page.evaluate(()=>pad.axes[1]=1);
 await wait(()=>document.activeElement!==document.querySelector('[data-action=resume]'));await tap(1);await wait(()=>__cosmos.game.mode==='play');assert.equal(await page.evaluate(()=>__cosmos.game.thrust),0);await page.evaluate(()=>pad.axes[1]=0);
 await leg();await wait(()=>__cosmos.game.chapter===1);await leg();await wait(()=>__cosmos.game.study==='titan');
 await wait(()=>document.querySelector('#pilot-command').textContent==='Tap D-pad ↓');await tap(13);
 assert.equal(await page.textContent('#pilot-call-title'),'Fly from daylight into haze');
 assert.equal(await page.evaluate(()=>__cosmos.game.tracking),'titan');
 const titan=await circle();assert.ok(titan.labels.some(s=>s.startsWith('Daylit'))&&titan.labels.some(s=>s.startsWith('Backlit'))&&titan.finished.includes('titan'),JSON.stringify(titan));
 if(process.env.COSMOS_CONTROLLER_SHOT)await page.screenshot({path:process.env.COSMOS_CONTROLLER_SHOT});
 await page.evaluate(()=>{pad.axes.fill(0);for(const b of pad.buttons){b.value=0;b.pressed=false;}});
 await leg();await wait(()=>__cosmos.game.chapter===2&&!__cosmos.game.study);assert.equal(await page.evaluate(()=>__cosmos.archive.memory.size),0);
 assert.deepEqual(errors,[]);console.log('Earth → Jupiter → Titan → Saturn, bank and level by inertial release, chased yaw coast and brake, Earth twilight crossing, stick menus, two visible Titan phases and onward travel passed.');
}finally{await browser.close();}
