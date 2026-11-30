// Normal lens and 2x at the playable close-pass limit. Use the same test-only
// midnight Sun and frozen cloud clock for both versions; no texture replacement.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,BASE_URL} from './browser.mjs';
const baseline=process.argv.includes('--baseline'),root='tests/screenshots/night-120',label=baseline?'before':'after';
await fs.mkdir(root,{recursive:true});const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1100,height:740},locale:'en-US'}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,900));}});
 await page.goto(BASE_URL+'/?test=1',{waitUntil:'commit'});await page.waitForFunction(()=>window.__cosmos||!document.querySelector('#fatal')?.hidden,null,{timeout:180000});assert.ok(await page.evaluate(()=>!!window.__cosmos),await page.locator('#fatal-message').textContent());
 await page.evaluate(async()=>{
  const {Vector3,Matrix4}=await import('three'),{game:g,world:w,startChapter}=__cosmos;startChapter(0);g.mode='loading';g.timePaused=true;w.setQuality('high');
  const b=w.bodies.earth,c=w.bodyPositions.earth,north=new Vector3(0,1,0).applyQuaternion(b.group.quaternion),r=b.data.radius;
  window.pose=(lon,lat,fov,offset=0,side=-1)=>{w.setFov(fov);const a=((lon+180)/360-b.data.mapPhase)*2*Math.PI,l=lat*Math.PI/180;
   const dir=new Vector3(-Math.cos(a)*Math.cos(l),Math.sin(l),Math.sin(a)*Math.cos(l)).applyQuaternion(b.group.quaternion);
   const east=north.clone().cross(dir).normalize();c.copy(dir).multiplyScalar(-side*149597870.7);g.player.position.copy(c).addScaledVector(dir,1.151*r).addScaledVector(east,offset);
   g.player.quaternion.setFromRotationMatrix(new Matrix4().lookAt(g.player.position,c.clone().addScaledVector(dir,r),north));w.followReady=false;};
  window.draw=()=>w.update(g.player,0,{view:'probe',time:0});window.ready=()=>[w.cloudDetail,w.surfaceDetail,w.nightDetail].filter(Boolean).every(layer=>!layer.pending&&(!layer.wanted||layer.wanted.key===layer.active?.key&&layer.uniforms[layer.prefix+'Weight'].value===(layer.lodWeight??1)&&(!layer.night||layer.uniforms.nightArrival.value===1)));
 });
 const shot=async(name,pose)=>{
  await page.evaluate(p=>{window.pose(...p);draw()},pose);await page.waitForFunction(()=>{draw();return ready()},null,{timeout:60000,polling:70});
  const {data,rough,mean,loaded}=await page.evaluate(()=>{draw();const w=__cosmos.world,c=document.createElement('canvas');c.width=1100;c.height=740;const ctx=c.getContext('2d');ctx.drawImage(w.canvas,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height).data;let energy=0,sum=0,count=0;
    for(let y=150;y<590;y++)for(let x=190;x<910;x++){const i=4*(y*c.width+x),v=d[i];sum+=v;count++;energy+=Math.abs(4*v-d[i-4]-d[i+4]-d[i-4*c.width]-d[i+4*c.width]);}
    return {data:c.toDataURL().split(',')[1],rough:energy/Math.max(sum,1),mean:sum/count,loaded:w.nightDetail?.active?.key};});
  await fs.writeFile(`${root}/${label}-${name}.png`,Buffer.from(data,'base64'));return {rough,mean,loaded};
 };
 const results={},fallback={};const cases=[['normal',-75.4,40,58],['lens',-75.4,40,27],['shanghai',121.48,31.23,35],['offshore',-140,5,35]];
 for(const [id,...p] of cases){
  if(process.argv.includes('--us')&&['shanghai','offshore'].includes(id))continue;
  if(!baseline&&id!=='offshore'){
   await page.evaluate(()=>{__cosmos.world.nightDetail.enabled=false});fallback[id]=await shot(id+'-overview',p);
   await page.evaluate(()=>{__cosmos.world.nightDetail.enabled=true});
  }
  results[id]=await shot(id,p);
  if(!baseline&&id!=='offshore'){assert.ok(results[id].loaded);assert.ok(results[id].rough>1.3*fallback[id].rough,JSON.stringify({id,after:results[id],fallback:fallback[id]}));}
 }
 if(results.offshore)assert.ok(results.offshore.mean<2);
 // An oblique orbit arc: centre stays at the same settlement as its viewing angle changes.
 const arc=await page.evaluate(()=>{const w=__cosmos.world,states=[];for(let i=0;i<16;i++){pose(-75.4,40,58,i*35);draw();states.push([w.nightDetail?.wanted?.key,w.renderer.getContext().getError()]);}return states;});assert.ok(arc.every(s=>s[1]===0));results.oblique=await shot('oblique',[-75.4,40,58,525]);
 if(!baseline){const limits=await page.evaluate(()=>{const n=__cosmos.world.nightDetail;return [n.cache.size,n.night.cache.size,n.active.texture.image.width]});assert.ok(limits[0]<=4&&limits[1]<=2&&limits[2]===3600);}
 const timings=await page.evaluate(()=>{const w=__cosmos.world,gl=w.renderer.getContext(),pixel=new Uint8Array(4),on=[],off=[];for(let k=0;k<4;k++){if(w.nightDetail)w.nightDetail.enabled=k%2===1;for(let i=0;i<5;i++){const t=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(i>1)(k%2===1?on:off).push(performance.now()-t);}}const median=a=>a.sort((x,y)=>x-y)[3];return {overview:median(off),detail:median(on)};});results.warmMedianMs=timings;
 assert.deepEqual(errors,[]);await fs.writeFile(`${root}/${label}.json`,JSON.stringify(results,null,2));console.log(label,results);
}finally{await browser.close();}
