import test from 'node:test';
import assert from 'node:assert/strict';
import {standing,hung,frontModel} from '../src/world/house-front-kit.js';
import {load,head,hand,stick} from '../src/living/film-loads.js';

const extent=(g,name)=>{
  for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v),name);
  for(const v of g.attributes.color.array)assert.ok(v>=0,name);
  g.computeBoundingBox();return g.boundingBox;
};
test('goods at the foot of a wall stand on the ground and fit the space kept for them',()=>{
  for(const [name,[half,depth]] of Object.entries(standing))for(const seed of [0,1,2]){
    const b=extent(frontModel(standing,name,seed),name);
    assert.ok(b.min.y>-.12&&b.min.z>-.12,`${name} sinks into the ground or wall`);
    assert.ok(b.max.x-b.min.x<2*half+.35&&b.max.z<depth+.35,`${name} is larger than its space`);
  }
});
test('hung gear stays close to the wall',()=>{
  for(const name of Object.keys(hung)){const b=extent(frontModel(hung,name,0),name);assert.ok(b.min.z>-.12&&b.max.z<.6,name)}
});
test('carried loads sit on the head or hang from the hand',()=>{
  for(const name of Object.keys(head)){const b=extent(load('head',name),name);assert.ok(Math.abs(b.min.y)<.03,name)}
  for(const name of Object.keys(hand)){const b=extent(load('hand',name),name);assert.ok(b.min.y<-.15&&b.min.y>-.45,name)}
  for(const name of Object.keys(stick)){const b=extent(load('stick',name),name);assert.ok(b.max.y>1.2&&b.max.y<1.5,name)}
});
