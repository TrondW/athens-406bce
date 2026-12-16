import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {southStoaPlan,southStoaBase} from '../src/arch/south-stoa.js';
import {buildSouthStoa} from '../src/world/athens_monuments.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';

const site=MONUMENTS_406BCE.south_stoa_i,p=southStoaPlan(site);
const world=new AthensCollisionWorld();
let hall,walk;
const at=(x,z,y=p.floor)=>hall.localToWorld(new T.Vector3(x,y,z));
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);
const obstacle=(x,z)=>{
  const q=at(x,z);
  return world.resolveCapsule(q.x,q.z,q.y).hitTag;
};

before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    hall=buildSouthStoa();
    hall.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
  }finally{
    for(const [key,value] of Object.entries({fetch,document,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('the 45 Doric and 22 inner supports bear on the platform and leave both aisles open',()=>{
  near(hall.position.y,southStoaBase(site,heightAt));
  const m=new T.Matrix4();
  const inner=hall.getObjectByName('South Stoa I:interior-columns');
  const outer=hall.getObjectByName('South Stoa I:exterior-columns');
  assert.equal(inner.count,22);
  assert.equal(outer.count,45);
  near(p.inner.xs[1]-p.inner.xs[0],3.49);
  near(p.columns[1][0]-p.columns[0][0],1.745);
  assert.ok(p.inner.height>p.exterior.height);
  for(const row of [inner,outer]){
    let last;
    row.geometry.computeBoundingBox();
    near(row.geometry.boundingBox.min.y,0);
    near(row.geometry.boundingBox.max.y,row===inner?p.inner.height:p.exterior.height);
    for(let i=0;i<row.count;i++){
      row.getMatrixAt(i,m);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(m);
      near(y,row===inner?p.floor:.30);
      assert.equal(obstacle(x,z),'monument:south_stoa_i-column');
      if(i)assert.equal(obstacle((x+last)/2,z),null);
      last=x;
    }
  }
  for(const z of [0,4.5])for(let x=-38;x<=38;x+=.25){
    assert.equal(obstacle(x,z),null);
    const q=at(x,z);
    near(walk(q.x,q.z),q.y,.01);
  }
});

test('fifteen dining rooms face north and the eighth opens through its east anteroom',()=>{
  const main=p.rooms.filter(r=>r.number),ante=p.rooms.find(r=>!r.number);
  assert.equal(main.length,15);
  near(ante.west-ante.east,1.455);
  assert.ok(at(ante.x,0).x>at(main[7].x,0).x);
  for(const r of main){
    near(r.west-r.east,r.number<=6?4.86:4.71);
    assert.equal(obstacle(r.x,r.south-.1),'monument:south_stoa_i-wall');
    if(r.number!==8)near(r.x-r.door,.30);
  }
  const straight=p.rooms.filter(r=>r.door!==undefined);
  assert.equal(straight.length,15);
  for(const r of straight){
    const direction=new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
    const ray=new T.Raycaster(at(r.door,0,1.95),direction);
    assert.ok(ray.intersectObject(hall)[0].distance>6.9);
    for(let z=.45;z>=-4.6;z-=.1){
      const q=at(r.door,z);
      assert.equal(obstacle(r.door,z),null);
      near(walk(q.x,q.z),q.y,.07);
    }
  }
  assert.equal(obstacle(main[7].x,-1.9),'monument:south_stoa_i-wall');
  for(let x=ante.x;x<=main[7].x;x+=.08)assert.equal(obstacle(x,ante.sideDoor),null);
});

test('room V has a five-centimetre border, an open drain path and seven couches',()=>{
  const r=p.rooms[4];
  const q=at(r.door,r.north-.39),edge=at(r.east+.39,r.north-.39),middle=at(r.x,(r.south+r.north)/2);
  near(walk(q.x,q.z),q.y,.01);
  near(walk(middle.x,middle.z),middle.y,.01);
  assert.equal(obstacle(r.x,(r.south+r.north)/2),null);
  const floor=hall.getObjectByName('South Stoa I:pavement');
  const ray=new T.Raycaster(edge.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0));
  near(ray.intersectObject(floor)[0].distance,.95);
  assert.equal(p.couches.length,7);
  const blockers=[...new Set([...world.grid.values()].flat())].filter(o=>o.tag==='monument:south_stoa_i-couch');
  assert.equal(blockers.length,7);
  for(const b of p.couches){
    const q=at(b.x,b.z);
    assert.ok(blockers.some(o=>Math.hypot(o.cx-q.x,o.cz-q.z)<.0001));
    assert.ok(obstacle(b.x,b.z));
  }
});

test('east return clears the fountain and the square connects to the raised platform',()=>{
  // Midpoint of the two east vertices of way/383426709, including
  // the inward offset of the visible return from the outer footing.
  const east=at(-site.W/2,0);
  near(east.x,-266.79,.05);
  near(east.z,-282.855,.05);
  // The nearest fountain corner must be outside the full stepped base.
  const {enu:[x,z],W,D,bearingDeg}=MONUMENTS_406BCE.se_fountain_house;
  const angle=(180-bearingDeg)*Math.PI/180;
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=i*W/2,v=j*D/2,c=Math.cos(angle),s=Math.sin(angle);
    const local=hall.worldToLocal(new T.Vector3(x+c*u+s*v,0,z-s*u+c*v));
    assert.ok(local.x<-site.W/2-1.36);
  }
  for(const x of [-37.51,-18.9,.873,4.46,21,38.39]){
    let previous=at(x,5).y;
    for(let z=5;z<=26;z+=.05){
      const q=at(x,z),y=walk(q.x,q.z);
      assert.ok(Math.abs(previous-y)<.21,'step discontinuity at '+[x,z]);
      previous=y;
    }
    const q=at(x,26);
    near(previous,heightAt(q.x,q.z),.03);
  }
});
