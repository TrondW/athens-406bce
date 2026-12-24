import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeProbeGaps,closedRooms,lightClosedRooms,lightSealedGround,lightSolidProbes} from '../pipeline/probe-gaps.mjs';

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

test('a room takes the open light beside it at its own height; stoa and lane keep their shade',()=>{
  // Walls met by the 32 level rays: open, room, stoa, lane, open.
  const rooms=closedRooms([0,31,24,0,0]);
  assert.deepEqual([...rooms],[0,1,0,0,0]);
  const a=new Float32Array(5*12);
  [.5,.015,.25,.02,.75].forEach((v,i)=>a.fill(v,12*i,12*i+12));
  const before=a.slice();
  assert.equal(lightClosedRooms(a,new Float32Array(5),5,1,1,4.4,rooms),1);
  assert.equal(a[12],.375);
  assert.deepEqual(a.slice(24),before.slice(24));
  // On a bastion 4 m high the neighbour's second level is level with the floor.
  const b=new Float32Array(2*2*12);
  b.fill(.1,0,12);b.fill(.9,24,36);
  assert.equal(lightClosedRooms(b,new Float32Array([0,4]),2,2,1,4,new Uint8Array([0,1,0,0])),1);
  assert.ok(Math.abs(b[12]-.9)<1e-6);
  // A dark room is no source for a gap beside it.
  const c=new Float32Array(3*12);c.fill(.015,0,12);c.fill(.4,24);
  assert.equal(bridgeProbeGaps(c,new Float32Array(3),3,1,1,4.4,new Uint8Array([1,0,0])),0);
});

test('a probe sealed in a column takes the light around it, one in the wall of a dark hall does not',()=>{
  const ring=v=>{const a=new Float32Array(9*12);v.forEach((q,i)=>a.fill(q,12*i,12*i+12));return a};
  const shaft=ring([.2,.3,.4, .2,0,.4, .2,.3,.4]);
  assert.equal(lightSolidProbes(shaft,3,1,3,[0,0,0,0,1,0,0,0,0]),1);
  assert.ok(Math.abs(shaft[48]-.3)<1e-6);
  const wall=ring([.3,.3,.3, 0,0,0, .01,.01,.01]);
  assert.equal(lightSolidProbes(wall,3,1,3,[0,0,0,1,1,1,0,0,0]),0);
  // Dim is not solid.
  assert.equal(lightSolidProbes(ring([.2,.3,.4, .2,.001,.4, .2,.3,.4]),3,1,3,Array(9).fill(0)),0);
});

test('ground sealed in a house takes the light beside it, one texel deep',()=>{
  const rgb=new Float32Array(3*5);rgb.set([.2,.3,.4]);
  assert.equal(lightSealedGround(rgb,5,1),1);
  assert.deepEqual([...rgb.slice(3,6)],[...rgb.slice(0,3)]);
  assert.deepEqual([...rgb.slice(6)],Array(9).fill(0));
});
