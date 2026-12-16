import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildPottersYard,insideKiln,kilns,yardPoint} from '../src/city/kerameikos-yard.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

let group,floor;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch}=globalThis;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
  const mat=new T.MeshBasicMaterial();
  group=buildPottersYard(heightAt,new Proxy({},{get:()=>mat}));
  group.updateMatrixWorld(true);
  world.populateMonumentsAndProps();
  const {walkableHeightAt,group:crowds}=buildAthensCrowds(null,{livingProps:group},{people:false});
  floor=walkableHeightAt;
  world.populateStreetObstacles(crowds.userData.streetObstacleColliders);
});

test('the clay floor and walk sampler track the grade all the way to the entrance',()=>{
  const m=group.getObjectByName('kerameikos-earth-apron'),p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const {x,y,z}=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    assert.ok(Math.abs(y-heightAt(x,z)-.105)<.0001);
  }
  for(let i=-16;i<14;i+=.25){
    const [x,z]=yardPoint(i,2.35);
    if(i>-14)assert.ok(Math.abs(floor(x,z)-heightAt(x,z)-.105)<.04);
  }
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)+.16).hitTag;
  for(let u=-14;u<13;u+=.2)assert.equal(hit(...yardPoint(u,5)),null);
  assert.equal(hit(...yardPoint(-15,5)),'prop:potters-yard');
  for(let u=-17;u<=-14;u+=.1)assert.equal(hit(...yardPoint(u,0)),null);
  for(const [x,z] of [[0,-4.8],[-10.5,-4.6],[15,1]])assert.equal(hit(...yardPoint(x,z)),'prop:potters-yard');
  for(const {u,v} of kilns)assert.equal(hit(...yardPoint(u,v)),'prop:kiln');
});

test('the hearths and their stoking arches exclude growth without clearing the yard',()=>{
  assert.ok(insideKiln(-643.21,-820.64));
  for(const {u,v,angle,scale:k} of kilns){
    const firemouth=yardPoint(u+3.2*k*Math.sin(angle),v+3.2*k*Math.cos(angle));
    assert.ok(insideKiln(...yardPoint(u,v)));
    assert.ok(insideKiln(...firemouth));
  }
  for(const [x,z] of [[-641.96,-831.35],[-628.48,-827.17],[-636.76,-827.66],yardPoint(-8,4)])
    assert.equal(insideKiln(x,z),false);
});

test('each stoking passage, vent and the perforations in the ware floor are open',()=>{
  for(const [i,k] of kilns.entries()){
    const kg=group.getObjectByName('kerameikos-kiln-'+i);
    const parts=kg.children.map(m=>new T.Mesh(m.geometry));
    function clear(start,dir,maxDistance){
      return !new T.Raycaster(new T.Vector3(...start),new T.Vector3(...dir),0,maxDistance)
        .intersectObjects(parts,false).length;
    }
    assert.ok(clear([0,.44,4],[0,0,-1],3.4));
    assert.ok(!clear([.54,.44,4],[0,0,-1],3.4));
    assert.ok(clear([0,4,0],[0,-1,0],2.8));
    assert.equal(clear([.86,4,0],[0,-1,0],2.8),!!k.uncovered);
    const r=(.425+.84)/2;
    for(const a of [0,.2*Math.PI,.4*Math.PI]){
      const through=t=>clear([r*Math.cos(t),1.1,-r*Math.sin(t)],[0,-1,0],.35);
      assert.ok(through(a+.1*Math.PI));
      assert.ok(!through(a+.03*Math.PI));
    }
  }
});
