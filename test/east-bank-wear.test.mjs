import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {residentialPaths,routedLandings} from '../src/city/residential-paths.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {eastBankWalk as graphWalk} from '../tools/bridge-approaches.mjs';
import {approachTexture,drawApproaches,layApproaches,planSpan,originX,originZ} from '../src/city/house-approaches.js';
import {eastRingCrossing} from '../src/city/agrai.js';
import {ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';

const oldHigh=[69.5,-556],takeoff=[75,-562];
const index=residentialPaths.findIndex(({pts})=>pts.at(-1).join()===oldHigh.join());
const original=residentialPaths[index],landing=routedLandings[index];

test('the eastern bridge diverts only the final bank leg and keeps the solver record intact',()=>{
  const snapshot=structuredClone(original),paths=eastBankWalk(residentialPaths);
  assert.equal(eastBankWalk,graphWalk);
  assert.equal(paths.length,residentialPaths.length);
  assert.deepEqual(paths.flatMap((p,i)=>p===residentialPaths[i]?[]:[i]),[index]);
  const changed=paths[index];
  assert.equal(changed.width,snapshot.width);
  assert.deepEqual(changed.pts.slice(0,-2),snapshot.pts.slice(0,-1));
  assert.deepEqual(changed.pts.at(-3),takeoff);
  assert.deepEqual(original,snapshot);
  assert.equal(eastBankWalk(paths),paths);
  assert.throws(()=>eastBankWalk([original]),/junction/);
  const {x,z,point,skew,yaw,ramps}=eastRingCrossing;
  const [x1,z1]=point(skew,1),toe=ANCIENT_STREAMS.eridanos.width/2+.9+ramps[0];
  for(const [a,b] of changed.pts.slice(-3)){
    const v=Math.sin(yaw)*(a-x)+Math.cos(yaw)*(b-z);
    assert.ok(v<=-toe-.949,'the last two lines lie below the low edge of the ramp');
  }
  const [u,v]=changed.pts.at(-1);
  assert.ok(Math.abs((u-x)*(z1-z)-(v-z)*(x1-x))<1e-9,'join the street axis');
});

// Permit a single valid door. The west reference used to fit the street
// projection must remain available even though its door cannot be drawn.
function entries(){
  const [x,z]=original.pts[0],blank={x:2000,z:2000,rotY:0,width:1.4};
  const doors=Array(landing+1).fill(blank);
  doors[landing]={door:original.door,x,z,rotY:0,width:1.4,front:true};
  return doors;
}
function wear({data,width},[x,z]){
  const i=Math.floor((x-originX)*width/planSpan),j=Math.floor((z-originZ)*width/planSpan);
  return data[2*(j*width+i)+1];
}

test('terrain wear follows the low road join when the other bank landing is filtered',()=>{
  const doors=entries();
  assert.deepEqual(layApproaches([],doors),{paths:1,landings:doors.length});
  const image=approachTexture().image,{width,data}=image;
  const expected=new Uint8Array(data.length),path=graphWalk(residentialPaths)[index];
  drawApproaches(expected,width,planSpan,originX,originZ,[],doors,[],[],[path],new Set([landing]));
  assert.equal(Buffer.compare(data,expected),0);
  assert.equal(wear(image,oldHigh),0);
  assert.equal(wear(image,[72.25,-559]),0);
  for(const i of [-2,-1]){
    const [x,z]=path.pts.at(i-1),[u,v]=path.pts.at(i);
    for(let j=0;j<=120;j++)assert.ok(wear(image,[x+(u-x)*j/120,z+(v-z)*j/120])>80);
  }
});

test('a stale bank landing cannot stamp the detour or the high endpoint',()=>{
  const doors=entries();
  doors[landing].x+=10;
  layApproaches([],doors);
  const image=approachTexture().image;
  for(const p of [...graphWalk(residentialPaths)[index].pts.slice(-3),oldHigh])
    assert.equal(wear(image,p),0);
});
