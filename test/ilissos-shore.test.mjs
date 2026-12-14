import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {shorePlan,shadeShore,buildIlissosShore} from '../src/world/ilissos-shore.js';
import {riverArrival} from '../src/world/gateway.js';

const chart=()=>({image:{width:1024,data:new Uint8Array(2*1024*1024)}});

test('the wet edge is local, repeatable and preserves existing shadows and wear',()=>{
  const field=chart(),{width:n,data}=field.image;
  const at=(x,z)=>2*(Math.floor((x-originX)*n/planSpan)+n*Math.floor((z-originZ)*n/planSpan));
  const protectedPoint=at(534,482);
  data[protectedPoint]=245;data[protectedPoint+1]=232;
  shadeShore(field);
  assert.ok(data[at(540,476)]>90);
  assert.ok(data[at(540,484)]>90);
  assert.equal(data[at(540,410)],0);
  assert.equal(data[at(350,575)],0);
  assert.equal(data[protectedPoint],245);
  assert.equal(data[protectedPoint+1],232);
  const copy=data.slice();
  shadeShore(field);
  assert.deepEqual(data,copy);
});

test('seeded bank layers sit on the actual terrain and leave the water channel open',async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=original}
  const ground=buildAtticaCoreGeometry();
  const soil=terrainSurface(ground.attributes.position,heightAt);
  const plan=shorePlan(soil);
  assert.deepEqual(plan,shorePlan(soil));
  const water=ANCIENT_STREAMS.ilissos;
  let dry=0,wet=0;
  for(const cell of plan){
    for(const {x,z} of [...cell.stones,...cell.tufts,...cell.wood]){
      const gap=distToPolylineWithTangent(x,z,water.pts).dist-water.width*.5;
      assert.ok(gap>.18);
      if(gap<1)wet++;
      if(gap>6&&Math.hypot(x-riverArrival.x,z-riverArrival.z)<10)dry++;
    }
  }
  assert.ok(wet>250&&dry>30);
  const bank=buildIlissosShore(soil,chart());
  let triangles=0;
  const matrix=new Matrix4();
  for(const mesh of bank.children){
    const geo=mesh.geometry,p=geo.attributes.position;
    triangles+=mesh.count*(geo.index?.count??p.count)/3;
    if(mesh.isInstancedMesh){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        const [x,y,z]=matrix.elements.slice(12,15);
        const gap=y-soil(x,z);
        assert.ok(gap<.0001&&gap>-.0101);
      }
    }else{
      // Each stem is built from hexagonal rings. The lower edge of
      // each ring is embedded and the upper edge remains exposed.
      for(let i=0;i<p.count;i+=6){
        const gaps=Array.from({length:6},(_,j)=>p.getY(i+j)-soil(p.getX(i+j),p.getZ(i+j)));
        assert.ok(Math.min(...gaps)<0&&Math.max(...gaps)>0);
      }
    }
  }
  assert.equal(bank.children.length,9);
  assert.ok(triangles>0&&triangles<120000);
  ground.dispose();
});

test('the approach frames both sides of a clear path through the upper bank',()=>{
  const {x,z,yaw}=riverArrival;
  const seen=[0,0];
  for(const {tufts} of shorePlan(()=>62)){
    for(const tuft of tufts){
      const dx=tuft.x-x,dz=tuft.z-z;
      const along=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
      const across=dx*Math.cos(yaw)-dz*Math.sin(yaw);
      if(along>3&&along<12&&Math.abs(across)<along*.75)seen[across<0?0:1]++;
    }
  }
  assert.ok(seen.every(count=>count>=3));
});
