import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {kydathenaionTextiles,textileLanding} from '../src/city/kydathenaion.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,roadWidthAt} from '../src/city/athens_master_plan.js';
import {streetSegments} from '../src/city/house-approaches.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {districtFinish} from '../pipeline/district-views.mjs';

const group=kydathenaionTextiles();
group.updateMatrixWorld(true);
let layout;

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    layout=buildAthensNeighborhoods({layoutOnly:true});
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('the spinning basket stands on a real tread and clears the central 1.1 metres',()=>{
  const {stairTiers}=layout;
  const tier=stairTiers.find(t=>t.placements.some(p=>Math.hypot(p.x-textileLanding.x,p.z-textileLanding.z)<.0001));
  assert.ok(tier);
  const a=tier.placements.find(p=>Math.hypot(p.x-textileLanding.x,p.z-textileLanding.z)<.0001);
  for(const [key,value] of Object.entries(textileLanding))
    assert.ok(Math.abs(a[key]-value)<.0001,key);
  const mesh=group.getObjectByName('Kydathenaion:wicker-kalathos');
  const model=new Matrix4();
  mesh.getMatrixAt(0,model);
  const box=new Box3(),basket=mesh.geometry.attributes.position;
  for(let i=0;i<basket.count;i++)
    box.expandByPoint(new Vector3().fromBufferAttribute(basket,i).applyMatrix4(model));
  assert.ok(box.min.x>.55 && box.max.x<.83);
  const treads=tier.geometry(),pos=treads.attributes.position;
  const center=box.getCenter(new Vector3());
  const mat=new Matrix4().makeScale(a.scaleX,a.scaleY,1);
  const ground=new Box3();
  for(let i=0;i<pos.count;i++){
    const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat);
    if(Math.abs(v.y-box.min.y)<.0001&&Math.abs(v.x)<.831)ground.expandByPoint(v);
  }
  assert.ok(ground.containsPoint(new Vector3(center.x,ground.min.y,center.z)));
  assert.ok(box.min.z>ground.min.z && box.max.z<ground.max.z);
});

test('the rail and textiles stay against the house on the landward side of the lane',()=>{
  const segments=streetSegments(ANCIENT_ROADS);
  const point=new Vector3();
  for(const mesh of group.children){
    if(mesh.isInstancedMesh)continue;
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i);
      assert.ok(point.z<-.83);
      if(mesh.material.map)assert.ok(point.x>-.57);
      point.applyMatrix4(mesh.matrixWorld);
      const {x,z}=point;
      for(const r of segments){
        if(x<r.minX||x>r.maxX||z<r.minZ||z>r.maxZ)continue;
        const t=Math.max(0,Math.min(1,((x-r.x)*r.dx+(z-r.z)*r.dz)*r.inv));
        const d=Math.hypot(x-r.x-t*r.dx,z-r.z-t*r.dz);
        assert.ok(d>roadWidthAt(r.road,x,z)/2+.04);
      }
    }
  }
});

test('the three rail brackets penetrate the house facade by 1 to 3 cm',()=>{
  const {placements,archetypes}=layout;
  const a=placements[12].find(o=>Math.hypot(o.x-244.4,o.z+328.6)<2);
  const wall=new Mesh(archetypes[12].socle,new MeshBasicMaterial({side:DoubleSide}));
  wall.position.set(a.x,a.y,a.z);
  wall.rotation.y=a.rotY;
  wall.scale.set(a.scaleX,a.scaleY,a.scaleZ);
  wall.updateMatrixWorld(true);
  const rail=group.getObjectByName('Kydathenaion:timber-rail');
  const inward=new Vector3(-1,0,0).transformDirection(group.matrixWorld);
  for(const u of [1.305,2.865,4.217]){
    const eye=group.localToWorld(new Vector3(0,-.25,.35-u));
    const ray=new Raycaster(eye,inward,0,1);
    const face=ray.intersectObject(wall)[0];
    const contacts=ray.intersectObject(rail);
    const penetration=contacts.at(-1)?.distance-face?.distance;
    assert.ok(penetration>.01 && penetration<.03,'bracket at '+u+' bears '+penetration+' m');
  }
});

test('six flights keep the full road and an extra 30 cm clear at the edge',()=>{
  const {stairTiers}=layout;
  const segments=streetSegments(ANCIENT_ROADS);
  for(const [x,z] of [[-202,-600],[-209,-600],[248,-333],[-269,-666],[-188,-590],[-174,-588]]){
    const near=o=>Math.hypot(o.x-x,o.z-z)<2;
    const tier=stairTiers.find(t=>t.placements.some(near));
    const p=tier.placements.find(near);
    const matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    const pos=tier.geometry().attributes.position;
    const point=new Vector3();
    let margin=Infinity;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
      for(const r of segments){
        const dx=point.x-r.x,dz=point.z-r.z;
        const t=Math.max(0,Math.min(1,(dx*r.dx+dz*r.dz)*r.inv));
        const d=Math.hypot(dx-t*r.dx,dz-t*r.dz);
        if(d<10)margin=Math.min(margin,d-roadWidthAt(r.road,point.x,point.z)/2);
      }
    }
    assert.ok(margin>.30 && margin<2.0,'flight at '+x+', '+z+' has '+margin+' m to the edge');
  }
});

test('the entire Skambonidai through lane clears the houses, their terrace edges and stairs',()=>{
  const {archetypes,placements,terraces,stairTiers}=layout;
  const road=ANCIENT_ROADS.find(r=>r.id==='north_ring_street');
  const [[ax,az],[bx,bz]]=road.pts.slice(1,3);
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  const distance=({x,z})=>((z-az)*dx-(x-ax)*dz)/length;
  const near=p=>p.x>ax-15&&p.x<bx+15&&Math.abs(distance(p))<16;
  const point=new Vector3();
  let samples=0;
  function check(p,g){
    const pos=g.attributes.position;
    const matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    const side=Math.sign(distance(p));
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
      if(point.x<ax||point.x>bx||point.y<p.y-2.5)continue;
      const margin=side*distance(point)-roadWidthAt(road,point.x,point.z)/2;
      assert.ok(margin>.30,'street clearance at '+point.x+', '+point.z+' is '+margin);
      samples++;
    }
  }
  for(const [i,list] of placements.entries())for(const p of list.filter(near)){
    check(p,archetypes[i].wall);
    check(p,archetypes[i].socle);
  }
  for(const tier of [terraces,...stairTiers]){
    const mesh=tier.geometry();
    for(const p of tier.placements.filter(near))check(p,mesh);
  }
  assert.ok(samples>1000);
});

test('all four pieces receive their intended materials in the offline street view',()=>{
  assert.deepEqual(group.children.map(districtFinish),['cedar','madderCloth','linenSack','hempRope']);
});
