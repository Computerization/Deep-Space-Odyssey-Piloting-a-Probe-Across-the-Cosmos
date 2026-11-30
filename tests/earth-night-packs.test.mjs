import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NightPacks} from '../src/rendering/night-packs.js';

test('all 512 night tiles are independently framed WebP payloads in the offline list',async()=>{
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 for(const col of 'ABCD')for(const row of [1,2]){
  const name=`assets/textures/night-detail/${col}${row}.bin`;assert.ok(sw.includes(`'${name}'`));
  const data=await readFile(new URL('../'+name,import.meta.url));assert.equal(data.readUInt32LE(0),260);assert.equal(data.readUInt32LE(256),data.length);
  for(let i=0;i<64;i++){const a=data.readUInt32LE(4*i),b=data.readUInt32LE(4*i+4);assert.equal(data.toString('ascii',a,a+4),'RIFF');assert.equal(data.toString('ascii',a+8,a+12),'WEBP');assert.equal(data.readUInt32LE(a+4)+8,b-a);}
 }
});
test('geographic lookup shares packs, slices the requested tile, and bounds compressed residency',async t=>{
 const hits=[];t.mock.method(globalThis,'fetch',async path=>{hits.push(path);return new Response(await readFile(new URL('../'+path,import.meta.url)));});
 const packs=new NightPacks(),a=await packs.tile(9,4),b=await packs.tile(10,4);
 assert.equal(hits.length,1);assert.ok(hits[0].endsWith('B1.bin'));assert.notEqual(a.size,b.size);
 const raw=await readFile(new URL('../'+hits[0],import.meta.url)),offset=33*4;
 assert.deepEqual(Buffer.from(await a.arrayBuffer()),raw.subarray(raw.readUInt32LE(offset),raw.readUInt32LE(offset+4)));
 await packs.tile(0,0);await packs.tile(9,4);await packs.tile(31,15);assert.deepEqual([...packs.cache.keys()],['B1','D2']);
});
