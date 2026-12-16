import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Matrix4,Vector3} from 'three';
import {kydathenaionTextiles,textileLanding} from '../src/city/kydathenaion.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,roadWidthAt} from '../src/city/athens_master_plan.js';
import {streetSegments} from '../src/city/house-approaches.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {districtFinish} from '../pipeline/district-views.mjs';

const group=kydathenaionTextiles();
group.updateMatrixWorld(true);

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('the spinning basket stands on a real tread and clears the central 1.1 metres',()=>{
  const {stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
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
      assert.ok(point.x>1.18);
      if(mesh.material.map)assert.ok(point.z>.16);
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

test('all four pieces receive their intended materials in the offline street view',()=>{
  assert.deepEqual(group.children.map(districtFinish),['cedar','madderCloth','linenSack','hempRope']);
});
