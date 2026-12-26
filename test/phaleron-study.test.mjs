import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {buildPhaleronStudy,phaleronAxis} from '../src/city/phaleron-study.js';
import {fortificationRegistration,fortificationFit} from '../src/geo/fortification-survey.js';
import {channelCuts} from '../src/geo/wall-channels.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {evidence,needs} from './support/evidence.mjs';
const rows=JSON.parse(readFileSync('data/survey/roads.json'));
const dist=([x,z],[a,b])=>Math.hypot(a-x,b-z);
test('local F011 controls and uncertainty, no gate, F013 join or Ilissos crossing',()=>{
 const f=rows.find(r=>r.id==='roads-f011');
 assert.deepEqual(phaleronAxis,f.geometry);
 assert.equal(f.uncertainty,65);
 assert.equal(dist(rows.find(r=>r.id==='roads-f013').geometry.at(-1),f.geometry[0]).toFixed(2),'72.09');
 const p=fortificationRegistration.find(r=>r.id==='phaleric');
 assert.equal(p.fit,false);
 assert.equal(dist(p.point,f.geometry.at(-1)).toFixed(2),'0.66');
 assert.equal(fortificationFit.checks.find(r=>r.id===p.id).error.toFixed(2),'10.99');
 for(let i=1;i<f.geometry.length;i++){
  const [x,z]=f.geometry[i-1],[u,v]=f.geometry[i],l=dist([x,z],[u,v]);
  assert.deepEqual(channelCuts([x,z],(u-x)/l,(v-z)/l,l,1.6),[]);
 }
});
test('every face lies on a single core plane plus drawing clearance',async()=>{
 const keep=globalThis.fetch;
 try{globalThis.fetch=async p=>new Response(readFileSync('.'+p));await loadAthensTerrain()}finally{globalThis.fetch=keep}
 const ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
 const group=buildPhaleronStudy(heightAt);
 assert.equal(group.userData.studyOnly,true);
 assert.equal(group.userData.walkable,false);
 assert.equal(group.userData.gate,false);
 assert.equal(group.children.length,1);
 const p=group.children[0].geometry.attributes.position;
 let area=0;
 for(let i=0;i<p.count;i+=3){
  const x=p.getX(i),z=p.getZ(i),a=p.getX(i+1),b=p.getZ(i+1),c=p.getX(i+2),d=p.getZ(i+2);
  const twice=(b-z)*(c-x)-(a-x)*(d-z);
  assert.ok(twice>0);area+=twice/2;
  for(const [u,v,w] of [[1,0,0],[0,1,0],[0,0,1],[1/3,1/3,1/3]]){
   const h=u*p.getY(i)+v*p.getY(i+1)+w*p.getY(i+2);
   assert.ok(Math.abs(h-ground(u*x+v*a+w*c,u*z+v*b+w*d)-.012)<.0001);
  }
 }
 assert.ok(Math.abs(area-group.userData.length*1.6)<.01);
});
const measure=evidence('phaleron29.mjs');
test('dry study and clipped city walks are distinct, with repeatable collision holds',needs(measure),()=>{
 const a=JSON.parse(execFileSync(process.execPath,[measure]));
 assert.equal(a.n,1319);
 // It was 508 until 71ddbfb. The handspikes of a court well at (235, 378)
 // reach less far than its crank did and leave three more samples free.
 // 505 until 24 December 2026. Walls, lintels and socles of the houses are now
 // solid where they are drawn: 19 samples in a doorway at (242, 310) came free,
 // six beside house walls were added.
 assert.equal(a.contacts,492);
 assert.deepEqual(a.trials.map(t=>t.hz),[30,60]);
 for(const t of a.trials)for(const r of [t.study,t.city]){
  assert.equal(r.air,0);assert.ok(r.turn&&r.finish<.13);assert.deepEqual(r.contacts,{});
  assert.ok(r.moved>(r===t.city?92:526));
 }
});
