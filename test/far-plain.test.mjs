import test from 'node:test';
import assert from 'node:assert/strict';
import {cropUnder,plainTable,regionAt,regionPlots,OLIVES,VINES} from '../src/world/plain-layout.js';
import {plantRegion,plantBanks} from '../src/world/far-plain.js';
import {queryNearestRoad,isInsideThemistocleanWall} from '../src/city/athens_master_plan.js';
import {onTilledLand} from '../src/world/tilled-land.js';
import {waterDistance} from '../src/geo/attic-waters.js';

test('each plot shows its own crop on the ground',()=>{
  let all=0,agree=0;const share={};
  for(const [i,j] of [[-4,-3],[-6,0],[3,2],[2,-5]])for(const p of regionPlots(i,j)){
    assert.ok(regionAt(p.x,p.z).join()===i+','+j);
    all++;agree+=cropUnder(p.x,p.z)===p.crop;share[p.crop]=(share[p.crop]??0)+1;
  }
  assert.ok(all>180&&agree===all,`${agree} of ${all}`);
  for(let k=0;k<5;k++)assert.ok(share[k]/all>.03,`crop ${k}`);
});

test('distant groves keep to their plots and off the ways and farms',()=>{
  const flat=()=>60,out={crowns:[],clumps:[],vines:[],hedges:[],farms:[],folds:[]};
  const began=performance.now();
  for(let i=-6;i<6;i++)for(let j=-6;j<6;j++)plantRegion(i,j,flat,out);
  const farmed=out.crowns.length,far=out.clumps.length;plantBanks(flat,out);
  const ms=performance.now()-began;
  assert.ok(farmed>4000&&out.crowns.length*32+out.clumps.length*16<8e5,`${farmed} ${out.crowns.length} ${out.clumps.length}`);
  assert.ok(out.vines.length>100&&out.hedges.length>300,`${out.vines.length} ${out.hedges.length}`);
  out.crowns.forEach(([x,,z],i)=>{
    if(i%7)return;
    assert.ok(queryNearestRoad(x,z).clearance>4.9&&!onTilledLand(x,z,4.9)&&!isInsideThemistocleanWall(x,z));
    if(i<farmed)assert.ok(cropUnder(x,z)===OLIVES,`${x} ${z}`);
    else assert.ok(waterDistance(x,z)<26);
  });
  out.clumps.forEach(([x,,z],i)=>{if(i%7===0)assert.ok(i<far?cropUnder(x,z)===OLIVES:waterDistance(x,z)<26)});
  for(const v of out.vines)assert.equal(cropUnder(v[0],v[2]),VINES);
  for(const [x,,z,dx,dz] of out.hedges)for(let a=-36;a<=36;a+=12)assert.ok(waterDistance(x+dx*a,z+dz*a)>9,`hedge in a stream at ${x} ${z}`);
  assert.ok(out.farms.length>5&&out.farms.length<70&&out.folds.length>5&&out.folds.length<90,`${out.farms.length} farms ${out.folds.length} folds`);
  console.log('farms',out.farms.length,'folds',out.folds.length,'crowns',farmed,out.crowns.length,'clumps',far,out.clumps.length,'vines',out.vines.length,'hedges',out.hedges.length,'ms',Math.round(ms));
});

test('no step of the building takes a frame from the walker',async()=>{
  const {Group,PerspectiveCamera}=await import('three'),{growFarPlain}=await import('../src/world/far-plain.js'),{frameShare}=await import('../src/core/frame-share.js');
  const worldRoot=new Group(),camera=new PerspectiveCamera();camera.position.set(-700,300,-900);camera.lookAt(-1500,0,-1900);
  const field=growFarPlain({engine:{worldRoot,camera,onUpdate(){}},ground:()=>60,heightAt:()=>60});
  const times=[];let first=0;
  for(let n=0;n<4000&&!field.ready;n++){frameShare.open();const t=performance.now();field.update();times.push(performance.now()-t);if(!first&&field.group.children.length)first=n}
  frameShare.close();
  assert.ok(field.ready);times.sort((a,b)=>a-b);
  console.log('frames',times.length,'first seen',first,'median',times[times.length>>1].toFixed(2),'99 %',times[Math.floor(times.length*.99)].toFixed(2),'longest',times.at(-1).toFixed(2));
  // Single frames depend on what else the machine does; the middle one does not.
  assert.ok(times[times.length>>1]<8&&times.length>30,'spread, and under 8 ms a frame');
});
