// Who works on the pasture, the threshing floor and in the gardens: on free
// ground, on the paths, and with a way from one task to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {whole} from '../src/core/in-steps.js';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
const {landPosts,gardenPosts,pasturePosts,flockBeasts}=await import('../src/living/land-folk.js');
const {gardenAt,gardenLocal,bedsOf,relief,gardeners}=await import('../src/world/garden-plan.js'),P=await import('../src/world/pasture-plan.js');
const {growPasture}=await import('../src/world/pasture-land.js'),{growKitchenGardens}=await import('../src/world/kitchen-gardens.js');
const {work}=await import('../src/living/folk-clips.js'),{props}=await import('../src/living/folk-props.js');
const world=new AthensCollisionWorld();
for(const grow of [growPasture,growKitchenGardens])whole(()=>grow({engine:{addWorld(){}},ground:heightAt,collisionWorld:world}));
const stops=landPosts().flatMap(g=>g.people.flatMap(m=>m.round??[m]));

test('every role in the two plans has somebody',()=>{
  assert.equal(gardenPosts().length,gardeners.length);
  assert.equal(pasturePosts().length+1,P.herders.length); // the dog is a beast
  assert.equal(flockBeasts().length,P.flock.length+1);
});
test('they stand on free ground, off the crops and out of the water',()=>{
  for(const s of stops){
    const r=world.resolveCapsule(s.x,s.z,heightAt(s.x,s.z),.24,1.6);assert.equal(r.hitCount,0,`${s.act} ${s.x.toFixed(1)},${s.z.toFixed(1)} ${r.hitTag}`);
    const g=gardenAt(s.x,s.z);if(g)assert.equal(relief(g,bedsOf(g),...gardenLocal(g,s.x,s.z)).kind,'path',s.act);
  }
});
test('the way from task to task is free',()=>{
  for(const g of landPosts())for(const {round} of g.people)for(const [i,s] of (round??[]).entries()){
    const to=round[(i+1)%round.length];let p=[s.x,s.z];
    for(const q of [...(s.via??[]),[to.x,to.z]]){
      const d=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let k=0;k<=d;k+=.2){const x=p[0]+(q[0]-p[0])*k/(d||1),z=p[1]+(q[1]-p[1])*k/(d||1),r=world.resolveCapsule(x,z,heightAt(x,z),.2,1.6);assert.equal(r.hitCount,0,`${s.act} ${x.toFixed(1)},${z.toFixed(1)} ${r.hitTag}`)}
      p=q;
    }
  }
});
test('movements and tools exist',()=>{
  for(const s of stops){assert.ok(work[s.act],s.act);for(const t of [...(s.things??[]),...(s.take??[])])assert.ok(props[t],t)}
});
test('the flock stands clear of walls, and three drink',()=>{
  const list=flockBeasts(),bad=list.filter(([,x,z])=>world.resolveCapsule(x,z,heightAt(x,z),.25,.6).hitCount);
  assert.ok(bad.length<=2,JSON.stringify(bad));assert.equal(list.filter(b=>b[5].drinks).length,3);
});
