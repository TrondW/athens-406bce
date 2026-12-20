import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Box3,Group,MeshBasicMaterial,Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {AthensInteriorStreamer,HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {workshopPeople} from '../src/streaming/workshop-people.js';
import {tavern,floorStock} from '../src/streaming/workshop-layout.js';

const staffed=HERO_ENTERABLE_BUILDINGS.filter(s=>workshopPeople(s).length);
const local=path=>new URL('..'+path,import.meta.url);
const scans=staffed.flatMap(workshopPeople);
const hasScans=scans.every(({url})=>existsSync(local(url)));

test('only mounted people block the walk and the centre of the aisle remains clear',()=>{
  assert.equal(scans.length,5);
  for(const spec of staffed){
    const entry={spec,floorY:92,doorOpenT:1};
    const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
    const world=new AthensCollisionWorld();
    world.populateEnterableBuildings([entry]);
    const probe=(x,z)=>world.resolveCapsule(spec.x+c*x+s*z,spec.z-s*x+c*z,92);
    const people=workshopPeople(spec);
    for(const {x,z} of people)assert.equal(probe(x,z).hitCount,0);
    const path=[];
    for(let z=spec.d*.5+.3;z>=-1.42;z-=.04){
      if(probe(0,z).hitCount)break;
      path.push(z);
    }
    assert.ok(path.at(-1)<0);
    entry.activeArtisans=new Set(people.map(({id})=>id));
    for(const {id,x,z} of people)assert.equal(probe(x,z).hitTag,'artisan:'+id);
    for(const z of path)assert.equal(probe(0,z).hitCount,0,spec.id);
    entry.activeArtisans=null;
    for(const {x,z} of people)assert.equal(probe(x,z).hitCount,0);
  }
});

test('the keeper faces the customer and the elder faces his meal clear of the stool',{skip:!hasScans},async t=>{
  // Exercise the same scan normalisation and portrait refinements as the
  // game, without decoding bitmap textures or fetching the furniture.
  const loader=new GLTFLoader().register(()=>({name:'untextured',loadTexture:async()=>new Texture()}));
  t.mock.method(GLTFLoader.prototype,'load',(url,ready,progress,fail)=>{
    if(!scans.some(actor=>actor.url===url))return fail?.();
    const bytes=readFileSync(local(url));
    loader.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',ready,fail);
  });
  t.mock.method(globalThis,'fetch',async path=>new Response(
    path.startsWith('/src/data/')?readFileSync(local(path)):'{}'));
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {cache:new Map(),maxCached:8,mats,people:true,root:new Group()});
  const entries=staffed.map(spec=>({spec,floorY:92}));
  for(const entry of entries){
    streamer._ensureCached(entry,true);
    assert.equal(entry.activeArtisans.size,0);
  }
  await streamer.waitForAssets();
  for(const entry of entries){
    const {spec}=entry,actors=workshopPeople(spec);
    const {group}=streamer.cache.get(spec.id);
    group.position.set(0,0,0);group.rotation.y=0;group.updateMatrixWorld(true);
    const boxes=actors.map(({id})=>{
      assert.ok(entry.activeArtisans.has(id));
      const figure=group.getObjectByName('interior-artisan:'+id);
      const box=new Box3().setFromObject(figure,true);
      assert.ok(Math.abs(box.min.y)<.002);
      return box;
    });
    if(spec.archetype!=='tavern')continue;
    const [keeper,customer,elder]=boxes,[a,b,guest]=actors;
    const left=tavern.tables[0];
    const table=Math.atan2(left.tx-guest.x,left.tz-guest.z);
    assert.ok(Math.cos(table-guest.ry)>.98);
    assert.ok(guest.z<left.tz&&guest.x<left.tx);
    assert.ok(elder.max.z<left.tz-left.td*.5-.08);
    assert.ok(elder.max.x<tavern.hearth[0]-.55);
    for(const {pose,w,d} of floorStock(spec)){
      const padding=Math.hypot(guest.x-pose.x,guest.z-pose.z)-Math.hypot(w,d)/2;
      assert.ok(padding>.42);
    }
    const barZ=.46-spec.d*.5+tavern.counterInset;
    assert.ok(keeper.max.z<barZ-.52&&keeper.min.z>-.5*spec.d+.98);
    assert.ok(customer.min.z>barZ+.52);
    for(const [p,q] of [[a,b],[b,a]]){
      const facing=Math.atan2(q.x-p.x,q.z-p.z);
      assert.ok(Math.cos(facing-p.ry)>.98);
    }
  }
});
