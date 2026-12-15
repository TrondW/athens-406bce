import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import * as T from 'three/webgpu';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {ANCIENT_ROADS,roadWidthAt} from '../src/city/athens_master_plan.js';
import {cartOffset,HALF_TRACK} from '../src/city/cart-routes.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let roads;
const mesh=name=>roads.getObjectByName(name);
before(()=>{
  const {document,Image}=globalThis;
  try{
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
  }finally{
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
    if(r.id!=='peripatos'&&r.id!=='koile_road')assert.equal(m.material,road.material);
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
