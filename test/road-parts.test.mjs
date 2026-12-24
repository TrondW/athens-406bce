import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {districtStreets} from '../src/city/district-streets.js';
import {roadsWithParts,roadParts,isLevel,shoulderAt,vergeAt,stoneAt} from '../src/data/road-parts.js';

const roads=new Map([...ANCIENT_ROADS,...districtStreets].map(r=>[r.id,r]));
const from=([x,z],pts)=>Math.min(...pts.slice(1).map(([a,b],i)=>{const [u,v]=pts[i],l=(a-u)**2+(b-v)**2||1,t=Math.max(0,Math.min(1,((x-u)*(a-u)+(z-v)*(b-v))/l));return Math.hypot(x-u-t*(a-u),z-v-t*(b-v))}));
test('every entry belongs to a road, and every place in it lies on that road',()=>{
  for(const id of roadsWithParts()){
    const road=roads.get(id),p=roadParts(road);assert.ok(road,'no road '+id);
    for(const s of p.level??[]){assert.ok(s.why);if(s.at)assert.ok(from(s.at,road.pts)<road.width,id+' level at '+s.at)}
    for(const s of p.stones??[]){assert.ok(s.why);const [x,z]=s.at??s.near;
      if(z===null)assert.ok(road.pts.some(([a],i)=>i&&(a-x)*(road.pts[i-1][0]-x)<=0),id+' never passes x '+x);
      else assert.ok(from([x,z],road.pts)<road.width+2,id+' stone at '+[x,z])}
    for(const s of [p.shoulder,p.verge])for(const at of s?.at??[])assert.ok(from(at,road.pts)<12,id+' shoulder at '+at);
    if(p.steps==='cartway')assert.ok(p.treads.every(w=>Math.abs(w)<road.width));
  }
});
test('a plain road has no exceptions',()=>{
  const plain={id:'somewhere'};
  assert.equal(isLevel(plain,0,0),false);assert.equal(shoulderAt(plain,0,0),0);assert.equal(vergeAt(plain,0,0),0);assert.deepEqual(stoneAt(plain,0,0),{});
});
test('the road builders do not know roads by name when they lay steps and surfaces',()=>{
  const text=readFileSync(new URL('../src/city/athens_roads.js',import.meta.url),'utf8');
  assert.ok((text.match(/road\.id *(===|!==) *'/g)??[]).length<=1,'only the picture of the tripod street asks for one road');
});
