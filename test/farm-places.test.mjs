// The page takes the places of the farmhouses from a list. It must say what the search would find today.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchFarms,written} from '../tools/farm-places.mjs';

test('the list of farm places is what the search for gentle ground finds today',async()=>{
  const found=await searchFarms();
  assert.ok(found.size>100);
  assert.equal(readFileSync(new URL('../src/data/farm-places.js',import.meta.url),'utf8'),written(found),'node tools/farm-places.mjs, then tools/farmsteads.mjs');
});
