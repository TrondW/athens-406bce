import test from 'node:test';
import assert from 'node:assert/strict';
import { agoraStoa, stoaInterior } from '../src/arch/agora-stoa.js';
import { columnGeometry } from '../src/arch/orders.js';
import { MONUMENTS_406BCE as sites } from '../src/data/monuments_406bce.js';
import { AthensCollisionWorld } from '../src/core/collision_world.js';
import { bearingToRotY } from '../src/geo/enu.js';

const ids = ['royal_stoa','stoa_zeus','stoa_poikile'];
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5, x+' should equal '+y);

test('Basileios has the post-Persian Doric sets and 16 flutes', () => {
  const p = agoraStoa(sites.royal_stoa);
  assert.equal(p.columns.length,8);
  assert.equal(p.exterior.flutes,16);
  assert.equal(p.exterior.diameter,.58);
  near(p.columns[1][0] - p.columns[0][0], 1.9205);
  assert.equal(p.inner.order,'doric');
  assert.equal(p.inner.diameter,.42);
  assert.equal(p.inner.xs.length,4);
  near(p.inner.xs[1]-p.inner.xs[0],3.20);
  assert.equal(p.wing,undefined);
});

test('Stoa of Zeus has hexastyle wings, open returns and a seven-column inner order', () => {
  const p = agoraStoa(sites.stoa_zeus);
  assert.equal(p.exterior.flutes,24);
  assert.equal(p.inner.order,'ionic');
  assert.equal(p.inner.xs.length,7);
  near(p.inner.xs[4]-p.inner.xs[3],6.036);
  const tip = Math.max(...p.columns.map(([,z]) => z));
  const front = Math.min(...p.columns.map(([,z]) => z));
  near(tip-front,5.86);
  for (const side of [-1,1]) {
    const wing = p.columns.filter(([x,z]) => x*side>0 && z===tip);
    assert.equal(wing.length,6);
    near(wing[2][0]-wing[1][0],2.012);
    assert.equal(p.columns.filter(([x,z]) => x*side>0 && z!==tip && z!==front).length,2);
  }
  assert.equal(p.columns.filter(([,z]) => z===front).length,9);
});

test('Poikile has the cylindrical bearing and smooth 59 cm shaft on a square plinth', () => {
  const plan = agoraStoa(sites.stoa_poikile);
  assert.equal(plan.inner.order,'ionic');
  const g = stoaInterior(plan,5);
  const p = g.attributes.position;
  const radii = [];
  for (let i=0; i<p.count; ++i) {
    const y = p.getY(i);
    if (Math.abs(y-.25)<1e-6) radii.push(Math.hypot(p.getX(i),p.getZ(i)));
  }
  near(Math.max(...radii),.385); // the bevel removes 10 mm from the top edge
  assert.ok(radii.some(r => Math.abs(r-.295)<1e-5));
  g.computeBoundingBox();
  near(g.boundingBox.max.z,.44);
  near(g.boundingBox.min.y,-.23);
});

test('interior orders reach the beam and exterior Dorics bear directly on the stylobate', () => {
  for (const id of ids) {
    const p = agoraStoa(sites[id]);
    const {geometry:g, info} = columnGeometry({order:'doric',height:4.5,detail:.6,...p.exterior});
    g.computeBoundingBox();
    near(g.boundingBox.min.y,0);
    near(info.baseH,0);
    const inner = stoaInterior(p,4.5-.535);
    inner.computeBoundingBox();
    near(inner.boundingBox.max.y+.325,4.5+.1-.31);
    assert.ok(inner.index.count/3<10000);
  }
});

test('each reconstructed support blocks the walker and camera while the adjacent bay stays open', () => {
  const w = new AthensCollisionWorld();
  w.populateMonumentsAndProps();
  const all = [...new Set([...w.grid.values()].flat())];
  for (const id of ids) {
    const spec=sites[id], p=agoraStoa(spec), t=bearingToRotY(spec.bearingDeg);
    const at = (x,z) => [spec.enu[0]+Math.cos(t)*x+Math.sin(t)*z,spec.enu[1]-Math.sin(t)*x+Math.cos(t)*z];
    const cs=all.filter(c => c.tag==='monument:'+id+'-column');
    const axes=[...p.columns, ...p.inner.xs.map(x=>[x,0])];
    assert.equal(cs.length,axes.length);
    for (const [x,z] of axes) {
      const [a,b] = at(x,z);
      assert.equal(cs.filter(c => c.blocksCamera && Math.hypot(c.cx-a,c.cz-b)<1e-5).length,1);
    }
    const [x,z] = p.columns[1];
    const mid = (x+p.columns[2][0])/2;
    const y=cs[0].minY + 3;
    assert.equal(w.resolveCapsule(...at(mid,z), y).hitTag,null,id);
  }
});
