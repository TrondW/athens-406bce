// A shared index over the live registers. Never change an excavation claim or a scene score here.
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, realpathSync, statSync} from 'node:fs';
import {relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {locations} from './city-scenes.mjs';
import {locationProblems} from './city-gate.mjs';
import {briefs, current} from './reconstruct.mjs';

export const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
export const desk = 'docs/coordination/';
export const read = path => readFileSync(resolve(root, path), 'utf8');
export const json = path => JSON.parse(read(path));
export function requireThat(ok, why) { if (!ok) throw Error(why); }
const filled = value => typeof value === 'string' && value.trim();
const hash = value => createHash('sha256').update(value).digest('hex');
const digest = value => hash(JSON.stringify(value));
const idPattern = /^[a-z0-9][a-z0-9-]*(?:\/[a-z]+)?$/;
export const roles = ['period','survey','construction','neighbourhood','botany','rendering',
  'performance','experience','cinema','stewardship'];
const stageRole = {date:'period', locate:'survey', plan:'construction', build:'neighbourhood', review:'period'};
export const actions = ['claim','note','block','resume','release','submit','take','recuse','pass','return','reopen','direct','clear'];

export function fileHash(path) {
  requireThat(['.gitignore','.github/copilot-instructions.md'].includes(path) || filled(path) && !path.startsWith('.') && !path.includes('\\') &&
    !/^(?:\.git|node_modules|external_assets)\/|(?:^|\/)\./.test(path) &&
    ![desk+'events.json',desk+'Board.html'].includes(path), 'Invalid evidence path '+path);
  const file = resolve(root, path);
  requireThat(relative(root, file) === path && realpathSync(file) === file && statSync(file).isFile(),
    'Expected a regular, repository-relative file '+path);
  return hash(readFileSync(file));
}

// The decision journal is kept beside the repository; a fresh copy has none.
const recorded=()=>{try{return json(desk+'events.json')}catch(e){if(e.code==='ENOENT')return [];throw e}};
export function definitions(archive=current(),events=recorded()) {
  const tasks = json(desk+'tasks.json').map(t=>({...t,queue:'project'}));
  const cues = json('docs/city-notes.json');
  for (const scene of locations) {
    const path = 'docs/scene-reviews/'+scene.id+'.json';
    let issues;
    try { issues = locationProblems(scene); }
    catch (error) { issues = ['Unreadable review evidence · '+error.message]; }
    tasks.push({queue:'scene',id:'scene-'+scene.id,title:scene.title,priority:1,critic:'cinema',
      criteria:[cues[scene.id], 'Inspect '+scene.views.map(v=>v.id).join(', ')+
        '. Apply the complete 406 BCE history, timing, two visual passes, contrast, motion and adjacent-walk checks.'].join(' '),
      inputs:[path,'tools/city-gate.mjs','tools/city-scenes.mjs','tools/city-views.mjs'],
      issues, revision:digest([scene,cues[scene.id]])});
  }
  const finds = new Map(archive.finds.map(f=>[f.id,f]));
  const native = new Map(archive.tasks.map(t=>[t.key,t]));
  const volumes = new Map();
  for (const file of readdirSync(resolve(root,'data/archaeology'))) {
    if (file.endsWith('.json')&&file!=='work.json')
      for (const f of json('data/archaeology/'+file).finds) volumes.set(f.id,file);
  }
  // A reclassified site loses its native dating task. Keep the signed decision
  // addressable from old timeline posts without inventing legacy approvals.
  const work=json('data/archaeology/work.json');
  const retained=[];
  for(const key of new Set(events.map(e=>e.id))) {
    if(!key.endsWith('/date')||native.has(key)) continue;
    const id=key.split('/')[0], entry=work[key];
    requireThat(finds.has(id)&&entry?.status==='done','Orphaned decision '+key);
    retained.push({id,key,entry,stage:'date',needs:[],status:'done',digest:entry.digest,archived:true});
  }
  for (const t of [...archive.tasks,...retained]) {
    const f = finds.get(t.id), entry = t.entry;
    const needs=t.stage==='locate'&&retained.some(d=>d.id===t.id)?[...t.needs,t.id+'/date']:t.needs;
    const builder = native.get(t.id+'/build')?.entry?.owner;
    const issues = [];
    if(t.status==='stale') issues.push('New source or dependency. Recheck this stage in tools/reconstruct.mjs.');
    if (t.stage==='review' && builder && entry?.owner?.toLowerCase()===builder.toLowerCase())
      issues.push('The builder cannot conduct the excavation review');
    tasks.push({queue:'archaeology',id:t.key,title:f.name+' · '+t.stage,priority:t.stage==='review'?1:2,
      ...(t.archived?{archived:true}:{}),critic:stageRole[t.stage],needs,criteria:briefs[t.stage]+' '+f.locator+' · '+f.limits,
      inputs:entry?.file?[entry.file]:[],issues, native:t.status,
      references:['data/archaeology/'+volumes.get(t.id),'data/survey/'+volumes.get(t.id)],
      owner:entry?.owner??null,note:entry?.note??'',revision:digest([t.digest,entry]),
      authors:t.stage==='review'&&builder?[builder]:[]});
  }
  return tasks;
}

function validate(tasks) {
  const ids = new Set();
  for (const t of tasks) {
    requireThat(filled(t.id)&&idPattern.test(t.id)&&!ids.has(t.id),'Invalid or duplicate task '+t.id);
    ids.add(t.id);
    requireThat(roles.includes(t.critic)&&filled(t.title)&&filled(t.criteria)&&[0,1,2].includes(t.priority)
      && Array.isArray(t.authors??[])&&(t.authors??[]).every(filled)
      && Array.isArray(t.inputs)&&t.inputs.every(filled)&&(t.queue!=='project'||t.inputs.length)
      && Array.isArray(t.needs??[]),'Incomplete task or unknown critic '+t.id);
  }
  for (const t of tasks) {
    if (t.needs?.includes('@all-other-tasks')) {
      requireThat(t.id==='city-verdict'&&t.needs.length===1,'Invalid aggregate '+t.id);
      t.needs=[...ids].filter(id=>id!==t.id);
    }
    for (const id of t.needs??[]) requireThat(ids.has(id),'Missing dependency '+id+' for '+t.id);
  }
}

// The actor is a stable agent handle. Authority is recorded, not authenticated.
const handle = name=>name.trim().toLowerCase().replace(/\s+/g,'-');
const same = (a,b) => !!a && !!b && handle(a)===handle(b);
export function transition(row, event, replay=false) {
  const {action,who,note,at,proof} = event;
  const ok = (condition,reason)=> requireThat(condition,row.id+' · '+action+' · '+reason);
  ok(actions.includes(action)&&event.id===row.id && typeof who==='string' && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(who) &&
    filled(note) && filled(at) && Number.isFinite(Date.parse(at)), 'Supply an action, lowercase handle, timestamp and explanatory note');
  if (action==='direct'||action==='clear') {
    ok(who==='director','only the coordinator may post or withdraw direction');
    if(action==='clear') ok(row.direction,'no outstanding direction');
    row.direction=action==='direct'?{who,note,at}:null;
    return;
  }
  const native = row.queue==='archaeology';
  ok(!native||row.native==='done','use tools/reconstruct.mjs for unfinished excavation work');
  const owner = same(row.owner,who), reviewer = same(row.reviewer,who);
  const independent = !owner && !row.authors.some(a=>same(a,who));
  const state = (...allowed)=>ok(allowed.includes(row.status),'cannot proceed from '+row.status);
  const worker = ()=>ok(owner,'only the current owner may do this');
  const judge = ()=>ok(reviewer && independent,'requires the assigned independent critic');
  if (native && ['claim','block','resume','release'].includes(action))
    throw Error('Use tools/reconstruct.mjs for excavation ownership and blocking');
  switch(action) {
    case 'claim':
      state('ready');
      row.owner=who;
      row.authors.push(who);
      row.status='active';
      break;
    case 'note':
      ok(owner||reviewer,'only the owner or assigned critic can post progress');
      break;
    case 'block':
      state('active','changes'); worker();
      row.status='blocked';
      break;
    case 'resume':
      state('blocked'); worker();
      row.status='active';
      break;
    case 'release':
      state('active','changes','blocked'); worker();
      row.status='ready'; row.owner=null;
      break;
    case 'submit':
      state('active','changes'); worker();
      ok(!native||row.native==='done','finish the native excavation stage first');
      ok(Array.isArray(proof)&&proof.length>0&&proof.every(filled),'supply evidence paths');
      row.proof=proof;
      row.status='review'; row.reviewer=null;
      break;
    case 'take':
      state('review');
      ok(independent&&!row.reviewer,'requires a different agent and an unassigned review');
      ok(!row.digest||row.digest===event.digest,'submission fingerprint changed');
      row.reviewer=who;
      break;
    case 'recuse':
      state('review'); judge();
      row.reviewer=null;
      break;
    case 'pass':
      state('review'); judge();
      ok(replay||!row.issues.length,'resolve open issues · '+row.issues[0]);
      ok(replay||!row.pending.length,'accept dependencies first · '+row.pending[0]);
      ok(Array.isArray(proof)&&proof.length>0&&proof.every(filled),'supply the critic evidence');
      row.proof=[...new Set([...row.proof,...proof])];
      row.status='accepted';
      break;
    case 'return':
      state('review'); judge();
      row.status='changes'; row.reviewer=null;
      break;
    case 'reopen':
      state('accepted');
      ok(independent,'reopening requires an independent critic');
      row.status='changes'; row.reviewer=null;
      break;
  }
  if (['submit','take','pass'].includes(action)) {
    ok(/^[a-f0-9]{64}$/.test(event.digest??''),'missing evidence fingerprint');
    row.digest=event.digest;
  }
  row.note=note; row.updated=at;
}

// Rebuild state from the authoritative records and decision history on every read.
export function assemble(tasks, events, fingerprint=fileHash) {
  tasks=tasks.map(t=>({...t}));
  validate(tasks);
  requireThat(Array.isArray(events),'Invalid decision journal');
  const histories = Map.groupBy(events,e=>e.id);
  const byId = new Map(tasks.map(t=>[t.id,t])), rows = new Map(), visiting = new Set();
  const files = new Map();
  function file(path) {
    if (!files.has(path)) files.set(path,fingerprint(path));
    return files.get(path);
  }
  for (const [id,history] of histories) {
    if (byId.has(id)) continue;
    // Retain reviewed dating provenance only for a real, completed journal record.
    const record=typeof id==='string'&&id.endsWith('/date')&&json('data/archaeology/work.json')[id];
    requireThat(record?.status==='done','Orphaned decision '+id);
    const archived={id,queue:'archaeology',native:'done',owner:record.owner,authors:[record.owner],
      status:'review',proof:[],issues:[],pending:[]};
    for (const event of history) transition(archived,event,true);
    requireThat(archived.status==='accepted','Unresolved dating verdict '+id);
  }
  function visit(t) {
    if (rows.has(t.id)) return rows.get(t.id);
    requireThat(!visiting.has(t.id),'Dependency cycle at '+t.id);
    visiting.add(t.id);
    const prior = (t.needs??[]).map(id=>visit(byId.get(id)));
    const pending = prior.filter(p=>p.status!=='accepted').map(p=>p.id);
    const native = t.queue==='archaeology';
    const row = {...t,owner:t.owner??null,reviewer:null,needs:t.needs??[],pending,
      note:t.note??'',updated:null,issues:[...(t.issues??[])],authors:[...(t.authors??[])],proof:[],
      status:native?(t.native==='done'?'review':t.native):'ready'};
    if (row.owner) row.authors.push(row.owner);
    const trail = histories.get(t.id)??[];
    const all = trail.filter(e=>!['direct','clear'].includes(e.action));
    for(const e of trail) if(['direct','clear'].includes(e.action)) transition(row,e,true);
    // Changing the excavation submission starts a new review. Preserve the old
    // decisions in the journal without conferring their approval on a new author.
    const history = native ? all.filter(e=>e.nativeRevision===t.revision) : all;
    if (native && all.length && !history.length && t.native==='done') {
      row.note='Previous review superseded by a changed excavation submission. '+row.note;
    }
    if (native && history.length && t.native!=='done') {
      row.issues.push('Excavation stage changed after review. Reconcile its journal.');
    } else {
      for (const e of history) transition(row,e,true);
    }
    if(t.archived) requireThat(row.status==='accepted','Unresolved dating verdict '+t.id);
    const signature = proof=>digest([t.id,t.title,t.criteria,t.critic,t.revision,prior.map(p=>[p.id,p.digest]),
      file(desk+'CRITICS.md'),[...new Set([...t.inputs,...proof])].map(p=>[p,file(p)])]);
    row.fingerprint = signature;
    if (row.digest && ['accepted','review'].includes(row.status)) {
      try {
        if (signature(row.proof)!==row.digest) row.issues.push('Evidence or criteria changed since submission');
      } catch(error) { row.issues.push('Missing evidence · '+error.message); }
    }
    if (row.status==='accepted' && (pending.length||row.issues.length)) row.status='stale';
    if (row.status==='ready' && pending.length && !native) row.status='waiting';
    visiting.delete(t.id);
    rows.set(t.id,row);
    return row;
  }
  return tasks.map(visit);
}

export function decide(rows, id, action, who, note, proof=[], at=new Date().toISOString()) {
  const row = rows.find(t=>t.id===id);
  requireThat(row,'Unknown task '+id);
  requireThat(!row.archived,'Restore the uncertain phase before revisiting archived dating evidence');
  const e={id,action,who,at,note};
  if (row.queue==='archaeology') e.nativeRevision=row.revision;
  if (action==='submit'||action==='pass') e.proof=proof;
  if (action==='submit'||action==='pass'||action==='take') {
    if (action==='take' && row.digest) e.digest=row.digest;
    else e.digest=row.fingerprint(action==='pass'?[...row.proof,...proof]:action==='take'?row.proof:proof);
  }
  // Replay uses underlying states. A stale approval is still a prior pass that must be reopened.
  const copy={...row,authors:[...row.authors]};
  if (action==='reopen' && copy.status==='stale') copy.status='accepted';
  transition(copy,e);
  return e;
}
