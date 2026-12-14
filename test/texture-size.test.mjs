import test from 'node:test';
import assert from 'node:assert/strict';
import {mapSize} from '../src/materials/pbr_textures.js';

test('core surface maps keep aspect, never upscale, and use full size on ultra',()=>{
  assert.deepEqual(mapSize(4096,2048,'nor',false),[2048,1024]);
  assert.deepEqual(mapSize(2048,4096,'diff',false),[1024,2048]);
  assert.deepEqual(mapSize(2048,2048,'arm',false),[1024,1024]);
  assert.deepEqual(mapSize(256,512,'diff',false),[256,512]);
  for (const kind of ['nor','diff','arm'])assert.deepEqual(mapSize(4096,4096,kind,true),[4096,4096]);
});
