// The workplaces: light enough to stream, solid where they look solid,
// and with room for the one who works there and for the one who wants work.
import test from 'node:test';
import assert from 'node:assert/strict';
import {placeShape} from '../src/city/place-shapes.js';
import {remote} from '../src/city/place-models.js';
import {workYards,yardSolids} from '../src/city/work-yards.js';
import {places} from '../src/life/trades/places.js';
import {spots} from '../src/game/pack-trades.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {readFileSync} from 'node:fs';
import {named} from '../src/core/module-worker.js';
import {heightAt} from '../src/world/athens_heightfield.js';

test('a workplace is one light model, made away from the page',()=>{
  for(const o of workYards){
    const kind='trade/'+o.trade+'/0',g=placeShape(kind),p=g.attributes.position;
    assert.ok(remote(kind));assert.ok(p.count/3<40000,o.trade+' '+p.count/3);
    for(const v of p.array)if(!Number.isFinite(v))assert.fail(o.trade+' has a broken corner');
    g.computeBoundingBox();const b=g.boundingBox;assert.ok(b.max.y<3.2&&b.min.y>-.5,o.trade);
    assert.ok(Math.max(b.max.x,-b.min.x)<o.w+.35&&Math.max(b.max.z,-b.min.z)<o.d+.35,o.trade+' reaches out of its frame');
  }
});
test('everybody who gives work can be reached from in front of his place',async()=>{
  const {world}=await prepareWorld(),free=(x,z,r)=>!world.resolveCapsule(x,z,heightAt(x,z),r,1.75,null).hitCount;
  for(const p of places){
    assert.ok(free(...p.at,.42),p.id+' stands in something');
    let room=0;for(let i=0;i<16;i++)if(free(p.at[0]+Math.sin(i*Math.PI/8)*1.3,p.at[1]+Math.cos(i*Math.PI/8)*1.3,.35))room++;
    assert.ok(room>=5,p.id+' has room on '+room+' of 16 sides');
  }
  for(const [k,at] of Object.entries(spots))assert.ok(free(...at,.3),k+' stands in something');
  const near={bowl:'smithy',stele:'stoneYard',band:'loomShed',press:'oilPress',bread:'bakerBoards',quay:'tallyTable'};
  for(const [id,trade] of Object.entries(near)){const p=places.find(q=>q.id===id),y=workYards.find(q=>q.trade===trade);assert.ok(Math.hypot(p.at[0]-y.x,p.at[1]-y.z)<2.6,id+' is away from his tools')}
  assert.ok(yardSolids().length>12);
});
test('the modules the worker loads do not import each other in a circle',()=>{
  const done=new Set(),walk=(url,above)=>{
    assert.ok(!above.includes(url.href),'a circle: '+[...above,url.href].map(u=>u.split('/').pop()).join(' > '));
    if(done.has(url.href))return;
    for(const [,,,name] of readFileSync(url,'utf8').matchAll(named))if(/^[./]/.test(name))walk(new URL(name,url),[...above,url.href]);
    done.add(url.href);
  };
  walk(new URL('../src/city/place-model-worker.js',import.meta.url),[]);
});
