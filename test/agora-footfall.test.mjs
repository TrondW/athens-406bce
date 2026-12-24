import test from 'node:test';
import assert from 'node:assert/strict';
import {wearAgora,wearTripods} from '../src/city/agora-footfall.js';
import {planEdgeDrifts} from '../src/world/ground-dressing-plan.js';
import {marketPitches,stallBearings} from '../src/city/market-pitches.js';
import {originX,originZ,planSpan,planSide} from '../src/city/house-approaches.js';

const width=planSide;
const address=(x,z)=>2*(Math.floor((x-originX)*width/planSpan)+width*Math.floor((z-originZ)*width/planSpan));
const stalls=marketPitches().stalls.map(s=>Object.freeze(s));

test('at the bend, both trestles have a worn front, shaded feet and unswept fragments',()=>{
  const counters=[{x:237.753,z:-106.984,ry:-1.019,scaleX:1.015,scaleZ:.997},
    {x:219.666,z:-115.96,ry:2.122,scaleX:1.017,scaleZ:.961}];
  const data=new Uint8Array(width*width*2);
  wearTripods({width,data},counters);
  const cloud=[10,11,12].flatMap(ix=>planEdgeDrifts({ix,iz:-6,seed:406}));
  for(const {x,z,ry,scaleX,scaleZ} of counters){
    const c=Math.cos(ry),s=Math.sin(ry);
    const at=(u,v)=>address(x+c*u*scaleX+s*v*scaleZ,z-s*u*scaleX+c*v*scaleZ);
    assert.ok(data[at(.3,1.25)+1]>180);
    assert.ok(data[at(-1.65,1.1)]>120);
    assert.equal(data[at(0,4)+1],0);
    const loose=cloud.filter(p=>Math.hypot(p.x-x,p.z-z)<3.2&&data[address(p.x,p.z)+1]<=13);
    assert.ok(loose.length>=9&&loose.length<70);
  }
});

test('paths cross the open Agora with clean gaps and preserve earlier shade and wear',()=>{
  const data=new Uint8Array(width*width*2);
  const protectedCell=address(-343,-409);
  data.fill(255,protectedCell,protectedCell+2);
  wearAgora({width,data},stalls);
  assert.equal(data[protectedCell],255);
  assert.equal(data[protectedCell+1],255);
  for(const point of [[-335,-405.8],[-342,-408],[-355,-411.6],[-372,-413],[-383,-416.5],
    [-348.4,-399],[-341.6,-418],[-369,-402],[-351,-425.6]]){
    assert.ok(data[address(...point)+1]>80,'missing wear at '+point);
    assert.equal(data[address(...point)],0);
  }
  for(const point of [[-385,-396],[-351,-419],[-361,-405],[-393,-403],[-316,-436]]){
    assert.equal(data[address(...point)+1],0,'unexpected mark at '+point);
  }
  const previous=data.slice();
  wearAgora({width,data},stalls);
  assert.deepEqual(data,previous);
});

test('every nearby booth shelters the actual post bases and gathers traffic at the counter',()=>{
  const data=new Uint8Array(width*width*2);
  wearAgora({width,data},stalls);
  let posts=0;
  for(const {x,z,type,rotY} of stalls){
    if(x<-392||x>-321||z<-440||z>-373)continue;
    const [w,d]=stallBearings[type],c=Math.cos(rotY),s=Math.sin(rotY);
    const at=(u,v)=>address(x+u*c+v*s,z-u*s+v*c);
    for(const a of [-1,1])for(const b of [-1,1]){
      assert.ok(data[at(w*.5*a,d*.5*b)]>60);
      posts++;
    }
    assert.ok(data[at(0,d*.5+.68)+1]>80);
  }
  assert.ok(posts>=32);
  assert.ok(data[address(-345,-398)]>50);
});
