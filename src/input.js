import {gamepadLayout} from './gamepad-layout.js';
// Both sticks use a radial dead zone. Translation is proportional; steering
// keeps a softer centre, with full authority just inside the physical rim.
const STICK_DEAD=.13, STICK_OUTER=.96;
export function stickVector(x,y,curvature=.90){
 const length=Math.hypot(x,y);
 if(length<=STICK_DEAD)return [0,0];
 const t=Math.min(1,(length-STICK_DEAD)/(STICK_OUTER-STICK_DEAD));
 const gain=t*(1-curvature+curvature*t)/length;
 return [x*gain,y*gain];
}
const HELP_HOLD_MS=380;
const MENU_RELEASE=.34,MENU_ENGAGE=.58;
export class FlightInput {
 constructor(canvas,action){
  this.padLayout=gamepadLayout();this.coastPress=0;this.keys=new Set();this.mouse={x:0,y:0};this.drag=false;this.device='keyboard';this.action=action;this.canvas=canvas;this.previous=[];this.pad=null;this.pilotPad=null;this.sensitivity=.002;this.aimScale=1;this.pointerObserve=false;this.awaitNeutral=false;this.blockedSticks=new Set();this.blockedButtons=new Set();this.wheelDistance=0;this.wheelTime=0;this.pointerLocked=false;
  // Input modality must update even when a panel consumes the key event.
  addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey)this.setDevice('keyboard');},{capture:true});
  addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   this.setDevice('keyboard');
   if(e.code==='Tab'&&!this.inMenu){e.preventDefault();action('pause');return;}
   if(e.target.matches('input,select,textarea')){if(e.code==='Escape')action('pause');return;}
   if(e.repeat&&!this.keys.has(e.code))return;
   if(e.code==='Space'&&e.target.matches('button,a,summary,[role="button"]'))return;
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
   this.keys.add(e.code);if(e.repeat)return;
   if(e.code==='KeyY'&&!this.inMenu){this.coastSince=performance.now();this.coastPress++;}
   if(e.code==='Slash'&&this.liveHelpEnabled&&!this.inMenu){e.preventDefault();this.startHelpPress('guide');return;}
   const map={Home:'recoverWorld',Digit2:'surfaceBand',Escape:'pause',Space:'holdPressed',KeyX:'interact',KeyC:'view',KeyK:'camera',KeyU:'review',KeyO:'recentPhoto',KeyI:'instruments',KeyM:'map',KeyJ:'journal',KeyH:'hud',KeyG:'guidance',KeyZ:'precision',KeyP:e.shiftKey?'flyby':'photo',KeyT:'timeUp',BracketRight:'timeUp',BracketLeft:'timeDown',Equal:'exposureUp',Minus:'exposureDown',KeyN:'next',KeyB:'music',KeyV:'look',KeyL:'track',Enter:'confirm',Slash:'guide'};
   if(e.code==='Enter'&&e.target.matches('summary,a,[role="button"]'))return;
   if(map[e.code]){if(e.code==='Enter')e.preventDefault();action(map[e.code]);}
  });
  addEventListener('keyup',e=>{
   this.keys.delete(e.code);
   if(e.code==='Slash')this.endHelpPress('guide');
   if(e.code==='KeyY'&&this.coastSince!=null){const tap=performance.now()-this.coastSince<350;this.coastSince=null;if(tap&&!this.inMenu)this.action('maneuver');}
  });
  addEventListener('pointerdown',()=>this.setDevice('keyboard'),{capture:true});
  addEventListener('blur',()=>{this.clear();action('blur');});
  canvas.addEventListener('pointerdown',e=>{if(e.button===0){canvas.focus({preventScroll:true});action('capturePointer');}});
  addEventListener('pointerup',()=>{this.drag=false;this.pointerObserve=false;});
  addEventListener('pointercancel',()=>{this.drag=false;this.pointerObserve=false;});
  // A menu, HUD control or browser cursor warp is not pilot travel. Start a
  // new absolute-position segment on re-entry; only a deliberate canvas click
  // opts into relative, unlimited steering. Neither path requires dragging.
  canvas.addEventListener('mouseleave',()=>{this.hoverX=null;});
  addEventListener('mousemove',e=>{
   if(!this.lookEnabled){this.hoverX=null;return;}
   if(document.pointerLockElement===canvas){this.mouse.x+=e.movementX;this.mouse.y+=e.movementY;}
   else if(e.target===canvas){
    if(this.hoverX!=null){this.mouse.x+=e.clientX-this.hoverX;this.mouse.y+=e.clientY-this.hoverY;}
    this.hoverX=e.clientX;this.hoverY=e.clientY;
   }else{this.hoverX=null;return;}
   this.setDevice('keyboard');
  });
  canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();const now=performance.now(),delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);if(now-this.wheelTime>180||Math.sign(delta)!==Math.sign(this.wheelDistance))this.wheelDistance=0;this.wheelTime=now;this.wheelDistance+=delta;const steps=Math.min(3,Math.floor(Math.abs(this.wheelDistance)/100));for(let i=0;i<steps;i++)this.action(delta<0?'zoomIn':'zoomOut');if(steps)this.wheelDistance%=100;},{passive:false});
  document.addEventListener('pointerlockchange',()=>{
   const locked=document.pointerLockElement===canvas,wasLocked=this.pointerLocked;
   this.capturePending=false;this.clearPointerMotion();
   if(locked&&(this.cancelCapture||this.inMenu)){
    // The browser granted an earlier canvas click after a menu took over.
    this.cancelCapture=true;document.exitPointerLock();return;
   }
   this.pointerLocked=locked;document.body.classList.toggle('mouse-flight',locked);
   if(!locked&&wasLocked&&!this.cancelCapture){this.lastPointerRelease=performance.now();this.action('pointerReleased');}
   this.cancelCapture=false;
  });
  addEventListener('gamepadconnected',()=>action('controllerConnected'));
  addEventListener('gamepaddisconnected',({gamepad})=>{
   // Polling may see an empty slot before the disconnect event arrives. A
   // spare controller leaving must not interrupt the pilot or rearm a held key.
   const used=this.pilotPad;
   if(!used||!gamepad||used.index!==gamepad.index||used.id!==gamepad.id)return;
   this.pilotPad=null;
   if(this.pad?.index===used.index&&this.pad?.id===used.id){this.pad=null;this.previous=[];}
   if(this.device==='gamepad')this.action('controllerDisconnected');
  });
 }
 setDevice(device){
  if(this.device===device)return;
  this.device=device;this.action('inputDevice');
 }
 capturePointer(){
  this.canvas.focus?.({preventScroll:true});
  if(this.inMenu||document.pointerLockElement||this.capturePending)return;
  if(!this.canvas.requestPointerLock){this.action('pointerUnavailable');return;}
  this.cancelCapture=false;this.capturePending=true;
  const failed=()=>{this.capturePending=false;if(!this.cancelCapture)this.action('pointerUnavailable');this.cancelCapture=false;};
  try{this.canvas.requestPointerLock()?.catch(failed);}catch{failed();}
 }
 releasePointer(){
  const locked=document.pointerLockElement===this.canvas;
  if(this.capturePending||locked)this.cancelCapture=true;
  if(locked)document.exitPointerLock();
 }
 clearPointerMotion(){this.mouse.x=this.mouse.y=0;this.hoverX=null;}
 // A short press keeps its familiar menu action; holding only changes the HUD.
 startHelpPress(tap){this.helpPress??={tap,at:performance.now(),shown:false};}
 endHelpPress(tap){
  const press=this.helpPress;if(press?.tap!==tap)return;
  this.helpPress=null;
  if(press.shown)this.action('hideLiveControls');
  else if(!this.inMenu&&performance.now()-press.at<HELP_HOLD_MS)this.action(tap);
 }
 clear(){this.helpPress=null;this.menuDirection=null;this.menuStickHeld=Math.max(Math.abs(this.pad?.axes[0]||0),Math.abs(this.pad?.axes[1]||0))>MENU_RELEASE;this.coastSince=this.downSince=this.viewSince=null;this.keys.clear();this.clearPointerMotion();this.drag=false;this.pointerObserve=false;this.wheelDistance=0;}
 // Keep held steering and drive across arrival. Only a fresh press can
 // take a photograph, start a maneuver or engage fast coast in the new scene.
 rearmPassageActions(){this.coastSince=this.downSince=this.viewSince=null;if(this.pad?.buttons[0]?.value>.01)this.blockedButtons.add(0);}
 rearm(){
  this.clear();this.blockedSticks.clear();this.blockedButtons.clear();
  const pad=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected);
  if(pad){
   for(const i of [0,2])if(Math.hypot(pad.axes[i]||0,pad.axes[i+1]||0)>STICK_DEAD)this.blockedSticks.add(i);
   for(const i of [0,1,4,5,6,7,8,13])if((pad.buttons[i]?.value||0)>.01)this.blockedButtons.add(i);
  }
  this.awaitNeutral=this.blockedSticks.size+this.blockedButtons.size>0;
 }
 // Route deliberate menu deflections through the D-pad actions. The lower
 // release threshold and dominant-axis margin keep a held diagonal on one row.
 navigateStick(pad,now){
  const [x=0,y=0]=pad.axes,ax=Math.abs(x),ay=Math.abs(y),reach=Math.max(ax,ay);
  if(reach<=MENU_RELEASE){this.menuStickHeld=false;this.menuDirection=null;return;}
  if(this.menuStickHeld)return;
  const last=this.menuDirection;
  const horizontal=Math.abs(ax-ay)<.12&&last ? last==='zoomOut'||last==='zoomIn' : ax>ay;
  const dir=horizontal?(x<0?'zoomOut':'zoomIn'):(y<0?'timeUp':'timeDown');
  if(dir!==last&&reach<MENU_ENGAGE)return;
  if(dir===last&&now<this.menuRepeatAt)return;
  this.menuDirection=dir;this.menuRepeatAt=now+(dir===last?150:400);
  if(![12,13,14,15].some(i=>pad.buttons[i]?.pressed))this.action(dir);
 }
 bindObserve(button){
  button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();this.pointerObserve=true;this.setDevice('keyboard');button.setPointerCapture(e.pointerId);});
  button.addEventListener('lostpointercapture',()=>this.pointerObserve=false);
  button.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();this.pointerObserve=true;}});
  button.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();this.pointerObserve=false;}});
  button.addEventListener('blur',()=>this.pointerObserve=false);
 }
 sample(dt=1/60){
  const pad=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected);
  if(pad){
   this.pad=pad;const b=i=>pad.buttons[i]?.value||0,now=performance.now();
   if([0,2].some(i=>Math.hypot(pad.axes[i]||0,pad.axes[i+1]||0)>STICK_DEAD)||pad.buttons.some(v=>v.pressed||v.value>.05)){this.pilotPad=pad;this.setDevice('gamepad');}
   // Menu actions can rearm flight during this sample. Resolve them before
   // reading flight controls, so the selection press never becomes thrust,
   // a photograph or a time hold in the newly entered scene.
   const previous=this.previous;this.previous=pad.buttons.map(v=>v.value>.5);
   if(this.inMenu)this.navigateStick(pad,now);
   const commands={1:'back',2:this.inMenu?'timeUp':'interact',3:!this.inMenu&&this.titanBandEnabled&&b(1)>.5?'surfaceBand':'view',10:'photo',11:'look',12:this.inMenu?'timeUp':'next',14:'zoomOut',15:'zoomIn'};
   for(const [i,name]of Object.entries(commands))if(b(+i)>.5&&!previous[i])this.action(name);
   if(b(9)>.5&&!previous[9]){if(this.liveHelpEnabled&&!this.inMenu)this.startHelpPress('pause');else this.action('pause');}
   if(b(9)<=.5&&previous[9])this.endHelpPress('pause');
   // One thumb control for finding a world or flying its optional pass. Menu
   // navigation acts on press; neither a hold nor rearming leaks a tap on release.
   const down=b(13)>.5;
   if(b(8)>.5&&!previous[8]){this.viewSince=this.inMenu?null:now;this.coastPress++;if(this.inMenu)this.action('map');}
   if(b(8)<=.5&&previous[8]&&this.viewSince!=null){const tap=now-this.viewSince<350;this.viewSince=null;if(tap)this.action('map');}
   if(this.inMenu){this.downSince=null;if(down&&!previous[13])this.action('timeDown');}
   else{
    if(down&&!previous[13]){if(this.fieldRecoveryEnabled&&b(1)>.5){this.downSince=null;this.action('recoverWorld');}else this.downSince=now;}
    if(this.downSince!=null&&(now-this.downSince>=550||!down)){
     const command=now-this.downSince>=550?'maneuver':'track';this.downSince=null;this.action(command);
    }
   }
   if(b(0)>.5&&!previous[0])this.action('confirm');
  }else{this.pad=null;this.previous=[];this.menuStickHeld=false;this.menuDirection=null;this.downSince=this.viewSince=null;this.blockedSticks.clear();this.blockedButtons.clear();}
  const help=this.helpPress;
  if(help&&!this.inMenu&&this.liveHelpEnabled&&!help.shown&&performance.now()-help.at>=HELP_HOLD_MS){help.shown=true;this.action('showLiveControls');}
  const k=this.keys;let lateral=Number(k.has('KeyD'))-Number(k.has('KeyA')),vertical=Number(k.has('KeyR'))-Number(k.has('KeyF')),thrust=Number(k.has('KeyW'))-Number(k.has('KeyS'));
  const mouseX=this.mouse.x,mouseY=this.mouse.y;
  let yaw=-mouseX*this.sensitivity,pitch=-mouseY*this.sensitivity,roll=(Number(k.has('KeyQ'))-Number(k.has('KeyE')))*.8;
  this.mouse.x=this.mouse.y=0;
  const turnScale=this.sensitivity/.002;
  yaw+=(Number(k.has('ArrowLeft'))-Number(k.has('ArrowRight')))*1.32*dt*turnScale;
  pitch+=(Number(k.has('ArrowUp'))-Number(k.has('ArrowDown')))*1.32*dt*turnScale;
  let coastTime=k.has('KeyY')&&this.coastSince!=null&&performance.now()-this.coastSince>=350,brake=k.has('Space'),observe=this.pointerObserve,boost=k.has('ShiftLeft')||k.has('ShiftRight');
  let menuOrbit=0,menuScroll=0,padTurn=0,padSteer=0; // Axis ownership: pitch (1), yaw (2), roll (4). Releases carry no new command.
  if(pad){
   const stick=(i,curve)=>{
    const x=pad.axes[i]||0,y=pad.axes[i+1]||0;
    if(this.blockedSticks.has(i)){if(Math.hypot(x,y)<=STICK_DEAD)this.blockedSticks.delete(i);return [0,0];}
    return stickVector(x,y,curve);
   };
   const b=i=>{
    const v=pad.buttons[i]?.value||0;
    if(this.blockedButtons.has(i)){if(v<=.01)this.blockedButtons.delete(i);return 0;}
    return v;
   };
   const [moveX,moveY]=stick(0,0),[lookX,lookY]=stick(2),bank=b(4)-b(5);
   padSteer=Math.max(Math.abs(lookX),Math.abs(lookY));
   if(this.inMenu){menuOrbit=lookX;menuScroll=lookY;}
   padTurn=(!pitch&&lookY?1:0)|(!yaw&&lookX?2:0)|(!roll&&bank?4:0);
   const liftOrDrive=b(7)-b(6);
   lateral+=moveX;thrust+=this.padLayout.stickForward?-moveY:liftOrDrive;vertical+=this.padLayout.stickForward?liftOrDrive:-moveY;
   yaw-=lookX*1.53*dt*turnScale;pitch-=lookY*1.29*dt*turnScale;roll+=bank*.68;boost||=b(4)>.5&&b(5)>.5;
   coastTime||=b(8)>.5&&this.viewSince!=null&&performance.now()-this.viewSince>=350;const hold=b(1),record=b(0);brake||=hold>.5;observe||=record>.5;
  }
  this.awaitNeutral=this.blockedSticks.size+this.blockedButtons.size>0;
  const mouseOnly=(mouseX!==0||mouseY!==0)&&yaw===-mouseX*this.sensitivity&&pitch===-mouseY*this.sensitivity&&!roll;
  yaw*=this.aimScale*.64;pitch*=this.aimScale*.64;roll*=.7;
  return {lateral,vertical,thrust,yaw,pitch,roll,padTurn,padSteer,menuScroll,menuOrbit,brake,observe,boost,mouseOnly,mouseX,mouseY,coastTime,coastPress:this.coastPress};
 }
}
