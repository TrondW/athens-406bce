// Original Blender mesh from pipeline/weave.py. Share one indexed mesh
// between baskets. Position units are 10 microns, pigment bytes are sRGB.
import * as T from 'three/webgpu';
import {wickerTier} from './surface-tier.js';

export function readReeds(bytes) {
  const data = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const n = data.getUint32(4,true), triangles = data.getUint32(8,true);
  if (data.getUint32(0)!==0x52454431 || !n || n>65535 || !triangles ||
      12+n*9+triangles*6!==bytes.byteLength) throw Error('Invalid wicker mesh');
  const xyz=new Float32Array(3*n), rgb=new Float32Array(3*n), color=new T.Color();
  let p=12;
  for (let i=0;i<n;i++,p+=9) {
    for(let j=0;j<3;j++) xyz[3*i+j]=data.getInt16(p+j*2,true)*.00001;
    color.setRGB(bytes[p+6]/255,bytes[p+7]/255,bytes[p+8]/255,T.SRGBColorSpace).toArray(rgb,i*3);
  }
  const indices=new Uint16Array(triangles*3);
  for(let i=0;i<indices.length;i++,p+=2) {
    indices[i]=data.getUint16(p,true);
    if(indices[i]>=n) throw Error('Invalid wicker index');
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.BufferAttribute(xyz,3));
  mesh.setAttribute('color',new T.BufferAttribute(rgb,3));
  mesh.setIndex(new T.BufferAttribute(indices,1));
  mesh.computeVertexNormals();
  mesh.computeBoundingSphere();
  wickerTier(mesh);
  return mesh;
}

export async function loadReeds(){
  try {
    const response=await fetch(new URL('../data/market_reeds.bin',import.meta.url));
    if(!response.ok)throw Error('Missing woven mesh');
    return readReeds(new Uint8Array(await response.arrayBuffer()));
  }catch(error){
    console.warn('Using lightweight baskets',error);
    return null;
  }
}
