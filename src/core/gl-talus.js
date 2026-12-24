import {Matrix4,BufferGeometry,BufferAttribute} from 'three';
import {roleOf} from './roles.js';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

// Keep the UV seams, vertex normals and bounds of the original scan.
// Only the triangle list is different. A single index buffer serves
// every outcrop in the non-shadowing scree batch.
export async function distantTalus(mesh){
  if(!mesh.isInstancedMesh||mesh.castShadow||
     roleOf(mesh).distant!=='talus')return;
  const g=mesh.geometry,positions=g.attributes.position,indices=g.index;
  if(!MeshoptSimplifier.supported||!indices||indices.count<1800||
     positions.itemSize!==3||!(positions.array instanceof Float32Array)||
     positions.isInterleavedBufferAttribute||g.groups.length)return;
  // Read the largest placement before the first view can compact or
  // reorder this buffer. The nearest edge of the batch controls LOD.
  let scale=0;
  const matrix=new Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    scale=Math.max(scale,matrix.getMaxScaleOnAxis());
  }
  if(!(scale>0))return;
  await MeshoptSimplifier.ready;
  const [reduced,error]=MeshoptSimplifier.simplify(indices.array,positions.array,3,450,.014);
  if(reduced.length===0||reduced.length>=indices.count||!(error<=.01401))return;
  const geometry=new BufferGeometry();
  geometry.name='Distant Acropolis limestone';
  for(const [key,a] of Object.entries(g.attributes))geometry.setAttribute(key,a);
  geometry.setIndex(new BufferAttribute(reduced,1));
  geometry.boundingSphere=g.boundingSphere?.clone()??null;
  geometry.boundingBox=g.boundingBox?.clone()??null;
  // Below 28 pixels on the longest axis, estimated geometric error is
  // under 0.4 px. Return to the original by 36 px (about half a pixel).
  const height=scale*MeshoptSimplifier.getScale(positions.array,3);
  return {geometry,settings:{height,enterPixels:28,leavePixels:36},error};
}
