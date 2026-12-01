import {createSpacecraftPlate,plates} from '../rendering/spacecraft-plate.js';
import {briefing} from './mission-briefing.js';

export function createOpeningExhibit(world,ui){
 const model=createSpacecraftPlate(world,ui),stage=ui('briefing-stage'),landing=ui('landing'),mark=ui('briefing-locator');
 let study=false,page=0,part=0,figure=false,pad,legendMotion;
 const current=()=>study?plates[part]:briefing[page];
 function locatorLabel(){
  const marked=mark.getAttribute('aria-pressed')==='true';mark.textContent=`${pad?'Y':'C'} · ${marked?'Hide marker':'Mark Earth'}`;
 }
 function toggleLocator(){
  if(!current().locator)return;
  const ring=stage.querySelector('.portrait-mark');ring.hidden=!ring.hidden;mark.setAttribute('aria-pressed',String(!ring.hidden));locatorLabel();
 }
 function pilot(sample,dt,device,covered){
  const gamepad=device==='gamepad';if(pad!==gamepad){pad=gamepad;ui('craft-next').textContent=pad?'D-pad → · Next part':'Next part →';locatorLabel();}
  model.pilot(sample,dt,device,covered||figure);
 }
 function show(animate=true){
  const legend=ui('craft-title').parentElement;
  if(animate&&legend.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){legendMotion?.cancel();legendMotion=legend.animate([{opacity:.28,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'});}

  const p=current();figure=!!p.draw;
  landing.classList.toggle('showing-figure',figure);ui('craft-stage').hidden=figure;ui('craft-gesture').hidden=figure;
  stage.hidden=!figure;ui('briefing-credit').hidden=!figure;ui('launch-print').hidden=study||page!==0;
  mark.hidden=!p.locator;mark.setAttribute('aria-pressed','false');locatorLabel();
  landing.querySelector('.studio-credit').textContent=figure?'Mission briefing':'NASA / VTAD · Spacecraft model';ui('exhibit-switch').textContent=study?'Mission briefing':'Spacecraft study';
  ui('craft-number').textContent=`FIG. 0${1+(study?part:page)} / 0${study?plates.length:briefing.length}`;
  ui('craft-title').textContent=p.name;ui('craft-caption').textContent=p.text;ui('craft-question').hidden=!p.question;ui('craft-question').textContent=p.question||'';
  ui('craft-prev').disabled=!study&&page===0;ui('craft-next').hidden=!study&&page===briefing.length-1;
  if(figure){ui('briefing-credit').textContent=p.credit;stage.innerHTML=p.draw();}
  else {stage.replaceChildren();model.select(study?part:p.model);}
 }
 function advance(n){if(study)part=(part+n+plates.length)%plates.length;else {const target=Math.max(0,Math.min(briefing.length-1,page+n));if(target===page)return;page=target;}show();}
 ui('craft-prev').onclick=()=>advance(-1);ui('craft-next').onclick=()=>advance(1);mark.onclick=toggleLocator;
 ui('exhibit-switch').onclick=()=>{study=!study;ui('studio-options').open=false;show();(ui('craft-next').hidden?mark:ui('craft-next')).focus();};
 show(false);
 return {advance,toggleLocator,release:model.release,render:()=>{if(!figure)model.render();},pilot};
}
