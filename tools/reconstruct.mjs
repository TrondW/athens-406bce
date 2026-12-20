// The catalogue is the work queue. Keep the editable journal sparse and
// derive dependency/hold states on every read, never from a cached total.
import {readFileSync,writeFileSync,renameSync,mkdirSync,rmdirSync,statSync,readdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=root+'data/archaeology/';
const read=file=>JSON.parse(readFileSync(dir+file,'utf8'));
const check=(ok,why)=>{if(!ok)throw Error(why)};
const filled=s=>typeof s==='string'&&s.trim().length>0;
const fits=['compatible','uncertain','excluded'];
const sequence=['locate','plan','build','review'];
const kinds=['street','block','house','workshop','water','context'];
export const briefs={
  date:'Resolve which remains can be assigned to summer 406 BCE. Revise the catalogue with the new source before placing a model.',
  locate:'Register the phase plan against scene control points. Record scale, north, ties, residuals or explicit location limits.',
  plan:'Trace surviving edges, access, grade, drains and materials. Mark restored lines and conjectural features separately.',
  build:'Implement the fitted phase, respecting adjacent plots, doorways, paths, collision, planting and lighting.',
  review:'Independently compare the result with cited plans and walk each entrance and adjacent route. Record discrepancies and visual checks.'
};
export function catalogue(){
  const files=readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='work.json').sort();
  for(const f of ['agora','roads','hills','east'])check(files.includes(f+'.json'),'Missing inventory '+f);
  return files.map(file=>{
    const part=read(file);
    const field=JSON.parse(readFileSync(root+'data/survey/'+file,'utf8'));
    const keyed=new Map(field.map(entry=>[entry.id,entry]));
    check(field.length===part.finds.length&&keyed.size===field.length,'Incomplete survey '+file);
    for(const f of part.finds){
      const s=keyed.get(f.id);
      check(s&&filled(s.locate)&&filled(s.plan),'Missing assessment '+f.id);
      if(f.fit==='uncertain'){
        check(filled(s.date)&&['compatible','excluded','unresolved'].includes(s.decision),'Missing date assessment '+f.id);
        if(s.decision!=='unresolved'){
          f.priorFit=f.fit;
          f.fit=s.decision;
          f.period+=' · '+s.date;
        }
      }
      f.survey=s;
    }
    return part;
  });
}
export function schedule(parts,work={},links={},validateFile=()=>true){
  const sources=new Map(),finds=new Map(),tasks=new Map();
  for(const part of parts)for(const item of [...part.sources,...part.finds]){
    const {id}=item;
    check(filled(id)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&!finds.has(id)&&!sources.has(id),'Invalid or repeated ID '+id);
    if(part.sources.includes(item)){
      check(filled(item.title)&&/^https?:$/.test(new URL(item.url).protocol),'Invalid reference '+id);
      sources.set(id,item);
    }else finds.set(id,item);
  }
  const ensure=id=>{check(finds.has(id),'Missing find '+id);return finds.get(id)};
  for(const key of Object.keys(links))ensure(key);
  for(const f of finds.values()){
    const {id,fit,kind}=f;
    for(const k of ['name','area','period','location','evidence','limits','locator'])check(filled(f[k]),id+' missing '+k);
    check(fits.includes(fit)&&kinds.includes(kind),'Check period or kind for '+id);
    check(Array.isArray(f.sources)&&f.sources.length&&f.sources.every(s=>sources.has(s)),'Missing source for '+id);
    // Uncertain contexts can only get a dating decision. An excluded
    // context stays searchable, with no speculative construction ticket.
    const stages=fit==='excluded'?[]:fit==='uncertain'?['date']:kind==='context'?['locate','plan']:sequence;
    for(const [i,stage] of stages.entries()){
      const key=id+'/'+stage,needs=i?[id+'/'+stages[i-1]]:[];
      if(stage==='plan')for(const target of links[id]??[]){
        check(ensure(target).fit==='compatible','Invalid prerequisite '+target);
        needs.push(target+'/plan');
      }
      const digest=createHash('sha256').update(JSON.stringify([f,f.sources.map(s=>sources.get(s)),needs])).digest('hex').slice(0,16);
      const entry=work[key];
      if(entry){
        check(filled(entry.owner)&&['active','blocked','done'].includes(entry.status),'Bad assignment '+key);
        check(entry.status==='active'||filled(entry.note),'Missing note '+key);
        if(entry.status==='done')check(filled(entry.file)&&validateFile(entry.file),'Missing deliverable '+key);
      }
      tasks.set(key,{key,id,stage,needs,digest,entry});
    }
  }
  // Closed dating notes may survive reclassification as provenance.
  for(const key of Object.keys(work))check(tasks.has(key)||(key.endsWith('/date')&&finds.has(key.split('/')[0])&&work[key].status==='done'),'Orphaned assignment '+key);
  function visit(t){
    check(t,'Missing task dependency');
    if(t.status)return t.status;
    check(!t.visiting,'Dependency cycle at '+t.key);
    t.visiting=true;
    const preceding=t.needs.map(key=>tasks.get(key));
    const ready=preceding.map(visit).every(s=>s==='done');
    // A changed street plan invalidates the plans and models that used
    // its old alignment, even after that street is signed off again.
    if(preceding.length)t.digest=createHash('sha256')
      .update(JSON.stringify([t.digest,preceding.map(p=>p.digest)])).digest('hex').slice(0,16);
    const e=t.entry;
    t.status=!ready?'waiting':!e?'ready':t.digest!==e.digest?'stale':e.status;
    delete t.visiting;
    return t.status;
  }
  for(const task of tasks.values())visit(task);
  return {sources:[...sources.values()],finds:[...finds.values()],tasks:[...tasks.values()]};
}

export function change(board,work,verb,key,owner,file,note){
  const task=board.tasks.find(t=>t.key===key);
  check(task&&filled(owner),'Specify task ID and owner');
  const {status,entry,digest}=task;
  if(verb==='claim'){
    if(task.stage==='review')check(owner!==work[task.id+'/build']?.owner,'Review needs a second pair of eyes');
    check(['ready','stale'].includes(status),key+' is '+status);
    work[key]={owner,status:'active',digest};
    return;
  }
  check(['active','blocked'].includes(status)&&entry.owner===owner,'Claim the available task under this owner first');
  if(verb==='release'){delete work[key];return}
  if(verb==='block'){
    check(filled(file),'Give a reason');
    work[key]={owner,status:'blocked',note:[file,note].filter(Boolean).join(' '),digest};
    return;
  }
  check(verb==='done'&&filled(file)&&filled(note),'Supply a file and a completion note');
  if(task.stage==='review')check(owner!==work[task.id+'/build']?.owner,'Review needs a second pair of eyes');
  work[key]={owner,status:'done',file,note,digest};
}

// Suggest one job per area so a group can work in parallel. Manual claims
// can still divide a large site between specialists. This does not start
// any workers or communicate with an external service.
export function batch({tasks,finds},owners){
  check(owners.length&&owners.every(filled)&&new Set(owners).size===owners.length,'Give distinct assignees');
  const records=new Map(finds.map(f=>[f.id,f]));
  const byKey=new Map(tasks.map(t=>[t.key,t]));
  const area=t=>records.get(t.id).area;
  const busy=new Set(tasks.filter(t=>t.status==='active').map(area));
  const next=tasks.filter(t=>['ready','stale'].includes(t.status));
  const rank=t=>t.status==='stale'?-1:['review','build','plan','locate','date'].indexOf(t.stage);
  next.sort((a,b)=>rank(a)-rank(b)||kinds.indexOf(records.get(a.id).kind)-kinds.indexOf(records.get(b.id).kind)||
    a.key.localeCompare(b.key));
  const assignments=[];
  for(const owner of owners){
    const task=next.find(t=>!busy.has(area(t))&&
      (t.stage!=='review'||byKey.get(t.id+'/build')?.entry?.owner!==owner));
    if(!task)break;
    busy.add(area(task));
    const {name,locator}=records.get(task.id);
    assignments.push({owner,key:task.key,area:area(task),name,brief:briefs[task.stage],locator});
  }
  return assignments;
}

function validFile(file){
  try{return relative(root,resolve(root,file))===file&&!file.startsWith('..')&&statSync(resolve(root,file)).isFile()}
  catch{return false}
}
export const dependencies={
  'agora-industrial-c':['agora-marble-workers'],
  'agora-industrial-d':['agora-marble-workers','agora-industrial-c'],
  'agora-industrial-c-drain':['agora-industrial-c'],
  'agora-south-road':['roads-f085'],
  'agora-east-lane':['agora-south-road'],
  'agora-west-lane':['agora-south-road'],
  'agora-piraeus':['roads-f049'],
  'agora-areopagus-route':['roads-f042'],
  'agora-north-block':['agora-east-lane','agora-west-lane','agora-south-road'],
  ...Object.fromEntries(['ne','nw','se','sw'].map(s=>['agora-north-'+s,['agora-north-block']])),
};
export function current(work=read('work.json')){return schedule(catalogue(),work,dependencies,validFile)}
async function main([verb='status',key,owner,file,...words]){
  const names=[key,owner,file,...words].filter(v=>v!==undefined);
  if(verb==='batch')return console.log(JSON.stringify(batch(current(),names),null,2));
  if(['claim','block','release','done','assign'].includes(verb)){
    mkdirSync(dir+'.lock');
    try{
      const work=read('work.json');
      const board=current(work);
      const jobs=verb==='assign'?batch(board,names):null;
      if(jobs){
        check(jobs.length===names.length,'Too few independent jobs. No assignments made.');
        for(const job of jobs)change(board,work,'claim',job.key,job.owner);
      }else change(board,work,verb,key,owner,file,words.join(' '));
      current(work);
      writeFileSync(dir+'work.tmp',JSON.stringify(work,null,2)+'\n');
      renameSync(dir+'work.tmp',dir+'work.json');
      if(jobs)return console.log(JSON.stringify(jobs,null,2));
    }finally{rmdirSync(dir+'.lock')}
  }
  const board=current(),{tasks,finds,sources}=board;
  if(verb==='atlas')return (await import('./reconstruction-atlas.mjs')).render(board,root);
  if(verb==='json')return console.log(JSON.stringify(board,null,2));
  if(verb==='show'){
    const f=finds.find(r=>r.id===key);
    check(f,'Unknown find');
    return console.log(JSON.stringify({find:f,sources:sources.filter(s=>f.sources.includes(s.id)),tasks:tasks.filter(t=>t.id===key)},null,2));
  }
  if(verb==='next'||verb==='list'){
    const entries=tasks.filter(t=>verb==='list'||['ready','stale'].includes(t.status));
    const index=new Map(finds.map(f=>[f.id,f]));
    entries.sort((a,b)=>kinds.indexOf(index.get(a.id).kind)-kinds.indexOf(index.get(b.id).kind)||a.key.localeCompare(b.key));
    for(const t of entries){
      const f=index.get(t.id);
      const row=[t.key,t.status,t.entry?.owner??'',f.kind,f.area,f.name].join('\t');
      if(!key||row.toLowerCase().includes(key.toLowerCase()))console.log(row);
    }
    return;
  }
  check(['status','claim','block','release','done','check'].includes(verb),'Expected status, check, next, list, show, batch, assign, claim, release, block, done, atlas or json');
  for(const [items,prop] of [[finds,'fit'],[finds,'kind'],[tasks,'status']]){
    console.log(items.length,prop,Object.fromEntries(Object.entries(Object.groupBy(items,t=>t[prop])).map(([k,v])=>[k,v.length])));
  }
  console.log(sources.length,'source entries');
  if(verb==='check')check(!tasks.some(t=>t.status==='stale'),'Evidence changed, recheck stale tasks');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
}
