import {signalAt} from './deep-space.js';

// One text strip in the flight brief. The recorded spectrum remains in the
// player-opened archive; flight never adds a plate or a schematic to the sky.
const stations={
 4:{title:'The pitch of space',cue:'Listen to the pitch of the plasma waves.',actions:['Play 2012 band','Play 2013 band']},
 5:{title:'A day each way',cue:'Send a command from Earth. How long until its reply arrives?',actions:['Transmit command','Advance to Voyager reception','Advance to Earth reception','Transmit again']}
};
export function createOuterStation(ui,{onFind,playBand,stopBand}){
 const el=ui('outer-station');let current=null,step=0;
 function act(){
  if(!current||el.hidden)return false;
  const status=ui('outer-result');
  if(current===4){playBand(step===0?3:19);status.textContent=step===0?'The earlier band lies near 2.1 kHz.':'The later band is higher, near 2.6 kHz: the surrounding electron density was greater.';if(step===1)onFind('4:0');step=1-step;}
  else{step=step%3+1;const h=(step-1)*24;status.textContent=`${h} h · ${signalAt(h).caption}`;if(h===48)onFind('5:0');}
  ui('outer-action-label').textContent=stations[current].actions[step];return true;
 }
 function render(game){
  const id=game.stage==='encounter'&&game.showHud&&game.guidance&&stations[game.chapter]?game.chapter:null;
  if(id===current)return;if(current===4)stopBand();current=id;step=0;el.hidden=!id;el.replaceChildren();
  if(!id)return;const s=stations[id];
  el.innerHTML=`<h3>${s.title}</h3><p id="outer-result" role="status">${s.cue}</p><button id="outer-act" aria-keyshortcuts="x"><kbd>X</kbd> <span id="outer-action-label">${s.actions[0]}</span></button>`;
  ui('outer-act').onclick=act;
 }
 return {render,act};
}
