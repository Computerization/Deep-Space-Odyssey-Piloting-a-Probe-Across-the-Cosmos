import {signalAt} from './deep-space.js';
import {AU,LIGHT_SPEED} from '../flight.js';

// Flight instruments, not objects placed in the sky. All distances use the
// current physical probe position; the two plates are identified as archives.
const stations={
 3:{channel:'ISS / 01',title:'The last portrait',kind:'Camera archive · 1990',image:'assets/archive/pale-blue-dot-display.jpg',alt:'Pale Blue Dot archive plate',caption:'NASA / JPL-Caltech · reprocessed plate'},
 4:{channel:'PWS / 02',title:'The pitch of space',kind:'Plasma-wave archive · 2012–13',image:'assets/archive/plasma-spectrum.jpg',alt:'Plasma frequencies recorded in 2012 and 2013',caption:'NASA / JPL-Caltech / University of Iowa'},
 5:{channel:'DSN / 03',title:'A day each way',kind:'Radio link · one light-day',caption:'Signal clock · fixed-distance model'}
};
const radio=`<svg viewBox="0 0 240 94" role="img" aria-label="Schematic of the outbound command and returning reply"><g fill="none" stroke="currentColor"><path d="M18 69H222"/><circle class="radio-dot" cx="18" cy="69" r="5" fill="currentColor" hidden/><path stroke-dasharray="3 4" d="M18 69Q119 25 222 69"/><circle cx="17" cy="69" r="7"/><circle cx="222" cy="69" r="3"/></g><text x="8" y="89">Earth</text><text x="178" y="89">Voyager 1</text></svg>`;
export function createOuterStation(ui,{onFind,playBand,stopBand}){
 const el=ui('outer-station');let current=null,number,line,lastValue,lastLabel,step=0;
 const prompts={3:['Mark Earth','Hide marker'],4:['Play 2012 band','Play 2013 band'],5:['Transmit command','Advance to Voyager reception','Advance to Earth reception','Transmit again']};
 function act(){
  if(!current||el.hidden)return false;
  const status=ui('outer-result');
  if(current===3){step=1-step;el.querySelector('.portrait-mark').hidden=!step;status.textContent=step?'There is Earth, inside the sunlit band.':'';if(step)onFind('3:0');}
  if(current===4){playBand(step===0?3:19);status.textContent=step===0?'The earlier band lies near 2.1 kHz.':'The later band is higher, near 2.6 kHz: the surrounding electron density was greater.';if(step===1)onFind('4:0');step=1-step;}
  if(current===5){step=step%3+1;const h=(step-1)*24;status.textContent=`${h} h · ${signalAt(h).caption}`;const pulse=el.querySelector('.radio-dot');pulse.removeAttribute('hidden');pulse.setAttribute('cx',String(18+204*signalAt(h).fraction));if(h===48)onFind('5:0');}
  ui('outer-action-label').textContent=prompts[current][step];return true;
 }
 function render(game,world){
  const id=game.stage==='encounter'&&game.showHud&&game.guidance?game.chapter:null,s=stations[id];
  if(!s){if(current===4)stopBand();if(!el.hidden){el.hidden=true;el.replaceChildren();}current=null;return;}
  if(current!==id){if(current===4)stopBand();current=id;step=0;el.dataset.station=id;el.hidden=false;
   el.innerHTML=`<header><span>${s.channel}</span><span>${s.kind}</span></header><h3>${s.title}</h3><figure>${id===3?`<div class="outer-portrait"><img src="${s.image}" alt="${s.alt}"><i class="portrait-mark" hidden aria-hidden="true"></i></div>`:s.image?`<img src="${s.image}" alt="${s.alt}">`:radio}<figcaption>${s.caption}</figcaption></figure><div class="station-read"><strong id="outer-value"></strong><span id="outer-readout"></span></div><button id="outer-act" aria-keyshortcuts="x"><kbd>X</kbd> <span id="outer-action-label">${prompts[id][0]}</span></button><p id="outer-result" role="status"></p>`;
   ui('outer-act').onclick=act;
   if(id===3){const plate=el.querySelector('.outer-portrait');plate.onclick=e=>{const r=plate.getBoundingClientRect();if(Math.hypot((e.clientX-r.left)/r.width-.5946,(e.clientY-r.top)/r.height-.5196)<.034){if(!step)act();}else ui('outer-result').textContent='Try the narrow sunlit band just right of centre.';};}
   number=el.querySelector('strong');line=el.querySelector('.station-read span');lastValue=lastLabel=null;
  }
  const p=game.player,home=world.bodyPositions.earth;
  const angle=id===3?world.project(home,p).angle*180/Math.PI:0;
  // A tenth of a degree is sufficient for a bearing indicator; keep held views quiet.
  const value=id===3?`${angle.toFixed(1)}°`:id===4?`${(p.position.length()/AU).toFixed(1)} AU`:`${(p.position.distanceTo(home)/LIGHT_SPEED/3600).toFixed(2)} h`;
  const label=id===3?(angle<5?'Earth bearing acquired':'Turn towards the Earth bearing'):id===4?'Distance from the Sun':'One-way light time to Earth';
  if(lastValue!==value){lastValue=value;number.textContent=value;}
  if(lastLabel!==label){lastLabel=label;line.textContent=label;}
 }
 return {render,act};
}
