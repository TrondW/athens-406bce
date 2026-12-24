import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {Session,publish} from '../src/core/session.js';

test('the opening goes forward only',()=>{
  const s=new Session();assert.equal(s.playable,false);
  s.reach('ready').reach('playable');assert.equal(s.ready,true);assert.equal(s.playable,true);
  assert.throws(()=>s.reach('later'));
});
test('the page shows the session, and keeps what a tool set before it',()=>{
  const s=new Session(),page={__BENCH_ACTIVE:true};publish(page,s);
  assert.equal(s.measuring,true);assert.equal(page.__READY,undefined);
  page.__BENCH_ACTIVE=false;assert.equal(s.measuring,false);
  s.reach('playable');assert.equal(page.__PLAYABLE,true);assert.equal(page.__READY,undefined);
  s.walker={active:true};assert.equal(page.__WALKER,s.walker);assert.equal(s.walking,true);
  s.walker.active=false;assert.equal(s.walking,false);
});
test('no module of the city (the test stand of the hero is a page of its own) reads the visit from the window',()=>{
  const root=new URL('../src',import.meta.url).pathname,bad=[];
  (function walk(d){for(const f of readdirSync(d)){const p=d+'/'+f;if(statSync(p).isDirectory())walk(p);
    else if(f.endsWith('.js')&&p!==root+'/main.js'&&p!==root+'/game/hero-study.js'&&/window\.__(WALKER|READY|PLAYABLE|BENCH_ACTIVE|INTERIORS|REVIEW_GPU_ERRORS)\b/.test(readFileSync(p,'utf8')))bad.push(p.slice(root.length+1))}})(root);
  assert.deepEqual(bad,[]);
});
