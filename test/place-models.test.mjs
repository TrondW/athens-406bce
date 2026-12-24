import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {named} from '../src/core/module-worker.js';
import {createPlaceModels,remote} from '../src/city/place-models.js';
import {placeShape} from '../src/city/place-shapes.js';

const root=path.resolve(import.meta.dirname,'..');
// Every module of a worker is rewritten by its imports. One wrong name stops
// the worker, and then all its work falls back on the page without a word.
function walk(file,seen=new Set(),above=[]){
  assert(!above.includes(file),'modules in a circle: '+[...above,file].map(f=>path.basename(f)).join(' > '));
  if(seen.has(file))return seen;seen.add(file);
  const text=fs.readFileSync(file,'utf8'),names=[...text.matchAll(named)].map(m=>m[3]);
  // Compare with a plain reading of the import lines.
  const lines=(text.match(/\bfrom\s*['"]/g)??[]).length;
  assert(names.length>=lines,path.basename(file)+' has an import that the loader does not see');
  for(const n of names){
    if(/^[./]/.test(n))walk(path.resolve(path.dirname(file),n),seen,[...above,file]);
    else assert(/^three(\/|$)/.test(n),path.basename(file)+' imports '+n);
  }
  return seen;
}
test('the workers find all their modules, and no word in a table is taken for one',()=>{
  assert(walk(path.join(root,'src/city/place-model-worker.js')).size>8);
  walk(path.join(root,'src/core/far-forms-worker.js'));
  assert.deepEqual([...`export const a={kind:'position'};\nimport {b} from './b.js';import './c.js';export * from "./d.js"`.matchAll(named)].map(m=>m[3]),['./b.js','./c.js','./d.js']);
});
test('the worker makes the same shape as the page, the plain ones plain',async()=>{
  const sent=[];globalThis.self={postMessage:m=>sent.push(m)};
  await import('../src/city/place-model-worker.js');
  for(const kind of ['trade/altar/0','trade/altar/0/coarse','step/2x3/1/1.2','plot/2x3/1','booth/potter/0','flower/ivy/1/far','potters/painters','gift/'+JSON.stringify(['precinct/0',{w:3.5,d:2.39,ledge:.76,step:2.31,loose:true,shrine:true,scale:1.25,variant:2,left:true,right:true}])]){
    assert(remote(kind),kind);
    self.onmessage({data:kind});
    const m=sent.at(-1),g=placeShape(kind);assert.equal(m.error,undefined,kind);
    assert.deepEqual(m.attributes.position.array,g.attributes.position.array,kind);
  }
  const size=k=>placeShape(k).attributes.position.count;
  assert(size('trade/altar/0/coarse')<size('trade/altar/0'));
  delete globalThis.self;
});
test('the nearest is made first, and a worker that cannot start says so',async()=>{
  const posts=[],w={postMessage:k=>posts.push(k),terminate(){}},m=createPlaceModels(()=>w);
  m.ask('flower/ivy/1',50);m.ask('step/2x3/1/1.2',10);await new Promise(r=>setTimeout(r));
  assert.deepEqual(posts,['step/2x3/1/1.2']);
  assert(m.ask('step/2x3/1/1.2'));assert.equal(m.take('step/2x3/1/1.2'),undefined);
  const bad=createPlaceModels(()=>{throw new Error('no')});assert(bad.ask('flower/ivy/1'));await new Promise(r=>setTimeout(r));
  assert(bad.failed&&!bad.ask('flower/ivy/1'));
});
