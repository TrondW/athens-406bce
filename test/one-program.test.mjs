import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modules} from '../tools/preload.mjs';

// An earlier program still lies beside the city (docs/MODEL_AUDIT.md, finding
// 10). Its files share names with ours. The city must never pick one up.
test('the city takes nothing from the earlier program',()=>{
  const used=modules();assert.ok(used.length>500);
  const old=used.filter(f=>/^\/src\/(?:main\.js|world\/heightfield\.js|city\/(?:lots|plan|port)\.js|(?:modules|acropolis|terrain|water|vegetation|ruins)\/)/.test(f));
  assert.deepEqual(old,[]);
});
