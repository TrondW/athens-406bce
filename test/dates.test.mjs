import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stood,YEAR} from '../src/data/dates.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {places,standsIn} from '../src/data/reserved-ground.js';

test('dates answer yes, perhaps or no',()=>{
  assert.equal(stood({built:[-438,-432]}),'yes');
  assert.equal(stood({built:[-425,-401]}),'perhaps');
  assert.equal(stood({built:[-335,-335]}),'no');
  assert.equal(stood({built:[-500,-500],until:-404},-403),'no');
});
test('every monument of the city could stand in 406',()=>{
  const open=[];
  for(const [id,m] of Object.entries(MONUMENTS_406BCE)){
    assert.ok(m.built,id+' has no years');assert.ok(m.built[0]<=m.built[1],id);
    const answer=stood(m);assert.notEqual(answer,'no',id);
    if(answer==='perhaps')open.push(id);
    // The years agree with the words people read.
    for(const [,y] of m.completed.matchAll(/(\d{3}) *(?:BCE|\/)/g))
      if(!/Parapet|images|unfinished/.test(m.completed))assert.ok(m.built.includes(-y)||m.until===-y||-y===-406&&m.built[0]===-406,id+' '+y);
  }
  // The dates alone do not prove these. Adding to this list is a decision.
  assert.deepEqual(open.sort(),['arrephorion','artemis_agrotera','great_altar_athena','mint','simon_shoemaker','theatre_dionysus','zeus_polieus']);
});
test('nothing on the list of later buildings has a year that reaches 406',()=>{
  const list=JSON.parse(readFileSync(new URL('../data/manifests/anachronisms_406bce.json',import.meta.url))).excluded_monuments;
  for(const m of list){assert.ok(Number.isInteger(m.earliest),m.name);assert.equal(stood({built:[m.earliest,m.earliest]}),'no',m.name)}
  assert.ok(list.length>20);assert.equal(YEAR,-406);
});
test('the imagined skyline does not stand in the historical city',()=>{
  for(const p of places)if(p.scene==='fantasy')assert.equal(standsIn(p,'historical'),false,p.id);
});
