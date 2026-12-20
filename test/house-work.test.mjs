import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {addHouseIvy} from '../src/city/house-ivy.js';
import {addHouseWork} from '../src/city/house-work.js';
import {upperClearance} from '../src/city/house-roofwork.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {ANCIENT_ROADS,roadWidthAt,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const {archetypes,placements,houseColliders,basementSpots,doorsteps,terraceItems,stairBases,hillsideBases}=prepareNeighborhoodPlan();
const piers=addHouseIvy(new T.Group(),archetypes,placements);
function generate(){
  const root=new T.Group(),clear=upperClearance(placements,houseColliders,basementSpots);
  const sites=addHouseWork(root,archetypes,placements,piers,clear,[...doorsteps,...terraceItems],stairBases.concat(hillsideBases));
  return {root,sites};
}
const {root,sites}=generate();

test('household fittings are backed by plaster, seated on masonry and leave entrances and roadways clear',()=>{
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.1);
  const back=new T.Raycaster(new T.Vector3(),new T.Vector3(),0,.22);
  const host=new Map();
  for(const [i,house] of archetypes.entries()){
    const surfaces={wall:new T.Mesh(house.wall,material),base:new T.Mesh(house.socle,material)};
    for(const p of placements[i])host.set(p,surfaces);
  }
  assert.ok(sites.length>800);
  assert.equal(new Set(sites.map(s=>s.p)).size,sites.length);
  for(const {p,b,x,z,radius,depth} of sites){
    const {wall,base}=host.get(p),ivy=piers.occupied.get(p);
    if(ivy)assert.ok(Math.hypot(ivy.x-b.x,ivy.z-b.z)>=1.94);
    assert.ok(depth*.341<.4);
    const c=Math.cos(b.a),s=Math.sin(b.a);
    for(const u of [-.77,.77]){
      down.ray.origin.set(b.x+.11*s+u*c,b.y+.05,b.z+.11*c-u*s);
      const [bed]=down.intersectObject(base);
      assert.ok(bed&&Math.abs(bed.distance-.05)<.001,'stone support');
      back.ray.origin.set(b.x+.15*s+u*c,b.y+1.48,b.z+.15*c-u*s);
      back.ray.direction.set(-s,0,-c);
      const [mount]=back.intersectObject(wall);
      assert.ok(mount&&Math.abs(mount.distance-.15)<.001,'wall behind the rail');
    }
    for(const stair of stairBases){
      const dx=x-stair.cx,dz=z-stair.cz;
      if(Math.abs(dx)>15||Math.abs(dz)>15)continue;
      const u=Math.cos(stair.rotY),v=Math.sin(stair.rotY);
      assert.ok(Math.abs(dx*u-dz*v)>=stair.halfW+radius||Math.abs(dx*v+dz*u)>=stair.halfD+radius);
    }
    for(const road of ANCIENT_ROADS){
      assert.ok(distToPolylineWithTangent(x,z,road.pts).dist>roadWidthAt(road,x,z)/2+radius+.31);
    }
  }
});

test('the four batches vary by street, avoid adjacent repetitions and cull out of view',()=>{
  const twin=generate(),camera=new T.PerspectiveCamera(65,1.78,.1,3000);
  camera.position.set(0,2000,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const tri=new T.Triangle();
  assert.equal(root.children.length,4);
  for(const mesh of root.children){
    const other=twin.root.getObjectByName(mesh.name);
    assert.ok(mesh.receiveShadow&&mesh.castShadow&&mesh.userData.castShadow&&mesh.userData.filteredTrees);
    assert.deepEqual(mesh.instanceMatrix.array,other.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor.array,other.instanceColor.array);
    const {index,boundingBox,attributes:{position,color}}=mesh.geometry;
    assert.ok(index.count/3<2100&&boundingBox.max.z<.341);
    assert.ok(color.count===position.count&&color.array.every(Number.isFinite));
    for(let i=0;i<index.count;i+=3){
      tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2));
      assert.ok(tri.getArea()>1e-8,mesh.name+' '+i/3);
    }
    selectForGL(mesh,camera,null);
    assert.equal(mesh.count,0);
    // The viewer is above the distance threshold but the light sees a
    // single doorstep. Retain only its local casters for the depth pass.
    const first=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(other.instanceMatrix.array));
    const sun=new T.OrthographicCamera(-2,2,2,-2,.1,40);
    sun.position.copy(first).add(new T.Vector3(5,12,4));
    sun.lookAt(first);sun.updateMatrixWorld();
    selectForGL(mesh,camera,sun);
    assert.ok(mesh.count>0&&mesh.count<other.count);
    const placed=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(mesh.instanceMatrix.array));
    assert.ok(placed.distanceTo(first)<.001);
    selectForGL(mesh,camera,null);
    assert.equal(mesh.count,0);
  }
  for(const [i,p] of sites.entries())for(let j=0;j<i;j++){
    const q=sites[j];
    if(q.kind===p.kind)assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>=17);
  }
});
