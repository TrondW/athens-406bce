import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANCIENT_ROADS,LOWER_PERIPATOS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';

const ring=ANCIENT_ROADS.find(r=>r.id==='peripatos');
const descent=LOWER_PERIPATOS.slice(1,LOWER_PERIPATOS.findIndex(([,z])=>z===63)+1);
const old=[[185,-55],[215,45],[175,165]];
const dist=(x,z,pts)=>distToPolylineWithTangent(x,z,pts).dist;

test('the east descent, its kerbs and earth verges clear all Tripods houses and the victory pedestal',()=>{
  const verge=ring.width*.5-.62+2.75;
  for(const spec of [...HERO_ENTERABLE_BUILDINGS,{id:'pedestal',x:210,z:44,w:2.8,d:2.8,rotY:1.38}]){
    const {id,x,z,rotY,w,d}=spec;
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const envelope=id==='pedestal'?0:.68;
    // Probe the expanded outline in 25 mm increments, including corners.
    const span=w+2*envelope,depth=d+2*envelope;
    const n=Math.ceil(Math.max(span,depth)/.025);
    for(let i=0;i<=n;i++){
      const t=i/n-.5;
      for(const side of [-.5,.5])for(const [u,v] of [[span*side,depth*t],[span*t,depth*side]]){
        const clearance=dist(x+u*c+v*s,z-u*s+v*c,descent)-verge;
        assert.ok(clearance>.025,id+' verge clearance '+clearance);
      }
    }
    // Front steps project along local +Z. Include a landing wider than the doorway.
    if(id!=='pedestal')for(let u=-2;u<=2;u+=.1)for(let v=d/2;v<d/2+6;v+=.1){
      assert.ok(dist(x+u*c+v*s,z-u*s+v*c,descent)>verge,id+' entrance');
    }
  }
});

test('the rerouted section rejoins the existing bearings, preserves lot spacing and adds no junctions',()=>{
  assert.deepEqual(ring.pts.slice(4,4+LOWER_PERIPATOS.length),LOWER_PERIPATOS);
  for(const [x,z] of [descent[0],descent.at(-1)])assert.ok(dist(x,z,old)<1e-6);
  const stations=(pts,spacing)=>pts.slice(1).map(([x,z],i)=>Math.max(1,Math.floor(Math.hypot(x-pts[i][0],z-pts[i][1])/spacing)));
  for(const spacing of [30,34])assert.deepEqual(stations(ring.frontages.slice(4,7),spacing),stations(old,spacing));
  for(let i=1;i<descent.length;i++){
    const [a,b]=descent[i-1],[c,d]=descent[i];
    for(let j=0;j<=100;j++)for(const road of ANCIENT_ROADS){
      if(road===ring)continue;
      assert.ok(dist(a+(c-a)*j/100,b+(d-b)*j/100,road.pts)>(ring.width+road.width)*.5,road.id);
    }
  }
});

test('the new cart route stays below the stair threshold and outside eligible house parcels',async()=>{
  const get=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=get}
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  for(let i=1;i<descent.length;i++){
    const [a,b]=descent[i-1],[c,d]=descent[i];
    const length=Math.hypot(c-a,d-b);
    let previous=heightAt(a,b);
    for(let j=1;j<=40;j++){
      const y=heightAt(a+(c-a)*j/40,b+(d-b)*j/40);
      assert.ok(Math.abs(y-previous)*40/length<.165,'stair threshold');
      // Player and cart wheel lanes, with extra probes near both kerbs.
      for(const offset of [-1.85,-.08,0,.8,1.68,1.85]){
        const x=a+(c-a)*j/40-(d-b)*offset/length;
        const z=b+(d-b)*j/40+(c-a)*offset/length;
        assert.equal(world.resolveCapsule(x,z,heightAt(x,z)+.082).hitTag,null);
      }
      previous=y;
    }
  }
  // House placement excludes the high eastern escarpment and the precinct
  // immediately south of it. No affected residential site should be reseeded.
  for(let x=170;x<=245;x++)for(let z=-22;z<=93;z++){
    if(heightAt(x,z)>96||(x<225&&z>15))continue;
    const before=dist(x,z,old),after=dist(x,z,LOWER_PERIPATOS.slice(0,-3));
    if(Math.abs(before-after)<1e-5)continue;
    assert.ok(ANCIENT_ROADS.some(r=>r!==ring&&dist(x,z,r.pts)<Math.min(before,after)),'changed parcel '+[x,z]);
  }
});
