import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unpackGeometries} from '../src/core/cache.js';
import {bakeFigures} from '../src/world/athens_sculptures.js';

test('the baked figures match what the sculptor would mesh now',()=>{
  const file=readFileSync(new URL('../generated/figures-v1.bin',import.meta.url));
  const baked=unpackGeometries(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),fresh=bakeFigures();
  assert.deepEqual(Object.keys(baked),Object.keys(fresh));
  for(const [key,geo] of Object.entries(fresh)){
    assert.deepEqual(Object.keys(baked[key].attributes),Object.keys(geo.attributes),key);
    for(const [name,a] of [...Object.entries(geo.attributes),['index',geo.index]]){
      const b=name==='index'?baked[key].index:baked[key].attributes[name];
      assert.ok(b.normalized===a.normalized&&Buffer.compare(Buffer.from(b.array.buffer),Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))===0,
        key+' '+name+' is stale: run node tools/bake.mjs figures');
    }
  }
});
