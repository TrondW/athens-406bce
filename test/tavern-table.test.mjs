import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3,DoubleSide} from 'three';
import {tavernTable} from '../src/arch/tavern-table.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {meliteStreet} from '../src/city/marble-workers.js';

const geometry=tavernTable(),mesh=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}));
const sections=[0,-.78,.78];
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' expected '+b);
const cast=(x,y,z,dx,dy,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz)).intersectObject(mesh);

test('one indexed mesh preserves the arbour footprint and mesh budget',()=>{
  const {min,max}=geometry.boundingBox;
  near(min.x,-1.2);near(max.x,1.2);near(min.z,-1);near(max.z,1);
  assert.ok(geometry.index.count<=6000);
  assert.equal(geometry.groups.length,0);
  for(const key of ['position','normal','aux','uv'])
    assert.ok(geometry.attributes[key].array.every(Number.isFinite));
});

test('boards retain the old serving and seat heights with open joints and braced trestles',()=>{
  for(const z of sections){
    const height=z?.51:.84;
    for(const u of z?[-.11,.11]:[-.31,-.115,.13,.33]){
      for(const x of [-1,0,1])near(cast(x,1,z+u,0,-1,0)[0].point.y,height);
    }
    for(const u of z?[z>0?.013:-.009]:[-.198,.014,.215]){
      const hit=cast(0,1,z+u,0,-1,0)[0];
      assert.ok(!hit||hit.point.y<height-.12);
    }
    for(const side of [-1,1]){
      const x=side*(z?.747:.749),y=z?.29:.485;
      const hit=cast(x,y,z-.19,0,0,1)[0];
      near(hit.point.z,z-.0305);
    }
  }
});

test('all twelve feet penetrate the local grade at each of the five arbours',async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const p=meliteStreet.arbor;
  for(const [x,z,a] of [[-378,-454,.18],[-343,-512,.35],[-366,-432,.12],[-322,-348,-.20],[p.x,p.z,p.ry]]){
    const c=Math.cos(a),s=Math.sin(a);
    for(const offset of sections)for(const end of [-1,1])for(const side of [-1,1]){
      const u=end*(offset?.855:.95),v=offset+side*(offset?.142:.298);
      const ground=heightAt(x+c*u+s*v,z-s*u+c*v)-heightAt(x,z);
      const bottom=cast(u,-.3,v,0,1,0)[0].point.y;
      assert.ok(bottom<ground-.02);
      const middle=cast(u,ground,v+side*.1,0,0,-side)[0];
      assert.ok(middle.distance<.1);
    }
  }
});
