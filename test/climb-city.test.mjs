// What Lykos may climb in the finished city, over its real lists of solid things.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCity} from './support/city-rig.mjs';
import {sacred,pulls,guarded,climbable,whose} from '../src/game/hero-ledges.js';
import {siteThings} from '../src/city/public-places.js';

const city=await buildCity({trees:true}),all=city.world._collect(-7e3,7e3,-7e3,7e3).slice(),kind=c=>(c.tag+(c.name?'|'+c.name:'')).replace(/-?\d+/g,'');
const offered=c=>(pulls(c)&&!guarded(c))||climbable(c);

test('everything he pulls himself up on is of a kind that was looked at',()=>{
  // A new kind of thing in the city is not climbed before somebody has looked at it and written it down here.
  const known=/^(house$|house\|(open-ground|yard-wall|garden-terrace|hyp-kerameikos-clay-yard|agora-(industrial|north)|east-z|grand-melite|quarter-agora-(industrial|mikion|corner-house|ne-|east-first))|kerameikos:yard|monument:(odeion-stair-wall|pnyx-wall|tholos-yard|theatre-retaining|south_stoa_i-wall)|outwork:(stones|yard)|peripatos:(retaining|stair-wall)|port:(yard|house|parapet|boat|quay)|prop:(cart|potters-yard)|terrace-wall)/;
  const n={};for(const c of all)if(pulls(c)&&!guarded(c))n[kind(c)]=(n[kind(c)]??0)+1;assert(Object.keys(n).length>8);
  for(const c of all)if(/^open-ground/.test(c.name??'')&&offered(c))assert(Math.min(c.halfW,c.halfD)<=.2,c.name+' is no fence');
  const odd=Object.keys(n).filter(k=>!known.test(k));assert.deepEqual(odd,[]);for(const k in n){assert(!/altar|grave|stele|statue|herm|shrine|temple|offering|table|tomb|votive|heros|hiero/i.test(k),k)}
});
test('altars, graves, stelai, bases, herms, shrines and offering tables are never offered',()=>{
  const holy=all.filter(c=>/altar|grave|stele|tomb|statue|pedestal|herm\b|herm-|shrine|hekate|votive|offering|naiskos/i.test(c.tag+' '+(c.name??'')));assert(holy.length>400,`${holy.length}`);
  for(const c of holy)assert(!offered(c)&&sacred(c),`${kind(c)} at ${c.cx.toFixed(0)}, ${c.cz.toFixed(0)}`);
  // The altars of the lost sanctuaries carry no such name: the plan of each place says where they are.
  let n=0;for(const o of siteThings().filter(o=>/altar|hearth|hekate|votive|stele|horos/i.test(o.trade)))for(const c of all)if(/^lost-/.test(c.name??'')&&Math.hypot(c.cx-o.x,c.cz-o.z)<1.2){n++;assert(!offered(c),`${o.trade} of ${o.site}`)}assert(n>40,`${n}`);
  const at=(x,z)=>all.filter(c=>/^lost-/.test(c.name??'')&&Math.hypot(c.cx-x,c.cz-z)<1);assert(at(-439,-499).length);for(const c of at(-439,-499))assert.equal(whose(c),'god');
  for(const c of all.filter(c=>/^grave/.test(c.tag)))assert.equal(whose(c),'dead');
});
test('small things of a court are left alone, its walls are not',()=>{
  const house=all.filter(c=>c.tag==='house'),small=house.filter(c=>!/^(yard-wall|garden|hyp-|local-)/.test(c.name??'')&&Math.max(c.halfW,c.halfD)<Math.min(1.3,3.5*Math.min(c.halfW,c.halfD)));assert(small.length>250,`${small.length}`);for(const c of small)assert(!offered(c));
  assert(house.filter(c=>/^yard-wall/.test(c.name??'')).every(pulls));
});
