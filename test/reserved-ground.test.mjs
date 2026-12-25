import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {places,standing,standsIn,reservedBy,distanceTo,nearestFree} from '../src/data/reserved-ground.js';
import {standsNear} from '../src/data/relief-places.js';
import {vineyard,pointOf} from '../src/data/farm-plots.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';

test('imagined buildings take no ground in the historical city',()=>{
  const ghosts=places.filter(p=>p.scene==='fantasy');
  assert.equal(ghosts.length,11);
  for(const g of ghosts){
    assert.ok(!standsIn(g)&&standsIn(g,'fantasy'));
    for(const purpose of ['plants','grass','people'])
      assert.notEqual(reservedBy(...g.at,purpose)?.id,g.id,g.id+' still holds '+purpose);
  }
  // The ground of these once stood empty, with a ring of cypress around it.
  for(const [x,z] of [[-165,-155],[-540,-310],[-652,-708],[340,265]])assert.ok([undefined,'inner-fields'].includes(reservedBy(x,z,'plants')?.id));
});
test('a place has one id and follows its building',()=>{
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  for(const {id,x,z} of HERO_ENTERABLE_BUILDINGS){
    const place=standing.find(p=>p.id===id);
    assert.deepEqual(place.at,[x,z]);
    assert.equal(reservedBy(x,z,'plants').id,id);
    assert.equal(reservedBy(x,z,'houses').id,id);
  }
  assert.equal(distanceTo({at:[0,0],to:[10,0]},5,3),3);
});
test('plants, crowd and houses do not keep positions of their own for listed places',()=>{
  for(const file of ['world/athens_flora.js','living/crowds.js','city/parcel-exclusions.js','city/athens_living_props.js']){
    const text=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
    for(const {id,at:[x,z]} of places.filter(p=>p.scene)){
      const sign=v=>(v<0?'\\+':'-')+' ?'+Math.abs(v)+'(\\.0)?\\b';
      assert.ok(!new RegExp('x ?'+sign(x)+', ?z ?'+sign(z)).test(text),file+' repeats '+id);
    }
  }
});
test('whoever comes upon held ground is led round it, whatever shape the place has',()=>{
  const step=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),free=(x,z,purpose)=>nearestFree(x,z,purpose)??[x,z];
  // The crowd walks round every place that keeps people off, be it a point, a strip or a field.
  const kept=standing.filter(p=>p.keep.people!==undefined);
  assert.ok(kept.some(p=>p.at&&p.to)&&kept.some(p=>p.on));
  const spots=kept.flatMap(p=>p.at?[p.at,p.to??p.at]:p.round(0,0,1e4));
  assert.ok(spots.length>100);
  for(const [a,b] of spots)for(let u=-1;u<=1;u+=.25)for(let v=-1;v<=1;v+=.25){
    const x=a+u,z=b+v,p=reservedBy(x,z,'people'),to=nearestFree(x,z,'people');
    if(!p){assert.equal(to,undefined);continue}
    assert.equal(reservedBy(...to,'people'),undefined,`${p.id}: ${x},${z} is sent to ${to}, held ground again`);
    // No further than to the rim, or past a neighbour that stands close.
    assert.ok(step(to,[x,z])<(p.at?p.keep.people:p.r+p.keep.people)*1.6+.02,`${p.id}: ${step(to,[x,z])} m away`);
  }
  // Past the festival ship and past a slab that stands alone: along the rim, with no jump.
  const alone=standsNear(0,0,1e4).find(o=>standsNear(o.x,o.z,4).length===1);
  for(const [x,z,off] of [[-298,-331,2.1],[alone.x,alone.z,.4]]){
    let last;for(let s=-12;s<=12;s+=.05){const q=free(x+s,z+off,'people');if(last)assert.ok(step(q,last)<.2,`${x},${z}: ${step(q,last)} m`);last=q}
  }
  // A field has no middle: one leaves it over its nearest edge.
  const [u0,u1]=vineyard.extent.u,[v0,v1]=vineyard.extent.v;
  for(const u of [u0+3,u0+40,u1-25])for(const v of [v0+2,v0+50,v1-9]){
    const [x,z]=pointOf(vineyard,u,v),to=nearestFree(x,z,'plants'),edge=Math.min(u-u0,u1-u,v-v0,v1-v);
    assert.equal(reservedBy(x,z,'plants').id,'vineyard');assert.equal(reservedBy(...to,'plants'),undefined);
    assert.ok(step(to,[x,z])<edge*1.03+.05,`${step(to,[x,z])} m where the edge is ${edge} m away`);
  }
});
