import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { sceneHistory, historyProblems } from '../tools/city-history.mjs';
import { selectLocation } from '../tools/city-scenes.mjs';
import { AthensCollisionWorld } from '../src/core/collision_world.js';
import { MONUMENTS_406BCE } from '../src/data/monuments_406bce.js';
import { bearingToRotY } from '../src/geo/enu.js';
import { heightAt } from '../src/world/athens_heightfield.js';
import { olympieionFloor } from '../src/arch/olympieion-plan.js';
import { HISTORIC_GATES, THEMISTOCLEAN_WALL_RING as circuit, gatePlan, isInsideThemistocleanWall, distToPolylineWithTangent } from '../src/city/athens_master_plan.js';

test('unreviewed, unsourced and unresolved reconstructions remain flagged independently of frame rates',()=>{
  assert.ok(historyProblems(null).length);
  const temple=sceneHistory(selectLocation('parthenon'));
  assert.ok(temple.problems.some(p=>p.includes('Athena Parthenos')));
  const findings=temple.findings.filter(f=>f.status==='corrected');
  assert.deepEqual(historyProblems({yearBCE:406,findings}),[]);
  assert.ok(historyProblems({yearBCE:306,findings}).length);
  for(const sources of [[],['bad'],['javascript:void(0)']])
    assert.ok(historyProblems({yearBCE:406,findings:[{...findings[0],sources}]}).length);
});

test('the alternative Chalkotheke hypothesis restores the landmark and its physical footprint together',()=>{
  assert.equal(MONUMENTS_406BCE.chalkotheke,undefined);
  const probe=`
    globalThis.location={search:process.argv[1]};
    const {MONUMENTS_406BCE:sites}=await import('./src/data/monuments_406bce.js');
    const {westBay}=await import('./src/world/parthenon-axis.js');
    const {plan}=await import('./src/arch/parthenon.js');
    const {AthensCollisionWorld}=await import('./src/core/collision_world.js');
    const world=new AthensCollisionWorld();
    world.populateMonumentsAndProps();
    const bay=sites.chalkotheke?4:3;
    const aligned=Math.abs(westBay-(plan.xs[bay]+plan.xs[bay+1])/2)<1e-7;
    console.log(JSON.stringify([!!sites.chalkotheke,[...world.grid.values()].flat().some(c=>c.tag==='monument:chalkotheke'),aligned]));
  `;
  for(const [query,expected] of [['',false],['?chalkotheke=early',true]]){
    const result=execFileSync(process.execPath,['--input-type=module','-e',probe,query],{encoding:'utf8',cwd:new URL('..',import.meta.url)});
    assert.deepEqual(JSON.parse(result),[expected,expected,true]);
  }
});

test('the two north-facing wings are closed and leave a clear approach to the Brauroneion',()=>{
  const spec=MONUMENTS_406BCE.brauroneion,t=bearingToRotY(spec.bearingDeg);
  const at=(x,z)=>[spec.enu[0]+Math.cos(t)*x+Math.sin(t)*z,spec.enu[1]-Math.sin(t)*x+Math.cos(t)*z];
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const all=[...new Set([...world.grid.values()].flat())];
  const parts=name=>all.filter(c=>c.tag==='monument:brauroneion-'+name);
  assert.equal(parts('engaged').length,4);
  assert.equal(parts('room').length,2);
  const y=parts('room')[0].minY+3;
  for(const side of [-1,1]){
    const x=side*(spec.W-spec.rooms.width)/2;
    // The eastern room abuts the east stoa, whose end wall may answer first.
    assert.match(world.resolveCapsule(...at(x,11),y).hitTag,/^monument:brauroneion(-room|_east)$/);
  }
  for(const z of [1,3,7,10,12])assert.equal(world.resolveCapsule(...at(0,z),y).hitTag,null);
});

test('the detached kitchen sits north of the Tholos and the hall itself can be entered',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const all=[...new Set([...world.grid.values()].flat())];
  const parts=all.filter(c=>c.tag==='monument:tholos-kitchen');
  const {enu:[x,z],radius}=MONUMENTS_406BCE.tholos;
  assert.ok(parts.length>=5);
  // Its door opens north, in the first period of the building.
  for(const c of parts)assert.ok(c.cz<z-radius+1&&Math.abs(c.cx-x)<8);
  const y=heightAt(x,z);
  // A small altar stands in the middle; there is room to walk round it.
  assert.equal(world.resolveCapsule(x,z,y).hitTag,'monument:tholos-altar');
  for(const [u,v] of [[2,0],[-2,0],[0,2],[0,-2]])assert.equal(world.resolveCapsule(x+u,z+v,y).hitTag,null);
  assert.equal(world.resolveCapsule(x+radius+1.5,z,y).hitTag,null);
});

test('the first Pnyx assembly has no building collider across the audience',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const {enu:[x,z]}=MONUMENTS_406BCE.pnyx_phase_1;
  assert.ok(![...world.grid.values()].flat().some(c=>c.tag==='monument:pnyx_phase_1'));
  assert.equal(world.resolveCapsule(x,z,heightAt(x,z)+1.6).hitTag,null);
});

test('each gate clears its central passage while both flanking towers are solid',()=>{
  const world=new AthensCollisionWorld();
  world.populateFortificationWalls();
  for(const gate of HISTORIC_GATES){
    const [x,z]=circuit[gate.idx], [a,b]=circuit[(gate.idx+1)%circuit.length];
    const length=Math.hypot(a-x,b-z), dx=(a-x)/length, dz=(b-z)/length;
    const probe=(u,v)=>world.resolveCapsule(x+u*dx-v*dz,z+u*dz+v*dx,heightAt(x,z)+1.6).hitTag;
    for(let v=-6;v<=6;v+=.5)assert.equal(probe(0,v),null,gate.id);
    for(const sign of [-1,1])assert.ok(probe(sign*gatePlan(gate).offset,0),gate.id);
  }
});

test('the wall clears the entire Olympieion podium, with a path between the incomplete courses',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  world.populateFortificationWalls();
  const site=MONUMENTS_406BCE.olympieion_unfinished;
  const [x,z]=site.enu,t=bearingToRotY(site.bearingDeg),y=olympieionFloor(site,heightAt);
  const at=(u,v)=>[x+u*Math.cos(t)+v*Math.sin(t),z-u*Math.sin(t)+v*Math.cos(t)];
  for(let v=-56;v<=56;v++){
    assert.equal(world.resolveCapsule(...at(0,v),y).hitTag,null);
    for(const u of [-23,23]){
      const corner=at(u,v);
      assert.ok(isInsideThemistocleanWall(...corner));
      assert.ok(distToPolylineWithTangent(...corner,circuit,true).dist>10);
    }
  }
  for(const u of [-9.8,9.8])
    assert.equal(world.resolveCapsule(...at(u,0),y).hitTag,'monument:olympieion-course');
  for(const [u,v] of site.drums)
    assert.equal(world.resolveCapsule(...at(u,v),y).hitTag,'monument:olympieion-drum');
});

test('the 108-column reconstruction includes the west and both eastern tiers',async()=>{
  const {buildParthenon}=await import('../src/arch/parthenon.js');
  const temple=buildParthenon({flights:[]});
  assert.deepEqual(['columns','porchColumns','westIonic','eastLower','eastUpper']
    .map(k=>temple.inst.get(k).matrices.length),[46,12,4,23,23]);
});

test('audit plates refer to real cameras and carry sources for each recorded finding',async()=>{
  const {locations}=await import('../tools/city-scenes.mjs');
  for(const scene of locations){
    const {findings}=sceneHistory(scene);
    for(const finding of findings){
      const study=scene.id==='parthenon'&&['sanctuary','frieze','bearing','attic'].includes(finding.view);
      assert.ok(study||scene.views.some(f=>f.id===finding.view),scene.id+' '+finding.view);
      const issues=historyProblems({yearBCE:406,findings:[finding]});
      assert.equal(issues.length,finding.status==='open'?1:0,issues.join(' '));
    }
  }
});
