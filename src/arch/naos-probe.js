// The sky return in the east chamber, without the statue or direct sun.
// NAO1 stores a south-to-north panorama plus its position in temple metres.
// Both material paths use the same projection volume in cast coordinates.
import {DataTexture,LinearFilter,RepeatWrapping} from 'three';
import {sanctuary} from './naos.js';
import {castPosition} from './parthenon-cast.js';
import {plan,partitionZ} from './parthenon.js';

export const probeName='Parthenon · indirect sky';
export function readSanctuaryProbe(bytes){
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(d.byteLength<24||d.getUint32(0)!==0x4e414f31)throw Error('Missing sanctuary probe');
  const w=d.getUint16(4,true),h=d.getUint16(6,true);
  const half=plan.cw/2-plan.t;
  const lo=[-half,sanctuary.pavement,partitionZ+.48],hi=[half,sanctuary.ceiling,plan.z1-plan.t];
  const scale=d.getFloat32(20,true),centre=[8,12,16].map(i=>d.getFloat32(i,true));
  if(w!==256||h!==128||bytes.byteLength!==24+w*h*4||!(scale>0&&scale<=8)||
      !centre.every((a,i)=>lo[i]<a&&a<hi[i]))throw Error('Invalid sanctuary probe');
  const local=point=>point.map((v,i)=>v-castPosition[i]);
  const map=new DataTexture(bytes.subarray(24),w,h);
  map.name=probeName;
  map.wrapS=RepeatWrapping;
  map.minFilter=map.magFilter=LinearFilter;
  map.generateMipmaps=false;
  map.userData.room={lo:local(lo),hi:local(hi),centre:local(centre),scale};
  map.needsUpdate=true;
  return map;
}

export async function loadSanctuaryProbe(){
  try{
    const response=await fetch(new URL('../data/naos-radiance.bin',import.meta.url));
    if(!response.ok)throw Error('HTTP '+response.status);
    return readSanctuaryProbe(new Uint8Array(await response.arrayBuffer()));
  }catch(error){
    console.warn('Using analytic doorway reflection',error);
    return null;
  }
}
