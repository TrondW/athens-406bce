import { BufferAttribute } from 'three';
import { summitPoint } from '../world/parthenon-axis.js';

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

// The west foundation meets the hill several metres below the column
// bases. Sample the hill at each lower course so the warm film of soil
// follows the rising grade around the corners. No lightmap coordinates
// or vertex addresses change as a result of this colour treatment.
function finishCourt(geometry,rgb,base,soil){
  const {position:p,aux}=geometry.attributes;
  if(!aux)return;
  for(let i=0;i<p.count;i++){
    const w=aux.getW(i),y=p.getY(i);
    // Small signed quarry tints are distinct from the course codes.
    const tone=Math.abs(w)<.1?w:0;
    let dust=0;
    if(soil&&y<-.4){
      const x=p.getX(i),z=p.getZ(i);
      const height=base+y-soil(...summitPoint(x,z));
      const runoff=.68+.14*Math.sin(1.61*x+.37*z)+.09*Math.sin(2.9*z-x);
      // A horizontally displaced cliff can return no regular grid sample.
      const low=Number.isFinite(height)?Math.max(0,Math.min(1,1-height/runoff)):0;
      dust=low*low*(3-2*low);
    }
    rgb[3*i]*=1+.79*tone-.161*dust;
    rgb[3*i+1]*=1+tone-.218*dust;
    rgb[3*i+2]*=1+1.32*tone-.308*dust;
  }
}

export function applyParthenonLight(group,bytes,stone,soil){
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
    if(k===0)finishCourt(obj.geometry,rgb,group.position.y,soil);
    if(obj.isInstancedMesh)obj.geometry=obj.geometry.clone();
    obj.geometry.setAttribute('color',new BufferAttribute(rgb,3));
    obj.material=stone;
  });
}
