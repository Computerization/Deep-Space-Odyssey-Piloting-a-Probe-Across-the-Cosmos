// Chrome pixels and keyboard input, with a temporary profile. Optional A/B:
// COSMOS_PRIOR_CLOUD_SHADER points to a previous release's earth-shaders.js.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium,BASE_URL} from './browser.mjs';
const out='tests/screenshots/earth-join';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 const prior=process.env.COSMOS_PRIOR_CLOUD_SHADER,reports={};
 for(const mode of prior?['previous','current']:['current']){
  const ctx=await browser.newContext({locale:'en-US',viewport:{width:860,height:580}}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  if(mode==='previous')await page.route('**/src/rendering/earth-shaders.js',r=>r.fulfill({path:prior,contentType:'text/javascript'}));
  await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});const ready=()=>page.waitForFunction(()=>window.__cosmos,null,{timeout:180000});await ready();
  if(mode==='current'){
   const language=page.locator('#landing-language'),lang=()=>page.locator('html').getAttribute('lang');
   await page.keyboard.press('Tab');for(let i=0;i<20&&!await language.evaluate(e=>e===document.activeElement);i++)await page.keyboard.press('Tab');
   assert.ok(await language.evaluate(e=>e===document.activeElement));await page.keyboard.press('Enter');assert.equal(await lang(),'zh-CN');assert.equal(await language.innerText(),'English');
   await page.screenshot({path:out+'/title-zh.png'});await page.reload({waitUntil:'commit'});await ready();assert.equal(await lang(),'zh-CN');
   await language.click();assert.equal(await lang(),'en');assert.equal(await language.innerText(),'简体中文');
   await page.evaluate(()=>__cosmos.startChapter(0));await page.keyboard.press('Escape');await page.click('[data-action=settings]');
   await page.keyboard.press('Shift+Tab');assert.ok(await page.locator('#language').evaluate(e=>e===document.activeElement));
   await page.keyboard.press('ArrowDown');assert.equal(await lang(),'zh-CN');await page.keyboard.press('ArrowUp');assert.equal(await lang(),'en');
   await page.screenshot({path:out+'/settings-en.png'});await page.setViewportSize({width:520,height:640});await page.keyboard.press('ArrowDown');assert.equal(await lang(),'zh-CN');
   const box=await page.locator('#language').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=520);await page.screenshot({path:out+'/settings-compact-zh.png'});await page.setViewportSize({width:860,height:580});
  }
  await page.evaluate(async()=>{
   const {game:g,world:w,startChapter}=__cosmos,T=await import('three');startChapter(0);g.mode='loading';g.timePaused=true;g.look.identity();w.setQuality('high');w.setFov(58);
   document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.hidden=true);const b=w.bodies.earth,c=w.bodyPositions.earth;
   const draw=()=>w.update(g.player,0,{view:'probe'}),original=b.uniforms.waterMap.value;
   const noLights=original.clone();noLights.format=T.RedFormat;noLights.needsUpdate=true;
   const nightAllowed=w.nightDetail?.enabled;
   window.earthQA={draw,lights:on=>{b.uniforms.waterMap.value=on?original:noLights;if(w.nightDetail)w.nightDetail.enabled=on&&nightAllowed;},
    async pose(lon,lat,radius,side,roll=0){const a=((lon+180)/360-b.data.mapPhase)*2*Math.PI,l=lat*Math.PI/180;
     const dir=new T.Vector3(-Math.cos(a)*Math.cos(l),Math.sin(l),Math.sin(a)*Math.cos(l)).applyQuaternion(b.group.quaternion);
     // Deterministic noon/midnight fixture, independent of the launch epoch's Sun.
     const normal=new T.Vector3(0,1,0).applyQuaternion(b.group.quaternion),east=normal.clone().cross(dir).normalize();
     c.copy(dir).multiplyScalar(side).addScaledVector(east,Math.sqrt(1-side*side)).multiplyScalar(-149600000);g.player.position.copy(c).addScaledVector(dir,radius*b.data.radius);
     const north=new T.Vector3(0,1,0).applyQuaternion(b.group.quaternion);g.player.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(g.player.position,c,north));
     g.player.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),roll));w.followReady=false;
     for(let i=0;i<150;i++){draw();if([w.cloudDetail,w.surfaceDetail,w.nightDetail].filter(Boolean).every(d=>!d.pending&&(!d.wanted||d.active?.key===d.wanted.key&&d.uniforms[d.prefix+'Weight'].value===(d.lodWeight??1)&&(!d.night||d.uniforms.nightArrival.value===1))))return;await new Promise(r=>setTimeout(r,45));}throw Error('Detail timeout');},
    pixels(){draw();const canvas=document.createElement('canvas');canvas.width=w.canvas.width;canvas.height=w.canvas.height;const cc=canvas.getContext('2d');cc.drawImage(w.canvas,0,0);return cc.getImageData(0,0,canvas.width,canvas.height);},
    png(){draw();return w.canvas.toDataURL().split(',')[1];}
   };
  });
  const pose=(...args)=>page.evaluate(a=>earthQA.pose(...a),args),shot=async name=>fs.writeFile(`${out}/${name}.png`,Buffer.from(await page.evaluate(()=>earthQA.png()),'base64'));
  for(const [i,lon] of [179.5,-180,-179.5].entries()){
   await pose(lon,-7,1.135,1,i===1?0:.10);await shot(`cloud-${mode}-${i}`);
   if(i===1)reports[mode]=await page.evaluate(async()=>{const {width:w,height:h,data}=earthQA.pixels();const col=x=>{let total=0;for(let y=Math.floor(h*.09);y<h*.91;y++)total+=Math.abs(data[(y*w+x)*4]-data[(y*w+x-1)*4]);return total/(h*.82);};const edges=new Uint8Array(Math.floor(w/3)*8*h);let k=0;for(let y=0;y<h;y++)for(const x of [0,w-Math.floor(w/3)]){const bytes=data.subarray((y*w+x)*4,(y*w+x+Math.floor(w/3))*4);edges.set(bytes,k);k+=bytes.length;}
    return {outside:[...new Uint8Array(await crypto.subtle.digest('SHA-256',edges))].map(n=>n.toString(16).padStart(2,'0')).join(''),center:col(w>>1),flanks:[-12,-8,8,12].map(d=>col((w>>1)+d))};});
  }
  // Warm-frame samples are diagnostics, not a hardware-independent frame-rate target.
  const timed=()=>page.evaluate(()=>{const gl=__cosmos.world.renderer.getContext(),sample=new Uint8Array(4),ms=[];for(let i=0;i<7;i++){const t=performance.now();earthQA.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);if(i>1)ms.push(performance.now()-t);}return ms.sort((a,b)=>a-b)[2];});
  reports[mode].nearJoinMs=await timed();await pose(-140,-7,1.135,1);reports[mode].awayMs=await timed();
  if(mode==='current')for(const [id,lon,lat,side] of [['cities',-78,40,-1],['pacific',-128,-24,-1],['day',-78,40,1]]){
   await pose(lon,lat,1.22,side);const result=await page.evaluate(()=>{earthQA.lights(false);const a=earthQA.pixels();earthQA.lights(true);const b=earthQA.pixels();let changed=0,peak=0;for(let i=0;i<a.data.length;i+=4){const v=b.data[i]-a.data[i];if(v>8)changed++;peak=Math.max(peak,v);}return {changed,peak};});
   reports[id]=result;await shot(id);if(id==='cities')assert.ok(result.changed>500&&result.peak>40,JSON.stringify(result));else assert.equal(result.changed,0,`${id}: ${JSON.stringify(result)}`);
  }
  if(mode==='current'){await pose(-84,36,2.35,-.60);await shot('earth-evening-orbit');}
  assert.equal(await page.evaluate(()=>__cosmos.world.renderer.getContext().getError()),0);assert.deepEqual(errors,[]);await ctx.close();
 }
 const {center,flanks}=reports.current;assert.ok(center<1.8*flanks.reduce((a,b)=>a+b,0)/flanks.length,'meridian must resemble adjacent cloud gradients');
 console.log(reports);if(prior){assert.ok(reports.current.center<reports.previous.center*.65,'seam should no longer be a step');assert.equal(reports.current.outside,reports.previous.outside,'untouched clouds retain every pixel');}
}finally{await browser.close();}
