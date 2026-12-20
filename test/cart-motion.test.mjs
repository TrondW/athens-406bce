import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Group,Raycaster,Vector3} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {CART_ROUTES,HALF_TRACK} from '../src/city/cart-routes.js';
import {advanceCart,cartPath,cartPose,sampleRoadAt,seatMovingCart,tireRadius} from '../src/living/cart-motion.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('cart routes retain the surveyed centreline and steer both wheels through each bend',()=>{
  let turns=0;
  for(const {roadId,lane} of CART_ROUTES){
    const road=ANCIENT_ROADS.find(r=>r.id===roadId);
    const path=cartPath(road);
    for(const {start,x,z} of path.legs.slice(1)){
      const centre=sampleRoadAt(path,start/path.total);
      assert.ok(Math.hypot(centre.x-x,centre.z-z)<1e-8);
      for(const w of [lane-HALF_TRACK,lane+HALF_TRACK]){
        let last;
        for(let i=-140;i<=140;i++){
          // A 25 mm advance is approximately one frame at 60 Hz.
          const p=sampleRoadAt(path,(start+.025*i)/path.total);
          const u=p.x-p.tz*w,v=p.z+p.tx*w;
          assert.ok(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-8);
          if(last){
            assert.ok(Math.hypot(u-last.u,v-last.v)<.05,roadId+' at '+[x,z]);
            assert.ok(Math.hypot(p.tx-last.tx,p.tz-last.tz)<.02);
          }
          last={u,v,tx:p.tx,tz:p.tz};
        }
      }
      turns++;
    }
  }
  assert.ok(turns>60);
});

test('at both ends of each road the ox walks around the axle instead of changing sides in one frame',()=>{
  for(const {roadId,lane} of CART_ROUTES){
    const pre=cartPath(ANCIENT_ROADS.find(r=>r.id===roadId));
    for(const dir of [1,-1]){
      const end=dir===1?.94:.06;
      const cart={dir,pre,lane,u:end-dir*.2/pre.total,turn:0};
      let last;
      for(let i=0;i<490;i++){
        const {x,z,tx,tz}=cartPose(cart);
        const ox=new Vector3(x+2.72*tx,0,z+2.72*tz);
        if(last)assert.ok(last.distanceTo(ox)<.04);
        last=ox;
        advanceCart(cart,.025);
      }
      assert.equal(cart.dir,-dir);
      assert.equal(cart.turn,0);
      assert.ok((end-cart.u)*dir>0);
    }
  }
});

test('both iron bands and the draught animal follow pitched ground in either direction',()=>{
  const cart=new Group(),point=new Vector3();
  for(const yaw of [.26,1.48,3.98,5.31])for(const grade of [-.63,-.3,0,.27,.64]){
    const tx=Math.sin(yaw),tz=Math.cos(yaw);
    const floor=(x,z)=>31+grade*(x*tx+z*tz)+.18*(x*tz-z*tx);
    seatMovingCart(cart,0,0,tx,tz,(x,z,contact)=>{
      assert.equal(contact,'wheel');
      return floor(x,z);
    });
    cart.updateMatrix();
    function clearance(w,y,z){
      point.set(w,y,z).applyMatrix4(cart.matrix);
      return point.y-floor(point.x,point.z);
    }
    for(const w of [-HALF_TRACK,HALF_TRACK]){
      const d=clearance(w,.56-tireRadius,.05);
      assert.ok(d>-.007&&d<.001,'wheel clearance '+d);
    }
    assert.ok(Math.abs(clearance(0,0,2.72))<.001);
  }
});

test('the draft shafts meet the deck and yoke, and turning wheels travel different distances',t=>{
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const data=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url))).buffer;
  const traffic=offlineMonument(()=>buildAthensLivingTraffic({},()=>0,data));
  const wagon=traffic.group.getObjectByName('athens-traffic:ox-cart-2');
  const [body,,,left,right]=wagon.children;
  for(const wheel of [left,right])assert.ok(wheel.castShadow&&wheel.userData.castShadow);
  // Ray through the centres of both joints. Intersect the shaft
  // and its support separately so a gap cannot hide in the silhouette.
  body.material.side=DoubleSide;
  const probe=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const n=body.geometry.attributes.position.count;
  function span(start){
    body.geometry.setDrawRange(start,36);
    const hits=probe.intersectObject(body,false);
    assert.ok(hits.length>=2);
    return [hits.at(-1).point.y,hits[0].point.y];
  }
  for(const side of [-1,1])for(const z of [1.03,2.95]){
    probe.ray.origin.set(side*.44,2,z);
    const [a,b]=span(n-(side<0?108:72)),[c,d]=span(z<2?0:n-36);
    assert.ok(Math.min(b,d)-Math.max(a,c)>.01);
  }
  body.geometry.setDrawRange(0,n);
  let moved=false;
  for(let i=1;i<=75;i++){
    traffic.update(.08*i,.08);
    if(Math.abs(left.rotation.x-right.rotation.x)>.05){moved=true;break;}
  }
  assert.ok(moved);
});

test('pitching over a rise rolls the bands without dragging the contact patch',t=>{
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const data=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url))).buffer;
  const ground=(x,z)=>.078*Math.sin(2.36*z+.12*x)+.12*x;
  const traffic=offlineMonument(()=>buildAthensLivingTraffic({},ground,data));
  const wagon=traffic.group.getObjectByName('athens-traffic:ox-cart-0');
  const wheels=wagon.children.slice(3,5),axis=new Vector3(1,0,0);
  const forward=()=>new Vector3(0,0,1).applyQuaternion(wagon.quaternion);
  wagon.updateMatrixWorld();
  const slip=[0,0];
  for(let i=1;i<=240;i++){
    // Mark the lowest point in each wheel's own coordinates, then
    // follow that same point through the next frame of the simulation.
    const points=wheels.map(w=>new Vector3(0,-tireRadius,0).applyAxisAngle(axis,-w.rotation.x));
    const before=points.map((p,j)=>p.clone().applyMatrix4(wheels[j].matrixWorld));
    const heading=forward();
    traffic.update(i/60,1/60);
    wagon.updateMatrixWorld();
    heading.add(forward()).normalize();
    for(let j=0;j<2;j++){
      const movement=points[j].applyMatrix4(wheels[j].matrixWorld).sub(before[j]);
      slip[j]+=Math.abs(movement.dot(heading));
    }
  }
  assert.ok(slip.every(m=>m<.003),'cumulative slip in metres '+slip);
});
