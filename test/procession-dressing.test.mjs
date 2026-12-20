import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {agoraCrossings,agoraFestoons,festoonBatches,civicBench,dyersRugs,fitAgoraJars,garlandPost,garlandCloth} from '../src/city/procession-dressing.js';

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

test('the two fillets wrap the bar, clear the upright in a gust and retain one batch per material',()=>{
  const {post,finial}=garlandPost(),cloth=garlandCloth();
  for(const g of [post,finial,cloth]){
    validate(g);
    assert.ok(26*g.index.count/3<12000);
    g.computeBoundingBox();
  }
  assert.ok(finial.boundingBox.min.y<post.boundingBox.max.y);
  assert.ok(cloth.boundingBox.max.x<post.boundingBox.max.x);
  const {position:p,normal:n,uv}=cloth.attributes;
  const folds=new Set(),ends=new Set();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),travel=uv.getY(i);
    // Horizontal travel is half of the maximum festival wind displacement.
    assert.ok(Math.abs(x)-.135*travel>.094,'the cloth crosses the shaft');
    if(y>=3.779){
      assert.equal(travel,0);
      assert.ok(Math.abs(Math.hypot(y-3.78,z)-.037)<.00001);
      folds.add([Math.sign(x),Math.sign(z)].join(','));
    }
    if(y<2.25){
      assert.ok(travel>.17);
      ends.add([Math.sign(x),Math.sign(n.getX(i))].join(','));
    }
  }
  assert.deepEqual(folds,new Set(['-1,-1','-1,1','1,-1','1,1']));
  assert.deepEqual(ends,folds);
});

test('the dressed seat fits its original envelope and bears both seated citizens',()=>{
  const seat=civicBench();
  validate(seat);
  seat.computeBoundingBox();
  const {min,max}=seat.boundingBox;
  assert.ok(min.distanceTo(new T.Vector3(-1.27,-.26,-.34))<1e-6);
  assert.ok(max.distanceTo(new T.Vector3(1.27,.57,.34))<1e-6);
  const mesh=new T.Mesh(seat,new T.MeshBasicMaterial());
  for(const x of [-.68,.64]){
    const ray=new T.Raycaster(new T.Vector3(x,1,.15),new T.Vector3(0,-1,0));
    const surface=ray.intersectObject(mesh)[0];
    assert.ok(Math.abs(surface.point.y-.57)<1e-6);
    assert.ok(surface.face.normal.y>.99);
  }
  for(const x of [-.96,.96]){
    const ray=new T.Raycaster(new T.Vector3(x,.20,.7),new T.Vector3(0,0,-1));
    const support=ray.intersectObject(mesh)[0];
    assert.ok(support.point.z>.24&&support.point.z<.28);
  }
});

test('jar shoulders clear each other at the Agora entry and the feet bed into the slope',()=>{
  const group=()=>[[-410.84,-538.84],[-411.66,-538],[-411.85,-539.30],[-411.15,-538.63]]
    .map(([x,z])=>({x,z,sc:1,ry:0}));
  const src=group(),slope=(x,z)=>.1*x+.035*z;
  const {jars,handled}=fitAgoraJars(src.slice(0,1),src.slice(1),slope);
  const pots=[...jars,...handled];
  assert.equal(jars.length,1);
  assert.equal(handled.length,3);
  for(const [i,a] of pots.entries()){
    assert.ok(a.y<slope(a.x,a.z)-.012);
    assert.ok(gap(a.x,a.z)>.5);
    for(const [j,b] of pots.slice(0,i).entries()){
      const width=j===0 ? .286+.236 : .236*2;
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>width+.02);
    }
  }
  for(const [x,z] of [[-391.06,-492.39],[-268,-296]]){
    assert.deepEqual(fitAgoraJars([{x,z,sc:1}],[],slope),{jars:[],handled:[]});
  }
});

test('no stair flights or retaining cheeks cut across the gravel route through the Agora',()=>{
  const mesh=roads.getObjectByName('athens-steep-road-stairs-mesh');
  const p=mesh.geometry.attributes.position,point=new T.Vector3();
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
    if(point.z>=-551 && point.z<=-294)assert.ok(gap(point.x,point.z)>0,point.toArray().join(','));
  }
});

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

test('theatre and market festoons retain every fold, knot and shadow caster in local bounds',()=>{
  const list=[...spans,
    {x0:80,z0:148,x1:94,z1:148,h:4.2,col:0xa23c34},
    {x0:104,z0:150,x1:120,z1:150,h:4.2,col:0xd4a030},
  ];
  const batches=festoonBatches(list,heightAt);
  const original=agoraFestoons(list,heightAt);
  for(const key of ['leaves','ribbons']){
    let vertex=0,index=0;
    for(const batch of batches){
      const g=batch[key];
      g.computeBoundingSphere();
      assert.ok(g.boundingSphere.radius<30);
      for(const [name,a] of Object.entries(g.attributes)){
        const start=vertex*a.itemSize;
        assert.deepEqual(a.array,original[key].attributes[name].array.subarray(start,start+a.array.length));
      }
      assert.ok(g.index.array.every((n,i)=>n+vertex===original[key].index.array[index+i]));
      vertex+=g.attributes.position.count;
      index+=g.index.count;
    }
    assert.equal(vertex,original[key].attributes.position.count);
    assert.equal(index,original[key].index.count);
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

test('the indexed street contacts agree with direct rays on gravel, verges and apron',()=>{
  const sample=agoraSurface(roads,heightAt);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1);
  const faces=['road-panathenaic_way','athens-road-moss-verges','agora-perimeter-paving']
    .map(name=>roads.getObjectByName(name));
  let raised=0;
  for(const [u,v] of [[-412,-531.1],[-336,-473],[-310,-405],[-378,-482],[-295,-295],[-251,-294],[-372,-514]]){
    for(const dx of [-7,-5.6,-2,0,3,5.85,7]){
      const x=u+dx,z=v+.13*dx,y=heightAt(x,z);
      ray.ray.origin.set(x,y+1,z);
      const actual=ray.intersectObjects(faces,true)[0]?.point.y??y;
      assert.ok(Math.abs(sample(x,z)-actual)<1e-6);
      if(actual-y>.04)raised++;
    }
  }
  assert.ok(raised>15);
});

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
import {buildAthensCrowds,streetStep} from '../src/living/crowds.js';
import {cameras,SHOTS} from '../tools/city-views.mjs';
import {marketPitches,stallBearings} from '../src/city/market-pitches.js';

import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildCivicHall} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';

test('seven clear walking lines pass north of the royal porch and east of the altar and Mint',()=>{
  const collision=new AthensCollisionWorld();
  collision.populateMonumentsAndProps();
  const {houseColliders}=buildAthensNeighborhoods({layoutOnly:true});
  collision.populateNeighborhoodHouses(houseColliders);
  const mint=offlineMonument(()=>buildCivicHall({...MONUMENTS_406BCE.mint,H:4.8,courtyard:true}));
  mint.updateMatrixWorld(true);
  mint.traverse(obj=>{
    if(!obj.isMesh)return;
    const p=obj.geometry.attributes.position,v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);
      assert.ok(gap(v.x,v.z)>.82,'clear the Mint stairs and kerb on the outside of the bend');
    }
  });
  const {walkableHeightAt:walk,group}=buildAthensCrowds(null,{roads,monuments:mint},{people:false});
  collision.populateStreetObstacles(group.userData.streetObstacleColliders);
  const line=road.pts;
  const offset=([x,z],[u,v])=>{
    const d=Math.hypot(u-x,v-z);
    return [(z-v)/d,(u-x)/d];
  };
  for(const side of [-4.75,-3,-1.7,0,1.7,3,4.75]){
    let previous,passedRoyal=false,passedAltar=false;
    for(let n=2;n<line.length-2&&line[n][1]<-220;n++){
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

import {climbStones} from '../src/city/way-ascent.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {CART_ROUTES,HALF_TRACK} from '../src/city/cart-routes.js';

test('the western climb follows the contours and leaves both wheel paths on gravel',()=>{
  const visible=slopeSurface();
  const bed=agoraSurface(roads,visible,['road-panathenaic_way','road-peripatos','athens-stone-road-curbs','athens-road-moss-verges']);
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  const audit={steps:0,flights:0,minTread:Infinity,minRiser:Infinity,maxTread:0,maxRiser:0};
  const stone=climbStones(road,audit);
  assert.equal(audit.flights,4);
  assert.ok(audit.steps>=150&&audit.minTread>.33);
  assert.ok(audit.minRiser>=.17&&audit.maxRiser<=.20);
  const {position:p,normal}=stone.attributes;
  const pt=i=>new T.Vector3().fromBufferAttribute(p,i);
  let slabs=0;
  for(let i=0;i<p.count;i+=54){
    // Each block has a top and four bevelled sides. Sample the high
    // and low edges as well as the middle of the dressed face.
    assert.ok(normal.getY(i)>.99);
    for(const t of [.006,.5,.994])for(const u of [.01,.5,.99]){
      const a=pt(i).lerp(pt(i+1),t),b=pt(i+5).lerp(pt(i+2),t);
      const {x,y,z}=a.lerp(b,u);
      const h=y-bed(x,z);
      assert.ok(h>0&&h<.204,'covered or unsupported tread at '+[x,z,h]);
      assert.ok(Math.abs(walk(x,z)-y)<.015,'visible height and foot mismatch at '+[x,z]);
    }
    slabs++;
  }
  assert.equal(slabs,3*audit.steps);
  const {lane}=CART_ROUTES.find(r=>r.roadId===road.id),line=road.pts.slice(-4);
  for(const offset of [-4.75,-3,-2,-1.6,0,lane-HALF_TRACK,lane,lane+HALF_TRACK,4.75]){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i];
      const len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;
      let prev;
      for(let s=i===1?24:4.5;s<len-(i===3?1:4.5);s+=.055){
        const a=x+s*tx-tz*offset,b=z+s*tz+tx*offset,h=walk(a,b);
        if(prev!==undefined)assert.ok(Math.abs(h-prev)<(offset>=0?.06:.205),'rise at '+[a,b]);
        prev=h;
      }
    }
  }
});

import {ringTurn} from '../src/city/peripatos-turn.js';

test('the ring road descends across its seam without trapping a walker or losing a tread',()=>{
  const ring=ANCIENT_ROADS.find(r=>r.id==='peripatos'),at=ringTurn(ring);
  const {walkableHeightAt:walk,group}=buildAthensCrowds(null,{roads},{people:false});
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  // Include the approach where the previous stair met the hillside with
  // an exposed ledge. Sample both directions' outer lanes and the centre.
  for(const w of [-1.425,-1.26,-.81,0,.81,1.26,1.425]){
    let prev,steps=0;
    for(let i=-950;i<=1100;i++){
      const s=-19+i*.04,q=at(s),x=q.x+q.rx*w,z=q.z+q.rz*w,h=walk(x,z);
      if(s>=-19)assert.equal(world.resolveCapsule(x,z,h).hitTag,null);
      if(prev!==undefined){
        assert.ok(Math.abs(h-prev)<.207,'ledge at '+[x,z,h-prev]);
        if(prev-h>.12)steps++;
      }
      prev=h;
    }
    assert.equal(steps,77);
  }
  // Traversing the closed polyline must not change a walker's shoulder
  // position abruptly as its fractional position wraps back to zero.
  const cum=[0];
  for(let i=1;i<ring.pts.length;i++){
    const [x,z]=ring.pts[i-1],[u,v]=ring.pts[i];
    cum.push(cum.at(-1)+Math.hypot(u-x,v-z));
  }
  const total=cum.at(-1),pre={road:ring,cum,total,closed:true};
  for(const dir of [-1,1]){
    const laneOffset=dir*1.26,a={pre,u:0,speed:1/total,dir,laneOffset};
    let last;
    for(let i=-50;i<=50;i++){
      const p=streetStep(a,i*.02),x=p.x-p.tz*laneOffset,z=p.z+p.tx*laneOffset;
      if(last)assert.ok(Math.hypot(x-last.x,z-last.z)<.04);
      last={x,z};
    }
  }
});
