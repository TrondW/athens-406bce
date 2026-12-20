import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {planFleet} from '../tools/athens-fleet.mjs';

const row=(id,over={})=>({id,title:id,queue:'scene',priority:1,status:'ready',owner:null,reviewer:null,critic:'cinema',pending:[],issues:['Need field'],inputs:['tools/city-gate.mjs'],authors:[],...over});
const names=a=>a.map(r=>r.id);
test('first catalogue scene gets live priority; later scenes only disjoint evidence prep',()=>{
  const p=planFleet([row('scene-first'),row('scene-second'),row('scene-third')],{workers:2});
  assert.equal(p.firstOpenScene.id,'scene-first');assert.deepEqual(names(p.suggestions),['scene-first','scene-second']);
  assert.equal(p.suggestions[0].stage,'first-catalogue-preparation');assert.equal(p.suggestions[1].stage,'parallel-preparation-only');
  assert.match(p.suggestions[1].writeScope,/Unique evidence/);
});
test('native ready with pending shared prerequisite never suggested',()=>{
  const p=planFleet([row('scene-first'),row('arch/build',{queue:'archaeology',native:'done',status:'review',owner:'builder',issues:[],inputs:[]}),row('arch/review',{queue:'archaeology',native:'ready',pending:['arch/build'],inputs:[],issues:[]})]);
  assert.deepEqual(names(p.eligibleReviews),['arch/build']);assert.deepEqual(names(p.unclaimedWaitingOnPrerequisites),['arch/review']);assert.ok(!names(p.suggestions).includes('arch/review'));
});
test('active and review-waiting fleet owners consume lanes; blocked owners preserved not counted as running',()=>{
  const p=planFleet([row('scene-first',{status:'active',owner:'fleet-summit'}),row('scene-second',{status:'review',owner:'fleet-market'}),row('scene-third',{status:'blocked',owner:'fleet-grove'}),row('scene-fourth'),row('scene-fifth')],{workers:3});
  assert.equal(p.remainingWorkerBudget,1);assert.deepEqual(names(p.suggestions),['scene-fourth']);assert.deepEqual(names(p.fleetInFlight),['scene-first','scene-second']);assert.equal(p.firstOpenScene.id,'scene-first');
  assert.deepEqual(names(p.blocked),['scene-third']);
});
test('review eligibility preserves contributor exclusions and return blockers',()=>{
  const p=planFleet([row('scene-first',{status:'review',owner:'fleet-1',authors:['other','fleet-1']}),row('scene-second',{status:'review',owner:'fleet-2',reviewer:'judge'}),row('scene-third',{status:'review',owner:'fleet-3',pending:['scene-first']})]);
  assert.deepEqual(names(p.eligibleReviews),['scene-first']);assert.equal(p.eligibleReviews[0].purpose,'independent-return-or-verify-regression');assert.deepEqual(p.eligibleReviews[0].excludedHandles,['fleet-1','other']);
});
test('P0 unblocked project before scene; conflicting declared paths omitted from suggestions',()=>{
  const p=planFleet([row('scene-first'),row('urgent',{queue:'project',priority:0,issues:[],inputs:['a']}),row('later',{queue:'project',issues:[],inputs:['a']}),row('held',{queue:'project',owner:'existing',status:'changes',inputs:['b']}),row('conflict',{queue:'project',priority:0,issues:[],inputs:['b']}),row('independent',{queue:'archaeology',native:'ready',issues:[],inputs:['c'],priority:2})]);
  assert.deepEqual(names(p.suggestions),['urgent','scene-first','independent']);assert.deepEqual(p.eligibleNonSceneOwners.find(t=>t.id==='conflict').declaredSharedPaths,['b']);
});
test('stale and waiting are visible but not claimable; complete only all accepted',()=>{
  const p=planFleet([row('scene-first',{status:'accepted'}),row('stale-project',{queue:'project',status:'stale',owner:'old'}),row('waiting',{queue:'project',status:'waiting',pending:['stale-project']})]);
  assert.equal(p.complete,false);assert.equal(p.firstOpenScene,null);assert.deepEqual(names(p.stale),['stale-project']);assert.deepEqual(p.suggestions,[]);
  assert.equal(planFleet([row('scene-first',{status:'accepted'})]).complete,true);
});
test('blocked owners retain declared directory reservations without consuming a worker lane',()=>{
  const p=planFleet([row('held',{queue:'project',status:'blocked',owner:'fleet-old',inputs:['src/shared/']}),row('blocked-child',{queue:'project',priority:0,issues:[],inputs:['./src/shared/model.js']}),row('sibling',{queue:'project',priority:0,issues:[],inputs:['src/shared-other/model.js']}),row('scene-first')],{workers:3});
  assert.equal(p.remainingWorkerBudget,3);assert.deepEqual(names(p.suggestions),['sibling','scene-first']);
  assert.deepEqual(p.eligibleNonSceneOwners.find(t=>t.id==='blocked-child').declaredSharedPaths,['./src/shared/model.js']);
});
test('invalid snapshot, missing prerequisite, duplicate IDs, unsupported worker count fail closed',()=>{
  assert.throws(()=>planFleet([]),/No live task/);assert.throws(()=>planFleet([row('a'),row('a')]),/Invalid\/duplicate/);
  assert.throws(()=>planFleet([row('a',{pending:['missing']})]),/Missing prerequisite/);
  assert.throws(()=>planFleet([row('a')],{workers:6}),/1–5 workers/);
  assert.throws(()=>planFleet([row('a',{owner:42})]),/Invalid\/duplicate/);assert.throws(()=>planFleet([row('a',{inputs:[null]})]),/Invalid\/duplicate/);
});
test('critic regressions: unowned reviews, blank handles/paths, invalid priorities and pending acceptance rejected',()=>{
  for(const over of [{status:'review'},{status:'active'},{status:'blocked'},{status:'changes'},
    {status:'review',owner:'writer',reviewer:'writer'},{status:'review',owner:'writer',reviewer:'contributor',authors:['contributor']},
    {owner:' '},{reviewer:''},{authors:[' ']},{priority:-1},{priority:3},
    {status:'accepted',pending:['a']}])assert.throws(()=>planFleet([row('a',over)]),/Invalid\/duplicate/);
  assert.throws(()=>planFleet([row('a',{pending:['a']})]),/Self prerequisite/);
  assert.throws(()=>planFleet([row('a',{inputs:[' ']})]),/Invalid input path/);
  assert.throws(()=>planFleet([row('a',{inputs:['src/a\0b']})]),/Invalid input path/);
  assert.throws(()=>planFleet([row('a',{inputs:['../unrelated']})]),/outside checkout/);
});
test('absolute checkout path aliases conflict with normalized relative paths',()=>{
  const absolute=fileURLToPath(new URL('../src/shared/model.js',import.meta.url));
  const p=planFleet([row('held',{queue:'project',status:'blocked',owner:'other',inputs:['src/shared/']}),row('alias',{queue:'project',priority:0,issues:[],inputs:[absolute]}),row('scene-first')]);
  assert.deepEqual(names(p.suggestions),['scene-first']);assert.deepEqual(p.eligibleNonSceneOwners.find(t=>t.id==='alias').declaredSharedPaths,[absolute]);
});
