import {test} from 'node:test';
import assert from 'node:assert/strict';
import {area,courtFrame,inside,module,pavedCourt} from '../src/world/paved-court.js';
import {courtGrowth,distanceToWay,distanceToWorks,promX,promYaw,promZ,spine,trophyPosts,votivePlatforms} from '../src/world/summit-paving.js';

const size=p=>Math.abs(area(p));

// A ragged edge shows up as missing or overlapping stone along the outline.
function finished(name,{field,kerb,outline,inner}){
  const total=size(outline);
  const border=kerb.reduce((s,p)=>s+size(p),0),stones=field.reduce((s,f)=>s+size(f.pts),0);
  assert.ok(Math.abs(border+stones-total)<1e-3*total,name+' is covered exactly once');
  assert.ok(Math.abs(stones-size(inner))<1e-3*total,name+' field fills the border');
  for(const f of field)assert.ok(size(f.pts)>.3*module[0]*module[1],name+' has no sliver at '+[f.x,f.z]);
  for(const [i,a] of outline.entries()){
    const b=outline[(i+1)%outline.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    assert.ok(length>1.6,name+' has no step in its edge');
    // Walk the whole side just within the line. There is always a border
    // stone there, and just outside there is none.
    const nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length;
    for(let t=.25;t<length;t+=.25){
      const p=[a[0]+(b[0]-a[0])*t/length,a[1]+(b[1]-a[1])*t/length];
      assert.ok(kerb.some(k=>inside([p[0]-nx*.02,p[1]-nz*.02],k)),name+' border at '+p);
      assert.ok(!inside([p[0]+nx*.02,p[1]+nz*.02],outline),name+' ends at '+p);
    }
  }
}

test('an oblique or re-entrant outline is cut to its border too',()=>{
  const frame=courtFrame(5,-7,.4);
  finished('oblique',pavedCourt({frame,outline:[[0,0],[21,3],[17,19],[-4,15]]}));
  finished('notched',pavedCourt({frame:courtFrame(0,0,0),outline:[[0,0],[20,0],[20,14],[12,14],[12,8],[6,8],[6,14],[0,14]]}));
});

test('grass keeps off the way, the walls, the steps and the bronze',()=>{
  const open=()=>false,bare={x:-60,z:-52},kept=[bare];
  const trodden=[{x:spine[4][0],z:spine[4][1]},{x:promX+3,z:promZ},{x:-78,z:-22}];
  assert.deepEqual(courtGrowth([...trodden,bare],open),kept);
  assert.deepEqual(courtGrowth([bare],()=>true),[]);
});

test('three trophy posts stand in line before the bronze, clear of the way and the walls',()=>{
  const c=Math.cos(promYaw),s=Math.sin(promYaw);
  assert.equal(trophyPosts.length,3);
  for(const [x,z] of trophyPosts){
    assert.ok(Math.abs((x-promX)*s+(z-promZ)*c-11)<1e-9);
    assert.ok(distanceToWay(x,z)>3.4&&distanceToWorks(x,z)>2);
  }
  for(const v of votivePlatforms)assert.ok(distanceToWay(v.x,v.z)>4+v.w/2);
});
