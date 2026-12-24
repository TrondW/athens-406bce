import test from 'node:test';
import assert from 'node:assert/strict';
import {sight} from '../src/core/sight.js';

test('what is seen is tested seldom, what is hidden in every view',()=>{
  let asked=0,wall=false;const filter={views:0,occluded:()=>{asked++;return wall}},hidden=sight(4);
  for(let v=0;v<100;v++){filter.views=v;for(let i=0;i<40;i++)assert.equal(hidden(filter,i,null,null),false)}
  assert.ok(asked<1300,asked+' tests');
  // A wall that comes between hides within a few views, and never too long.
  wall=true;for(let v=100;v<105;v++){filter.views=v;for(let i=0;i<40;i++)hidden(filter,i)}
  for(let i=0;i<40;i++)assert.equal(hidden(filter,i),true);
  wall=false;for(let i=0;i<40;i++)assert.equal(hidden(filter,i),false);
  // What a hill hides holds until the eye has moved on.
  const hill={views:200,place:5,byHill:true,occluded:()=>{asked++;return true}},behind=sight();
  asked=0;for(let v=0;v<20;v++){hill.views++;assert.equal(behind(hill,3),true)}assert.equal(asked,1);
  hill.place=6;behind(hill,3);assert.equal(asked,2);
  // A filter that does not count views is always asked.
  asked=0;const plain={occluded:()=>{asked++;return false}};for(let k=0;k<9;k++)hidden(plain,1);assert.equal(asked,9);
});
