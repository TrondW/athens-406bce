import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {floristShade,floristShelves,flowerContainer,floristBasket,floorBasket,tiedSack,brokenReeds,clayFragment} from '../src/city/flower-dressing.js';
import {flowerVessels,flowerRims} from '../src/living/garland-stall.js';
import {mulberry32} from '../src/core/rng.js';

function vertices(g){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
  const p=g.attributes.position;
  return Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
}

test('the florist has a clear mouth and a substrate below the rim of each vessel on all three shelves',()=>{
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const shelf=new T.Mesh(floristShelves(),mat),boxes=[];
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const {x,y,z,sc,kind} of flowerVessels){
    const g=flowerContainer(kind);
    vertices(g);
    assert.equal(g.attributes.color.count,g.attributes.position.count);
    g.scale(sc,sc,sc).rotateY(.28*x-.34*z).translate(x,y,z);
    g.computeBoundingBox();
    for(const b of boxes)assert.ok(!b.intersectsBox(g.boundingBox));
    boxes.push(g.boundingBox);
    const rim=y+flowerRims[kind]*sc;
    assert.ok(Math.abs(g.boundingBox.max.y-rim)<.0042);
    ray.ray.origin.set(x+.009,3,z+.007);
    const bed=ray.intersectObject(new T.Mesh(g,mat))[0].point.y;
    assert.ok(bed>rim-.04&&bed<rim-.013,'flowers sink into the opening');
    assert.ok(Math.abs(g.boundingBox.min.y-ray.intersectObject(shelf)[0].point.y)<.0001);
  }
});

test('a draped florist shade rides just over each rail and folds down at the open edge',()=>{
  const cloth=floristShade(),points=vertices(cloth);
  for(const x of [-1.9,1.9])for(const [z,y] of [[-1.2,3.06],[1.2,2.66]]){
    assert.ok(points.some(([u,v,w])=>Math.hypot(u-x,w-z)<.0001&&v>y&&v<y+.005));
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

test('market and cart sacks carry shaded pleats and darker twine through both layouts',()=>{
  const g=tiedSack(true),{position:p,color}=g.attributes;
  assert.equal(color.count,p.count);
  assert.deepEqual(g.toNonIndexed().attributes.color.array,tiedSack().attributes.color.array);
  const foot=[],belly=[],cord=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),k=color.getX(i);
    if(y===0)foot.push(k);
    if(y>.21&&y<.23)belly.push(k);
    if(color.getZ(i)<k*.6)cord.push(y);
  }
  const mean=a=>a.reduce((total,x)=>total+x,0)/a.length;
  assert.ok(mean(foot)<mean(belly)*.8);
  assert.ok(Math.max(...belly)-Math.min(...belly)>.22);
  assert.ok(cord.length>100&&cord.every(y=>y>.50&&y<.53));
});

test('a fallen basket rests on foot and rim with its spill in front of the actual opening',()=>{
  const x=-364,z=-476,ground=(u,v)=>55+.035*(u-x)-.057*(v-z);
  const gap=([u,y,v])=>y-ground(u,v);
  for(const [ry,figs] of [[-.43,false],[1.65,true],[-.88,true]]){
    const {basket,crop}=floorBasket({x,z,ry,figs,tipped:true},ground,mulberry32(73));
    const d=([u,y,v])=>(u-x)*Math.cos(ry)-(v-z)*Math.sin(ry);
    const shell=vertices(basket),fruit=vertices(crop);
    assert.ok(Math.min(...shell.map(gap))>-.002);
    assert.ok(Math.min(...shell.filter(p=>d(p)<.12).map(gap))<.003);
    assert.ok(Math.min(...shell.filter(p=>d(p)>.29).map(gap))<.003);
    assert.ok(Math.min(...fruit.map(d))>Math.max(...shell.map(d)));
    for(let i=0;i<9;i++){
      const points=fruit.slice(i*fruit.length/9,(i+1)*fruit.length/9);
      const contact=Math.min(...points.map(gap));
      assert.ok(contact>-.0025&&contact<.001);
    }
    const upright=floorBasket({x,z,ry,figs,tipped:false},ground,mulberry32(73));
    const base=vertices(upright.basket).map(gap);
    assert.ok(Math.min(...base)>-.002&&base.filter(v=>v<.001).length>=32);
  }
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
