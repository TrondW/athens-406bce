import test from 'node:test';
import assert from 'node:assert/strict';
import {drawApproaches,vergeTarget,streetSegments} from '../src/city/house-approaches.js';

const northRoad={pts:[[-15,12],[-15,12],[15,12]],width:4};
const eastRoad={pts:[[12,-15],[12,15]],width:4};
const house={cx:0,cz:-4,halfW:3,halfD:4,rotY:0};
const door={x:0,z:0,width:1.9,rotY:0};

function draw(houses=[house],entries=[door],roads=[northRoad]) {
  const size=160, span=40, data=new Uint8Array(size*size*2).fill(255);
  const paths=drawApproaches(data,size,span,-20,-20,houses,entries,roads);
  const sample=(x,z,channel=1)=>data[2*(Math.floor((z+20)*4)*size+Math.floor((x+20)*4))+channel];
  return {data,paths,sample};
}

test('paths aim at a front-facing verge and skip those already at the road',()=>{
  const segments=streetSegments([northRoad,eastRoad]);
  assert.equal(segments.length,2);
  assert.deepEqual(vergeTarget(door,segments),{x:0,z:10,gap:10});
  assert.equal(vergeTarget({...door,z:10},segments),null);
  assert.equal(vergeTarget({...door,rotY:Math.PI},segments),null);
  assert.equal(vergeTarget({...door,z:-12},segments),null);
});

test('only front entrances turn to a side lane and a direct road always wins',()=>{
  const main={...door,front:true};
  const side=streetSegments([eastRoad]),both=streetSegments([northRoad,eastRoad]);
  assert.equal(vergeTarget(door,side),null);
  assert.equal(vergeTarget({...main,rotY:-Math.PI/2},side),null);
  assert.deepEqual(vergeTarget(main,both),vergeTarget(door,both));
  const dest=vergeTarget(main,side);
  assert.equal(dest.x,10);
  assert.ok(dest.z>2&&dest.z<3);
  const path=draw([house],[main],[eastRoad]);
  assert.equal(path.paths,1);
  assert.ok(path.sample(dest.x,dest.z)>125);
  assert.equal(path.sample(12,dest.z),0);
  const wall={cx:5,cz:2.2,halfW:.6,halfD:.7,rotY:0};
  assert.equal(draw([house,wall],[main],[eastRoad]).paths,0);
});

test('paths respect the margin of the road and rotate with the stairs',()=>{
  const north=draw();
  const east=draw([{...house,cx:-4,cz:0,rotY:Math.PI/2}],[{...door,rotY:Math.PI/2}],[eastRoad]);
  assert.equal(north.paths,1);
  assert.equal(east.paths,1);
  for(const field of [north,east]) {
    const sample=(x,z,ch)=>field===north ? field.sample(x,z,ch) : field.sample(z,x,ch);
    for(const z of [0,2,5,8,10]) assert.ok(sample(0,z)>140);
    assert.equal(sample(0,12),0);
    assert.equal(sample(3,5),0);
    assert.equal(sample(0,-1,0),255);
    assert.ok(sample(0,.25,0)>sample(0,.75,0));
    assert.equal(sample(0,1.5,0),0);
  }
});

test('an obstruction leaves only a landing and repeated stamps never accumulate',()=>{
  const blocked=draw([house,{...house,cz:6,halfD:1}]);
  assert.equal(blocked.paths,0);
  assert.ok(blocked.sample(0,.5)>160);
  assert.equal(blocked.sample(0,3),0);
  assert.deepEqual(draw().data,draw([house,house],[door,door]).data);
});

test('zero border prevents streaking beyond the plan when sampled with clamp-to-edge',()=>{
  const {data}=draw([{...house,cx:-20,cz:20}],[{...door,x:20,z:-20}]);
  for(let i=0;i<160;i++) for(const j of [0,159]) {
    for(const index of [i*160+j,j*160+i]) assert.equal(data[index*2]+data[index*2+1],0);
  }
});

test('destination paths meet the worn court within its own bounds',()=>{
  const size=160,span=40,data=new Uint8Array(size*size*2);
  const lane={width:1.48,pts:[[-10,7],[0,8],[10,7]]};
  const paths=drawApproaches(data,size,span,-20,-20,[house],[door],[],[lane]);
  const sample=(x,z)=>data[2*((z+20)*4*size+(x+20)*4)+1];
  assert.equal(paths,1);
  for(const [x,z] of [[-.5,6],[-.75,7],[0,8],[-10,7],[10,7]])assert.ok(sample(x,z)>100);
  assert.equal(sample(10,4),0);
  assert.equal(sample(-12,7),0);
});

test('opposed landings share a worn passage away from roads and fade before masonry',()=>{
  const front={...door,front:true},other={...front,z:6,rotY:Math.PI};
  const a=draw([], [front,other],[]);
  assert.ok(a.sample(0,3)>95);
  assert.ok(a.sample(0,0)>170);
  assert.equal(a.sample(3,3),0);
  assert.deepEqual(draw([],[other,front],[]).data,a.data);
  const blocked=draw([{...house,cz:3,halfD:.56}],[front,other],[]);
  assert.equal(blocked.sample(0,3),0);
});
