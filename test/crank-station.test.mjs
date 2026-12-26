import './support/old-plan.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';

// This file held six walking trials beside a bent crank (R-0039, 18 December
// 2026). The crank was centuries too late and is gone; the record stays in
// docs/coordination/CRANK-STATION.md.
test('the windlass in the water court is turned by handspikes, with no crank',async()=>{
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),{arch}=layout.lots.find(l=>l.id==='lot-2311-1601');
  const p=layout.archetypes[arch].wood.attributes.position,axle=2.38,z=2.25;
  const quarters=new Set();let reach=0,tip=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)-axle,v=p.getZ(i)-z,r=Math.hypot(y,v);
    if(x<3.0||x>3.4||r>.42)continue;
    tip=Math.max(tip,x);
    if(r>.30){quarters.add((y>0)+2*(v>0));reach=Math.max(reach,r)}
  }
  assert.equal(quarters.size,4,'a spike in every quarter');
  assert.ok(reach<.37&&tip<3.12,'nothing stands out past the axle '+[reach,tip]);
});
