// Run from any directory. Journal actions, snapshots and milestone posts write files.
import {mkdirSync,renameSync,rmdirSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve,dirname,relative} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {actions,assemble,decide,definitions,desk,fileHash,json,read,requireThat,roles,root} from './athens-board.mjs';
import {atlasRecord, renderBoard} from '../docs/coordination/board.mjs';
import {checkTimeline,publish as publishTimeline,publishReplaced,replacedUsage,usage as milestoneUsage} from './athens-timeline.mjs';
import {locations} from './city-scenes.mjs';
import {sceneHistory} from './city-history.mjs';
import {current} from './reconstruct.mjs';

const journal=desk+'events.json', snapshot=desk+'Board.html';
const command='node tools/athens.mjs ';
const usage=[
  'status | next | watch | check | board | json | list [search words] | show ID | facts WORDS',
  milestoneUsage+' | timeline (rebuild visual index)',
  replacedUsage+' (a posted picture was overwritten and its first version is lost)',
  'direct | clear   ID director "Instruction or reason for withdrawal"',
  'claim | note | block | resume | release | take | recuse | return | reopen   ID HANDLE "reason or next action"',
  'submit | pass   ID HANDLE "checks, observations, limits" EVIDENCE_FILE [MORE_FILES...]',
  'Excavation ownership and stage completion use node tools/reconstruct.mjs. See docs/coordination/README.md.'
].join('\n');

function atomic(path,body) {
  const name=resolve(root,path),tmp=name+'.'+process.pid+'.tmp';
  writeFileSync(tmp,body,{flag:'wx'});
  renameSync(tmp,name);
}
async function lock(action) {
  const path=resolve(root,desk+'.lock');
  try { mkdirSync(path); }
  catch(error) {
    if(error.code==='EEXIST') throw Error('Board writer active. Retry after the write finishes.');
    throw error;
  }
  try { return await action(); } finally { rmdirSync(path); }
}

function charter(role) {
  const block=read(desk+'CRITICS.md').split('\n## '+role+'\n')[1];
  requireThat(block,'Missing critic charter '+role);
  return block.split('\n## ')[0].trim();
}

const counts=items=>Object.entries(Object.groupBy(items,r=>r.status)).map(([k,v])=>v.length+' '+k).join(' · ');
function line(r) {
  return ['P'+r.priority,r.id,r.status,r.owner||'—',r.critic+(r.reviewer?' / '+r.reviewer:''),r.title].join('\t');
}
function status(rows) {
  console.log('Log each visual milestone · node tools/athens.mjs '+milestoneUsage+' · '+desk+'timeline.html');
  for(const [group,items] of Object.entries(Object.groupBy(rows,r=>r.queue)))
    console.log(group+' · '+items.length+' · '+counts(items));
  console.log('Cameras '+locations.reduce((s,l)=>s+l.views.length,0)+' · historical issues '+
    locations.reduce((s,l)=>s+sceneHistory(l).problems.length,0));
  const scene=rows.find(t=>t.queue==='scene'&&t.status!=='accepted');
  if(scene) console.log('First outstanding scene · '+scene.id+' · '+(scene.issues[0]??scene.status));
  for(const r of rows.filter(t=>t.direction))
    console.log('Direction · '+r.id+' · '+(r.owner??'next owner')+' · '+r.direction.note);
  for (const r of rows.filter(t=>t.queue==='project'&&t.issues.length))
    console.log('Action required · '+r.id+' · '+r.issues.join(' · '));
  const blocked=rows.filter(t=>t.status==='blocked');
  if(blocked.length) console.log('Blockers by critic · '+Object.entries(Object.groupBy(blocked,r=>r.critic))
    .map(([k,v])=>k+' '+v.length).join(', ')+' · use list blocked and show ID');
  for(const r of rows.filter(t=>['active','changes'].includes(t.status)||t.status==='blocked'&&!t.native||t.reviewer&&t.status==='review')){
    const overdue=r.updated && Date.now()-Date.parse(r.updated)>86400000;
    console.log(line(r)+'\n  '+(overdue?'Check in with owner · ':'')+(r.note||'Request progress note'));
  }
  const alerts=rows.filter(r=>r.status==='stale'||r.status==='review'&&r.issues.length);
  if(alerts.length) console.log('Recheck '+alerts.length+' · '+alerts.slice(0,5).map(t=>t.id).join(', '));
  for(const group of ['project','scene','archaeology']){
    const waiting=rows.filter(r=>r.queue===group&&r.status==='review'&&!r.reviewer&&!r.pending.length);
    if(waiting.length) console.log(group+' · needs critic '+waiting.length+' · '+waiting.slice(0,4).map(t=>t.id).join(', '));
  }
}

function next(rows) {
  const writable=rows.filter(r=>r.status==='ready'||r.native==='stale');
  const busy=new Set(rows.filter(t=>['active','changes'].includes(t.status)).flatMap(r=>r.inputs));
  const chosen=new Set();
  for (const r of writable.sort((a,b)=>a.priority-b.priority)) {
    const lane=r.queue==='project'?r.critic:r.queue;
    if(chosen.has(lane)||r.inputs.some(p=>busy.has(p))) continue;
    chosen.add(lane);
    for(const p of r.inputs) busy.add(p);
    console.log(line(r));
  }
  console.log('Suggestions only. Check active files and run '+command+'show ID before claiming.');
}
function facts(query,archive,compiled) {
  requireThat(query,'Specify a site, instruction or finding');
  const term=query.toLowerCase();
  const matches=s=>s.toLowerCase().includes(term);
  let count=0;
  function emit(text){count++; console.log(text);}
  for(const name of ['AGENTS.md',...readdirSync(resolve(root,desk)).filter(f=>f.endsWith('.md')).map(f=>desk+f)]) {
    read(name).split('\n').forEach((line,i)=>{ if(matches(line)) emit(name+':'+(i+1)+' · '+line); });
  }
  for(const scene of locations) for(const f of sceneHistory(scene).findings)
    if(matches(scene.id+' '+JSON.stringify(f))) emit('scene-'+scene.id+' · '+JSON.stringify(f));
  const refs=new Map(compiled.sources.map(s=>[s.id,s.url]));
  for (const rule of compiled.rules) if(matches(JSON.stringify(rule))) emit(JSON.stringify(rule));
  for (const site of compiled.sites) if(matches([site.id,site.name,site.evidence,site.limits,site.area,site.locator].join(' '))) {
    emit(site.id+' · '+site.name+' · '+site.fit+' · '+site.period+' · '+(site.marker?.precision??'unplaced')+
      '\n  '+site.evidence+'\n  Limits · '+site.limits+'\n  '+site.locator+' · '+site.sources.map(id=>refs.get(id)).join(' '));
  }
  for (const f of archive.finds) if(matches(f.id+' '+f.name))
    emit('Excavation brief · node tools/reconstruct.mjs show '+f.id);
  console.log(count+' matches. Check the historical export with node tools/history.mjs before relying on it.');
}
function check(rows,historyIssue) {
  const atlas = read('docs/Reconstruction.html');
  const data = atlas.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  requireThat(data && atlas.includes('id="openBook"') && /anchor\s*===\s*['"]bible['"]/.test(atlas),
    'Missing historical bible in docs/Reconstruction.html. Rebuild the atlas.');
  const sites = new Set(JSON.parse(data[1]).finds.map(f=>f.id));
  for(const row of rows) {
    const id=atlasRecord(row);
    requireThat(!id || sites.has(id), 'Missing atlas record '+id+' for '+row.id);
  }
  for(const role of roles) requireThat(charter(role).length>60,'Empty charter '+role);
  for(const p of new Set(rows.flatMap(r=>[...r.inputs,...r.references??[]]))) fileHash(p);
  const paths=['AGENTS.md',...readdirSync(resolve(root,desk)).filter(f=>f.endsWith('.md')).map(f=>desk+f)];
  for(const name of paths) {
    for(const [,link] of read(name).matchAll(/\]\(([^)\s]+)\)/g)) {
      if(/^(https?:|mailto:|#)/.test(link)) continue;
      const path=resolve(root,dirname(name),link.split(/[?#]/)[0]);
      requireThat(!relative(root,path).startsWith('..')&&existsSync(path),'Broken link from '+name+' to '+link);
    }
  }
  const stale=rows.filter(r=>r.status==='stale'||(r.status==='review'&&r.issues.length&&r.digest));
  if(historyIssue) console.error(historyIssue);
  console.log('Checked '+rows.length+' tasks, '+roles.length+' critic charters and '+paths.length+' instruction files.');
  if(stale.length) console.error('Recheck '+stale.length+' changed tasks · '+stale.map(t=>t.id).join(', '));
  if(historyIssue||stale.length) process.exitCode=1;
  else console.log('Register and journal checks passed. Scene approval and affected tests are separate.');
}
async function run([verb='status',id,who,note,...proof]) {
  if(['help','--help','-h'].includes(verb)) return console.log(usage);
  const archive=current(),events=json(journal),tasks=definitions(archive);
  let compiled,historyIssue;
  try {
    const {register,publish}=await import('./history.mjs');
    compiled=register(archive);
    publish(compiled);
  } catch(error) {
    historyIssue='Historical export check failed · '+error.message;
    for (const t of tasks.filter(t=>t.id==='markers'||t.id==='city-verdict'))
      (t.issues??=[]).push(historyIssue);
  }
  const rows=assemble(tasks,events);
  const row=rows.find(r=>r.id===id);
  switch(verb) {
    case 'status': return status(rows);
    case 'next': return next(rows);
    case 'check':
      check(rows,historyIssue);
      console.log('Verified '+checkTimeline(rows)+' visual milestones.');
      return;
    case 'milestone':
    case 'timeline': {
      requireThat(verb==='milestone'||id===undefined,'Use milestone to post. The timeline rebuild takes no arguments.');
      const count=await publishTimeline(rows,verb==='milestone'?[id,who,note,...proof]:null);
      return console.log(desk+'timeline.html · '+count+' milestones');
    }
    case 'replaced': {
      const count=await publishReplaced(rows,[id,who,note,...proof]);
      return console.log(desk+'timeline.html · '+count+' milestones');
    }
    case 'facts':
      if(historyIssue) console.error(historyIssue+(compiled?' · using live sources':' · showing the last saved export'));
      return facts([id,who,note,...proof].filter(Boolean).join(' '),archive,compiled??json('data/history/athens.json'));
    case 'json': return console.log(JSON.stringify(rows,null,2));
    case 'list': {
      const terms=[id,who,note,...proof].filter(Boolean).join(' ').toLowerCase().split(/\s+/);
      for(const r of rows) {
        const s=line(r);
        if(terms.every(t=>s.toLowerCase().includes(t))) console.log(s);
      }
      return;
    }
    case 'show': {
      requireThat(row,'Unknown task '+id);
      const brief={...row,guide:desk+'README.md',charter:desk+'CRITICS.md#'+row.critic,
        instructions:charter(row.critic),events:events.filter(e=>e.id===id)};
      brief.historicalBible='docs/Reconstruction.html#bible';
      const site=atlasRecord(row);
      if(site) brief.siteRecord='docs/Reconstruction.html#'+encodeURIComponent(site);
      if(row.queue==='archaeology') {
        brief.excavation='node tools/reconstruct.mjs show '+id.split('/')[0];
        brief.find=archive.finds.find(f=>f.id===id.split('/')[0]);
        brief.sources=archive.sources.filter(s=>brief.find.sources.includes(s.id));
      }
      return console.log(JSON.stringify(brief,null,2));
    }
    case 'board':
      atomic(snapshot,renderBoard(rows));
      return console.log(snapshot+' · '+rows.length+' tasks');
  }
  requireThat(actions.includes(verb),usage);
  requireThat(!proof.length||['submit','pass'].includes(verb),'Quote the entire note. Only submit and pass take file paths.');
  const event=decide(rows,id,verb,who,note,proof);
  const updated=assemble(tasks,[...events,event]);
  const newRow=updated.find(t=>t.id===id);
  requireThat(verb!=='pass'||newRow.status==='accepted','Evidence changed while deciding. Recheck and retry.');
  atomic(journal,JSON.stringify([...events,event],null,2)+'\n');
  try { atomic(snapshot,renderBoard(updated)); }
  catch(error) { console.error('Decision saved. Refresh the board separately · '+error.message); }
  console.log(line(newRow));
}

async function watch() {
  // A new process observes edits to imported scene definitions and catalogue code too.
  let previous='';
  for (;;) {
    const result=spawnSync(process.execPath,['tools/athens.mjs','status'],{cwd:root,encoding:'utf8'});
    const message=(result.stdout||'')+(result.stderr||'')+(result.error??'');
    if (message!==previous) console.log(new Date().toISOString()+'\n'+message);
    previous=message;
    await delay(30000);
  }
}
try {
  const args=process.argv.slice(2);
  if(args[0]==='watch') await watch();
  else if(actions.includes(args[0])||args[0]==='board') await lock(()=>run(args));
  else await run(args);
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
}
