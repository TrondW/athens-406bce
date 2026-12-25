import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,Vector3} from 'three';
import {riparianSites,addRiparianGrowth} from '../src/world/riparian-growth.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {brookDistance} from '../src/world/eridanos-bed.js';
import {agraiAbutment} from '../src/city/agrai.js';
import {originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

const width=512;
const chart={width,data:new Uint8Array(2*width*width)};
const cell=(x,z)=>2*(Math.floor((x-originX)*width/planSpan)+width*Math.floor((z-originZ)*width/planSpan));
const blocked={cx:542,cz:472,rotY:0,halfW:4,halfD:5};

test('river stands avoid an occupied lot, a worn path and steep terrain',()=>{
  const surface=(x,z)=>.01*x-.02*z;
  const path=cell(577,472);
  const open=riparianSites([],chart,surface);
  const inside=({x,z})=>Math.abs(x-blocked.cx)<4&&Math.abs(z-blocked.cz)<5;
  const worn=({x,z})=>cell(x,z)===path;
  assert.ok(open.some(inside)&&open.some(worn));
  const painted={width,data:chart.data.slice()};
  painted.data[path+1]=90;
  const spared=riparianSites([blocked],painted,surface);
  assert.ok(!spared.some(inside)&&!spared.some(worn));
  assert.deepEqual(spared.slice(0,15),open.slice(0,15));
  // On the earth banks of the brook a rush also holds on a slope, but not on a steep one.
  assert.ok(riparianSites([],chart,x=>x*.46).every(p=>brookDistance(p.x,p.z)>1));
  assert.equal(riparianSites([],chart,x=>x*.75).length,0);
});

test('two river species leave dry roots, open water, clear streets and a gap across the ford',async()=>{
  const old=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=old}
  const group=new Group(),pose=new Matrix4(),v=new Vector3();
  addRiparianGrowth(group,[],chart,atticaGround);
  const counts={ilissos:[0,0],eridanos:[0,0]};
  assert.ok(group.children.length<=66,group.children.length+"");
  for(const batch of group.children){
    const name=batch.name.split('-')[0],stream=ANCIENT_STREAMS[name];
    assert.ok(batch.userData.filteredTrees&&!batch.castShadow&&batch.receiveShadow);
    assert.equal(classifyFinish(batch.material,batch),'leaf');
    const {position:p,normal:n}=batch.geometry.attributes;
    assert.ok(n.array.every(Number.isFinite));
    // Canes lean out over the shingle above head height. Their roots obey
    // the same bank limits as the rushes.
    const reeds=batch.name.includes('reeds');
    assert.ok(batch.geometry.index.count<=3*(reeds?1200:110));
    if(!reeds)counts[name][batch.name.includes('rushes')?0:1]+=batch.count;
    const roots=[];
    let radius=0;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<0)roots.push(i);
      if(!reeds||p.getY(i)<0)radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)));
    }
    assert.ok(roots.length>15);
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,pose);
      const [x,,z]=pose.elements.slice(12,15);
      const r=radius*Math.hypot(pose.elements[0],pose.elements[2]);
      const dist=distToPolylineWithTangent(x,z,stream.pts).dist;
      const brook=name==='eridanos'?brookDistance(x,z):undefined;
      assert.ok(brook===undefined?dist-r>stream.width*.5+(name==='ilissos'?.1:.94):brook>1);
      assert.ok(queryNearestRoad(x,z).clearance>r+.3);
      if(name==='ilissos')assert.ok(!agraiAbutment(x,z,r)&&Math.abs(x-560.12)>4.8+r);
      else assert.ok(x<=-471||x>=-317);
      // Check both root edges on a sample of the actual sloping banks.
      if(i%19===0)for(const j of roots){
        v.fromBufferAttribute(p,j).applyMatrix4(pose);
        assert.ok(v.y<atticaGround(v.x,v.z));
      }
    }
  }
  for(const [rushes,bloom] of Object.values(counts)){
    assert.ok(rushes>10000&&rushes<16000);
    assert.ok(bloom>1400&&bloom<3000);
  }
});
