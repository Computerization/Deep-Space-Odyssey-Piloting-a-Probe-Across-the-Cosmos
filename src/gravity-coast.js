// Release at the top of a spherical world with a purely sideways velocity.
// Units: initial centre distance and sqrt(r³/GM) seconds. No assisted engine,
// tracking, tides or close-pass floor. The first crossing ends the experiment.
const R=s=>Math.hypot(s.x,s.y);
function step(s,h){
 const a=-1/R(s)**3,x=s.x+s.vx*h+.5*a*s.x*h*h,y=s.y+s.vy*h+.5*a*s.y*h*h,b=-1/Math.hypot(x,y)**3;
 return {t:s.t+h,x,y,vx:s.vx+.5*h*(a*s.x+b*x),vy:s.vy+.5*h*(a*s.y+b*y)};
}
export function gravityCoast(mu,range,radius,ratio){
 if(!(mu>0&&range>radius&&radius>0&&ratio>=0&&ratio<=1.6))throw RangeError('Invalid coast setup');
 const unit=Math.sqrt(range**3/mu),surface=radius/range,samples=[{t:0,x:0,y:-1,vx:ratio,vy:0}];let hit=false;
 while(samples.at(-1).t<2*Math.PI){const s=samples.at(-1),h=Math.min(.008*R(s)**1.5,2*Math.PI-s.t);let next=step(s,h);
  if(R(next)<=surface){let lo=0,hi=h;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(R(step(s,mid))>surface)lo=mid;else hi=mid;}next=step(s,hi);hit=true;}
  samples.push(next);if(hit)break;
 }
 const seconds=samples.at(-1).t*unit;
 function at(time){const t=Math.max(0,Math.min(seconds,time))/unit;let a=0,b=samples.length-1;while(b-a>1){const m=(a+b)>>1;if(samples[m].t<=t)a=m;else b=m;}
  const s=step(samples[a],t-samples[a].t);return {...s,index:a,separation:range*Math.hypot(s.x-ratio*t,s.y+1),altitude:Math.max(0,range*R(s)-radius)};
 }
 return {samples,at,unit,seconds,surface,hit,circularSpeed:Math.sqrt(mu/range)};
}
