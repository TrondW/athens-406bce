import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,PerspectiveCamera,Triangle,Vector3} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {clearHouseRoots,plantingClearance} from '../src/world/house-clearance.js';
import {summerMeadows} from '../src/world/summer-meadow.js';
import {scrubShape} from '../src/world/basin-scrub.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {nearFieldPath} from '../src/city/field-paths.js';
import {LONG_WALLS,distToPolylineWithTangent,queryNearestRoad} from '../src/city/athens_master_plan.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const clear=clearHouseRoots([],heightAt,()=>false),vacant=plantingClearance();
const group=summerMeadows(heightAt,clear);
const mesh=group.getObjectByName('meadow-pasture-scrub');
const camera=new PerspectiveCamera(65,1.77,.1,3000);
const views=[[-1343,-977,1.215],[-3044,1530,2.272],[1697,-1702,2.36],[497,1097,.426],[-2055,1445,-.958]];

function select([x,z,yaw],rebase=false){
  const eye=new Vector3(x,atticaGround(x,z,heightAt)+1.72,z);
  group.position.set(0,0,0);
  if(rebase)group.position.copy(eye).negate();
  group.updateMatrixWorld();
  camera.position.copy(eye).add(group.position);
  camera.rotation.set(-.09,yaw,0,'YXZ');
  camera.updateMatrixWorld();
  selectForGL(mesh,camera,null);
  return eye;
}

test('each folded leaf, shoot and seed head shares a continuous path to a buried root',()=>{
  const close=scrubShape();
  for(const g of [mesh.geometry,close]){
    const {index,attributes:{position:p}}=g;
    const edges=Array.from({length:p.count},()=>[]);
    const connected=new Set();
    for(let i=0;i<p.count;i++)if(p.getY(i)<0)connected.add(i);
    const triangle=new Triangle();
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      triangle.setFromAttributeAndIndices(p,a,b,c);
      assert.ok(triangle.getArea()>1e-6);
      edges[a].push(b,c);
      edges[b].push(a,c);
      edges[c].push(a,b);
    }
    for(const i of connected)for(const j of edges[i])connected.add(j);
    assert.equal(connected.size,p.count);
    assert.ok(index.count/3<250);
  }
  close.dispose();
});

test('one low-cost leafy batch follows hillside and highway views, with roads and farmyards clear',()=>{
  assert.ok(mesh.userData.filteredTrees&&mesh.receiveShadow&&!mesh.castShadow);
  const {index,attributes:{position}}=mesh.geometry;
  const tri=new Triangle(),matrix=new Matrix4();
  assert.ok(index.count/3<200);
  for(let i=0;i<index.count;i+=3){
    tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2));
    assert.ok(tri.getArea()>1e-6);
  }
  for(const view of views){
    const eye=select(view);
    assert.ok(mesh.count>65&&mesh.count*index.count/3<60000);
    let tall=0;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const {x,y,z}=new Vector3().setFromMatrixPosition(matrix);
      assert.ok(Math.abs(y-atticaGround(x,z,heightAt))<.001);
      assert.ok(eye.distanceTo(new Vector3(x,y+.42,z))<88.01);
      assert.ok(queryNearestRoad(x,z).clearance>2.59&&vacant(x,z,.99)&&!nearFieldPath(x,z,1.59));
      for(const w of Object.values(LONG_WALLS))assert.ok(distToPolylineWithTangent(x,z,w).dist>4.99);
      if(matrix.elements[5]>.58)tall++;
    }
    assert.ok(tall>15);
  }
});

test('a return from a distant field and a floating-origin change preserve the same shoots',()=>{
  select(views[0]);
  const m=mesh.instanceMatrix.array.slice(0,16*mesh.count),c=mesh.instanceColor.array.slice(0,3*mesh.count);
  select(views[2]);
  select([0,0,0]);
  assert.equal(mesh.count,0);
  select(views[0],true);
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,16*mesh.count),m);
  assert.deepEqual(mesh.instanceColor.array.slice(0,3*mesh.count),c);
});
