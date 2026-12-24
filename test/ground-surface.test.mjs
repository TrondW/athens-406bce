import test from 'node:test';
import assert from 'node:assert/strict';
import {streetMode} from '../src/materials/street-surface.js';
import {noise,outcrop} from '../src/world/loose-stones.js';
import {groundLayers} from '../src/materials/ground-layers.js';

test('only opaque earth roads and street limestone take the layered ground',()=>{
  assert.equal(streetMode({name:'stone-street:bed'},{name:'stone:street-limestone'}),'BED');
  assert.equal(streetMode({name:'any'},{name:'stone:street-limestone'}),'STONE');
  assert.equal(streetMode({name:'x'},{name:'athens-road-packed-earth',transparent:true}),null);
  assert.equal(streetMode({name:'x'},{name:'marble'}),null);
});

test('loose blocks stand on hill rock and never on level streets',()=>{
  let level=0,hill=0;
  for(let i=0;i<4000;i++){
    const x=-400+7.3*(i%80),z=-400+9.1*Math.floor(i/80),n=noise(x*.3,z*.3);
    assert.ok(n>=0&&n<=1);
    level+=outcrop(x,60,z,.004).rock;hill+=outcrop(x,60+.4*x,z,.15).rock;
  }
  assert.equal(level,0);
  assert.ok(hill/4000>.15&&hill/4000<.95,`hill rock ${hill/4000}`);
});

test('the stone placing uses the same bed as the ledge shader',()=>{
  for(const term of ['3.4*(gdMid-.5)','1.5*(gdNear-.5)','.42*(gdRough-.5)','gdBed/1.18','smoothstep(.56,.66,'])
    assert.ok(groundLayers.includes(term),term);
});
