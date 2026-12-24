import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferAttribute,Matrix4,Vector3} from 'three';
import {farmCourts} from '../src/city/farmyards.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry,buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';

const farm={x:1280,z:1200,rotY:1.42,scaleX:1.25,scaleZ:1.29,doorX:-2.12};

test('farm enclosures follow the grade with continuous stone footings and a clear flight',()=>{
  const soil=(x,z)=>20+(x-farm.x)*.17-(z-farm.z)*.13;
  for(const scaleX of [.95,1,1.25,1.3]){
    const {masonry,pots}=farmCourts([{...farm,scaleX}],soil);
    assert.equal(masonry.length,16);
    assert.equal(pots.length,4);
    const c=Math.cos(farm.rotY),s=Math.sin(farm.rotY);
    const distance=(x,z)=>Math.abs((x-farm.x)*c-(z-farm.z)*s-farm.doorX*scaleX);
    for(const panel of masonry){
      const {x,y,z,w,d,h}=panel;
      assert.ok(distance(x,z)-w*.513>1.65,'gate stands clear of stair and cheeks');
      for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
        const ground=soil(x+c*u+s*v,z-s*u+c*v);
        assert.ok(ground-y>=.1899&&y+h-ground>.85);
      }
    }
    for(const {x,y,z} of pots){
      assert.ok(distance(x,z)>2);
      assert.ok(Math.abs(soil(x,z)-y-.035)<.0001);
    }
  }
});

test('potters can use the whole kiln yard without a farm wall through their work space',()=>{
  const nearKilns={...farm,x:-650.29184,z:-842.43165,rotY:.105,scaleX:1.284,scaleZ:1.198};
  assert.deepEqual(farmCourts([nearKilns],()=>20),{masonry:[],pots:[]});
});

test('farm walls and storage jars meet the visible triangles across the entire basin seam',async()=>{
  const {document,Image,fetch}=globalThis;
  let group;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null}),createElementNS:()=>({addEventListener(){}})};
    globalThis.Image=class {};
    group=buildAthensNeighborhoods().group;
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
  const p=buildAtticaBasinGeometry().attributes.position.array,cut=385**2*3;
  const coarse=terrainSurface(new BufferAttribute(p.subarray(0,cut),3),heightAt);
  const basin=terrainSurface(new BufferAttribute(p.subarray(cut,cut+129**2*3),3),coarse);
  const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,basin);
  const point=new Vector3(),matrix=new Matrix4();
  function soil(x,z){
    const y=core(x,z);
    return Math.max(Math.abs(x),Math.abs(z))<1171.875?y:Math.max(y,basin(x,z));
  }
  const walls=group.getObjectByName('neighborhoods:farmyard-stone:all');
  const pots=group.getObjectByName('neighborhoods:farmyard-clay:all');
  const {placements,stairTiers,yardBases}=buildAthensNeighborhoods({layoutOnly:true});
  assert.ok(walls.count>1900&&pots.count>480,[walls.count,pots.count].join());
  assert.equal(yardBases.length,walls.count+pots.count);
  const verify=(i,half)=>{
    const {cx,cz,rotY,halfW,halfD}=yardBases[i],m=matrix.elements;
    assert.ok(Math.hypot(cx-m[12],cz-m[14])<.0001);
    assert.ok(Math.abs(halfW-half*Math.hypot(m[0],m[2]))<1e-6);
    assert.ok(Math.abs(halfD-half*Math.hypot(m[8],m[10]))<1e-6);
    assert.ok(Math.cos(rotY)*m[0]-Math.sin(rotY)*m[2]>halfW/half-1e-6);
  };
  for(let i=0;i<walls.count;i++){
    walls.getMatrixAt(i,matrix);
    verify(i,.513);
    for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
      const {x,y,z}=point.set(a,0,b).applyMatrix4(matrix);
      const cover=soil(x,z)-y;
      assert.ok(cover>.189&&cover<matrix.elements[5]-.85);
    }
  }
  let outside=0;
  for(let i=0;i<pots.count;i++){
    pots.getMatrixAt(i,matrix);
    verify(i+walls.count,.227);
    const {x,y,z}=point.setFromMatrixPosition(matrix);
    assert.ok(Math.abs(soil(x,z)-y-.035)<.001);
    if(Math.max(Math.abs(x),Math.abs(z))>1200)outside++;
  }
  assert.ok(outside>60);
  let doors=0;
  for(const p of placements[0]){
    if(Math.max(Math.abs(p.x),Math.abs(p.z))<=1150)continue;
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    for(const side of [-1,1]){
      const a=(side===1?-2.12:-2.33)*p.scaleX,b=side*(5.7*p.scaleZ+.35);
      assert.ok(p.y+.72*p.scaleY-soil(p.x+c*a+s*b,p.z-s*a+c*b)>.095);
      doors++;
    }
  }
  assert.ok(doors>60);
  for(const tier of stairTiers){
    const g=tier.geometry();
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    for(const p of tier.placements){
      if(Math.max(Math.abs(p.x),Math.abs(p.z))<=1165)continue;
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
      for(const a of [min.x*p.scaleX,0,max.x*p.scaleX]){
        const foot=soil(p.x+c*a+s*max.z,p.z-s*a+c*max.z);
        assert.ok(p.y+min.y*p.scaleY<foot-.05);
      }
    }
  }
});
