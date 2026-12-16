import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,RING_CROSSING,SACRED_WAY_CROSSING,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let bridges,deck,channel,street,walk,point,west,banks;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    const roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
    bridges=roads.getObjectByName('athens-stream-bridges');
    deck=bridges.getObjectByName('eridanos-timber-footbridge');
    street=roads.getObjectByName('road-panathenaic_way');
    channel=roads.getObjectByName('stream-eridanos-east');
    west=roads.getObjectByName('stream-eridanos-west');
    banks=roads.getObjectByName('athens-stream-embankments');
    walk=buildAthensCrowds(null,{roads},{people:false}).walkableHeightAt;
    const {x,z}=new T.Box3().setFromObject(deck).getCenter(new T.Vector3());
    const {tx,tz}=distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts);
    point=(u,v)=>[x+u*tx-v*tz,z+u*tz+v*tx];
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

function down([x,z],object){
  const start=new T.Vector3(x,heightAt(x,z)+5,z);
  return new T.Raycaster(start,new T.Vector3(0,-1,0)).intersectObject(object,true);
}

test('the Eridanos crossing spans the water with a level timber bed and no midstream piers',()=>{
  assert.equal(bridges.getObjectByName('athens-culvert-mouths'),undefined);
  const mat=createGLFinishes().convert(deck.material,deck);
  assert.ok(mat.map&&mat.normalMap&&mat.roughnessMap&&mat.vertexColors);
  assert.ok(deck.userData.walkable);
  for(const offset of [-.9,0,.9])for(let i=-9;i<=9;i++){
    const p=point(offset,i*.25);
    const water=down(p,channel)[0],support=down(p,bridges);
    assert.ok(water);
    assert.ok(support.length&&support.every(hit=>hit.object===deck));
    assert.ok(support[0].point.y-water.point.y>.7);
    assert.ok(Math.abs(walk(...p)-support[0].point.y)<.025);
  }
  const center=point(0,0);
  const underside=new T.Raycaster(new T.Vector3(center[0],heightAt(...center)+.5,center[1]),new T.Vector3(0,1,0));
  assert.ok(underside.intersectObject(deck)[0].point.y-down(center,channel)[0].point.y>.38);
});

test('both approaches connect the foot sampler from grade to the deck one step at a time',()=>{
  for(const u of [-1,-.5,0,.5,1]){
    let last;
    for(let i=-120;i<=120;i++){
      const v=i*.05, p=point(u,v), y=walk(...p);
      if(last!==undefined)assert.ok(Math.abs(y-last)<.20,'step at '+u+', '+v);
      if(Math.abs(v)===6)assert.ok(y-heightAt(...p)<.09);
      if(Math.abs(v)<3.3)assert.ok(y-heightAt(...p)>1.14);
      last=y;
    }
  }
});

test('the abandoned dry crossing is empty and the Panathenaic street still crosses at its centreline',()=>{
  for(let x=-378;x<=-372;x++)for(let z=-541;z<=-535;z++)assert.equal(down([x,z],bridges).length,0);
  const p=[-453.9,-555.5];
  const route=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  assert.ok(distToPolylineWithTangent(...p,route.pts).dist<.15);
  assert.ok(distToPolylineWithTangent(...p,ANCIENT_STREAMS.eridanos.pts).dist<.15);
  assert.ok(down(p,street).length);
  assert.equal(down(p,bridges).length,0);
  assert.ok(Math.abs(walk(...p)-down(p,street)[0].point.y)<.05);
});

test('the Sacred Way and collector span the open Eridanos with walkable graded approaches',()=>{
  const decks=bridges.getObjectByName('eridanos-road-decks');
  for(const {point,half,skew,ramps,road} of [SACRED_WAY_CROSSING,RING_CROSSING]){
    const street=ANCIENT_ROADS.find(r=>r.id===road);
    for(const offset of [-.75,-.4,0,.4,.75]){
      let last;
      for(let j=-(ramps[0]+4)*10;j<=(ramps[1]+4)*10;j++){
        const v=j*.1,p=point(half*offset+skew*v,v),feet=walk(...p);
        assert.ok(distToPolylineWithTangent(...p,street.pts).dist<street.width/2);
        if(last!==undefined)assert.ok(Math.abs(feet-last)<.215,'step on '+[road,offset,v]);
        last=feet;
        if(Math.abs(v)>2.3||j%3!==0)continue;
        const water=down(p,west)[0],deck=down(p,decks)[0];
        assert.ok(water&&deck,'gap at '+p);
        assert.ok(Math.abs(feet-deck.point.y)<.025,'deck contact at '+p);
        const up=new T.Raycaster(water.point,new T.Vector3(0,1,0));
        assert.ok(up.intersectObject(bridges,true)[0].distance>.2,'underside at '+p);
      }
    }
  }
});

test('both banks retain at least 15 cm of freeboard along the approach to the Sacred Gate',()=>{
  // Take each section directly from the water ribbon. Its first triangle
  // begins on the two opposing edges, 44 cm in from the coping centres.
  const vertices=west.geometry.attributes.position;
  let checks=0;
  for(let i=0;i<vertices.count;i+=6){
    const a=new T.Vector3().fromBufferAttribute(vertices,i);
    if(a.x<-690||a.x>-470)continue;
    const b=new T.Vector3().fromBufferAttribute(vertices,i+1);
    const normal=b.clone().sub(a).normalize();
    for(const p of [a.addScaledVector(normal,-.44),b.addScaledVector(normal,.44)]){
      const crest=down([p.x,p.z],banks)[0];
      assert.ok(crest&&crest.point.y-p.y>=.1499,'low or missing bank at '+[p.x,p.z]);
      checks++;
    }
  }
  assert.ok(checks>=240);
});
