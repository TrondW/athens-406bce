import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {walkToMarket} from '../tools/market-walk.js';

function route(info,onStep){
  const walker={keys:new Set(),worldPos:new Vector3(),yaw:0,lastCollision:{}};
  const song={stage:1,jar:{position:new Vector3(5,0,0)},
    talk(){return this.open=this.inspecting=true},
    close(){this.open=this.inspecting=false}};
  const game={__WALKER:walker,__SONG:song,__ATHENS:{renderer:{info}},
    __AUDIO:{playFootstep(){}},__enterWalk(){}};
  let t=0,step=0;
  return walkToMarket(game,async()=>{
    if(walker.keys.has('w')){
      onStep(++step);
      walker.worldPos.x++;
      game.__AUDIO.playFootstep();
    }else if(walker.keys.has('s'))walker.worldPos.x--;
    else if(walker.keys.has('arrowleft'))walker.yaw+=.5;
    return t+=20;
  },()=>{});
}

test('WebGL records live program and geometry changes even when replacing a program at equal count',async()=>{
  const info={programs:[{name:'initial'}],memory:{geometries:7,textures:3}};
  const result=await route(info,i=>{
    if(i===1)info.programs.push({name:'cedar',code:'private source'});
    if(i===2)info.programs[0]={type:'stone'};
    if(i===3)info.memory.geometries+=2;
    if(i===4){info.programs.pop();info.memory.geometries--;info.memory.textures++}
  });
  assert.ok(result.passed);
  assert.deepEqual(result.approach.allocations,[
    {ms:20,yaw:0,programs:1,textures:0,geometries:0,stages:[['cedar','linked',null]]},
    {ms:40,yaw:-Math.PI/2,programs:0,textures:0,geometries:0,stages:[['stone','linked',null]]},
    {ms:60,yaw:-Math.PI/2,programs:0,textures:0,geometries:2,stages:[]},
    {ms:80,yaw:-Math.PI/2,programs:-1,textures:1,geometries:-1,stages:[]},
  ]);
  assert.deepEqual(result.retreat.allocations,[]);
  assert.deepEqual(result.turn.allocations,[]);
  assert.ok(!Object.hasOwn(info,'createProgram'));
});

test('WebGPU stage counts and the inherited creation hook survive the walk and errors',async()=>{
  const info=Object.create({createProgram(){this.memory.programs++}});
  info.memory={programs:4,textures:3,geometries:7};
  const result=await route(info,i=>{
    if(i===2)info.createProgram({name:'limestone',stage:'vertex',code:'abc'});
  });
  assert.deepEqual(result.approach.allocations,[
    {ms:40,yaw:-Math.PI/2,programs:1,textures:0,geometries:0,stages:[['limestone','vertex',3]]},
  ]);
  assert.ok(!Object.hasOwn(info,'createProgram'));
  await assert.rejects(route(info,()=>{throw Error('interrupted')}),/interrupted/);
  assert.ok(!Object.hasOwn(info,'createProgram'));
  assert.deepEqual((await route(undefined,()=>{})).approach.allocations,[]);
});
