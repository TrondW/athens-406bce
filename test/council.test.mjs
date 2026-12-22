import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {councilPlan} from '../src/arch/council.js';
import {hall as plan,kitchen,benches,yardWalls,roofHeight} from '../src/arch/prytaneis-hall.js';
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
  // The excavated passage is about 1.2 m between walls. The eaves nearly meet.
  assert.ok(extent(old).lo-extent(hall).hi>.25);
});

function approach(g,x,z,stop,tag,from=7){
  let previous;
  for(let k=from;k>stop-.8;k-=.04){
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
    // The north wall of the Tholos yard stands across the square.
    approach(old,x,p.front,-6.32,'monument:old_bouleuterion_metroon',4.4);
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
    const center=at(old,face-.162,offset,4.21);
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

test('the newer hall shows three courses of rough-centred ashlar with a dressed margin',()=>{
  const g=hall.getObjectByName('Bouleuterion:rustic').geometry,p=g.attributes.position;
  const {width}=councilPlan(chamber),margins=new Set();let deepest=0;
  for(let i=0;i<p.count;i++){
    const out=-p.getX(i)-width/2;
    if(Math.abs(p.getZ(i))>10||out<-.001)continue;
    if(out<.001)margins.add(Math.round(p.getY(i)*100));
    deepest=Math.max(deepest,out);
  }
  assert.ok(deepest>.045&&deepest<=.0605,'relief '+deepest);
  assert.ok(margins.size>=6);
  assert.ok(Math.max(...margins)<=170);
});

test('both ends of the newer eastern passage have accessible steps',()=>{
  const p=councilPlan(chamber);
  for(const side of [-1,1])approach(hall,p.doors[0],side*p.front,.36,'monument:new_bouleuterion');
});

const down=new T.Vector3(0,-1,0);
test('the Tholos stands on level ground without a step and opens to the walker',()=>{
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,q=at(tholos,10*Math.sin(a),10*Math.cos(a));
    if(Math.sin(a)>.2&&Math.cos(a)>-.4)continue; // the kitchen lies lower
    near(heightAt(q.x,q.z),q.y,.12);
  }
  let last;
  for(let r=14;r>5.6;r-=.06){
    const q=at(tholos,0,r),y=walk(q.x,q.z);
    assert.equal(world.resolveCapsule(q.x,q.z,y).hitTag,null,'blocked at '+r);
    if(last!==undefined)near(y,last,.12);
    last=y;
  }
  // Anywhere else the wall is closed.
  for(let i=2;i<31;i++){
    const a=i*Math.PI/16,q=at(tholos,8.8*Math.sin(a),8.8*Math.cos(a));
    assert.match(world.resolveCapsule(q.x,q.z,q.y).hitTag,/^monument:tholos/);
  }
});

test('the hall keeps the excavated plan: wall, six unfluted columns and seats for fifty',()=>{
  near(plan.outer*2,18.32,.01);near(plan.outer-plan.inner,.71,.01);
  assert.equal(plan.columns.length,6);
  const poros=tholos.getObjectByName('Tholos:poros');
  for(const [x,z] of plan.columns){
    const spread=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,u=new T.Vector3(-Math.sin(a),0,-Math.cos(a)).transformDirection(tholos.matrixWorld);
      const hit=new T.Raycaster(at(tholos,x+Math.sin(a),z+Math.cos(a),1),u).intersectObject(poros)[0];
      spread.push(1-hit.distance);
    }
    for(const r of spread)near(r,.3,.012);
  }
  assert.equal(benches.length*3,51);
  for(const a of benches)for(const door of [plan.door,plan.north]){
    const turn=Math.abs(Math.atan2(Math.sin(a-door.a),Math.cos(a-door.a)));
    assert.ok(8.1*turn>door.half+1.04,'bench across a door');
  }
});

test('the roof is closed over the hall and its tiles stand proud of the bed',()=>{
  const clay=tholos.getObjectByName('Tholos:clay');
  for(const r of [.8,2.4,4.45,6.7,8.9,9.6])for(let i=0;i<24;i++){
    const a=(i+.37)*Math.PI/12,q=at(tholos,r*Math.sin(a),r*Math.cos(a),14);
    const hit=new T.Raycaster(q,down).intersectObject(tholos)[0];
    assert.equal(hit.object,clay);
    const h=hit.point.y-tholos.position.y-roofHeight(r);
    assert.ok(h>-.03&&h<.09,'tile out of its bed by '+h);
  }
  // Nobody inside sees sky between the wall and the boards.
  for(let i=0;i<48;i++)for(const h of [4.1,4.4,4.8,5.05,5.2]){
    const a=(i+.5)*Math.PI/24,eye=at(tholos,0,0,1.6),to=at(tholos,8.45*Math.sin(a),8.45*Math.cos(a),h);
    const hit=new T.Raycaster(eye,to.sub(eye).normalize()).intersectObject(tholos)[0];
    assert.ok(hit&&hit.distance<9.8,'gap under the eaves');
  }
});

test('the kitchen floor lies sixty centimetres down, with its door to the north',()=>{
  near(kitchen.floor,-.6);near(kitchen.door.w,1.05);
  const floor=tholos.getObjectByName('Tholos:floor'),q=at(tholos,12.4,2.3,1);
  near(new T.Raycaster(q,down).intersectObject(floor)[0].distance,1.588,.01);
  for(let x=12;x<14.35;x+=.05){
    const p=at(tholos,x,kitchen.door.z),y=tholos.position.y+kitchen.floor;
    assert.equal(world.resolveCapsule(p.x,p.z,y,.3).hitTag,null,'kitchen door blocked at '+x);
  }
});

test('the yard is walled, with a gate on the north side',()=>{
  const gate=[14.43,14.72],p=at(tholos,...gate);
  assert.equal(world.resolveCapsule(p.x,p.z,heightAt(p.x,p.z)).hitTag,null);
  for(const line of yardWalls)for(let i=1;i<line.length;i++){
    const m=at(tholos,(line[i][0]+line[i-1][0])/2,(line[i][1]+line[i-1][1])/2);
    assert.match(world.resolveCapsule(m.x,m.z,heightAt(m.x,m.z)).hitTag,/^monument:tholos/);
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
