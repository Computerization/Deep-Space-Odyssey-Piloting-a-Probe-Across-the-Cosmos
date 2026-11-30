import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,statSync} from 'node:fs';
import {plates,epilogue,goldenRecord} from '../src/ui/epilogue-reel.js';import {centres,duration,cueAt,paperOffset,endingFilm,endingSources} from '../src/ui/epilogue.js';
test('each verse reaches its reading position, and the last question stays on screen',()=>{
 const pos=centres.map((_,i)=>110+i*330);let previous=-1;for(let t=0;t<=duration;t+=.25){const y=paperOffset(t,pos);assert.ok(y>=previous);previous=y;}
 centres.forEach((c,i)=>{assert.equal(cueAt(c),i);assert.equal(paperOffset(c,pos),pos[i]);});assert.equal(paperOffset(0,pos),0);assert.equal(paperOffset(duration,pos),pos.at(-1));
});
test('both poems follow the dated archive and end with an open question',()=>{for(const [lang,s] of Object.entries(epilogue)){assert.equal(s.verses.length,centres.length);assert.equal(s.captions.length,plates.length);assert.ok(s.verses.every(v=>v.length>=4));assert.match(s.verses.at(-1).at(-1),/[?？]$/);assert.match(endingFilm(lang),/data-action="resume"/);}assert.equal(plates[1].id,'jupiter');assert.equal(plates[4].id,'plasma');});
test('every plate and poster is local and precached; commercial music is not shipped',()=>{const sw=readFileSync('sw.js','utf8');for(const p of plates){assert.match(p.source,/^https:\/\//);for(const url of [p.poster,p.video].filter(Boolean)){assert.ok(statSync(url).size>0);assert.ok(sw.includes(`'${url}'`));}}assert.doesNotMatch(sw,/cornfield|hans.zimmer/i);});

test('the default Golden Record excerpt fits the poem and the offline cache; notes identify its source in each language',()=>{
 const data=readFileSync(goldenRecord.file),head=data.indexOf('OpusHead'),last=data.lastIndexOf('OggS');
 assert.match(goldenRecord.file,/^assets\/audio\/.+\.ogg$/);assert.equal(data.toString('ascii',0,4),'OggS');assert.ok(head>0&&last>head);assert.equal(data[head+9],1);
 const seconds=(Number(data.readBigUInt64LE(last+6))-data.readUInt16LE(head+10))/48000;
 assert.ok(seconds>duration-2&&seconds<=duration,`duration: ${seconds}`);assert.ok(data.length<1024*1024);
 assert.ok(readFileSync('sw.js','utf8').includes(`'${goldenRecord.file}'`));
 for(const [lang,s] of Object.entries(epilogue)){const notes=endingSources(lang);assert.ok(notes.includes(s.archiveTrack)&&notes.includes(s.audioNote)&&notes.includes(goldenRecord.source)&&notes.includes(goldenRecord.copy));assert.match(s.audioNote,/55/);}
});
