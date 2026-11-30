import test from 'node:test';
import assert from 'node:assert/strict';
import {VOYAGE_STOPS,voyageStop,nextStop} from '../src/mission.js';

// These pairs also identify encounters in existing local saves and chapter links.
const itinerary=[['0',0,null,'Earth'],['1',1,null,'Jupiter'],['titan',2,'titan','Titan'],
 ['2',2,null,'Saturn'],['3',3,null,'Pale Blue Dot'],['4',4,null,'Interstellar space'],['5',5,null,'One light-day']];

test('departures walk the atlas in order, ending at the future outlook',()=>{
 assert.deepEqual(VOYAGE_STOPS.map(s=>[s.id,s.chapter,s.study,s.name]),itinerary);
 let current=voyageStop({chapter:0});
 for(const entry of VOYAGE_STOPS){
  assert.equal(current,entry);
  assert.equal(voyageStop({chapter:entry.chapter,study:entry.study}),entry);
  current=nextStop(current);
 }
 assert.equal(current,null);
});

test('optional and stale study IDs resume the main route from their own chapter',()=>{
 for(const [chapter,study,from,to] of [[0,'moon','Earth','Jupiter'],[0,'earth-shadow','Earth','Jupiter'],
  [1,'io','Jupiter','Titan'],[2,'ring-plane','Saturn','Pale Blue Dot'],[2,'north-pole','Saturn','Pale Blue Dot'],
  [1,'titan','Jupiter','Titan'],[2,'missing','Saturn','Pale Blue Dot']]){
  const visit={chapter,study};
  assert.equal(voyageStop(visit).name,from,study);assert.equal(nextStop(visit).name,to,study);
 }
});

test('stop captions preserve event precision and distinguish the projection',()=>{
 const caption=(chapter,study)=>voyageStop({chapter,study}).captionDate;
 assert.equal(caption(2,'titan'),'12 November 1980 · 05:41 UTC');
 assert.equal(caption(2),'12 November 1980 · 23:46:30 UTC');
 assert.equal(caption(4),'25 August 2012');
 assert.equal(caption(5),'18 November 2026 · 10:16:07 UTC · predicted');
});
