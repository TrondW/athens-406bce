import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {councilPlan,councilFloor} from '../src/arch/council.js';
import {chamber as room,chamberColliders,councilBenches,councilSeats} from '../src/arch/council-chamber.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {chamberLight} from '../src/core/gl-irradiance.js';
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

test('a councillor can walk in, reach the altar, climb to the top row and leave by the other door',()=>{
  const p=councilPlan(chamber),door=p.doors[0],{front,rail,rows,pitch,rise}=room;
  const top=front.x-pitch*(rows-.65),far=front.z+pitch*(rows-.65);
  const legs=[[door,-15],[door,-1.2],[6.4,0],[rail.x-.72,0],[rail.x-.8,1.6],[2.2,1.6],[front.x+.35,front.z-.35],[top,far],
    [front.x+.35,front.z-.35],[2.2,1.6],[rail.x-.8,1.6],[rail.x-.72,0],[6.4,0],[door,1.2],[door,15]];
  let last,high=-Infinity,floor;
  for(let i=1;i<legs.length;i++){
    const [a,b]=[legs[i-1],legs[i]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.06);
    for(let j=0;j<=n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,q=at(hall,x,z),y=walk(q.x,q.z);
      assert.equal(world.resolveCapsule(q.x,q.z,y).hitTag,null,'blocked at '+[x,z]);
      if(last!==undefined)near(y,last,.36);
      last=y;high=Math.max(high,y);if(i===2)floor=y;
    }
  }
  near(high-floor,(rows-1)*rise,.06);
});

test('benches, rail, altar, table, columns and wing walls all stop a walker',()=>{
  near(councilFloor(chamber,heightAt),hall.position.y);
  const seen=new Set();
  for(const c of chamberColliders()){
    const q=at(hall,c.x,c.z),hit=world.resolveCapsule(q.x,q.z,walk(q.x,q.z));
    assert.ok(hit.hitTag,'a walker passes through '+c.tag+' at '+[c.x,c.z]);
    seen.add(c.tag);
  }
  assert.equal(seen.size,6);
  // Walking at the first bench and at the rail ends in front of them.
  for(const [x,z,dx] of [[room.front.x+1,0,-1],[room.rail.x+1.2,1.7,-1]]){
    let blocked=false;
    for(let d=0;d<2.2&&!blocked;d+=.04){const q=at(hall,x+dx*d,z);blocked=world.resolveCapsule(q.x,q.z,walk(q.x,q.z)).hitTag!==null}
    assert.ok(blocked,'nothing stops the walker from '+[x,z]);
  }
});

test('the chamber keeps the published columns and seats the Five Hundred on three sides',()=>{
  const {columns,inner}=room;
  near(columns[1][1]-columns[0][1],6.04,.001);
  near(inner.z-columns[1][1],7.04,.06);near(inner.x-columns[3][0],2.30,.02);
  near(councilPlan(chamber).width/2-councilPlan(chamber).t,inner.x,.03);
  assert.ok(councilSeats>=500&&councilSeats<=560,councilSeats+' seats');
  for(const [x,z] of columns)for(const b of councilBenches){
    const [w,d]=b.along==='z'?[room.bench,b.len]:[b.len,room.bench];
    assert.ok(Math.hypot(Math.max(0,Math.abs(x-b.x)-w/2),Math.max(0,Math.abs(z-b.z)-d/2))>room.shaft,'bench '+b.row+' meets a column');
  }
  const up=new T.Raycaster(at(hall,3,4.3,3),new T.Vector3(0,1,0)).intersectObject(hall,true)[0];
  assert.match(up.object.name,/^Chamber:(boards|cedar)$/,'the ceiling boards are hidden by '+up.object.name);
  // The rock must stay under the floor and the treads.
  const treads=hall.getObjectByName('Chamber:treads'),earth=hall.getObjectByName('Chamber:earth');
  for(let x=-7.5;x<=7.5;x+=.5)for(let z=-9.8;z<=9.8;z+=.7){
    const q=at(hall,x,z,4),[hit]=new T.Raycaster(q,new T.Vector3(0,-1,0)).intersectObjects([treads,earth]);
    assert.ok(hit&&hit.point.y>atticaGround(q.x,q.z)-.001,'ground shows at '+[x.toFixed(1),z.toFixed(1),(atticaGround(q.x,q.z)-(hit?.point.y??0)).toFixed(3)]);
  }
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

test('every row can be walked from end to end, except where a column stands in it',()=>{
  const {front,pitch,rows,wing,columns,shaft}=room,blocked=new Set();
  for(let k=0;k<rows;k++){
    const d=pitch*k+.04,x=front.x-d,z=front.z+d,half=z-.05;
    const run=(ax,az,bx,bz)=>{
      const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.05);
      for(let i=0;i<=n;i++){
        const u=ax+(bx-ax)*i/n,v=az+(bz-az)*i/n,q=at(hall,u,v);
        const tag=world.resolveCapsule(q.x,q.z,walk(q.x,q.z)).hitTag;
        if(!tag)continue;
        const atColumn=columns.some(([cx,cz])=>Math.hypot(cx-u,cz-v)<shaft+.45);
        assert.ok(atColumn,'row '+k+' is blocked by '+tag+' at '+[u.toFixed(2),v.toFixed(2)]);
        blocked.add(k);
      }
    };
    run(x,-half,x,half);
    for(const s of [-1,1])run(x+.05,s*z,wing-.6,s*z);
  }
  assert.ok(blocked.size<=2,'columns close '+blocked.size+' rows');
});

test('light for the chamber is looked up inside its walls and under its ceiling',()=>{
  const {place,half,inset}=chamberLight(heightAt,{x:2,y:1.8,z:2});
  near(half.w,hall.position.y+chamber.H,.03);
  // Any probe that can be blended in lies less than a cell from the lookup.
  assert.ok(half.x-inset.x+Math.hypot(2,2)<=room.inner.x+.001);
  assert.ok(half.y-inset.x+Math.hypot(2,2)<=room.inner.z+.001);
  const v=at(hall,5,2);
  near((v.x-place.x)*place.z-(v.z-place.y)*place.w,5,.001);
  near((v.x-place.x)*place.w+(v.z-place.y)*place.z,2,.001);
});
