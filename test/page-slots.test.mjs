import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {takePages} from '../tools/page-slots.mjs';
const folder=()=>{const f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'slots-')),'locks');fs.mkdirSync(f);return f};
const take=(f,s)=>{fs.mkdirSync(path.join(f,'page-'+s));fs.writeFileSync(path.join(f,'page-'+s,'pid'),String(process.ppid))};
const places=f=>fs.readdirSync(f).filter(n=>n.startsWith('page-'));

test('a run that needs every place holds none while one is busy, then gives up',async()=>{
  const f=folder();take(f,'c');let most=0,tickets=0;
  const look=setInterval(()=>{most=Math.max(most,places(f).length);tickets=Math.max(tickets,fs.readdirSync(path.join(f,'line')).length)},50);
  await assert.rejects(takePages('all',f,1500),/Nothing was measured/);clearInterval(look);
  assert.equal(most,1);assert.equal(tickets,1);
  assert.deepEqual(places(f),['page-c']);assert.deepEqual(fs.readdirSync(path.join(f,'line')),[]);
});
test('it takes all of them once the last is free',async()=>{
  const f=folder();take(f,'c');setTimeout(()=>fs.rmSync(path.join(f,'page-c'),{recursive:true}),700);
  await takePages('all',f,2e4);assert.equal(places(f).length,3);
});
