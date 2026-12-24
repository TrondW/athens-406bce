import test from 'node:test';
import assert from 'node:assert/strict';
import {plantGroves} from '../src/world/grove-contact.js';
import {nearPlanes,planSmallTile} from '../src/world/small-herbs.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {dampness} from '../src/world/green-ground.js';

test('small September plants keep to their own places',()=>{
  const plane=[-356,-470],olive=[600,420];
  plantGroves([[[{x:plane[0],z:plane[1],sx:1,yaw:0}],5.1,.68,'plane'],[[{x:olive[0],z:olive[1],sx:1,yaw:0}],3.3,.66,'olive']]);
  const seen={};
  const tiles=[];for(let i=-26;i<=-19;i++)for(let j=-33;j<=-26;j++)tiles.push([i,j]);
  for(let i=20;i<56;i++)for(let j=8;j<38;j++)tiles.push([i,j]);
  for(const [i,j] of tiles)for(const p of planSmallTile(i,j,16)){
    seen[p.kind]=(seen[p.kind]??0)+1;
    assert.ok(queryNearestRoad(p.x,p.z).clearance>=.35,p.kind);
    for(const s of Object.values(ANCIENT_STREAMS))assert.ok(distToPolylineWithTangent(p.x,p.z,s.pts).dist>s.width/2+.7);
    if(p.kind==='litter')assert.ok(Math.hypot(p.x-plane[0],p.z-plane[1])<6.2);
    if(p.kind==='cyclamen')assert.ok(Math.hypot(p.x-olive[0],p.z-olive[1])<2);
    if(p.kind==='mint')assert.ok(dampness(p.x,p.z)>.6);
    if(p.kind==='chicory')assert.ok(queryNearestRoad(p.x,p.z).clearance<2.5);
  }
  assert.ok(seen.litter>12&&seen.mint>40&&seen.chicory>8,JSON.stringify(seen));
  assert.ok(nearPlanes(...plane)&&!nearPlanes(0,0));
  assert.deepEqual(planSmallTile(-23,-30,16),planSmallTile(-23,-30,16));
});
