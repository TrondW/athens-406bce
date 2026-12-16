import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Float32BufferAttribute,Matrix4} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {shorePlan,shadeShore,buildIlissosShore} from '../src/world/ilissos-shore.js';
import {ilissosMargins,ilissosShinglePositions} from '../src/world/ilissos-margins.js';
import {riverArrival} from '../src/world/gateway.js';
import {agraiAbutment} from '../src/city/agrai.js';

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
  let dry=0,wet=0,atBridge=0;
  for(const cell of plan){
    assert.equal(cell.shrubs.length,cell===plan.at(-1)?12:8);
    for(const {x,z,size} of [...cell.stones,...cell.tufts,...cell.wood,...cell.shrubs]){
      const gap=distToPolylineWithTangent(x,z,water.pts).dist-water.width*.5;
      assert.ok(gap>.18);
      if(x>628){
        assert.ok(!agraiAbutment(x,z,size));
        atBridge++;
      }
      if(gap<1)wet++;
      if(gap>6&&Math.hypot(x-riverArrival.x,z-riverArrival.z)<10)dry++;
    }
  }
  assert.ok(wet>250&&dry>30&&atBridge>70);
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
  assert.equal(bank.children.length,12);
  assert.equal(bank.children.filter(o=>o.name==='ilissos-vitex').length,3);
  assert.ok(triangles>0&&triangles<120000);
  ground.dispose();
});

test('both banks run from below water to dry ground without seams between batches',()=>{
  const soil=(x,z)=>58+.034*x-.026*z;
  const p=[];
  for(let i=0;i<140;i++){
    const x=758-3.4*i,offset=480+i*.62;
    for(const s of [1,-1]){
      const z=offset+s*4.25;
      p.push(x,soil(x,z)+.145,z);
    }
  }
  const margins=ilissosMargins(new Float32BufferAttribute(p,3),soil);
  assert.ok(margins.length>=3);
  let pebbles=0;
  let previous;
  for(const geo of margins){
    const scatter=ilissosShinglePositions(geo);
    assert.deepEqual(scatter,ilissosShinglePositions(geo));
    for(const {x,y,z,size} of scatter){
      assert.ok(y-soil(x,z)<.32&&y-soil(x,z)>-.037);
      assert.ok(size>.02&&size<.18);
      pebbles++;
    }
    const {position,normal,color,uv}=geo.attributes;
    const n=position.count/2;
    assert.equal(position.count,color.count);
    assert.equal(position.count,normal.count);
    assert.equal(position.count,uv.count);
    for(let i=0;i<position.count;i+=6){
      const grade=k=>position.getY(i+k)-soil(position.getX(i+k),position.getZ(i+k));
      assert.ok(grade(0)<.145&&grade(1)>.145);
      assert.ok(grade(3)>.16&&grade(5)<0);
      assert.ok(color.getX(i)<color.getX(i+3));
      assert.ok(normal.getY(i+3)>.5);
    }
    for(const side of [0,1]){
      if(previous){
        const end=previous.count/2*(side+1);
        assert.deepEqual(previous.array.slice((end-6)*3,end*3),
          position.array.slice(side*n*3,(side*n+6)*3));
      }
    }
    previous=position;
    geo.dispose();
  }
  assert.ok(pebbles>250&&pebbles<1400);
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
