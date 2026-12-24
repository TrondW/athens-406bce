import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {quarterApproaches,quarterPlans,quarterPoint} from '../src/city/agora-layout.js';
import {drawApproaches,originX,originZ,planSpan,planSide} from '../src/city/house-approaches.js';
import {districtStreets,stoaFrame} from '../src/city/district-streets.js';
import {distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {openDrain} from '../src/world/agora-drain.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import entries from '../data/survey/agora.json' with {type:'json'};
import roads from '../data/survey/roads.json' with {type:'json'};

const street=quarterApproaches[7],door=quarterApproaches[9];
const south=districtStreets.find(r=>r.id==='south_road');
const mikion=quarterPlans.find(r=>r.id==='agora-mikion');
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const drain=p=>distToPolylineWithTangent(...p,openDrain.pts).dist;
const fitted=entries.find(f=>f.id==='agora-piraeus');
const control=roads.find(f=>f.id==='roads-f085');

test('Piraeus access stays clear of the Great Drain and the South Road retains the 13 m frontage',()=>{
  assert.deepEqual(fitted.geometry.slice(-street.pts.length),street.pts);
  assert.deepEqual(street.pts[0],districtStreets.find(r=>r.id==='peiraic_street').pts.at(-1));
  assert.deepEqual(street.pts[1],door.pts[0]);
  assert.ok(distance(door.pts.at(-1),quarterPoint(mikion,...mikion.front))<1);
  assert.deepEqual(south.pts[0],[-388,-284]);
  for(const [i,u] of [-45,-22.5,2.5,38].entries())assert.deepEqual(south.pts[i+2],stoaFrame(u,13));
  // The last stretch runs on to the Way, which has moved east.
  assert.ok(control.geometry.every((p,i)=>distance(p,south.pts[i])<.01));
  assert.ok(Math.min(...street.pts.map(drain))>4.25);
  assert.ok(Math.min(...door.pts.map(drain))>12.63);
  assert.ok(drain(south.pts[0])>9.7);
  // Nothing of the later branch to the south-west is shown.
  assert.ok(openDrain.pts.every(p=>p[1]<=-366));
});

test('production wear brush leaves both former crossings and the coping clean',()=>{
  const size=planSide,scale=size/planSpan;
  const buffer=new Uint8Array(size*size*2);
  drawApproaches(buffer,size,planSpan,originX,originZ,[],[],[],[...districtStreets,...quarterApproaches]);
  function wear(x,z){
    const i=Math.floor((x-originX)*scale),j=Math.floor((z-originZ)*scale);
    return buffer[2*(j*size+i)+1];
  }
  assert.equal(wear(-398.555,-290.220),0);
  assert.equal(wear(-397.901,-284.659),0);
  for(let z=-296;z<=-270;z+=.1)for(let d=-1.56;d<=1.56;d+=.1){
    const x=-395+(z+260)*10/85;
    assert.equal(wear(x+d,z),0,'wear on coping at '+[x+d,z]);
  }
  for(const r of [street,door])for(const p of densifyPolyline(r.pts,.1))assert.ok(wear(...p)>0,String(p));
});

test('walking probes clear both approaches in either direction without a bridge or new house opening',async()=>{
  const {world}=await prepareWorld();
  for(const road of [street,door])for(const pts of [road.pts,road.pts.toReversed()]){
    let prev;
    for(const p of densifyPolyline(pts,.05)){
      const y=atticaGround(...p),hit=world.resolveCapsule(...p,y,.52,1.72);
      assert.equal(hit.hitCount,0,[...p,hit.hitTag].join(' '));
      assert.ok(drain(p)>1.56+road.width*.842);
      if(prev)assert.ok(Math.abs(y-prev.y)<=distance(p,prev.p)*.1+.00001);
      prev={p,y};
    }
  }
});
