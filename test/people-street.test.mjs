// Whoever is spoken to in the street comes to rest, turns to the visitor, and
// goes on with his way afterwards (folk-life.js attend, p.heed).
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf} from './support/folk-rig.mjs';
import {createTownLife,streetNet} from '../src/living/folk-life.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cityPlan} from '../src/city/city-plan.js';

const men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const net=streetNet([...ANCIENT_ROADS.map(r=>({...r,weight:1})),...cityPlan().streets.map(s=>({...s,weight:s.level===0?1:.8}))]);
const lane=net.streets.filter(s=>s.width<3.6&&s.total>60).sort((a,b)=>Math.hypot(a.pts[0][0]+300,a.pts[0][1]+500)-Math.hypot(b.pts[0][0]+300,b.pts[0][1]+500))[0],[x,z]=lane.pts[1];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

for(const [side,fore,where] of [[0,1.6,'in his way'],[1.2,.5,'beside him']])test('a walker stops for whoever stands '+where+', turns to him and walks on',()=>{
  const eye={x,y:0,z},life=createTownLife(folk,{net,posts:[],collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0})},ground:()=>0,hour:()=>10,player:()=>eye,camera:()=>({x:0,z:1})});
  for(let i=0;i<300;i++)life.update(1/30);
  let asked=0;
  for(const p of life.people.filter(p=>p.walker&&!p.mount).slice(0,14)){
    if(p.gone||!(p.speed>.5))continue;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);eye.x=p.x+s*fore-c*side;eye.z=p.z+c*fore+s*side;
    p.heed=7;p.answers=true;if(p.with)p.with.heed=7;let stop=99,go=99,face=9;
    for(let i=0;i<360;i++){life.update(1/30);const t=i/30;if(p.speed===0)stop=Math.min(stop,t);if(t>3&&t<6.8)face=Math.min(face,Math.abs(wrap(Math.atan2(eye.x-p.x,eye.z-p.z)-p.yaw)));if(t>7&&p.speed>.4)go=Math.min(go,t)}
    if(p.gone)continue; // the visitor jumped too far, and the crowd was dealt anew
    asked++;assert.ok(stop<1.5,'he walks on for '+stop+' s');assert.ok(face<.2,'he looks past the visitor: '+face);assert.ok(go<10,'he stays standing');
  }
  assert.ok(asked>=3,asked+' walkers asked');
});
