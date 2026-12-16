// The street exporter runs in Node. Reuse the live distribution, terrain
// sampler, GLB loader and instance transforms, skipping unrelated rocks.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';

async function planted(root,terrain){
  const {document,self,createImageBitmap,Image}=globalThis;
  const {load}=GLTFLoader.prototype;
  const textureLoad=T.TextureLoader.prototype.load;
  const errors=[];
  try{
    // Skip canvas painting for grass atlases. Photographic maps come from
    // local GLBs and pass through unchanged to Blender, including alpha.
    const ctx=new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(t,k)=>t[k]??(()=>ctx)});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.self={URL};globalThis.Image=class {};
    globalThis.createImageBitmap=async blob=>({bytes:Buffer.from(await blob.arrayBuffer())});
    T.TextureLoader.prototype.load=path=>new T.Texture({bytes:readFileSync(join(root,path))});
    GLTFLoader.prototype.load=function(path,ready,progress,fail){
      if(!/^\/external_assets\/pbr\/models\/trees\/[\w-]+\.glb$/.test(path))return ready({scene:new T.Group()});
      const buf=readFileSync(join(root,path));
      this.parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'',ready,e=>{errors.push(e);fail(e)});
    };
    const group=buildAtticaFlora(terrainSurface(terrain.attributes.position,heightAt));
    await waitForFloraModels();
    if(errors.length)throw errors[0];
    group.updateMatrixWorld(true);
    return group;
  }finally{
    GLTFLoader.prototype.load=load;
    T.TextureLoader.prototype.load=textureLoad;
    Object.assign(globalThis,{document,self,createImageBitmap,Image});
  }
}

export async function streetVegetation({emit,shots,center,root,temp,terrain,bounds}){
  const group=await planted(root,terrain);
  const views=shots.map(({eye,aim,vfov})=>{
    const camera=new T.PerspectiveCamera(vfov,16/9,.035,115);
    camera.position.fromArray(eye).add(center);
    camera.lookAt(new T.Vector3().fromArray(aim).add(center));
    camera.updateMatrixWorld();
    return new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse));
  });
  const eyes=shots.map(({eye})=>new T.Vector3(...eye).add(center));
  const stands=new Map();
  group.traverseVisible(m=>{
    if(m.userData.treeTier==='far'||!m.isInstancedMesh||!m.material.map?.image?.bytes||!m.geometry.attributes.uv)return;
    const pose=new T.Matrix4();
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,pose);
      pose.premultiply(m.matrixWorld);
      const base=new T.Vector3().setFromMatrixPosition(pose);
      if(!eyes.some(p=>base.distanceToSquared(p)<125*125) || (bounds && !bounds.containsPoint(base)))continue;
      // Keep a crown and its bark together even when only one crosses
      // the frustum edge. Both transforms come from the same plant.
      const key=base.toArray().join();
      if(!stands.has(key))stands.set(key,{parts:[],bounds:new T.Box3()});
      const stand=stands.get(key);
      if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
      stand.bounds.union(m.geometry.boundingBox.clone().applyMatrix4(pose));
      stand.parts.push({m,pose:pose.clone()});
    }
  });
  const saved=new Map(),geometry=new Map();
  let count=0;
  for(const {bounds,parts} of stands.values()){
    if(!views.some(f=>f.intersectsBox(bounds)))continue;
    count++;
    for(const {m,pose} of parts){
      const {map,color,alphaTest}=m.material;
      if(!saved.has(map)){
        const key='tree-'+saved.size, bytes=map.image.bytes;
        const file=key+(bytes[0]===137?'.png':'.jpg');
        writeFileSync(join(temp,file),bytes);
        writeFileSync(join(temp,key+'.json'),JSON.stringify({file,tint:color.toArray(),alphaTest}));
        saved.set(map,key);
      }
      if(!geometry.has(m.geometry)){
        const geo=m.geometry.clone(),uv=geo.attributes.uv;
        // glTF measures V from the top. Blender assumes bottom-left.
        if(!map.flipY)for(let j=0;j<uv.count;j++)uv.setY(j,1-uv.getY(j));
        geometry.set(m.geometry,geo);
      }
      emit(geometry.get(m.geometry),pose,saved.get(map),m.name);
    }
  }
  console.log('Street vegetation:',count,'visible plants,',saved.size,'photographic maps');
  return count;
}
