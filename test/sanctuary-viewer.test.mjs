import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orientation,projectRoom,roomBasis} from '../tools/sanctuary-viewer.mjs';

test('panorama initial directions centre the target from the front, side and rear',()=>{
  for(const [eye,look] of [
    [[.58,2.14,18.4],[0,5.58,.6]],
    [[-.81,2.14,5.76],[0,1.44,2.43]],
    [[5.58,2.14,-.72],[-1,4.7,12]],
    [[0,2,5],[0,6,26]]
  ]){
    const view=roomBasis(...orientation(eye,look),47,16/9);
    const d=look.map((n,i)=>n-eye[i]);
    for(let k=0;k<3;k++)assert.ok(Math.abs(view[6+k]-d[k]/Math.hypot(...d))<1e-8);
    assert.ok(Math.abs(view.slice(0,3).reduce((s,n,i)=>s+n*view[3+i],0))<1e-8);
  }
});

test('the panorama wraps at the doorway without a seam, an axis flip or a pole discontinuity',()=>{
  const texels=new Uint8Array(4*8*4);
  for(let y=0;y<4;y++)for(let x=0;x<8;x++)texels.set([x*20,y*60,0,255],4*(8*y+x));
  function sample(yaw,pitch=0){
    const frame={data:new Uint8Array(4),width:1,height:1};
    return [...projectRoom(texels,8,4,roomBasis(yaw,pitch,60,1),frame).data];
  }
  assert.deepEqual(sample(0),[70,90,0,255]);
  assert.deepEqual(sample(Math.PI/2),[110,90,0,255]);
  assert.deepEqual(sample(-Math.PI/2),[30,90,0,255]);
  assert.deepEqual(sample(Math.PI),sample(-Math.PI));
  assert.deepEqual(sample(Math.PI),[70,90,0,255]);
  assert.equal(sample(0,Math.PI/2)[1],0);
  assert.equal(sample(0,-Math.PI/2)[1],180);
});
