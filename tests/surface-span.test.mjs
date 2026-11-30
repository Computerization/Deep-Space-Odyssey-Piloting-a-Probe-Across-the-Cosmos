import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3,Quaternion} from '../vendor/three/three.core.js';
import {surfaceMeasurement} from '../src/surface-span.js';
import {translate} from '../src/ui/language.js';
const center=new Vector3(),q=new Quaternion(),camera={aspect:1.6,fov:58,quaternion:q};
test('surface ruler returns a physical chord in km, not altitude, and follows the lens',()=>{
 const radius=6000,player={position:new Vector3(0,0,2*radius)},body={data:{radius},inverseOrientation:q};
 const read=(b=body,cam=camera,y=0)=>surfaceMeasurement(player,center,b,cam,.08,y);
 for(const fov of [58,29]){const x=.08*camera.aspect*Math.tan(fov*Math.PI/360),d=(2-Math.sqrt(1-3*x*x))/(1+x*x),m=read(body,{...camera,fov});assert.equal(m.kind,'globe');assert.ok(Math.abs(m.km-2*radius*x*d)<1e-8);}
 assert.ok(read({...body,data:{radius,flatten:.9}},camera,.2).km>read(body,camera,.2).km);
 assert.equal(surfaceMeasurement(player,center,body,camera,1,1),null);
 assert.equal(read(body,{...camera,quaternion:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI)}),null);
});
test('a bracket on Saturn distinguishes the near ring plane, globe, mixed endpoints and sky',()=>{
 const body={data:{radius:1,flatten:.902},inverseOrientation:q,ring:{geometry:{parameters:{innerRadius:1.235,outerRadius:2.323}}}};
 const cam={fov:58,aspect:1,quaternion:new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)};
 const read=x=>surfaceMeasurement({position:new Vector3(x,2,0)},center,body,cam,.08,0);
 assert.equal(read(0).kind,'globe');assert.equal(read(1.8).kind,'rings');assert.equal(read(1.235),null);assert.equal(read(3),null);
 assert.ok(Math.abs(read(1.8).km-4*.08*Math.tan(29*Math.PI/180))<1e-12);
});
test('ruler captions localize the units, giant-world comparison and ring plane',()=>{
 for(const [source,expected] of [['2.31 Earth widths','2.31 个地球直径'],['Ring plane','环平面'],['6,378 km','6,378 千米']]){assert.equal(translate(source,'zh-CN'),expected);assert.equal(translate(source,'en'),source);}
});
