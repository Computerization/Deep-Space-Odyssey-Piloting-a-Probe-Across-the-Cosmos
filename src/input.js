// A circular dead zone preserves direction while giving the centre room for
// fine framing. Full diagonal deflection has the same turn rate as an axis.
export function stickVector(x,y,dead=.13){
 const length=Math.hypot(x,y);
 if(length<=dead)return [0,0];
 const gain=((Math.min(1,length)-dead)/(1-dead))**2/length;
 return [x*gain,y*gain];
}
export class FlightInput {
 constructor(canvas,action){
  this.coastPress=0;this.keys=new Set();this.mouse={x:0,y:0};this.drag=false;this.device='keyboard';this.action=action;this.canvas=canvas;this.previous=[];this.pad=null;this.sensitivity=.002;this.aimScale=1;this.pointerObserve=false;this.awaitNeutral=false;this.blockedAxes=new Set();this.blockedButtons=new Set();this.wheelDistance=0;this.wheelTime=0;this.pointerLocked=false;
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
   const map={Escape:'pause',Space:'holdPressed',KeyX:'interact',KeyC:'view',KeyK:'camera',KeyU:'review',KeyO:'recentPhoto',KeyI:'instruments',KeyM:'map',KeyJ:'journal',KeyH:'hud',KeyG:'guidance',KeyZ:'precision',KeyP:e.shiftKey?'flyby':'photo',KeyT:'timeUp',BracketRight:'timeUp',BracketLeft:'timeDown',Equal:'exposureUp',Minus:'exposureDown',KeyN:'next',KeyB:'music',KeyV:'look',KeyL:'track',Enter:'confirm',Slash:'guide'};
   if(e.code==='Enter'&&e.target.matches('summary,a,[role="button"]'))return;
   if(map[e.code]){if(e.code==='Enter')e.preventDefault();action(map[e.code]);}
  });
  addEventListener('keyup',e=>{
   this.keys.delete(e.code);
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
  addEventListener('gamepaddisconnected',()=>{this.pad=null;this.previous=[];action('controllerDisconnected');});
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
 clear(){this.coastSince=this.downSince=this.viewSince=null;this.keys.clear();this.clearPointerMotion();this.drag=false;this.pointerObserve=false;this.wheelDistance=0;}
 rearm(){
  this.clear();this.blockedAxes.clear();this.blockedButtons.clear();
  const pad=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected);
  if(pad){
   pad.axes.forEach((v,i)=>{if(i<4&&Math.abs(v)>.13)this.blockedAxes.add(i);});
   for(const i of [0,1,4,5,6,7,8,13])if((pad.buttons[i]?.value||0)>.01)this.blockedButtons.add(i);
  }
  this.awaitNeutral=this.blockedAxes.size+this.blockedButtons.size>0;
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
   this.pad=pad;const b=i=>pad.buttons[i]?.value||0;
   if(pad.axes.some(v=>Math.abs(v)>.16)||pad.buttons.some(v=>v.pressed))this.setDevice('gamepad');
   // Menu actions can rearm flight during this sample. Resolve them before
   // reading flight controls, so the selection press never becomes thrust,
   // a photograph or a time hold in the newly entered scene.
   const previous=this.previous;this.previous=pad.buttons.map(v=>v.value>.5);
   const commands={1:'back',2:this.inMenu?'timeUp':'interact',3:'view',9:'pause',10:'photo',11:'look',12:this.inMenu?'timeUp':'next',14:'zoomOut',15:'zoomIn'};
   for(const [i,name]of Object.entries(commands))if(b(+i)>.5&&!previous[i])this.action(name);
   // One thumb control for finding a world or flying its optional pass. Menu
   // navigation acts on press; neither a hold nor rearming leaks a tap on release.
   const down=b(13)>.5,now=performance.now();
   if(b(8)>.5&&!previous[8]){this.viewSince=this.inMenu?null:now;this.coastPress++;if(this.inMenu)this.action('map');}
   if(b(8)<=.5&&previous[8]&&this.viewSince!=null){const tap=now-this.viewSince<350;this.viewSince=null;if(tap)this.action('map');}
   if(this.inMenu){this.downSince=null;if(down&&!previous[13])this.action('timeDown');}
   else{
    if(down&&!previous[13])this.downSince=now;
    if(this.downSince!=null&&(now-this.downSince>=550||!down)){
     const command=now-this.downSince>=550?'maneuver':'track';this.downSince=null;this.action(command);
    }
   }
   if(b(0)>.5&&!previous[0])this.action('confirm');
  }else{this.pad=null;this.previous=[];this.downSince=this.viewSince=null;this.blockedAxes.clear();this.blockedButtons.clear();}
  const k=this.keys;let lateral=Number(k.has('KeyD'))-Number(k.has('KeyA')),vertical=Number(k.has('KeyR'))-Number(k.has('KeyF')),thrust=Number(k.has('KeyW'))-Number(k.has('KeyS'));
  const mouseX=this.mouse.x,mouseY=this.mouse.y;
  let yaw=-mouseX*this.sensitivity,pitch=-mouseY*this.sensitivity,roll=(Number(k.has('KeyQ'))-Number(k.has('KeyE')))*.8;
  this.mouse.x=this.mouse.y=0;
  const turnScale=this.sensitivity/.002;
  yaw+=(Number(k.has('ArrowLeft'))-Number(k.has('ArrowRight')))*1.32*dt*turnScale;
  pitch+=(Number(k.has('ArrowUp'))-Number(k.has('ArrowDown')))*1.32*dt*turnScale;
  let coastTime=k.has('KeyY')&&this.coastSince!=null&&performance.now()-this.coastSince>=350,brake=k.has('Space'),observe=this.pointerObserve,boost=k.has('ShiftLeft')||k.has('ShiftRight');
  if(pad){
   const a=i=>{
    const v=pad.axes[i]||0;
    if(this.blockedAxes.has(i)){if(Math.abs(v)<=.13)this.blockedAxes.delete(i);return 0;}
    return v;
   };
   const b=i=>{
    const v=pad.buttons[i]?.value||0;
    if(this.blockedButtons.has(i)){if(v<=.01)this.blockedButtons.delete(i);return 0;}
    return v;
   };
   const [moveX,moveY]=stickVector(a(0),a(1)),[lookX,lookY]=stickVector(a(2),a(3));
   lateral+=moveX;vertical-=moveY;yaw-=lookX*1.92*dt*turnScale;pitch-=lookY*1.92*dt*turnScale;thrust+=b(7)-b(6);roll+=(b(4)-b(5))*.8;boost||=b(4)>.5&&b(5)>.5;
   coastTime||=b(8)>.5&&this.viewSince!=null&&performance.now()-this.viewSince>=350;const hold=b(1),record=b(0);brake||=hold>.5;observe||=record>.5;
  }
  this.awaitNeutral=this.blockedAxes.size+this.blockedButtons.size>0;
  const mouseOnly=(mouseX!==0||mouseY!==0)&&yaw===-mouseX*this.sensitivity&&pitch===-mouseY*this.sensitivity&&!roll;
  yaw*=this.aimScale;pitch*=this.aimScale;
  return {lateral,vertical,thrust,yaw,pitch,roll,brake,observe,boost,mouseOnly,mouseX,mouseY,coastTime,coastPress:this.coastPress};
 }
}
