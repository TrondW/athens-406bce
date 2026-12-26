import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,MeshBasicMaterial,MeshStandardMaterial,PerspectiveCamera,ShaderChunk,Vector3} from 'three';
import {ALL,createMovers,LADEN,LIMBS,moversGLSL,MOVERS,plainGLSL,rimGLSL} from '../src/core/gl-movers.js';
import * as passes from '../src/core/gl-optics-shaders.js';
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

test('the ground about a walker stays where it is, however it rises into his cylinder',()=>{
  // Uphill the street before his feet lay inside the cylinder and went along with him: a round patch of blur about his feet.
  const m=createMovers(),dt=1/60,u=m.uniforms;let x=0;
  m.add(visit=>{visit('hero',x,.4,-6,.6,1.95,ALL);visit('porter',x,.4,-7,.5,1.95,LADEN);visit('cart',x,.4,-8,2.3,2.6)});
  const man=[{o:new Group(),end:new Vector3(0,.1,0),r:.13}];m.limbs(()=>man);
  m.update(camera,root,dt);x=.03;m.update(camera,root,dt);
  assert.deepEqual([...u.moverFlow.value].slice(0,3).map(v=>v.w),[ALL,LADEN,.035]);
  assert.equal(u.limbGround.value.w,ALL,'a list that says nothing of his place takes nothing plain for him');
  man.at={x,y:.4,z:-6};man.bare=LADEN;m.update(camera,root,dt);
  const g=u.limbGround.value,b=u.moverBase.value[0];assert.ok(Math.hypot(g.x-b.x,g.y-b.y,g.z-b.z)<1e-9);assert.equal(g.w,LADEN);
  // The rule itself, worked out as the shader does it: 60 cm uphill, on a stair and at the knee.
  const goes=(h,plain,bare)=>!(h<(plain?bare:.035));
  assert.ok(moversGLSL.includes('if(h<(plain?moverFlow[i].w:.035)||h>moverStep[i].w)continue;'));
  for(const h of [.05,.17,.35])for(const bare of [ALL,LADEN])assert.ok(!goes(h,true,bare)&&goes(h,false,bare),'ground at '+h);
  assert.ok(goes(1.1,true,LADEN)&&!goes(1.1,true,ALL),'a jar at his hip, a wall at his shoulder');
});

test('every pass that asks for a movement first asks whose the place is',()=>{
  for(const name of ['resolve','motion','flow']){
    const code=passes[name];assert.ok(code.includes(plainGLSL)&&code.indexOf('uniform sampler2D tScene')<code.indexOf(plainGLSL),name);
    assert.equal(code.split('sampler2D tScene').length,2,name+' names the picture once');
    assert.ok(/w(as|ay)At\(p,plain/.test(code.slice(code.lastIndexOf('void main')))||/wasAt\(p,plain\)/.test(code),name);
  }
  assert.ok(rimGLSL.includes('plainAt(vUv+way)'),'on his rim the place next door is asked, not this one');
});

test('the limbs of the man we walk with bring their own turn, and nothing when he jumps or is away',()=>{
  const m=createMovers(),dt=1/60,world=new Group(),body=new Group(),head=new Group(),arm=new Group(),eye=camera.clone(),u=m.uniforms;
  world.position.copy(root);world.add(body);body.add(head,arm);head.position.y=1.6;arm.position.set(.2,1.4,0);body.position.set(3,0,-5);
  let there=true,look=0,staff=false;m.limbs(()=>there?Object.assign([{o:head,end:new Vector3(0,.1,0),r:.16},{o:arm,end:head,r:.1},...staff?[{o:arm,end:new Vector3(0,1.2,0),r:.027}]:[]],{look}):null);
  const picture=()=>{world.updateMatrixWorld(true);eye.updateMatrixWorld();m.update(eye,world.position,dt)};
  picture();assert.equal(u.limbCount.value,2);
  const nose=new Vector3(0,.05,.1),was=head.localToWorld(nose.clone()).sub(world.position);
  // He turns his head and walks on, the eye goes with him, and the origin of the city is moved, all between two pictures.
  head.rotation.y=.3;body.position.x+=.02;body.rotation.y=.1;eye.position.x+=.02;world.position.x+=512;eye.position.x+=512;picture();
  const seen=p=>p.clone().add(world.position).applyMatrix4(eye.matrixWorldInverse);
  const now=seen(head.localToWorld(nose.clone()).sub(world.position)),back=now.clone().applyMatrix4(u.limbWas.value[0]);
  assert.ok(back.distanceTo(seen(was))<1e-6,'back where it was');assert.ok(now.distanceTo(back)>.03,'and it did move');
  // The reach holds every limb whole.
  const h=u.limbHome.value;for(let i=0;i<2;i++){const a=u.limbA.value[i];assert.ok(Math.hypot(a.x-h.x,a.y-h.y,a.z-h.z)+1/Math.sqrt(a.w)<=h.w+1e-9)}
  // And the frame in the picture holds him too, out to the thickness of every limb: outside it nobody looks for his rim.
  const f=u.limbFrame.value,onScreen=new Vector3();
  for(let i=0;i<2;i++){const c=u.limbA.value[i],r=1/Math.sqrt(c.w);for(const [dx,dy] of [[-r,0],[r,0],[0,-r],[0,r]]){
    onScreen.set(c.x+dx,c.y+dy,c.z).applyMatrix4(eye.projectionMatrix);const x=.5+.5*onScreen.x,y=.5+.5*onScreen.y;assert.ok(x>f.x&&x<f.z&&y>f.y&&y<f.w,'in the frame: '+[x,y,...f.toArray()].map(n=>n.toFixed(2)))}}
  body.position.x+=20;picture();assert.deepEqual(u.limbWas.value[0].elements,u.limbWas.value[1].elements);assert.equal(u.limbWas.value[0].elements[12],0);
  // In other clothes, too, nothing of him comes from the picture before: no point has a place in it, and none has a streak.
  const way=()=>{const p=seen(head.localToWorld(nose.clone()).sub(world.position));return p.clone().applyMatrix4(u.limbWas.value[0]).distanceTo(p)};
  picture();head.rotation.y+=.1;picture();assert.ok(u.limbRate.value>0);assert.ok(way()>.005&&way()<.05);
  look=1;head.rotation.y+=.1;picture();for(const W of u.limbWas.value.slice(0,2))assert.ok(new Vector3(.3,-.2,-4).applyMatrix4(W).z>.5,'behind the eye');assert.equal(u.limbRate.value,0);
  picture();assert.ok(u.limbRate.value>0);head.rotation.y+=.1;picture();assert.ok(way()>.005&&way()<.05,'one picture later he is known again');
  // A staff that he takes or lays aside is one limb more or less: one picture without a past, and no more.
  staff=true;picture();assert.equal(u.limbCount.value,3);assert.equal(u.limbRate.value,0);picture();assert.ok(u.limbRate.value>0);
  staff=false;picture();assert.equal(u.limbRate.value,0);picture();assert.ok(u.limbRate.value>0,'without it he is known again as well');
  there=false;picture();assert.equal(u.limbCount.value,0);
  there=true;picture();assert.equal(u.limbWas.value[0].elements[12],0,'fresh again');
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
