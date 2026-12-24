// The drawn ground along the inner foot of the Acropolis wall lies where the visitor walks.
import test from 'node:test';import assert from 'node:assert/strict';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {rimBand,layRim} from '../src/world/rim-ground.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {rimDistance} from '../src/data/summit-survey.js';

await prepareWorld();
test('a band of finer ground closes the ditch the coarse grid leaves inside the wall',()=>{
  const drawn=slopeSurface(),quads=rimBand(drawn);
  assert(quads.length>300&&quads.length<1800,quads.length+' quads');
  let deep=0;
  for(const quad of quads)for(const [i,[x,y,z]] of quad.entries()){
    assert(Number.isFinite(y));const inside=-rimDistance(x,z).d;assert(inside>2.4&&inside<12,'inside by '+inside);
    if(i>1&&inside<7){deep=Math.max(deep,y-drawn(x,z));assert(Math.abs(y-heightAt(x,z))<.03)}
  }
  assert(deep>.5,'the ditch was '+deep+' m deep');
});
test('its triangles look up and join the terrain without a gap in the arrays',()=>{
  const g=buildAtticaCoreGeometry(),n=g.index.count,points=g.attributes.position.count,extra=g.userData.refinedTerrainVertices;layRim(g);
  const p=g.attributes.position,index=g.index.array;
  assert.equal(p.count-points,g.userData.refinedTerrainVertices-extra);assert.equal(g.index.count%6,0);
  for(const a of Object.values(g.attributes))assert.equal(a.count,p.count);
  for(let i=n;i<index.length;i+=3){const [a,b,c]=index.slice(i,i+3);
    assert((p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))>0)}
});
