import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {places,visitable,placeById,walks} from '../src/data/places.js';
import {objects} from '../src/data/objects.js';
import {outlooks,outlookById} from '../src/data/outlooks.js';
import {vasePlaces} from '../src/city/public-places.js';
import {cleanSettings,cleanVisit,defaults,isVisit} from '../src/ui/settings.js';
import {Wayfinder,Trail} from '../src/ui/wayfinder.js';
import {direction,emitters} from '../src/core/soundscape.js';
import {ATTIC_WALK_LIMITS as L} from '../src/geo/attic-coast.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));

test('every label states its evidence and leads to a source',()=>{
  const reg=json('data/history/athens.json'),sites=new Map(reg.sites.map(s=>[s.id,s])),sources=new Set(reg.sources.map(s=>s.id));
  const lost=new Map(json('data/manifests/lost_places_406bce.json').items.map(s=>[s.id,s]));
  assert.equal(placeById.size,places.length);
  for(const p of places){
    for(const k of ['name','greek','date','line','known','inferred','invented'])assert.ok(p[k]?.length>2,p.id+' '+k);
    if(p.record){const s=sites.get(p.record);assert.ok(s,p.id);assert.ok(s.sources.some(id=>sources.has(id)),p.id+' has no source')}
    else assert.ok(lost.get(p.lost)?.ancientSources?.length,p.id);
  }
});
test('visitors are set down on open ground, inside the walkable country',async()=>{
  const {world}=await prepareWorld();
  for(const {id,view:[x,z],at,r} of visitable){
    assert.ok(x>L.west&&x<L.east&&z>L.north&&z<L.south,id);
    assert.ok(Math.hypot(x-at[0],z-at[1])<=r,id+' does not count as arrived');
    const hit=world.resolveCapsule(x,z,heightAt(x,z),.42,1.72,null);
    assert.ok(Math.hypot(hit.x-x,hit.z-z)<1.2,id+' starts inside '+hit.hitTag);
  }
  for(const w of walks)for(const [id,text] of w.stops)assert.ok(placeById.get(id)?.view&&text.length>40,w.id+' '+id);
});
test('objects can be stood in front of, and every note says what is real',async()=>{
  const {world}=await prepareWorld();assert.ok(objects.length>=25);
  assert.equal(new Set(objects.map(o=>o.id)).size,objects.length);
  for(const o of objects){
    for(const k of ['name','date','is','here','now'])assert.ok(o[k]?.length>4,o.id+' '+k);
    assert.ok(o.links.length+(o.cite?.length??0)>0||o.id==='metopes',o.id+' has no source');
    for(const [,u] of o.links)assert.match(u,/^https:/);
    const [x,z]=o.see;assert.ok(Math.hypot(x-o.at[0],z-o.at[1])<o.reach,o.id+' is out of reach');
    const hit=world.resolveCapsule(x,z,heightAt(x,z),.42,1.72,null);
    assert.ok(Math.hypot(hit.x-x,hit.z-z)<.3,o.id+' is seen from inside '+hit.hitTag);
  }
  const pots=vasePlaces();
  for(const id of ['krater','prize-jar','lekythos','lekythos-2','hydria']){const o=objects.find(o=>o.id===id);assert.ok(pots.some(p=>Math.hypot(p.x-o.at[0],p.z-o.at[1])<.3),id+' has moved')}
});
test('each walk ends at a view with room to stand',async()=>{
  const {world}=await prepareWorld();
  for(const w of walks)assert.ok(outlookById.has(w.finale),w.id);
  for(const o of outlooks){const [x,z]=o.at,hit=world.resolveCapsule(x,z,heightAt(x,z),.45,1.72,null);assert.ok(Math.hypot(hit.x-x,hit.z-z)<.3,o.id+' '+hit.hitTag)}
});
test('review links open as before; a plain visit has the title',()=>{
  const v=q=>isVisit(new URLSearchParams(q));
  assert.equal(v(''),true);assert.equal(v('people=0'),true);
  for(const q of ['view=1','walk=1','walk=0','spot=1,2,3,0','survey=1','start=parthenon','shot=2'])assert.equal(v(q),false,q);
  assert.equal(v('walk=1&title=1'),true);
});
test('damaged or hostile saved data cannot break a visit',()=>{
  assert.deepEqual(cleanSettings(null),defaults);
  assert.deepEqual(cleanSettings({fov:999,text:'2',quality:'x',people:0,__proto__:{a:1},junk:1}),defaults);
  assert.equal(cleanSettings({fov:70}).fov,70);
  const ok={x:0,z:0,yaw:1,pitch:0,hour:30};
  assert.equal(cleanVisit({at:ok},L).at.hour,6);
  assert.equal(cleanVisit({at:{...ok,x:1e9}},L).at,null);
  assert.deepEqual(cleanVisit({found:['a','a',3],walk:{id:'x',stop:-1}}),{found:['a'],read:[],walked:[],walk:null,at:null});
});
test('the guide walks round a wall, not through it or up a cliff',()=>{
  const run=g=>{let r;do r=g.next();while(!r.done);return r.value};
  const blocked=(x,z)=>Math.abs(x-20)<1.5&&z>-30&&z<14;
  const w=new Wayfinder({ground:()=>0,blocked}),p=run(w.search([0,0],[40,0]));
  assert.ok(p.reached);assert.deepEqual(p.at(-1),[40,0]);
  for(let i=1;i<p.length;i++)assert.ok(w.clear(p[i-1],p[i]));
  const cliff=new Wayfinder({ground:x=>x>20?9:0,blocked:()=>false,maxCells:4000});
  assert.equal(run(cliff.search([0,0],[40,0]))?.reached??false,false);
  // A lane 1.2 m wide between two rows of houses: the coarse net misses it.
  const lane=new Wayfinder({ground:()=>0,blocked:(x,z)=>z>6&&z<40&&Math.abs(x-3.1)>.6}),q=run(lane.search([3,0],[3,50]));
  assert.ok(q.reached);for(let i=1;i<q.length;i++)assert.ok(lane.clear(q[i-1],q[i]));
  // He stands with a shoulder in a wall, and still finds his way out of it.
  // A gate that turns while a way is looked for empties what was known, and a second search with another step may run beside it.
  const gate=new Wayfinder({ground:()=>0,blocked}),half=gate.search([0,0],[40,0]);let now=half.next();for(let i=0;i<2&&!now.done;i++)now=half.next();assert.equal(now.done,false,'still looking');
  gate.known=null;gate.cell=1;const other=gate.search([0,0],[20,0]);other.next();while(!now.done){now=half.next();if(!other.over)other.over=other.next().done}
  assert.equal(now.value?.reached,true);assert.deepEqual([...now.value].map(q=>q.map?.(v=>+v.toFixed(3))),[...p].map(q=>q.map?.(v=>+v.toFixed(3))),'the same way as without the gate');
  const tight=new Wayfinder({ground:()=>0,blocked:(x,z)=>Math.hypot(x,z)<1.5});
  assert.ok(run(tight.search([0,0],[30,0]))?.reached);
  // A room with no door is not reached, and no way through its wall is given.
  const room=new Wayfinder({ground:()=>0,blocked:(x,z)=>{const d=Math.max(Math.abs(x-60),Math.abs(z));return d>14&&d<17},maxCells:9000}),r=run(room.search([0,0],[60,0]));
  assert.ok(!r?.reached);
  const t=new Trail([[0,0],[10,0],[10,10]]),l=t.locate(4,1,8);
  assert.ok(Math.abs(l.left-16)<.01&&l.off===1&&Math.abs(l.x-10)<.01&&Math.abs(l.z-2)<.01);
});
test('sound descriptions point the right way',()=>{
  assert.equal(direction(5,0),'ahead');assert.equal(direction(0,5),'to the right');assert.equal(direction(0,-5),'to the left');assert.equal(direction(-5,.1),'behind you');
  const all=emitters();assert.equal(new Set(all.map(e=>e.id)).size,all.length);
});
