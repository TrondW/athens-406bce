import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Raycaster,Vector3} from 'three';
import {Bands,bandRows,bandPitch,ornamentMaterial} from '../src/arch/ornament-bands.js';
import {erechtheionAshlar,erechtheionBands,gatewayCoffers,nikeBands,propylaeaBands} from '../src/arch/monument-bands.js';
import {erechtheionPlan} from '../src/arch/erechtheion-plan.js';
import {gatewayCeiling,gatewayPlan} from '../src/arch/propylaea.js';
import {nikePlan} from '../src/arch/nike-plan.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';

const hit=(mesh,from,to)=>new Raycaster(new Vector3(...from),new Vector3(...to).normalize()).intersectObject(mesh)[0];

test('the rows of the sheet do not overlap and every band tiles across it',()=>{
  let end=0;
  for(const [name,[top,height,repeats]] of Object.entries(bandRows)){
    assert.ok(top>=end,name);
    assert.ok(Number.isInteger(repeats)&&bandPitch(name,1)>0);
    end=top+height;
  }
  assert.ok(end<=2560);
});

test('a band round a block closes at its mitres and faces outwards',()=>{
  const b=new Bands();
  b.around('egg',0,1,0,4,6,.2,{shape:'ovolo',depth:.1});
  const {p,n}=b,corners=new Map();
  for(let i=0;i<p.length;i+=3){
    const [x,y,z]=p.slice(i,i+3);
    assert.ok(x*n[i]+z*n[i+2]>0);
    const key=[x,y,z].map(v=>v.toFixed(5)).join();
    corners.set(key,(corners.get(key)??0)+1);
  }
  assert.ok([...corners.values()].every(k=>k===2));
  const mesh=b.mesh('x');
  for(const [from,to] of [[[0,1.1,9],[0,0,-1]],[[0,1.1,-9],[0,0,1]],[[9,1.1,0],[-1,0,0]],[[-9,1.1,0],[1,0,0]]])
    assert.ok(hit(mesh,from,to));
});

test('door frames and lids face their viewer, and moved parts keep unit normals',()=>{
  const b=new Bands();
  b.within(new Matrix4().makeRotationY(Math.PI/2).setPosition(3,0,0),()=>b.frame('bead',1,2,.1,.05,.04));
  const mesh=b.mesh('x');
  for(const [y,z] of [[1,1.07],[1,-1.07],[2.07,0]])assert.ok(Math.abs(hit(mesh,[9,y,z],[-1,0,0]).point.x-3.1)<1e-5);
  const c=new Bands();c.lid(0,2,0,1,1);
  assert.equal(hit(c.mesh('y'),[0,0,0],[0,1,0]).point.y,2);
});

test('each part of a monument carries its ornament in one draw without casting shadows, and costs little from afar',()=>{
  const {W,L,colH:H}=sites.erechtheion,plan=erechtheionPlan(),ceiling=gatewayCeiling(gatewayPlan());
  const parts=['walls','east','north','south'].flatMap(part=>
    Object.entries({near:70000,mid:24000,far:3000}).map(([view,limit])=>[erechtheionBands(plan,{W,L,H},true,{part,view}),limit]));
  for(const [mesh,limit] of [...parts,[propylaeaBands(gatewayPlan()),30000],
    [gatewayCoffers(ceiling),100000],[gatewayCoffers(ceiling,'far'),16000],
    [nikeBands(sites.athena_nike,nikePlan(sites.athena_nike)),30000]]){
    assert.equal(mesh.material,ornamentMaterial());
    assert.equal(mesh.userData.castShadow,false);
    const triangles=mesh.geometry.index.count/3;
    assert.ok(triangles<limit,mesh.name+' '+triangles);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  }
  const wall=erechtheionAshlar(plan);
  wall.computeBoundingBox();
  assert.ok(wall.boundingBox.max.z<plan.cella.front+.06);
});
