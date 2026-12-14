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
