// The stream at the end of summer, and the goddess who sits down.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {eridanosBed} from '../src/world/eridanos-bed.js';
import {eridanosLowWater} from '../src/world/eridanos-low-water.js';
import {sitDown} from '../src/world/sanctuary-statues.js';

const fetch=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
await loadAthensTerrain();globalThis.fetch=fetch;

test('silt lies between the walls, at the water, and leaves the stream its way',()=>{
  const {chunks,weed,steps}=eridanosLowWater(),{pts,width}=ANCIENT_STREAMS.eridanos,level=eridanosBed().stage;
  assert.ok(chunks.length>=6&&chunks.length<=16,'few pieces '+chunks.length);
  let open=0,seen=0;
  for(const {geometry:g,at} of chunks){
    const p=g.attributes.position;assert.ok(p.count/3<13000);
    for(let i=0;i<p.count;i+=37){
      const x=p.getX(i)+at[0],y=p.getY(i)+at[1],z=p.getZ(i)+at[2],d=distToPolylineWithTangent(x,z,pts).dist;assert.ok(Number.isFinite(y));
      if(steps.some(s=>Math.hypot(s.x-x,s.z-z)<6))continue;
      assert.ok(d<width/2+.45,'outside the wall '+d);assert.ok(y-level(x)<.75&&y-level(x)>-.4,'height '+(y-level(x)));
      seen++;if(d<.35)open++;
    }
  }
  assert.ok(open/seen<.03,'the middle runs free '+open/seen);
  for(const w of weed)assert.ok(distToPolylineWithTangent(w.x,w.z,pts).dist<width/2);
  assert.ok(steps.length>=1);
});
test('hip and knee bend without a jump, and the feet stand flat',()=>{
  let last=sitDown(1,0);
  for(let t=1;t>=0;t-=.004){const q=sitDown(t,0);assert.ok(Math.hypot(q[0]-last[0],q[1]-last[1])<.0062);last=q}
  assert.ok(Math.abs(sitDown(0,0)[2])<.08);assert.ok(sitDown(.36,0)[2]>1.4);
});
