import test from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {HERO_ENTERABLE_BUILDINGS,computeBuildingElevation} from '../src/streaming/hero-buildings.js';
import {workshopPeople,workshopPosts} from '../src/streaming/workshop-people.js';
import {insideShop} from '../src/living/folk-city.js';
import {tavern,wheel,worktable} from '../src/streaming/workshop-layout.js';

const staffed=HERO_ENTERABLE_BUILDINGS.filter(s=>workshopPeople(s).length);
const shop=type=>staffed.find(s=>s.archetype===type);

test('five townspeople work and drink in three shops, on the floor of the shop',()=>{
  const posts=workshopPosts(),people=posts.flatMap(p=>p.people);
  assert.equal(staffed.length,3);
  assert.equal(people.length,5);
  for(const spec of staffed){
    const {floorY}=computeBuildingElevation(spec),c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
    const inside=people.filter(p=>{const dx=p.x-spec.x,dz=p.z-spec.z;return Math.abs(dx*c-dz*s)<spec.w/2-.6&&Math.abs(dx*s+dz*c)<spec.d/2-.6});
    assert.equal(inside.length,workshopPeople(spec).flatMap(g=>g.people).length,spec.id);
    for(const p of inside)assert.equal(p.y,floorY);
  }
  for(const p of posts)assert.ok(p.sure);
  // Those who chat in the street are kept out of the same rooms.
  assert.ok(people.every(insideShop)&&insideShop({x:236.4,z:22.3})&&!insideShop({x:226,z:22}));
});

test('those on their feet stand clear of the fittings and leave the aisle open',()=>{
  for(const spec of staffed){
    const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY),world=new AthensCollisionWorld();
    world.populateEnterableBuildings([{spec,floorY:92,doorOpenT:1}]);
    const probe=(x,z,r)=>world.resolveCapsule(spec.x+c*x+s*z,spec.z-s*x+c*z,92,r);
    for(const p of workshopPeople(spec).flatMap(g=>g.people)){
      if(!p.sit)assert.equal(probe(p.x,p.z,.17).hitCount,0,p.id);
      assert.ok(Math.abs(p.x)>.55,p.id+' stands in the aisle');
    }
  }
});

test('the potter reaches his wheel, the baker his board, and the guests face their company',()=>{
  const ahead=(p,d)=>[p.x+Math.sin(p.yaw)*d,p.z+Math.cos(p.yaw)*d];
  const potter=workshopPeople(shop('pottery_workshop'))[0].people[0];
  const [px,pz]=ahead(potter,.60); // where the hands of the movement meet
  assert.ok(Math.hypot(px-wheel.x,pz-wheel.z)<.06);
  const baker=workshopPeople(shop('bakery'))[0].people[0],{pose,depth}=worktable(false);
  const [bx,bz]=ahead(baker,.40);
  assert.ok(Math.abs(bx-pose.x)<depth/2-.10&&Math.abs(bz-pose.z)<.3);
  const [{people:[keeper,guest]},{people:[elder]}]=workshopPeople(shop('tavern'));
  for(const [a,b] of [[keeper,guest],[guest,keeper]])
    assert.ok(Math.cos(Math.atan2(b.x-a.x,b.z-a.z)-a.yaw)>.999);
  const left=tavern.tables[0];
  assert.ok(Math.cos(Math.atan2(left.tx-elder.x,left.tz-elder.z)-elder.yaw)>.95);
});
