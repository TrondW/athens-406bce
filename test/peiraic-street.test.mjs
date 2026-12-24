import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {gateCarts} from '../src/city/barrow.js';
import {districtStreets,reservesDistrict} from '../src/city/district-streets.js';
import {gateYard} from '../src/city/gate-shelter.js';
import {kilnPlots} from '../src/city/kiln-plots.js';
import {peiraicStreets} from '../src/city/peiraic-street.js';
import {densifyPolyline,distToPolyline2D} from '../src/city/road-sections.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';

const [street]=peiraicStreets, {pts,width}=street;
const existing=id=>ANCIENT_ROADS.find(r=>r.id===id).pts;
const samples=densifyPolyline(pts,.25);

test('Peiraic Gate feeds the workshops directly via Melite, stopping west of the drain',()=>{
  assert.ok(districtStreets.some(r=>r.id===street.id));
  assert.deepEqual(pts[0],existing('peiraic_road')[0]);
  assert.ok(samples.some(([x,z])=>distToPolyline2D(x,z,existing('west_melite_street'))<.2));
  assert.ok(distToPolyline2D(...pts.at(-1),existing('street_of_marble_workers'))<.01);
  assert.ok(pts.every(([x])=>x< -420));
  for(const [x,z] of samples)assert.ok(reservesDistrict(x,z,.9,.5,1));
  for(const {enu,W,D,L} of Object.values(MONUMENTS_406BCE)){
    if(!enu||!W||!(D||L))continue;
    assert.ok(distToPolyline2D(...enu,pts)>Math.hypot(W,D||L)*.5+width/2);
  }
  const gate=['piraeus',...pts[0]];
  const clear=({x,z},r)=>assert.ok(distToPolyline2D(x,z,pts)>width/2+r,`obstruction at ${x},${z}`);
  clear(gateYard(...gate),5.3);
  for(const cart of gateCarts(...gate))clear(cart,3);
  for(const kiln of kilnPlots)clear(kiln,4.5);
});

test('both wheel lines follow traversable ground with a clear road width between occupied plots',async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(new URL('..'+path,import.meta.url))));
  await loadAthensTerrain();
  const layout=buildAthensNeighborhoods({layoutOnly:true});
  for(const group of ['houseColliders','basementSpots','stairBases','hillsideBases']){
    for(const h of layout[group]){
      const {cx=h.x,cz=h.z,halfW=h.scaleX/2,halfD=h.scaleZ/2,rotY}=h;
      if(distToPolyline2D(cx,cz,pts)>Math.hypot(halfW,halfD)+width/2+1)continue;
      const c=Math.cos(rotY),s=Math.sin(rotY);
      for(const [x,z] of samples){
        const dx=x-cx,dz=z-cz;
        const u=Math.abs(c*dx-s*dz)-halfW,v=Math.abs(s*dx+c*dz)-halfD;
        assert.ok(Math.hypot(Math.max(0,u),Math.max(0,v))>width/2+.25,
          `${group} near ${x},${z}`);
      }
    }
  }
  for(let i=1;i<samples.length;i++){
    const [x,z]=samples[i-1],[u,v]=samples[i],d=Math.hypot(u-x,v-z);
    for(const offset of [-.72,0,.72]){
      const a=offset*(z-v)/d,b=offset*(u-x)/d;
      assert.ok(Math.abs(heightAt(u+a,v+b)-heightAt(x+a,z+b))/d<.15);
    }
  }
});
