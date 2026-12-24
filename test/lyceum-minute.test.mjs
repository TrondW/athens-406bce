// A minute and a half at the Lyceum, with real bodies among real walls: runners run and
// reach the far end, riders go their round, and nobody is broken, stuck or in a wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {sexOf}=await import('./support/folk-rig.mjs'),{createTownLife,streetNet}=await import('../src/living/folk-life.js');
const {AthensCollisionWorld}=await import('../src/core/collision_world.js'),{placeBases}=await import('../src/city/public-places.js');
const {gradedAt,lyceumLocal,lyceumPoint,lyceumTrees}=await import('../src/city/lyceum-plan.js'),{lyceumPosts}=await import('../src/living/lyceum-folk.js');
const men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const ground=(x,z)=>gradedAt(...lyceumLocal(x,z),heightAt(x,z)),world=new AthensCollisionWorld();
for(const b of placeBases(ground))b.radius===undefined?world.addOBB(b):world.addCylinder(b);
for(const t of lyceumTrees())world.addCylinder({cx:t.x,cz:t.z,radius:.4,minY:0,maxY:200,tag:'tree'});

test('they run, ride, walk and stay whole',()=>{
  const [x,z]=lyceumPoint(60,8),eye={x,y:97,z},net=streetNet([{id:'far',width:4,pts:[[x+3000,z],[x+3020,z]]}]),out=new Float32Array(Math.max(men.body.columns,women.body.columns)*12),mounts=[];
  const life=createTownLife(folk,{net,posts:lyceumPosts().map(g=>({...g,sure:true})),collision:world,ground,hour:()=>9.5,player:()=>eye,camera:()=>({x:0,z:-1}),herds:{join:p=>mounts.push(p),leave(){},solid:()=>[],herd:[],led:[]}});
  const seen=new Map();let odd=0,solved=0,wall=0,jump=0;
  for(let i=0;i<5400;i++){
    const before=new Map(life.people.map(p=>[p,[p.x,p.z]]));life.update(1/60);
    for(const p of life.people){
      const b=before.get(p);if(!b||!p.round)continue;const d=Math.hypot(p.x-b[0],p.z-b[1]);if(d>.10)jump++;
      const s=seen.get(p)??seen.set(p,{way:0,fast:0,acts:new Set(),still:0,most:0}).get(p);s.way+=d;s.fast=Math.max(s.fast,p.speed);s.acts.add(p.act);
      s.still=p.round.path&&d<.0005?s.still+1:0;s.most=Math.max(s.most,s.still);
      if(i%20===0&&world.resolveCapsule(p.x,p.z,ground(p.x,p.z),.16,1.6).hitCount)wall++;
    }
    if(i%90===0)for(const p of life.everyone(eye)){const S=folk.sexes[p.look.sex];S.body.solve(p,out,0,1);solved++;for(let k=0;k<264;k++)if(!(Math.abs(out[k])<=4)){odd++;break}}
  }
  const all=[...seen].map(([p,s])=>({gait:p.mount??p.gait,at:lyceumLocal(p.x,p.z).map(v=>Math.round(v)).join(','),...s,acts:[...s.acts].join('+')}));
  if(process.env.SHOW)console.log(all.map(a=>`${a.gait} ${a.at} way ${a.way.toFixed(0)} fast ${a.fast.toFixed(1)} still ${a.most} ${a.acts}`).join('\n'),mounts.length,solved);
  assert.equal(odd,0);assert.equal(jump,0);assert.ok(wall<4,'in a wall '+wall);
  const runners=all.filter(a=>/run/.test(a.acts));assert.ok(runners.length>=4&&runners.some(r=>r.way>150),'runners '+runners.length);for(const r of runners)assert.ok(r.way>50&&r.fast>2.4,JSON.stringify(r));
  const riders=all.filter(a=>a.gait==='horse');assert.equal(riders.length,2);for(const r of riders)assert.ok(r.way>60,JSON.stringify(r));
  for(const a of all)assert.ok(a.way>8&&a.most<1500,JSON.stringify(a));
});
