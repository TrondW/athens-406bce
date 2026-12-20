import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marketPan} from '../tools/market-walk.js';

test('the recorded market turn eases into the same avenue composition at irregular frame rates',async()=>{
  for(const intervals of [[16,17],[50,33,67,25]]){
    let time=0,index=0;
    const walker={yaw:-1.52,pitch:-.134},frames=[];
    await marketPan(walker,async()=>{
      frames.push(walker.yaw);
      time+=intervals[index++%intervals.length];
      return time;
    });
    assert.ok(Math.abs(walker.yaw+.05)<1e-6);
    assert.ok(Math.abs(walker.pitch-.024)<1e-6);
    assert.ok(time>3350&&time<3500);
    assert.ok(frames.every((v,i)=>!i||v>=frames[i-1]));
    assert.ok(frames[2]-frames[0]<.001&&walker.yaw-frames.at(-1)<.001);
  }
});
