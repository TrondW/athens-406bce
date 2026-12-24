import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {eridanosBed} from '../src/world/eridanos-bed.js';
import {prepareNeighborhoodPlan,buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,SACRED_REACH,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,
  isInsideThemistocleanWall,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {reservesZ,zApproaches,zBases,zPoint} from '../src/city/kerameikos-z.js';
import {approachTexture,originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

const collision=new AthensCollisionWorld();
let house,layout,vacant;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null}),createElementNS:()=>({addEventListener(){}})};
    globalThis.Image=class {};
    layout=prepareNeighborhoodPlan();
    vacant=plantingClearance();
    const {group}=buildAthensNeighborhoods();
    assert.equal(group.userData.siteBases,layout.siteBases);
    house=group.getObjectByName('Kerameikos:Z2');
    house.updateMatrixWorld(true);
    collision.populateFortificationWalls();
    collision.populateMonumentsAndProps({animals:false});
    collision.populateStreetObstacles();
    collision.populateNeighborhoodHouses(group.userData.houseColliders);
    collision.populateNeighborhoodHouses(group.userData.siteBases);
  }finally{Object.assign(globalThis,{fetch,document,Image})}
});

test('the Z2 plot is reserved in the live plan and clear of other buildings',()=>{
  assert.deepEqual(house.userData.archaeology,{id:'east-z2',placement:'fitted',plan:'hypothesis'});
  const obstructions=layout.siteBases.filter(b=>b.id==='east-z2');
  assert.deepEqual(obstructions,zBases(heightAt));
  assert.equal(obstructions.length,10);
  for(const b of obstructions)assert.ok(reservesZ(b.cx,b.cz,b.rotY,b.halfW,b.halfD));
  for(const list of [layout.houseColliders,layout.stairBases,layout.hillsideBases,layout.yardBases]){
    for(const b of list)assert.ok(!reservesZ(b.cx,b.cz,b.rotY,b.halfW,b.halfD),JSON.stringify(b));
  }
});

test('the eaves, fittings and planted margins clear the curtain, Eridanos and roads',()=>{
  const point=new Vector3(),kinds=new Set(),stream=ANCIENT_STREAMS.eridanos;
  for(const mesh of house.children){
    // Household goods inside the rooms are checked in excavated-homes.test.mjs.
    if(mesh.name.includes(':fittings'))continue;
    kinds.add(classifyFinish(mesh.material,mesh));
    const {position,normal,uv}=mesh.geometry.attributes;
    assert.ok(position.count>0&&normal.count===position.count);
    assert.equal(uv.count,position.count);
    for(const attr of [position,normal,uv])assert.ok(attr.array.every(Number.isFinite),mesh.name);
    for(let i=0;i<position.count;i+=9){
      const {x,z}=point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      assert.ok(isInsideThemistocleanWall(x,z));
      assert.ok(distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>4.8);
      assert.ok(distToPolylineWithTangent(x,z,stream.pts).dist>stream.width/2+.9+1);
      assert.ok(queryNearestRoad(x,z).clearance>1);
    }
  }
  assert.deepEqual(kinds,new Set(['rubble','plaster','wood','roof','bronze','pottery','leaf']));
});

test('foot traffic on the dry bank joins Z2 to two neighbouring stair approaches',()=>{
  const {width:side,data}=approachTexture().image;
  const stream=ANCIENT_STREAMS.eridanos;
  const soil=(x,z)=>data[2*(Math.floor((z-originZ)*side/planSpan)*side+Math.floor((x-originX)*side/planSpan))+1];
  const [main,branch,entry]=zApproaches;
  for(const path of [main,branch]){
    const [x,z]=path.pts.at(-1);
    assert.ok(layout.landings.some(p=>p.front&&Math.hypot(x-p.x,z-p.z)<1.05));
  }
  assert.deepEqual(entry.pts[1],zPoint(5.72,-1));
  const street=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const approach=zApproaches.at(-1);
  assert.deepEqual(approach.pts[0],entry.pts[0]);
  assert.ok(distToPolylineWithTangent(...approach.pts.at(-1),street.pts).dist<street.width*.5);
  for(const {pts,width} of zApproaches)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z;
    const len=Math.hypot(dx,dz),steps=Math.ceil(len/.2);
    for(let j=0;j<=steps;j++){
      const u=x+dx*j/steps,v=z+dz*j/steps;
      assert.ok(soil(u,v)>32,'missing terrain wear at '+[u,v]);
      assert.equal(vacant(u,v,.45,true),false);
      assert.ok(distToPolylineWithTangent(u,v,stream.pts).dist>stream.width/2+.9+width/2);
      for(const offset of [-.35,0,.35]){
        const a=u+dz*offset/len,b=v-dx*offset/len;
        assert.equal(collision.resolveCapsule(a,b,heightAt(a,b)+.18).hitTag,null);
      }
    }
  }
});

test('the modeled water line is continuous through the separate gate slot',()=>{
  const {stage}=eridanosBed();
  let last=Infinity;
  for(let j=4;j<=9;j++){
    const [x,z]=SACRED_REACH[j-1],[u,v]=SACRED_REACH[j];
    for(let i=1;i<=100;i++){
      const a=x+(u-x)*i/100,b=z+(v-z)*i/100;
      const water=stage(a);
      assert.ok(water<last,'channel reverses at '+[a,b]);
      assert.ok(water>atticaGround(a,b,heightAt)+.13,'dry crossing at '+[a,b]);
      last=water;
    }
  }
});

const eye=(u,v)=>{
  const [x,z]=zPoint(u,v);
  return new Vector3(x,heightAt(x,z)+1.25,z);
};
const obstruction=(u,v)=>{
  const [x,z]=zPoint(u,v);
  return collision.resolveCapsule(x,z,heightAt(x,z)+.18).hitTag;
};
test('the lintelled opening leads into a walkable, unroofed court',()=>{
  const overhead=(u,v)=>new Raycaster(eye(u,v),new Vector3(0,1,0),0,8).intersectObject(house,true);
  assert.equal(overhead(3.25,3).length,0);
  assert.equal(overhead(5.72,-.99)[0].object.material.name,'z2-timber');
  for(const lane of [5.38,5.72,6.06]){
    const start=eye(lane,-3.6),dir=eye(lane,4.8).sub(start),len=dir.length();
    const hits=new Raycaster(start,dir.normalize(),0,len).intersectObject(house,true);
    assert.equal(hits.length,0,hits[0]?.object.name);
    for(let v=-3.6;v<=4.8;v+=.1)assert.equal(obstruction(lane,v),null);
  }
  for(const u of [-2,-.5,1,2,4,6,8])assert.equal(obstruction(u,3),null);
  for(const b of layout.siteBases.filter(b=>b.id==='east-z2')){
    if(b.collisionParts)continue;
    assert.equal(collision.resolveCapsule(b.cx,b.cz,heightAt(b.cx,b.cz)+.18).hitTag,'house');
  }
  // Doors of the four wings can be walked through, their walls cannot.
  for(const [u,v,du,dv] of [[-3.55,4.1,1,0],[-3.55,.8,1,0],[-1.845,-.35,0,1],[1.745,-.35,0,1],[9.1,.8,1,0],[9.1,3.8,1,0],[7,6.2,0,1],[3.37,6.2,0,1],[-.45,6.2,0,1],[-6.9,-3.1,0,1],[-3.6,9.1,1,0],[9.4,7.5,1,0]]){
    for(let t=-.7;t<=.71;t+=.1)assert.equal(obstruction(u+du*t,v+dv*t),null,'door at '+[u,v]+' step '+t.toFixed(1));
    const side=1.05;assert.equal(obstruction(u+dv*side-du*.15,v+du*side-dv*.15),'house','wall by '+[u,v]);
  }
});
