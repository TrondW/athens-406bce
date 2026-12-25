import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {inSteps} from '../tools/three-in-steps.mjs';
import {alike} from '../src/core/alike.js';

test('the copy of three.js is the one its tool writes',()=>{
  const at=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  assert.ok(inSteps(at('node_modules/three/build/three.module.js'))===at('src/vendor/three.module.js'),'run node tools/three-in-steps.mjs');
});
test('things share a shader only where it does not ask whether it draws one or many',()=>{
  const g=new T.BoxGeometry(),m=(key,o={})=>Object.assign(new T.MeshStandardMaterial(o),{customProgramCacheKey:()=>key}),one=new T.Mesh(g),many=new T.InstancedMesh(g,one.material,3);
  assert.equal(alike(m('stone'),one),true);assert.equal(alike(m('stone'),many),true);assert.equal(alike(m('stone',{side:T.DoubleSide}),one),true);
  assert.equal(alike(m('wall/#ifdef USE_INSTANCING'),one),false);assert.equal(alike(m('ground/defined(USE_COLOR)'),one),false);
  assert.equal(alike(new T.MeshBasicMaterial(),one),false);
  const face=new T.BufferGeometry();for(let i=0;i<12;i++)face.setAttribute('a'+i,new T.BufferAttribute(new Float32Array(3),1));
  assert.equal(alike(m('face'),new T.Mesh(face)),false,'no room for the place and the colour of one among many');
  const bones=new T.SkinnedMesh(g,one.material);assert.equal(alike(m('stone'),bones),false);
});
