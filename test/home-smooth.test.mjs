// The house changes while he walks about: no step of it on the page may be felt.
import test from 'node:test';import assert from 'node:assert/strict';import {Group} from 'three';
import {HomePlot,raise} from '../src/world/home-plot.js';
import {packHome} from '../src/world/home-pack.js';import {look} from '../src/world/home-look.js';
const things=['lamp','herm','vase','kline','loom','waterjar','cushions','wreath','lampstand','jars'];
const plans=[{stage:0,choice:'workshop',placed:[]},{stage:1,choice:'workshop',placed:['brazier'],building:true},{stage:3,choice:'workshop',placed:things},{stage:4,choice:'stall',placed:things,building:true},{stage:7,choice:'workshop',placed:things},{stage:7,choice:'kiln',placed:things}];
// What the worker answers, handed over as the browser does it.
let parcel;const pack=plan=>{const {parts,send}=packHome(raise,plan);parcel=structuredClone(parts,{transfer:send})},make=()=>Promise.resolve(parcel);
// Time of this thread alone: other programs on the machine do not count.
const clock=process.threadCpuUsage?()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}:()=>performance.now();
const RUNS=7,LIMIT=6;

test('no step of putting up a new stage takes the page longer than 6 ms (median of '+RUNS+' runs)',async()=>{
  const plot=new HomePlot({root:new Group(),collision:null,ground:()=>52.9,herds:()=>null,make});
  const took=plans.map(()=>[]);let worst=0,sum=0;
  for(let run=0;run<RUNS+1;run++)for(const [n,plan] of plans.entries()){
    pack(plan);plot.key='';plot.show(plan);const list=[];
    for(;;){const a=clock(),r=plot.making.next(),ms=clock()-a;list.push(ms);if(r.done)break;if(r.value==='wait')await null}
    plot.making=null;if(run)took[n].push(list);   // the first round also loads and makes what the city has long made
    assert.equal(plot.stage,plan.stage);
  }
  for(const [n,runs] of took.entries()){
    const most=Math.min(...runs.map(l=>l.length)),steps=Array.from({length:most},(_,i)=>runs.map(l=>l.at(i-most)).sort((a,b)=>a-b)[RUNS>>1]),top=Math.max(...steps);
    worst=Math.max(worst,top);sum=Math.max(sum,steps.reduce((a,b)=>a+b,0));
  }
  console.log('longest step on the page '+worst.toFixed(2)+' ms, a whole house '+sum.toFixed(1)+' ms');
  assert.ok(worst<LIMIT,worst.toFixed(2)+' ms');
});
test('every mesh from the worker finds its material, and nothing is lost on the way',()=>{
  for(const plan of plans){const {parts}=packHome(raise,plan);for(const o of parts.meshes){assert.ok(look(o.name,!!o.attributes.uv)?.isMaterial,o.name);assert.ok(o.sphere.every(Number.isFinite),o.name+' has a hole in its numbers')}}
});
