import test from 'node:test';import assert from 'node:assert/strict';
import {sortByProgram} from '../src/core/by-program.js';
test('things with one program follow each other, each material together, the nearest first',()=>{
  const programs=new Map(),opaque=[];let sort;
  for(let i=0;i<60;i++){const m={id:i%12};programs.set(m.id,{id:1+m.id%3});opaque.push({groupOrder:0,renderOrder:i===7?-1:0,material:m,materialVariant:0,z:(i*7)%11,id:i})}
  const shared=new Map();for(const o of opaque){const m=shared.get(o.material.id)??o.material;shared.set(m.id,m);o.material=m}
  const renderer={setOpaqueSort(f){sort=f},renderLists:{get:()=>({opaque})},properties:{get:m=>({currentProgram:programs.get(m.id)})}};
  sortByProgram(renderer)({});opaque.sort(sort);
  assert.equal(opaque[0].id,7,'an order that was asked for comes first');
  const runs=key=>opaque.slice(1).reduce((n,o,i,a)=>n+(!i||key(o)!==key(a[i-1])),0);
  assert.equal(runs(o=>programs.get(o.material.id).id),3);assert.equal(runs(o=>o.material.id),12);
  for(let i=2;i<60;i++)if(opaque[i].material===opaque[i-1].material)assert.ok(opaque[i].z>=opaque[i-1].z);
});
