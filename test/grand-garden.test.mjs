import test from 'node:test';
import assert from 'node:assert/strict';
import {standingPlots,grandPoint,grandRoom} from '../src/city/grand-plots.js';
import {goodsOf} from '../src/city/grand-goods.js';
import {bedHeight,grandGardens,grandPlanting,grandTrees,onGrandGround} from '../src/city/grand-garden-plan.js';
import {courtWork} from '../src/city/grand-garden.js';
import {reservedBy} from '../src/data/reserved-ground.js';

test('the planting of a large house leaves its ways, doors and windows open',()=>{
  const {trees,pots,crops}=grandPlanting();
  assert.ok(trees.length>=3&&pots.length>=6&&crops.length>120);
  for(const p of standingPlots){
    const g=grandGardens[p.id];if(!g)continue;
    const [door]=p.doors,[ax,az]=p.altar,[wx,wz,wr]=p.well,[x0,z0,x1,z1]=p.rooms.court.rect,tubs=goodsOf[p.id].plants.tubs;
    const inCourt=[...pots.filter(o=>o.plot===p).map(o=>[o.u,o.v,.24*o.pot,'pot']),...g.beds.map(([x,z,a,b])=>[x,z,Math.max(a,b)+.12,'bed'])];
    for(const [i,[x,z,r,what]] of inCourt.entries()){
      const at=what+' '+[x,z];
      assert.equal(grandRoom(p,x,z),'court',at);
      // The way from the street door to the back of the court.
      assert.ok(Math.abs(x-door.at[0])>r+.42,at+' stands in the way in');
      assert.ok(Math.hypot(x-ax,z-az)>r+.75,at+' at the altar');
      assert.ok(Math.hypot(x-wx,z-wz)>r+wr+.5,at+' at the well');
      for(const t of tubs)assert.ok(Math.hypot(x-t.x,z-t.z)>r+(t.r??.3)*1.1,at+' in a tub');
      for(const [j,[u,v,q]] of inCourt.entries())if(j<i)assert.ok(Math.hypot(x-u,z-v)>r+q-.05,at+' in another');
      for(const d of p.doors){const [u,v]=d.at;assert.ok(Math.hypot(Math.max(0,Math.abs(x-u)-(u===x0||u===x1?0:d.w/2)),Math.max(0,Math.abs(z-v)-(u===x0||u===x1?d.w/2:0)))>r+.8,at+' before a door')}
    }
    // Trees outside keep off the wall, and off the light of its windows.
    for(const t of trees.filter(t=>t.plot===p&&!t.court)){
      assert.ok(t.u>p.w/2+2.5);
      for(const [x,z,w] of p.windows)if(x===p.w/2)assert.ok(Math.abs(z-t.v)>w/2+1.2,t.name+' before a window');
    }
    const [l,b,r,f]=g.land;assert.ok(l>p.w/2+.2&&f<p.d/2);
    for(const o of crops.filter(o=>o.plot===p)){assert.ok(o.u>l&&o.u<r&&o.v>b&&o.v<f);assert.ok(bedHeight(g,o.u,o.v)>.03)}
    // Swept before the front, wild behind.
    for(const x of [-14,0,3,14])assert.equal(reservedBy(...grandPoint(p,x,p.d/2+1.2),'wild')?.id,'grand-houses');
    assert.ok(!onGrandGround(...grandPoint(p,0,-p.d/2-3)));
    const work=courtWork(p,g),box=(work.computeBoundingBox(),work.boundingBox);
    assert.ok(box.min.x>x0+.05&&box.max.y<p.eave&&box.min.y<p.court&&work.attributes.position.count/3<3000,JSON.stringify(box));
  }
  assert.ok(grandTrees(()=>0).every(t=>Number.isFinite(t.y+t.sx+t.sy)));
});
