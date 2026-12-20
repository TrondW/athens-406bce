import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {touchesGeneratedPlot} from '../src/city/kerameikos-plots.js';
import {marketPitches,marketObstacles} from '../src/city/market-pitches.js';
import {guyPoints} from '../src/city/market-frames.js';
import {sacredPottery,clearSacredWayPlants} from '../src/city/sacred-way.js';

const way=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
function clear(x,z,radius=0){
  const gap=distToPolylineWithTangent(x,z,way.pts).dist-way.width/2-radius;
  assert.ok(gap>.6,'Sacred Way clearance '+gap+' at '+[x,z]);
  assert.ok(!touchesGeneratedPlot(x,z,radius),'grave at '+[x,z]);
}

test('the Sacred Way pottery pitch, ropes and stock stay on the verge',()=>{
  const {stall,sacks,painted,rack,store,vase,jars}=sacredPottery;
  const {stalls}=marketPitches();
  assert.deepEqual(stalls.filter(s=>Math.hypot(s.x-stall.x,s.z-stall.z)<12),[stall]);
  for(const {top,foot} of guyPoints({...stall,y:0},()=>0)){
    clear(top.x,top.z,.25);
    clear(foot.x,foot.z,.1);
  }
  for(const {x,z,w,d,rotY} of marketObstacles([stall])){
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2])
      clear(x+u*Math.cos(rotY)+v*Math.sin(rotY),z-u*Math.sin(rotY)+v*Math.cos(rotY));
  }
  for(const [x,z] of [...jars,store,vase])clear(x,z,.44);
  clear(sacks.x,sacks.z,.9);
  clear(painted.x,painted.z,1.08);
  for(const u of [-.98,1.85])clear(rack.x+u*Math.cos(rack.ry),rack.z-u*Math.sin(rack.ry),.46);
  for(const [i,[x,z]] of jars.entries())for(const [u,v] of jars.slice(i+1))
    assert.ok(Math.hypot(x-u,z-v)>.60);
});

test('clear roots from occupied grave plots and shop while keeping adjacent seeds',()=>{
  const verge={x:-753,z:-745};
  const elsewhere={x:-338,z:-452};
  const plants=[verge,{x:-756.09,z:-757.85},sacredPottery.stall,
    {x:-749.24,z:-757.60},{x:-772,z:-738},{x:-750,z:-735},{x:-790,z:-749},elsewhere];
  clearSacredWayPlants(plants);
  assert.deepEqual(plants,[verge,elsewhere]);
});
