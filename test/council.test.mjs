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

test('the market sees the recessed grilles of the old hall above unbroken walling',()=>{
  const {posXZ:[x,z],dy,targetXZ:[u,v],tdy,fov}=SHOTS.find(s=>s.id===37);
  const camera=new T.PerspectiveCamera(fov,16/9,.1,3000);
  camera.position.set(x,heightAt(x,z)+dy,z);
  camera.lookAt(u,heightAt(u,v)+tdy,v);
  camera.updateMatrixWorld(true);
  const {width}=councilPlan(archives);
  const face=width/2;
  for(const offset of [-8.2,-3.14,1.92,7.78]){
    const center=at(old,face,offset,4.21);
    const dir=center.clone().sub(camera.position).normalize();
    const hit=new T.Raycaster(camera.position,dir).intersectObject(root)[0];
    assert.equal(hit.object.name,'Bouleuterion:cedar');
    near(old.worldToLocal(hit.point).x,face-.162);
    const across=new T.Vector3(-1,0,0).transformDirection(old.matrixWorld);
    const sample=(y,shift=0)=>new T.Raycaster(at(old,face+1,offset+shift,y),across).intersectObject(old)[0];
    assert.equal(sample(1.16).object.name,'Bouleuterion:red');
    const outer=sample(2.45);
    assert.equal(outer.object.name,'Bouleuterion:plaster');
    assert.equal(outer.object.geometry.attributes.color.getX(outer.face.a),1);
    near(sample(3.53).distance,.85);
    assert.ok(sample(4.21,.13).distance>3,'a grille must admit daylight');
    assert.equal(sample(4.92).object.name,'Bouleuterion:cedar');
    // At the two northern openings the market sees across the entire
    // archive to its west wall. That indoor face needs baked shade even
    // when distant casters drop out of the real-time shadow map.
    if(offset<0)for(const gap of [-.33,-.13,.13,.33]){
      const ray=at(old,face,offset+gap,4.21).sub(camera.position).normalize();
      const back=new T.Raycaster(camera.position,ray).intersectObject(root)[0];
      assert.equal(back.object,outer.object);
      assert.ok(back.distance-hit.distance>21);
      assert.equal(back.object.material.vertexColors,true);
      for(const i of [back.face.a,back.face.b,back.face.c])
        assert.ok(back.object.geometry.attributes.color.getX(i)<.04);
    }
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

test('the kitchen threshold bears on the service flight up from the square',()=>{
  const {x,z,depth}=sites.tholos.kitchen,front=z+depth/2;
  const stair=tholos.getObjectByName('Tholos:kitchen-stair:pavement');
  const sill=tholos.getObjectByName('monument:portal-sill');
  for(const u of [-.87,0,.87]){
    const q=at(tholos,x+.75+u,front+.52,1);
    const ray=new T.Raycaster(q,new T.Vector3(0,-1,0));
    near(ray.intersectObject(stair)[0].distance,.86);
    near(ray.intersectObject(sill)[0].distance,.68);
    let prev=walk(q.x,q.z);
    near(prev,tholos.position.y+.32);
    for(let j=1;j<=146;j++){
      const p=at(tholos,x+.75+u,front+.52+j*.03);
      const y=walk(p.x,p.z);
      assert.ok(Math.abs(y-prev)<.195,'missing kitchen step at '+[u,j]);
      assert.equal(world.resolveCapsule(p.x,p.z,y).hitTag,null);
      prev=y;
    }
  }
});

test('the circular step noses stay within six millimetres of the drawn radius',()=>{
  const flight=tholos.getObjectByName('monument:approach-stairs-agora-tholos-skirt');
  const r=sites.tholos.radius+.23;
  for(let i=0;i<72;i++){
    const a=(i+.5)*Math.PI/36;
    const q=at(tholos,Math.sin(a)*(r-.006),Math.cos(a)*(r-.006),1);
    const ray=new T.Raycaster(q,new T.Vector3(0,-1,0));
    near(ray.intersectObject(flight)[0].distance,.88);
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

test('the circular foundation stays inside the stair faces around the rotunda',()=>{
  const flight=tholos.getObjectByName('monument:approach-stairs-agora-tholos-skirt');
  for(let i=0;i<12;i++){
    const r=sites.tholos.radius+.046+i*.34,top=.12-i*.19;
    for(let j=0;j<32;j++){
      const a=(j+.325)*Math.PI/16;
      if(a<.19||a>6.08||(a>1.01&&a<2.08))continue; // kitchen and main door
      const q=at(tholos,Math.sin(a)*r,Math.cos(a)*r,1);
      const hit=new T.Raycaster(q,new T.Vector3(0,-1,0)).intersectObject(tholos,true)[0];
      assert.equal(hit.object.name,flight.name,'unexpected surface at course '+i);
      near(q.y-hit.point.y,1-top,.0031);
      assert.ok(walk(q.x,q.z)>=hit.point.y-.004,'step above walking surface');
    }
  }
});

test('the Tholos cover tiles stop beneath the collar, leaving the field clear between them',()=>{
  const parts=['clay','fans','gold','tiles'].map(key=>tholos.getObjectByName('Tholos:roof:'+key));
  const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
  function height(a,r,fromBelow=false){
    const y=fromBelow?6:13;
    const q=at(tholos,r*Math.sin(a),r*Math.cos(a),y);
    const hit=new T.Raycaster(q,fromBelow?up:down).intersectObjects(parts)[0];
    return {part:hit.object.name,h:hit.point.y-tholos.position.y};
  }
  for(let i=0;i<32;i++){
    const a=(i+.001)*Math.PI/16;
    const crest=height(a,10.12),lip=height(a,10.12,true);
    assert.equal(crest.part,'Tholos:roof:fans');
    assert.ok(crest.h>6.55&&lip.h<6.24);
    for(const r of [.61,4.45,9.99]){
      const rib=height(a,r),field=height(a+Math.PI/32,r);
      assert.equal(rib.part,'Tholos:roof:clay');
      assert.equal(field.part,'Tholos:roof:tiles');
      assert.ok(rib.h-field.h>.018&&rib.h-field.h<.094);
    }
    const collar=height(a,.514);
    assert.equal(collar.part,'Tholos:roof:clay');
    assert.ok(collar.h>10.52);
  }
});
