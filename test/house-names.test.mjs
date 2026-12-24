import {test} from 'node:test';
import assert from 'node:assert/strict';
import {residentialPlot,plannedHouse} from '../src/city/residential-plots.js';
import {residentialPaths,routedDoors,accessDoors} from '../src/city/residential-paths.js';
import {keptHouses,kept} from '../src/city/quarter-outlines.js';
import {stillWalked} from '../src/city/residential-reserves.js';
import {stands,moved} from '../src/city/standing-houses.js';
import {standingHouses,movedDoors} from '../pipeline/standing-houses.mjs';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';

test('a house has one name, and its fitted place does not change it',()=>{
  const a=residentialPlot(15,-292.2,-860.4);assert.equal(a.id,'15:-292:-860');assert.ok(a.pose);
  assert.notEqual(plannedHouse({street:'s1',x:1,z:2}),plannedHouse({street:'s1',x:1,z:3}));
});
test('every house and door in the city has its own name',async()=>{
  const {landings}=await cityLayout(),{lots}=prepareNeighborhoodPlan();
  const houses=lots.map(l=>l.house.id);assert.ok(houses.every(Boolean));assert.equal(new Set(houses).size,houses.length);
  const doors=landings.map(d=>d.door).filter(Boolean);assert.equal(new Set(doors).size,doors.length);
  for(const d of doors)if(!d.endsWith('/side'))assert.ok(d.includes('/'));
  const at=new Set(houses);for(const k of kept)assert.ok(at.has(k),'the kept house '+k+' is gone');
  // A path that is walked starts at the foot of its own door.
  const by=new Map(landings.map(d=>[d.door,d]));let n=0;
  for(const p of residentialPaths){if(!stillWalked(p))continue;const d=by.get(p.door);assert.ok(d,'no door '+p.door);if(d.front===undefined)continue;
    n++;assert.ok(Math.hypot(d.x-p.pts[0][0],d.z-p.pts[0][1])<2.4,p.door)}
  assert.ok(n>=60,'only '+n+' paths');
});
test('paths and side doors end with their house',async()=>{
  const now=await standingHouses();
  assert.deepEqual(now.filter(h=>!stands(h)),[],'run node pipeline/standing-houses.mjs');
  assert.deepEqual(await movedDoors(),[...moved],'run node pipeline/standing-houses.mjs');
  const at=new Set(now),old=new Set([...residentialPaths,...accessDoors].map(p=>p.door.split('/')[0]));
  for(const h of old)assert.equal(stands(h),at.has(h),h);
});
test('path, door and kept house tables agree',()=>{
  assert.equal(routedDoors.length,residentialPaths.length);assert.equal(new Set(routedDoors).size,routedDoors.length);
  assert.equal(new Set(accessDoors.map(d=>d.door)).size,accessDoors.length);assert.equal(kept.size,keptHouses.length);
});
