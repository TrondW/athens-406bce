import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {garlandStall,garlandTable,flowerDisplay,flowerVessels,flowerRims,agoraUrnSprays} from '../src/living/garland-stall.js';
import {buildFestival} from '../src/living/festival.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {cameras} from '../tools/city-views.mjs';

const {x,z,w,d,h}=garlandTable;
// Sloping road near Thaleia. Keep the common work surface level.
const floor=(a,b)=>55.229-.004*(a-x)+.007*(b-z),top=floor(x,z)+h;
const world=new AthensCollisionWorld(),g=garlandStall(floor,world);
const p=g.attributes.position;
const indices=part=>{
  const [offset,count]=g.userData.ranges[part];
  return g.index.array.subarray(offset,offset+count);
};
function span(part,attribute){
  let min=Infinity,max=-Infinity;
  for(const i of indices(part)){
    const h=attribute(i);
    min=Math.min(min,h);
    max=Math.max(max,h);
  }
  return [min,max];
}
const near=(a,b,e=.00002)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);

test('the civic urns have a soil surface and each flower stem enters it inside the rim',()=>{
  const sprays=agoraUrnSprays(),p=sprays.attributes.position;
  assert.ok(sprays.index.count/3<2200);
  for(const attr of Object.values(sprays.attributes))assert.ok(attr.array.every(Number.isFinite));
  const shoots=[];
  for(const [name,[offset,count]] of Object.entries(sprays.userData.ranges)){
    let base=Infinity,top=-Infinity,radius=0;
    for(const i of sprays.index.array.subarray(offset,offset+count)){
      const h=p.getY(i);
      base=Math.min(base,h);
      top=Math.max(top,h);
      if(h<.94)radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)));
    }
    if(name==='soil'){
      near(base,.902);
      near(top,.902);
      assert.ok(radius>.34&&radius<.37);
    }else{
      assert.ok(base<.89&&top>1.23&&top<1.78);
      assert.ok(radius<.34);
      shoots.push(top);
    }
  }
  assert.equal(shoots.length,20);
  assert.ok(Math.max(...shoots)-Math.min(...shoots)>.18);
});

test('each secondary flower bunch enters its vessel and the wreaths leave the eave lamp clear',()=>{
  assert.equal(flowerVessels.length,13);
  for(const index of [0,1]){
    const display=flowerDisplay(index),p=display.attributes.position;
    assert.ok(display.index.count/3<18000);
    for(const attr of Object.values(display.attributes))assert.ok(attr.array.every(Number.isFinite));
    const range=name=>{
      const [offset,count]=display.userData.ranges[name];
      return display.index.array.subarray(offset,offset+count);
    };
    for(const [i,{x,y,z,kind,sc}] of flowerVessels.entries()){
      let bottom=Infinity,highest=-Infinity;
      const rim=y+flowerRims[kind]*sc;
      for(const j of range('vessel-'+i)){
        const v=p.getY(j)-rim;
        if(v<0)assert.ok(Math.hypot(p.getX(j)-x,p.getZ(j)-z)<sc*(kind==='painted' ? .08 : .20));
        bottom=Math.min(bottom,v);
        highest=Math.max(highest,v);
      }
      near(bottom,-.04,.002);
      assert.ok(highest>.14&&highest<.4);
    }
    const ties=new Set();
    for(const j of range('eaves')){
      assert.ok(Math.abs(p.getX(j)-1.1)>.25);
      if(p.getY(j)>2.59)ties.add(p.getX(j).toFixed(1));
    }
    assert.equal(ties.size,4);
  }
});
function raycast(part){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',p);
  geo.setIndex(new T.BufferAttribute(indices(part),1));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,3);
  return (a,b)=>{
    ray.ray.origin.set(a,top+1,b);
    return ray.intersectObject(mesh).map(hit=>hit.point.y);
  };
}

test('the plank tops meet both rails and all four feet extend through the road',()=>{
  const boardAt=raycast('boards'),legsAt=raycast('trestle');
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const a=x+w*.41*sx+.017,b=z+d*.41*sz;
    const plank=boardAt(a,b),rail=legsAt(a,b);
    near(plank[0],top);
    near(plank.at(-1),rail[0]);
    near(rail.at(-1),floor(a,b)-.072,.00025);
  }
  for(const side of [-1,1])for(const u of [-.36,-.19,0,.19,.36]){
    const a=x+w*u,b=z+side*d*.41;
    const board=boardAt(a,b),apron=legsAt(a,b);
    near(board.at(-1),apron[0]);
    near(apron.at(-1),top-.192);
  }
  for(const part of ['basket','vessel','work']){
    const [low]=span(part,i=>p.getY(i));
    near(low,top,.0002);
    let contacts=0;
    // Independent vertical support under the foot, hoop or spool.
    for(const i of new Set(indices(part))){
      if(Math.abs(p.getY(i)-top)>.00025)continue;
      const hit=boardAt(p.getX(i),p.getZ(i));
      if(hit.length&&Math.abs(hit[0]-top)<.00004)contacts++;
    }
    assert.ok(contacts>=2,part+' has no supporting surface');
  }
  const [gap]=span('floor',i=>p.getY(i)-floor(p.getX(i),p.getZ(i)));
  assert.ok(gap<0&&gap>-.005);
});

test('the garland stand blocks both sides of the table without closing the inspection route',()=>{
  const obstacle=(a,b)=>world.resolveCapsule(a,b,floor(a,b)).hitTag;
  assert.equal(obstacle(x,z),'market');
  assert.equal(obstacle(-359.72,-471.69),'market');
  for(const a of [-358.5,-356.84])assert.equal(obstacle(a,-473.7),'rehearsal:post');
  for(const name of ['flowers','thaleia','trader','bazaar'])assert.equal(obstacle(...cameras[name]),null);
  for(let a=x-.9;a<x+.9;a+=.04)assert.equal(obstacle(a,z-1.2),null);
});

test('the garland display shares one reproducible indexed batch with no degenerate faces',()=>{
  const stall=buildFestival(floor,{addCylinder(){}}).group.children.filter(m=>m.name==='Agora:garland-stall');
  assert.equal(stall.length,1);
  assert.equal(stall[0].geometry.groups.length,0);
  assert.ok(g.index.count/3<91060&&p.count<80000);
  assert.deepEqual(stall[0].geometry.index.array,g.index.array);
  for(const [key,a] of Object.entries(g.attributes)){
    assert.ok(a.array.every(Number.isFinite));
    assert.deepEqual(stall[0].geometry.attributes[key].array,a.array);
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(p,g.index.getX(i));
    b.fromBufferAttribute(p,g.index.getX(i+1)).sub(a);
    c.fromBufferAttribute(p,g.index.getX(i+2)).sub(a);
    assert.ok(b.cross(c).lengthSq()>4e-20,'degenerate face '+i);
  }
  for(const name of ['trestle','posts','wool','boards'])near(span(name,i=>g.attributes.uv.getY(i))[1],0);
  for(const name of ['basket','vessel','overhead'])assert.ok(span(name,i=>g.attributes.uv.getY(i))[1]>0);
});
