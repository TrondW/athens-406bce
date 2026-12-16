import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DirectionalLight,InstancedMesh,MeshStandardMaterial,PerspectiveCamera,Scene,Vector3} from 'three';
import {buildHephaisteion,hephaisteionLevel} from '../src/arch/hephaisteion.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {profileFrame} from '../tools/city-profile.js';
import {SHOTS} from '../tools/city-views.mjs';

const site=MONUMENTS_406BCE.hephaisteion;
const {geometry,matrices}=buildHephaisteion().inst.get('columns');
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
});

function fixture(){
  const mesh=new InstancedMesh(geometry,new MeshStandardMaterial(),matrices.length);
  mesh.name='Hephaisteion:columns';
  for(const [i,m] of matrices.entries())mesh.setMatrixAt(i,m);
  mesh.position.set(site.enu[0],hephaisteionLevel(heightAt),site.enu[1]);
  mesh.rotation.y=bearingToRotY(site.bearingDeg);
  mesh.castShadow=true;
  const camera=new PerspectiveCamera(55,16/9,.12,20000),sun=new DirectionalLight();
  const worldRoot=new Scene(),batchPass=createBatchPass(sun,camera);
  const renderer={shadowMap:{enabled:false,needsUpdate:false},getRenderTarget:()=>({height:810})};
  worldRoot.add(camera,sun,sun.target,mesh);
  prepareGLBatch(mesh);
  batchPass.batches.push(mesh);
  function shot(id){
    const {posXZ:[x,z],dy,targetXZ:[u,v],tdy,fov}=SHOTS.find(s=>s.id===id);
    camera.position.set(x,heightAt(x,z)+dy,z);
    camera.lookAt(u,heightAt(u,v)+tdy,v);
    camera.fov=fov;
    camera.updateProjectionMatrix();
  }
  function draw(eye=camera){
    worldRoot.updateMatrixWorld(true);
    eye.updateMatrixWorld();
    batchPass.projection.copy(camera.projectionMatrix);
    batchPass.beforeRender(renderer,worldRoot,eye);
    const used=mesh.geometry;
    batchPass.restore();
    assert.equal(mesh.geometry,geometry);
    return used;
  }
  return {mesh,renderer,camera,sun,worldRoot,batchPass,shot,draw};
}

test('the seven northwest views retain all shafts and capital bounds while rendering 8,568 triangles',()=>{
  for(const id of [45,47,49,50,55,59,98]){
    const f=fixture();
    f.shot(id);
    const low=f.draw(),{mesh,camera}=f;
    assert.equal(low.index.count/3,252,'view '+id);
    assert.equal(mesh.count,34);
    assert.ok(low.boundingBox.equals(geometry.boundingBox));
    assert.deepEqual(Object.keys(low.attributes),Object.keys(geometry.attributes));
    for(const attr of Object.values(low.attributes))assert.ok(attr.array.every(Number.isFinite));
    const p=profileFrame(f);
    assert.equal(p.eyeTriangles,8568);
    assert.deepEqual(p.largest,[[mesh.name,p.eyeTriangles]]);
    for(const m of matrices){
      const pixels=y=>new Vector3(0,y,0).applyMatrix4(m).applyMatrix4(mesh.matrixWorld).project(camera).y*405;
      assert.ok(Math.abs(pixels(site.colH)-pixels(0))<18);
    }
    f.worldRoot.position.set(512,-128,-512);
    assert.equal(f.draw(),low);
    assert.equal(profileFrame(f).eyeTriangles,8568);
  }
});

test('distant limestone follows the original entasis and square abacus at the same bearings',()=>{
  const {draw,shot}=fixture();
  shot(49);
  const g=draw(),h=geometry.attributes.position,l=g.attributes.position;
  // Compare support radii at every original shaft level, excluding
  // the three shallow neck grooves and the decorated capital.
  const rings=new Map();
  for(let i=0;i<h.count;i++){
    const y=h.getY(i);
    if(y>5.1)continue;
    rings.set(y,Math.max(rings.get(y)??0,Math.hypot(h.getX(i),h.getZ(i))));
  }
  const profile=[];
  for(let i=0;i<l.count;i++)if(g.attributes.aux.getW(i)>=1&&l.getX(i)===0)
    profile.push([l.getY(i),l.getZ(i)]);
  assert.equal(profile.length,4);
  for(const [y,r] of rings){
    const j=profile.findIndex(p=>p[0]>=y);
    const [a,x]=profile[Math.max(0,j-1)],[b,z]=profile[j];
    const radius=a===b?x:x+(z-x)*(y-a)/(b-a);
    assert.ok(Math.abs(radius-r)<.004);
  }
  const {min,max}=g.boundingBox;
  for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
    let corner=false;
    for(let i=0;i<l.count;i++)if(l.getX(i)===x&&l.getY(i)===max.y&&l.getZ(i)===z)corner=true;
    assert.ok(corner);
  }
});

test('projected height follows optical zoom and actual target size with a one-pixel hysteresis band',()=>{
  const f=fixture();
  f.shot(36);
  assert.equal(f.draw(),geometry);
  assert.equal(profileFrame(f).triangles,282744);
  f.shot(45);
  const low=f.draw();
  assert.notEqual(low,geometry);
  const {camera,mesh,renderer}=f;
  const b=mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const pixels=405*camera.projectionMatrix.elements[5]*site.colH/(-b.center.z-b.radius);
  function at(n){
    camera.zoom=n/pixels;
    camera.updateProjectionMatrix();
    return f.draw();
  }
  assert.equal(at(17.5),low);
  assert.equal(at(18.1),geometry);
  assert.equal(at(17.5),geometry);
  assert.equal(at(16.9),low);
  renderer.getRenderTarget=()=>({height:1620});
  assert.equal(f.draw(),geometry);
  renderer.getRenderTarget=()=>null;
  renderer.domElement={height:810};
  assert.equal(f.draw(),low);
});

test('reflections and both fresh and cached shadow maps preserve the full silhouette',()=>{
  const f=fixture(),{renderer,camera,sun,mesh}=f;
  f.shot(45);
  const low=f.draw();
  assert.equal(f.draw(camera.clone()),geometry);
  assert.equal(f.draw(),low);
  sun.position.copy(mesh.position).add(new Vector3(0,25,6));
  sun.target.position.copy(mesh.position);
  sun.castShadow=true;
  renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
  assert.equal(f.draw(),geometry);
  renderer.shadowMap.needsUpdate=false;
  assert.equal(f.draw(),geometry);
  sun.position.x+=150;
  sun.target.position.x+=150;
  renderer.shadowMap.needsUpdate=true;
  assert.equal(f.draw(),low);
  let released=false;
  low.addEventListener('dispose',()=>{released=true;});
  mesh.dispose();
  assert.ok(released);
});
