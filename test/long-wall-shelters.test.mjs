import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Matrix4,Raycaster,PerspectiveCamera,BufferAttribute} from 'three/webgpu';
import {campRow,campPoint} from '../src/city/long-wall-camp.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {ANCIENT_ROADS,LONG_WALLS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {SHOTS} from '../tools/city-views.mjs';

const world=new AthensCollisionWorld();
let camp,far,ground,south;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    const walls=buildAthensFortifications();
    walls.updateMatrixWorld(true);
    camp=walls.getObjectByName('long-walls:households');
    south=walls.getObjectByName('long-wall-south');
    far=walls.getObjectByName('long-walls-refugee-shelters');
    const basin=buildAtticaBasinGeometry();
    const samples=new BufferAttribute(basin.attributes.position.array.subarray(385**2*3),3);
    ground=terrainSurface(samples,heightAt);
    world.populateMonumentsAndProps();
    world.populateFortificationWalls();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('every household replaces one kit and the remaining instance streams stay aligned',()=>{
  const [linen,wood,pots]=far.children;
  const a=new Matrix4(),b=new Matrix4();
  assert.equal(linen.count+campRow.length,360);
  assert.equal(linen.count,wood.count);
  assert.equal(linen.count,pots.count);
  for(let i=0;i<linen.count;i++){
    linen.getMatrixAt(i,a);
    for(const mesh of [wood,pots]){
      mesh.getMatrixAt(i,b);
      assert.ok(a.equals(b));
    }
    const [x,,z]=a.elements.slice(12,15);
    assert.ok(campRow.every(p=>Math.hypot(p.x-x,p.z-z)>7));
  }
});

test('the canvas hems follow the actual sloping basin triangles and clear both road and wall',()=>{
  const highway=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');
  const p=new Vector3();
  let triangles=0,buried=0;
  for(const m of camp.children){
    const g=m.geometry;
    triangles+=g.index.count/3;
    const {position,uv}=g.attributes;
    assert.equal(position.count,uv.count);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    if(m.name!=='long-walls:linen')continue;
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      const lift=p.y-ground(p.x,p.z);
      assert.ok(lift>-.085);
      if(lift<.09){
        assert.ok(lift<-.05,'loose hem at '+p.toArray());
        buried++;
      }
      assert.ok(distToPolylineWithTangent(p.x,p.z,highway.pts).dist>15);
      assert.ok(distToPolylineWithTangent(p.x,p.z,LONG_WALLS.south).dist>2);
    }
  }
  // Two skirts of twelve panels, two five-panel door flaps and eight
  // panels across the back meet the ground at two corners apiece.
  assert.equal(buried,2*(24+10+8)*campRow.length);
  assert.ok(triangles<14500&&camp.children.length===4);
});

test('a walker can pass the front poles, but cannot step through the canvas',()=>{
  for(const p of campRow){
    for(let i=0;i<=25;i++){
      const q=campPoint(p,0,i*.19);
      assert.equal(world.resolveCapsule(...q,ground(...q)).hitTag,null);
    }
    for(const side of [-1,1]){
      const q=campPoint(p,side*p.half,0);
      assert.equal(world.resolveCapsule(...q,ground(...q)).hitTag,'camp:fabric');
    }
  }
});

test('canvas drape and dust colours are continuous across each sewn panel',()=>{
  const mesh=camp.getObjectByName('long-walls:linen');
  const {position,normal,color}=mesh.geometry.attributes;
  const corners=new Map();
  let continuous=0;
  for(let i=0;i<position.count;i++){
    const key=new Vector3().fromBufferAttribute(position,i).toArray().join(',');
    const n=new Vector3().fromBufferAttribute(normal,i);
    const c=new Vector3().fromBufferAttribute(color,i);
    assert.ok(Math.abs(n.length()-1)<1e-5);
    if(!corners.has(key))corners.set(key,{n,c});
    else{
      const prev=corners.get(key);
      // Distinct sheets meeting at a ridge retain a sharp crease.
      if(n.dot(prev.n)<.9)continue;
      assert.ok(n.distanceTo(prev.n)<1e-5);
      assert.ok(c.distanceTo(prev.c)<1e-5);
      continuous++;
    }
  }
  assert.ok(continuous>6000);
});

test('the Long Walls view is clear at the eye and frames a foreground shelter',()=>{
  const shot=SHOTS.find(s=>s.id===92);
  const [x,z]=shot.posXZ,[u,v]=shot.targetXZ;
  const camera=new PerspectiveCamera(shot.fov,16/9,.1,3500);
  camera.position.set(x,heightAt(x,z)+shot.dy,z);
  camera.lookAt(u,heightAt(u,v)+shot.tdy,v);
  camera.updateMatrixWorld();
  assert.equal(world.resolveCapsule(x,z,ground(x,z)).hitTag,null);
  const close=campRow.filter(p=>{
    const center=new Vector3(p.x,ground(p.x,p.z)+p.eave,p.z);
    const d=center.distanceTo(camera.position);
    const q=center.project(camera);
    return d<20&&q.z>0&&Math.abs(q.x)<.8&&Math.abs(q.y)<.8;
  });
  assert.equal(close.length,1);
  const ray=new Raycaster(camera.position,camera.getWorldDirection(new Vector3()));
  const [hit]=ray.intersectObject(camp,true);
  assert.ok(hit.distance>8&&hit.distance<42);
  // Grazing views at the underside of the 40 mm inner overhang once
  // saw the sky through a narrow strip above the drip course.
  for(const [u,v] of [[607,146],[610,147],[613,148]]){
    ray.setFromCamera({x:(u+.5)/720-1,y:1-(v+.5)/405},camera);
    const [overhang]=ray.intersectObject(south,true);
    assert.ok(overhang&&overhang.distance<45);
  }
});
