import {VOYAGE_STOPS,voyageStop,nextStop,BODY_DATA} from '../mission.js';

// A route diagram, not a sky projection. Equal spacing means stop order only.
const shortNames={'3':'Blue dot','4':'Heliopause','5':'1 light-day'};
export function createFlightRoute(el,overview=false){
 el.innerHTML='<span class="route-key">Flight route</span><ol>'+VOYAGE_STOPS.map(s=>`<li><span>${shortNames[s.id]||s.name}</span></li>`).join('')+'</ol>';
 if(overview)return;
 const items=[...el.querySelectorAll('li')];let last='';
 const caption=document.createElement('span');caption.className='route-leg';el.querySelector('.route-key').after(caption);
 return game=>{
  const cruise=game.stage==='transit';const hide=!game.showHud||game.stage==='launch';if(el.hidden!==hide)el.hidden=hide;if(hide)return;
  const here=voyageStop(game),there=cruise?voyageStop({chapter:game.transit.next,study:game.transit.targetStudy}):nextStop(game);
  const from=BODY_DATA[game.study]?.name||here.name,to=(cruise&&game.transit.name)||there?.name||'Future outlook';
  const key=from+':'+to+':'+cruise;if(key===last)return;last=key;
  caption.replaceChildren(...[from,' → ',to].map(text=>{const part=document.createElement('span');part.textContent=text;return part;}));
  items.forEach((li,i)=>{const stop=VOYAGE_STOPS[i],current=stop===here,next=stop===there&&stop!==here;li.classList.toggle('current',current);li.classList.toggle('next-stop',next);if(current)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
  el.classList.toggle('underway',cruise);el.dataset.stop=here.id;el.dataset.next=there?.id||'';
 };
}
