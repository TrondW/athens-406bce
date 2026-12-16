import test from 'node:test';
import assert from 'node:assert/strict';
import {floristShade,floristBasket,tiedSack,brokenReeds,clayFragment} from '../src/city/flower-dressing.js';

function vertices(g){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
  const p=g.attributes.position;
  return Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
}

test('a draped florist shade rides just over each rail and folds down at the open edge',()=>{
  const cloth=floristShade(),points=vertices(cloth);
  for(const x of [-1.9,1.9])for(const [z,y] of [[-1.2,3.05],[1.2,2.65]]){
    assert.ok(points.some(([u,v,w])=>Math.hypot(u-x,w-z)<.0001&&v>=y&&v<y+.004));
  }
  const center=points.find(([x,y,z])=>Math.hypot(x,z)<.0001);
  assert.ok(center[1]>2.52&&center[1]<2.70);
  const edge=points.filter(([x])=>x>2);
  assert.ok(edge.length>25&&edge.some(([x,y])=>y<2.51));
  assert.ok(cloth.index.count/3<3200);
});

test('both fruit baskets enclose their packed crop and the slumped sack bears on a broad foot',()=>{
  for(const kind of ['olive','pomegranate']){
    const {basket,crop}=floristBasket(kind);
    const vessel=vertices(basket),fruit=vertices(crop);
    assert.ok(vessel.filter(([x,y,z])=>y===0&&Math.hypot(x,z)>.15).length>=24);
    assert.ok(fruit.every(([x,y,z])=>y>.15&&Math.hypot(x,z)<.208));
    assert.ok(fruit.some(([x,y])=>y>.27));
    assert.ok(fruit.some(([x,y])=>y<.20));
  }
  const sack=vertices(tiedSack());
  assert.ok(sack.every(([x,y])=>y>=0));
  assert.ok(sack.filter(([x,y,z])=>y===0&&Math.hypot(x,z)>.17).length>24);
  assert.ok(sack.some(([x,y])=>y>.60));
});

test('the trader’s loose reeds and curved sherds follow sloping ground without new random draws',()=>{
  const x=-358,z=-468,ground=(u,v)=>55+.04*(u-x)-.07*(v-z);
  for(let i=0;i<9;i++){
    const args=[x,z,ground,i/9,(i*7%9)/9,i*.33];
    for(const generate of [brokenReeds,clayFragment]){
      const g=generate(...args),points=vertices(g);
      assert.deepEqual(g.attributes.position.array,generate(...args).attributes.position.array);
      const clearance=points.map(([u,y,v])=>y-ground(u,v));
      assert.ok(Math.min(...clearance)>=-.0005);
      assert.ok(Math.min(...clearance)<.0012);
      assert.ok(Math.max(...clearance)<.018);
      assert.ok(points.every(([u,y,v])=>Math.hypot(u-x,v-z)<.15));
      assert.ok(points.length<=180);
    }
  }
});
