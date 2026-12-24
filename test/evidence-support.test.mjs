import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {digest,evidence,needs,optional,record,snapshot} from './support/evidence.mjs';

const here='package.json',gone=evidence('never-recorded.json');

test('a check runs when its evidence is here and otherwise names what is missing',async()=>{
  assert.deepEqual(needs(),{});
  assert.deepEqual(needs(here),{});
  assert.equal(needs(here,gone).skip,`evidence ${gone} is not in this checkout`);
  assert.equal(record(here).type,'module');
  assert.equal(record(gone),undefined);
  assert.equal((await optional('test/support/evidence.mjs',here)).needs,needs);
  assert.equal((await optional('test/support/evidence.mjs',gone)).needs,undefined);
});

test('a snapshot holds only for the sources it was made from, and names the tool that renews it',()=>{
  const from=sources=>snapshot({made:'18 December',sources:()=>sources,tool:'tools/lane-register.mjs'},here);
  assert.deepEqual(from({[here]:digest(here)}),{});
  assert.equal(from({[here]:'0'.repeat(64)}).skip,
    'snapshot of 18 December, the city has changed since (package.json): rerun tools/lane-register.mjs');
  assert.match(from({[here]:digest(here),'src/gone.js':digest(here)}).skip,/changed since \(src\/gone\.js\)/);
  // Without the record there are no hashes to compare.
  assert.match(snapshot({sources(){throw Error('Read too early')}},gone).skip,/is not in this checkout/);
});

test('no test reaches the evidence by a fixed import, which would stop the whole file without it',()=>{
  const dir=new URL('./',import.meta.url),seen=new Map();
  // First evidence file on any chain of fixed imports. A dynamic import() is not one.
  function reach(url){
    if(url.pathname.includes('/docs/coordination/evidence/'))return url.pathname.split('/').at(-1);
    if(seen.has(url.href)||!existsSync(url))return seen.get(url.href);
    seen.set(url.href,undefined);
    const code=readFileSync(url,'utf8');
    for(const [,a,b] of code.matchAll(/\b(?:import|export)\b[^;'"()]*?\bfrom\s*['"](\.[^'"]+)['"]|\bimport\s*['"](\.[^'"]+)['"]/g)){
      const hit=reach(new URL(a??b,url));
      if(hit){seen.set(url.href,hit);break;}
    }
    return seen.get(url.href);
  }
  const files=readdirSync(dir).filter(f=>f.endsWith('.test.mjs'));
  assert.ok(files.length>100);
  assert.deepEqual(files.flatMap(f=>{const hit=reach(new URL(f,dir));return hit?[f+' needs '+hit]:[];}),[],
    'Load it with optional() from test/support/evidence.mjs');
});
