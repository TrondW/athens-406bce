import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry} from 'three';
import {evidence,needs,optional} from './support/evidence.mjs';

const probe=evidence('athena-support.mjs');
const {intersections,measure}=await optional(probe);

test('the fitted Nike seat is above the palm and no central prop descends from it',needs(probe),()=>{
  const m=measure();
  assert.equal(m.gapMm.length,91);
  assert.deepEqual([m.gapMm[0],m.gapMm[45],m.gapMm.at(-1)].map(mm=>+mm.toFixed(1)),[10.6,65.9,88.7]);
  assert.ok(Math.abs(m.seatTopM-m.seatBottomM-.107)<1e-6);
  assert.ok(Math.abs(m.crestAboveNaveM-11.544)<.001);
  assert.equal(m.intersectingFaces,0);
  const [x,,z]=m.seatCentre;
  // All vertices are outside the tested height range. A vertex-only
  // test would fail to detect a narrow post passing through the probe.
  const post=new BoxGeometry(.12,6,.12).translate(x,3,z);
  assert.ok(intersections(post)>0);
  assert.equal(intersections(post.translate(1,0,0)),0);
  post.dispose();
});
