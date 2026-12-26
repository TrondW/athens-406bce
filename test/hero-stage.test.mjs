// The waiting line of the studio (tools/hero-stage.mjs): never more pages than places, and nobody waits for one who is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {standInLine} from '../tools/hero-stage.mjs';

const folder=()=>mkdtempSync(path.join(tmpdir(),'stage-line-')),say=()=>{};
test('never more than three at once, and everybody comes to his turn',async()=>{
  const f=folder();let inside=0,most=0,done=0;
  await Promise.all(Array.from({length:9},async()=>{const {place,leave}=await standInLine(f,{places:3,every:5,say});assert(place>=1&&place<=3);most=Math.max(most,++inside);await new Promise(r=>setTimeout(r,12));inside--;leave();done++}));
  assert.equal(most,3);assert.equal(done,9);assert.deepEqual(readdirSync(f),['line']);assert.deepEqual(readdirSync(path.join(f,'line')),[]);rmSync(f,{recursive:true});
});
test('the place of a process that has ended is free, that of one that lives is not',async()=>{
  const f=folder(),{leave}=await standInLine(f,{places:1,every:5,say});assert(readdirSync(f).includes('place-1'));
  let second=null;const wait=standInLine(f,{places:1,every:5,say}).then(r=>second=r);await new Promise(r=>setTimeout(r,60));assert.equal(second,null,'he waits while the first lives');leave();await wait;second.leave();
  const gone=spawnSync(process.execPath,['-e','console.log(process.pid)']).stdout.toString().trim();mkdirSync(path.join(f,'place-1'));writeFileSync(path.join(f,'place-1','pid'),gone);writeFileSync(path.join(f,'line','000000000000001-'+gone+'-x'),gone);
  const t=Date.now(),{leave:out}=await standInLine(f,{places:1,every:5,say});assert(Date.now()-t<2000,'the lock of a dead process held him up');out();rmSync(f,{recursive:true});
});
