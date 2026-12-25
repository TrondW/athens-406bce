// The small markets of the quarters: somebody sells there by day (B220), and at
// night the goods are gone and a man with a lantern goes round (B232).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCity} from './support/city-rig.mjs';
const {world,soil}=await buildCity({trees:false}),{atticaGround}=await import('../src/world/attica-ground.js'),ground=(x,z)=>atticaGround(x,z,soil);
const {publicPlaces,stallHours,stallOpen}=await import('../src/city/public-places.js'),{placeShape}=await import('../src/city/place-shapes.js');
const {marketKeepers,marketWatch,watchRounds}=await import('../src/living/market-folk.js'),{work}=await import('../src/living/folk-clips.js'),{props}=await import('../src/living/folk-props.js'),{bustle}=await import('../src/living/folk-life.js');
const {stalls}=publicPlaces(),places=[...new Set(stalls.map(s=>s.place))];
const hit=(x,z,r)=>{const h=world.resolveCapsule(x,z,ground(x,z),r,1.6);return h.hitCount?h.hitTag:null};

test('every market has sellers at a third of its stalls, and buyers',()=>{
  const posts=marketKeepers();
  for(const p of places){const n=stalls.filter(s=>s.place===p).length,k=posts.filter(g=>g.market===p);assert.ok(k.length>=n/3,p+' '+k.length+' of '+n);assert.ok(k.filter(g=>g.people.length>1).length>=k.length/3,p)}
  const bad=posts.flatMap(g=>g.people).map(m=>{assert.ok(work[m.act]||/^(talk|idle|listen)$/.test(m.act),m.act);for(const t of m.things)assert.ok(props[t],t);const h=hit(m.x,m.z,.22);return h&&h+' '+m.x.toFixed(1)+','+m.z.toFixed(1)}).filter(Boolean);
  assert.ok(bad.length<=posts.length*.04,bad.length+': '+bad.slice(0,12).join(' | '));
});
test('at night the stalls are shut and stay the same size for whoever walks',()=>{
  for(const s of stalls){const h=stallHours(s);assert.ok(stallOpen(h,11)&&!stallOpen(h,20)&&!stallOpen(h,23)&&!stallOpen(h,3))}
  for(let i=0;i<4;i++){const g=placeShape('shut/'+i);g.computeBoundingBox();const {min,max}=g.boundingBox;assert.ok(max.y<2.45&&min.x>-1.3&&max.x<1.3,JSON.stringify([min,max]))}
});
test('a watchman with a lantern has a free round in every market',()=>{
  const rounds=watchRounds();assert.equal(rounds.length,places.length);
  const bad=[];for(const {place,round} of rounds)round.forEach((a,i)=>{const b=round[(i+1)%round.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.4);for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,h=hit(x,z,.24);if(h)bad.push(place+' '+h+' '+x.toFixed(1)+','+z.toFixed(1))}});
  assert.deepEqual(bad.slice(0,12),[]);
  for(const g of marketWatch())assert.ok(props['hand-lantern']&&bustle[g.when](23)===1&&bustle[g.when](12)===0);
});
