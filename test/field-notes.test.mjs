import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const base=new URL('../docs/visual-review/',import.meta.url);
const file=(name)=>readFileSync(new URL(name,base));
const index=JSON.parse(file('rounds.js').toString().trim().slice('window.athensRounds='.length,-1));
test('each tab has its own record and real captures, and the index is complete',()=>{
  const ids=readdirSync(new URL('rounds/',base)).filter(id=>!id.startsWith('.'));
  assert.deepEqual(index.map(r=>r.id).sort(),ids.sort());
  assert.ok(index.length>=2);
  for(const [i,r] of index.entries()){
    const root='rounds/'+r.id+'/';
    assert.equal(i,r.number);
    assert.deepEqual(JSON.parse(file(root+'review.json')),r);
    assert.equal(r.scores.length,7);
    assert.ok(r.scores.every(([n,note])=>note.length && (n===null || n>=0&&n<=5)));
    for(const view of Object.keys(r.frames)){
      for(const type of ['.jpg','-sm.jpg']){
        const data=file(root+view+type);
        assert.equal(data.readUInt16BE(),0xffd8);
        assert.equal(data.readUInt16BE(data.length-2),0xffd9);
      }
    }
    if(r.detail)assert.equal(file(root+'detail.jpg').readUInt16BE(),0xffd8);
    if(r.movie){
      assert.ok(Object.hasOwn(r.frames,r.movie));
      assert.equal(file(root+'motion.mp4').toString('ascii',4,8),'ftyp');
    }
  }
});
test('re-publishing a round cannot replace an existing record',()=>{
  const path=new URL('rounds/'+index[0].id+'/review.json',base);
  const result=spawnSync(process.execPath,['tools/publish-review.mjs',decodeURIComponent(path.pathname)],{cwd:new URL('../../',base),encoding:'utf8'});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Use a new round ID/);
});
