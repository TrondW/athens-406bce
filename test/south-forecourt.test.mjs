import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAcropolisPavingTerraces} from '../src/world/athens_acropolis_detail.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {summitLocal} from '../src/world/parthenon-axis.js';
import {southCourses,southMargins} from '../src/world/south-forecourt.js';
import {smallerDedications,summitFixtures} from '../src/world/summit-votives.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const ground=slopeSurface();
const slabs=[...southCourses()];

test('the south walks follow the visible grade and keep the Parthenon and both flights clear',()=>{
  const acropolis=offlineMonument(()=>buildAcropolisPavingTerraces(null));
  const floor=buildAthensCrowds(null,{acropolis},{people:false}).walkableHeightAt;
  const flags=acropolis.getObjectByName('acropolis:panathenaic-flagstones');
  const m=new Matrix4(),p=new Vector3();
  let count=0;
  for(let i=0;i<flags.count;i++){
    flags.getMatrixAt(i,m);
    if(!slabs.some(s=>Math.hypot(s.x-m.elements[12],s.z-m.elements[14])<.001))continue;
    count++;
    for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
      p.set(u,.39,v).applyMatrix4(m);
      const rise=p.y-ground(p.x,p.z);
      assert.ok(rise>.035&&rise<.075);
      assert.ok(summitLocal(p.x,p.z)[0]<-18);
      if(!u&&!v){
        // The pedestrian sampling disc adds a small uphill allowance.
        assert.ok(Math.abs(floor(p.x,p.z,'wheel')-p.y)<.0001);
        assert.ok(Math.abs(floor(p.x,p.z)-p.y)<.008);
      }
    }
  }
  assert.equal(count,slabs.length);
  assert.ok(count>200);
});

test('exposed rock and dry growth stay on the earth outside both walks',()=>{
  const {rocks,oats}=southMargins(ground);
  const up=new Vector3(0,1,0),p=new Vector3();
  assert.ok(rocks.length>=15&&oats.length>=40);
  for(const s of [...rocks,...oats]){
    assert.ok(s.y<=ground(s.x,s.z));
    const radius=rocks.includes(s) ? .8*s.sx : s.sx;
    for(const {x,z,width,depth,yaw} of slabs){
      p.set(s.x-x,0,s.z-z).applyAxisAngle(up,-yaw);
      const dx=Math.max(0,Math.abs(p.x)-width*.5);
      const dz=Math.max(0,Math.abs(p.z)-depth*.5);
      assert.ok(Math.hypot(dx,dz)>radius);
    }
  }
});

test('the southern offerings stand on open earth between the walks with room to pass',()=>{
  const south=[...summitFixtures(),...smallerDedications()].filter(({pos})=>pos[1]>25);
  assert.equal(south.length,9);
  const {rocks}=southMargins(ground);
  const up=new Vector3(0,1,0),p=new Vector3();
  for(const {pos:[x,z],halfW,halfD,radius=Math.hypot(halfW,halfD)} of south){
    for(const s of slabs){
      p.set(x-s.x,0,z-s.z).applyAxisAngle(up,-s.yaw);
      const dx=Math.max(0,Math.abs(p.x)-s.width*.5);
      const dz=Math.max(0,Math.abs(p.z)-s.depth*.5);
      assert.ok(Math.hypot(dx,dz)>radius+.48);
    }
    for(const rock of rocks){
      assert.ok(Math.hypot(rock.x-x,rock.z-z)>radius+.8*rock.sx);
    }
  }
});
