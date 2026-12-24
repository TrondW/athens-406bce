import test from 'node:test';
import assert from 'node:assert/strict';
import {junction,corner,local} from '../tools/museum31.js';
import {Vector3} from 'three';
test('Weiler north baseline and withheld south checks in local metres',()=>{
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 assert.ok(dist(local([708,50]),[68.689,0])<.01);
 for(const [p,x,y] of [[[358,188],17,141],[[721,148],562,81]]){
  const k=8*Math.hypot(546,62);
  assert.ok(dist(local(p),[(546*x-62*y)/k,(62*x+546*y)/k])<.91);
 }
 assert.ok(dist(junction().origin,[-56.894,53.251])<.001);
});
test('Shared turn has full perpendicular width on both arms and upward winding',()=>{
 for(const w of [3.5,4,4.5])for(const g of [0,.04,.08]){
  const {positions,indices,stations}=junction(w,g);
  const v=i=>new Vector3().fromArray(positions,3*i);
  assert.equal(indices.length,84);
  for(let k=0;k<indices.length;k+=3){
   const [a,b,c]=indices.slice(k,k+3).map(v);
   const n=b.sub(a).cross(c.sub(a));
   assert.ok(n.y>1);
   const i=Math.floor(k/6),p=stations[i],q=stations[i+1];
   const d=new Vector3(q.x-p.x,0,q.z-p.z).normalize();
   assert.ok(Math.abs(-n.dot(d)/n.y-([4,7,10,13].includes(i)?g:0))<1e-9);
   assert.ok(Math.abs(n.x*d.z-n.z*d.x)<1e-9);
   assert.ok(Math.abs(n.dot(new Vector3(p.x,p.climb*g,p.z).sub(a)))<1e-9);
  }
  for(let i=0;i<stations.length-1;i++){
   const {x,z}=stations[i],b=stations[i+1],normal=new Vector3(b.z-z,0,x-b.x).normalize();
   for(const j of [i,i+1]){
    const width=v(2*j+1).sub(v(2*j)).dot(normal);
    assert.ok(Math.abs(width-(i<corner?w:4))<1e-8);
   }
  }
  assert.equal(v(6).y,0);
  assert.ok(Math.abs(v(28).y-38.194*g)<.001);
 }
 assert.throws(()=>junction(5));assert.throws(()=>junction(4,-.1));
});
