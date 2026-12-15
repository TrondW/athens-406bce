import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {KOILE_TRACK} from '../src/city/koile.js';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import * as T from 'three/webgpu';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {ANCIENT_ROADS,roadWidthAt,queryNearestRoad,queryRoadReserve} from '../src/city/athens_master_plan.js';
import {cartOffset,HALF_TRACK,CART_ROUTES} from '../src/city/cart-routes.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let roads;
const mesh=name=>roads.getObjectByName(name);
before(async()=>{
  const {document,Image,fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('the Tripods junction and road share hardpan, distinct from steps, overpasses and dressed edges',()=>{
  const road=mesh('road-street_of_tripods'),apron=mesh('athens-road-junction-aprons');
  assert.equal(road.material.name,'athens-road-packed-earth');
  assert.equal(road.material,apron.material);
  for(const m of [road,apron]){
    assert.equal(m.userData.walkable,true);
    assert.ok(m.geometry.attributes.cartOffset.array.every(x=>x===cartOffset(null,0)));
  }
  for(const name of ['agora-limestone-paths-and-runnels','agora-great-drain-footbridges',
    'agora-walkway-border-kerbs','tripods-weathered-curb-blocks']){
    assert.notEqual(mesh(name).material,road.material,name);
  }
  for(const r of ANCIENT_ROADS){
    const m=mesh('road-'+r.id);
    if(r.id==='koile_road')assert.equal(m.material.name,'athens-road-packed-earth');
    else if(r.id!=='peripatos')assert.equal(m.material,road.material);
    const {cartOffset:offset,uv,position}=m.geometry.attributes;
    for(let i=0;i<uv.count;i++)assert.ok(Math.abs(offset.getX(i)-cartOffset(r,uv.getX(i),roadWidthAt(r,position.getX(i),position.getZ(i))))<1e-5,r.id);
  }
});

test('WebGL samples fines and loose chips continuously across road ribbons and aprons',()=>{
  const earth=new T.Texture(),chip=new T.Texture(),packed=new T.Texture();
  const requested=[],wetness={value:.65};
  const {convert}=createGLFinishes({textures:{earth},wetness,pbr:name=>{
    requested.push(name);
    return {map:chip,armMap:packed};
  }});
  const road=mesh('road-street_of_tripods'),apron=mesh('athens-road-junction-aprons');
  const mat=convert(road.material,road);
  assert.equal(convert(apron.material,apron),mat);
  assert.deepEqual(requested,['stony_dirt_path']);
  const shader={...ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(shader);
  const {vertexShader:v,fragmentShader:f,uniforms:u}=shader;
  assert.equal(u.afPlate.value,earth);
  assert.equal(u.afDetailColor.value,chip);
  assert.equal(u.afMask.value,packed);
  assert.equal(u.afWet,wetness);
  assert.match(v,/attribute float cartOffset;/);
  assert.ok(f.includes('-'+HALF_TRACK+')'));
  assert.match(f,/vec2 p=vAfWorld.xz;/);
  assert.match(f,/afSlope\(normal,afDelta\(height\)/);
  assert.doesNotMatch(f,/afJoint|Worn cart tracks|afStyle==8/);
});

test('the live WebGPU hardpan graph generates view-space relief and reads the same cart offsets',()=>{
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const b=renderer.backend.createNodeBuilder(mesh('road-street_of_tripods'),renderer);
  b.camera=new T.PerspectiveCamera();
  b.scene=new T.Scene();
  b.build();
  assert.match(b.vertexShader,/cartOffset/);
  assert.match(b.fragmentShader,/dpdx\(/);
  assert.match(b.fragmentShader,/textureSample\(/);
  assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
});

test('the north end of Marble Workers narrows beside the Agora, keeping wheels on the carriageway',()=>{
  const id='street_of_marble_workers',road=ANCIENT_ROADS.find(r=>r.id===id);
  const {lane}=CART_ROUTES.find(r=>r.roadId===id);
  const {position:p,cartOffset:offset}=mesh('road-'+id).geometry.attributes;
  const span=i=>Math.hypot(p.getX(i+1)-p.getX(i-1),p.getZ(i+1)-p.getZ(i-1));
  assert.ok(Math.abs(span(2)-2.8)<.0001);
  assert.ok(Math.abs(span(2+5*12)-4)<.0001);
  for(let i=2;i<p.count;i+=5){
    const width=roadWidthAt(road,p.getX(i),p.getZ(i));
    assert.ok(Math.abs(span(i)-width)<.0001);
    assert.ok(Math.abs(lane)+HALF_TRACK+.2<width*.5);
    assert.ok(Math.abs(offset.getX(i+1)-offset.getX(i-1)-width)<.0001);
  }
  const [x,z]=road.pts[0];
  assert.equal(queryNearestRoad(x,z).clearance,-1.4);
  assert.equal(queryRoadReserve(x,z).clearance,-2.4);
});

test('Koile has a worn rock face cut into the walking surface and clear of the terrain',()=>{
  const koile=mesh('road-koile_road');
  assert.equal(koile.userData.walkable,true);
  const {position:p,normal:n,bedrock:b}=koile.geometry.attributes;
  const floor=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const distance=(i,j)=>Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j));
  let sections=0,deep=0;
  for(let row=0;row<p.count;row+=15){
    const left=row+4,right=row+10;
    if(b.getY(left)<.45)continue;
    sections++;
    assert.ok(Math.abs(distance(left,right)-KOILE_TRACK)<.0002);
    for(const i of [left,right]){
      assert.ok(n.getY(i)>.72);
      const depth=(p.getY(i-2)+p.getY(i+2))*.5-p.getY(i);
      assert.ok(depth>.019&&depth<.067);
      deep=Math.max(deep,depth);
      for(let k=0;k<9;k++){
        const t=k/9;
        const [x,y,z]=['getX','getY','getZ'].map(key=>p[key](i)*(1-t)+p[key](i+15)*t);
        assert.ok(y>floor(x,z)+.01);
      }
    }
  }
  assert.ok(sections>180&&deep>.048);
  assert.equal(b.getY(4),0);
  assert.equal(b.getY(b.count-5),0);
});

test('Koile carries the exposed rock and groove weights in WebGL and WebGPU',()=>{
  const road=mesh('road-koile_road');
  const {convert}=createGLFinishes({textures:{earth:new T.Texture()}});
  const gl=convert(road.material,road);
  const shader={...ShaderLib.standard,uniforms:{}};
  gl.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/attribute vec2 bedrock;/);
  assert.match(shader.fragmentShader,/#define AF_BEDROCK/);
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const b=renderer.backend.createNodeBuilder(road,renderer);
  b.camera=new T.PerspectiveCamera();
  b.scene=new T.Scene();
  b.build();
  assert.match(b.vertexShader,/bedrock/);
  assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
});
