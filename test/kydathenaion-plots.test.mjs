import './support/old-plan.mjs';
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {
  kydathenaionTextiles,textileLanding,airingYard,airingTable,airingSite,
  benchSite,breadStand,bench,householdResidents,
} from '../src/city/kydathenaion.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,roadWidthAt,queryRoadReserve,isParcelExcluded} from '../src/city/athens_master_plan.js';
import {streetSegments} from '../src/city/house-approaches.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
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

test('the eastern courts leave a 2.4 m through lane between terraces and stair cheeks',()=>{
  const {archetypes,placements,terraces,stairTiers}=layout;
  const plots=[],point=new Vector3();
  const distance=({x,z})=>(z-55-.36*(x-285))/Math.hypot(1,.36);
  const near=p=>Math.hypot(p.x-285,p.z-55)<38;
  const inside=p=>Math.hypot(p.x-285,p.z-55)<23;
  function plan(p,parts){
    const b=new Box3(),matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    for(const g of parts){
      if(!g?.isBufferGeometry)continue;
      g.computeBoundingBox();
      b.union(g.boundingBox);
    }
    const corners=[];
    for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){
      point.set(x,0,z).applyMatrix4(matrix);
      if(inside(p)){
        assert.ok(Math.sign(distance(p))*distance(point)>1.2);
        assert.ok(queryRoadReserve(point.x,point.z).clearance>34);
        assert.ok(!isParcelExcluded(point.x,point.z,1));
      }
      corners.push(point.clone());
    }
    return {p,corners};
  }
  for(const [i,list] of placements.entries())for(const p of list.filter(near))
    plots.push(plan(p,Object.values(archetypes[i])));
  assert.equal(plots.filter(({p})=>inside(p)).length,4);
  const nearest=p=>Math.min(...plots.map(({p:q})=>Math.hypot(p.x-q.x,p.z-q.z)));
  for(const t of [terraces,...stairTiers]){
    const g=t.geometry();
    for(const p of t.placements.filter(near)){
      const plot=plots.find(({p:q})=>Math.hypot(p.x-q.x,p.z-q.z)===nearest(p));
      plot.corners.push(...plan(p,[g]).corners);
    }
  }
  // Test separating axes on envelope corners, including projecting roofs.
  for(const a of plots.filter(({p})=>inside(p)))for(const b of plots){
    if(a===b)continue;
    const axes=[a.p.rotY,b.p.rotY,a.p.rotY+Math.PI/2,b.p.rotY+Math.PI/2];
    const gap=angle=>{
      const projection=({x,z})=>x*Math.cos(angle)-z*Math.sin(angle);
      const u=a.corners.map(projection),v=b.corners.map(projection);
      return Math.max(Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u));
    };
    assert.ok(Math.max(...axes.map(gap))>1.5,'clear to '+b.p.x+', '+b.p.z);
  }
});
