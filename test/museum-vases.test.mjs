import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pots} from '../src/world/museum-vases-data.js';
import {vaseModel,vaseSets} from '../src/world/museum-vases.js';
import {vasePlaces} from '../src/city/public-places.js';

const list=JSON.parse(readFileSync(new URL('../data/manifests/artifacts_catalog.json',import.meta.url)));
const catalogue=new Map((Array.isArray(list)?list:list.artifacts??list.items).map(a=>[a.id,a]));

test('every painted pot is a catalogued museum piece, free to use and made by 406 BCE',()=>{
  assert.ok(pots.length>=15);
  for(const p of pots){
    const a=catalogue.get(p.id);
    assert.ok(a,p.id);
    assert.ok(a.dateStart<=-406,p.id+' '+a.dateDisplay);
    assert.match(a.rights,/CC0|public domain/i);
    assert.ok(a.accession&&a.record);
  }
});
test('each model stands on its foot at the recorded height, near and far',()=>{
  for(const p of pots)for(const far of [false,true]){
    const g=vaseModel(p.id,far);g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(Math.abs(min.y)<.02,p.id+' foot '+min.y);
    assert.ok(max.y>p.height*.9&&max.y<p.height*1.4,p.id+' height '+max.y);
    for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v));
  }
});
test('every group of pots in the city names pots that exist',()=>{
  const ids=new Set(pots.map(p=>p.id));
  for(const [name,set] of Object.entries(vaseSets))for(const item of set)assert.ok(ids.has(item.id??item[0]),name);
  assert.ok(vasePlaces().length>50);
  for(const o of vasePlaces())assert.ok(vaseSets[o.set],o.set);
});
