const groups = layout => ({
 keyboard: [
  ['Fly', [['Look / turn', 'Mouse / arrow keys'], ['Forward / backward flight', 'W / S'], ['Sideways / vertical flight', 'A D / R F'], ['Roll', 'Q / E'], ['Faster flight', 'Hold Shift']]],
  ['Flight & camera', [['Brake', 'Hold Space'], ['Take photograph', 'P'], ['Flight maneuvers', 'Tap Y'], ['Coast in fast local time (120×)', 'Hold Y'], ['Flyby contact sheet', 'Shift + P'], ['Lens', 'Scroll'], ['First / third person; camera menu', 'C / K'], ['Free look', 'V'], ['Follow / release subject', 'L']]],
  ['More controls', [['Unlimited mouse turning', 'Click flight view; Escape releases'], ['Fieldwork / discovery', 'X'], ['Fine control', 'Z'], ['Interface / bearings', 'H / G'], ['Explore / journal', 'M / J'], ['Review / recent photo', 'U / O'], ['Instruments', 'I'], ['Exposure', '− / +'], ['Sound', 'B'], ['Continue voyage', 'N'], ['Pause', 'Escape']]]
 ],
 gamepad: [
  ['Fly', [['Turn', 'Right stick'], ['Forward / backward flight', layout.forward.pair], ['Strafe left / right', layout.keys['A / D']], ['Rise or descend', layout.rise.pair], ['Roll', 'LB / RB'], ['Faster flight', 'Hold LB + RB']]],
  ['Flight & camera', [['Brake', 'Hold B'], ['Take photograph', 'Left-stick click'], ['Flight maneuvers', 'Hold D-pad ↓'], ['Coast in fast local time (120×)', 'Hold View'], ['Flyby contact sheet', 'View → Encounter'], ['Lens', 'D-pad ← / →'], ['First / third person; free look', 'Y / right-stick click'], ['Follow / release subject', 'Tap D-pad ↓']]],
  ['More controls', [['Fieldwork / discovery', 'X'], ['Continue voyage', 'D-pad ↑'], ['Record another view', 'Hold A'], ['Voyage', 'Tap View'], ['Fine control & interface', 'Menu → Settings'], ['Flight instruments', 'Menu → Settings'], ['Pause', 'Menu'], ['Select / back in menus', 'A / B']]]
 ]
});
// Physical positions stay fixed; the trigger callouts follow the selected layout.
export function padDiagram(layout,lesson=false){
 const face=(x,y,label)=>`<circle data-pad="${label}" class="face-${label}" cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y+4}" text-anchor="middle">${label}</text>`;
 return `<figure class="pad-diagram"><svg viewBox="${lesson?'132 0 228 136':'0 0 490 140'}" role="img" aria-label="Xbox control positions">
  <path class="pad-shell" d="M180 28 Q167 28 158 53 L141 109 Q136 134 154 130 L192 105 Q199 100 207 100 H284 Q292 100 300 105 L338 130 Q355 134 350 110 L334 53 Q327 28 314 28 Z"/>
  <g class="pad-hardware"><rect data-pad="LT" x="171" y="6" width="39" height="18" rx="6"/><rect data-pad="RT" x="282" y="6" width="39" height="18" rx="6"/>
  <path data-pad="LB" d="M169 32 Q175 23 209 27"/><path data-pad="RB" d="M283 27 Q316 23 323 32"/><circle data-pad="left" cx="183" cy="56" r="13"/><circle data-pad="right" cx="266" cy="88" r="13"/>
  <path data-pad="D-pad" d="M208 71h7v8h8v7h-8v8h-7v-8h-8v-7h8z"/><rect x="228" y="54" width="9" height="7" rx="2"/><rect data-pad="Menu" x="249" y="54" width="9" height="7" rx="2"/>
  ${face(301,44,'Y')}${face(317,59,'B')}${face(285,59,'X')}${face(301,74,'A')}</g>
  ${lesson?`<g class="lesson-arrows" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
   <path class="axis-fore" d="M183 47v18m-4-14 4-4 4 4m-8 10 4 4 4-4"/><path class="axis-strafe" d="M174 56h18m-14-4-4 4 4 4m10-8 4 4-4 4"/><path class="axis-turn" d="M257 88h18m-14-4-4 4 4 4m10-8 4 4-4 4m-5-13v18"/></g>`:`<g class="pad-type"><text x="190" y="19" text-anchor="middle">LT</text><text x="301" y="19" text-anchor="middle">RT</text>
  <path d="M165 15h-31 M166 56h-32 M197 83h-63 M325 15h31 M281 89h75 M168 31h-34 M323 31h33 M329 59h27 M232 65v45l-10 8 M254 65l-7 10v35l10 8"/>
  <g text-anchor="end"><text x="127" y="19">${layout.stickForward?'Descend':'Move back'}</text><text x="127" y="35">LB · Roll left</text><text x="127" y="60" class="stick-label">${layout.stickForward?'Left stick · Move':'Left stick · Strafe / lift'}</text><text x="127" y="87">↑ · Next stop</text></g>
  <text x="363" y="19">${layout.stickForward?'Rise':'Move forward'}</text><text x="363" y="35">RB · Roll right</text><text x="363" y="63">Hold B · Brake</text><text x="363" y="93" class="stick-label">Right stick · Steer</text><text x="220" y="131" text-anchor="end" translate="no">View</text><text x="259" y="131" translate="no">Menu</text></g>`}
 </svg>${lesson?'':`<figcaption>LT / RT are the rear triggers. LB / RB are the bumpers above them.</figcaption>`}</figure>`;
}
export function openControlsView({device,layout,ui,openPanel,onPractice,skills={}}) {
 let selected=device==='gamepad'?'gamepad':'keyboard';
 const table=rows=>`<dl class="controls-list">${rows.map(([label,key])=>`<dt>${label}</dt><dd>${key}</dd>`).join('')}</dl>`;
 const rowsByDevice=groups(layout);
 const content=()=>(selected==='gamepad'?padDiagram(layout):'')+rowsByDevice[selected].map(([title,rows],i)=>i<2?`<section><h3>${title}</h3>${table(rows)}</section>`:`<details class="control-more"><summary>${title}</summary>${table(rows)}</details>`).join('');
 const footer=()=>selected==='gamepad'?'Right stick to scroll this guide · D-pad to move · A to select · B to go back':'Release thrust to coast. Space opposes your drift. Tab to move · Enter to select · Esc to go back.';
 openPanel('guide','Flight controls',`<nav class="reference-tabs" aria-label="Control device"><button type="button" data-device="keyboard">Keyboard & mouse</button><button type="button" data-device="gamepad">Xbox</button></nav>${onPractice?'<div class="try-control"><label for="practice-select">Try a control in flight</label> <select id="practice-select"></select> <button type="button" id="practice-start">Try it →</button></div>':''}<div id="control-reference" class="control-reference"></div><footer class="reference-footer"><p id="control-footer">${footer()}</p><button class="primary" data-action="resume">Return to flight <span aria-hidden="true">→</span></button></footer>`);
 if(onPractice){const options=[['roll','Roll'],['rise','Rise or descend'],['boost','Faster flight'],['brake','Brake'],['zoom','Lens'],['view','Camera'],['look','Free look'],['track','Follow a world'],['precision','Fine control']];
  const menu=ui('practice-select');for(const [id,text] of options){const option=new Option(text,id);menu.add(option);}menu.value=options.find(([id])=>!skills[id])?.[0]||'roll';ui('practice-start').onclick=()=>onPractice(menu.value);
 }
 function render(){
  ui('control-reference').innerHTML=content();
  for(const button of ui('panel-content').querySelectorAll('[data-device]'))button.setAttribute('aria-pressed',String(button.dataset.device===selected));
 }
 for(const button of ui('panel-content').querySelectorAll('[data-device]'))button.addEventListener('click',()=>{selected=button.dataset.device;ui('control-footer').textContent=footer();render();button.focus();});
 render();
}
