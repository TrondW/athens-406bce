import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {grapeTrellis} from '../src/arch/grape-trellis.js';
import {tavernGrapes} from '../src/arch/tavern-grapes.js';

const fruit=tavernGrapes();
const {position,normal,color}=fruit.attributes;
// Identify the independent tube and fruit shells from the indexed mesh.
const graph=Array.from({length:position.count},()=>[]);
for(let i=0;i<fruit.index.count;i++){
  const a=fruit.index.getX(i),b=fruit.index.getX(i%3===2?i-2:i+1);
  graph[a].push(b);
  graph[b].push(a);
}
const seen=new Set(),shells=[];
for(let i=0;i<graph.length;i++)if(!seen.has(i)){
  const ids=new Set([i]);
  for(const id of ids){
    seen.add(id);
    for(const next of graph[id])ids.add(next);
  }
  shells.push([...ids].sort((a,b)=>a-b).map(k=>new Vector3().fromBufferAttribute(position,k)));
}
const stems=shells.filter(p=>p.length>12);
const center=points=>points.reduce((p,v)=>p.add(v),new Vector3()).divideScalar(points.length);

test('five tavern stalks meet live vine nodes and hang clear of the timber',()=>{
  const {frame,foliage}=grapeTrellis();
  const leaves=foliage.attributes.position,wood=frame.attributes.position;
  assert.equal(stems.length,5);
  const q=new Vector3();
  for(const stem of stems){
    const root=center(stem.slice(0,4));
    let petiole=Infinity,cane=Infinity;
    for(let i=1;i<leaves.count;i+=9)petiole=Math.min(petiole,root.distanceTo(q.fromBufferAttribute(leaves,i)));
    for(let i=0;i<wood.count;i++)cane=Math.min(cane,root.distanceTo(q.fromBufferAttribute(wood,i)));
    assert.ok(petiole<.0001&&cane<.019);
    for(const p of stem)if(p.y>=3.24&&p.y<=3.36)
      assert.ok(Math.abs(p.x-.8*Math.round(p.x/.8))>.05);
  }
});

test('every berry sits on a fork and the complete deterministic canopy fruit fits one small draw',()=>{
  const berries=shells.filter(p=>p.length===12),forks=shells.filter(p=>p.length===8);
  assert.ok(berries.length>=95&&berries.length===forks.length);
  const nodes=stems.flatMap(stem=>Array.from({length:stem.length/5},(_,i)=>center(stem.slice(5*i,5*i+4))));
  for(const [i,fork] of forks.entries()){
    const base=center(fork.slice(0,3)),tip=center(fork.slice(4,7));
    assert.ok(nodes.some(node=>node.distanceTo(base)<1e-5));
    const box=new Box3().setFromPoints(berries[i]);
    assert.ok(box.getCenter(new Vector3()).distanceTo(tip)<1e-5);
    assert.ok(box.min.y>2.75&&box.max.y<3.23);
  }
  assert.ok(fruit.index.count/3<=3000&&fruit.groups.length===0);
  assert.equal(color.count,position.count);
  assert.ok(new Set(color.array).size>100);
  assert.ok(normal.array.every(Number.isFinite));
  assert.deepEqual(position.array,tavernGrapes().attributes.position.array);
});
