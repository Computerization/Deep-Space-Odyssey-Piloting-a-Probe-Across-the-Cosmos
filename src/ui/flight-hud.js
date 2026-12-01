import {createFlightRoute} from './flight-route.js';
import {padDiagram} from './controls.js';
import {createFirstFlight} from './first-flight.js';
import {BODY_DATA} from '../mission.js';
import {formatDistance,navigationAnchor} from '../flight.js';
import {encounterContext} from '../encounter-context.js';
import {createDomWriter} from './dom.js';
import {bearingLayout} from './bearing-layout.js';
import {surfaceMeasurement} from '../surface-span.js';
import {discFraming} from '../view-framing.js';

// Presentation reads flight state. Bearings never steer the spacecraft.
export function createFlightHud({game,world,input,exploration,ui}) {
 const dom=createDomWriter(ui),$=dom.node;
 const kilometres=new Intl.NumberFormat('en-US');let lastScaleBody=null,lastAltitude=-1,nextScaleAt=0;
 createFlightRoute($('route-overview'),true);const updateRoute=createFlightRoute($('route-flight'));
 const label=$('waypoint');
 const overlays=[document.querySelector('.chapter-heading'),document.querySelector('.flight-nav'),document.querySelector('.telemetry'),document.querySelector('.log-shortcut'),$('scene-reading'),$('flight-brief'),$('live-controls'),$('pilot-window'),$('depart'),$('photo-receipt'),$('cruise-scale'),$('flight-hint'),$('thrust-feedback'),$('surface-ruler'),$('safety')];
 let labelSize={width:150,height:38},avoid=[],preferred=null,lastSubject=null;
 const measure=()=>{
  const r=label.getBoundingClientRect();if(r.width&&r.height)labelSize={width:r.width,height:r.height};
  avoid=overlays.filter(e=>!e.hidden).map(e=>{const o=e.getBoundingClientRect();return{left:o.left,top:o.top,right:o.right,bottom:o.bottom};}).filter(r=>r.right>r.left&&r.bottom>r.top);
 };
 const observer=new ResizeObserver(measure);for(const element of [label,...overlays])observer.observe(element);window.addEventListener('resize',measure);
 // Reuse the rendered outer bound already measured for reflections, including haze and rings.
 const frameBody=(id,projection)=>discFraming(projection,(BODY_DATA[id]?.radius||0)*(world.bodies[id]?.reflectionRadius||1),world.camera.fov,world.camera.aspect);
 function placeBearing(destination,projection,worlds){
  const framed=frameBody(destination.id,projection);
  const bounds=framed.bounds;
  const radius=bounds?Math.max(bounds.halfWidth*innerWidth,bounds.halfHeight*innerHeight)/2:1e7;
  const resolved=destination.visible&&projection.front&&framed.visible&&radius>14;
  dom.toggle('waypoint','resolved',resolved);dom.hidden('bearing-leader',!resolved);
  if(!resolved){placeMarker('waypoint',projection);preferred=null;return;}
  if(lastSubject!==destination.id){preferred=null;lastSubject=destination.id;}
  // Keep the composition visible: a nearby moon's label must not cover the
  // distant world beside it. Reuse the same physical silhouette calculation.
  const clear=avoid.slice();
  for(const id of ['sun',...worlds]){
   if(id===destination.id)continue;
   const other=frameBody(id,world.project(world.bodyPositions[id],game.player)),b=other.bounds;
   if(!other.visible||!b)continue;
   const rect={left:Math.max(0,(b.x-b.halfWidth+1)*innerWidth/2),right:Math.min(innerWidth,(b.x+b.halfWidth+1)*innerWidth/2),top:Math.max(0,(1-b.y-b.halfHeight)*innerHeight/2),bottom:Math.min(innerHeight,(1-b.y+b.halfHeight)*innerHeight/2)};
   if(rect.right-rect.left>2&&rect.bottom-rect.top>2)clear.push(rect);
  }
  const ellipse=framed.ellipse?{major:framed.ellipse.major*innerHeight/2,minor:framed.ellipse.minor*innerHeight/2,angle:framed.ellipse.angle}:null;
  const layout=bearingLayout({x:((bounds?.x??projection.x)*.5+.5)*innerWidth,y:(-(bounds?.y??projection.y)*.5+.5)*innerHeight,radius,ellipse,width:innerWidth,height:innerHeight,labelWidth:labelSize.width,labelHeight:labelSize.height,avoid:clear,preferred});
  preferred=layout.side;dom.toggle('waypoint','offscreen',false);dom.toggle('waypoint','align-left',false);
  dom.style('waypoint','left',`${layout.left}px`);dom.style('waypoint','top',`${layout.top}px`);dom.hidden('waypoint',false);
  dom.hidden('bearing-leader',!layout.leader);
  if(layout.leader){const l=layout.leader,d=`M${l.x1.toFixed(1)} ${l.y1.toFixed(1)}${l.elbow?`L${l.elbow.x.toFixed(1)} ${l.elbow.y.toFixed(1)}`:''}L${l.x2.toFixed(1)} ${l.y2.toFixed(1)}`;const stem=$('bearing-stem'),anchor=$('bearing-anchor');if(stem.getAttribute('d')!==d){stem.setAttribute('d',d);if(anchor){anchor.setAttribute('cx',l.x1.toFixed(1));anchor.setAttribute('cy',l.y1.toFixed(1));}}}
 }
 function placeMarker(id,projection){
  const el=$(id),{x,y,inView}=navigationAnchor(projection);
  el.classList.toggle('align-left',id==='waypoint'&&x>.45);
  if(id==='waypoint'){
   el.classList.toggle('offscreen',!inView);
   el.style.setProperty('--bearing-angle',`${Math.atan2(-y,x)*180/Math.PI-45}deg`);
  }
  el.style.left=`${(x*.5+.5)*100}%`;el.style.top=`${(-y*.5+.5)*100}%`;el.hidden=false;
  return inView;
 }
 // Labels are anchored only to sources inside the actual rendered camera.
 function skyLabel(id,p,left){
  dom.style(id,'left',`${((1+p.x)*50).toFixed(2)}%`);dom.style(id,'top',`${((1-p.y)*50).toFixed(2)}%`);
  dom.toggle(id,'toward-left',left);
 }
 const inside=v=>v.front&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1;
 const labelLeft=(v,other)=>Math.abs(v.x)>.78?v.x>0:!!other&&inside(other)&&v.x<other.x;
 function skyBearings(){
  const active=game.showHud&&game.guidance&&(game.stage==='encounter'||game.stage==='transit');
  const portrait=game.chapter===3&&game.stage==='encounter';dom.toggle('hud','portrait-flight',portrait);
  const sunVisible=active&&world.sunlightFraction>.001;
  const identified=active&&portrait&&game.experience.seen.includes('3:0');
  if(!sunVisible&&!identified){dom.hidden('sun-bearing',true);dom.hidden('earth-bearing',true);return;}
  const p=game.player,sun=world.project(world.bodyPositions.sun,p),earth=portrait&&world.project(world.bodyPositions.earth,p);
  const sunInFrame=sunVisible&&inside(sun);dom.hidden('sun-bearing',!sunInFrame);
  if(sunInFrame)skyLabel('sun-bearing',sun,labelLeft(sun,earth));
  const earthVisible=identified&&inside(earth);dom.hidden('earth-bearing',!earthVisible);
  if(earthVisible){const left=labelLeft(earth,sun);skyLabel('earth-bearing',earth,left);
   dom.toggle('earth-bearing','stagger',sunVisible&&inside(sun)&&left===labelLeft(sun,earth));
  }
 }
 let lesson=createFirstFlight(),deckKey='',controlKey='';
 function resetFlightLesson(){lesson=createFirstFlight();setLiveControls(false);}
 function setLiveControls(open){
  dom.hidden('live-controls',!open);for(const id of ['controls-button','studio-controls'])dom.property(id,'ariaExpanded',String(open));
  dom.toggle('hud','reading-controls',open);if(open)renderControls();
 }
 function toggleLiveControls(){setLiveControls($('live-controls').hidden);}
 function renderControls(){
  if($('live-controls').hidden)return;
  const studio=game.mode==='landing'||game.mode==='loading',pad=input.device==='gamepad'||studio,layout=input.padLayout,passage=!studio&&game.stage==='transit',key=[studio,passage,pad,layout.id].join(':');
  if(key===deckKey)return;deckKey=key;
  dom.hidden('back-to-model',!studio);dom.hidden('live-tools',studio);dom.text('live-controls-title',passage?'Passage controls':pad?'Controller guide':'Flight controls');
  const rows=[[passage?'Passage pace':'Forward / back',pad?layout.forward.pair:'W / S'],['Move sideways',pad?layout.keys['A / D']:'A / D'],['Rise or descend',pad?layout.rise.pair:'R / F'],['Steer',pad?'Right stick':'Mouse / arrow keys'],['Roll',pad?'LB / RB':'Q / E'],...(passage?[['Face route',pad?'Tap D-pad ↓':'L'],['Hold or resume time',pad?'B':'Space'],['Skip',pad?'D-pad ↑':'N']]:[['Brake',pad?'Hold B':'Hold Space'],['Continue voyage',pad?'D-pad ↑':'N']])];
  $('live-keys').innerHTML=rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
  dom.text('view-button',pad?'Y · Switch view':'C · Switch view');dom.text('map-button',pad?'View · Explore':'M · Explore');dom.text('guide-button',pad?'Menu → Y · Full guide':'/ · Full guide');
 }
 function updateHud(dt=0,sample={}){
  const p=game.player,pad=input.device==='gamepad';
  dom.text('pause-button',pad?'Menu · Pause':'Esc · Pause');
  dom.text('controls-button',pad?'Hold Menu · Controls':'Hold / · Controls');renderControls();
  updateRoute(game);skyBearings();
  const context=encounterContext(game),field=game.showHud&&game.stage==='encounter'&&context.region.worlds.length>0;
  dom.hidden('field-tools',!field);if(field){
   dom.text('recover-label',`Brake & face ${BODY_DATA[context.body].name}`);dom.text('recover-key',pad?'B + D-pad ↓':'Home');dom.hidden('surface-band',game.study!=='titan');
   if(game.study==='titan'){dom.text('band-key',pad?'B + Y':'2');dom.text('band-label',world.titanIR?'Cassini 938 nm · Show haze':'Visible · Reveal surface');}
   const approaching=game.tracking===context.body;dom.hidden('return-cue',!approaching);
   if(approaching)dom.text('return-cue',pad?(input.padLayout.stickForward?'Push left stick forward to approach.':'Hold RT to approach.'):'Hold W to approach.');
  }
  if(game.stage!=='encounter'||!game.showHud){dom.hidden('first-flight',true);dom.hidden('surface-ruler',true);dom.hidden('thrust-feedback',true);return;}
  const teaching=game.chapter===0&&!game.study&&game.guidance&&!game.practice&&!game.destination&&!$('hud').classList.contains('flying-call')&&$('live-controls').hidden;
  const step=teaching&&lesson(game.pilot,sample,input.padLayout,dt,pad);dom.hidden('first-flight',!step);
  if(step){const key=step.control;if(controlKey!==key){controlKey=key;const guide=$('lesson-control');guide.dataset.control=key;
    if(pad){guide.innerHTML=padDiagram(input.padLayout,true);const parts={fore:['left'],strafe:['left'],triggers:['LT','RT'],turn:['right'],roll:['LB','RB']}[key];for(const id of parts)guide.querySelector(`[data-pad="${id}"]`).classList.add('active-control');}
    else guide.textContent=key;
   }dom.style('first-flight','opacity',String(Math.round(step.opacity*100)/100));dom.text('lesson-number',step.number);dom.text('lesson-title',step.title);dom.text('lesson-cue',step.cue);dom.text('lesson-orientation',pad?'B brakes · Right stick turns · LB / RB roll':'Space brakes · Mouse turns · Q / E roll');dom.hidden('lesson-done',!step.done);}
  const body=world.bodies[context.body];
  dom.hidden('world-scale',!body||context.body==='voyager');
  if(!game.quietHud&&body&&context.body!=='voyager'&&(lastScaleBody!==body||performance.now()>=nextScaleAt)){
   nextScaleAt=performance.now()+100;
   const local=p.position.clone().sub(world.bodyPositions[context.body]).applyQuaternion(body.group.quaternion.clone().invert()),range=local.length(),n=local.normalize();
   const surface=body.data.radius/Math.sqrt(n.x*n.x+n.z*n.z+(n.y/(body.data.flatten||1))**2);
   const altitude=Math.max(0,Math.round(range-surface));
   if(body!==lastScaleBody||altitude!==lastAltitude){
    dom.text('world-scale',`${kilometres.format(Math.round(body.data.radius*2))} km across · ${kilometres.format(altitude)} km altitude`);lastScaleBody=body;lastAltitude=altitude;
   }
  }
  // Bracket endpoints at 46% and 54% of the viewport, 60% from the top.
  // Use the displayed camera (including lens, free look and chase), not ship attitude.
  const giant=context.body==='jupiter'||context.body==='saturn';
  const measuring=body&&context.body!=='voyager'&&(game.precision||(!game.quietHud&&game.tracking===context.body)||(giant&&game.guidance&&game.chapterTime<6));
  const span=measuring?surfaceMeasurement(p,world.bodyPositions[context.body],body,world.camera,.08,-.2):null;
  dom.hidden('surface-ruler',!span);
  if(span){
   dom.text('surface-length',`${kilometres.format(Math.round(span.km))} km`);
   dom.hidden('span-context',!giant);
   if(giant)dom.text('span-context',span.kind==='rings'?'Ring plane':`${(span.km/(2*BODY_DATA.earth.radius)).toFixed(2)} Earth widths`);
  }
  const drive=game.timePaused?'':game.braking?'Braking':game.thrust>.01?(game.boosting?'Fast thrust':'Thrust'):p.velocity.length()>2?'Coasting':'';
  dom.hidden('thrust-feedback',!drive);if(drive)dom.text('thrust-state',drive);
  // The journey owns X; its action is the only discovery control on screen.
  dom.hidden('observe-action',true);
  dom.text('photo-key',pad?'LS':'P');
  dom.property('photo-button','title',pad?'Take photograph · Left-stick click':'Take photograph · P');
  dom.hidden('capture-frame',!(game.observing>0));
  const destination=step||(game.quietHud&&!game.destination)?null:exploration.destination();
  const outerSky=game.chapter>=3&&(!game.destination||destination?.id==='sun'||game.chapter===3&&destination?.id==='earth');
  if(game.guidance&&destination&&!outerSky){
   const projection=world.project(destination.point,p);
   const follows=!destination.marker&&game.tracking===destination.id,canFollow=!destination.marker&&(context.region?.worlds.includes(destination.id)||context.body==='voyager');
   dom.text('waypoint-name',(follows||canFollow)?BODY_DATA[destination.id].name:destination.title);dom.text('waypoint-distance',formatDistance(destination.remaining??projection.distance));dom.hidden('waypoint-distance',!destination.marker&&context.body!=='voyager');
   dom.hidden('waypoint-key',!canFollow);dom.text('waypoint-key',pad?'Tap D-pad ↓':'L');
   const action=follows?'Stop following':'Follow';dom.property('waypoint','disabled',!canFollow);
   dom.property('waypoint','ariaPressed',String(follows));
   dom.property('waypoint','ariaLabel',canFollow?`${action} ${BODY_DATA[destination.id].name} in the camera`:destination.title);
   dom.property('waypoint','title',canFollow?`${action} ${BODY_DATA[destination.id].name} · ${pad?'Tap D-pad ↓':'L'}`:'');
   if(destination.marker){dom.hidden('bearing-leader',true);dom.toggle('waypoint','resolved',false);placeMarker('waypoint',projection);}
   else placeBearing(destination,projection,context.region?.worlds||[]);
  }else{dom.hidden('waypoint',true);dom.hidden('bearing-leader',true);}
  dom.hidden('velocity-marker',true);
  dom.hidden('review-button',false);
  dom.text('safety',game.proximityLimited?'Close limit · fly sideways':game.explorationBoundary?.limited?'Outer limit · turn back':game.actualRate>1?'Coasting · 120× local time':game.coastTimeBlocked&&context.region.worlds.length?'Coast fast-forward off · normal time':'');
  dom.hidden('flight-hint',true);
 }
 return {updateHud,setLiveControls,toggleLiveControls,resetFlightLesson,renderControls};
}
