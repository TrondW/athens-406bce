import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {slopeReserve,slopeWalks} from '../src/city/peripatos-route.js';
import {distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildSouthCliffGeometry,southCliffSurface} from '../src/world/athens_terrain_mesh.js';

test('the sculpted south face keeps short vertical spans without entering the Peripatos', async t => {
  t.mock.method(globalThis,'fetch',async url => new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const cliff = buildSouthCliffGeometry();
  assert.equal(southCliffSurface(),cliff);
  const {position,uv} = cliff.attributes;
  const index = cliff.index.array;
  assert.ok(index.length/3 <= 26000,'triangles '+index.length/3);
  const path = slopeWalks[0], spans = [];
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), mid = new Vector3();
  let low = Infinity, high = -Infinity, near = Infinity;
  function clearance(p) {
    if (p.z < 62) return;
    assert.ok(!slopeReserve(p.x,p.z,.28),'rock in the walking or retaining strip at '+[p.x,p.z]);
    near = Math.min(near,distToPolylineWithTangent(p.x,p.z,path.pts).dist - path.width/2);
  }
  for (const i of new Set(index)) {
    a.fromBufferAttribute(position,i);
    low = Math.min(low,a.y);
    high = Math.max(high,a.y);
    clearance(a);
  }
  for (let i=0;i<index.length;i+=3) {
    a.fromBufferAttribute(position,index[i]);
    b.fromBufferAttribute(position,index[i+1]);
    c.fromBufferAttribute(position,index[i+2]);
    for (let j=0;j<3;j++) {
      const first = index[i+j], last = index[i+(j+1)%3];
      if (uv.getX(first) === uv.getX(last)) {
        spans.push(Math.abs(position.getY(first)-position.getY(last)));
      }
    }
    if (Math.max(a.z,b.z,c.z) >= 62) {
      clearance(mid.lerpVectors(a,b,.5));
      clearance(mid.lerpVectors(b,c,.5));
      clearance(mid.lerpVectors(c,a,.5));
    }
    // The face can overhang, so test the actual 3D area.
    assert.ok(b.sub(a).cross(c.sub(a)).length()>.02);
  }
  assert.ok(low < 114 && high > 149,'levels '+[low,high]);
  assert.ok(near > 1.5,'near '+near);
  spans.sort((a,b)=>a-b);
  assert.ok(spans.length > 15000);
  assert.ok(spans[Math.floor(spans.length*.99)] < 2,'span '+[spans[Math.floor(spans.length*.99)],spans.at(-1)]);
  assert.ok(spans.at(-1) < 2.8);
});
