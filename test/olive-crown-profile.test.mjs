import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three/webgpu';
import {oliveCrown} from '../src/world/olive-stand.js';

// A permanently broad fan hides branch forks even with a sparse alpha mask.
// Sample the geometry of each folded spray before the atlas is projected.
test('drooping olives mix short lateral sprays with long leaders without filling the crown',()=>{
  const g=oliveCrown('attica-olives-searsia');
  const p=g.attributes.position;
  const point=i=>new Vector3().fromBufferAttribute(p,i);
  const widths=[],lengths=[];
  for(let i=0;i<p.count;i+=8){
    const root=point(i).lerp(point(i+1),.5);
    const tip=point(i+6).lerp(point(i+7),.5);
    widths.push(point(i).distanceTo(point(i+1)));
    lengths.push(root.distanceTo(tip));
  }
  widths.sort((a,b)=>a-b);
  const q=f=>widths[Math.floor(widths.length*f)];
  assert.ok(q(.1)<.25 && q(.9)>.42,'narrow laterals and wide fans both present');
  assert.ok(q(.5)<.36,'keep the median below the old mass of overlapping cards');
  assert.ok(lengths.filter(n=>n<.5).length>lengths.length*.1);
  assert.ok(lengths.some(n=>n>.95));
  assert.ok(g.index.count/3<4000,'retain the lower triangle budget');
});
