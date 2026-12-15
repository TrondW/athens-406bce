import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ShaderLib} from 'three';
import * as T from 'three/webgpu';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {HISTORIC_GATES} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';

let root,ring;
const samples=[];
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    root=buildAthensFortifications();
    ring=root.getObjectByName('themistoclean-city-wall');
    const find=(name,instanced=false,shadow=true)=>ring.children.find(m=>m.isMesh&&!!m.isInstancedMesh===instanced&&
      m.material.name.includes(name)&&m.castShadow===shadow);
    samples.push(find('wall-socle'),find('wall-mudbrick'),find('gate-ashlar'),find('gate-ashlar',true),find('wall-terracotta',false,false));
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('the four wall runs retain one compact exposure field per masonry vertex through batching',()=>{
  const runs=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const {position:p,wallProfile:profile}=m.geometry.attributes;
    if(!/themistoclean-(?:wall-socle|gate-ashlar|wall-mudbrick)-pbr/.test(m.material.name)){
      assert.equal(profile,undefined);
      return;
    }
    assert.equal(profile.count,p.count,m.name);
    assert.equal(profile.itemSize,4);
    assert.equal(profile.normalized,true);
    assert.equal(profile.array.byteLength,4*p.count);
    if(m.isInstancedMesh)return;
    runs.add(m.parent.name);
    // Sample both curtain faces, footings and transformed gate pieces.
    for(let i=0;i<p.count;i+=13){
      const above=p.getY(i)-heightAt(p.getX(i),p.getZ(i));
      const decoded=profile.getX(i)*24-8;
      assert.ok(Math.abs(decoded-Math.min(16,Math.max(-8,above)))<=12/255+1e-5,m.name);
    }
  });
  assert.equal(runs.size,4);
  assert.deepEqual(ring.userData.gateAudit.map(g=>g.id).sort(),HISTORIC_GATES.map(g=>g.id).sort());
});

test('the curtain distinguishes the wall foot and overhang from the short parapet faces',()=>{
  const [stone,mudbrick,gate,tower]=samples;
  assert.ok(stone.geometry.attributes.wallProfile.array.some((v,i)=>i%4===0&&v<85));
  const p=mudbrick.geometry.attributes.wallProfile;
  let foot=false,cap=false,short=false;
  for(let i=0;i<p.count;i++){
    const rise=p.getY(i)*24,drop=p.getZ(i)*24;
    if(rise===0&&drop>6)foot=true;
    if(drop===0&&rise>6)cap=true;
    if(rise+drop<1)short=true;
  }
  assert.ok(foot&&cap&&short);
  for(const m of [tower,gate]){
    const q=m.geometry.attributes.wallProfile;
    assert.ok(q.array.some((v,i)=>i%4===1&&v>150));
    assert.ok(q.array.some((v,i)=>i%4===3&&v===0));
    assert.ok(q.array.some((v,i)=>i%4===3&&v===255));
  }
});

test('WebGL keeps terrain contact and oriented joints on masonry only, including the instanced towers',()=>{
  const texture=()=>new T.Texture();
  const {convert}=createGLFinishes({textures:{stone:texture(),plaster:texture()},
    pbr:()=>({map:texture(),armMap:texture()})});
  const styles=[13,14,15,15,16];
  const ready=new Set();
  for(const [i,m] of samples.entries()){
    const mat=convert(m.material,m);
    const shader={...ShaderLib.standard,uniforms:{}};
    if(!ready.has(mat)){
      attachBouncedLight(mat,{});
      ready.add(mat);
    }
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.afStyle.value,styles[i]);
    assert.match(shader.fragmentShader,/agBounce\(enu,N\)/);
    if(i===4){
      assert.doesNotMatch(shader.fragmentShader,/#define AF_FORT/);
    }else{
      assert.match(shader.vertexShader,/attribute vec4 wallProfile/);
      assert.match(shader.fragmentShader,/#define AF_FORT/);
      assert.match(shader.fragmentShader,/vec2\(N.z,-N.x\)/);
      assert.match(shader.fragmentShader,/afJoint\(run,w/);
    }
  }
});

test('WebGPU builds the gate, tower, coping and both curtain finishes from real wall meshes',()=>{
  const renderer=new T.WebGPURenderer({canvas:{width:720,height:405,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  for(const m of samples){
    const b=renderer.backend.createNodeBuilder(m,renderer);
    b.camera=new T.PerspectiveCamera();
    b.scene=new T.Scene();
    b.build();
    assert.match(b.fragmentShader,/@fragment/);
    assert.equal(b.vertexShader.includes('wallProfile'),!!m.geometry.attributes.wallProfile);
    assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
  }
});
