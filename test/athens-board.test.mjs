import test from 'node:test';
import assert from 'node:assert/strict';
import {assemble, decide, definitions, desk, fileHash, read, roles} from '../tools/athens-board.mjs';
import {current} from '../tools/reconstruct.mjs';
import {locations} from '../tools/city-scenes.mjs';
import {needs} from './support/evidence.mjs';

const journal=desk+'events.json',charter=desk+'CRITICS.md';
const task = (id, fields={}) => ({
  id, title:id, queue:'project', priority:1, critic:'survey',
  criteria:'Check the ties against the plan.', inputs:[id+'.plan'], ...fields
});

// Each write is previewed and replayed with fresh files, as in a separate CLI invocation.
// No test claims a live task or edits an excavation, review, or local capture.
function fixture(...tasks) {
  const events=[], files=new Map();
  const fingerprint=path=>{
    if (files.get(path)===null) throw Error('File gone '+path);
    return files.get(path)??path;
  };
  const board=()=>assemble(structuredClone(tasks),events,fingerprint);
  const get=id=>board().find(t=>t.id===id);
  function act(id,action,who,proof=[],note='Compared the survey control points with the fitted wall.') {
    const at=new Date(Date.UTC(2026,11,17,0,events.length)).toISOString();
    events.push(decide(board(),id,action,who,note,proof,at));
    return get(id);
  }
  function submit(id) {
    act(id,'claim','builder');
    act(id,'submit','builder',[id+'.report']);
    act(id,'take','reader');
  }
  function approve(id) {
    submit(id);
    return act(id,'pass','reader',[id+'.review']);
  }
  return {events,files,board,get,act,submit,approve};
}

test('all current scenes and excavation stages have independent critic briefs',()=>{
  const archive=current();
  const rows=assemble(definitions(archive,[]),[]);
  const ids=queue=>rows.filter(r=>r.queue===queue).map(r=>r.id).sort();
  assert.deepEqual(ids('scene'),locations.map(s=>'scene-'+s.id).sort());
  assert.deepEqual(ids('archaeology'),archive.tasks.map(t=>t.key).sort());
  for (const row of rows) {
    assert.ok(roles.includes(row.critic)&&row.criteria.trim(),row.id);
    assert.notEqual(row.status,'accepted',row.id+' requires a separate decision');
  }
});

test('every critic role has its charter',needs(charter),()=>{
  const lines=read(charter).split('\n');
  for (const role of roles) assert.ok(lines.includes('## '+role),role);
});

test('exclusive ownership, recovery from blocks and contributor independence survive handoff',()=>{
  const {act}=fixture(task('wall'));
  act('wall','claim','first');
  assert.throws(()=>act('wall','claim','second'));
  assert.throws(()=>act('wall','block','second'));
  assert.equal(act('wall','block','first').status,'blocked');
  assert.throws(()=>act('wall','submit','first',['wall.report']));
  assert.equal(act('wall','resume','first').status,'active');
  assert.equal(act('wall','release','first').owner,null);
  act('wall','claim','second');
  assert.throws(()=>act('wall','submit','second'));
  act('wall','submit','second',['wall.report']);
  for (const author of ['first','second']) assert.throws(()=>act('wall','take',author));
  act('wall','take','third');
  assert.throws(()=>act('wall','take','fourth'));
  assert.throws(()=>act('wall','pass','fourth',['wall.review']));
  assert.throws(()=>act('wall','pass','third'));
  assert.equal(act('wall','recuse','third').reviewer,null);
  act('wall','take','fourth');
  assert.equal(act('wall','pass','fourth',['wall.review']).status,'accepted');
});

test('a live gate vetoes a pass and a later regression invalidates acceptance',()=>{
  const scene=task('gate',{queue:'scene',critic:'cinema',issues:['Missing motion']});
  const {get,act,submit}=fixture(scene);
  submit('gate');
  assert.throws(()=>act('gate','pass','reader',['walk.review']),/Missing motion/);
  assert.equal(act('gate','return','reader').status,'changes');
  scene.issues=[];
  act('gate','submit','builder',['walk.report']);
  act('gate','take','reader');
  assert.equal(act('gate','pass','reader',['walk.review']).status,'accepted');
  scene.issues.push('Obstructed doorway');
  assert.equal(get('gate').status,'stale');
  assert.throws(()=>act('gate','reopen','builder'));
  assert.equal(act('gate','reopen','reader').status,'changes');
});

test('changed submissions cannot pass and missing proof propagates to dependants',()=>{
  const {files,get,act,submit,approve}=fixture(task('wall'),task('road',{needs:['wall']}),
    task('city-verdict',{needs:['@all-other-tasks']}));
  assert.throws(()=>act('road','claim','builder'));
  submit('wall');
  files.set('wall.report','new revision');
  assert.throws(()=>act('wall','pass','reader',['wall.review']));
  act('wall','return','reader');
  act('wall','submit','builder',['wall.report']);
  act('wall','take','reader');
  act('wall','pass','reader',['wall.review']);
  approve('road');
  assert.equal(get('city-verdict').status,'ready');
  files.set('wall.review',null);
  assert.equal(get('wall').status,'stale');
  assert.equal(get('road').status,'stale');
  assert.equal(get('city-verdict').status,'waiting');
});

test('recorded decisions depend on source bytes, criteria and the critic assignment',()=>{
  const wall=task('wall');
  const {files,get,approve}=fixture(wall);
  approve('wall');
  for (const path of ['wall.plan','wall.report','wall.review',desk+'CRITICS.md']) {
    files.set(path,'replacement');
    assert.equal(get('wall').status,'stale',path);
    files.delete(path);
  }
  wall.critic='period';
  assert.equal(get('wall').status,'stale');
  wall.critic='survey';
  wall.criteria+=' Recheck the gate date.';
  assert.equal(get('wall').status,'stale');
});

test('native excavation stages retain their owner, stage dependencies and independent review',()=>{
  const excavation={queue:'archaeology',native:'done'};
  const build=task('site/build',{...excavation,owner:'mason'});
  const review=task('site/review',{...excavation,owner:'architect',authors:['mason'],needs:[build.id]});
  const {get,act}=fixture(build,review,task('site/date',{queue:'archaeology',native:'ready'}));
  assert.throws(()=>act('site/date','claim','mason'),/reconstruct/);
  assert.throws(()=>act('site/date','note','mason'),/reconstruct/);
  assert.equal(get(build.id).status,'review');
  for (const name of ['mason','architect']) assert.throws(()=>act(review.id,'take',name));
  act(review.id,'take','specialist');
  assert.throws(()=>act(review.id,'pass','specialist',['plan.review']));
  act(review.id,'return','specialist');
  act(build.id,'take','supervisor');
  act(build.id,'pass','supervisor',['build.review']);
  act(review.id,'submit','architect',['plan.report']);
  act(review.id,'take','specialist');
  assert.equal(act(review.id,'pass','specialist',['plan.review']).status,'accepted');
  build.native='stale';
  assert.equal(get(build.id).status,'stale');
  assert.equal(get(review.id).status,'stale');
});

test('reject malformed definitions and invalid journal edits on replay',()=>{
  for (const tasks of [
    [task('a'),task('a')],
    [task('a',{critic:'absent'})],
    [task('a',{needs:['lost']})],
    [task('a',{needs:['b']}),task('b',{needs:['a']})]
  ]) assert.throws(()=>assemble(tasks,[]));
  const {approve,events,board}=fixture(task('wall'));
  approve('wall');
  const pass=events.pop();
  for (const edit of [{id:'missing'},{who:'builder'},{who:['reader']},{proof:[]},{note:' '},{digest:'bad'},{at:'invalid'}]) {
    events.push({...pass,...edit});
    assert.throws(board);
    events.pop();
  }
  events.push({...pass,digest:'0'.repeat(64)});
  assert.equal(board()[0].status,'stale');
  events.pop();
  events.at(-1).digest='1'.repeat(64);
  assert.throws(board);
});

test('the city verdict includes new work when the same catalog is read again',()=>{
  const tasks=[task('city-verdict',{needs:['@all-other-tasks']}),task('wall')];
  const pending=()=>assemble(tasks,[])[0].pending;
  assert.deepEqual(pending(),['wall']);
  tasks.push(task('road'));
  assert.deepEqual(pending(),['wall','road']);
});

test('evidence files must be regular project files outside the generated board and journal',()=>{
  assert.match(fileHash('AGENTS.md'),/^[a-f0-9]{64}$/);
  for (const path of ['../AGENTS.md','docs/../AGENTS.md','docs/coordination',desk+'Board.html',
    desk+'events.json','.git/config','external_assets/mesh.bin']) assert.throws(()=>fileHash(path));
});

test('reclassification cannot create an invented dating verdict',()=>{
  assert.throws(()=>assemble([],[{id:'invented/date',action:'pass'}]),/Orphaned/);
});

test('changed native submission cannot inherit its old verdict or reviewer',()=>{
  const site=task('plot/plan',{queue:'archaeology',native:'done',owner:'field',revision:'first'});
  const {act,get}=fixture(site);
  act(site.id,'take','reader');
  act(site.id,'pass','reader',['plan.review']);
  site.owner='reader';
  site.revision='second';
  assert.equal(get(site.id).status,'review');
  assert.equal(get(site.id).reviewer,null);
  assert.throws(()=>act(site.id,'take','reader'));
  assert.equal(act(site.id,'take','fresh').reviewer,'fresh');
});

test('the shared journal replays against current sources and every submitted task resolves',needs(journal),()=>{
  const rows=assemble(definitions(),JSON.parse(read(journal)));
  for(const item of rows) {
    for (const location of [...item.inputs,...item.references??[]]) assert.ok(fileHash(location));
    if(item.status==='accepted') {
      assert.ok(item.owner&&item.reviewer&&item.reviewer!==item.owner&&item.proof.length);
      assert.deepEqual(item.pending,[]);
      assert.deepEqual(item.issues,[]);
    }
  }
});

test('coordinator direction is separate from work, critic and activity records',()=>{
  const {act,get,submit}=fixture(task('gate'),task('plot/date',{queue:'archaeology',native:'blocked',owner:'field'}));
  submit('gate');
  const before=get('gate');
  assert.throws(()=>act('gate','direct','builder'));
  const after=act('gate','direct','director',[],'Check the uphill return.');
  assert.equal(after.direction.note,'Check the uphill return.');
  for(const key of ['owner','reviewer','note','updated','critic','status','digest']) assert.equal(after[key],before[key]);
  assert.throws(()=>act('gate','pass','director',['gate.review']));
  assert.equal(act('gate','clear','director').direction,null);
  assert.equal(act('plot/date','direct','director').status,'blocked');
  assert.equal(get('plot/date').owner,'field');
});

test('named contributors cannot take an independent review',()=>{
  const {act}=fixture(task('gate',{authors:['specialist']}));
  act('gate','claim','builder');
  act('gate','submit','builder',['gate.report']);
  assert.throws(()=>act('gate','take','specialist'));
});

test('dated milestones retain only independently reviewed history after reclassification',needs(journal,desk+'ALLEY31.md'),()=>{
  const id='agora-ne-alley/date',site=id.split('/')[0];
  const events=JSON.parse(read(journal)).filter(e=>e.id===id);
  const archive=current();
  archive.tasks=archive.tasks.filter(t=>t.key!==id);
  for(const fit of ['compatible','excluded']){
    archive.finds.find(f=>f.id===site).fit=fit;
    const defs=definitions(archive,events).filter(t=>t.archived);
    assert.deepEqual(defs.map(t=>t.id),[id]);
    const rows=assemble(defs,events);
    assert.equal(rows[0].status,'accepted');
    assert.equal(rows[0].reviewer,events.findLast(e=>e.action==='pass').who);
    assert.throws(()=>assemble(defs,events.filter(e=>e.action!=='pass')),/Unresolved/);
    assert.throws(()=>decide(rows,id,'reopen','reviewer','New evidence'),/Restore/);
    assert.equal(assemble(defs,events,path=>path.endsWith('ALLEY31.md')?'altered':fileHash(path))[0].status,'stale');
    assert.equal(assemble(defs,events,()=>{throw Error('gone')})[0].status,'stale');
  }
});
