// Pack the visibility integral once per texel as linear R8. The UVs come
// from the actual receiver geometry, independent of the colour map.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';

export const samples=768;
export const binary=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
export function contactLayer(work,tris,count,pixels,w,h){
  const header=new Uint32Array(24);
  header.set([0x31495441,count,w,h,0,0,0,1]);
  const src=join(work,'input.ati'),out=join(work,'output.ato');
  writeFileSync(src,Buffer.concat([binary(header),...tris,binary(pixels)]));
  execFileSync(join(work,'baker'),[src,out,String(samples),'0',process.env.ATHENS_THREADS||'8','--contact']);
  const raw=readFileSync(out);
  if(raw.length!==96+12*w*h)throw Error('Unexpected visibility map size');
  const layer=Buffer.alloc(w*h);
  let low=1,high=0;
  for(let i=0;i<layer.length;i++){
    const v=raw.readFloatLE(96+12*i);
    if(!(v>=0&&v<=1))throw Error('Invalid visibility');
    low=Math.min(low,v);high=Math.max(high,v);
    layer[i]=Math.round(255*v);
  }
  if(low>.7||high<.9)throw Error('No visible contrast in contact bake');
  console.log(w,h,count,'triangles',low.toFixed(3),high.toFixed(3));
  return layer;
}
export function saveContacts(dest,entries,layers){
  const manifest=Buffer.from(JSON.stringify({version:1,samples,entries}));
  const size=Buffer.alloc(4);
  size.writeUInt32LE(manifest.length);
  writeFileSync(dest+'.tmp',Buffer.concat([size,manifest,...layers]));
  renameSync(dest+'.tmp',dest);
}
