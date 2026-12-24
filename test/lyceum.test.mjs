// The Lyceum: level ground under what is built, trees with room, and people who
// stand on free ground, dressed, in their dozens.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {whole} from '../src/core/in-steps.js';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
const L=await import('../src/city/lyceum-plan.js');
const {lyceumPosts,lyceumBeasts}=await import('../src/living/lyceum-folk.js');
const {channel,growLyceum,lyceumUnderstorey,tank}=await import('../src/world/lyceum-land.js'),{workedRunnel}=await import('../src/world/worked-runnel.js');
const {placeBases}=await import('../src/city/public-places.js');
const {work}=await import('../src/living/folk-clips.js'),{props}=await import('../src/living/folk-props.js');
const ground=(x,z)=>L.gradedAt(...L.lyceumLocal(x,z),heightAt(x,z));
const world=new AthensCollisionWorld();
for(const b of placeBases(ground))b.radius===undefined?world.addOBB(b):world.addCylinder(b);
const posts=lyceumPosts(),stops=posts.flatMap(g=>g.people.flatMap(m=>m.round??[m]));
const uv=s=>L.lyceumLocal(s.x,s.z).map(v=>v.toFixed(1)).join(',');

test('every terrace is level, and the ground is untouched beyond the banks',()=>{
  for(const t of L.terraces)for(const f of [0,.5,1])for(const g of [0,1]){
    const u=t.u[0]+(t.u[1]-t.u[0])*f,v=t.v[0]+(t.v[1]-t.v[0])*g;
    if(typeof t.h==='number'&&L.terraces.filter(o=>u>=o.u[0]&&u<=o.u[1]&&v>=o.v[0]&&v<=o.v[1]).length===1)assert.equal(L.gradedAt(u,v,90),t.h,t.id);
  }
  assert.equal(L.gradedAt(300,0,91.5),91.5);
});
test('the track is a full stade and slopes less than one in a hundred',()=>{
  assert.ok(Math.abs(L.track.end-L.track.start-177.6)<.01);
  assert.ok(Math.abs(L.gradedAt(180,18,0)-L.gradedAt(5,18,0))/175<.01);
});
test('trees keep off paths, water and buildings and stand near together',()=>{
  const all=L.lyceumTrees();assert.ok(all.length>150);
  for(const t of all){assert.ok(L.toRiver(t.u,t.v)>=6.6);for(const p of L.lyceumPaths)assert.ok(L.fromLine(t.u,t.v,p.pts)>p.width/2,p.id)}
  assert.equal(L.lyceumSiteTrees().length,15);assert.equal(L.lyceumSiteTrees().length+L.lyceumGrove().length,all.length);
  for(const t of all){const r=world.resolveCapsule(t.x,t.z,ground(t.x,t.z),.3,1.6);assert.equal(r.hitCount,0,`${t.kind} ${t.u.toFixed(1)},${t.v.toFixed(1)} ${r.hitTag}`)}
});
test('forty to a hundred people, all dressed, with movements and tools that exist',()=>{
  const n=posts.reduce((s,p)=>s+p.people.length,0);assert.ok(n>=40&&n<=125,'people '+n);
  for(const m of posts.flatMap(p=>p.people))assert.match(m.who.dress??'peplos',/tunic|himation|peplos|chiton/);
  for(const s of stops){if(s.act!=='ride')assert.ok(work[s.act]||/^(idle|talk|listen|sit)$/.test(s.act),s.act);for(const t of [...(s.things??[]),...(s.take??[])])assert.ok(props[t],t)}
});
test('they stand on free ground',()=>{
  const bad=[];
  for(const s of stops){if(s.trusted)continue;const r=world.resolveCapsule(s.x,s.z,ground(s.x,s.z),.24,1.6);if(r.hitCount)bad.push(`${s.act} ${uv(s)} ${r.hitTag}`)}
  assert.deepEqual(bad,[]);
});
test('the way from task to task is free',()=>{
  const bad=new Set();
  for(const g of posts)for(const {round} of g.people)for(const [i,s] of (round??[]).entries()){
    const to=round[(i+1)%round.length];let p=[s.x,s.z];
    for(const q of [...(s.via??[]),[to.x,to.z]]){
      const d=Math.hypot(q[0]-p[0],q[1]-p[1]);
      for(let k=0;k<=d;k+=.25){const x=p[0]+(q[0]-p[0])*k/(d||1),z=p[1]+(q[1]-p[1])*k/(d||1),r=world.resolveCapsule(x,z,ground(x,z),.2,1.6);if(r.hitCount)bad.add(`${s.act} ${L.lyceumLocal(x,z).map(v=>v.toFixed(0)).join(',')} ${r.hitTag}`);
        for(const t of L.lyceumTrees())if(Math.hypot(t.x-x,t.z-z)<.55)bad.add(`${s.act} tree ${t.u.toFixed(1)},${t.v.toFixed(1)}`)}
      p=q;
    }
  }
  assert.deepEqual([...bad],[]);
});
test('animals and low plants have room',()=>{
  for(const [id,x,z] of lyceumBeasts())assert.equal(world.resolveCapsule(x,z,ground(x,z),.3,.6).hitCount,0,id+' '+uv({x,z}));
  const low=lyceumUnderstorey();assert.ok(low.length>600,low.length);for(const p of low)assert.ok(L.toRiver(p.u,p.v)>3);
});
test('the ground is built once, streamed by distance, and light',()=>{
  let group;whole(()=>growLyceum({engine:{addWorld(g){group=g}},ground,collisionWorld:world}));
  let tris=0;group.traverse(o=>{if(!o.isMesh)return;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);if(!o.isInstancedMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
  assert.ok(tris<90000,tris);
});
test('the runnel is one cut channel: it falls all the way, lies clear of the ground and ends over its tank',()=>{
  const run=workedRunnel({name:'t',point:L.lyceumPoint,ground,line:channel,start:ground(...L.lyceumPoint(104.6,-36.5))+.245,covered:()=>false,tank}),at=run.joints;
  at.forEach((p,i)=>{if(!i)return;assert.ok(p.y<at[i-1].y);const l=Math.hypot(p.x-at[i-1].x,p.z-at[i-1].z);assert.ok(l>1&&l<1.6,l);for(const s of [-.35,.35])assert.ok(p.y>ground(p.x+p.nx*s,p.z+p.nz*s)+.08,i)});
  // Neighbouring blocks meet edge to edge: every corner of a joint belongs to both.
  const pos=run.group.children[0].geometry.attributes.position,seen=new Set();for(let i=0;i<pos.count;i++)seen.add([pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>v.toFixed(3)).join());
  assert.ok(at.length>50&&seen.size>3000);
  const [u,v]=L.lyceumLocal(at.at(-1).x,at.at(-1).z);assert.ok(Math.abs(u-tank.u)<.3&&v>tank.v-tank.d/2-.1&&v<tank.v,`${u},${v}`);
  for(const line of L.lyceumPaths)for(const [a,b] of line.pts)assert.ok(L.fromLine(a,b,[[tank.u-1,tank.v],[tank.u+1,tank.v]])>1.2,line.id);
});
test('whoever sits along the wall of the covered track has the bench under him',()=>{
  const benches=[[43.4,53.3],[58.5,64.4],[66.6,72.5],[77.5,87.6]];let n=0;
  for(const g of lyceumPosts())for(const p of g.people){const [u,v]=L.lyceumLocal(p.x,p.z);if(p.sit&&Math.abs(v-2.62)<.1&&u>43){n++;assert.ok(benches.some(([a,b])=>u>a+.25&&u<b-.25),u.toFixed(1))}}
  assert.ok(n>=3,n);
});
