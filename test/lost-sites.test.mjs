// The lost and unlocated places, and the rows of the Agora market (D19, D21).
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityPlan,corners,overlap} from '../src/city/city-plan.js';
import {lostSites,notBuilt,siteGates,sitePlan} from '../src/city/lost-sites.js';
import {marketPitches,stallBearings} from '../src/city/market-pitches.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {cityLayout} from '../pipeline/residential-paths.mjs';

const {sites}=cityPlan();
let obstacles;
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));
    await loadAthensTerrain();
    ({obstacles}=await cityLayout());
  }finally{globalThis.fetch=fetch}
});
const box=o=>({x:o.cx,z:o.cz,yaw:o.rotY,w:o.halfW,d:o.halfD});

test('every place on the researched list is either built or explained',()=>{
  const {items:places}=JSON.parse(readFileSync(new URL('../data/manifests/lost_places_406bce.json',import.meta.url)));
  const known=new Set([...lostSites.map(s=>s.id),...Object.keys(notBuilt)]);
  assert.deepEqual(places.map(p=>p.id).filter(id=>!known.has(id)),[]);
  assert.deepEqual(lostSites.map(s=>s.id).filter(id=>id in notBuilt),[]);
  assert.deepEqual(sites.map(s=>s.id).sort(),lostSites.map(s=>s.id).sort());
});
test('no lost place overlaps another, an older building or a main road',()=>{
  for(const s of sites){
    for(const q of sites)if(q!==s)assert.ok(!overlap(s,q),s.id+' / '+q.id);
    const hit=obstacles.filter(o=>!/^(lost|hyp|herm-)/.test(String(o.id??''))&&Math.hypot(o.cx-s.x,o.cz-s.z)<40&&overlap(box(o),{...s,w:s.w-.3,d:s.d-.3})); // plots share party walls
    assert.deepEqual(hit.map(o=>o.id??o.tag),[],s.id);
    for(const r of ANCIENT_ROADS)for(const c of corners(s))
      assert.ok(distToPolylineWithTangent(...c,r.pts).dist>roadWidthAt(r,...c)/2-.3,s.id+' on '+r.id);
  }
});
test('the sites asked to be level are level, and their gates stand open',()=>{
  for(const s of sites){
    if(lostSites.find(q=>q.id===s.id).level){
      const h=corners(s).map(c=>heightAt(...c));
      assert.ok(Math.max(...h)-Math.min(...h)<.32,s.id);
    }
    if(!s.edges)continue;
    assert.equal(sitePlan(s).edges.length,s.edges.length+siteGates(s).length);
    assert.ok(sitePlan(s).edges.every(e=>e.length===4));
  }
});
test('market stalls stand in rows with room to walk between them',()=>{
  const row=marketPitches().stalls.filter(s=>s.x>-400&&s.x<-280&&s.z>-445&&s.z<-300);
  assert.ok(row.length>60);
  const shape=s=>({x:s.x,z:s.z,yaw:s.rotY,w:stallBearings[s.type][0]/2,d:stallBearings[s.type][1]/2});
  for(const a of row){
    for(const b of row)if(a!==b)assert.ok(!overlap(shape(a),shape(b)),'booths cross at '+[a.x,a.z]);
    // Two metres kept clear before every counter.
    const f={x:a.x+Math.sin(a.rotY)*3,z:a.z+Math.cos(a.rotY)*3,yaw:a.rotY,w:1.2,d:1};
    for(const b of row)if(a!==b)assert.ok(!overlap(f,shape(b)),'no aisle at '+[a.x,a.z]);
  }
  const lines=new Set(row.map(s=>s.rotY.toFixed(3)));
  assert.equal(lines.size,2);
});
