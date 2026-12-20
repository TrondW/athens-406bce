import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeProbeGaps} from '../pipeline/probe-gaps.mjs';

test('interpolation preserves signed direction, faint light and disconnected dark interiors',()=>{
  const a=new Float32Array(7*2*12),grade=new Float32Array(7);
  const put=(i,x)=>{a[i*12]=x;a[i*12+11]=-x/2};
  put(0,.25); put(2,.5); put(5,.125);
  put(7,.75); put(8,1e-8); put(9,.75); put(11,.5); put(13,.5);
  grade[4]=6;
  const before=a.slice();
  assert.equal(bridgeProbeGaps(a,grade,7,2,1,4.4),1);
  assert.equal(a[12],.375);
  assert.equal(a[23],-.1875);
  assert.deepEqual(a.slice(24),before.slice(24));
});

test('no wrap between grid rows and no interpolation off a cliff or between floors',()=>{
  const a=new Float32Array(3*2*3*12),grade=new Float32Array(9);
  a[12*1]=.3; a[12*3]=.6; a[12*9]=.6; a[12*11]=.75;
  grade[4]=8;
  assert.equal(bridgeProbeGaps(a,grade,3,2,3,4.4),0);
  grade[4]=0;
  assert.equal(bridgeProbeGaps(a,grade,3,2,3,4.4),1);
  assert.ok(Math.abs(a[12*10]-.675)<1e-6);
  assert.equal(a[12*2],0);
});
