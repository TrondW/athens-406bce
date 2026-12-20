import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {compareWest} from '../tools/western-hills.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {RectIndex} from '../src/city/lots.js';
import {buildHillSites,hillApproaches,hillBases,horoi,reservesHills} from '../src/city/hill-sites.js';

const {obstacles}=await cityLayout();
const rows=JSON.parse(readFileSync(new URL('../data/survey/hills.json',import.meta.url)));

test('western plan has independent controls and a reported cartographic limit',()=>{
  const r=compareWest();
  assert.equal(r.checks.filter(t=>t.heldOut).length,4);
  assert.ok(Math.abs(r.parameters.mPerPixel/r.barMPerPx-1)<.02);
  assert.ok(r.fitRms<15&&r.heldOutRms>30&&r.heldOutRms<45);
  assert.ok(r.koileDepartures.length===2&&r.koileDepartures.every(Number.isFinite));
  assert.equal(rows.length,new Set(rows.map(r=>r.id)).size);
  for(const r of rows)if(r.geometry){
    assert.ok(r.geometry.every(p=>p.length===2&&p.every(Number.isFinite)));
    assert.ok(r.uncertainty>0);
  }
});

test('hill approaches and flights have no through walls, entrance blocks or hillside steps',()=>{
  const occ=new RectIndex();
  for(const b of obstacles)if(!b.findId?.startsWith('hills-'))
    occ.add(b.cx,b.cz,b.halfW,b.halfD,b.rotY);
  for(const b of hillBases(heightAt)){
    assert.ok(b.maxY>b.minY&&rows.some(r=>r.id===b.findId));
    assert.ok(reservesHills(b.cx,b.cz,b.rotY,b.halfW,b.halfD));
    assert.ok(!occ.overlaps(b.cx,b.cz,b.halfW+.08,b.halfD+.08,b.rotY),b.findId);
  }
  for(const b of hillBases(heightAt))occ.add(b.cx,b.cz,b.halfW,b.halfD,b.rotY);
  for(const {findId,pts} of hillApproaches)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],d=Math.hypot(u-x,v-z);
    assert.ok(Math.abs(heightAt(u,v)-heightAt(x,z))/d<.42);
    const n=Math.ceil(d/.12);
    for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
      assert.ok(!occ.overlaps(a,b,.38,.38,0),findId+' at '+a+', '+b);
    }
  }
  assert.ok(Math.abs(horoi[1][1]-horoi[0][1]-1.39)<1e-8);
});
test('hill site groups carry period-compatible find IDs and finite stone geometry',()=>{
  const root=buildHillSites(heightAt);
  assert.ok(root.children.length>=6);
  for(const g of root.children){
    const r=rows.find(t=>t.id===g.userData.archaeology.id);
    assert.ok(r?.buildFile&&r.decision!=='excluded');
    assert.ok(g.children.length);
    for(const m of g.children){
      assert.ok(m.geometry.attributes.uv&&m.geometry.attributes.color);
      for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    }
  }
});

test('comparison meshes retain their local scale and stay outside the period assembly',async()=>{
  const {sectionPair,rockChambers,rockDimensions,antaioSection}=await import('../tools/hill-sections.mjs');
  const {compareKollytos}=await import('../tools/western-hills.mjs');
  const comparison=compareKollytos();
  assert.ok(comparison.checkDistance>10&&comparison.checkDistance<16);
  for(const id of ['t','aristodemos','fountain','parrot','greek']){
    const r=rows.find(t=>t.id==='hills-kollytos-'+id);
    assert.equal(r.precision,'area');
    assert.ok(!r.buildFile&&r.uncertainty>comparison.checkDistance);
    assert.deepEqual(r.geometry[0],comparison.areas[id].map(x=>Math.round(x*10)/10));
  }
  const chambers=rockChambers(),pair=sectionPair();
  assert.equal(pair.children.length,2);
  chambers.geometry.computeBoundingBox();
  const {min,max}=chambers.geometry.boundingBox;
  assert.ok(Math.abs((max.x-min.x)-rockDimensions.front)<.005);
  for(const m of [...pair.children,chambers,antaioSection()]){
    assert.equal(m.userData.comparisonOnly,true);
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  }
});
