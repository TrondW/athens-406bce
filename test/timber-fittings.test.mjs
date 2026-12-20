import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Box3,Vector3} from 'three';
import {banquette,cedarChest,dryingFrame,squareStool,threeLegTable,wallShelves} from '../src/streaming/timber-fittings.js';
import {workCloth} from '../src/streaming/work-cloth.js';
import {thrownVessel} from '../src/streaming/attic-ware.js';
import {sideTable,sideTableParts} from '../src/streaming/andron.js';
import {press,atelier,tavern} from '../src/streaming/workshop-layout.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);
const span=g=>new Box3().setFromBufferAttribute(g.attributes.position);
const flatEnds=(g,min,max)=>{
  close(span(g).min.y,min);
  close(span(g).max.y,max);
  const p=g.attributes.position;
  for(const y of [min,max]){
    const plane=new Box3();
    for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-y)<1e-6)plane.expandByPoint(new Vector3().fromBufferAttribute(p,i));
    const size=plane.getSize(new Vector3());
    assert.ok(size.x>.025&&size.z>.025);
  }
};

test('adjacent tabletops keep distinct grain charts and cut ends have texture area',()=>{
  const {wood}=threeLegTable(1.08,.53,.76);
  const origins=new Set();
  for(const plank of wood){
    const {uv}=plank.attributes;
    origins.add(uv.getX(0));
    for(let i=0;i<uv.count;i+=3){
      const u=uv.getX(i),v=uv.getY(i);
      assert.ok(u<-2);
      const det=(uv.getX(i+1)-u)*(uv.getY(i+2)-v)-(uv.getY(i+1)-v)*(uv.getX(i+2)-u);
      assert.ok(Math.abs(det)>1e-9);
    }
  }
  assert.equal(origins.size,wood.length);
  const {stone}=banquette(4.84);
  for(const g of stone)assert.ok(g.attributes.uv.array.every(v=>v>=0));
});

test('the table legs rest on flat feet and support all three boards through the apron',()=>{
  const bench=tavern.tables.find(t=>t.kind==='bench');
  for(const [,,w,d,h] of [press.table,atelier.table,[0,0,bench.tw,bench.td,bench.tTopY]]){
    const {wood,dark:[apron,...legs]}=threeLegTable(w,d,h);
    for(const plank of wood){
      close(span(plank).max.y,h);
      close(span(plank).min.y,span(apron).max.y);
    }
    assert.equal(legs.length,3);
    for(const leg of legs)flatEnds(leg,0,span(apron).min.y);
  }
});

test('stool legs reach the underside of the seat and both side rails meet their mortises',()=>{
  for(const h of [.406,.46]){
    const {wood:[seat],dark}=squareStool(h);
    close(span(seat).max.y,h);
    for(const j of [0,3])for(const leg of dark.slice(j,j+2)){
      flatEnds(leg,0,span(seat).min.y);
      assert.ok(span(leg).intersectsBox(span(dark[j+2])));
    }
  }
});

test('the tavern seat supports the cushions and throw with the hem clear of masonry',()=>{
  const {stone,wood,dark,pillows,throwEdge,height}=banquette(4.84);
  const [plinth,base,...ends]=stone.map(span);
  close(plinth.min.y,0);
  close(plinth.max.y,base.min.y);
  for(const end of ends){
    close(end.min.y,base.max.y);
    close(end.max.y,height+.19);
  }
  for(const i of [0,2]){
    const seat=span(wood[i]);
    close(seat.min.y,base.max.y);
    close(seat.max.y,pillows.y);
    close(seat.min.z,ends[0].max.z);
    close(seat.max.z,ends[1].min.z);
    for(const pin of dark.slice(3*i/2,3*i/2+3))assert.ok(span(pin).intersectsBox(span(wood[i+1])));
  }
  close(throwEdge.x,span(wood[0]).min.x);
  const g=workCloth(.69,.566,.354,76).rotateY(throwEdge.ry).translate(throwEdge.x,height,throwEdge.z);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<height)assert.ok(p.getX(i)<throwEdge.x);
    else assert.ok(p.getY(i)-height<.015&&p.getX(i)<span(wood[1]).min.x);
  }
  assert.ok(span(g).min.y>plinth.max.y);
});

test('all fourteen drying slats rest on both rails and clear the posts',()=>{
  const {posts,rails,slats}=dryingFrame();
  assert.equal(slats.length,14);
  for(let i=0;i<2;i++){
    const ledges=rails.slice(i*2,i*2+2).map(span);
    for(const rail of ledges)assert.equal(posts.filter(p=>rail.intersectsBox(span(p))).length,2);
    for(const slat of slats.slice(i*7,i*7+7)){
      const b=span(slat);
      close(b.max.y,i?.67:.13);
      for(const rail of ledges){
        close(b.min.y,rail.max.y);
        assert.ok(b.min.z<rail.min.z&&rail.max.z<b.max.z);
      }
      for(const post of posts)assert.ok(!b.intersectsBox(span(post)));
    }
  }
});

test('all four wall racks rest on their feet and leave the tall amphorae clear of corbels',()=>{
  for(const [w,decks,jars] of [
    [4.35,[1.45,2.15,2.82],[[-1.74,2.15,.56]]],
    [5.2,[1.65,2.38],[[-2.24,1.65,.58],[-1.74,1.65,.52],[1.96,1.65,.56]]],
    [1.98,[1.45,2.12,2.74],[[.24,2.12,.5]]],
    [3.62,[1.58],[]],
  ]){
    const {wood,dark}=wallShelves(w,decks);
    const n=w>4?4:3;
    for(const [i,top] of decks.entries()){
      const shelf=span(wood[i]);
      close(shelf.max.y,top);
      for(let j=0;j<n;j++){
        const post=dark[2*(i*n+j)],corbel=dark[2*(i*n+j)+1];
        flatEnds(post,i?decks[i-1]:0,shelf.min.y);
        close(span(post).max.z,span(corbel).min.z);
        close(span(corbel).max.y,shelf.min.y);
        assert.ok(span(corbel).max.z<shelf.max.z);
      }
    }
    for(const [x,y,h] of jars){
      const vessel=span(thrownVessel('amphora',h/.62).translate(x,y,.22));
      for(const support of dark)assert.ok(!span(support).intersectsBox(vessel));
    }
  }
});

test('chest lids carry jars at the full height and the clasp reaches the upper rail',()=>{
  for(const [w,h,d] of [[.96,.54,.52],[.92,.52,.48],[.96,.54,.50]]){
    const {wood:[panels],dark:[lid,...frame],bronze:[plate,strap,pin]}=cedarChest(w,h,d);
    close(span(lid).max.y,h);
    close(span(panels).max.y,span(lid).min.y);
    for(const post of frame.slice(0,4)){
      flatEnds(post,0,span(lid).min.y);
      assert.ok(span(post).intersectsBox(span(panels)));
    }
    assert.ok(span(frame.at(-1)).intersectsBox(span(plate)));
    assert.ok(span(strap).intersectsBox(span(plate))&&span(strap).intersectsBox(span(lid)));
    assert.ok(span(pin).intersectsBox(span(strap)));
  }
});

test('three rolls nest on their tabletop beside the fitted casket and tablet or hand mirror',()=>{
  for(const rehearsal of [true,false]){
    const {deck,legs,rods,rolls,cedar,bronze,dark}=sideTableParts(rehearsal);
    const top=span(deck);
    close(top.max.y,sideTable.height);
    for(const leg of legs)flatEnds(leg,0,top.min.y);
    const [a,b,c]=rolls.map(span);
    const xy=box=>box.getCenter(new Vector3()).setZ(0);
    close(a.min.y,top.max.y);
    close(b.min.y,top.max.y);
    close(a.max.x,b.min.x);
    close(xy(c).distanceTo(xy(a)),a.max.y-a.min.y);
    close(xy(c).distanceTo(xy(b)),a.max.y-a.min.y);
    for(const g of [...rods,...rolls,...cedar,...bronze,...dark]){
      const box=span(g);
      assert.ok(box.min.x>top.min.x&&box.max.x<top.max.x&&box.min.z>top.min.z&&box.max.z<top.max.z);
      assert.ok(box.min.y>top.max.y-.00001);
    }
    close(span(cedar[0]).min.y,top.max.y);
    if(rehearsal){
      close(span(cedar[2]).min.y,top.max.y);
      close(span(cedar[2]).max.y,span(dark[0]).min.y);
      close(span(bronze.at(-1)).min.y,span(dark[0]).max.y);
    }else{
      close(span(bronze.at(-3)).min.y,top.max.y);
      assert.ok(span(bronze.at(-3)).intersectsBox(span(bronze.at(-1))));
    }
  }
});
