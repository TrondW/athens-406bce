import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the offline gate walker loads the local carving and restores fetch on a failed decode',async t=>{
  const originalFetch=globalThis.fetch;
  const bytes=readFileSync(new URL('../src/data/doorway-herm.bin',import.meta.url));
  const RealResponse=globalThis.Response;
  let requests=0;
  // Stop at asset decoding, before the full world or traffic would be built.
  t.mock.method(globalThis,'Response',function(body){
    assert.deepEqual(body,bytes);
    requests++;
    const damaged=Buffer.from(body);
    damaged[0]^=1;
    return new RealResponse(damaged);
  });
  await assert.rejects(import('../tools/west-gates-walk.mjs'),/Invalid doorway herm/);
  assert.equal(requests,1);
  assert.equal(globalThis.fetch,originalFetch);
});
