import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {publicWells,civicBasins,civicSeats,royalBasin,royalSeats} from '../src/city/civic-fixtures.js';
import {addPublicWells,springMouths,springSpouts,springFlow,turnedBasin} from '../src/city/civic-water.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt} from '../src/world/athens_heightfield.js';

const root=new T.Group();
const ground=(x,z)=>.095*x+.034*z;
const m=new T.MeshStandardMaterial();
addPublicWells(root,ground,{marble:m,timber:m,bronze:m});
root.updateMatrixWorld(true);
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);

test('the civic and sanctuary basins contain a continuous exposed waterline inside the lip',()=>{
  for(const sanctuary of [false,true]){
    const {body,surface}=turnedBasin(sanctuary);
    const stone=new T.Mesh(body,m),water=new T.Mesh(surface,m);
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    const level=sanctuary?1.225:1.06;
    for(const g of [body,surface])for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.ok(body.index.count/3<6500);
    for(let i=0;i<40;i++){
      const angle=i*2.4;
      for(const r of [.015,.33,.58,.65]){
        ray.ray.origin.set(Math.cos(angle)*r,2,Math.sin(angle)*r);
        const hits=ray.intersectObjects([stone,water]);
        if(r>.61){
          assert.equal(hits[0].object,stone);
          assert.ok(hits[0].point.y>level+.05);
        }else{
          assert.equal(hits[0].object,water);
          near(hits[0].point.y,level);
          const bed=hits.find(hit=>hit.object===stone);
          assert.ok(bed.point.y<level-(r<.1?.11:.009));
        }
      }
    }
  }
});

test('the Agora and theatre benches and bowls are solid at their actual bearings',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  world.populateStreetObstacles();
  for(const seat of civicSeats){
    const {x,z,ry}=seat;
    for(const d of [-1.2,0,1.2]){
      const u=x+Math.cos(ry)*d,v=z-Math.sin(ry)*d;
      const hit=world.resolveCapsule(u,v,heightAt(u,v));
      assert.equal(hit.hitTag,royalSeats.includes(seat)?'prop:royal-seat':'prop:civic-seat');
    }
  }
  for(const b of civicBasins){
    const hit=world.resolveCapsule(b.x,b.z,heightAt(b.x,b.z));
    assert.equal(hit.hitTag,b===royalBasin?'prop:royal-basin':'prop:civic-basin');
    // One can pass on every side: no statue, bench or stone within 1.2 m of the bowl.
    for(let i=0;i<48;i++){
      const u=b.x+Math.cos(i*Math.PI/24)*1.29,v=b.z+Math.sin(i*Math.PI/24)*1.29;
      assert.equal(world.resolveCapsule(u,v,heightAt(u,v),.6).hitTag,null,'by the basin at '+[b.x,b.z]);
    }
  }
});

test('open wells have a continuous throat, a recessed bucket and level post bearings',()=>{
  assert.equal(root.children.length,3);
  assert.equal(m.vertexColors,false);
  for(const well of root.children){
    const [stone,frame,pulley]=well.children;
    const at=(x,z,y)=>well.localToWorld(new T.Vector3(x,y,z));
    function down(mesh,x,z,y){
      const hit=new T.Raycaster(at(x,z,y),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
      return hit?y-hit.distance:null;
    }
    near(down(stone,.32,0,1.5),.2);
    near(down(stone,0,0,1.5),.2);
    near(down(stone,0,.83,1.5),1.24,.015);
    near(down(frame,.05,0,1.45),1.105);
    near(down(frame,.17,0,1.45),1.40);
    near(down(pulley,0,0,1.8),1.555,.002);
    for(const side of [-1,1])near(down(stone,side*1.025,0,.4),.24);
    const {position:p,color}=stone.geometry.attributes;
    let toe=0;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),r=Math.hypot(p.getX(i),p.getZ(i));
      if(r<.65&&y<.3)assert.ok(color.getX(i)<.025);
      if(y>=0)continue;
      const q=at(p.getX(i),p.getZ(i),y);
      assert.ok(q.y<ground(q.x,q.z));
      toe++;
    }
    assert.ok(toe>=48);
    assert.ok(well.children.every(o=>o.castShadow&&o.receiveShadow));
    assert.ok(well.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<8000);
  }
});

test('the coping blocks a walk while the camera can see between posts',()=>{
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles();
  for(const {x,z,rotY} of publicWells){
    const y=heightAt(x,z),s=Math.sin(rotY),c=Math.cos(rotY);
    assert.equal(world.resolveCapsule(x+.4,z,y).hitTag,'prop:draw-well');
    assert.equal(world.resolveCapsule(x+1.95,z,y).hitTag,null);
    const sight=(u,h)=>world.raycastCameraArm(
      x+c*u+2*s,y+h,z-s*u+2*c,x+c*u-2*s,y+h,z-s*u-2*c,.04);
    assert.ok(sight(.43,.7)<.5);
    assert.ok(sight(1.025,1.75)<.55);
    near(sight(.43,1.75),1);
  }
});

test('all three spring outlets are open and the streams accelerate into the mapped splash points',()=>{
  const g=springSpouts();
  const masks=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide}));
  assert.ok(g.index.count/3<16000);
  for(const x of springMouths){
    const curve=springFlow(x),p=curve.getPoint(0),dir=curve.getTangent(0);
    for(const side of [-1,0,1]){
      const start=p.clone().addScaledVector(dir,-.10);
      start.x+=side*.022;
      const ray=new T.Raycaster(start,dir,0,.15);
      assert.equal(ray.intersectObject(masks).length,0);
    }
    const wall=new T.Raycaster(p,new T.Vector3(1,0,0)).intersectObject(masks)[0];
    assert.ok(wall.distance>.024&&wall.distance<.03);
    const points=[0,.25,.50,.75,1].map(t=>curve.getPoint(t));
    for(let i=1;i<4;i++){
      near(points[i].z,(points[i-1].z+points[i+1].z)/2);
      assert.ok(2*points[i].y>points[i-1].y+points[i+1].y);
    }
    near(points.at(-1).x,x);
    near(points.at(-1).z-.10,.08);
    assert.ok(points.at(-1).y<1.01);
  }
});

test('the spring trough is sealed across the water line and the tiled gable meets both rakes',async()=>{
  const {publicSpring}=await import('../src/arch/public-spring.js');
  const parts=publicSpring(()=>0),ray=new T.Raycaster();
  const mesh=name=>new T.Mesh(parts[name],m);
  const wet=mesh('wet'),stone=mesh('stone'),clay=mesh('clay');
  for(const s of [-1,1])for(let i=-8;i<=8;i++){
    ray.set(new T.Vector3(i*.189,1.01,.10),new T.Vector3(0,0,s));
    near(ray.intersectObject(wet)[0].point.z,s===1?.92:-.71);
    ray.set(new T.Vector3(0,1.01,.10+i*.1),new T.Vector3(s,0,0));
    near(ray.intersectObject(wet)[0].point.x,s*1.54);
  }
  for(let i=-79;i<=79;i++){
    const x=i*.025,y=3.87-Math.abs(x)/3;
    for(const offset of [-.014,.014]){
      ray.set(new T.Vector3(x,y+offset,0),new T.Vector3(0,0,-1));
      near(ray.intersectObject(stone)[0].point.z,offset>0?-.45:-.70);
    }
    ray.set(new T.Vector3(x,4.5,-.765),new T.Vector3(0,-1,0));
    assert.ok(ray.intersectObject(clay)[0].point.y>=y+.137);
  }
});
