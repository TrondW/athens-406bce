import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {plants,render} from '../tools/plant-library.mjs';

const root=new URL('../docs/',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const html=read('PlantLibrary.html'),rows=plants();

test('both bible editions and the atlas generator link the current offline register',()=>{
  assert.equal(html,render());
  for(const name of ['HISTORICAL_BIBLE.md','Reconstruction.html','../tools/reconstruction-atlas.mjs'])
    assert.match(read(name),/PlantLibrary\.html/);
  for(const [,link] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(link.startsWith('#'))assert.ok(html.includes('id="'+link.slice(1)+'"'),link);
    else assert.ok(existsSync(new URL(link,root)),link);
  }
  for(const [id,status] of [['fig','Model'],['myrtle','Model'],['rush','Review'],['gazania','Excluded'],['bougainvillea','Excluded']])
    assert.equal(rows.find(p=>p.id===id).status,status);
});

test('filters combine, clear, and uncover a hidden plant on direct navigation',()=>{
  const elements=new Map(),events={};
  const node=id=>{if(!elements.has(id))elements.set(id,{value:''});return elements.get(id)};
  const list=rows.map(p=>Object.assign(node(p.id),{tagName:'TR',dataset:p,textContent:Object.values(p).join(' '),scrollIntoView(){this.seen=true}}));
  const location={hash:''};
  runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],{document:{getElementById:node,querySelectorAll:()=>list},
    location,window:{addEventListener:(name,f)=>events[name]=f}});
  node('find').value='lavender Searsia violet';node('find').oninput();
  assert.deepEqual(list.filter(p=>!p.hidden).map(p=>p.dataset.id),['lavender']);
  assert.equal(node('lavender').dataset.source,'coordination/plant-holds79');
  node('find').value='ILISSOS flowers';
  node('setting').value='Water';
  node('status').value='Review';
  node('find').oninput();
  assert.deepEqual(list.filter(p=>!p.hidden).map(p=>p.dataset.id),['loosestrife']);
  node('find').value='zzzz';node('find').oninput();assert.equal(node('empty').hidden,false);
  location.hash='#leek';events.hashchange();assert.ok(node('leek').seen&&!node('leek').hidden);
  node('clear').onclick();assert.ok(list.every(p=>!p.hidden));
});
