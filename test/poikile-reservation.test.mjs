import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quarterApproaches,quarterBases,reservesQuarters} from '../src/city/agora-quarters.js';
import {pipeEnds,rearPoint} from '../src/city/agora-layout.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';

const lane=quarterApproaches.find(r=>r.pts[0]===pipeEnds[0]&&r.pts.length===3);
const centre=-MONUMENTS_406BCE.stoa_poikile.D/2-.84;

test('the entire Poikile passage excludes walkers’ space from future parcels',()=>{
  for(const [x,z] of densifyPolyline(lane.pts,.1)){
    for(const r of [.42,2])assert.ok(reservesQuarters(x,z,.37,r,r));
  }
  for(const side of [-1,1]){
    const [x,z]=rearPoint(-8,centre+side*.83);
    assert.ok(reservesQuarters(x,z,0,.02,.02));
    assert.ok(!reservesQuarters(...rearPoint(-8,centre+side*1.05),0,.02,.02));
  }
});

test('the fitted rubble reserve includes both ends of both wall segments',()=>{
  const bases=quarterBases(()=>0).filter(b=>b.findId==='agora-poikile-rubble');
  assert.equal(bases.length,2);
  for(const b of bases)for(const sign of [-1,1]){
    const d=sign*b.halfW;
    assert.ok(reservesQuarters(b.cx+d*Math.cos(b.rotY),b.cz-d*Math.sin(b.rotY),b.rotY,.05,.05));
  }
});

test('the local reserve leaves the two neighboring home envelopes intact',()=>{
  for(const lot of [[-385.638,-568.749,.16486,5.081,5.87034],
    [-369.43922477275817,-562.0498937804979,5.418323893926765,4.667899637006223,5.144304829846137]]){
    assert.equal(reservesQuarters(...lot),false);
  }
});
