import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {sampleRail,chestStock,woolBasket,workingLoom} from '../src/streaming/loom-stock.js';
import {weave} from '../src/streaming/workshop-layout.js';
import {loomWarp,loomWeb,warpBundles,shedRod} from '../src/streaming/loom.js';

const bounds=g=>new Box3().setFromBufferAttribute(g.attributes.position);

test('each loom weight hangs by three cords gathered from six free ends clear of the rod',()=>{
  for(const {knot,ends} of loomWarp(0)){
    const pieces=warpBundles(knot,ends);
    assert.equal(pieces.length,9);
    for(const [i,g] of pieces.entries()){
      g.computeBoundingBox();
      if(i%3===0){
        assert.ok(g.boundingBox.min.y<knot[1]);
        assert.ok(g.parameters.radiusTop>=.004);
      }else{
        assert.ok(g.boundingBox.max.y>.94);
        assert.ok(g.boundingBox.intersectsBox(pieces[i-i%3].boundingBox));
      }
      const p=g.attributes.position;
      for(let j=0;j<p.count;j++){
        const y=p.getY(j),z=p.getZ(j);
        const [y0,z0]=knot.slice(1);
        const d=((.944-y0)*(shedRod.z-z)-(.02-z0)*(shedRod.y-y))/Math.hypot(.944-y0,.02-z0);
        assert.ok(Math.abs(d)>shedRod.radius);
      }
    }
  }
});

test('the loom rod clears every thread and separates the two banks below the web',()=>{
  const banks=new Set();
  for(const {knot:[,y,z],ends} of loomWarp(0))for(const [,u,v] of ends){
    const distance=((u-y)*(shedRod.z-z)-(v-z)*(shedRod.y-y))/Math.hypot(u-y,v-z);
    assert.ok(Math.abs(distance)>shedRod.radius+.0021);
    assert.ok(y<shedRod.y && shedRod.y+shedRod.radius<u);
    banks.add(Math.sign(distance));
  }
  assert.equal(banks.size,2);
});

test('the patterned web has continuous joins, a taut lower edge and a roll over the beam',()=>{
  const edges=new Map();
  let rear=false,crest=false;
  const web=loomWeb(0);
  assert.equal(Object.keys(web).length,3);
  for(const geometry of Object.values(web)){
    assert.equal(geometry.attributes.position,web.crimsonCloth.attributes.position);
    assert.equal(geometry.attributes.color,web.crimsonCloth.attributes.color);
    const p=geometry.toNonIndexed().attributes.position;
    assert.ok(p.count>0 && p.array.every(Number.isFinite));
    const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      if(y<.945)assert.ok(Math.abs(z-.02)<.001);
      if(y>2.67)crest=true;
      if(z<-.06)rear=true;
      const a=key(i),b=key(i%3===2?i-2:i+1);
      const edge=a<b?a+'|'+b:b+'|'+a;
      edges.set(edge,(edges.get(edge)??0)+1);
    }
  }
  assert.ok(rear&&crest);
  for(const [edge,n] of edges){
    if(n===2)continue;
    assert.equal(n,1);
    const [[x,y,z],[u,v,w]]=edge.split('|').map(s=>s.split(',').map(Number));
    // Only the selvages, the unfinished edge and the tucked end are open.
    assert.ok((x===u&&Math.abs(x)>1.129)||(y===v&&(y<.941||(z===w&&Math.hypot(y-2.6,z)<.065&&y<2.55))));
  }
});

test('complete rows of six, seven and six lozenges stay within the woven selvedges',()=>{
  const web=loomWeb(0);
  const {color}=web.crimsonCloth.attributes;
  assert.ok(color.count<13000);
  assert.ok(Math.min(...color.array)>.78&&Math.max(...color.array)>1.1);
  const eyes=[0,0,0];
  const {index,attributes:{uv}}=web.linenSack;
  for(let i=0;i<index.count;i+=6){
    const v=index.getX(i);
    const x=Math.round(112*uv.getX(v)),y=Math.round(83*uv.getY(v));
    if(![23,41,59].includes(y))continue;
    assert.ok(x>4&&x<107);
    eyes[(y-23)/18]++;
  }
  assert.deepEqual(eyes,[12,14,12]);
});

test('the weaving sword hangs by the left post and loose weft passes from the web to a filled basket',()=>{
  const deck=.148,z=-3.16;
  const right=weave.baskets[1];
  const [x,dz,angle,s]=right;
  const {feed,cord,timber:[peg,hook,grip,blade]}=workingLoom(z,deck,right);
  const {reed,bands,coils,loose}=woolBasket();
  const world=g=>g.scale(s,s,s).rotateY(angle).translate(x,deck,z+dz);
  const reach=feed.parameters.path;
  const start=reach.getPoint(0),end=reach.getPoint(1);
  assert.ok(Math.abs(start.z-z-.02)<.003&&Math.abs(start.y-.94)<.008);
  assert.ok(bounds(feed).intersectsBox(bounds(peg)));
  assert.ok(bounds(cord).intersectsBox(bounds(hook)));
  assert.ok(bounds(cord).intersectsBox(bounds(grip)));
  assert.ok(bounds(grip).intersectsBox(bounds(blade)));
  const edge=bounds(reed[0]);
  assert.equal(edge.min.y,0);
  assert.ok(bounds(loose).intersectsBox(bounds(coils[0])));
  for(const g of [...reed,...bands,...coils,loose]){
    const {min,max}=bounds(g);
    assert.ok(min.x>=-.329&&max.x<=.329&&min.z>=-.2415&&max.z<=.2415);
    assert.ok(min.y>=0&&max.y*s<.55);
  }
  assert.ok(coils.some(g=>bounds(world(g)).containsPoint(end)));
  assert.ok(Math.abs(bounds(world(reed[0])).min.y-deck)<1e-6);
});

test('dyed samples clear the back wall and both bolts bear on the cedar chest',()=>{
  const {timber,long,short,fringe,madder,saffron}=sampleRail(0);
  for(const [cloth,hem] of [[long,madder],[short,saffron]]){
    assert.equal(cloth.attributes.position,hem.attributes.position);
    assert.equal(cloth.attributes.normal,hem.attributes.normal);
    const cells=new Set();
    for(const panel of [cloth,hem])for(let i=0;i<panel.index.count;i+=6){
      const corner=panel.index.getX(i);
      assert.ok(!cells.has(corner));
      cells.add(corner);
    }
    assert.equal(cells.size,26*30);
  }
  const rail=bounds(timber[0]);
  for(const side of timber.slice(1)){
    assert.ok(rail.intersectsBox(bounds(side)));
    assert.ok(Math.abs(bounds(side).min.z)<1e-6);
  }
  for(const g of [long,short,...fringe]){
    const {min,max}=bounds(g);
    assert.ok(min.z>0&&min.y>1.29&&min.x>1.9&&max.x<3.4);
  }
  for(const cloth of [long,short])assert.ok(rail.intersectsBox(bounds(cloth)));
  for(const yarn of fringe)assert.ok(bounds(long).intersectsBox(bounds(yarn)));
  const {linen,rolls,ties}=chestStock();
  for(const [i,g] of rolls.entries()){
    const box=bounds(g);
    assert.ok(box.min.y>=0&&box.min.y<=.01);
    assert.ok(box.min.x>-.51&&box.max.x<.51&&box.min.z>-.28&&box.max.z<.28);
    for(const tie of ties.slice(i*2,i*2+2))assert.ok(box.intersectsBox(bounds(tie)));
  }
  assert.ok(bounds(linen[0]).min.y>-.54);
  assert.ok(bounds(linen[0]).max.z>.28);
});
