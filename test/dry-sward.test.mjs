import test from 'node:test';
import assert from 'node:assert/strict';
import {grassChart,createGrassField,N,CELL,RADIUS} from '../src/plants/grass-field.js';
import {grassGround} from '../src/plants/grass-ground.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
import {onSeason,seasonNow,setSeason} from '../src/world/green-ground.js';
import {Group,Vector3} from 'three';

test('the sward chart follows the eye and never leaves grass from another place',()=>{
  const chart=grassChart((x,z,out)=>{out[0]=x*.1;out[1]=.5;out[3]=1});
  const settle=(x,z)=>{let k=0;do chart.update(x,z,50);while(!chart.settled&&k++<900);assert.ok(chart.settled)};
  settle(0,0);
  for(const [x,z] of [[1.1,-3.2],[-20,44],[50,-30]]){
    const cell=chart.at(x,z);
    assert.ok(cell&&Math.abs(cell[0]-(Math.floor(x/CELL)+.5)*CELL*.1)<1e-5);
  }
  assert.equal(chart.at(RADIUS*3,0),null);
  settle(40,0);
  assert.ok(chart.at(40+RADIUS-4,0));
  assert.equal(chart.at(-RADIUS+4,0),null);
  chart.update(4000,900,0);
  // A long jump clears the old ground at once.
  assert.equal(chart.at(40,0),null);
  assert.equal(chart.data.length,4*N*N);
});

test('a new season renews the grass at the walker without a bare moment',()=>{
  const chart=grassChart((x,z,out)=>{out[0]=5;out[1]=.5;out[2]=.4*seasonNow();out[3]=1});
  const settle=()=>{let k=0;do chart.update(0,0,50);while(!chart.settled&&k++<900)};
  settle();assert.ok(Math.abs(chart.at(1,1)[2]-.4)<1e-6);
  const stop=onSeason(()=>chart.refresh());
  setSeason(1.5);
  assert.equal(seasonNow(),1.5);assert.ok(!chart.settled);
  assert.ok(Math.abs(chart.at(1,1)[2]-.4)<1e-6);
  settle();
  for(const [x,z] of [[1,1],[-30,22],[50,3]])assert.ok(Math.abs(chart.at(x,z)[2]-.6)<1e-6);
  stop();setSeason(1);assert.ok(chart.settled);
});

test('roads and stream beds stay bare',()=>{
  const sample=grassGround({soil:()=>20,heightAt:()=>20,walkableHeightAt:()=>20,vacant:()=>true});
  const at=(x,z)=>{const out=[0,0,0,0];sample(x,z,out);return out[1]};
  let field=0;
  for(const r of ANCIENT_ROADS)for(const [x,z] of r.pts)assert.equal(at(x,z),0,r.id);
  for(const s of Object.values(ANCIENT_STREAMS))for(const [x,z] of s.pts)assert.equal(at(x,z),0);
  for(let i=0;i<400;i++)field+=at(-1100+(i%20)*3,-1000+Math.floor(i/20)*3)>.3;
  assert.ok(field>250,field+' of 400 field points');
});

test('the tall rings and the cropped turf share one chart and stay inside a fixed budget',()=>{
  const root=new Group(),origin={value:new Vector3()};
  const field=createGrassField({root,origin,sample:(x,z,out)=>{out[1]=1;out[3]=1}});
  const camera={position:new Vector3(0,1.6,0)};
  for(let i=0;i<400&&!field.chart.settled;i++)field.update(camera,i/60,1/60,()=>0);
  field.update(camera,9,1/60,()=>0);
  let calls=0,tris=0;
  for(const m of field.group.children)if(m.visible){calls++;tris+=m.geometry.instanceCount*m.geometry.index.count/3}
  // Full cover on every side. The turf lies in many small tiles, of which the
  // camera sees about a third, and thin ground
  // draws only the tufts that stand.
  assert.ok(calls>20&&calls<=290,calls+' chunks');
  assert.ok(tris<6e6,tris+' triangles before culling');
  camera.position.y=200;field.update(camera,9,1/60,()=>0);
  assert.equal(field.group.visible,false);
});
