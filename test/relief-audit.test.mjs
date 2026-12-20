import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surveyAudit,tangentPoint} from '../tools/relief-audit.mjs';
import {ATHENS_ORIGIN} from '../src/geo/enu.js';

test('Independent WGS84 tangent projection preserves east and south axes',()=>{
  const {lat,lon}=ATHENS_ORIGIN;
  assert.deepEqual(tangentPoint(lat,lon),[0,0]);
  const [east,south]=tangentPoint(lat-.001,lon+.001);
  assert.ok(east>87&&east<89);
  assert.ok(south>110&&south<112);
});
test('all monument tie offsets and withheld control residuals stay independently reproducible',()=>{
  const a=surveyAudit();
  const tied=a.monuments.filter(m=>m.tie);
  assert.ok(tied.length===17);
  assert.ok(a.monuments.length>=31);
  for(const m of tied){
    assert.ok(m.tie.withinDriftLimit,m.id);
    assert.ok(m.tie.roundTripDeg<1e-9,m.id);
    assert.ok(m.tie.projectionDifferenceM<.1,m.id);
  }
  assert.ok(a.projectedControls.length>0);
  for(const c of a.projectedControls)assert.ok(Number.isFinite(c.projectionDifferenceM),c.id);
  for(const p of a.fits)assert.ok(p.heldOutRmsM>0&&p.residuals.some(r=>!r.control));
  assert.ok(a.west.heldOutRms>0);
});
