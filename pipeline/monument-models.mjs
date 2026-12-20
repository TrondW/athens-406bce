// The browser constructors create canvas textures. Geometry, material
// assignments and instance matrices do not depend on their pixels.
import {Matrix4} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';

export async function maidenGeometry(){
  const data=readFileSync(new URL('../external_assets/scans/caryatid.glb',import.meta.url));
  const asset=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  return asset.scene.getObjectByProperty('isMesh',true).geometry;
}

export function offlineMonument(build){
  const {document,Image}=globalThis;
  try{
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    return build();
  }finally{Object.assign(globalThis,{document,Image})}
}

export function visitMonument(hall,emit,{local=false}={}){
  hall.updateMatrixWorld(true);
  const origin=local?hall.matrixWorld.clone().invert():new Matrix4();
  hall.traverseVisible(m=>{
    if(!m.isMesh)return;
    const label=m.name||m.material.name||'Masonry';
    const frame=origin.clone().multiply(m.matrixWorld);
    const tint=m.material.userData?.stoneTint;
    if(!m.isInstancedMesh)return emit(label,m.geometry,frame,m.material.name,tint);
    for(let i=0;i<m.count;i++){
      const pose=new Matrix4();
      m.getMatrixAt(i,pose);
      emit(label,m.geometry,pose.premultiply(frame),m.material.name,tint);
    }
  });
}
