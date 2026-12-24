import test from 'node:test';
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import {BufferAttribute,BufferGeometry,DynamicDrawUsage,InstancedBufferAttribute,Mesh,MeshBasicMaterial} from 'three';
import {declareRole} from '../src/core/roles.js';
import {createColdStore} from '../src/core/cold-store.js';

v8.setFlagsFromString('--expose-gc');const gc=vm.runInNewContext('gc');
const collect=async()=>{for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,5));gc()}};
function card(){
  let bound=null;const live=new Set();
  return {live,COPY_READ_BUFFER:1,reads:0,createBuffer(){const b={};live.add(b);return b},deleteBuffer(b){live.delete(b)},
    bindBuffer(t,b){bound=b},bufferData(t,data){bound.data=data.slice()},
    getBufferSubData(t,o,to){assert.ok(live.has(bound),'read from a deleted buffer');this.reads++;to.set(bound.data)}};
}
const send=(gl,store,a)=>{const b=gl.createBuffer();gl.bindBuffer(2,b);gl.bufferData(2,a.array,0);store.uploaded(a);return b};
const list=(n=900)=>Float32Array.from({length:n},(_,i)=>Math.sin(i)*7);
function city(rules={}){
  const gl=card(),clock={t:0},store=createColdStore(gl,{now:()=>clock.t,check:true}),sent=new Map();
  const later=ms=>{clock.t+=ms;store.tend();clock.t+=600;store.tend()};
  const draw=mesh=>{store.know(mesh);for(const a of [...Object.values(mesh.geometry.attributes),mesh.geometry.index])if(a&&!sent.has(a)){const b=gl.createBuffer();gl.bindBuffer(2,b);gl.bufferData(2,a.array,0);store.uploaded(a);sent.set(a,b)}return mesh};
  if(rules.settled)store.settle(rules.settled);if(!rules.closed)store.open(rules.reads);
  return {gl,store,later,draw,sent,stats:store.stats};
}
const house=()=>{const g=new BufferGeometry();for(const n of ['position','normal','color'])g.setAttribute(n,new BufferAttribute(list(),3));g.setIndex(new BufferAttribute(new Uint32Array(900).map((_,i)=>i%300),1));return new Mesh(g,new MeshBasicMaterial())};
const away=a=>!!Object.getOwnPropertyDescriptor(a,'array').get;

test('lists nobody reads leave the page, the place of a wall stays',()=>{
  const c=city({reads:()=>true}),m=c.draw(house()),a=m.geometry.attributes;c.later(5000);assert.equal(c.stats.kept,0);
  c.later(9000);assert.deepEqual([a.position,a.normal,a.color,m.geometry.index].map(away),[false,true,true,false]);
  const d=city(),o=d.draw(house());d.later(13000);assert.equal(d.stats.kept,4);assert.equal(d.stats.bytes,4*3600);
  assert.ok(away(o.geometry.attributes.position));
});
test('nothing leaves before its readers are known and done with it',()=>{
  let ready=false;const c=city({closed:true,settled:()=>ready});c.draw(house());c.later(20000);assert.equal(c.stats.kept,0);
  c.store.open();c.later(20000);assert.equal(c.stats.kept,0);ready=true;c.later(20000);assert.equal(c.stats.kept,4);
});
test('a late reader gets the same numbers, and they then stay',async()=>{
  const c=city(),m=c.draw(house()),a=m.geometry.attributes.normal;c.later(13000);await collect();
  assert.deepEqual(a.array,list());assert.equal(c.gl.reads,1);assert.equal(c.stats.wrong,0);
  assert.equal(a.array,a.array);c.later(90000);assert.ok(!away(a));assert.equal(c.gl.reads,1);
});
test('whoever still holds the old list writes to the one in use',()=>{
  const c=city(),m=c.draw(house()),a=m.geometry.attributes.color,mine=a.array;c.later(13000);assert.ok(away(a));
  mine[4]=99;a.needsUpdate=true;gc();assert.equal(a.array,mine);assert.equal(c.gl.reads,0);
});
test('a list shared by two shapes outlives the first one thrown away',async()=>{
  const c=city();let m=c.draw(house());const a=m.geometry.attributes.normal,b=c.sent.get(a);c.later(13000);await collect();
  c.gl.deleteBuffer(b);assert.ok(c.gl.live.has(b));assert.deepEqual(a.array,list());assert.ok(!c.gl.live.has(b));
});
test('when nobody is left the card is freed',async()=>{
  const c=city(),b=(()=>{const m=c.draw(house());return c.sent.get(m.geometry.attributes.normal)})();c.later(13000);c.sent.clear();
  c.gl.deleteBuffer(b);assert.ok(c.gl.live.has(b));await collect();await collect();assert.ok(!c.gl.live.has(b));assert.equal(c.stats.kept,0);
});
test('ground, instances and moving lists are left alone',()=>{
  const c=city(),ground=house(),m=house();declareRole(ground,{ground:'core'});
  m.geometry.setAttribute('normal',new BufferAttribute(list(),3).setUsage(DynamicDrawUsage));m.geometry.setAttribute('color',new InstancedBufferAttribute(list(),3));
  c.draw(ground);c.draw(m);c.later(13000);assert.equal(c.stats.kept,2);assert.ok(!away(ground.geometry.attributes.position));
});
test('a list that sections share waits for the last of them',()=>{
  const done=new Set(),c=city({settled:g=>done.has(g)}),a=c.draw(house()),b=house();b.geometry.setAttribute('normal',a.geometry.attributes.normal);c.draw(b);
  done.add(a.geometry);c.later(13000);assert.ok(away(a.geometry.attributes.color));assert.ok(!away(a.geometry.attributes.normal));
  done.add(b.geometry);c.later(1000);assert.ok(away(a.geometry.attributes.normal));assert.equal(c.gl.reads,0);
});
