import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/sculpt/wares.js';

const kinds={phiale:()=>W.phiale(),oinochoe:()=>W.oinochoe(),prizeJar:()=>W.prizeJar(),hydria:()=>W.hydria(),lamp:()=>W.lamp(),lampstand:()=>W.lampstand(),tripod:()=>W.tripod(1),pilos:()=>W.pilos(),
  turnedLeg:()=>W.turnedLeg(),cutLeg:()=>W.cutLeg(),pawLeg:()=>W.pawLeg(),chair:()=>W.klismos()[0][1],shield:()=>W.shieldBowl(.42)};
test('vessels, arms and furniture are whole, stand on the ground and lose detail with distance',()=>{
  for(const [name,make] of Object.entries(kinds)){
    const near=make(),far=W.coarse(make);
    for(const g of [near,far]){const p=g.attributes.position;assert.ok(p.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite),name);g.computeBoundingBox()}
    const a=near.boundingBox,b=far.boundingBox,n=near.attributes.position.count/3,f=far.attributes.position.count/3;
    if(name!=='shield')assert.ok(Math.abs(a.min.y)<.012,name+' foot at '+a.min.y);
    assert.ok(a.max.distanceTo(b.max)<.06&&a.min.distanceTo(b.min)<.06,name+' keeps its size');
    assert.ok(n<14500&&f<n*.6&&f<1700,`${name} ${n} and ${f} triangles`);
  }
});
test('trade goods can be made with either kit',async()=>{
  const {trades}=await import('../src/world/trade-kit.js');
  for(const file of ['small-kit','sanctuary-surface']){
    const {kit}=await import(`../src/world/${file}.js`),k=kit('test');
    trades.lamps(k);assert.ok(k.done().attributes.position.count>3000,file);
  }
});
