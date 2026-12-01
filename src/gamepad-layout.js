// Only the fore/aft stick and the triggers trade axes. Flight and prompts
// read the same profile. Changing layouts leaves menu input and flight state intact.
const stick={up:'Left stick ↑',down:'Left stick ↓',pair:'Left stick ↑ / ↓'};
const triggers={up:'RT',down:'LT',pair:'RT / LT'};
function layout(id,stickForward){
 const forward=stickForward?stick:triggers,rise=stickForward?triggers:stick;
 const keys={W:forward.up,S:forward.down,R:rise.up,F:rise.down,A:'Left stick ←',D:'Left stick →',
  'A / D':'Left stick ← / →','Q / E':'LB / RB',V:'Press right stick',Mouse:'Right stick',Space:'B',L:'Tap D-pad ↓'};
 return {id,stickForward,forward,rise,keys};
}
const standard=layout('standard',true),classic=layout('classic',false);
export const gamepadLayout=id=>id==='classic'?classic:standard;
