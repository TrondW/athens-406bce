// The graves are solid. Nobody stands in one, and no way of the crowd, the
// carts or the wagons on the roads leads through one.
import test from 'node:test';import assert from 'node:assert/strict';
import {graveFinder} from '../src/city/kerameikos-plots.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {cityPlan} from '../src/city/city-plan.js';
import {crossings,standingPosts} from '../src/living/folk-city.js';
import {streetNet} from '../src/living/folk-life.js';
import {tombPosts,gatePosts} from '../src/living/folk-stages.js';
import {fieldPosts} from '../src/living/field-work.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const grave=graveFinder(atticaGround),where=(x,z)=>`${x.toFixed(1)}, ${z.toFixed(1)}`;
test('mourners, guards and the standing crowd keep out of the tombs',()=>{
  const {group}=buildAthensCrowds(null,{},{folk:true}),posts=[...tombPosts(),...gatePosts({who:{}}),...fieldPosts(),...standingPosts(group.userData.folk.standing)];
  let n=0;for(const p of posts)for(const m of p.people){n++;assert(!grave(m.x,m.z,.3,m.y),'in a tomb at '+where(m.x,m.z))}
  assert(n>300);assert(tombPosts().length>60);
});
test('no street or short cut leads a walker into a tomb',()=>{
  const cuts=crossings(),net=streetNet([...ANCIENT_ROADS,...cityPlan().streets,...cuts]);
  assert(cuts.filter(c=>/^open-1[12]-/.test(c.id)).length>=8,'the short cuts among the tombs remain');
  for(const s of net.streets){const half=/^open-/.test(s.id??'')?.35:Math.max(.35,s.width/2-.75);
    for(let d=0;d<=s.total;d+=.5){const p=net.at(s,d);for(const l of [-half,0,half]){const x=p.x-p.tz*l,z=p.z+p.tx*l;assert(!grave(x,z,.3),`${s.id} at ${where(x,z)}`)}}}
});
test('carts pass the tombs with their hubs clear',()=>{
  const net=streetNet(ANCIENT_ROADS);
  for(const c of CART_ROUTES){const s=net.streets.find(s=>s.id===c.roadId);
    for(let d=0;d<=s.total;d+=.4){const p=net.at(s,d),x=p.x-p.tz*c.lane,z=p.z+p.tx*c.lane;assert(!grave(x,z,1.15),`${c.roadId} at ${where(x,z)}`)}}
});
