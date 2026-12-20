// Blender exports relative to the eyes so recentering the sandals cannot
// shift the cut. Retain the underlying cap and a single instanced draw.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {strandTier} from './surface-tier.js';

export function readCut(buffer, signature) {
  const data = new DataView(buffer);
  const banded=data.byteLength>=20 && data.getUint32(0)===0x43555432;
  if (data.byteLength<16 || (!banded && data.getUint32(0)!==0x43555431) ||
      data.getUint32(4,true)!==signature) throw Error('Portrait scalp mismatch');
  const count=data.getUint32(8,true), triangles=data.getUint32(12,true);
  if (!count || count>65535 || !triangles || (banded?20:16)+count*12+triangles*6!==buffer.byteLength)
    throw Error('Incomplete copyist mesh');
  const indices=new Uint16Array(buffer,16+12*count,3*triangles);
  const band=banded?data.getUint32(data.byteLength-4,true):count;
  if(!band||band>count)throw Error('Invalid fillet offset');
  if (indices.some(i=>i>=count)) throw Error('Invalid copyist mesh index');
  return {data,count,indices,band};
}

export function fitCut(cap,rig,cut) {
  const {data,count,indices}=cut, base=cap.attributes.position.count;
  const mesh = new BufferGeometry();
  const p=new Float32Array((base+count)*3), n=new Float32Array(p.length);
  const c=new Float32Array(p.length), uv=new Float32Array((base+count)*2);
  p.set(cap.attributes.position.array);
  n.set(cap.attributes.normal.array);
  uv.set(cap.attributes.uv.array);
  for(let i=0;i<base;i++) c[3*i]=.43;
  for(let i=0;i<count;i++) {
    const src=16+12*i, v=base+i;
    for(let j=0;j<3;j++) {
      p[v*3+j]=rig.eye[j]+data.getInt16(src+j*2,true)*.00001;
      n[v*3+j]=data.getInt8(src+6+j)/127;
    }
    c[v*3]=data.getUint8(src+9)/128;
    c[v*3+2]=i<cut.band?1:0;
    if(i>=cut.band)c[v*3+1]=1+data.getUint8(src+11)/255;
    uv[2*v]=data.getUint8(src+10)/255;
    uv[2*v+1]=data.getUint8(src+11)/255;
  }
  const index=Array.from(cap.index.array);
  for(const i of indices) index.push(base+i);
  mesh.setIndex(index);
  for(const [k,values,size] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])
    mesh.setAttribute(k,new Float32BufferAttribute(values,size));
  mesh.computeBoundingSphere();
  mesh.computeBoundingBox();
  strandTier(mesh,cap.index.count,base+cut.band);
  return mesh;
}
