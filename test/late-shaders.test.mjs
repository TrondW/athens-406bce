import test from 'node:test';
import assert from 'node:assert/strict';
import {createLateShaders} from '../src/core/late-shaders.js';

test('a mesh with an unknown material waits unseen until its shader is linked',()=>{
  const programs=new Map(),compiled=[];let ready=false,now=0;
  const late=createLateShaders({programOf:m=>programs.get(m),compile:list=>{for(const o of list)if(!programs.has(o.material)){compiled.push(o);programs.set(o.material,{isReady:()=>ready})}},longest:20,clock:()=>now});
  const mesh=material=>({material,layers:{mask:3}}),known={},a=mesh(known),b=mesh({});
  programs.set(known,{isReady:()=>true});late.update();assert.equal(late.hold(a),true,'linked, but never asked');late.update();late.update();assert.equal(a.layers.mask,3);
  assert.equal(late.hold(a),false);assert.equal(a.layers.mask,3);
  assert.equal(late.hold(b),true);assert.equal(b.layers.mask,0);
  for(let i=0;i<5;i++)assert.equal(late.update(),false);
  assert.deepEqual(compiled,[b]);
  ready=true;assert.equal(late.update(),true);assert.equal(b.layers.mask,3);
  // A driver that never answers must not hide a thing for ever.
  ready=false;const c=mesh({});late.hold(c);for(let i=0;i<2000;i++)late.update();assert.equal(c.layers.mask,0,'counted in seconds, not in pictures');now=21;late.update();assert.equal(c.layers.mask,3);
});
test('a second mesh of the same stuff waits as well while the first is still being linked',()=>{
  const programs=new Map();let ready=false;
  const late=createLateShaders({programOf:m=>programs.get(m),compile:list=>{for(const o of list)programs.set(o.material,{isReady:()=>ready})},clock:()=>0});
  const stuff={},tile=()=>({material:stuff,layers:{mask:1}}),a=tile(),b=tile();
  assert.ok(late.hold(a));late.update();assert.ok(programs.has(stuff));
  assert.ok(late.hold(b),'known, but not linked');late.update();assert.equal(b.layers.mask,0);
  ready=true;late.update();late.update();assert.deepEqual([a.layers.mask,b.layers.mask],[1,1]);
  assert.equal(late.hold(tile()),false);
});
test('a material in use keeps its program until the new one is linked',()=>{
  const m={lit:false},old={isReady:()=>true},programs=new Map([[m,old]]);let ready=false,drawnWith=[];const next={isReady:()=>ready,getUniforms(){}};
  const late=createLateShaders({programOf:m=>programs.get(m),compile:()=>programs.set(m,m.lit?next:old),clock:()=>0});
  late.change(m,{material:m},v=>{m.lit=v},{keep:()=>programs.get(m),use:(m,p)=>programs.set(m,p)});
  for(let i=0;i<5;i++){late.update();drawnWith.push(programs.get(m)===old&&!m.lit)}
  assert.ok(drawnWith.every(Boolean));
  ready=true;late.update();late.update();assert.equal(m.lit,true);
});
test('what the compiler passed over is asked for again',()=>{
  const programs=new Map();let busy=true,calls=0;
  const late=createLateShaders({programOf:m=>programs.get(m),compile:list=>{calls++;if(!busy)for(const o of list)programs.set(o.material,{isReady:()=>true})},clock:()=>0});
  const o={material:{},layers:{mask:1}};late.hold(o);for(let i=0;i<4;i++)late.update();assert.deepEqual([o.layers.mask,calls],[0,4]);
  busy=false;for(let i=0;i<3;i++)late.update();assert.deepEqual([o.layers.mask,calls,late.stats.forced.length],[1,5,0]);
});
test('linked programs are asked between the pictures, so that none is asked in the middle of one',()=>{
  let now=0,asked=0;const list=Array.from({length:9},(_,i)=>({isReady:()=>i!==4||now>5,getUniforms(){asked++;now+=.0006}}));
  const late=createLateShaders({programOf:()=>null,compile(){},all:()=>list,clock:()=>now});
  late.update();assert.ok(asked>=1&&asked<=2,'only as many as fit in a millisecond');
  for(let i=0;i<9;i++)late.update();assert.equal(asked,8);
  now=6;late.update();late.update();assert.equal(asked,9);
});
