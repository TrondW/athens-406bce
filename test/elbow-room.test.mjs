// People in the street go round one another. Nobody walks through anybody (folk-life.js roundOthers).
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf} from './support/folk-rig.mjs';
import {createTownLife,streetNet} from '../src/living/folk-life.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cityPlan} from '../src/city/city-plan.js';

const men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const net=streetNet([...ANCIENT_ROADS.map(r=>({...r,weight:1})),...cityPlan().streets.map(s=>({...s,weight:s.level===0?1:.8}))]);

for(const [x,z,where] of [[-315,-400,'by the Agora'],[-560,-650,'at the Kerameikos']])test('nobody walks through anybody '+where,()=>{
  const eye={x,y:0,z},life=createTownLife(folk,{net,posts:[],throng:2.5,collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0})},ground:()=>0,hour:()=>10,player:()=>eye,camera:()=>({x:0,z:1})});
  for(let i=0;i<90;i++)life.update(1/30);
  let inside=0,all=0,least=9,far=0,going=0,stands=0;const met=new Set(),was=new Map();
  for(let i=0;i<1800;i++){
    life.update(1/30);const on=life.people.filter(p=>p.walker&&!p.mount&&!p.gone);
    for(const p of on){const w=was.get(p);if(w){far=Math.max(far,Math.hypot(p.x-w[0],p.z-w[1])*30);all++;if(p.speed>.3)going++;else stands++}was.set(p,[p.x,p.z])}
    for(let a=0;a<on.length;a++)for(let b=0;b<a;b++){
      const p=on[a],q=on[b];if(p.with===q||q.with===p||p.with&&p.with===q.with)continue;
      const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<.36){inside++;met.add(p.id+'|'+q.id);least=Math.min(least,d)}
    }
  }
  assert.ok(met.size===0,met.size+' pairs went through each other, closest '+least.toFixed(2)+' m');
  assert.ok(going/all>.75,'the street has come to a standstill: '+(going/all).toFixed(2));
  assert.ok(far<3.2,'somebody is flung aside at '+far.toFixed(1)+' m/s');
});
