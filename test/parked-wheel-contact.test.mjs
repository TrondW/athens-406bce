import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {buildGateStablesAndCarts} from '../src/city/athens_living_props.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('parked wheels, rests and barrow legs meet the rendered surfaces in Melite and Kerameikos',async()=>{
  const saved=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=saved}
  const points=buildAtticaCoreGeometry().attributes.position;
  const soil=terrainSurface(points,heightAt);
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  roads.updateMatrixWorld(true);
  const ground=tripodsGround(roads,points);
  const fleet=offlineMonument(()=>buildGateStablesAndCarts(null,ground,agoraSurface(roads,ground),roads));

  // Check the built meshes independently of the placement sampler. The
  // polygonal iron tyres have their low points either side of the axle.
  const surfaces=[];
  roads.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)surfaces.push(m)});
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
  function gap(p){
    const y=soil(p.x,p.z);
    ray.ray.origin.set(p.x,y+1,p.z);
    return p.y-(ray.intersectObjects(surfaces,false)[0]?.point.y??y);
  }
  const poses=name=>{
    const m=fleet.getObjectByName(name);
    return Array.from({length:m.count},(_,i)=>{
      const pose=new Matrix4();
      m.getMatrixAt(i,pose);
      return pose;
    });
  };
  const rests=poses('agora-cart-timber-rests');
  for(const hand of [true,false]){
    const iron=hand?'athens-handbarrows-iron-strapping':'athens-supply-cart-iron';
    const wood=poses(hand?'athens-wooden-handbarrows':'athens-supply-cart-timber');
    const p=fleet.getObjectByName(iron).geometry.attributes.position;
    const tyres=poses(iron);
    let found=0;
    for(const [i,pose] of tyres.entries()){
      const {x,z}=new Vector3().setFromMatrixPosition(pose);
      const gate=x>-770&&x<-632&&z>-846&&z<-712;
      const melite=x>-574&&x<-404&&z>-381&&z<-102;
      if(!gate&&!melite)continue;
      found++;
      assert.deepEqual(pose.elements,wood[i].elements);
      const seated=d=>assert.ok(d<=.0001&&d>-.009,'height error '+d+' at '+[x,z]);
      for(const side of [-1,1]){
        const rim=new Map();
        for(let j=0;j<p.count;j++){
          if(p.getX(j)*side<0||p.getY(j)>.002)continue;
          const v=new Vector3().fromBufferAttribute(p,j);
          rim.set(v.toArray().join(','),v.applyMatrix4(pose));
        }
        seated(Math.min(...Array.from(rim.values(),gap)));
        if(hand)seated(gap(new Vector3(side*.35,0,.56).applyMatrix4(pose)));
      }
      if(!hand){
        assert.ok(rests.some(m=>m.equals(pose)));
        seated(gap(new Vector3(0,-.042,1.72).applyMatrix4(pose)));
      }
    }
    assert.equal(found,hand?3:9);
  }
});
