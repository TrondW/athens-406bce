import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {waterReview,assertWaterMode} from '../tools/water-views.mjs';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {agraiCrossing} from '../src/city/agrai.js';
import {fountainHouses,publicWells} from '../src/city/civic-fixtures.js';
import {coastDistance} from '../src/geo/attic-coast.js';
import {openDrain} from '../src/world/agora-drain.js';

const historical=waterReview(), comparison=waterReview(true);
const view=id=>historical.shots.find(v=>v.id===id);
const point=({target:[x,,z]})=>[x,z];
const live=readFileSync(new URL('../tools/verify-water.mjs',import.meta.url),'utf8');

test('water review reads both real period switches and refuses to caption a mismatched run',async t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'location');
  t.after(()=>{if(original)Object.defineProperty(globalThis,'location',original);else delete globalThis.location;});
  for(const plan of [historical,comparison]){
    const query=plan.query;
    Object.defineProperty(globalThis,'location',{value:{search:query},configurable:true});
    const {fantasy}=await import('../src/data/period.js'+query);
    assert.equal(fantasy,plan===comparison);
    assertWaterMode(plan,{query,fantasy});
    assert.throws(()=>assertWaterMode(plan,{query,fantasy:!fantasy}));
    assert.throws(()=>assertWaterMode(plan,{query:query+'&changed=1',fantasy}));
  }
  assert.match(live,/page\.goto\(.*plan\.query/);
  assert.match(live,/await import\('\/src\/data\/period\.js'\)/);
  assert.ok(live.indexOf('assertWaterMode(plan,live)')>0);
  assert.ok(live.indexOf('assertWaterMode(plan,live)')<live.indexOf('await page.screenshot'));
  assert.match(live,/writeWaterSheet\(plan,OUT_DIR,TAG\)/);
});

test('twelve historical captions omit the invented plazas and keep the basin uncertain',()=>{
  assert.equal(historical.shots.length,12);
  for(const [i,s] of historical.shots.entries()){
    assert.equal(s.id,'W'+String(i+1).padStart(2,'0'));
    assert.ok(s.title.startsWith(s.id+' · '));
    assert.doesNotMatch(s.title+' '+s.file,/enneakrounos|nymphaeum|aqueduct|reflecting|stone arch|salami/i);
    assert.ok(!s.aqueduct&&!s.bookmark);
    assert.ok(!comparison.shots.some(o=>o.file===s.file));
  }
  assert.match(view('W01').title,/timber footbridge/i);
  assert.match(view('W04').title,/conjectural public well/i);
  assert.match(view('W05').title,/theatre.*conjectural fountain/i);
  assert.equal(view('W06').title,'W06 · Southeast Fountain House · Conjectural nine-spout restoration');
  assert.deepEqual(point(view('W06')),[-257.6,-274.2]);
  assert.match(view('W08').title,/Agrai.*timber/i);
});

test('aim points follow the actual public fittings, river axes, open drain and sea',()=>{
  for(const [id,{x,z}] of [['W03',fountainHouses[0]],['W04',publicWells[1]],['W05',fountainHouses[1]],['W08',agraiCrossing(()=>0)]])
    assert.deepEqual(point(view(id)),[x,z]);
  assert.equal(point(view('W01'))[0],-432.9);
  const {eridanos,ilissos}=ANCIENT_STREAMS;
  for(const [id,river] of [['W01',eridanos],['W02',eridanos],['W07',ilissos],['W08',ilissos],['W09',openDrain]])
    assert.ok(distToPolylineWithTangent(...point(view(id)),river.pts).dist<1e-6,id);
  for(const id of ['W10','W11','W12'])assert.ok(coastDistance(...point(view(id)))<0,id);
});

test('each comparison camera is explicit and registered to its optional work',()=>{
  const [a,b,c]=comparison.shots;
  assert.deepEqual(comparison.shots.map(s=>s.id),['W04','W05','W08']);
  for(const s of comparison.shots)assert.match(s.title,/Comparison only/);
  assert.ok(Math.hypot(a.target[0]+355,a.target[2]+408)<=.5);
  assert.ok(Math.hypot(b.target[0]-66,b.target[2]-160)<3.1);
  const {x0,z0,x1,z1,deckLift}=c.aqueduct;
  assert.deepEqual([x0,z0,x1,z1,deckLift],[245,-110,485,115,18]);
  const source=readFileSync(new URL('../src/world/athens_monuments.js',import.meta.url),'utf8');
  for(const name of ['buildClassicalAqueducts','buildNymphaeumPlazas'])
    assert.ok(source.includes('if (fantasy) root.add('+name+'());'));
});
