// Directions and tints of the city's shapes are worked out in full numbers, twelve
// bytes a point. A byte for each part is enough to draw them: half a degree, and a
// 255th of the light. The light version packs them before they go to the card
// (athens_main.js), which holds them in memory once more.
import {InterleavedBuffer,InterleavedBufferAttribute,StaticDrawUsage} from 'three';
import {roleOf} from './roles.js';

// Four bytes a point, of which three are used: cards do not like odd steps.
const wrap=list=>new InterleavedBufferAttribute(new InterleavedBuffer(list,4),3,0,true);
const plain=a=>a&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute&&a.itemSize===3&&!a.normalized&&a.usage===StaticDrawUsage&&a.array instanceof Float32Array;
/** Directions, each of length one or shorter. */
export function packNormals(a){
  const from=a.array,n=a.count,to=new Int8Array(4*n);
  for(let i=0,k=0,j=0;i<n;i++,j+=4)for(let c=0;c<3;c++)to[j+c]=Math.max(-127,Math.min(127,Math.round(from[k++]*127)));
  return wrap(to);
}
/** Tints from nought to one. Null if a tint is brighter than white, which a byte cannot say. */
export function packColours(a){
  const from=a.array,n=a.count,to=new Uint8Array(4*n);
  for(let i=0,k=0,j=0;i<n;i++,j+=4)for(let c=0;c<3;c++){const v=from[k++];if(!(v>=0&&v<=1.002))return null;to[j+c]=Math.round(v*255)}
  return wrap(to);
}
/** Whether a mesh stays as it was made. */
const fixed=o=>{const r=roleOf(o),g=o.geometry;return o.isMesh&&!o.isBatchedMesh&&!o.isSkinnedMesh&&!o.morphTargetInfluences&&!r.ground&&!r.water&&!r.moves&&!g.isInstancedBufferGeometry&&!g.morphAttributes?.normal};
/** In steps. Gives back how many bytes less there are. `sent(attribute)`: the card has it already. */
export function* packShapes(root,sent=()=>false){
  const shapes=new Set(),not=new Set(),done=new Map();let saved=0,work=0;
  root.traverse(o=>{if(o.geometry)(fixed(o)?shapes:not).add(o.geometry)});yield;
  // A list that a moving shape reads as well stays.
  const kept=new Set();for(const g of not)for(const a of Object.values(g.attributes))kept.add(a);
  for(const g of shapes)if(!not.has(g))for(const [name,pack] of [['normal',packNormals],['color',packColours]]){
    const a=g.attributes[name];if(!plain(a)||kept.has(a)||sent(a))continue;
    if(!done.has(a)){const p=pack(a);done.set(a,p);if(p)saved+=a.array.byteLength-p.data.array.byteLength;if((work+=a.count)>3e4){work=0;yield}}
    const p=done.get(a);if(p)g.setAttribute(name,p);
  }
  return saved;
}
