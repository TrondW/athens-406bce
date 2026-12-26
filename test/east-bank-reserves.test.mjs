import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {residentialPaths} from '../src/city/residential-paths.js';
import {residentialReserves} from '../src/city/residential-reserves.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {frontagePlan} from '../src/city/frontage-life.js';
import {queryNearestRoad} from '../src/city/athens_master_plan.js';
import {residentialTreeReserve,maxTrunkRadius} from '../src/world/house-clearance.js';

const high=[69.5,-556],index=residentialPaths.findIndex(p=>p.pts.at(-1).join()===high.join());
const {pts,width}=eastBankWalk(residentialPaths)[index];
const [start,bend,join]=pts.slice(-3);

test('placements add only the two low legs while retaining every solver strip',()=>{
  const reserves=residentialReserves();
  assert.equal(reserves.length,residentialPaths.length+1);
  residentialPaths.forEach((p,i)=>assert.equal(reserves[i],p));
  assert.deepEqual(reserves.at(-1),{width,pts:[start,bend,join]});
  assert.deepEqual(residentialPaths[index].pts.slice(-2),[start,high]);
  assert.deepEqual(residentialReserves().at(-1),reserves.at(-1));
});

test('planting boundaries include both low legs, the old approach and rounded ends',()=>{
  const reserve=residentialTreeReserve();
  for(const tree of [false,true]){
    const radius=width/2+(tree?maxTrunkRadius:0);
    for(const [[x,z],[u,v]] of [[start,bend],[bend,join],[start,high]]){
      const len=Math.hypot(u-x,v-z);
      for(const t of [0,.25,.5,.75,1])for(const s of [-1,1]){
        const scale=s*(radius-.0001)/len;
        assert(reserve(x+t*(u-x)+scale*(z-v),z+t*(v-z)+scale*(u-x),tree));
      }
    }
    for(const [x,z] of [bend,join,high])for(let k=0;k<24;k++){
      const r=radius-.0001;
      assert(reserve(x+r*Math.cos(k*Math.PI/12),z+r*Math.sin(k*Math.PI/12),tree));
    }
    const [x,z]=start,[u,v]=bend,scale=(radius+.0001)/Math.hypot(u-x,v-z);
    assert.equal(reserve((x+u)/2+scale*(z-v),(z+v)/2+scale*(u-x),tree),false);
  }
});

test('a shop board outside road clearance still avoids both bank strips',()=>{
  // Flat synthetic fronts with one possible slot each. Nothing in the
  // fixture except the lane exclusion blocks the first three positions.
  const positions=[bend,[69.284658,-560.297749],[72.25,-559],[67,-565],[63,-561]];
  const ctx={houseColliders:[],stairBases:[],siteBases:[],basementSpots:[],doorsteps:[],
    atticaGround:()=>0,archetypes:{7:{wall:{boundingBox:{max:{z:1}}}}}};
  const lots=positions.map(([x,z],i)=>{
    assert(queryNearestRoad(x,z).clearance>=1.23);
    return {id:String(i),arch:7,role:'bread',access:{public:true},spec:{frontDoors:[{x:3.39,w:1}]},
      house:{x:x+3.31,z:z-1.47,scaleX:1,scaleZ:1,rotY:0}};
  });
  assert.deepEqual(frontagePlan(lots,ctx).map(b=>b.id),['3','4']);
});
