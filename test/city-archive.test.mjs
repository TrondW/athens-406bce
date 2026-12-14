import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {frameDigest,verifiedFrame} from '../tools/city-archive.mjs';

test('survey images retain the measured resolution and original bytes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'archive-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  // APP segment contains a spurious start-of-frame marker. Skip it.
  const bytes=Buffer.alloc(14000);
  bytes.set([255,216,255,225,0,6,255,192,0,0,255,192,0,17,8,3,42,5,160,3]);
  bytes.writeUInt16BE(0xffd9,bytes.length-2);
  const shot={id:'portrait',sha256:frameDigest(bytes)};
  const path=join(dir,'portrait.jpg');
  writeFileSync(path,bytes);
  assert.deepEqual(verifiedFrame(dir,shot),bytes);
  bytes[650]++;
  writeFileSync(path,bytes);
  assert.throws(()=>verifiedFrame(dir,shot),/changed since import/);
  assert.throws(()=>verifiedFrame(dir,{id:'../portrait'}),/Invalid camera/);
  assert.throws(()=>frameDigest(bytes.subarray(0,-1)),/truncated/);
  bytes.writeUInt16BE(906,17);
  writeFileSync(path,bytes);
  assert.throws(()=>verifiedFrame(dir,{id:'portrait'}),/dimensions/);
  bytes.writeUInt16BE(0,4);
  assert.throws(()=>frameDigest(bytes),/header/);
});
