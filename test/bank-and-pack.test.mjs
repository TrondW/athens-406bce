import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {fromBank} from '../src/geo/attic-waters.js';
import {streetPosts} from '../src/living/folk-city.js';
import {hangPack} from '../src/living/beasts.js';
import {streetNet} from '../src/living/folk-life.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cityPlan} from '../src/city/city-plan.js';

test('nobody has his place by the road in a river bed',()=>{
  const all=streetPosts(streetNet([...ANCIENT_ROADS,...cityPlan().streets])).flatMap(g=>g.people);
  assert.ok(all.length>200,'the streets are peopled');
  assert.deepEqual(all.filter(p=>fromBank(p.x,p.z)<.3).map(p=>[p.x.toFixed(1),p.z.toFixed(1)]),[]);
});
test('the pack donkey carries its baskets upright against the saddle',()=>{
  // One side of the model: foot and rim of a basket that leans out by its foot.
  const g=new BufferGeometry(),lean=.40,p=[];
  for(const h of [-.2,.2])p.push(.293-h*Math.sin(lean),.895+h*Math.cos(lean),0,-(.293-h*Math.sin(lean)),.895+h*Math.cos(lean),0);
  g.setAttribute('position',new Float32BufferAttribute(p,3));hangPack(g);
  const q=g.attributes.position;
  assert.ok(Math.abs(q.getX(0)-q.getX(2))<.01,'foot and rim stand over each other');
  assert.ok(Math.abs(q.getX(0)+q.getX(1))<1e-6,'both sides alike');
  assert.ok(q.getY(2)>q.getY(0)+.38);
});
