import {epilogue,plates,goldenRecord} from './epilogue-reel.js';

// The reading clock is independent of the probe, the browser frame rate and
// the duration of any local soundtrack. Times mark when a stanza is centred.
export const centres=[6,27,47,66,85,105,127],duration=136;
export const cueAt=t=>Math.max(0,centres.findLastIndex((c,i)=>!i||t>=(centres[i-1]+c)/2));
const cueStart=i=>i?(centres[i-1]+centres[i])/2:0;
export function paperOffset(time,centred){
 const next=centres.findIndex(t=>t>time);
 if(next<0)return centred.at(-1);
 const from=next?centres[next-1]:0,old=next?centred[next-1]:0;
 return old+(centred[next]-old)*Math.max(0,(time-from)/(centres[next]-from));
}
const text=lang=>epilogue[lang]||epilogue.en;
export function endingSources(lang){const s=text(lang);return `<h3>${s.archiveTrack}</h3><p>${s.audioNote}</p><p class="small-note"><a href="${goldenRecord.source}" target="_blank" rel="noopener">NASA / JPL</a> · <a href="${goldenRecord.copy}" target="_blank" rel="noopener">${s.recordingCopy}</a></p><p class="lead">${s.photos}</p><ul class="source-list">${plates.map((p,i)=>`<li><a href="${p.source}" target="_blank" rel="noopener">${s.captions[i]}</a><br>${p.credit}</li>`).join('')}</ul><p>${s.future} <a href="https://science.nasa.gov/mission/voyager/voyager-1/voyager-1-what-is-a-light-day/" target="_blank" rel="noopener">NASA</a></p>`;}
export function endingFilm(lang){const s=text(lang);return `<div class="end-film" translate="no">
 <div class="end-stage"><figure class="end-archive"><div class="end-screen"></div><figcaption><span class="end-plate-caption"></span><small></small></figcaption></figure>
 <div class="end-window" role="region" aria-label="${s.poem}"><div class="end-paper">${s.verses.map(([label,...lines])=>`<section class="end-verse"><h3>${label}</h3><p>${lines.map(l=>`<span>${l}</span>`).join('')}</p></section>`).join('')}</div></div></div>
 <footer class="end-foot"><div class="end-decisions" hidden><button data-action="resume">${s.resume} →</button><button data-action="journal">${s.journal}</button><button data-action="ending-notes">${s.sources}</button><button data-action="home">${s.home}</button></div>
 <div class="end-tools" role="group" aria-label="${s.transport}"><output class="end-index" aria-live="off"></output><button class="end-toggle"></button><button class="end-prev" title="${s.prev} (←)" aria-label="${s.prev}">←</button><button class="end-next" title="${s.next} (→)" aria-label="${s.next}">→</button><button class="end-last">${s.last}</button>
 <div class="end-sound"><small class="end-track" translate="no"></small><button class="end-restore" hidden>${s.restore}</button><button class="end-choose" title="${s.musicTip}">${s.music}</button></div></div><span class="end-feedback" role="status"></span></footer>
 <input class="end-file" type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.flac" hidden><audio class="end-audio" preload="metadata"></audio></div>`;}

export function runEnding(root,{lang,steady,atEnd=false,audio,track,onTrack}){
 const s=text(lang),$=sel=>root.querySelector('.end-'+sel),viewport=$('window'),paper=$('paper'),screen=$('screen'),music=$('audio'),toggle=$('toggle'),file=$('file');
 const verses=[...paper.children],end=verses.length-1,listeners=new AbortController(),signal=listeners.signal;
 let t=atEnd?duration:steady?centres[0]:0,rolling=!steady&&!atEnd,finished=atEnd,dead=false,frame=0,last=null,offsets=[],cue=-1,visual=null,oldLayer=null,fadeTimer=0,tempURL=null,chosen=null;
 const active=()=>rolling&&!finished&&!document.hidden&&!dead;
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal});
 const setCopy=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
 function clockMedia(el,sec){if(Number.isFinite(el.duration)&&el.duration>0){const to=Math.max(0,Math.min(el.duration-.04,sec));if(Math.abs(el.currentTime-to)>.12)el.currentTime=to;}}
 function media(el,sec,seek=false){
  if(!el||el.error)return;if(seek)clockMedia(el,sec);
  if(!active()||Number.isFinite(el.duration)&&sec>=el.duration-.04){el.pause();return;}
  if(el.paused)el.play().catch(err=>{if(el===music&&active()&&err.name==='NotAllowedError'){rolling=false;controls();sync();schedule();setCopy($('feedback'),s.blocked);}});
 }
 function clearLayer(layer){if(!layer)return;const v=layer.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}layer.remove();}
 function showPlate(i){
  const p=plates[i];clearTimeout(fadeTimer);clearLayer(oldLayer);oldLayer=screen.lastElementChild;
  if(visual)visual.pause();visual=null;
  const layer=document.createElement('div');layer.className='end-layer';const poster=document.createElement('img');poster.alt='';poster.src=p.poster;layer.append(poster);screen.append(layer);
  // Poster and film are the same observation. Even a failed video decode
  // leaves a labelled archive still, never a fabricated exterior flight view.
  if(p.video){const v=document.createElement('video');visual=v;v.muted=true;v.playsInline=true;v.preload='auto';v.poster=p.poster;v.setAttribute('aria-hidden','true');
   v.addEventListener('loadedmetadata',()=>{if(visual===v&&!dead)media(v,t-cueStart(i),true);},{once:true});v.addEventListener('error',()=>{v.hidden=true;},{once:true});v.src=p.video;layer.append(v);}
  root.dataset.plate=p.id;setCopy($('plate-caption'),s.captions[i]);setCopy(root.querySelector('figcaption small'),p.credit);setCopy($('index'),`${String(i+1).padStart(2,'0')} / 07`);
  if(oldLayer){oldLayer.classList.add('leaving');fadeTimer=setTimeout(()=>{clearLayer(oldLayer);oldLayer=null;},650);}
 }
 function measure(){const h=viewport.clientHeight;if(!h)return;offsets=verses.map(el=>el.offsetTop+el.offsetHeight/2-h/2);paint();}
 function paint(){const i=cueAt(t);if(i!==cue){cue=i;showPlate(i);}if(offsets.length)paper.style.transform=`translate3d(0,${-paperOffset(t,offsets)}px,0)`;}
 function controls(){root.dataset.state=finished?'finished':rolling?'playing':'paused';setCopy(toggle,finished?s.replay:rolling?s.pause:s.play);$('decisions').hidden=!finished;$('prev').disabled=cue===0;$('next').disabled=cue===end;$('last').hidden=finished;}
 function sync(seek=false){media(visual,t-cueStart(cue),seek);media(music,t,seek);}
 function schedule(){cancelAnimationFrame(frame);last=null;if(active())frame=requestAnimationFrame(tick);}
 function tick(now){if(!active())return;const prev=cue;t=Math.min(duration,t+(last===null?0:(now-last)/1000));last=now;paint();if(cue!==prev)controls();
  if(t>=duration){finished=true;rolling=false;controls();sync();return;}frame=requestAnimationFrame(tick);}
 function go(i){finished=i>=end;t=finished?duration:centres[Math.max(0,i)];if(finished)rolling=false;paint();controls();sync(true);schedule();}
 function togglePlay(){if(finished){t=0;finished=false;rolling=true;paint();sync(true);}else rolling=!rolling;controls();sync();schedule();}
 function setTrack(f){chosen=f||null;onTrack(chosen);music.pause();if(tempURL){URL.revokeObjectURL(tempURL);tempURL=null;}
  $('restore').hidden=!chosen;setCopy($('track'),f?`${s.localTrack} · ${f.name}`:s.archiveTrack);
  music.src=f?(tempURL=URL.createObjectURL(f)):goldenRecord.file;media(music,t);}
 listen(music,'loadedmetadata',()=>media(music,t,true));
 listen(music,'playing',()=>{if($('feedback').textContent===s.blocked)setCopy($('feedback'),'');});
 listen(music,'error',()=>{if(dead||!music.error)return;if(chosen){setCopy($('feedback'),s.badFile);setTrack(null);}else setCopy($('feedback'),s.unavailable);});
 listen($('restore'),'click',()=>{setCopy($('feedback'),'');setTrack(null);toggle.focus({preventScroll:true});});
 listen(toggle,'click',togglePlay);listen($('prev'),'click',()=>go(cue-1));listen($('next'),'click',()=>go(cue+1));listen($('last'),'click',()=>{go(end);toggle.focus();});
 listen($('choose'),'click',()=>file.click());listen(file,'change',()=>{const f=file.files[0];if(f){t=steady?centres[0]:0;finished=false;rolling=!steady;paint();controls();setCopy($('feedback'),'');setTrack(f);sync(true);schedule();toggle.focus({preventScroll:true});}file.value='';});
 listen(document,'visibilitychange',()=>{sync();schedule();});
 // The active element can also be the enclosing panel's close button. Only
 // consume film shortcuts, leaving Escape, Tab, Enter and native buttons alone.
 listen(root.closest('#panel'),'keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;let fn;
  if(e.key==='ArrowLeft')fn=()=>go(Math.max(0,cue-1));else if(e.key==='ArrowRight')fn=()=>go(Math.min(end,cue+1));else if(e.code==='Space'&&(!e.target.closest('button')||e.target===toggle))fn=togglePlay;
  if(fn){e.preventDefault();e.stopPropagation();if(!e.repeat)fn();}});
 audio.setEnding(true);audio.attachRecording(music);paint();controls();measure();const resize=new ResizeObserver(measure);resize.observe(viewport);resize.observe(paper);setTrack(track);toggle.focus({preventScroll:true});schedule();
 return ()=>{dead=true;cancelAnimationFrame(frame);clearTimeout(fadeTimer);listeners.abort();resize.disconnect();visual=null;for(const layer of [...screen.children])clearLayer(layer);music.pause();music.removeAttribute('src');music.load();if(tempURL)URL.revokeObjectURL(tempURL);audio.setEnding(false);};
}
