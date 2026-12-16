import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {councilPlan} from '../src/arch/council.js';
import {buildCouncilHall,buildAgoraTholos} from '../src/world/athens_monuments.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {SHOTS} from '../tools/city-views.mjs';

const archives=sites.old_bouleuterion_metroon,chamber=sites.new_bouleuterion;
const root=new T.Group(),world=new AthensCollisionWorld();
let old,hall,tholos,walk;
const at=(g,x,z,y=0)=>g.localToWorld(new T.Vector3(x,y,z));
const near=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,a+' expected '+b);

before(async()=>{
  const saved={fetch:globalThis.fetch,document:globalThis.document,Image:globalThis.Image};
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    old=buildCouncilHall(archives);
    hall=buildCouncilHall(chamber);
    tholos=buildAgoraTholos();
    root.add(old,hall,tholos);
    root.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:root},{people:false}).walkableHeightAt;
  }finally{
    for(const [k,v] of Object.entries(saved)){
      if(v===undefined)delete globalThis[k];
      else globalThis[k]=v;
    }
  }
});

test('the chamber stands west of and above the archives, clear of their walls and roof',()=>{
  assert.equal(archives.W,23.3);
  assert.equal(archives.L,23.8);
  assert.equal(chamber.W,17.5);
  assert.equal(chamber.L,22.5);
  assert.ok(hall.position.y>old.position.y);
  const m=new T.Matrix4(),p=new T.Vector3();
  function extent(o){
    let lo=Infinity,hi=-Infinity;
    o.traverse(mesh=>{
      if(!mesh.geometry)return;
      m.copy(old.matrixWorld).invert().multiply(mesh.matrixWorld);
      const a=mesh.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i).applyMatrix4(m);
        lo=Math.min(lo,p.x);hi=Math.max(hi,p.x);
      }
    });
    return {lo,hi};
  }
  assert.ok(extent(old).lo-extent(hall).hi>.4);
});

function approach(g,x,z,stop,tag){
  let previous;
  for(let k=7;k>stop-.8;k-=.04){
    const q=at(g,x,z+k*Math.sign(z)),floor=walk(q.x,q.z);
    const hit=world.resolveCapsule(q.x,q.z,floor);
    if(hit.hitTag){
      assert.equal(hit.hitTag,tag);
      near(k,stop,.08);
      return;
    }
    if(previous!==undefined)near(floor,previous,.207);
    previous=floor;
  }
  assert.fail('closed door did not block passage');
}

test('both south doors lead to the old lobby and stop short of the closed inner archive',()=>{
  const p=councilPlan(archives);
  assert.equal(p.doors.length,2);
  for(const x of p.doors){
    approach(old,x,p.front,-6.32,'monument:old_bouleuterion_metroon');
    const q=at(old,x,p.front+1,1.65);
    const dir=new T.Vector3(0,0,-1).transformDirection(old.matrixWorld);
    const hit=new T.Raycaster(q,dir).intersectObject(root)[0];
    assert.ok(hit.distance>7.4&&hit.distance<8);
  }
  for(let x=-9;x<9;x+=.11){
    const q=at(old,x,7.65);
    near(walk(q.x,q.z),q.y);
    assert.equal(world.resolveCapsule(q.x,q.z,q.y).hitTag,null);
  }
});

test('both ends of the newer eastern passage and the Tholos door have accessible steps',()=>{
  const p=councilPlan(chamber);
  for(const side of [-1,1])approach(hall,p.doors[0],side*p.front,.36,'monument:new_bouleuterion');
  approach(tholos,0,sites.tholos.radius,.6,'monument:tholos-door');
  const bed=tholos.getObjectByName('Tholos:entrance:stone');
  const sill=tholos.getObjectByName('Tholos:entrance:pavement');
  for(const x of [-1.1,0,1.1]){
    const ray=new T.Raycaster(at(tholos,x,sites.tholos.radius+.27,1),new T.Vector3(0,-1,0));
    near(ray.intersectObject(bed)[0].distance,.88);
    near(ray.intersectObject(sill)[0].distance,.857);
  }
});

test('the south square and east Tholos views begin at walking height with a clear foreground',()=>{
  for(const id of [32,33]){
    const {posXZ:[x,z],dy,targetXZ:[u,v],tdy}=SHOTS.find(s=>s.id===id);
    const floor=walk(x,z),eye=new T.Vector3(x,heightAt(x,z)+dy,z);
    near(eye.y-floor,1.67,.02);
    assert.equal(world.resolveCapsule(x,z,floor).hitTag,null);
    const dir=new T.Vector3(u,heightAt(u,v)+tdy,v).sub(eye).normalize();
    const hit=new T.Raycaster(eye,dir).intersectObject(root)[0];
    assert.ok(hit&&hit.distance>6);
  }
});
