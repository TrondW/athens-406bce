import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {evidence,needs,record} from './support/evidence.mjs';

test('merchant upper floors keep their reservation while a walker can face either closed door',async()=>{
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),arch=layout.archetypes[7];
  function face(geo,x,y){
    const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
    return new Raycaster(new Vector3(x,y,9),new Vector3(0,0,-1)).intersectObject(mesh,false)[0].point.z;
  }
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} differs from ${b}`);
  for(const x of [-1.63,1.63]){
    near(face(arch.wall,x,1.6),5.1);
    near(face(arch.wood,x,1.6),5.215);
    near(face(arch.wall,x,5.3),6.15);
  }
  const start=layout.placements.slice(0,7).reduce((n,group)=>n+group.length,0);
  assert.ok(layout.placements[7].length>0);
  for(const [i,p] of layout.placements[7].entries()){
    const full=layout.houseColliders[start+i],{collisionParts,...original}=full;
    assert.equal(collisionParts.length,2);
    const [low,high]=collisionParts;
    const s=Math.sin(p.rotY),c=Math.cos(p.rotY);
    const front=b=>(b.cx-p.x)*s+(b.cz-p.z)*c+b.halfD;
    near(front(full),6.15*p.scaleZ);
    near(front(high),front(full));
    near(front(low),5.32*p.scaleZ);
    near(front(low)-2*low.halfD,-5.85*p.scaleZ);
    near(low.halfW,full.halfW);
    near(high.minY,p.y+2.6*p.scaleY);
    const actual=new AthensCollisionWorld(),before=new AthensCollisionWorld();
    actual.populateNeighborhoodHouses([full]);
    before.populateNeighborhoodHouses([original]);
    for(const side of [-1,1]){
      const x=side*1.63*p.scaleX;
      const blocked=(world,z,y=.72)=>world.resolveCapsule(p.x+c*x+s*z,p.z-s*x+c*z,p.y+y*p.scaleY,.42,1.72).hitCount;
      const stance=5.1*p.scaleZ+.80;
      assert.ok(blocked(before,stance));
      assert.equal(blocked(actual,stance),0);
      assert.ok(blocked(actual,5.1*p.scaleZ+.18),'cannot enter the closed leaf');
      assert.ok(blocked(actual,stance,4.5),'must hit projecting storey');
      assert.ok(blocked(actual,-5.85*p.scaleZ-.2),'rear remains closed');
    }
  }
});

const study=evidence('service-alternatives.json'),report='docs/coordination/SERVICE-ALTERNATIVES.md';
test('the three textile providers contribute to the same craft count',needs(study,report),()=>{
  const crafts=record(study).groups[4];
  const totals={};
  for(const {role,starts} of crafts.destinations)totals[role]=(totals[role]??0)+starts;
  assert.deepEqual(totals,{textiles:56,leather:4,smith:2});
  assert.ok(readFileSync(new URL('../'+report,import.meta.url),'utf8').includes(totals.textiles+' of '+crafts.starts+' changes'));
});
