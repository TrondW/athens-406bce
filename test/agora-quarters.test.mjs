import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute,Group,Mesh,Vector3} from 'three/webgpu';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {terrainTiles} from '../src/world/terrain-tiles.js';
import {buildNorthBlock,northHouses,northBases,housePoint} from '../src/city/areopagus-block.js';
import {buildQuarters,quarterPlans,quarterApproaches,quarterBases,reservesQuarters} from '../src/city/agora-quarters.js';
import {pipeEnds} from '../src/city/agora-layout.js';
import {RectIndex} from '../src/city/lots.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {queryNearestRoad} from '../src/city/athens_master_plan.js';
import {addFrontageLife} from '../src/city/frontage-life.js';

let world,terrain,ground;
before(async()=>{
  ({world}=await prepareWorld());
  terrain=buildAtticaCoreGeometry();
  ground=terrainSurface(terrain.attributes.position,heightAt);
});
const clearance=([x,z],y=ground(x,z))=>{
  const hit=world.resolveCapsule(x,z,y);
  return Math.hypot(hit.x-x,hit.z-z);
};

test('the four north floors clear the mesh, and the inset follows the original grade outside the houses',()=>{
  const {position}=terrain.attributes,patch=position.corePatch;
  const coarse=terrainSurface(new BufferAttribute(position.array.subarray(0,3*patch.offset),3),heightAt);
  assert.equal(terrainTiles(new Mesh(terrain),512).reduce((sum,t)=>sum+t.geometry.index.count,0),terrain.index.count);
  for(let i=0;i<=192;i++)for(const a of [0,192]){
    for(const [u,v] of [[i,a],[a,i]]){
      const x=patch.x0+u*patch.width/192,z=patch.z0+v*patch.width/192;
      assert.ok(Math.abs(position.getY(patch.offset+193*v+u)-coarse(x,z))<.00001);
    }
  }
  for(const [i,{floorY,id}] of northBases(heightAt).entries()){
    const {rect:[x,z,u,v]}=northHouses[i];
    for(let s=x+.32;s<u-.32;s+=.1)for(let t=z+.32;t<v-.32;t+=.1)
      assert.ok(floorY-ground(...housePoint(s,t))>.15,id);
  }
  for(let t=-4;t<=25;t+=.1)for(const s of [-1.5,-.45,22.45,23.5]){
    const p=housePoint(s,t);
    assert.ok(Math.abs(ground(...p)-coarse(...p))<.00001);
    if(s===-1.5||s===23.5)assert.ok(clearance(p)<.02,String(p));
  }
});

test('all four walkable flights have continuous support up to the open door',()=>{
  const block=buildNorthBlock(heightAt);
  const {walkableHeightAt}=buildAthensCrowds(null,{neighborhoods:block},{people:false,animals:false});
  for(const [i,{west,id,floorY}] of northBases(heightAt).entries()){
    for(const offset of [-.69,0,.69]){
      const pos=t=>housePoint(west?-t:22+t,northHouses[i].door+offset);
      let prev=walkableHeightAt(...pos(1.24),'wheel');
      for(let j=123;j>=5;j--){
        const p=pos(j/100),y=walkableHeightAt(...p,'wheel');
        assert.ok(Math.abs(y-prev)<.186,id+' joint at '+j+' cm');
        if(j>=38)assert.ok(clearance(p,y)<.02,id);
        prev=y;
      }
      assert.ok(Math.abs(prev-floorY-.065)<.001,id);
      assert.ok(clearance(pos(.1),prev)<.02||offset,id+' doorway');
    }
  }
});

test('fitted properties, buried supply and inferred approaches stay separate from unrelated plots',()=>{
  const q=buildQuarters(heightAt);
  q.updateMatrixWorld(true);
  const ids=new Set(quarterBases(heightAt).map(b=>b.findId));
  assert.equal(ids.size,15);
  for(const p of quarterPlans){
    assert.ok(ids.has(p.id));
    assert.equal(q.getObjectByName(p.id).userData.archaeology.placement,'fitted');
  }
  const supply=q.getObjectByName('agora-poikile-water');
  assert.equal(supply.userData.archaeology.sections,20);
  assert.ok(Math.abs(Math.hypot(...pipeEnds[0].map((x,i)=>x-pipeEnds[1][i]))-12.05)<1e-6);
  const spot=new Vector3();
  q.traverse(m=>{
    // Household goods are checked in excavated-homes.test.mjs.
    if(!m.isMesh||m.name.includes(':fittings:'))return;
    const {position,normal,uv,color}=m.geometry.attributes;
    for(const a of [position,normal,uv,color])assert.ok(a.array.every(Number.isFinite),m.name);
    if(m.parent===supply)for(let i=0;i<position.count;i++){
      const {x,y,z}=spot.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      assert.ok(ground(x,z)>y+.12,m.name);
    }
  });
  for(const {pts} of quarterApproaches)for(const p of densifyPolyline(pts,.25))
    assert.ok(clearance(p)<.02,String(p));
});

test('housefront boards belong only to public trade roles and avoid the street',()=>{
  const plan=prepareNeighborhoodPlan(),group=new Group();
  for(const b of plan.houseColliders)assert.ok(!reservesQuarters(b.cx,b.cz,b.rotY,b.halfW,b.halfD));
  // Steps and retaining walls can use the setback, but must clear the
  // actual structures, including the eaves that extend past foundations.
  const boxes=new RectIndex();
  for(const b of quarterBases(heightAt))boxes.add(b.cx,b.cz,b.halfW+.1,b.halfD+.1,b.rotY);
  for(const list of [plan.stairBases,plan.hillsideBases,plan.yardBases])
    for(const b of list)assert.ok(!boxes.overlaps(b.cx,b.cz,b.halfW,b.halfD,b.rotY),JSON.stringify(b));
  const sites=addFrontageLife(group,plan.lots,{...plan,atticaGround});
  const lots=new Map(plan.lots.map(p=>[p.id,p]));
  assert.ok(sites.length>0);
  for(const {id,role,x,z,feet} of sites){
    const lot=lots.get(id);
    assert.ok(lot.access.public);
    assert.equal(role,lot.role);
    assert.ok(role!=='home'&&role!=='oven');
    assert.ok(queryNearestRoad(x,z).clearance>=1.23);
    assert.ok(Math.max(...feet)-Math.min(...feet)<=.245);
  }
  for(const mesh of group.children)
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
});
