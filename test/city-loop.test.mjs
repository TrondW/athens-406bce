import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sweep} from '../tools/city-loop.mjs';
import {reviewRoute} from '../tools/city-scenes.mjs';
import {sightline,prepareWorld,inspectLocation} from '../tools/city-geometry.mjs';
import {loomWarp} from '../src/streaming/loom.js';

const {route}=reviewRoute(new URLSearchParams('through=roads'));
test('an open review and a failed camera cannot starve a later district',()=>{
  const seen=[];
  const results=sweep(route,'lyceum',scene=>{
    if(scene.id==='roads')throw Error('camera failure');
    return {open:['verify pacing']};
  },(record,next)=>seen.push([record.id,next]));
  assert.deepEqual(seen.slice(0,3),[['lyceum','roads'],['roads','parthenon'],['parthenon','market']]);
  assert.equal(seen.at(-1)[1],'lyceum');
  assert.equal(results.length,35);
  assert.equal(new Set(seen.map(pair=>pair[0])).size,35);
  assert.equal(results.at(-1).error,'camera failure');
  assert.throws(()=>sweep(route,'missing'),/Unknown starting location/);
  const notes=JSON.parse(readFileSync(new URL('../docs/city-notes.json',import.meta.url)));
  assert.deepEqual(Object.keys(notes),route.map(scene=>scene.id));
});

test('a clear camera and target can still have a blocked centre ray',()=>{
  const shot={posXZ:[0,0],targetXZ:[30,0],dy:2,tdy:4};
  assert.equal(sightline(shot,()=>1).clearance,2);
  assert.equal(sightline(shot,x=>x===15?5:0).clearance,-2);
});

test('all standing cameras, open doors and terrain sightlines clear the current layout',async()=>{
  const world=await prepareWorld();
  assert.ok(world.houses.length>5000);
  assert.equal(world.entries.length,8);
  for(const scene of route)assert.deepEqual(inspectLocation(scene,world).issues,[],scene.id);
});

test('each weaver’s weight is tied to an unbroken fan of threads under the cloth',()=>{
  const ties=loomWarp(1.18);
  assert.equal(ties.length,22);
  for(const [i,tie] of ties.entries()){
    const [x,y,z]=tie.knot;
    assert.ok(y>tie.foot[1]&&y<tie.foot[1]+.124);
    assert.equal(tie.ends.length,6);
    for(const [u,v,w] of tie.ends){
      assert.ok(Math.abs(u-x)<.05&&Math.abs(u)<1.13);
      assert.ok(v>=1.76-1.64/2&&v-y>.1);
      assert.equal(w,1.2);
    }
    if(i)assert.ok(Math.abs(ties[i-1].knot[2]-z)>.08);
  }
});

import {matchingView} from '../tools/city-loop.mjs';

test('the game comparison refuses shifted angles, incomplete or mismatched earlier passes',()=>{
  const frame={id:'lane',hour:11,fov:47,eye:[22,2,25],direction:[0,0,0,1],post:true};
  const camera={backend:'WebGL 2',width:1440,height:810,people:false,visible:true,citizens:0,
    errors:[],failedResources:[],date:'2026-12-15T16:00:00Z',frames:[frame]};
  const old={...camera,date:'2026-12-15T14:00:00Z',round:'earlier'};
  for(const change of [{visible:false},{backend:'WebGPU'},{citizens:1},{people:true},{errors:['failed']},
    {frames:[{...frame,post:false}]},{frames:[{...frame,hour:12}]},{frames:[{...frame,eye:[22,2.3,25]}]}]){
    assert.equal(matchingView(camera,frame,[camera,{...old,...change}]),undefined);
  }
  assert.equal(matchingView(camera,frame,[camera,old]).round,'earlier');
});
