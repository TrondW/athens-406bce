import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {once} from 'node:events';
import {Float32BufferAttribute, Group, MeshStandardMaterial} from 'three';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {ANCIENT_ROADS,isCivicOrWaterExcluded,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {HERO_ENTERABLE_BUILDINGS as houses} from '../src/streaming/interior_streamer.js';
import {createGroundDressing,seatGroundTile,terrainSurface} from '../src/world/ground-dressing.js';
import {planGroundTile,buildGroundTile,TILE} from '../src/world/ground-dressing-plan.js';

const workshop={ix:11,iz:1,seed:406,houses};

test('a module worker produces the same drift in a transferred tile, independently of travel direction',async()=>{
  // Node's worker uses parentPort in place of the browser WorkerGlobalScope.
  const source=`
    import {parentPort} from 'node:worker_threads';
    globalThis.self={postMessage:(data, transferable)=>parentPort.postMessage(data, transferable)};
    await import('${new URL('../src/world/ground-dressing-worker.js',import.meta.url)}');
    parentPort.on('message', data => self.onmessage({data}));
  `;
  const worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(source)));
  try {
    const street={...workshop,ix:-11,iz:-31,edges:true,stubble:true,footings:[{cx:-200,cz:-603,halfW:4,halfD:4,rotY:-.1}]};
    assert.ok(buildGroundTile(street).spring.length>0);
    for(const tile of [workshop,street,{...workshop,ix:-24,iz:-13},{ix:40,iz:-8,seed:406,stubble:true},workshop]){
      worker.postMessage(tile);
      const [output]=await once(worker,'message');
      assert.deepEqual(output,buildGroundTile(tile));
    }
    assert.notDeepEqual(planGroundTile(workshop),planGroundTile({...workshop,seed:'different'}));
  } finally {await worker.terminate()}
});

test('drifts leave the traffic lane, courtyards, thresholds, wet ground and civic sites clear',()=>{
  const pieces=[];
  for(const road of ANCIENT_ROADS){
    for(const [x,z] of road.pts){
      const options={...workshop,ix:Math.floor(x/TILE),iz:Math.floor(z/TILE)};
      pieces.push(...planGroundTile(options));
    }
  }
  pieces.push(...planGroundTile(workshop));
  assert.ok(pieces.length>500);
  assert.deepEqual([...new Set(pieces.map(p=>p.kind))].sort(),['chip','leaf','sherd','straw']);
  assert.ok(pieces.some(p=>p.kind==='sherd' && Math.hypot(p.x-235.5,p.z-22)<11));
  assert.deepEqual(planGroundTile({ix:0,iz:0,seed:406}),[]);
  for(const {x,z} of pieces) {
    assert.ok(queryNearestRoad(x,z).clearance>.4);
    assert.equal(isCivicOrWaterExcluded(x,z),false);
    for(const h of houses) {
      const u=Math.cos(h.rotY)*(x-h.x)-Math.sin(h.rotY)*(z-h.z);
      const v=Math.sin(h.rotY)*(x-h.x)+Math.cos(h.rotY)*(z-h.z);
      assert.ok(Math.abs(u)>h.w/2 || Math.abs(v)>h.d/2);
      assert.ok(Math.abs(u)>1.95 || Math.abs(v-h.d/2)>3.6);
    }
  }
});

test('triangular terrain interpolation respects a non-planar quad and its shared diagonal',()=>{
  const p=new Float32BufferAttribute([-1,10,-1, 1,11,-1, -1,11,1, 1,9,1],3);
  const y=terrainSurface(p,()=>-1);
  assert.equal(y(-.5,-.5),10.5);
  assert.equal(y(0,0),11);
  assert.equal(y(.5,.5),10);
  assert.equal(y(1.01,0),-1);
  p.setX(0,-1.3);
  assert.ok(Number.isNaN(y(0,0)));
});

test('every piece seats against the slope and the stream rejects steps, cliffs, water and buildings',()=>{
  const x0=230,z0=30;
  const terrain=(x,z)=>72+.18*(x-x0)-.14*(z-z0);
  const ground={heightAt:terrain,surface:terrain,walkableHeightAt:terrain};
  const seat=(changes={})=>seatGroundTile(buildGroundTile(workshop),{...ground,...changes},x0,z0);
  const g=seat(),p=g.attributes.position;
  assert.ok(g.boundingSphere.radius<TILE);
  assert.equal(p.count,g.attributes.color.count);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  assert.ok(g.attributes.color.array.every(c=>c>=0 && c<=1));
  let start=0;
  const {anchors}=buildGroundTile(workshop);
  for(let k=2;k<anchors.length;k+=3) {
    let lowest=Infinity;
    for(let n=start;n<anchors[k]/3;n++) {
      lowest=Math.min(lowest,p.getY(n)-terrain(x0+p.getX(n),z0+p.getZ(n)));
    }
    assert.ok(lowest<=.0001 && lowest>-.006);
    start=anchors[k]/3;
  }
  const world=new AthensCollisionWorld();
  world.addOBB({cx:x0,cz:z0,halfW:18,halfD:18});
  assert.equal(seat({collisionWorld:world}),null);
  assert.equal(seat({walkableHeightAt:(x,z)=>terrain(x,z)+.16}),null);
  assert.equal(seat({surface:()=>-1}),null);
  assert.equal(seat({surface:x=>x*2,heightAt:x=>x*2,walkableHeightAt:x=>x*2}),null);
  // Dropping an obstacle must compact all subsequent colour and position
  // attributes together. A passing cart should not alter static coverage.
  const {colours}=buildGroundTile(workshop);
  const step=seat({walkableHeightAt:(x,z)=>terrain(x,z)+(x===anchors[0] ? .19 : 0)});
  assert.deepEqual(step.attributes.color.array,colours.slice(anchors[2]));
  const cart=seat({collisionWorld:{resolveCapsule:()=>({hitCount:1,hitTag:'traffic:ox-cart-0'})}});
  assert.deepEqual(cart.attributes.position.array,p.array);
  step.dispose();
  cart.dispose();
  g.dispose();
});

test('if module workers are unavailable the same nearest tile still arrives', {timeout:2000}, async t=>{
  const previous=globalThis.Worker;
  globalThis.Worker=class {constructor(){throw new Error('Workers disabled')}};
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker});
  const root=new Group();
  const stream=createGroundDressing({root,heightAt:()=>72,entries:houses.map(spec=>({spec}))});
  t.after(()=>stream.dispose());
  const layer=root.getObjectByName('roadside-drifts');
  const loaded=new Promise(resolve=>layer.addEventListener('childadded',resolve));
  stream.update(230,30);
  await loaded;
  assert.equal(layer.children[0].name,'roadside-11,1');
  assert.equal(layer.children[0].geometry.attributes.position.count,buildGroundTile(workshop).points.length/3);
});

test('an old worker response cannot land in another district and released tiles free their geometry',t=>{
  const previous=globalThis.Worker, pending=[];
  let stopped=false;
  globalThis.Worker=class {
    postMessage(job){pending.push(()=>this.onmessage({data:buildGroundTile(job)}))}
    terminate(){stopped=true}
  };
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker});
  const root=new Group();
  root.position.set(-220,-70,-30);
  const stream=createGroundDressing({root,heightAt:()=>72,entries:houses.map(spec=>({spec}))});
  const layer=root.getObjectByName('roadside-drifts');
  const flush=()=>{while(pending.length)pending.shift()()};
  stream.update(230,30);
  stream.update(-670,-760);
  flush();
  assert.ok(layer.children.length>0 && layer.children.length<16);
  let freed=0;
  for(const mesh of layer.children) {
    assert.ok(mesh.material instanceof MeshStandardMaterial);
    assert.ok(Math.hypot(mesh.position.x+670,mesh.position.z+760)<39);
    mesh.geometry.addEventListener('dispose',()=>freed++);
  }
  const size=layer.children.length;
  stream.update(-670,-760);
  assert.equal(pending.length,0);
  stream.update(230,30);
  assert.equal(freed,size);
  stream.dispose();
  flush();
  assert.equal(stopped,true);
  assert.equal(root.children.length,0);
  assert.equal(layer.children.length,0);
});
