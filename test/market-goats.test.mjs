import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {ShaderLib} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks, tripodsGround} from '../src/city/athens_roads.js';
import {cameras,SHOTS} from '../tools/city-views.mjs';
import {createMarketGoats} from '../src/living/market-goats.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const url=new URL('../external_assets/market/kid.glb',import.meta.url);
const options={skip:!existsSync(url)&&'Local goat scan is unavailable'};
let geometry;
if(!options.skip){
  const bytes=readFileSync(url);
  const scan=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  geometry=scan.scene.getObjectByProperty('isMesh',true).geometry;
}

test('both street goats rest on the actual Tripods surface through their full turn',options,async()=>{
  const p=geometry.attributes.position;
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{ globalThis.fetch=fetch; }
  const roads=buildAthensRoadsAndWaterworks(null,{tripodsSurfaceOnly:true});
  const ground=tripodsGround(roads,buildAtticaCoreGeometry().attributes.position);
  const goats=createMarketGoats(geometry,()=>0,ground).filter(k=>k.position.x>0);
  assert.equal(goats.length,2);
  const v=new T.Vector3();
  for(const goat of goats){
    goat.updateMatrixWorld();
    for(const t of [0,2.5,9.5]){
      goat.userData.poseAt(t);
      let count=0;
      for(let i=0;i<p.count;i++)if(p.getY(i)<.003){
        goat.getVertexPosition(i,v).applyMatrix4(goat.matrixWorld);
        const gap=v.y-ground(v.x,v.z);
        assert.ok(gap>=-.009&&gap<=.001,'resting contact '+gap);
        count++;
      }
      assert.ok(count>100);
    }
  }
});

test('the animated goats share one geometry but turn independently without stretching either horn',options,()=>{
  const p=geometry.attributes.position;
  const [a,b]=createMarketGoats(geometry,()=>0);
  assert.equal(a.geometry,b.geometry);
  assert.equal(createGLFinishes().convert(a.material,a).vertexColors,true);
  const vertices=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)>.69)vertices.push(i);
  assert.ok(vertices.length>50);
  const v=new T.Vector3(),u=new T.Vector3(),anchor=new T.Vector3().fromBufferAttribute(p,vertices[0]);
  let travel=0;
  for(const t of [0,1.5,2.8,5,8,17]){
    a.userData.poseAt(t);
    b.userData.poseAt(t);
    assert.notDeepEqual(a.morphTargetInfluences,b.morphTargetInfluences);
    a.getVertexPosition(vertices[0],u);
    travel=Math.max(travel,anchor.distanceTo(u));
    for(const i of vertices){
      const expected=v.fromBufferAttribute(p,i).distanceTo(anchor);
      const actual=a.getVertexPosition(i,v).distanceTo(u);
      assert.ok(Math.abs(actual-expected)<1e-6);
    }
  }
  assert.ok(travel>.005);
});

test('visible corneas keep a wet finish while horn, muzzle and fleece scatter light separately',options,()=>{
  const [kid]=createMarketGoats(geometry,()=>0);
  const g=kid.geometry,r=g.attributes.coatRoughness,start=g.userData.eyeStart;
  assert.equal(r.count,g.attributes.position.count);
  assert.ok(r.array.every(v=>v>=.15&&v<.9));
  assert.ok(r.array.some(v=>Math.abs(v-.47)<.001));
  assert.ok(r.array.some(v=>v>.35&&v<.44));
  assert.ok(r.array.slice(geometry.attributes.position.count,start).every(v=>v>.8));
  assert.ok(r.array.slice(start).every(v=>v<.16));
  const {convert}=createGLFinishes();
  const mat=convert(kid.material,kid),shader={...ShaderLib.standard,uniforms:{}};
  assert.equal(mat.userData.glFinish,'goat');
  mat.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/attribute float coatRoughness;/);
  assert.match(shader.fragmentShader,/roughnessFactor=vAfDetail\.x/);
  assert.notEqual(mat.customProgramCacheKey(),convert(kid.material,new T.Mesh(new T.BoxGeometry())).customProgramCacheKey());
  const [x,z]=cameras.goat,viewer=new T.Vector3(x,1.68,z);
  const ray=new T.Raycaster(),point=new T.Vector3();
  kid.updateMatrixWorld();
  for(const t of [0,1.4,3.6,6]){
    kid.userData.poseAt(t);
    for(const i of [start,(start+r.count)/2]){
      kid.getVertexPosition(i,point).applyMatrix4(kid.matrixWorld);
      ray.set(viewer,point.sub(viewer).normalize());
      const hit=ray.intersectObject(kid)[0];
      assert.ok(hit.face.a>=start,'scan occludes the iris');
    }
  }
});


test('the Agora kid stays on the ground with its full outline clear of the garland views',options,async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{ globalThis.fetch=fetch; }
  const roads=buildAthensRoadsAndWaterworks(null,{tripodsSurfaceOnly:true});
  const ground=tripodsGround(roads,buildAtticaCoreGeometry().attributes.position);
  const kid=createMarketGoats(geometry,ground).find(k=>k.position.x<0);
  kid.updateMatrixWorld();
  const views=['flowers','thaleia','trader'].map(name=>{
    const [x,z,yaw,pitch]=cameras[name];
    const cam=new T.PerspectiveCamera(56,16/9,.1,120);
    cam.position.set(x,ground(x,z)+1.68,z);
    cam.lookAt(x-Math.sin(yaw),cam.position.y+Math.tan(pitch),z-Math.cos(yaw));
    return cam;
  });
  const {posXZ:[x,z],targetXZ:[u,v],dy,tdy,fov}=SHOTS.find(s=>s.id===27);
  const reverse=new T.PerspectiveCamera(fov,16/9,.1,120);
  reverse.position.set(x,heightAt(x,z)+dy,z);
  reverse.lookAt(u,heightAt(u,v)+tdy,v);
  views.push(reverse);
  for(const cam of views)cam.updateMatrixWorld();
  const p=kid.geometry.attributes.position;
  const world=new T.Vector3(),projected=new T.Vector3();
  for(const t of [0,1.5,2.8,5,8,17]){
    kid.userData.poseAt(t);
    let touches=0;
    for(let i=0;i<p.count;i++){
      kid.getVertexPosition(i,world).applyMatrix4(kid.matrixWorld);
      if(p.getY(i)<.003){
        const gap=world.y-ground(world.x,world.z);
        assert.ok(gap>=-.01&&gap<=.001);
        touches++;
      }
      for(const cam of views){
        projected.copy(world).project(cam);
        assert.ok(Math.abs(projected.x)<.93&&Math.abs(projected.y)<.93&&projected.z<1);
      }
    }
    assert.ok(touches>100);
  }
});

test('short fibres follow the coat tint and shoulder rig, clear of the eyelid and ground',options,()=>{
  const kids=createMarketGoats(geometry,()=>0),g=kids[0].geometry;
  const {position:p,normal:n,color:c}=g.attributes;
  const first=geometry.attributes.position.count,end=g.userData.eyeStart;
  assert.ok((end-first)/3>5000&&p.count<65536);
  assert.ok(g.index.count/3<43000);
  assert.equal(new Set(kids.map(k=>k.material.color.getHex())).size,kids.length);
  const {convert}=createGLFinishes();
  for(const k of kids)assert.ok(convert(k.material,k).color.equals(k.material.color));
  const blink=g.morphAttributes.position.at(-1);
  const v=new T.Vector3(),a=v.clone(),b=v.clone(),tip=v.clone(),normal=v.clone();
  for(let i=first;i<end;i+=3){
    assert.equal(v.fromBufferAttribute(blink,i).length(),0);
    assert.ok(p.getY(i+2)>.01&&p.getY(i+2)<.65);
    assert.ok(c.getX(i+2)>c.getX(i));
    a.fromBufferAttribute(p,i);
    b.fromBufferAttribute(p,i+1);
    tip.fromBufferAttribute(p,i+2);
    normal.fromBufferAttribute(n,i+2);
    assert.ok(b.sub(a).cross(tip.sub(a)).dot(normal)>0,'inverted coat');
  }
  assert.ok(v.fromBufferAttribute(blink,end).length()>.01);
  const kid=kids[0];
  for(const t of [0,2,9,23]){
    kid.userData.poseAt(t);
    for(let i=first;i<end;i+=3){
      kid.getVertexPosition(i,a);
      kid.getVertexPosition(i+2,tip);
      assert.ok(a.distanceTo(tip)<.047&&tip.y>.01);
    }
  }
});
