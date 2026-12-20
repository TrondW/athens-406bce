import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAcropolisWalls,buildNikeBastion,buildHephaisteionTerrace,buildOdeionOfPericles,buildCivicHall} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {buildIvyCurtainGeometry,buildVineCurtainGeo} from '../src/world/athens_flora.js';
import {grapeCurtains,summitIvy,terraceIvy} from '../src/world/retained-ivy.js';
import {RNG} from '../src/core/rng.js';

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
});
const cards=buildIvyCurtainGeometry().attributes.position;
const up=new Vector3(0,1,0);
function testSupport(group,x,y,z,nx,nz,sx,sy,sz,supported=true,vertices=cards){
  const ray=new Raycaster(),out=new Vector3(nx,0,nz);
  ray.ray.direction.copy(out).negate();
  assert.ok(supported);
  for(let i=0;i<vertices.count;i++){
    const point=new Vector3().fromBufferAttribute(vertices,i)
      .multiply(new Vector3(sx,sy,sz)).applyAxisAngle(up,Math.atan2(nx,nz))
      .add(new Vector3(x,y,z));
    ray.ray.origin.copy(point).addScaledVector(out,1);
    const [hit]=ray.intersectObject(group);
    const gap=hit?.distance-1;
    const top=vertices.getY(i)>0;
    assert.ok(top?gap<-.005&&gap>-.41:gap>.001&&gap<.14,
      'gap '+gap+' at '+point.toArray()+' against '+hit?.object.name);
  }
}

test('the five grapevines emerge from masonry outside both roadways',()=>{
  const hall=offlineMonument(buildOdeionOfPericles);
  const court=offlineMonument(()=>buildCivicHall({...MONUMENTS_406BCE.aiakeion,H:3.2,courtyard:true}));
  for(const group of [hall,court])group.updateMatrixWorld(true);
  const placements=grapeCurtains(heightAt);
  const leaves=buildVineCurtainGeo().attributes.position;
  assert.equal(placements.length,5);
  for(const p of placements)testSupport(p[0]<0?court:hall,...p,true,leaves);
});

test('each civic ivy curtain starts inside a real coping and trails against the retaining face',()=>{
  const heph=offlineMonument(buildHephaisteionTerrace),hall=offlineMonument(buildOdeionOfPericles);
  for(const group of [heph,hall])group.updateMatrixWorld(true);
  for(const weight of [0,.5,1]){
    let count=0,draws=0;
    const rng={range(a,b){draws++;return a+weight*(b-a)}};
    terraceIvy(heightAt,rng,(...placement)=>{
      count++;
      testSupport(placement[0]<0?heph:hall,...placement);
    });
    assert.equal(count,24);
    assert.equal(draws,102);
  }
});

test('the summit curtains anchor under the projecting course and leave the frieze and drums clear',()=>{
  const walls=offlineMonument(buildAcropolisWalls),nike=offlineMonument(()=>buildNikeBastion());
  for(const group of [walls,nike])group.updateMatrixWorld(true);
  for(const seed of [406,79,513]){
    let count=0,shrine=0;
    summitIvy(heightAt,new RNG(seed),(...placement)=>{
      if(placement[8]===false)return;
      const bastion=placement[0]<-155;
      if(bastion)shrine++;
      count++;
      testSupport(bastion?nike:walls,...placement);
    });
    assert.ok(count>8);
    assert.equal(shrine,4);
  }
});
