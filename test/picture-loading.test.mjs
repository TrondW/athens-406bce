import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchPicture} from '../src/materials/pbr_textures.js';

const good={ok:true,status:200,blob:async()=>'picture'};
test('a picture whose connection breaks off is asked for again',async()=>{
  let n=0;
  assert.equal(await fetchPicture('/a',async()=>{if(++n<3)throw new TypeError('network');return good},1),'picture');
  assert.equal(n,3);
  n=0;
  assert.equal(await fetchPicture('/a',async()=>++n<2?{ok:true,status:200,blob:async()=>{throw new TypeError('cut off')}}:good,1),'picture');
});
test('a picture that does not exist is asked for once, a dead connection four times',async()=>{
  let n=0;
  await assert.rejects(fetchPicture('/a',async()=>{n++;return {ok:false,status:404}},1),/404/);assert.equal(n,1);
  n=0;
  await assert.rejects(fetchPicture('/a',async()=>{n++;throw new TypeError('network')},1),/network/);assert.equal(n,4);
});
