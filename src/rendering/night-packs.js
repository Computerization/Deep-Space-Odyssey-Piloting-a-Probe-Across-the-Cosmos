// One installed pack per NASA source quadrant; retain at most two compressed
// packs and decode only the visible WebP tiles. Ranges are local Blob slices:
// the same path works from the service worker without downloading 512 URLs.
export class NightPacks {
 constructor(){this.cache=new Map();}
 async tile(x,y){
  const name=String.fromCharCode(65+(x>>3))+(1+(y>>3));
  let pack=this.cache.get(name);
  if(!pack){
   const response=await fetch(`assets/textures/night-detail/${name}.bin`);
   if(!response.ok)throw Error('Night detail pack unavailable');
   const blob=await response.blob();
   const header=new DataView(await blob.slice(0,65*4).arrayBuffer());
   if(header.byteLength!==65*4||header.getUint32(0,true)!==65*4||header.getUint32(64*4,true)!==blob.size)throw Error('Invalid night detail index');
   pack={blob,header};
   if(this.cache.size>=2)this.cache.delete(this.cache.keys().next().value);
  }else this.cache.delete(name);
  this.cache.set(name,pack);
  const i=((y%8)*8+x%8)*4,start=pack.header.getUint32(i,true),end=pack.header.getUint32(i+4,true);
  if(start<260||end<=start||end>pack.blob.size)throw Error('Invalid night tile range');
  return pack.blob.slice(start,end,'image/webp');
 }
}
