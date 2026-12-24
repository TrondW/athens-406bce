import test from 'node:test';
import assert from 'node:assert/strict';
import {createLateShaders} from '../src/core/late-shaders.js';

test('a mesh with an unknown material waits unseen until its shader is linked',()=>{
  const programs=new Map(),compiled=[];let ready=false;
  const late=createLateShaders({programOf:m=>programs.get(m),compile:list=>{for(const o of list){compiled.push(o);programs.set(o.material,{isReady:()=>ready})}},longest:20});
  const mesh=material=>({material,layers:{mask:3}}),known={},a=mesh(known),b=mesh({});
  programs.set(known,{isReady:()=>true});
  assert.equal(late.hold(a),false);assert.equal(a.layers.mask,3);
  assert.equal(late.hold(b),true);assert.equal(b.layers.mask,0);
  for(let i=0;i<5;i++)assert.equal(late.update(),false);
  assert.deepEqual(compiled,[b]);
  ready=true;assert.equal(late.update(),true);assert.equal(b.layers.mask,3);
  // A driver that never answers must not hide a thing for ever.
  ready=false;const c=mesh({});late.hold(c);for(let i=0;i<25;i++)late.update();assert.equal(c.layers.mask,3);
});
