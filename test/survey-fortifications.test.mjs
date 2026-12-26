import './support/old-plan.mjs';
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSurveyFortifications,surveyGateFrames,surveyRoads,surveyLongWalls} from '../src/city/survey-fortifications.js';
import {longWallJunctions} from '../src/geo/fortification-survey.js';
import {PORT_GATES,PORT_WALL_ENDS} from '../src/geo/attic-coast.js';
import {wallTies} from '../src/geo/port-roads.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import roads from '../data/archaeology/roads.json' with {type:'json'};
import hills from '../data/archaeology/hills.json' with {type:'json'};
import survey from '../data/survey/roads.json' with {type:'json'};

let model,ground,world;
const surface=r=>model.getObjectByName((r.confidence==='low'?'survey:hypothesis-':'road-survey-')+r.id);
const hit=(x,z,r=.42)=>{
  const h=world.resolveCapsule(x,z,ground(x,z),r,1.72);
  return h.hitCount?h.hitTag:null;
};

before(async()=>{
  const fetch=globalThis.fetch;
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  try{
    await loadAthensTerrain();
  } finally {
    globalThis.fetch=fetch;
  }
  const terrain=buildAtticaCoreGeometry();
  const soil=terrainSurface(terrain.attributes.position,heightAt);
  ground=(x,z)=>atticaGround(x,z,soil);
  model=buildSurveyFortifications(ground);
  world=new AthensCollisionWorld();
  model.userData.populateCollision(world);
});

test('only compatible evidence is represented by physical street surfaces',()=>{
  const built=new Set(),ledger=new Map([...roads.finds,...hills.finds].map(f=>[f.id,f]));
  assert.equal(new Set(surveyRoads.map(r=>r.id)).size,30);
  assert.equal(surveyRoads.filter(r=>r.confidence!=='low').length,24);
  assert.equal(surveyRoads.filter(r=>r.fragment).length,12);
  for(const r of surveyRoads){
    const mesh=surface(r),hypothesis=r.confidence==='low';
    assert.ok(mesh?.isMesh&&r.finds.length);
    assert.deepEqual(mesh.userData.finds,r.finds);
    assert.equal(mesh.userData.walkable,!hypothesis);
    assert.equal(mesh.userData.mode,hypothesis?'hypothesis':'surface');
    assert.equal(mesh.userData.walkableTriangles>0,!hypothesis);
    assert.equal(mesh.castShadow,false);
    assert.equal(mesh.receiveShadow,true);
    assert.equal(classifyFinish(mesh.material,mesh),hypothesis?'plain':'street');
    assert.ok(mesh.material.vertexColors&&mesh.material.roughness>.85);
    if(r.fragment)assert.deepEqual(r.pts,survey.find(f=>f.id===r.id).geometry);
    for(const id of r.finds){
      assert.equal(ledger.get(id)?.fit,hypothesis?'uncertain':'compatible',id);
      if(!hypothesis)built.add(id);
    }
  }
  assert.equal(built.size,27);
});

test('stone foundations meet the modelled terrain and all sea approaches share their coastal controls',()=>{
  const finishes=new Set();
  model.traverse(m=>{
    if(!m.isMesh)return;
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name);
    if(!m.isInstancedMesh)return;
    assert.ok(m.instanceMatrix.array.every(Number.isFinite)&&m.instanceColor.array.every(Number.isFinite));
    assert.ok(m.castShadow&&m.receiveShadow,m.name);
    finishes.add(classifyFinish(m.material,m));
  });
  assert.deepEqual(finishes,new Set(['wood','wallStone','plaster']));
  assert.ok(model.userData.beds.length>3500);
  for(const b of model.userData.beds){
    assert.ok(b.bottom<b.low&&b.high<b.cap&&b.bottom<ground(...b.at),b.which);
  }
  for(const [id,pts] of Object.entries(surveyLongWalls)){
    assert.deepEqual(pts[0],longWallJunctions[id]);
    assert.deepEqual(pts.at(-1),PORT_WALL_ENDS[id]);
  }
  for(const t of wallTies)assert.ok(surveyLongWalls.south.includes(t.point));
  assert.equal(surveyRoads.find(r=>r.id==='koile_road').pts.at(-1),PORT_GATES.middle);
  assert.equal(surveyRoads.find(r=>r.id==='peiraic_road').pts.at(-1),PORT_GATES.asty);
});

test('thirteen passages clear a walker and both Thriasian lanes flank a solid central pier',()=>{
  const tags=new Set([...world.grid.values()].flat().map(s=>s.tag.split(':')[0]));
  assert.deepEqual(tags,new Set(['port','survey','acropolis','monument']));
  assert.equal(surveyGateFrames.length,13);
  for(const g of surveyGateFrames){
    assert.ok(surveyRoads.some(r=>r.gate===g.id&&r.pts.includes(g.origin)));
    const paired=g.id==='dipylon';
    for(const lane of paired?[-3.4,3.4]:[0]){
      for(let v=-12;v<=24;v+=.5)for(const u of [-.8,0,.8]){
        assert.equal(hit(...g.point(lane+u,v)),null,g.id+' at '+v);
      }
    }
    if(paired)assert.equal(hit(...g.point(0,20)),'survey:gate-dipylon');
    for(const sign of [-1,1])assert.ok(hit(...g.point(sign*(g.width/2+1.3),0)),g.id);
  }
});

test('channels pass through walls and roads keep clear of open water',()=>{
  assert.deepEqual(model.userData.channels.map(c=>c.river).sort(),
    ['eridanos','eridanos','eridanos','eridanos','ilissos','kephisos','kephisos']);
  for(const c of model.userData.channels)assert.equal(hit(...c.point),null,c.river);
  for(const river of ['eridanos','ilissos']){
    assert.ok(model.getObjectByName('survey:'+river+'-water')?.isMesh);
    assert.ok(model.getObjectByName('survey:'+river+'-bank')?.isMesh);
  }
  const openings=surveyRoads.flatMap(r=>surface(r).userData.cuts);
  assert.equal(openings.length,9);
  for(const id of ['panathenaic_way','kolonos_hippios']){
    assert.equal(surface(surveyRoads.find(r=>r.id===id)).userData.cuts.length,0);
  }
});

test('every route clears visible solids and the buried verges close each ribbon across the terrain',()=>{
  for(const r of surveyRoads){
    for(let i=1;i<r.pts.length;i++){
      const [x,z]=r.pts[i-1],[a,b]=r.pts[i],n=Math.ceil(Math.hypot(a-x,b-z)/.75);
      for(let j=0;j<=n;j++)assert.equal(hit(x+j*(a-x)/n,z+j*(b-z)/n),null,r.id);
    }
    const mesh=surface(r),p=mesh.geometry.attributes.position,ix=mesh.geometry.index.array;
    const {sections,columns,walkableTriangles}=mesh.userData;
    for(let i=0;i<sections;i++){
      for(const j of [0,columns-1]){
        const k=i*columns+j;
        assert.ok(p.getY(k)<ground(p.getX(k),p.getZ(k))-.14,r.id+' verge');
      }
      for(const j of [1,columns-2]){
        const k=i*columns+j;
        assert.equal(hit(p.getX(k),p.getZ(k),.04),null,r.id+' shoulder');
      }
    }
    // Include the crown and the verge triangles. Test orientation at
    // bends and look for unintended bridges over dips in the DEM.
    let largest=-Infinity;
    for(let k=0;k<walkableTriangles*3;k+=3){
      const a=ix[k],b=ix[k+1],c=ix[k+2];
      const area=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-
        (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a));
      assert.ok(area>0,r.id);
      const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
      const y=(p.getY(a)+p.getY(b)+p.getY(c))/3;
      largest=Math.max(largest,y-ground(x,z));
    }
    assert.ok(largest<.105,r.id+' height '+largest);
  }
});
