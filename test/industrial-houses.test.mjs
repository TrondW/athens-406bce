import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three/webgpu';
import {industrialBases,industrialPlans,industrialPoint,buildIndustrial,reservesIndustrial}
  from '../src/city/industrial-houses.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {isCivicOrWaterExcluded,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {RectIndex} from '../src/city/lots.js';

let bases,root,soil;
before(async()=>{
  const old=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=old}
  soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  bases=industrialBases(heightAt);
  root=buildIndustrial(heightAt);
  root.updateMatrixWorld(true);
});

test('two pre-drain houses retain their outlines, separate entries and access patterns',()=>{
  const [c,d]=industrialPlans;
  const length=([x,z],[u,v])=>Math.hypot(x-u,z-v);
  const [a,b,k,e,f]=c.outline;
  for(const [actual,expected] of [[length(a,b),17.10],[length(b,k)+length(k,e),18.40],
    [length(e,f),14.40],[length(f,a),15.90],[length(c.court[0],c.court[1])-.45,6.25],
    [length(c.court[1],c.court[2])-.45,5],[length(d.court[0],d.court[1])-.45,4.30]]){
    assert.ok(Math.abs(actual-expected)<.055,actual+' versus '+expected);
  }
  const doors=plan=>new Map([...plan.outer,...plan.inner].flatMap(([,,list=[]])=>list.map(([,w,id])=>[id,w])));
  const main=doors(c),small=doors(d);
  assert.equal(main.get('2/3'),1.10);
  assert.equal(main.get('2/9'),1.10);
  assert.deepEqual([...main.keys()].sort(),['1/10','1/11','1/2','1/street','12/street',
    '2/3','2/5','2/6','2/7','2/8','2/9','5/4'].sort());
  assert.deepEqual([...small.keys()].sort(),['1/street','2/3','2/5','2/6','3/4'].sort());
  assert.equal(d.outer.some(([a,b])=>a[1]>-2.5&&b[1]>-2.5),false,'southeast passage stays open');
});

test('the fitted plots and street approaches clear streets, public reservations and nearby staircases',()=>{
  const plan=prepareNeighborhoodPlan();
  assert.deepEqual(plan.siteBases.filter(b=>b.id?.startsWith('agora-industrial-')),bases);
  for(const list of [plan.houseColliders,plan.stairBases,plan.hillsideBases,plan.yardBases]){
    for(const b of list)assert.ok(!reservesIndustrial(b.cx,b.cz,b.rotY,b.halfW,b.halfD),JSON.stringify(b));
  }
  const boxes=new RectIndex();
  for(const b of bases)boxes.add(b.cx,b.cz,b.halfW,b.halfD,b.rotY);
  const flights=bases.filter(b=>!Number.isFinite(b.floorY));
  assert.equal(flights.length,3);
  for(const b of flights){
    const x=b.cx-(b.halfD+.62)*Math.sin(b.rotY),z=b.cz-(b.halfD+.62)*Math.cos(b.rotY);
    assert.ok(!boxes.overlaps(x,z,.28,.28,b.rotY),'blocked stair approach for '+b.id);
    assert.ok(Math.abs(soil(x,z)-heightAt(x,z))<.04);
  }
  const point=new Vector3(),kinds=new Set();
  root.traverse(mesh=>{
    // Household goods are checked in excavated-homes.test.mjs.
    if(!mesh.isMesh||mesh.name.includes(':fittings:'))return;
    const {position,normal,color,uv}=mesh.geometry.attributes;
    for(const attr of [position,normal,color,uv])assert.ok(attr.array.every(Number.isFinite),mesh.name);
    kinds.add(classifyFinish(mesh.material,mesh));
    for(let i=0;i<position.count;i+=16){
      const {x,z}=point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      assert.ok(queryNearestRoad(x,z).clearance>.95,mesh.name);
      assert.ok(!isCivicOrWaterExcluded(x,z,.3),mesh.name);
    }
  });
  assert.deepEqual(kinds,new Set(['rubble','stone','plaster','wood','bronze','earth','roof','pottery']));
});

test('both courtyards are open and their earthen floors sit above the actual terrain triangles',()=>{
  for(const [i,plan] of industrialPlans.entries()){
    const house=root.children[i],level=house.position.y;
    assert.equal(house.userData.archaeology.id,plan.id);
    const [a,b,d]=plan.court;
    for(let u=a[0]+.68;u<b[0]-.68;u+=.43)for(let v=a[1]+.68;v<d[1]-.68;v+=.43){
      const [x,z]=industrialPoint(u,v);
      const ray=new Raycaster(new Vector3(x,level+8,z),new Vector3(0,-1,0));
      const [hit]=ray.intersectObject(root,true).filter(h=>!h.object.name.includes(':fittings:'));
      assert.ok(hit?.object.name.endsWith('beaten-earth'),hit?.object.name);
      assert.ok(hit.point.y>soil(x,z)+.18);
    }
    for(const [j,[u,v]] of plan.outline.entries()){
      const [s,t]=plan.outline[(j+1)%plan.outline.length];
      for(let k=0;k<=40;k++){
          const [x,z]=industrialPoint(u+(s-u)*k/40,v+(t-v)*k/40);
          assert.ok(heightAt(x,z)-soil(x,z)<.5,plan.name+' wall '+j+' has a deep exterior cut');
        }
    }
  }
});
