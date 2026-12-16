import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {agoraCrossings,agoraFestoons,dyersRugs} from '../src/city/procession-dressing.js';

const road=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
const gap=(x,z)=>distToPolylineWithTangent(x,z,road.pts).dist-road.width/2;
const spans=agoraCrossings();
let roads;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
  }finally{
    Object.assign(globalThis,{fetch,document,Image});
  }
});

function validate(g){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
  const p=g.attributes.position;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(p,g.index.getX(i));
    b.fromBufferAttribute(p,g.index.getX(i+1)).sub(a);
    c.fromBufferAttribute(p,g.index.getX(i+2)).sub(a);
    assert.ok(b.cross(c).lengthSq()>1e-18,'zero area at '+i);
  }
}

test('the Agora shoulders retain gravel without later continuous stone kerbs',()=>{
  const kerbs=roads.getObjectByName('athens-stone-road-curbs');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,3);
  for(const {x0,z0,x1,z1} of spans){
    assert.ok(gap(x0,z0)>.8&&gap(x1,z1)>.8);
    const x=(x0+x1)/2,z=(z0+z1)/2;
    assert.ok(Math.abs(gap(x,z)+road.width/2)<1e-5);
    const {tx,tz}=distToPolylineWithTangent(x,z,road.pts);
    for(const side of [-1,1])for(let width=5.15;width<=6.25;width+=.1){
      const px=x+side*tz*width,pz=z-side*tx*width;
      ray.ray.origin.set(px,heightAt(px,pz)+2,pz);
      assert.equal(ray.intersectObject(kerbs,true).length,0);
    }
  }
  // Retain the independent kerb along the west edge of the square.
  ray.ray.origin.set(-397.2,heightAt(-397.2,-402)+2,-402);
  assert.ok(ray.intersectObject(kerbs,true).length);
});

test('olive sprays and fillets attach to their poles and clear the procession',()=>{
  const {leaves,ribbons}=agoraFestoons(spans,heightAt);
  const repeat=agoraFestoons(spans,heightAt);
  assert.deepEqual(leaves.attributes.position.array,repeat.leaves.attributes.position.array);
  assert.ok(leaves.index.count/3<45000&&ribbons.index.count/3<3000);
  for(const g of [leaves,ribbons]){
    validate(g);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)assert.ok(p.getY(i)-heightAt(p.getX(i),p.getZ(i))>2.8);
  }
  for(const {x0,z0,x1,z1,h} of spans)for(const [x,z] of [[x0,z0],[x1,z1]]){
    const p=leaves.attributes.position,y=heightAt(x,z)+h;
    let wraps=0;
    for(let i=0;i<p.count;i++){
      if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.085&&Math.abs(p.getY(i)-y)<.05)wraps++;
    }
    assert.ok(wraps>250);
  }
});

test('dyers spread cloth directly on usable ground without bridging the street or an apron',()=>{
  const clear={x:-323,z:-451.97,rotY:.27};
  const sizes=[[2.7,1.36]];
  const floor=(x,z)=>55+.02*(z+450)+.003*Math.sin(x*2);
  const one=dyersRugs([clear],sizes,floor,roads);
  const group=dyersRugs([clear,{x:-331,z:-444,rotY:.2},{x:-374.5,z:-458,rotY:2.28}],sizes,floor,roads);
  assert.ok(one.index.count>1000);
  assert.deepEqual(one.attributes.position.array,group.attributes.position.array);
  validate(one);
  const p=one.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),lift=p.getY(i)-floor(x,z);
    assert.ok(gap(x,z)>.5);
    assert.ok(lift>.0018&&lift<.0102);
  }
});

import {agoraSurface,parkedCarts,cartFeet,parkedPose,roadsideSeats,supplyCargo} from '../src/city/procession-dressing.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';

test('five loaded supply carts meet their tyres and props off the processional road',()=>{
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const floor=agoraSurface(roads,soil);
  const up=new T.Vector3(0,1,0);
  for(const cart of parkedCarts){
    const pose=parkedPose(cart,floor);
    for(const contact of cartFeet){
      const p=new T.Vector3(...contact).applyMatrix4(pose);
      const lift=p.y-floor(p.x,p.z);
      assert.ok(lift<.0001&&lift>-.006);
    }
    for(const dx of [-1.13,1.13])for(const dz of [-1.38,3.4]){
      const p=new T.Vector3(dx,.82,dz).applyMatrix4(pose);
      assert.ok(gap(p.x,p.z)>.5);
    }
    const item=supplyCargo(pose,.34,.42,-.6,.86);
    assert.ok(new T.Vector3(item.x,item.y,item.z).applyMatrix4(pose.clone().invert()).distanceTo(new T.Vector3(.34,.9,.42))<1e-6);
    assert.ok(up.clone().applyQuaternion(item.quaternion).distanceTo(up.clone().transformDirection(pose))<1e-6);
  }
  for(const {x,z} of roadsideSeats){
    assert.ok(gap(x,z)>1.5);
    for(const {x0,x1,z0,z1} of spans)assert.ok(Math.min(Math.hypot(x-x0,z-z0),Math.hypot(x-x1,z-z1))>2);
  }
});

import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {cameras,SHOTS} from '../tools/city-views.mjs';
import {marketPitches,stallBearings} from '../src/city/market-pitches.js';

test('the Way enters north of the royal porch and passes east of the altar with seven clear walking lines',()=>{
  const collision=new AthensCollisionWorld();
  collision.populateMonumentsAndProps();
  const {houseColliders}=buildAthensNeighborhoods({layoutOnly:true});
  collision.populateNeighborhoodHouses(houseColliders);
  const {walkableHeightAt:walk,group}=buildAthensCrowds(null,{roads},{people:false});
  collision.populateStreetObstacles(group.userData.streetObstacleColliders);
  const line=road.pts;
  const offset=([x,z],[u,v])=>{
    const d=Math.hypot(u-x,v-z);
    return [(z-v)/d,(u-x)/d];
  };
  for(const side of [-4.75,-3,-1.7,0,1.7,3,4.75]){
    let previous,passedRoyal=false,passedAltar=false;
    for(let n=2;n<line.length-2&&line[n][1]<-350;n++){
      const [x,z]=line[n],[u,v]=line[n+1];
      const count=Math.ceil(Math.hypot(u-x,v-z)*5);
      const left=offset(line[n-1],line[n+1]),right=offset(line[n],line[n+2]);
      for(let j=0;j<count;j++){
        const t=j/count;
        const a=x+(u-x)*t+side*(left[0]*(1-t)+right[0]*t);
        const b=z+(v-z)*t+side*(left[1]*(1-t)+right[1]*t);
        const y=walk(a,b);
        assert.equal(collision.resolveCapsule(a,b,y).hitTag,null,'collision at '+a+','+b);
        if(previous!==undefined)assert.ok(Math.abs(y-previous)<.10,'step at '+a+','+b);
        previous=y;
        if(Math.abs(a+382.17)<.2&&b<-521)passedRoyal=true;
        if(Math.abs(b+468.09)<.2&&a>-343)passedAltar=true;
      }
    }
    assert.ok(passedRoyal&&passedAltar);
  }
  const viewpoints=[cameras.bazaar,...SHOTS.filter(v=>[21,22,28,29].includes(v.id)).map(v=>v.posXZ)];
  for(const [x,z] of viewpoints)assert.equal(collision.resolveCapsule(x,z,walk(x,z)).hitTag,null);
});


test('neither the southeast booths nor their guy ropes intersect the courtyards',()=>{
  const {houseColliders}=buildAthensNeighborhoods({layoutOnly:true});
  let checked=0;
  for(const {x,z,rotY,type} of marketPitches().stalls){
    if(x<-410||x>-245)continue;
    const [w,d]=stallBearings[type];
    const a={x,z,r:rotY,w:w*.5+.52,d:d*.5+.45};
    for(const {cx,cz,rotY:r,halfW,halfD} of houseColliders){
      if(Math.hypot(cx-x,cz-z)>Math.hypot(halfW,halfD)+4)continue;
      const b={x:cx,z:cz,r,w:halfW,d:halfD};
      // A separating axis leaves the entire rectangle including the pegs outside the wall.
      function overlap(angle){
        const extent=q=>Math.abs(Math.cos(q.r-angle))*q.w+Math.abs(Math.sin(q.r-angle))*q.d;
        return Math.abs((cx-x)*Math.cos(angle)-(cz-z)*Math.sin(angle))-extent(a)-extent(b);
      }
      const clearance=Math.max(...[a.r,b.r,a.r+Math.PI/2,b.r+Math.PI/2].map(overlap));
      assert.ok(clearance>.04,'house overlaps the booth at '+[x,z]);
      checked++;
    }
  }
  assert.ok(checked>0);
});

test('the west market is seen from street height with room for the bronze group',()=>{
  const {posXZ:[x,z],targetXZ:[u,v],dy,tdy,fov}=SHOTS.find(v=>v.id===28);
  assert.equal(dy,1.68);
  const camera=new T.PerspectiveCamera(fov,16/9,.1,200);
  camera.position.set(x,heightAt(x,z)+dy,z);
  camera.lookAt(u,heightAt(u,v)+tdy,v);
  camera.updateMatrixWorld();
  for(const [dx,dz,y] of [[0,0,4.8],[-1.1,1.2,.12],[2,-.7,.12]]){
    const p=new T.Vector3(-362.5+dx,heightAt(-362.5,-454.5)+y,-454.5+dz).project(camera);
    assert.ok(Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&p.z<1);
  }
});

import {bronzePedestal,fountainHouses} from '../src/city/civic-fixtures.js';

test('the market pedestal and the two spring houses have independent street footprints',()=>{
  const collision=new AthensCollisionWorld();
  collision.populateStreetObstacles();
  function at({x,z,rotY},u,v,h=0){
    const px=x+Math.cos(rotY)*u+Math.sin(rotY)*v,pz=z-Math.sin(rotY)*u+Math.cos(rotY)*v;
    return collision.resolveCapsule(px,pz,heightAt(x,z)+h).hitTag;
  }
  assert.equal(at(bronzePedestal,1.69,-1.02),'prop:statue-base');
  assert.equal(at(bronzePedestal,0,1.52),null);
  for(const site of fountainHouses){
    assert.equal(at(site,1.85,.97),'prop:fountain');
    assert.equal(at(site,0,-.89,1.4),'prop:fountain');
    assert.equal(at(site,0,.62,1.4),null);
    assert.equal(at(site,0,1.95),null);
  }
  assert.equal(collision.resolveCapsule(148,92,heightAt(148,92)).hitTag,null);
});
