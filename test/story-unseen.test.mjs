import test from 'node:test';
import assert from 'node:assert/strict';
import {Unseen,PATIENCE} from '../src/game/story-unseen.js';
const rig=(times,o={})=>{let now=0,at=null;const v=[0,1,2].map(i=>()=>({eye:[i],aim:[i],fov:50}));const u=new Unseen(v,{place:e=>{at=e[0]},clock:()=>now,...o});return {u,step(){u.update();now+=times(at)},get now(){return now}}};
test('the card is kept until every view comes without a halt, twice',()=>{
  const first=new Set(),r=rig(at=>first.has(at)?16:(first.add(at),1500));let n=0;while(!r.u.done&&n++<999)r.step();
  assert.equal(r.u.halts,3);assert.ok(n<60);assert.ok(r.u.round>=2);
});
test('meshes that wait for the driver hold it up; a slow machine is let through',()=>{
  let held=20;const r=rig(()=>16,{waiting:()=>held>0?held--:0});for(let i=0;i<15;i++)r.step();assert.equal(r.u.i,0);
  const s=rig(()=>400);let n=0;while(!s.u.done&&n++<999)s.step();assert.ok(s.u.done&&s.now<=PATIENCE+1000);
});
