import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial,MeshStandardMaterial,PerspectiveCamera,ShaderChunk,Vector3} from 'three';
import {createMovers,MOVERS} from '../src/core/gl-movers.js';
import {createMirror,reflects} from '../src/core/gl-mirror.js';
import {hillFunctions,hillSurface} from '../src/world/hill-relief.js';
import {skinLight,scattered} from '../src/living/skin-light.js';
import {cardShadows} from '../src/materials/gl-finish-shader.js';

const camera=new PerspectiveCamera(50,16/9,.1,1000);
camera.position.set(100,2,50);camera.updateMatrixWorld();
const root=new Vector3(100,0,50);

test('a walker gets its own velocity in view space, and a still one gets none',()=>{
  const m=createMovers(),dt=1/60;let x=0;
  m.add(visit=>{visit('walker',x,0,-6,.3,1.8);visit('idler',2,0,-6,.3,1.8)});
  for(let i=0;i<60;i++){x+=1.4*dt;m.update(camera,root,dt)}
  assert.equal(m.uniforms.moverCount.value,1);
  assert.ok(Math.abs(m.uniforms.moverFlow.value[0].x-1.4)<.01);
  assert.ok(Math.abs(m.uniforms.moverStep.value[0].x-1.4*dt)<1e-6);
  // The view-space feet are where the body stands, not where it started.
  assert.ok(Math.abs(m.uniforms.moverBase.value[0].x-x)<1e-6);
  assert.ok(Math.abs(m.uniforms.moverBase.value[0].y+2)<1e-6);
});

test('a respawn is a cut, and moving the world origin is not a movement',()=>{
  const m=createMovers(),dt=1/60;let x=0;
  m.add(visit=>visit('a',x,0,-6,.3,1.8));
  m.update(camera,root,dt);x=20;m.update(camera,root,dt);
  assert.equal(m.uniforms.moverCount.value,0);
  const far=camera.clone();far.position.x+=512;far.updateMatrixWorld();
  m.update(far,root.clone().setX(612),dt);
  assert.equal(m.uniforms.moverCount.value,0);
});

test('only the nearest bodies are kept, within the uniform budget',()=>{
  const m=createMovers(),dt=1/60;let t=0;
  m.add(visit=>{for(let i=0;i<40;i++)visit(i,t,0,-3-i,.3,1.8)});
  for(let i=0;i<30;i++){t+=.02;m.update(camera,root,dt)}
  assert.equal(m.uniforms.moverCount.value,MOVERS);
  assert.ok(m.uniforms.moverBase.value.every(b=>b.z>-3-MOVERS-.01));
});

test('reflections attach to glossy opaque surfaces and to nothing else',()=>{
  const make=(kind,o={})=>{const m=new MeshStandardMaterial(o);m.userData.glFinish=kind;return m};
  for(const kind of ['marble','bronze','gold','paving'])assert.ok(reflects(make(kind)),kind);
  for(const kind of ['leaf','cloth','street',undefined])assert.ok(!reflects(make(kind)),String(kind));
  assert.ok(!reflects(make('marble',{transparent:true})));
  assert.ok(!reflects(new MeshBasicMaterial(),'marble'));
  const mirror=createMirror(),m=make('marble'),before=m.customProgramCacheKey();
  assert.equal(mirror.attach(m),true);
  assert.notEqual(m.customProgramCacheKey(),before);
  const shader={uniforms:{},fragmentShader:'#include <common>\n#include <aomap_fragment>'};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.amScene,mirror.uniforms.amScene);
  assert.ok(shader.fragmentShader.indexOf('amTrace(amP')<shader.fragmentShader.indexOf('#include <aomap_fragment>'));
});

test('the hill relief finds every name it uses in the terrain shader',()=>{
  const engine=readFileSync(new URL('../src/core/gl-engine.js',import.meta.url),'utf8');
  for(const name of ['float riverBed','slopeDetail=vec2','float basin','vec3 land'])assert.ok(engine.includes(name),name);
  assert.ok(engine.indexOf('${hillFunctions}')<engine.indexOf('${hillSurface}'));
  assert.ok(!/sampler/.test(hillFunctions+hillSurface),'the terrain has no texture unit to spare');
});

test('skin and leaf shaders still find their hooks in this Three version',()=>{
  const hooks=['common','color_fragment','normal_fragment_maps','lights_physical_fragment','lights_fragment_begin'];
  const shader={vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:hooks.map(h=>`#include <${h}>`).join('\n')};
  skinLight(shader,'1.-hairCover');
  assert.ok(shader.fragmentShader.includes('1.-hairCover'));
  // Sun and lamps both hand their light to the ears before it is spent.
  const lit=shader.fragmentShader;
  assert.equal(lit.split('slRaw=directLight.color*slThru;').length-1,2);
  assert.ok(lit.lastIndexOf('slRaw=directLight.color*slThru;')<lit.lastIndexOf('RE_Direct('));
  // Red creeps farther into the shade than blue, and no light is made of nothing.
  const edge=scattered(0,12),open=scattered(1,1e9);
  assert.ok(edge[0]>edge[1]&&edge[1]>=edge[2]&&edge[0]<.35);
  assert.deepEqual(open.map(v=>+v.toFixed(3)),[1,1,1]);
  assert.ok(!shader.fragmentShader.includes('#include <lights_fragment_begin>'));
  const chunk=cardShadows();
  assert.notEqual(chunk,ShaderChunk.shadowmap_vertex);
  assert.ok(!/directionalLightShadows\[ i \]\.shadowNormalBias/.test(chunk));
  // Lamps keep the usual offset.
  assert.match(chunk,/pointLightShadows\[ i \]\.shadowNormalBias/);
});
