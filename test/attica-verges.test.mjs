import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {fieldStubble} from '../src/world/field-stubble.js';
import {planStubble,TILE} from '../src/world/ground-dressing-plan.js';
import {basinGroves} from '../src/world/basin-groves.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {LONG_WALLS,distToPolylineWithTangent,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {highwayMargins} from '../src/city/wall-margin.js';
import {nearFieldPath} from '../src/city/field-paths.js';
import {dipylonSpring} from '../src/city/dipylon-spring.js';
import {runoff,outerPlaster} from '../src/city/curtain-runoff.js';
import {beamSpacing} from '../src/city/kerameikos-walk.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const vacant=plantingClearance();

test('both interurban roads have rooted verges through the final walkable sector',()=>{
  const margin=highwayMargins(atticaGround,vacant);
  for(const [name,items] of Object.entries(margin)){
    const ends=new Set();
    for(const {x,y,z,scale} of items){
      const r=scale*(name==='stone' ? .32 : .55);
      const {road,clearance}=queryNearestRoad(x,z);
      assert.ok(clearance>r&&vacant(x,z,r)&&y>.35);
      assert.equal(y,atticaGround(x,z));
      if(x< -3600)ends.add(road.id);
    }
    assert.deepEqual(ends,new Set(['peiraic_road','piraeus_highway']));
  }
});

test('outlying copses respect the walls, memorials, roads and actual basin surface',()=>{
  const stands=basinGroves(atticaGround);
  assert.deepEqual(stands,basinGroves(atticaGround));
  const remote=new Set();
  for(const {x,y,z,route} of stands.trees){
    assert.ok(queryNearestRoad(x,z).clearance>=6);
    assert.ok(!nearFieldPath(x,z,4));
    assert.ok(!touchesBurialPlot(x,z,4));
    for(const wall of Object.values(LONG_WALLS))
      assert.ok(distToPolylineWithTangent(x,z,wall).dist>=13);
    assert.equal(y,atticaGround(x,z)-.32);
    if(x< -3600)remote.add(route);
  }
  assert.ok(remote.has('basin')&&remote.has('peiraic_road')&&remote.has('piraeus_highway'));
  assert.ok(stands.shrubs.length>0);
  for(const {x,y,z} of stands.shrubs)assert.equal(y,atticaGround(x,z)-.069);
});

test('stubble and scrub use the same soil triangle and release with the streamed tile',()=>{
  const field=fieldStubble(heightAt,vacant),matrix=new Matrix4();
  let released=0,disposed=0,shape;
  for(const [ix,iz] of [[-160,86],[-191,46],[-64,10],[95,-88],[180,-47]]){
    const tile={ix,iz,x:TILE*(ix+.5),z:TILE*(iz+.5),key:ix+','+iz,seed:406};
    const batch=field.plant(planStubble(tile),tile),[patch]=batch.children;
    assert.ok(patch.count>0&&patch.count<=14);
    assert.equal(batch.material,patch.material);
    if(!shape){
      shape=patch.geometry;
      shape.addEventListener('dispose',()=>disposed++);
    }
    assert.equal(shape,patch.geometry);
    batch.updateMatrixWorld();
    for(const m of [batch,patch]){
      assert.ok(m.userData.filteredTrees&&!m.castShadow);
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);
        const {x,y,z}=new Vector3().setFromMatrixPosition(matrix).applyMatrix4(m.matrixWorld);
        assert.ok(Math.abs(atticaGround(x,z)-y)<.0001);
        assert.ok(queryNearestRoad(x,z).clearance>1.3);
        assert.ok(!nearFieldPath(x,z,.5));
      }
    }
    patch.addEventListener('dispose',()=>released++);
    batch.dispose();
  }
  assert.equal(released,5);
  assert.equal(disposed,0);
  field.dispose();
  assert.equal(disposed,1);
});

test('clay outlets fit between joists, miss towers and leave continuous plaster on a grade',()=>{
  const stations=Array.from({length:21},(_,i)=>({x:5*i,y:46+.2*i,z:0,d:i*5}));
  const {outlets,tiles}=runoff(stations,[{at:47,half:3}],1.6,10.64,123);
  assert.ok(outlets.size>=4);
  for(const {at} of outlets.values()){
    assert.ok(Math.abs(at-47)>4.25);
    assert.ok(Math.abs((at/beamSpacing)%1-.5)<1e-8);
  }
  tiles.computeBoundingBox();
  const {min,max}=tiles.boundingBox;
  assert.ok(max.z> -1.6&&min.z< -2.3);
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],pos=[],norm=[],uv=[],colors=[];
    outerPlaster(a,b,outlets.get(a),[0,0,-1],8.72,1.92,1.6,pos,norm,uv,colors);
    assert.ok(colors.length===pos.length&&colors.every(c=>c>=0&&c<=255));
    let area=0,tall=0;
    for(let j=0;j<pos.length;j+=9){
      const p=new Vector3().fromArray(pos,j);
      const u=new Vector3().fromArray(pos,j+3).sub(p),v=new Vector3().fromArray(pos,j+6).sub(p);
      if(Math.abs(u.x)>1&&Math.abs(v.y)>7)tall++;
      const cross=u.cross(v);
      assert.ok(cross.z<0);
      area-=cross.z*.5;
    }
    assert.ok(Math.abs(area-5*8.72)<1e-8&&tall>0);
  }
});

test('the Dipylon bowl and hydria stand on the head block clear of the jet',()=>{
  const group=dipylonSpring(()=>50,{});
  const stone=group.getObjectByName('dipylon-spring-stone');
  const ware=group.getObjectByName('dipylon-spring-vessels');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [x,z] of [[.318,.138],[-.29,.171]]){
    ray.ray.origin.set(x,1.2,z);
    const seat=ray.intersectObject(stone)[0].point.y;
    const base=ray.intersectObject(ware).at(-1).point.y;
    assert.ok(base<=seat&&seat-base<.012);
  }
  ray.ray.origin.set(0,1.2,.14);
  assert.equal(ray.intersectObject(ware).length,0);
});
