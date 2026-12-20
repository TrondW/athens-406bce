import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {shopAwning} from '../src/streaming/shop-awning.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';

const shops=HERO_ENTERABLE_BUILDINGS.filter(s=>['bakery','tavern','pottery_workshop','olive_press'].includes(s.archetype));
const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' vs '+b);

test('the woven canopy is a continuous cloth that wraps both cedar rails without passing through them',()=>{
  assert.equal(shops.length,4);
  for(const spec of shops){
    const {cloth,wood}=shopAwning(spec);
    const {position:p,normal:n,uv}=cloth.attributes;
    const {widthSegments:cols,heightSegments:rows}=cloth.parameters;
    assert.ok(cloth.index.count/3<2700);
    const leading=box(wood[0]).getCenter(new Vector3()),rear=box(wood[1]).getCenter(new Vector3());
    for(let i=0;i<=cols;i++){
      const closest=[Infinity,Infinity];
      for(let j=0;j<=rows;j++){
        const k=j*(cols+1)+i;
        if(j>0)assert.ok(uv.getY(k)<uv.getY(k-cols-1));
        near(uv.getX(k),uv.getX(i));
        near(Math.hypot(n.getX(k),n.getY(k),n.getZ(k)),1);
        for(const [index,c] of [[0,leading],[1,rear]]){
          const gap=Math.hypot(p.getY(k)-c.y,p.getZ(k)-c.z)-wood[index].parameters.radiusTop;
          closest[index]=Math.min(closest[index],gap);
        }
      }
      assert.ok(closest.every(d=>d>=0&&d<.004),spec.id+' pole gaps '+closest);
    }
  }
});

test('masonry holds both braces, and each sign is fastened to its beam overhead',()=>{
  const reliefs=new Set();
  for(const spec of shops){
    const {wood,iron,sign,rope}=shopAwning(spec);
    const [beam,back,...braces]=wood.map(box);
    for(const [i,brace] of braces.entries()){
      const plate=box(iron[5*i]);
      assert.ok(plate.min.z<=0&&plate.intersectsBox(brace)&&brace.intersectsBox(beam));
      const windowCentre=(spec.w/2+1.04)/2;
      assert.ok(Math.max(Math.abs(plate.min.x),Math.abs(plate.max.x))<windowCentre-.53);
      assert.ok(Math.min(Math.abs(plate.min.x),Math.abs(plate.max.x))>1.7);
      assert.ok(box(iron[5*i+3]).intersectsBox(back));
    }
    for(const tie of rope)assert.ok(box(tie).intersectsBox(beam)||box(tie).intersectsBox(back));
    const [bottom,top]=sign.wood.map(box);
    near(bottom.max.y,top.min.y);
    assert.ok(bottom.min.y>2.3);
    for(const i of [0,2]){
      const strap=box(sign.iron[i]),eye=box(sign.iron[i+1]);
      assert.ok(eye.intersectsBox(beam)&&eye.intersectsBox(strap));
      for(const plank of [bottom,top])assert.ok(strap.intersectsBox(plank));
      for(const j of [i,i+1])assert.ok(box(sign.bronze[j]).intersectsBox(strap));
    }
    for(const relief of sign.bronze.slice(4)){
      assert.ok(box(relief).intersectsBox(bottom)||box(relief).intersectsBox(top));
    }
    reliefs.add(sign.bronze.length);
  }
  assert.equal(reliefs.size,shops.length);
});
