import {BODY_DATA,CHAPTERS} from './mission.js';
import {encounterContext} from './encounter-context.js';
import {opportunityPoint} from './opportunities.js';

// Direct entry and passage endpoints use the same position at the visit's epoch.
// A chapter resumed at a task may instead start at the previous observation.
export function arrivalPosition(world,visit,previousTask){
 const context=encounterContext(visit);
 let {body}=context,offset;
 if(context.study){
  if(!context.start)return opportunityPoint(context.opportunity,world);
  offset=context.start;
 }else{
  const chapter=CHAPTERS[visit.chapter];
  if(!chapter.start)return world.bodyPositions.voyager.clone();
  offset=previousTask?.point??chapter.start;
  body=previousTask?.frameBody??body;
 }
 return world.fromFrame(world.getFrame(body),offset,BODY_DATA[body].radius);
}

// Aim above the centre on these worlds to frame a horizon at the ordinary lens.
export function arrivalTarget(world,body){
 const center=world.bodyPositions[body].clone();
 if(['earth','jupiter','saturn','titan'].includes(body))center.addScaledVector(world.getFrame(body).y,BODY_DATA[body].radius*.51);
 return center;
}
