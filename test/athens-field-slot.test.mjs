import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {append,readJournal,receipt,replay,verifyReceipts} from '../tools/athens-field-slot.mjs';
import {present} from './support/evidence.mjs';

const sha='a'.repeat(64),at='2026-12-18T20:30:00.000Z';
const proof={path:'receipt.md',sha256:sha};
const base=(events=[])=>({version:1,events});
const book=(over={})=>({id:randomUUID(),at,action:'book',task:'coverage',holder:'datum',profile:'chrome-main',channel:'datum-walk-01',purpose:'motion',expectedBuild:sha,receipt:proof,note:'Owner cleared slot for distinct route; no idle-host claim.',...over});
const release=(b,over={})=>({id:randomUUID(),at,action:'release',booking:b.id,task:b.task,holder:b.holder,channel:b.channel,outcome:'completed',actualBuild:sha,receipt:proof,note:'Capture stopped; archive retained.',...over});
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'athens-field-slot-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const path=join(dir,'journal.json');writeFileSync(path,JSON.stringify(base())+'\n');return {dir,path};}

test('uninitialized is not a verified release; exact handback permits next unique channel',()=>{
  assert.equal(replay(base()).status,'uninitialized');
  const b=book(),r=release(b),b2=book({channel:'datum-walk-02'});
  assert.equal(replay(base([b])).status,'booked');
  assert.equal(replay(base([b,r])).status,'released');
  assert.equal(replay(base([b,r,b2])).active.id,b2.id);
});
test('no auto expiry and no concurrent booking across channels/profiles',()=>{
  const b=book(),b2=book({at:'2036-12-18T20:30:00.000Z',channel:'other',profile:'other-profile',holder:'other'});
  assert.throws(()=>replay(base([b,b2])),/already booked/);
  assert.equal(replay(base([b])).active.id,b.id);
});
test('cannot release with wrong holder, task, channel or booking ID',()=>{
  const b=book();for(const bad of [{holder:'other'},{task:'pacing'},{channel:'other'},{booking:randomUUID()}])
    assert.throws(()=>replay(base([b,release(b,bad)])),/exact active booking/);
  assert.throws(()=>replay(base([release(b)])),/exact active booking/);
});
test('abort/not-run can release without a captured build, completion cannot',()=>{
  const b=book();for(const outcome of ['aborted','not-run'])assert.equal(replay(base([b,release(b,{outcome,actualBuild:'unknown'})])).status,'released');
  assert.throws(()=>replay(base([b,release(b,{actualBuild:'unknown'})])),/Completed capture/);
  assert.throws(()=>replay(base([b,release(b,{actualBuild:'b'.repeat(64)})])),/matching expected and actual/);
  assert.equal(replay(base([b,release(b,{outcome:'aborted',actualBuild:'b'.repeat(64)})])).status,'released');
});
test('reused channel and out-of-order time or duplicate event are rejected',()=>{
  const b=book(),r=release(b);
  assert.throws(()=>replay(base([b,r,book()])),/new capture channel/);
  assert.throws(()=>replay(base([b,{...r,at:'2026-12-18T20:29:59.999Z'}])),/out-of-order/);
  assert.throws(()=>replay(base([b,r,{...book({channel:'fresh'}),id:r.id}])),/duplicate/);
});
test('malformed records, purpose, path and absent build rejected',()=>{
  for(const bad of [{purpose:'approval'},{expectedBuild:'unknown'},{holder:null},{task:'../coverage'},{note:''},{receipt:{...proof,path:'../private'}},{receipt:{...proof,sha256:'fake'}}])assert.throws(()=>replay(base([book(bad)])));
  assert.throws(()=>replay({version:2,events:[]}),/Invalid field-slot journal/);
});
test('evidence path remains within checkout; detect modified and missing receipts',t=>{
  const {dir}=fixture(t);writeFileSync(join(dir,'receipt.md'),'fresh handoff');
  const rec=receipt(dir,'receipt.md'),b=book({receipt:rec});
  assert.deepEqual(verifyReceipts(dir,base([b])),[]);
  assert.throws(()=>receipt(dir,'../outside-file'),/repository-relative/);
  assert.throws(()=>receipt(dir,join(dir,'receipt.md')),/repository-relative/);
  const external=mkdtempSync(join(tmpdir(),'athens-field-outside-'));t.after(()=>rmSync(external,{recursive:true,force:true}));
  writeFileSync(join(external,'external.txt'),'elsewhere');symlinkSync(join(external,'external.txt'),join(dir,'alias.txt'));
  assert.throws(()=>receipt(dir,'alias.txt'),/escapes/);
  writeFileSync(join(dir,'receipt.md'),'edited');assert.equal(verifyReceipts(dir,base([b]))[0].error,'changed');
  rmSync(join(dir,'receipt.md'));assert.equal(verifyReceipts(dir,base([b]))[0].error,'missing or invalid');
});
test('actual file append preserves previous events; rejected state never overwrites',t=>{
  const {path}=fixture(t),b=book();assert.equal(readJournal(path).events.length,0);
  append(path,b);const frozen=readFileSync(path,'utf8');
  assert.throws(()=>append(path,book({channel:'other'})),/already booked/);
  assert.equal(readFileSync(path,'utf8'),frozen);
  append(path,release(b));assert.deepEqual(readJournal(path).events[0],b);
});
test('missing journal is a blocker, never initialized or overwritten',t=>{
  const {path}=fixture(t);rmSync(path);
  assert.throws(()=>readJournal(path),/journal missing/);
  assert.throws(()=>append(path,book()),/journal missing/);
  assert.throws(()=>readJournal(path),/journal missing/);
});
test('changed prior receipt blocks new booking but active holder can hand back',t=>{
  const {path,dir}=fixture(t),options={base:dir};
  writeFileSync(join(dir,'first.md'),'fresh handoff');writeFileSync(join(dir,'second.md'),'returned');
  const b=book({receipt:receipt(dir,'first.md')});append(path,b,options);
  writeFileSync(join(dir,'first.md'),'changed');const r=release(b,{receipt:receipt(dir,'second.md')});
  assert.equal(append(path,r,options).status,'released');
  const b2=book({channel:'fresh',receipt:receipt(dir,'second.md')});
  assert.throws(()=>append(path,b2,options),/Prior field receipts missing\/changed/);
  writeFileSync(join(dir,'first.md'),'fresh handoff');assert.equal(append(path,b2,options).status,'booked');
});
test('new evidence changed before append or self-referencing journal is rejected',t=>{
  const {path,dir}=fixture(t);writeFileSync(join(dir,'receipt.md'),'before');
  const b=book({receipt:receipt(dir,'receipt.md')});writeFileSync(join(dir,'receipt.md'),'after');
  assert.throws(()=>append(path,b,{base:dir}),/changed before/);
  assert.throws(()=>append(path,book({receipt:receipt(dir,'journal.json')}),{base:dir}),/cannot be its own evidence/);
});
test('abandoned or active writer lock never automatically cleared',t=>{
  const {path}=fixture(t);mkdirSync(path+'.lock');
  assert.throws(()=>append(path,book()),/writer active/);assert.equal(readJournal(path).events.length,0);
  assert.throws(()=>mkdirSync(path+'.lock'),/EEXIST/);
});
test('two simultaneous processes cannot both book',async t=>{
  const {path}=fixture(t),code=`import {append} from ${JSON.stringify(new URL('../tools/athens-field-slot.mjs',import.meta.url).href)}; try { append(process.argv[1],JSON.parse(process.argv[2])) } catch(e) { console.error(e.message); process.exitCode=1 }`;
  function run(event){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,['--input-type=module','-e',code,path,JSON.stringify(event)],{stdio:['ignore','ignore','ignore']});child.on('error',reject);child.on('exit',resolve);});}
  const results=await Promise.all([run(book()),run(book({channel:'other',holder:'other'}))]);
  assert.deepEqual(results.sort(),[0,1]);assert.equal(readJournal(path).events.length,1);
});
test('symlinked CLI invocation executes read-only status, rather than silent success',t=>{
  const {dir}=fixture(t),alias=join(dir,'slot-cli.mjs');
  symlinkSync(fileURLToPath(new URL('../tools/athens-field-slot.mjs',import.meta.url)),alias);
  const result=spawnSync(process.execPath,[alias,'status'],{encoding:'utf8'});
  // The journal stays in the shared folder. A checkout without it has to hear so.
  if(!present('docs/coordination/field-slots.json')){
    assert.equal(result.status,1);assert.equal(result.stdout,'');assert.match(result.stderr,/^Field-slot journal missing/);return;
  }
  assert.equal(result.status,0);assert.ok(['uninitialized','booked','released'].includes(JSON.parse(result.stdout).status));
});
