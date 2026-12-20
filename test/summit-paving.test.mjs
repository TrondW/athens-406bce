import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Euler,Quaternion,Vector3} from 'three';
import {distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {heightAt,normalAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {courtBounds} from '../src/world/summit-contact.js';
import {courtGrowth,courtSink,summitCourses,inPromachosCourt,northCourt,westCourt,spine,
  rockStepFlights,votivePlatforms} from '../src/world/summit-paving.js';

const ground=(x,z)=>154+.086*x+.012*z;
const normal=()=>[-.086,1,-.012];
const seed=(x,z)=>({x,y:ground(x,z)-.02,z,sx:.62,sy:.46,sz:.62,yaw:.9,tiltX:.04,tiltZ:.01});
const open=()=>false;

test('grass follows the paired stone edges across both sloping courts',()=>{
  // The first seed was sprouting through the face of a slab on the approach.
  const seeds=[seed(-75.914,-14.895),seed(-73.363,-21.04),seed(-108.056,-13.51),seed(-58.224,-43.369)];
  const tufts=courtGrowth(seeds,ground,normal,open);
  assert.equal(tufts.length,seeds.length);
  assert.deepEqual(tufts,courtGrowth(seeds,ground,normal,open));
  const slabs=[...summitCourses()];
  const up=new Vector3(0,1,0);
  for(const plant of tufts){
    const center=new Vector3(plant.x,plant.y,plant.z);
    const orientation=new Euler(plant.tiltX,plant.yaw,plant.tiltZ);
    assert.ok(plant.sz*.3<.008,'scan fits inside the bevel');
    for(const end of [-.91,0,.91]){
      const root=new Vector3(end*plant.sx,0,0).applyEuler(orientation).add(center);
      let neighbours=0;
      for(const s of slabs){
        if(Math.hypot(root.x-s.x,root.z-s.z)>3)continue;
        // Inspect the roots in the local frame of the actual stone instance.
        const slope=new Quaternion().setFromUnitVectors(up,new Vector3(...normal()).normalize());
        const bed=new Vector3(s.x,ground(s.x,s.z)-courtSink,s.z);
        const p=root.clone().sub(bed).applyQuaternion(slope.invert()).applyAxisAngle(up,-s.yaw-s.turn);
        if(Math.abs(p.z)>s.depth*.5)continue;
        const gap=Math.abs(p.x)-s.width*.5;
        assert.ok(gap>0,'no root under the stone');
        if(gap>.006)continue;
        assert.ok(p.y>.374&&p.y<.387,'roots enter the joint below the lip');
        neighbours++;
      }
      assert.equal(neighbours,2);
    }
  }
});

test('the north court and the Brauron return follow the terrain and clear the procession, steps and votive platforms',async()=>{
  const previous=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=previous}
  const slabs=[...summitCourses()];
  const north=slabs.filter(s=>northCourt(s.x,s.z));
  const brauron=slabs.filter(s=>s.col>16);
  assert.equal(slabs.length-north.length-brauron.length,425);
  assert.equal(brauron.length,12);
  for(const [x,z] of [[-105.26,-18.81],[-109,-18.03],[-112.82,-17.87]]){
    assert.ok(brauron.some(s=>{
      const p=new Vector3(x-s.x,0,z-s.z).applyAxisAngle(new Vector3(0,1,0),-s.yaw);
      return Math.abs(p.x)<s.width/2&&Math.abs(p.z)<s.depth/2;
    }),'dressed stone at '+[x,z]);
  }
  assert.ok(north.length>80);
  const up=new Vector3(0,1,0);
  for(const {x,z,yaw,turn,width,depth,col} of [...north,...brauron]){
    const slope=new Quaternion().setFromUnitVectors(up,new Vector3(...normalAt(x,z,2.5)).normalize());
    const bed=new Vector3(x,heightAt(x,z)-courtSink,z);
    for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
      const p=new Vector3(width*u,.39,depth*v).applyAxisAngle(up,yaw+turn).applyQuaternion(slope).add(bed);
      const rise=p.y-heightAt(p.x,p.z);
      assert.ok(rise>.035&&rise<.065);
      assert.ok((col>16?westCourt:northCourt)(p.x,p.z)&&!inPromachosCourt(p.x,p.z,0));
      assert.ok(distToPolylineWithTangent(p.x,p.z,spine).dist>4.1);
      for(const platform of votivePlatforms){
        const q=p.clone().sub(new Vector3(platform.x,0,platform.z)).applyAxisAngle(up,-platform.yaw);
        assert.ok(Math.abs(q.x)>platform.w*.5+.12||Math.abs(q.z)>platform.d*.5+.12);
      }
      for(const {x0,z0,dx,dz,count,w} of rockStepFlights)for(let i=0;i<count;i++){
        assert.ok(Math.hypot(p.x-x0-i*dx*.85,p.z-z0-i*dz*.85)>Math.hypot(.44,w*.5));
      }
    }
  }
});

test('a narrow plinth on the contact chart reserves its entire stone',()=>{
  const {x,z,width,depth:height}=courtBounds;
  const data=new Uint8Array(width*height*16*16);
  const slabs=[...summitCourses()];
  const target=slabs.find(p=>northCourt(p.x,p.z));
  const i=Math.floor((target.x-x)*16),j=Math.floor((target.z-z)*16);
  data[j*width*16+i]=255;
  const reserved=[...summitCourses({image:{width:width*16,height:height*16,data}})];
  assert.equal(reserved.length,slabs.length-1);
  assert.ok(!reserved.some(p=>p.x===target.x&&p.z===target.z));
});

test('dry ground keeps its plants and the processional way and steps stay open',()=>{
  const bare=seed(-104,-53);
  const seeds=[bare,seed(-78,-34),seed(-92,-32),seed(-53.777,-22.406)];
  assert.deepEqual(courtGrowth(seeds,ground,normal,open),[bare]);
  assert.deepEqual(courtGrowth(seeds,ground,normal,()=>true),[]);
});
