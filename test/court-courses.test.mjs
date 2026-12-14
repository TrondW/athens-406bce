import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {courtBlock,courtSlab} from '../src/city/court-courses.js';
import {CART_ROUTES, HALF_TRACK, cartOffset} from '../src/city/cart-routes.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';

test('the running bond holds the same four millimetre joint between unequal cuts',()=>{
  const widths=new Set(), depths=new Set();
  for(let row=0;row<57;row++){
    for(let col=-16;col<=18;col++){
      const a=courtBlock(row,col),right=courtBlock(row,col+1),next=courtBlock(row+1,col);
      assert.deepEqual(courtBlock(row,col),a);
      const across=right.x-a.x-(a.width+right.width)/2;
      const down=a.z-next.z-(a.depth+next.depth)/2;
      assert.ok(Math.abs(across-.004)<1e-12 && Math.abs(down-.004)<1e-12);
      assert.ok(a.width>=1.75 && a.width<=3.04 && a.depth>=1.47 && a.depth<=2.12);
      const adjacentSeam=next.x-next.width/2;
      const distance=Math.min(Math.abs(adjacentSeam-(a.x-a.width/2)),Math.abs(adjacentSeam-(a.x+a.width/2)));
      assert.ok(distance>.075,'vertical joints line up in consecutive courses');
      widths.add(Math.round(a.width*100));
      depths.add(Math.round(a.depth*100));
    }
  }
  assert.ok(widths.size>60 && depths.size>10);
});
test('the top, bevel, sides and underside form an outward-facing closed slab',()=>{
  const geo=courtSlab();
  const {position,normal,uv}=geo.attributes;
  const idx=geo.index.array;
  assert.ok(idx.length<=3*108);
  assert.equal(uv.count,position.count);
  assert.equal(normal.count,position.count);
  const directed=new Set();
  const read=i=>new Vector3().fromBufferAttribute(position,i);
  const highest=Array.from({length:position.count},(_,i)=>read(i).y);
  assert.ok(Math.abs(Math.max(...highest)-.39)<1e-6);
  for(let i=0;i<idx.length;i+=3){
    const [a,b,c]=idx.slice(i,i+3);
    const dir=read(b).sub(read(a)).cross(read(c).sub(read(a)));
    assert.ok(dir.dot(read(a))>0,'inverted or degenerate triangle '+i/3);
    for(const [from,to] of [[a,b],[b,c],[c,a]]){
      const key=from+'-'+to;
      assert.ok(!directed.has(key));
      directed.add(key);
    }
  }
  for(const edge of directed)assert.ok(directed.has(edge.split('-').reverse().join('-')));
});

test('wheel wear is under the simulated wheels on all routes and absent on footpaths',()=>{
  for(const {roadId,lane} of CART_ROUTES){
    const road=ANCIENT_ROADS.find(r=>r.id===roadId);
    assert.ok(road);
    assert.ok(lane+HALF_TRACK<road.width/2);
    const left=cartOffset(road,.06),right=cartOffset(road,.94);
    for(const side of [-1,1]){
      const fraction=.5+(lane+side*HALF_TRACK)/road.width;
      const offset=left*(1-fraction)+right*fraction;
      assert.ok(Math.abs(offset-side*HALF_TRACK)<1e-6);
    }
  }
  for(const road of [null,...ANCIENT_ROADS.filter(r=>!CART_ROUTES.some(t=>t.roadId===r.id))]){
    const left=cartOffset(road,0),right=cartOffset(road,1);
    assert.ok(left===right&&left>HALF_TRACK+.5);
  }
});
