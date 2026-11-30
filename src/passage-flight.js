// One camera on one ship. Only the joins between an assisted viewpoint and the
// sampled trajectory are staged. Distances are km; date is the historical JD.
import {Vector3,Quaternion,Matrix4} from '../vendor/three/three.core.js';
import {trajectoryState,voyagerTrack} from './trajectory.js';
const v=a=>new Vector3(a[0],a[2],-a[1]);
const parents={moon:'earth',io:'jupiter',titan:'saturn'};
const planets=['earth','jupiter','saturn'];
const up=new Vector3(0,1,0);
export const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function passageClock(p){const a=p**4,b=(1-p)**4;return a/(a+b);}
const mat=new Matrix4();
const look=(from,to)=>new Quaternion().setFromRotationMatrix(mat.lookAt(from,to,up));
// A straight blend between antipodal viewing positions would cut through a
// planet. Interpolate range and arc separately; even opposite radii are safe.
function bridge(a,b,u){
 if(u<=0)return a.clone();if(u>=1)return b.clone();
 const ra=a.length(),rb=b.length();if(Math.min(ra,rb)<1)return a.clone().lerp(b,u);
 const n=a.clone().divideScalar(ra),m=b.clone().divideScalar(rb),dot=Math.max(-1,Math.min(1,n.dot(m)));
 const side=m.addScaledVector(n,-dot);if(side.lengthSq()<1e-16)side.copy(Math.abs(n.y)<.95?up:new Vector3(1,0,0)).addScaledVector(n,-(Math.abs(n.y)<.95?n.y:n.x));
 const angle=Math.acos(dot)*u;return n.multiplyScalar(Math.cos(angle)).addScaledVector(side.normalize(),Math.sin(angle)).multiplyScalar(ra*(rb/ra)**u);
}
export function createPassageFlight(world,t,sourceBody,arriveAt){
 const objects=world.ephemeris.objects,from=t.sourceEpoch,to=t.arrivalEpoch,d=t.end-t.start;
 const snap=(id,i)=>v(objects[id][i].position);
 const records=voyagerTrack(world);
 const short=Math.abs(d)<2,chart=world.chartEphemeris;
 const offsets={};for(const id of planets)offsets[id]=[from,to].map((i,k)=>snap(id,i).sub(v(chart.state(id,k?t.end:t.start).position)));
 const satellite={};for(const [id,parent] of Object.entries(parents))satellite[id]=[from,to].map(i=>snap(id,i).sub(snap(parent,i)));
 // Hermite lookup is chronological even when the player revisits an earlier epoch.
 const chronological=d<0?[to,from]:[from,to];
 const endpoints=short&&Object.fromEntries(Object.entries(objects).map(([id,rows])=>[id,chronological.map(i=>[rows[i].jd,...rows[i].position,...rows[i].velocity])]));
 const endCenter=snap(t.body,to),startOffset=t.origin.clone().sub(snap(sourceBody,from)),endOffset=arriveAt.clone().sub(endCenter);
 const mid=trajectoryState(records,(t.start+t.end)/2),cruiseAim=look(new Vector3(),v(mid.velocity));
 const initial=t.orientation.clone().multiply(t.look),lens=t.fov;
 const pose=(p,out)=>{
  const u=passageClock(p),jd=t.start+d*u;
  for(const id of planets){const pos=out[id];if(short)pos.copy(v(trajectoryState(endpoints[id],jd).position));else pos.copy(v(chart.state(id,jd).position)).addScaledVector(offsets[id][0],1-u).addScaledVector(offsets[id][1],u);}
  for(const [id,parent] of Object.entries(parents)){
   // Only the short Titan–Saturn leg resolves moon motion during cruise.
   // Elsewhere endpoint-relative moon layouts blend while the moons are subpixel.
   if(short)out[id].copy(v(trajectoryState(endpoints[id],jd).position));
   else out[id].copy(out[parent]).add(satellite[id][0]).addScaledVector(satellite[id][1],u).addScaledVector(satellite[id][0],-u);
  }
  const state=trajectoryState(records,jd),historic=out.voyager.copy(p===0?snap('voyager',from):p===1?snap('voyager',to):v(state.position));let position=historic.clone();
  if(p<.31){const k=ease(p/.31);position=sourceBody==='voyager'?position.addScaledVector(startOffset,1-k):bridge(startOffset,position.sub(out[sourceBody]),k).add(out[sourceBody]);}
  if(p>.69){const k=ease((p-.69)/.31);position=t.body==='voyager'?position.addScaledVector(endOffset,k):bridge(position.sub(out[t.body]),endOffset,k).add(out[t.body]);}
  return {position,velocity:v(state.velocity),jd};
 };
 const scratch=Object.fromEntries(Object.keys(world.bodyPositions).map(id=>[id,new Vector3()]));
 // Plan the pan on the celestial sphere. A sequence of horizon-preserving
 // rotations keeps the lens upright even when a subject crosses a pole.
 const home=q=>new Vector3(0,0,-1).applyQuaternion(q);
 const targetFrame=t.body==='voyager'?(t.next===4?look(new Vector3(),v(objects.voyager[to].velocity)):look(arriveAt,snap('earth',to))):look(arriveAt,endCenter.clone().add(t.arrivalLift));
 const keys=[{p:0,q:initial}];
 for(const [p,subject] of SHOTS[t.body==='voyager'?t.next:t.body]||SHOTS.jupiter){
  const last=keys.at(-1).q,at=pose(p,scratch).position;
  let ray;
  if(subject==='course')ray=home(cruiseAim);
  else if(subject==='entry')ray=home(initial);
  else if(subject==='finish')ray=home(targetFrame);
  else{
   const id=subject==='leave'?sourceBody:subject==='arrive'?t.body:subject==='home'?'earth':subject==='pair'?sourceBody:subject;
   if(id==='voyager')ray=home(initial);else ray=scratch[id].clone().sub(at);
   if(subject==='arrive')ray.addScaledVector(t.arrivalLift,ease((p-.78)/.22));
   if(subject==='pair'){
    const other={earth:'moon',jupiter:'io',titan:'saturn',saturn:'titan'}[id];
    if(other){const towards=scratch[other].clone().sub(at).normalize();ray.normalize();const angle=ray.angleTo(towards);if(angle<.60)ray.lerp(towards,.30);}
   }
  }
  const q=new Quaternion().setFromUnitVectors(home(last),ray.normalize()).multiply(last);keys.push({p,q});
 }
 const last=keys.at(-1).q,naturalEnd=new Quaternion().setFromUnitVectors(home(last),home(targetFrame)).multiply(last);
 keys.push({p:1,q:naturalEnd});
 // Parallel transport can accumulate considerable roll over a long arc. Pay
 // it back over the cruise instead of rolling a giant horizon at the handoff.
 const twist=naturalEnd.clone().invert().multiply(targetFrame);const roll=2*Math.atan2(twist.z*Math.sign(twist.w||1),Math.abs(twist.w));
 const z=new Vector3(0,0,1);for(const key of keys)key.q=key.q.clone().multiply(new Quaternion().setFromAxisAngle(z,roll*ease((key.p-.18)/.60)));
 const pan=cameraSpline(keys);
 return function sample(p,steady){
  const state=pose(p,world.bodyPositions),aim=pan(p);
  // Keep a free-look/chase silhouette intact at takeoff and fold the look
  // offset back into the spacecraft frame gradually, without changing the gaze.
  const lookOffset=t.look.clone().slerp(new Quaternion(),ease(p/.32));
  const attitude=aim.multiply(lookOffset.clone().invert());
  return {...state,attitude,look:steady?attitude.clone().invert().multiply(initial):lookOffset,fov:lens+(58-lens)*(steady?0:ease(p/.30))};
 };
}

// Times are fractions of *screen* time. Close encounters have a foreground
// handoff; the outer legs turn towards real bearings, not invented scenery.
const SHOTS={
 jupiter:[[.065,'leave'],[.15,'pair'],[.22,'leave'],[.47,'course'],[.69,'jupiter'],[.83,'arrive'],[.94,'arrive']],
 titan:[[.08,'pair'],[.15,'leave'],[.44,'course'],[.64,'saturn'],[.77,'titan'],[.90,'arrive']],
 saturn:[[.09,'leave'],[.20,'pair'],[.48,'saturn'],[.69,'saturn'],[.86,'arrive'],[.94,'arrive']],
 3:[[.075,'leave'],[.16,'pair'],[.41,'course'],[.72,'home'],[.90,'home']],
 4:[[.12,'entry'],[.26,'home'],[.70,'course'],[.92,'finish']],
 5:[[.12,'entry'],[.30,'course'],[.74,'home'],[.93,'home']]
};
// Spherical cubic Bézier segments share angular velocity at their knots.
// Use time-weighted, limited tangents so unequally spaced beats never whip
// through the stars. Endpoints come gently to rest before control returns.
function cameraSpline(keys){
 const delta=(q,to)=>{const d=q.clone().invert().multiply(to);if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const n=Math.hypot(d.x,d.y,d.z);return new Vector3(d.x,d.y,d.z).multiplyScalar(n>1e-12?Math.atan2(n,d.w)/n:1);};
 const shift=(q,v,h)=>{const a=v.length()*h;if(Math.abs(a)<1e-12)return q.clone();const k=Math.sin(a)/v.length();return q.clone().multiply(new Quaternion(v.x*k,v.y*k,v.z*k,Math.cos(a)));};
 const slopes=keys.map(({p,q},i)=>{if(!i||i===keys.length-1)return new Vector3();const a=keys[i-1],b=keys[i+1],incoming=delta(q,a.q).divideScalar(a.p-p),outgoing=delta(q,b.q).divideScalar(b.p-p);
  if(incoming.dot(outgoing)<=0)return new Vector3();const limit=Math.min(incoming.length(),outgoing.length());return incoming.add(outgoing).multiplyScalar(.5).clampLength(0,limit);});
 const segments=keys.slice(1).map((b,i)=>{const a=keys[i],h=(b.p-a.p)/3;return [a.q,shift(a.q,slopes[i],h),shift(b.q,slopes[i+1],-h),b.q];});
 return p=>{let i=0;while(i<segments.length-1&&p>keys[i+1].p)i++;const u=(p-keys[i].p)/(keys[i+1].p-keys[i].p),[a,b,c,d]=segments[i];
  const ab=a.clone().slerp(b,u),bc=b.clone().slerp(c,u),cd=c.clone().slerp(d,u);return ab.slerp(bc,u).slerp(bc.slerp(cd,u),u);};
}
