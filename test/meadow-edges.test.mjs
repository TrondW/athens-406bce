// The meadow must not end in a clean edge where the drawn soil leaves the survey, and
// the Eridanos below the Sacred Gate must lie under its meadow, not above it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
await loadAthensTerrain();
const {atticaGround}=await import('../src/world/attica-ground.js'),{grassGround}=await import('../src/plants/grass-ground.js');
const {brookBrow,brookLine,eridanosBed,walledTo}=await import('../src/world/eridanos-bed.js'),{brookStations}=await import('../src/world/eridanos-brook.js');

test('grass grows on wherever the drawn soil lies off the survey',()=>{
  const soil=(x,z)=>atticaGround(x,z,heightAt),lift=(x,z)=>atticaGround(x,z,soil)+.017;
  const sample=grassGround({soil,heightAt,walkableHeightAt:lift,vacant:()=>true});
  let off=0,grown=0;
  for(let x=-1160;x<=-1136;x+=2)for(let z=618;z<=644;z+=2){
    if(Math.abs(lift(x,z)-heightAt(x,z))<.07)continue;
    const out=[0,0,0,0];sample(x,z,out);off++;if(out[1]>.05)grown++;
  }
  assert.ok(off>30,'only '+off);assert.ok(grown>off*.8,grown+' of '+off);
  // What lies on the soil still keeps it away.
  const covered=grassGround({soil,heightAt,walkableHeightAt:(x,z)=>lift(x,z)+.3,vacant:()=>true}),out=[0,0,0,0];
  covered(-1150,630,out);assert.equal(out[1],0);
});

test('the brook is the lowest line: its banks stand no higher than the meadow beside them',()=>{
  for(const reach of ['upper','lower'])for(const s of brookStations(reach))if(!s.dry&&Math.abs(s.x)<1105&&(s.x>560||s.x<-810))for(const side of [-1,1]){
    const at=off=>atticaGround(s.x+s.nx*side*off,s.z+s.nz*side*off),brow=brookBrow(s,side),near=at(brow+.3),far=at(brow+2.5);
    assert.ok(near>s.level+.2,`water at the brim at ${s.x}`);
    assert.ok(far>near-.30,`a dyke at ${s.x},${s.z}: ${near-far}`);
  }
});
test('below the Sacred Gate the brook runs under its meadow and never uphill',()=>{
  const {stage}=eridanosBed();let last=Infinity;
  for(let x=walledTo-10;x>-1130;x-=5){
    const p=brookLine(x),y=stage(x);
    for(const q of [-6,6])assert.ok(heightAt(p.x+p.nx*q,p.z+p.nz*q)-y>.6,'at '+x);
    assert.ok(y<last);last=y;
  }
  for(const s of brookStations('lower'))if(!s.dry)assert.ok(s.level>atticaGround(s.x,s.z)-.02,'dry at '+s.x);
});
