import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial} from 'three';
import {ATTIC_RIVERS,ATTIC_WATER_REACHES,ATTIC_SPRINGS,waterDistance} from '../src/geo/attic-waters.js';
import {ATTIC_RIVER_MOUTHS} from '../src/geo/attic-coast.js';
import {enuToWGS84} from '../src/geo/enu.js';
import {ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {basinSampler} from '../src/world/harbour-terrain.js';
import {carveAtticRivers,buildAtticRivers} from '../src/world/attic-rivers.js';
import {channelDepths} from '../src/core/gl-water.js';

test('all channels and spring controls carry evidence, and preserve the two city crossings',()=>{
  const controls=[...ATTIC_SPRINGS,...Object.values(ATTIC_RIVERS).flatMap(r=>r.controls)];
  const entries=[...controls,...ATTIC_WATER_REACHES];
  assert.equal(entries.length,new Set(entries.map(c=>c.id)).size);
  for(const item of entries){
    assert.ok(['high','medium','low'].includes(item.certainty));
    assert.ok(item.evidence.length>35);
    assert.ok(item.sources.length&&item.sources.every(s=>s.title&&new URL(s.url).protocol==='https:'));
  }
  for(const p of controls)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));
  for(const r of ATTIC_WATER_REACHES){
    if(r.core)assert.equal(r.pts,ANCIENT_STREAMS[r.river].pts);
    for(const pt of r.pts)assert.ok(waterDistance(...pt,r.river)<1e-7);
  }
  const {kephisos,ilissos,eridanos}=ATTIC_RIVERS;
  assert.equal(kephisos.pts.at(-1),ATTIC_RIVER_MOUTHS.kephisos);
  assert.equal(ilissos.pts.at(-1),ATTIC_RIVER_MOUTHS.ilissos);
  assert.ok(ilissos.pts.includes(eridanos.pts.at(-1)));
  assert.ok(ilissos.pts.includes(ilissos.branches[0].pts.at(-1)));
  const {x,z}=kephisos.controls.find(c=>c.id==='eleonas-crossing');
  const {lat,lon}=enuToWGS84(x,z);
  assert.ok(Math.abs(lat-37.9879)<.00001&&Math.abs(lon-23.694)<.00001);
  assert.equal(waterDistance(x,z,'kephisos'),0);
});

test('outer summer channels share the terrain and GL uses paired, descending water sections',async()=>{
  const saved=globalThis.fetch;
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  try{await loadAthensTerrain()}finally{globalThis.fetch=saved}
  const geo=buildAtticaBasinGeometry();
  const prior=basinSampler(geo,heightAt);
  const surface=carveAtticRivers(geo,prior);
  assert.equal(carveAtticRivers(geo,prior),surface);
  assert.ok(geo.userData.riverCutVertices>500&&geo.userData.riverCutVertices<.12*geo.attributes.position.count);
  const mat=new MeshBasicMaterial(),rivers=buildAtticRivers(geo,mat);
  let gravel=0,wet=0;
  for(const mesh of rivers.children){
    const g=mesh.geometry,{position:p}=g.attributes;
    assert.ok(p.array.every(Number.isFinite));
    assert.ok(!ATTIC_WATER_REACHES.find(r=>r.id===mesh.userData.reachId).core);
    if(mesh.material!==mat){gravel++;continue}
    wet++;
    assert.ok(channelDepths(g,surface));
    assert.ok(p.count>2);
    for(let j=0;j<g.index.count;j+=6){
      const a=g.index.getX(j),b=g.index.getX(j+2);
      assert.ok(p.getY(a)>=p.getY(b));
      assert.equal(p.getY(a),p.getY(a+1));
      assert.ok(p.getY(a)>prior(p.getX(a),p.getZ(a))+.05);
    }
  }
  assert.equal(gravel,ATTIC_WATER_REACHES.filter(r=>!r.core).length);
  assert.ok(wet>=4);
});
