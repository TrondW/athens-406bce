import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three';
import {buildPnyxPhase1} from '../src/world/athens_monuments.js';
import {buildPnyx,pnyxPlan} from '../src/arch/pnyx.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {districtFinish} from '../pipeline/district-views.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

let assembly,walk,ground,p;
const world=new AthensCollisionWorld();
const at=(x,z)=>assembly.localToWorld(new Vector3(x,0,z));
const level=(x,z)=>{
  const q=at(x,z);
  return walk(q.x,q.z)-q.y;
};
const hit=(x,z,y)=>{
  const q=at(x,z);
  return world.resolveCapsule(q.x,q.z,q.y+y).hitTag;
};

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    p=pnyxPlan(heightAt);
    assembly=offlineMonument(buildPnyxPhase1);
    assembly.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:assembly},{people:false}).walkableHeightAt;
    ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('first assembly has a straight central wall and two 11 m returns bending uphill',()=>{
  assert.deepEqual(p.runs.map(r=>r.length),[11,56,11]);
  for(const [i,run] of p.runs.entries()){
    const angle=run.yaw*180/Math.PI;
    assert.ok(Math.abs(angle-(i-1)*60)<.001);
    for(const sign of [-1,1]){
      const [x,z]=p.point(run,sign*run.length/2);
      assert.ok(Math.abs(z-p.edge(x))<.001);
    }
  }
  assert.ok(!assembly.getObjectByName('pnyx:rock-cut-bema'));
  assert.ok(!assembly.getObjectByName('pnyx:bema-tripods'));
  assert.ok(assembly.getObjectByName('pnyx:analemma'));
  assert.equal(hit(0,p.wall,p.ground(0,p.wall)),'monument:pnyx-wall');
});

test('the speaker can approach the low platform from the wings or cross it without a drop',()=>{
  for(const x of [-1.96,-.87,0,.87,1.96]){
    let prev=level(x,5);
    for(let z=5;z<=21.5;z+=.046){
      const y=level(x,z);
      assert.ok(Math.abs(y-prev)<.183,'height change '+(y-prev)+' at '+x+', '+z);
      assert.equal(hit(x,z,y),null);
      prev=y;
    }
  }
  let last=level(-28,17.4);
  for(let x=-28;x<=28;x+=.049){
    const y=level(x,17.4);
    assert.ok(Math.abs(y-last)<.183,'height change at '+x);
    assert.equal(hit(x,17.4,y),null);
    last=y;
  }
  assert.ok(Math.abs(level(0,18.7)-p.floor-2*p.bema.step)<.001);
});

test('wing approaches stay open and audience ground stays free of seating',()=>{
  for(const x of [-31,-28,-15,-9,9,15,28,31]){
    let prev=level(x,3);
    for(let z=3;z<=p.edge(x)-.62;z+=.1){
      const y=level(x,z),q=at(x,z);
      assert.ok(Math.abs(y-prev)<.09);
      assert.equal(hit(x,z,y),null);
      assert.ok(y+q.y-ground(q.x,q.z)>-.016);
      prev=y;
    }
  }
  for(const b of p.benches){
    assert.equal(hit(b.x,b.z,p.floor),'monument:pnyx-bench');
    assert.ok(Math.abs(p.soil(b.x,b.z)-p.floor)<.002);
  }
});

test('trampled fill shares smooth normals without changing the grade, diagonals or retaining edge',()=>{
  const earth=assembly.getObjectByName('pnyx:earth').geometry;
  const {position,normal}=earth.attributes;
  const grid=new Map(),lip=new Set();
  const key=(x,z)=>x+','+z;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    const n=new Vector3().fromBufferAttribute(normal,i);
    assert.ok(Math.abs(n.length()-1)<1e-5);
    if(Math.abs(n.y)<1e-6){
      assert.ok(Math.abs(z-p.edge(x))<1e-5);
      if(Math.abs(y-p.soil(x,z))<1e-5)lip.add(key(x,z));
      continue;
    }
    assert.ok(n.y>0);
    assert.ok(Math.abs(y-p.soil(x,z))<1e-5);
    assert.ok(!grid.has(key(x,z)),'split earth normal at '+key(x,z));
    grid.set(key(x,z),i);
  }
  assert.ok(lip.size>100);
  for(const point of lip)assert.ok(grid.has(point),'missing top at '+point);
  // Keep the (0,0) to (1,1) diagonal used to seat the chips.
  const index=earth.index.array;
  let cells=0;
  for(let k=0;k<index.length;k+=6){
    const [a,b,c,d,e,f]=index.subarray(k,k+6);
    if(normal.getY(a)<1e-6)continue;
    assert.equal(a,d);
    assert.equal(c,e);
    assert.equal(position.getX(a),position.getX(b));
    assert.equal(position.getX(c),position.getX(f));
    assert.ok(position.getX(c)>position.getX(a));
    assert.ok(position.getZ(b)>position.getZ(a)&&position.getZ(c)>position.getZ(f));
    cells++;
  }
  assert.ok(cells>4000);
});

test('limestone chips along the central approach are embedded in the fill and leave a clear path',()=>{
  const earth=assembly.getObjectByName('pnyx:earth');
  const chips=assembly.getObjectByName('pnyx:verge-rock').geometry;
  const pos=chips.attributes.position,down=new Vector3(0,-1,0);
  let embedded=0,raised=0;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    if(Math.abs(x)>2.2||z<11||z>15.8)continue;
    assert.ok(Math.abs(x)>.86);
    const q=at(x,z);
    q.y+=pos.getY(i)+.08;
    const hit=new Raycaster(q,down,0,.12).intersectObject(earth)[0];
    assert.ok(hit);
    const relief=hit.distance-.08;
    assert.ok(relief>-.016&&relief<.027,'fragment at '+x+', '+z+' is '+relief+' m above the fill');
    if(relief<0)embedded++;
    else raised++;
  }
  assert.ok(embedded>10&&raised>10);
});

test('the light bake and runtime share the same local meshes and the jug stands on the bench',()=>{
  const {mb}=buildPnyx(heightAt);
  for(const [key,batch] of Object.entries(mb)){
    const name={limestone:'analemma',rock:'verge-rock',clay:'pottery',wax:'black-gloss-and-wax'}[key]??key;
    const mesh=assembly.getObjectByName('pnyx:'+name);
    const {position}=mesh.geometry.attributes;
    assert.deepEqual(position.array,batch.P.array,key);
    assert.deepEqual(mesh.geometry.attributes.normal.array,batch.N.array,key);
    assert.ok(position.array.every(Number.isFinite),key);
  }
  const jug=assembly.getObjectByName('pnyx:pottery');
  jug.geometry.computeBoundingBox();
  const bottom=jug.geometry.boundingBox.min.y;
  assert.ok(Math.abs(bottom-p.floor-.469)<.001);
});

test('the uphill face of the uppermost stones closes the gap above the earth fill',()=>{
  const wall=assembly.getObjectByName('pnyx:analemma');
  const direction=at(0,1).sub(at(0,0)).normalize();
  let hits=0;
  for(let i=-50;i<=50;i++){
    const x=i*.105;
    const origin=at(x,p.wall-1);
    origin.y+=p.floor+.05;
    const ray=new Raycaster(origin,direction,0,.85);
    if(ray.intersectObject(wall).length)hits++;
  }
  // A few of the rays fall into the narrow joints between blocks.
  assert.ok(hits>93,'only '+hits+' of 101 rays met a stone back');
});

test('the pad rests on the seat and its woven edge clears both the jug and the bench lip',()=>{
  const b=p.benches[1],center=at(b.x,b.z);
  const jug=assembly.getObjectByName('pnyx:pottery');
  jug.geometry.computeBoundingBox();
  let contacts=0;
  for(const [name,finish] of [['cloth','madderCloth'],['linen','linenSack']]){
    const mesh=assembly.getObjectByName('pnyx:'+name);
    assert.equal(districtFinish(mesh),finish);
    const {position,normal,uv}=mesh.geometry.attributes;
    assert.ok(uv.array.every(Number.isFinite));
    assert.ok(normal.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i)-p.floor;
      const depth=(x-b.x)*Math.sin(b.yaw)+(z-b.z)*Math.cos(b.yaw);
      assert.ok(Math.abs(depth)<.228 && x>jug.geometry.boundingBox.max.x);
      assert.ok(y>.4689 && y<.57);
      if(y<.4691)contacts++;
    }
  }
  assert.ok(contacts>75);
  assert.equal(world.resolveCapsule(center.x,center.z,center.y+p.floor).hitTag,'monument:pnyx-bench');
});

test('the eastern approach looks across the dais without obstructions',()=>{
  const [x,z,yaw,pitch]=selectLocation('pnyx').views.find(v=>v.id==='pnyx').walk;
  const eye=new Vector3(x,walk(x,z)+1.68,z);
  const aim=at(0,p.bema.z);
  aim.y+=p.floor+2*p.bema.step+.02;
  const ray=aim.clone().sub(eye);
  const direction=new Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  assert.ok(ray.angleTo(direction)<.08);
  const sight=new Raycaster(eye,ray.clone().normalize(),0,ray.length());
  assert.equal(sight.intersectObject(assembly,true).length,0);
});
