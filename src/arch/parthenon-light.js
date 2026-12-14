import { BufferAttribute } from 'three';

export async function loadParthenonLight(){
  try {
    const response=await fetch(new URL('../data/parthenon-light.bin',import.meta.url));
    if(!response.ok)throw Error('HTTP '+response.status);
    return new Uint8Array(await response.arrayBuffer());
  }catch(error){
    console.warn('Parthenon using ordinary sky light',error);
    return null;
  }
}

// One byte per vertex, shared across the 46 + 12 instances. Apply only
// after checking every block, so a stale asset cannot shift the shaft data.
export function readVisibility(bytes,counts){
  if(!bytes || bytes.length<20 || new TextDecoder().decode(bytes.subarray(0,4))!=='PAR2')return null;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(counts.length!==4 || counts.some((n,i)=>n!==view.getUint32(4+i*4,true)))return null;
  let start=20;
  const sets=counts.map(n=>bytes.subarray(start,start+=n));
  return start===bytes.length ? sets : null;
}

export function applyParthenonLight(group,bytes,stone){
  if(!bytes)return;
  const parts=['dressed','columns','porchColumns','tiles'].map(name=>group.getObjectByName('Parthenon:'+name));
  const blocks=readVisibility(bytes,parts.map(o=>o.geometry.attributes.position.count));
  if(!blocks){console.warn('Rebake Parthenon visibility for this model');return}
  parts.forEach((obj,k)=>{
    const block=blocks[k], rgb=new Float32Array(3*block.length);
    // Bounced stone light stays slightly warmer in a recess. Preserve
    // moving sunlight, shadow maps and the material's flute treatment.
    for(let i=0;i<block.length;i++){
      const depth=block[i]/255*(k===0?.76:k===1?.46:.61);
      rgb[i*3]=1-.91*depth;
      rgb[i*3+1]=1-.956*depth;
      rgb[i*3+2]=1-depth;
    }
    if(obj.isInstancedMesh)obj.geometry=obj.geometry.clone();
    obj.geometry.setAttribute('color',new BufferAttribute(rgb,3));
    obj.material=stone;
  });
}
