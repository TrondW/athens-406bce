// No trunk stands in a wall and no crown grows through one, wherever a planter
// put the tree; and whoever walks against a trunk is held where it is drawn.
import {innerTrees} from '../src/world/inner-fields-plan.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as three from 'three';
import {plantCity,root,written} from '../tools/tree-room.mjs';
import {measure as measureTrees,text} from '../tools/tree-reach.mjs';
import {houseTriangles,measure,treesOf} from './support/tree-walls.mjs';

const {flora,soil,made}=await plantCity();
const {solvedLayout}=await import('../src/city/athens_neighborhoods.js'),{wallTop,yardWalls}=await import('../src/city/planned-quarter.js');
const {portTown}=await import('../src/geo/port-town.js'),{houseSeat}=await import('../src/world/port-town-model.js');
const {heightAt}=await import('../src/world/athens_heightfield.js'),{atticaGround}=await import('../src/world/attica-ground.js');
const {afresh,giveRoom,hasRoom,treeIn}=await import('../src/world/tree-room.js'),{treePlaces}=await import('../src/data/tree-places.js'),{AthensCollisionWorld}=await import('../src/core/collision_world.js');
const ground=(x,z)=>{const y=atticaGround(x,z,soil);return Number.isFinite(y)?y:heightAt(x,z)};
const layout=solvedLayout(),built=()=>houseTriangles({layout,port:portTown().plots,seat:houseSeat,walls:yardWalls(),wallTop,ground:atticaGround,heightAt},three);
const isTree=t=>!/shrub|lentisk|kermes|myrtle/.test(t.kind);
// Six leaf cards or two in a hundred may graze a wall. Wood may not.
const caught=t=>t.wood||t.leafCards.size>=6||t.leafCards.size>.02*t.cards||Object.values(t.roofs??{}).length;

test('what the page reads is what the gardener decides today',async()=>{
  assert.ok(readFileSync(root+'/src/data/tree-places.js','utf8')===written(made),'Trees, houses or walls have changed. Run node tools/tree-room.mjs');
  assert.ok(readFileSync(root+'/src/data/tree-reach.js','utf8')===text(await measureTrees()),'A tree has changed its form. Run node tools/tree-reach.mjs, then node tools/tree-room.mjs');
});

test('no drawn tree grows through a house or a yard wall, and none is lost',t=>{
  const plants=treesOf(flora,three),trees=plants.filter(isTree);
  measure(plants,{built:built(),ground,three});
  const wrong=plants.filter(caught),tell=t=>`${t.kind} ${t.x.toFixed(1)},${t.z.toFixed(1)} ${JSON.stringify(t.hits)} ${JSON.stringify(t.roofs??{})}`;
  t.diagnostic(`${trees.length} trees, ${plants.length-trees.length} shrubs, ${wrong.length} against a wall`);
  // The orchards on the open land inside the wall were planted later and count for themselves.
  const old=trees.length-innerTrees().length;
  assert.ok(old>14150&&old<14730,`${old} trees: 14439 stood here before the rule, two in a hundred more or fewer are allowed`);
  assert.deepEqual(wrong.map(tell),[]);
});

test('the measure sees a tree in a wall, and the rule takes it out',()=>{
  const plants=treesOf(flora,three).filter(isTree),fig=plants.find(t=>t.kind==='fig'),wall=yardWalls().find(w=>!w.gone&&w.length>12&&Math.abs(w.a[0])<900);
  const x=(wall.a[0]+wall.c[0])/2,z=(wall.a[1]+wall.c[1])/2,y=ground(x,z),spot={x,y,z,yaw:0,sx:1,sy:1,sz:1,scale:1};
  const m=new three.Matrix4().makeTranslation(x,y,z).elements.slice(),inWall={...fig,x,y,z,m,parts:fig.parts.map(p=>({leaf:p.leaf,g:p.g,m}))};
  measure([inWall],{built:built(),ground,three});assert.ok(caught(inWall));assert.equal(hasRoom('fig',spot),false);
  const spots=[spot];assert.equal(giveRoom('test',[['fig',spots]],()=>true,ground).known,false);
  assert.equal(spots.length,1);assert.ok(hasRoom('fig',spots[0]));assert.ok(Math.hypot(spots[0].x-x,spots[0].z-z)>.3);
  // Whoever puts something up later finds the tree there.
  assert.ok(treeIn({cx:spots[0].x,cz:spots[0].z,halfW:1,halfD:1,minY:y,maxY:y+3}));
});

test('what was decided is used again, and one difference is looked at only where it is',()=>{
  // Figs against yard walls in three quarters. A browser may round one plot differently from the tool.
  const walls=yardWalls().filter(w=>!w.gone&&w.length>12&&Math.abs(w.a[0])<900),some=[0,.3,.5,.7,.99].flatMap(k=>walls.slice(Math.floor(k*(walls.length-4))).slice(0,3));
  const spots=()=>some.map(w=>{const x=(w.a[0]+w.c[0])/2,z=(w.a[1]+w.c[1])/2;return {x,z,y:ground(x,z),yaw:0,sx:1,sy:1,sz:1,scale:1}});
  const plant=extra=>{const list=[...extra,...spots()],told=giveRoom('test-kept',[['fig',list]],()=>true,ground);return {list,told}};
  try{
    afresh.on=true;const first=plant([]);afresh.on=false;assert.equal(first.told.known,false);
    treePlaces['test-kept']=afresh.made['test-kept'];
    const second=plant([]);assert.equal(second.told.known,true);assert.equal(second.told.again,0);assert.deepEqual(second.list,first.list);
    const far=spots()[0],third=plant([{...far,x:far.x+3}]);
    assert.ok(third.told.again>1&&third.told.again<some.length,`${third.told.again} of ${some.length} looked at again`);
    for(const t of third.list)assert.ok(hasRoom('fig',t));
  }finally{afresh.on=false;delete treePlaces['test-kept'];delete afresh.made['test-kept']}
});

test('every trunk stops the walker where its wood is drawn',()=>{
  const world=new AthensCollisionWorld();world.populateTreeTrunks(flora.userData.treeColliders);
  // He is .42 m round for the world, .22 m in the body.
  const HELD=.42-.22+.08,cuts=new Map(),open=[];
  const cut=(g,h)=>{
    const k=g.uuid+h;if(cuts.has(k))return cuts.get(k);const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,out=[],v=[0,1,2].map(()=>new three.Vector3());
    for(let t=0;t<n;t+=3){for(let i=0;i<3;i++)v[i].fromBufferAttribute(p,ix?ix.getX(t+i):t+i);for(let i=0;i<3;i++){const a=v[i],b=v[(i+1)%3];if((a.y-h)*(b.y-h)<0){const s=(h-a.y)/(b.y-a.y);out.push([a.x+s*(b.x-a.x),a.z+s*(b.z-a.z)])}}}
    cuts.set(k,out);return out;
  };
  let n=0;
  for(const t of treesOf(flora,three).filter(isTree)){
    const wood=t.parts.find(p=>!p.leaf);if(!wood)continue;n++;
    const near=world._collect(t.x-1.5,t.x+1.5,t.z-1.5,t.z+1.5),m=t.m;
    const points=[.6,1,1.25].flatMap(h=>cut(wood.g,h).filter(([a,b])=>Math.hypot(a,b)<.6).map(([a,b])=>[m[0]*a+m[4]*h+m[8]*b+m[12],m[2]*a+m[6]*h+m[10]*b+m[14]]));
    const free=points.filter(([x,z])=>!near.some(c=>Math.hypot(x-c.cx,z-c.cz)<c.radius+HELD)).length;
    if(!near.length||free>.1*points.length)open.push(`${t.kind} ${t.x.toFixed(1)},${t.z.toFixed(1)}`);
  }
  assert.ok(n>14000);assert.deepEqual(open.slice(0,20),[]);
});
