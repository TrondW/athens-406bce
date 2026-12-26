import {wallMoved} from './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {serviceRoutes,routesOnNetwork,serviceGroups} from '../tools/household-routes.mjs';
import * as access from '../src/city/residential-paths.js';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';

const road=(...pts)=>({pts,width:4});
const lot=(x,role='home')=>({house:{x,z:0},role});
const empty={residentialPaths:[],routedCenters:[],directCenters:[],directPoints:[]};

test('shared and direct landings pay only the sections actually walked',()=>{
  const lots=[lot(1),lot(2,'well'),lot(3,'shrine'),lot(4,'grain'),lot(5,'smith')];
  const network={
    streets:[road([0,0],[100,0])],
    residentialPaths:[road([10,12],[10,7],[10,2]),road([16,7],[10,7])],
    routedCenters:[[1,0],[2,0]],routeLengths:[10,11],
    directPoints:[[10,7],[18,-1],[84,2]],directCenters:[[3,0],[4,0],[5,0]],directLengths:[5,0,0],
  };
  const table=routesOnNetwork(lots,network);
  assert.deepEqual(table[0],[[1,11],[2,5],[3,21],[-1,null],[4,88]]);
  assert.deepEqual(table[1][0],[1,0]);
  assert.deepEqual(table[1][1],[2,6]);
  assert.deepEqual(table[2][0],[1,6]);
  assert.throws(()=>routesOnNetwork(lots,{...network,directLengths:[0,0,0]}),/Stale/);
  assert.throws(()=>routesOnNetwork(lots,{...network,directPoints:[]}),/Misaligned/);
});

test('crossings, a street edge, collinear overlap and a disconnected parallel street',()=>{
  const lots=[lot(0),lot(1,'well'),lot(2,'bread'),lot(3,'produce'),lot(4,'stone')];
  const network={...empty,streets:[road([0,0],[30,0]),road([25,-9],[25,25]),road([26,0],[60,0]),
    road([40,2],[40,20]),road([2,-4],[20,-4])],
    directPoints:[[10,0],[25,15],[40,10],[10,-4],[55,0]],directCenters:lots.map(l=>[l.house.x,0])};
  const table=routesOnNetwork(lots,network);
  assert.deepEqual(table[0],[[1,30],[-1,null],[-1,null],[2,40],[4,45]]);
  assert.deepEqual(table[3][0],[-1,null]);
  assert.deepEqual(table[3][3],[3,0]);
});

test('two doors never link disconnected streets through a private lot',()=>{
  const lots=[lot(0),lot(1),lot(2,'well'),lot(3,'well'),lot(4,'well')];
  const data={...empty,streets:[road([-5,0],[20,0]),road([-5,8],[20,8])],
    directPoints:[[0,0],[5,0],[5,8],[5,8],[19,0]],directCenters:[[0,0],[1,0],[1,0],[2,0],[3,0]]};
  const table=routesOnNetwork(lots,data);
  assert.deepEqual(table[0][0],[3,19]);
  assert.deepEqual(table[1][0],[2,0]);
  assert.deepEqual(table[4][0],[-1,null]);
});

test('wall across a street or a transverse walk severs a route, including at an angle',()=>{
  const lots=[lot(0),lot(1,'well')];
  const network={...empty,streets:[road([-5,0],[25,0])],
    directPoints:[[0,0],[20,2]],directCenters:[[0,0],[1,0]]};
  assert.deepEqual(routesOnNetwork(lots,network)[0][0],[1,22]);
  for(const b of [{cx:8.216,cz:0,rotY:.63,halfW:.025,halfD:3},
    {cx:20,cz:1,rotY:0,halfW:2,halfD:.06}]){
    assert.deepEqual(routesOnNetwork(lots,{...network,obstacles:[b]})[0][0],[-1,null]);
  }
});

test('a crossing of two continuous lanes is usable before reaching the receiving road',()=>{
  const lots=[lot(0),lot(1,'shrine')];
  const data={...empty,streets:[road([0,0],[40,0]),road([40,0],[40,36])],
    residentialPaths:[road([10,24],[10,2]),road([5,15],[38,15])],routedCenters:[[0,0],[1,0]]};
  assert.deepEqual(routesOnNetwork(lots,data)[0][1],[1,14]);
});

test('Athens services use audited starts, real destinations and feasible lower bounds',wallMoved,async()=>{
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),{lots}=layout;
  const table=serviceRoutes(lots,layout);
  const starts=new Map();
  function add(center,p){
    const key=center.join();
    if(!starts.has(key))starts.set(key,[]);
    starts.get(key).push(p);
  }
  access.routedCenters.forEach((c,i)=>add(c,access.residentialPaths[i].pts[0]));
  access.directCenters.forEach((c,i)=>add(c,access.directPoints[i]));
  const doors=lots.map(({house:h})=>starts.get([h.x,h.z].map(x=>+x.toFixed(3)).join()));
  assert.equal(table.length,lots.length);
  const count=[0,0,0,0,0];
  table.forEach((list,i)=>{
    assert.equal(list.length,5);
    list.forEach(([k,m],g)=>{
      if(k<0){assert.equal(k,-1);assert.equal(m,null);return}
      assert.ok(doors[i]&&doors[k]&&Number.isInteger(m)&&m>=0);
      assert.ok(serviceGroups[g].includes(lots[k].role));
      assert.ok(doors[i].some(([x,z])=>doors[k].some(([u,v])=>Math.hypot(x-u,z-v)<=m+.501)));
      count[g]++;
    });
  });
  // Allow isolated streets to lack a class of service and reject false
  // positive links to households outside the audited area.
  assert.ok(count.every(c=>c>starts.size*.95&&c<=starts.size),starts.size+" "+count);
});
