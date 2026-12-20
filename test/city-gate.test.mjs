import {test} from 'node:test';
import assert from 'node:assert/strict';
import {criteria,decision,technicalIssues} from '../tools/city-gate.mjs';
import {itinerary,selectLocation} from '../tools/city-scenes.mjs';

const scene=selectLocation('market');
const archive=round=>{
  const move={displacement:3,rotation:1.4,fps:45,p95:33,worst:50};
  return {scene:'market',visible:true,round,width:1440,height:810,backend:'WebGPU',errors:[],failedResources:[],
    frames:scene.views.map(v=>({id:v.id,post:true,hour:round==='morning'?9:15.25,frames:90,ms:2000,p95:33,worst:50})),
    walk:{entered:true,returned:true,footsteps:[1,2],approach:move,retreat:move,turn:move}};
};
test('a still image or high frame rate alone cannot close a location',()=>{
  const review={passes:['first','second'].map(round=>({round,consoleClean:true,checkedInMotion:true})),contrast:'morning'};
  assert.ok(decision(scene,review,archive).length);
  for(const pass of review.passes)for(const k of criteria)pass[k]={score:9,note:'test note'};
  assert.deepEqual(decision(scene,review,archive),[]);
  review.passes[0].lighting.score=8;
  assert.ok(decision(scene,review,archive).some(m=>m.includes('lighting')));
  review.passes[0].lighting.score=9;
  review.contrast='third';
  assert.ok(decision(scene,review,archive).length);
  review.contrast='../bad';
  assert.ok(decision(scene,review,()=>assert.fail('invalid name read')).length);
});
test('the 100 ms limit uses the measured interval without rounding it down',()=>{
  const run=archive('first');
  run.frames[0].worst=100;
  assert.deepEqual(technicalIssues(scene,run),[]);
  run.frames[0].worst=100.09999999997672;
  assert.deepEqual(technicalIssues(scene,run),['opening hitch 100.1 ms']);
  run.frames[0].worst=100.02;
  assert.deepEqual(technicalIssues(scene,run),['opening hitch 100+ ms']);
});

test('a scout is never accepted as a performance benchmark',()=>{
  const r=archive('visual');
  assert.deepEqual(technicalIssues(scene,r),[]);
  r.scout=true;
  assert.match(technicalIssues(scene,r)[0],/Visual survey only/);
});

test('reject missing assets, a slow view, missed steps and a stalled turn',()=>{
  const r=archive('first');
  assert.deepEqual(technicalIssues(scene,r),[]);
  r.failedResources.push([404,'missing']);
  r.frames[0].frames=57;
  r.walk.turn={...r.walk.turn,worst:350};
  r.walk.footsteps=[];
  assert.equal(technicalIssues(scene,r).length,4);
});
test('detect a backgrounded capture, a camera pause and invalid frame data',()=>{
  const r=archive('street');
  r.visible=false;
  r.frames[0].worst=117;
  assert.equal(technicalIssues(scene,r).length,2);
  r.frames={};
  assert.ok(technicalIssues(scene,r).includes('Incomplete camera set'));
});
test('both residents must respond and the street camera must be restored',()=>{
  const location=selectLocation('copyist');
  const r=archive('actors');
  r.scene=location.id;
  r.frames=location.views.map(v=>({...r.frames[0],id:v.id}));
  const talk=id=>({id,found:true,focused:true,restored:true});
  const leg={displacement:5,fps:35,p95:50,worst:51,inputLost:false};
  r.visit={damon:talk('damon'),myrto:talk('myrto'),outbound:leg,inbound:leg,footsteps:[1,2,3,4]};
  assert.deepEqual(technicalIssues(location,r),[]);
  r.visit.myrto.restored=false;
  assert.deepEqual(technicalIssues(location,r),['Check conversation with myrto']);
});

test('targeted repeats keep the city order and record each stop once',()=>{
  const route=itinerary('market','tripods',['theatre','odeion']);
  assert.deepEqual(route.map(s=>s.id),['market','copyist','grove','tripods','theatre','odeion']);
  for(const extra of [['market'],['theatre','copyist'],['odeion','odeion'],['unknown']])
    assert.throws(()=>itinerary('market','tripods',extra));
});

import {matchesCamera,compareSurvey} from '../tools/city-match.mjs';
test('camera comparisons exclude reframing, new lighting and still studies',()=>{
  const a={eye:[0,1.63,0],direction:[0,1,0,0],hour:9,fov:55};
  assert.ok(matchesCamera(a,{...a,direction:[0,-1,0,0]}));
  assert.ok(matchesCamera(a,{...a,renderScale:1}));
  assert.ok(!matchesCamera(a,{...a,renderScale:.79}));
  for(const change of [{hour:9.5},{eye:[.09,1.63,0]},{direction:[1,0,0,0]},{fov:62},{direction:[]}]){
    assert.ok(!matchesCamera(a,{...a,...change}));
  }
  const before={fps:35,triangles:100,same:true};
  const r=compareSurvey([{views:[{fps:20,triangles:50,before},{fps:24,triangles:80,before},
    {fps:null,before},{fps:64,before:{...before,same:false}}]}]);
  assert.equal(r.pairs,3);
  assert.equal(r.matched,2);
  assert.equal(r.newFps,22);
  assert.equal(r.reduction,35);
});
