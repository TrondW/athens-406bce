import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fieldStubble} from '../src/world/field-stubble.js';
import {grassGround} from '../src/plants/grass-ground.js';
import {PORT_FEATURES} from '../src/geo/port-layout.js';
import {sacredWayExtension} from '../src/city/survey-fortifications.js';

// Flat, vacant terrain isolates the final instance filter from the worker,
// the shingle height test and the planting exclusion index.
// The stubble thins its clumps by their turn, so offer several at one root.
function stubble(x,z){
  const grass=fieldStubble(()=>2,()=>true);
  const mesh=grass.plant([.1,1.3,2.7,3.9,5.2,.4].flatMap(yaw=>[x,z,1,1,yaw,.2,.3,.1]),{x,z,key:'outer-treads'});
  const count=mesh?.count??0;
  mesh?.dispose();
  grass.dispose();
  return count;
}
// The living sward covers the same ground and must keep off the same treads.
const flat=()=>2,sample=grassGround({soil:flat,heightAt:flat,walkableHeightAt:flat,vacant:()=>true});
function sward(x,z){const out=[0,0,0,0];sample(x,z,out);return out[1]}
const planted=(x,z)=>stubble(x,z)+sward(x,z);
function grows(x,z,what){assert.ok(stubble(x,z)>0,'no stubble '+what);assert.ok(sward(x,z)>0,'no sward '+what)}

test('clay platform and adjacent beach retain distinct root coverage',()=>{
  const f=PORT_FEATURES.find(p=>p.id==='phaleron-delta');
  const [[x,z],[a,b]]=f.pts;
  const check=(u,v,ask=planted)=>ask((x+a)/2+u*Math.cos(f.yaw)+v*Math.sin(f.yaw),
    (z+b)/2-u*Math.sin(f.yaw)+v*Math.cos(f.yaw),'beside the platform');
  for(const u of [-6.99,0,6.99])for(const v of [-5.99,0,5.99])assert.equal(check(u,v),0);
  check(8,0,grows);check(0,-7,grows);
});

test('Eleonas stubble stays clear of the tread and returns beside the taper',()=>{
  const {pts}=sacredWayExtension;
  for(const p of pts)assert.equal(planted(...p),0);
  const [[x,z],[a,b]]=pts,len=Math.hypot(a-x,b-z);
  grows(x+1.5*(z-b)/len,z+1.5*(a-x)/len,'beside the taper');
  const [u,v]=pts.at(-1);
  assert.equal(planted(u,v+2),0);
  grows(u,v+5,'beyond the bend');
});
