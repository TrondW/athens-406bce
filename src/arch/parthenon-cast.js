// Composite of SMK KAS255 and KAS2918. Positions are local metres,
// with the feet of the cast set on top of the gold-edged plinth.
import { BufferGeometry, BufferAttribute } from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pandoraRelief} from './pandora.js';
import {ivoryGorgoneion} from './athena-relief.js';
import {athenaRoundel} from './athena-roundel.js';
import {athenaSpear,athenaHelmetCrests,athenaSleeveCuffs,athenaEyes} from './athena-regalia.js';
import {refineIvory,shoulderLocks} from './athena-hair.js';
import {fitVictory,victorySeat} from './athena-victory.js';
import {lowerLeftArm} from './athena-pose.js';
import {sanctuary,plinthTop,pandoraPosition} from './naos.js';
export const castPosition=[0,plinthTop,sanctuary.centre];

// The Giustiniani cast has a diagonal sweep across the legs. Let some
// of the gold folds fall straighter over the supporting right leg, with
// a lower return over the ankle. The Varvakeion copy informs the stance,
// not an exact pattern for the lost drapery (Newton, JHS 2, 1881).
function settleDrapery(pos,finish){
  const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    if(y<=.70||y>=5.85||x<=-1||x>=.78||z<=-.14)continue;
    const w=ease(1-2*finish[2*(i/3)])*ease((x+1)/.43)*ease((.78-x)/.54)*ease((z+.14)/.55)*
      ease((y-.70)/.79)*ease((5.85-y)/1.48);
    pos[i]-=.151*(y-2.82)*w;
    pos[i+1]-=.15*w*ease((3.4-y)/1.8);
    const fold=pos[i]+.045*Math.sin(1.64*y)+.03*y;
    pos[i+2]+=.024*w*Math.sin(13.5*fold+.39*Math.sin(10*fold));
  }
}

// Retain the scan's exact topology through the drapery pass. Only the
// subsequent release of the left hand cuts and closes existing faces.
export function drapedCast(bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(data.byteLength<12||data.getUint32(0)!==0x4b323535)throw Error('Missing Pallas cast');
  const n=data.getUint32(4,true),faces=data.getUint32(8,true);
  if(!n||n>65535||!faces||12+8*n+6*faces!==bytes.length)throw Error('Invalid cast size');
  const pos=new Float32Array(n*3),finish=new Float32Array(n*2);
  let offset=12;
  for(let i=0;i<n;i++,offset+=8){
    for(let a=0;a<3;a++)pos[3*i+a]=data.getInt16(offset+2*a,true)/3000;
    finish[2*i]=data.getUint8(offset+6)/255;
    finish[2*i+1]=data.getUint8(offset+7)/255;
  }
  const indices=new Uint16Array(bytes.buffer.slice(bytes.byteOffset+offset,bytes.byteOffset+bytes.length));
  if(indices.some(i=>i>=n))throw Error('Invalid cast index');
  settleDrapery(pos,finish);
  return {position:pos,finish,index:indices};
}

export function readCast(bytes){
  const released=lowerLeftArm(drapedCast(bytes));
  const posed=fitVictory(released);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(posed.position,3));
  geometry.setAttribute('finish',new BufferAttribute(posed.finish,2));
  geometry.setIndex(new BufferAttribute(posed.index,1));
  geometry.computeVertexNormals();
  refineIvory(geometry);
  const ivory=ivoryGorgoneion(geometry);
  const pieces=[geometry];
  if(ivory)pieces.push(ivory);
  if(posed!==released)pieces.push(victorySeat());
  return pieces.length>1?mergeGeometries(pieces):geometry;
}

export async function loadCast(){
  try{
    const response=await fetch(new URL('../data/parthenon-cast.bin',import.meta.url));
    if(!response.ok)throw Error('HTTP '+response.status);
    return readCast(new Uint8Array(await response.arrayBuffer()));
  }catch(error){
    console.warn('Using the simplified Parthenon statue',error);
    return null;
  }
}

// The pedestal figures share the finish and culling of the main sculpture.
// Merge in cast-local coordinates so both the doorway reflection and the
// visibility of the lit and unlit surfaces remain continuous at the dais.
export function templeCast(cast,figures){
  if(!cast || !figures)return cast;
  const pieces=pandoraRelief(figures);
  const shift=pandoraPosition.map((a,k)=>a-castPosition[k]);
  for(const [key,part] of Object.entries(pieces)){
    part.translate(...shift);
    const pos=part.attributes.position;
    const finish=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
      finish[i*2]=key==='ivory'?1:0;
      finish[i*2+1]=.62+.36*Math.min(1,Math.max(0,(pos.getZ(i)-shift[2])/.094));
    }
    part.setAttribute('finish',new BufferAttribute(finish,2));
  }
  const statue=mergeGeometries([
    cast,
    athenaRoundel(cast,figures),
    pieces.gold,
    pieces.ivory,
    shoulderLocks(),
    athenaSpear(),
    athenaHelmetCrests(),
    athenaSleeveCuffs(),
    athenaEyes(),
  ]);
  // Rows closing on a pole can emit two corners at the same point.
  // Drop only exact coincidences, after all normals and finishes are set.
  const index=statue.index.array,p=statue.attributes.position.array;
  const same=(a,b)=>p[3*a]===p[3*b]&&p[3*a+1]===p[3*b+1]&&p[3*a+2]===p[3*b+2];
  let end=cast.index.count;
  for(let i=end;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(same(a,b)||same(b,c)||same(c,a))continue;
    index[end++]=a;
    index[end++]=b;
    index[end++]=c;
  }
  if(end<index.length)statue.setIndex(new BufferAttribute(index.subarray(0,end),1));
  return statue;
}
