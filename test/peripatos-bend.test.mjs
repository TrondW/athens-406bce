import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {CART_ROUTES,HALF_TRACK} from '../src/city/cart-routes.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {cartPath,cartPose,sampleRoadAt} from '../src/living/cart-motion.js';
import {evidence,record,snapshot} from './support/evidence.mjs';

test('the Peripatos axle follows a tangent bend without moving the underlying road',()=>{
  let count=0;
  for(const {roadId,lane} of CART_ROUTES){
    const road=ANCIENT_ROADS.find(r=>r.id===roadId);
    const pre=cartPath(road);
    assert.equal(!!pre.passingBend,roadId==='peripatos');
    if(!pre.passingBend)continue;
    count++;
    const {b,span}=pre.passingBend;
    assert.deepEqual([b.x,b.z,span],[-75,165,5]);
    const origin=sampleRoadAt(pre,b.start/pre.total);
    assert.ok(Math.hypot(origin.x+75,origin.z-165)<1e-8);
    for(const dir of [1,-1]){
      let last;
      for(let j=-600;j<=600;j++){
        const u=(b.start+j/100)/pre.total;
        const p=cartPose({pre,lane,dir,u,turn:0});
        assert.ok(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-10);
        if(Math.abs(j)>=500){
          const q=sampleRoadAt(pre,u);
          assert.ok(Math.hypot(p.x-q.x+lane*q.tz,p.z-q.z-lane*q.tx)<1e-9);
          assert.ok(Math.hypot(p.tx-q.tx*dir,p.tz-q.tz*dir)<1e-9);
        }
        if(last){
          const dx=p.x-last.x,dz=p.z-last.z;
          assert.ok(Math.hypot(dx,dz)<.0101);
          assert.ok(Math.hypot(p.tx-last.tx,p.tz-last.tz)<.00034);
          assert.ok(Math.abs(dx*(p.tz+last.tz)-dz*(p.tx+last.tx))<1e-9);
        }
        for(const side of [-HALF_TRACK,HALF_TRACK]){
          const d=distToPolylineWithTangent(p.x+side*p.tz,p.z-side*p.tx,road.pts);
          assert.ok(d.dist<road.width/2-.18);
        }
        last=p;
      }
    }
  }
  assert.equal(count,1);
  // Other routes in the same file have moved since the trials below. This one has not.
  assert.deepEqual(CART_ROUTES.find(r=>r.roadId==='peripatos'),{roadId:'peripatos',u0:.63844461,dir:1,speed:1.25,lane:.8});
});

const [bend,phases,herm,walk,returns]=['peripatos-bend','peripatos-bend-phases','house-reader-herm-20261218',
  'peripatos-bend-walk','peripatos-returns-20261218'].map(name=>evidence(name+'.json'));
const study=record(bend),tool=evidence('peripatos-bend.mjs');
const dated=snapshot({made:'18 December',tool,sources:()=>Object.fromEntries(
  ['src/living/cart-motion.js','src/living/living_traffic.js','tools/pedestrian-line.mjs',tool].map(f=>[f,study.inputs[f]]))},
  bend,phases,herm,walk,returns);
test('braking, passage and restart under the same 108 approaches as the returned revision',dated,()=>{
  const prior=record(herm).trials.filter(t=>t.which[1]==='after');
  const replay=record(phases).trials.filter(t=>t.which[1]==='after');
  const key=t=>[t.group??t.which[0],t.dir,t.hz,t.reach,t.radius,t.offset];
  assert.equal(prior.length,108);
  assert.equal(prior.filter(t=>t.clean).length,30);
  assert.deepEqual(replay.map(key),prior.map(key));
  assert.deepEqual(study.trials.map(key),prior.map(key));
  assert.equal(study.trials.filter(t=>t.extra).length,12);
  for(const [i,t] of study.trials.entries()){
    assert.ok(replay[i].clean&&t.clean&&t.clear&&t.stopped>0);
    assert.ok(t.resume>=2&&t.extra/t.hz<=3.3);
    assert.ok(t.gap>.06&&t.herm>.17);
  }
  const q=study.survey;
  assert.equal(q.poses,1282);
  assert.equal(q.rims,2*q.poses);
  assert.ok(q.low>-.01&&q.high<.01&&q.step<.03);
  assert.ok(q.shoulder>.18&&q.boxEdge>.12&&q.staticGap>1.2);
  assert.deepEqual(record(walk).trials,record(returns).trials);
});
