import test from 'node:test';import assert from 'node:assert/strict';import {gamepadLayout} from '../src/gamepad-layout.js';import {FlightInput} from '../src/input.js';
function setup(){
 const events=new Map();globalThis.addEventListener=(type,fn)=>events.set(type,fn);
 globalThis.document={addEventListener:(type,fn)=>events.set(type,fn),pointerLockElement:null,body:{classList:{toggle(){}}}};
 const pad={id:'Test Xbox',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[pad]}});
 const input=new FlightInput({addEventListener(){}},()=>{});
 const key=(code,repeat=false)=>events.get('keydown')({code,repeat,target:{matches:()=>false},preventDefault(){}});
 return {input,pad,key,disconnect:gamepad=>events.get('gamepaddisconnected')({gamepad}),lockChange:()=>events.get('pointerlockchange')(),move:e=>events.get('mousemove')(e),release:code=>events.get('keyup')({code})};
}
test('only the controller flying the probe can pause it on disconnect',()=>{
 const {input,pad,disconnect,key}=setup(),actions=[];input.action=a=>actions.push(a);
 pad.buttons[3]={pressed:true,value:1};input.sample();actions.length=0;
 for(const spare of [{...pad,index:1},{...pad,id:'Other controller'}]){
  disconnect(spare);assert.equal(input.pad,pad);input.sample();
 }
 assert.deepEqual(actions,[],'disconnecting a spare must not repeat the held view button');
 pad.connected=false;input.sample();disconnect({...pad});disconnect({...pad});
 assert.deepEqual(actions,['controllerDisconnected'],'the pilot gets one pause even when polling noticed the loss first');
 pad.connected=true;input.sample();pad.buttons[3]={pressed:false,value:0};input.sample();key('KeyW');actions.length=0;
 pad.connected=false;disconnect({...pad});assert.equal(input.sample().thrust,1);assert.deepEqual(actions,[],'the keyboard pilot keeps flying');
});
test('a fresh keyboard turn works on the very first sample after resuming',()=>{
 const {input,key}=setup();input.rearm();key('ArrowRight');assert.ok(input.sample().yaw<0);
});
test('held keyboard thrust needs a release while a new direction remains usable',()=>{
 const {input,key,release}=setup();key('KeyW');input.rearm();key('KeyW',true);key('ArrowLeft');
 const held=input.sample();assert.equal(held.thrust,0);assert.ok(held.yaw>0);release('KeyW');key('KeyW');assert.equal(input.sample().thrust,1);
});
test('a held trigger is isolated without blocking a newly moved stick or keyboard',()=>{
 const {input,pad,key}=setup();pad.buttons[7]={pressed:true,value:1};input.rearm();pad.axes[2]=.8;key('KeyD');
 const held=input.sample();assert.equal(held.vertical,0);assert.ok(held.yaw<0);assert.equal(held.lateral,1);
 pad.buttons[7]={pressed:false,value:0};input.sample();pad.buttons[7]={pressed:true,value:.6};assert.equal(input.sample().vertical,.6);
});
test('held controller axes rearm independently as each returns to its dead zone',()=>{
 const {input,pad}=setup();pad.axes=[.8,0,.8,0];input.rearm();assert.equal(input.sample().lateral,0);assert.equal(input.sample().yaw,0);
 pad.axes[2]=0;input.sample();pad.axes[2]=-.8;const resumed=input.sample();assert.ok(resumed.yaw>0);assert.equal(resumed.lateral,0);
});
test('WASD thrust, QE roll, RF vertical motion and Shift cruise remain distinct',()=>{
 const {input,key,release}=setup();key('KeyQ');assert.ok(input.sample().roll>0);assert.equal(input.sample().vertical,0);release('KeyQ');key('KeyE');assert.ok(input.sample().roll<0);release('KeyE');key('KeyR');assert.equal(input.sample().vertical,1);release('KeyR');key('KeyF');assert.equal(input.sample().vertical,-1);release('KeyF');key('ShiftLeft');assert.equal(input.sample().boost,true);
});

test('hover steering excludes travel outside the canvas and ignores the warp on resume',()=>{
 const {input,move}=setup();input.lookEnabled=true;
 const at=(x,y,target=input.canvas)=>move({target,clientX:x,clientY:y,movementX:800,movementY:-450});
 at(15,10);assert.equal(Math.abs(input.sample().yaw),0);at(35,10);assert.equal(input.sample().yaw,-.04*.64);
 at(220,180,{});at(400,300);assert.equal(Math.abs(input.sample().yaw),0);at(396,300);assert.equal(input.sample().yaw,.008*.64);
 input.rearm();at(900,300);assert.equal(Math.abs(input.sample().yaw),0);
});
test('only a locked encounter consumes relative motion, including against a screen edge',()=>{
 const {input,move}=setup();document.pointerLockElement=input.canvas;
 const relative=()=>move({target:input.canvas,clientX:0,clientY:0,movementX:-7,movementY:0});
 input.lookEnabled=false;relative();assert.equal(Math.abs(input.sample().yaw),0);
 input.lookEnabled=true;relative();relative();assert.equal(input.sample().yaw,.028*.64);
});

test('a late browser lock grant after visiting a menu is released without pausing again',()=>{
 const {input,lockChange}=setup(),actions=[];input.action=a=>actions.push(a);
 input.canvas.requestPointerLock=()=>{};input.capturePointer();assert.ok(input.capturePending);
 input.inMenu=true;input.releasePointer();input.inMenu=false;
 document.exitPointerLock=()=>{document.pointerLockElement=null;};
 document.pointerLockElement=input.canvas;lockChange();assert.equal(document.pointerLockElement,null);
 lockChange();assert.equal(input.pointerLocked,false);assert.deepEqual(actions,[]);
});

test('fast coast distinguishes key presses and a held View from a tap on the chart',()=>{
 const {input,pad,key,release}=setup(),actions=[];input.action=a=>actions.push(a);
 key('KeyY');assert.equal(input.sample().coastTime,false);release('KeyY');assert.deepEqual(actions,['maneuver']);actions.length=0;
 key('KeyY');input.coastSince-=400;const first=input.sample();assert.ok(first.coastTime);release('KeyY');key('KeyY');input.coastSince-=400;const next=input.sample();assert.ok(next.coastTime&&next.coastPress>first.coastPress);release('KeyY');assert.deepEqual(actions,[]);
 const view=down=>{pad.buttons[8]={pressed:down,value:+down};return input.sample();};
 assert.equal(view(true).coastTime,false);view(false);assert.ok(actions.includes('map'));actions.length=0;
 view(true);input.viewSince-=400;assert.ok(view(true).coastTime);view(false);assert.ok(!actions.includes('map'));
 view(true);input.rearm();assert.equal(view(true).coastTime,false);view(false);assert.ok(!actions.includes('map'));
});

test('the left stick gives thrust sooner; the right stick preserves fine, bounded steering',async()=>{
 const {stickVector}=await import('../src/input.js');
 for(const angle of [0,.4,.8,1.4,2.2]){
  let prev=0;
  for(const radius of [.05,.12,.15,.25,.5,.75,.95,1]){
   const [x,y]=stickVector(radius*Math.cos(angle),radius*Math.sin(angle)),speed=Math.hypot(x,y);
   if(radius<.13)assert.equal(speed,0);else assert.ok(Math.abs(Math.atan2(y,x)-angle)<1e-10);
   assert.ok(speed>=prev&&speed<=1+1e-12);prev=speed;
  }
  assert.ok(Math.abs(prev-1)<1e-12);
 }
 const {pad,input}=setup(),read=(x,y)=>{pad.axes=[x,y,x,y];return input.sample(1);};
 assert.equal(read(.08,.08).padTurn,0);
 const fine=read(.2,0),half=read(.5,0),full=read(1,0),pitch=read(0,-1);
 assert.ok(Math.abs(fine.yaw)>.01&&Math.abs(fine.yaw)<.04);assert.ok(half.lateral>.4&&half.lateral<.5);
 assert.ok(Math.abs(half.yaw)<.23&&Math.abs(half.yaw)>.16);assert.ok(-full.yaw>.94&&-full.yaw<1.01);
 assert.ok(pitch.pitch>.79&&pitch.pitch<-full.yaw);assert.equal(full.padTurn,2);assert.equal(pitch.padTurn,1);
 input.aimScale=.2;assert.equal(read(1,0).yaw,full.yaw*.2);
});
test('a diagonal is rearmed as a stick, including near the corner of the dead zone',()=>{
 const {input,pad}=setup();pad.axes=[.11,.11,0,0];input.rearm();pad.axes[0]=0;pad.axes[1]=.8;pad.axes[2]=.8;
 const s=input.sample();assert.equal(s.thrust,0);assert.ok(s.yaw<0);pad.axes[1]=0;input.sample();pad.axes[1]=.8;assert.ok(input.sample().thrust<0);
});
test('menu stick requires a fresh deflection, respects diagonal hysteresis and repeats at a bounded rate',()=>{
 const {input,pad}=setup(),actions=[];input.inMenu=true;input.action=name=>actions.push(name);
 const at=(x,y,t)=>{pad.axes=[x,y,0,0];input.navigateStick(pad,t);};
 pad.axes[1]=1;input.pad=pad;input.clear();at(0,1,0);assert.deepEqual(actions,[]);
 at(0,0,1);at(0,.4,2);at(.66,.7,3);at(.75,.7,4);at(.75,.7,402);assert.deepEqual(actions,['timeDown']);
 at(.75,.7,403);at(1,.1,404);at(1,0,1900);at(1,0,1901);assert.deepEqual(actions,['timeDown','timeDown','zoomIn','zoomIn']);
 at(0,0,1902);at(0,-.8,1903);assert.equal(actions.at(-1),'timeUp');
});

for(const classic of [false,true])test(`stick/trigger assignment, diagonal, coast and labels (${classic?'Classic':'Standard'})`,()=>{
 const {pad,input}=setup();if(classic)input.padLayout=gamepadLayout('classic');
 const value=(y,rt=0,lt=0,x=0)=>{pad.axes=[x,y,0,0];pad.buttons[7]={value:rt};pad.buttons[6]={value:lt};const {lateral,thrust,vertical}=input.sample();return [lateral,thrust,vertical];};
 assert.deepEqual(value(-1),classic?[0,0,1]:[0,1,0]);assert.deepEqual(value(1),classic?[0,0,-1]:[0,-1,0]);
 assert.deepEqual(value(0,.6),classic?[0,.6,0]:[0,0,.6]);assert.deepEqual(value(0,0,.6),classic?[0,-.6,0]:[0,0,-.6]);
 const v=value(-1,0,0,1);assert.ok(Math.abs(Math.hypot(...v)-1)<1e-10);assert.equal(v[0],v[classic?2:1]);
 assert.deepEqual(value(0),[0,0,0]);assert.equal(input.padLayout.keys.W,classic?'RT':'Left stick ↑');assert.equal(input.padLayout.keys.F,classic?'Left stick ↓':'LT');
});

test('holding or tapping the same help input never fires both glance and pause/guide',()=>{
 const {input,pad,key,release}=setup(),actions=[];input.action=a=>actions.push(a);input.liveHelpEnabled=true;
 const button=down=>{pad.buttons[9]={pressed:down,value:+down};input.sample();};
 button(true);input.helpPress.at-=500;input.sample();button(false);assert.deepEqual(actions.filter(x=>x!=='inputDevice'),['showLiveControls','hideLiveControls']);
 actions.length=0;button(true);button(false);assert.deepEqual(actions,['pause']);
 actions.length=0;key('Slash');input.helpPress.at-=500;input.sample();release('Slash');assert.deepEqual(actions.filter(x=>x!=='inputDevice'),['showLiveControls','hideLiveControls']);
 actions.length=0;key('Slash');input.rearm();release('Slash');assert.deepEqual(actions,[]);
});
