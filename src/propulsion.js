// km, kg, seconds. One 0.889 N equivalent jet, not all 16 firing together.
// NASA FAQ wet mass; NASA Backgrounder fuel load. Isp is a declared generic
// 220 s hydrazine approximation, not reconstructed Voyager telemetry.
export const PROPULSION=Object.freeze({thrustN:.889,wetMassKg:815,fuelKg:104,ispSeconds:220,g0:9.80665});
export const DRY_MASS=PROPULSION.wetMassKg-PROPULSION.fuelKg;
export const INITIAL_ACCELERATION=PROPULSION.thrustN/PROPULSION.wetMassKg/1000;
// JPL NAIF gm_de440.tpc (2022-12-14), body-centre values in km³/s².
// Use planet IDs (e.g. 599), not system barycentre GMs: Io is a separate source.
export const GM=Object.freeze({
 sun:132712440041.279419,mercury:22031.8685514,venus:324858.592,earth:398600.43550702266,
 moon:4902.80011845755,mars:42828.37362069909,jupiter:126686531.9003704,io:5959.915466180539,
 saturn:37931206.23436167,titan:8978.137095521046,uranus:5793951.256527211,neptune:6835103.145462294
});
export function burn(fuel,throttle,seconds){
 const demand=Math.min(1,Math.max(0,throttle)),available=Math.max(0,Math.min(PROPULSION.fuelKg,fuel));
 const used=Math.min(available,PROPULSION.thrustN*demand*Math.max(0,seconds)/(PROPULSION.ispSeconds*PROPULSION.g0));
 const deltaV=used?PROPULSION.ispSeconds*PROPULSION.g0/1000*Math.log((DRY_MASS+available)/(DRY_MASS+available-used)):0;
 return {fuel:available-used,deltaV,acceleration:available?PROPULSION.thrustN*demand/(DRY_MASS+available)/1000:0};
}
// Unnormalised J2, reference radius (km), and pole in the scene's ICRF axes.
// Keep the harmonic's published radius, not the level chosen for rendering.
const pole=(ra,dec)=>{ra*=Math.PI/180;dec*=Math.PI/180;return [Math.cos(dec)*Math.cos(ra),Math.sin(dec),-Math.cos(dec)*Math.sin(ra)];};
const zonal={earth:[.00108263,6378.137,[0,1,0]],jupiter:[.01469657,71492,pole(268.06,64.5)],saturn:[.016290573,60330,pole(40.589,83.537)]};
const sources=Object.keys(GM);
function addField(out,x,y,z,id,mu){
 const r2=x*x+y*y+z*z;if(r2===0)return;
 const k=mu/(r2*Math.sqrt(r2)),j=zonal[id];let radial=k;
 if(j){const [j2,radius,n]=j,h=x*n[0]+y*n[1]+z*n[2],q=1.5*j2*radius*radius/r2;
  radial*=1+q*(1-5*h*h/r2);const axial=2*k*q*h;
  out.x+=axial*n[0];out.y+=axial*n[1];out.z+=axial*n[2];}
 out.x+=x*radial;out.y+=y*radial;out.z+=z*radial;
}
// Both live vectors and the array-based forecast use the same differential
// field. Translation of a held encounter origin is not spacecraft thrust.
export function encounterGravity(position,centres,anchor,out){
 const origin=centres[anchor],x=position.x??position[0],y=position.y??position[1],z=position.z??position[2];out.x=out.y=out.z=0;
 for(const id of sources){const c=centres[id];if(!c)continue;const cx=c.x??c[0],cy=c.y??c[1],cz=c.z??c[2];
  addField(out,cx-x,cy-y,cz-z,id,GM[id]);
  if(origin&&id!==anchor)addField(out,cx-(origin.x??origin[0]),cy-(origin.y??origin[1]),cz-(origin.z??origin[2]),id,-GM[id]);}
 return out;
}
export function gravity(position,centres,anchor){const {x,y,z}=encounterGravity(position,centres,anchor,{});return [x,y,z];}
// One-second samples of the same free trajectory. Only evaluated on opening
// Instruments, not during rendering. Distance in km from the release point.
export function fallFromRest(start,centres,anchor,seconds=60){
 const samples=[0];let p=start,v=[0,0,0];for(let i=0;i<seconds;i++){const s=integratePhysicalFlight(p,v,[0,0,0],0,1,centres,anchor);p=s.position;v=s.velocity;samples.push(Math.hypot(...p.map((x,j)=>x-start[j])));}return samples;
}
export function integratePhysicalFlight(position,velocity,direction,fuel,seconds,centres,anchor){
 const magnitude=Math.hypot(...direction),throttle=Math.min(1,magnitude),unit=direction.map(v=>v/Math.max(1e-20,magnitude));
 const engine=burn(fuel,throttle,seconds),a0=gravity(position,centres,anchor),thrust=seconds>0?engine.deltaV/seconds:0;
 const next=position.map((v,i)=>v+velocity[i]*seconds+.5*(a0[i]+unit[i]*thrust)*seconds*seconds);
 const a1=gravity(next,centres,anchor);
 return {position:next,velocity:velocity.map((v,i)=>v+.5*(a0[i]+a1[i])*seconds+unit[i]*engine.deltaV),...engine};
}
