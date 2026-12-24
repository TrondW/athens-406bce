import test from 'node:test';
import assert from 'node:assert/strict';
import {crossings} from '../src/city/crossings.js';
import {buildCity,buildRider} from './support/city-rig.mjs';
import {passes} from './support/crossing-walk.mjs';

// The register comes from the roads, streams and walls themselves. A new
// bridge or gate is in it, and walked here, without anyone adding it.
const city=await buildCity(),rig=await buildRider(city),all=crossings(city.height);
const away=(line,x,z)=>Math.min(...line.slice(1).map(([bx,bz],i)=>{const [ax,az]=line[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(ax+dx*t-x,az+dz*t-z)}));

test('every span one can pass beneath is in the register',()=>{
  const lost=new Set();let spans=0;
  for(const [x,z] of city.ground.spans()){
    spans++;
    if(!all.some(c=>/bridge|covered/.test(c.kind)&&away(c.line,x,z)<c.half+4))lost.add(Math.round(x/10)*10+','+Math.round(z/10)*10);
  }
  assert(spans>20,'spans found: '+spans);assert.deepEqual([...lost],[]);
});
test('ids are unique, and beside each footbridge the horse has a way of its own',()=>{
  assert.equal(new Set(all.map(c=>c.id)).size,all.length);assert(all.length>=25);
  for(const c of all.filter(c=>c.kind==='footbridge')){const f=all.find(o=>o.id===c.ford);assert(f&&(f.cart||f.horse),c.id)}
});
test('the line of every crossing keeps clear of stone by the width of the walker',()=>{
  const r=rig.walker.playerRadius,blocked=new Set();
  for(const c of all)for(let i=1;i<c.line.length;i++){
    const [a,b]=c.line[i-1],[d,e]=c.line[i],n=Math.ceil(Math.hypot(d-a,e-b)/.25);
    for(let k=0;k<=n;k++){const x=a+(d-a)*k/n,z=b+(e-b)*k/n,hit=city.world.resolveCapsule(x,z,city.floor(x,z),r);if(hit.hitCount)blocked.add(c.id+': '+hit.hitTag)}
  }
  assert(r>.3);assert.deepEqual([...blocked],[]);
});
for(const c of all)test('over '+c.id,()=>{
  for(const {how,back,r,fail} of passes(rig,c,{lanes:false,dt:1/40}))
    assert(!fail,`${how} ${back?'back':'out'}: ${r.reached.toFixed(0)} of ${r.length.toFixed(0)} m, step ${(r.step*100).toFixed(0)} cm at ${r.at}${r.stuck?', stuck at '+r.stuck:''}`);
});
