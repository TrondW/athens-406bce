import assert from 'node:assert/strict';
import {test,before} from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildPorosBuilding} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {porosPlan} from '../src/arch/poros-building.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,roadWidthAt} from '../src/city/athens_master_plan.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const plan=porosPlan(sites.state_prison),world=new AthensCollisionWorld();
let group,floor,houses;
const road=ANCIENT_ROADS.find(r=>r.id==='street_of_marble_workers');
before(async()=>{
  const {document,Image,fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    group=buildPorosBuilding();
    group.updateMatrixWorld(true);
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    world.populateMonumentsAndProps();
    world.populateNeighborhoodHouses(houses);
    floor=buildAthensCrowds(null,{monuments:group},{people:false}).walkableHeightAt;
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
const point=(x,z)=>new T.Vector3(x,0,z).applyMatrix4(group.matrixWorld);
const above=(x,z,y)=>new T.Vector3(x,heightAt(x,z)+y,z);
const tag=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)+.18).hitTag;

test('five rooms on the west, three on the east and an unroofed court and corridor',()=>{
  const overhead=(u,v)=>{
    const {x,z}=point(u,v);
    return new T.Raycaster(above(x,z,9),new T.Vector3(0,-1,0)).intersectObject(group)[0]?.object.name;
  };
  for(const side of [-1,1]){
    const rooms=plan.rooms.filter(r=>r.side===side);
    assert.equal(rooms.length,side>0?5:3);
    for(const r of rooms){
      const {x,z}=point(r.x,r.z);
      assert.equal(Math.sign(sites.state_prison.enu[0]-x),side);
      assert.equal(tag(x,z),'monument:state_prison');
      assert.equal(overhead(r.x,r.z),'PorosBuilding:tiles');
    }
  }
  for(let u=-6;u<=6;u++)assert.equal(overhead(u,-13),'PorosBuilding:earth');
  assert.equal(overhead(-1.79,1),'PorosBuilding:drain');
  for(const u of [-.58,0,.58])for(let v=-16;v<20;v+=.15){
    const {x,z}=point(u,v);
    assert.equal(tag(x,z),null);
    if(v<18.1){
      assert.equal(overhead(u,v),'PorosBuilding:earth');
      assert.ok(Math.abs(floor(x,z)-heightAt(x,z)-.103)<.055);
    }
  }
});

test('the street clears both workshop flanks, avoiding the Tholos, Simon’s shop and every house',()=>{
  for(let j=1;j<road.pts.length;j++){
    const [x,z]=road.pts[j-1],[a,b]=road.pts[j],d=Math.hypot(a-x,b-z);
    const dx=(a-x)/d,dz=(b-z)/d;
    for(let i=0;i<d;i+=.18){
      const u=x+dx*i,v=z+dz*i;
      const radius=j<=road.widening.segment?roadWidthAt(road,u,v)/2-.18:.55;
      for(const k of [-radius,0,radius]){
        const X=u+dz*k,Z=v-dx*k;
        assert.equal(tag(X,Z),null,'obstacle at '+[X,Z]);
        if(Math.hypot(X+477,Z+247)>30)continue;
        const ray=new T.Raycaster(above(X,Z,1.44),new T.Vector3(dx,0,dz),0,.2);
        assert.equal(ray.intersectObject(group).length,0);
      }
    }
  }
});
