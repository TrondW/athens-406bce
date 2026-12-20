// Optional single-checkout reservation journal. This does not operate Chrome or certify an idle host.
import {existsSync,mkdirSync,readFileSync,renameSync,realpathSync,rmdirSync,statSync,unlinkSync,writeFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {dirname,isAbsolute,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const filename=resolve(root,'docs/coordination/field-slots.json');
const slug=/^[a-z0-9][a-z0-9-]{0,63}$/;
const taskId=/^[a-z0-9][a-z0-9-]{0,99}(?:\/[a-z0-9][a-z0-9-]{0,63})?$/;
const digest=/^[0-9a-f]{64}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const purposes=new Set(['diagnostic','motion','timing']);
const actions=new Set(['book','release']);
const fail=(condition,message)=>{if(!condition)throw Error(message);};
const string=(value,max)=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
const isTime=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
const cleanPath=value=>string(value,512)&&!isAbsolute(value)&&!value.includes('\\')&&value.split('/').every(p=>p&&p!=='.'&&p!=='..');
const validReceipt=value=>value&&cleanPath(value.path)&&typeof value.sha256==='string'&&digest.test(value.sha256);

// Derive the exclusive state by replay. No timestamp, process guess or disconnection frees a slot.
export function replay(journal){
  fail(journal&&journal.version===1&&Array.isArray(journal.events),'Invalid field-slot journal');
  let active=null,lastRelease=null,previous=null;
  const seen=new Set(),channels=new Set();
  for(const e of journal.events){
    fail(e&&actions.has(e.action)&&typeof e.id==='string'&&uuid.test(e.id)&&!seen.has(e.id),'Invalid/duplicate field event ID');
    fail(isTime(e.at)&&(!previous||e.at>=previous),'Invalid or out-of-order field event time');
    fail(typeof e.task==='string'&&taskId.test(e.task)&&typeof e.holder==='string'&&slug.test(e.holder)&&
      typeof e.channel==='string'&&slug.test(e.channel)&&validReceipt(e.receipt)&&string(e.note,1000),'Invalid field event fields');
    seen.add(e.id);previous=e.at;
    if(e.action==='book'){
      fail(!active,'Field slot already booked by '+active?.holder);
      fail(!channels.has(e.channel),'Use a new capture channel/round');
      fail(typeof e.profile==='string'&&slug.test(e.profile)&&purposes.has(e.purpose)&&typeof e.expectedBuild==='string'&&digest.test(e.expectedBuild),'Invalid booking profile, purpose or build fingerprint');
      channels.add(e.channel);active=e;
    }else{
      fail(active&&e.booking===active.id&&e.task===active.task&&e.holder===active.holder&&e.channel===active.channel,'Release must reference the exact active booking and holder');
      fail(['completed','aborted','not-run'].includes(e.outcome),'Invalid release outcome');
      fail(typeof e.actualBuild==='string'&&(digest.test(e.actualBuild)||e.actualBuild==='unknown'),'Invalid actual build fingerprint');
      fail(e.outcome!=='completed'||e.actualBuild===active.expectedBuild,'Completed capture requires the matching expected and actual build fingerprint; release as aborted on mismatch');
      lastRelease=e;active=null;
    }
  }
  return {status:active?'booked':lastRelease?'released':'uninitialized',active,lastRelease,events:journal.events.length};
}

export function readJournal(path){
  fail(existsSync(path),'Field-slot journal missing; recover the recorded history before booking. Do not initialize over a missing journal.');
  const journal=JSON.parse(readFileSync(path,'utf8'));
  replay(journal);return journal;
}

export function receipt(base,path){
  fail(cleanPath(path),'Evidence must be a repository-relative file path');
  const baseReal=realpathSync(base),file=realpathSync(resolve(baseReal,path)),inside=relative(baseReal,file);
  fail(inside!==''&&!inside.startsWith('..'+sep)&&inside!=='..'&&!isAbsolute(inside)&&statSync(file).isFile(),'Evidence escapes the checkout or is not a file');
  return {path,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')};
}

export function verifyReceipts(base,journal){
  replay(journal);
  return journal.events.flatMap(e=>{
    try{return receipt(base,e.receipt.path).sha256===e.receipt.sha256?[]:[{id:e.id,path:e.receipt.path,error:'changed'}];}
    catch{return [{id:e.id,path:e.receipt.path,error:'missing or invalid'}];}
  });
}

// Local fs mutex around read/replay/append/atomic replacement. A crashed writer requires explicit verified recovery.
export function append(path,event,{base}={}){
  const lock=path+'.lock';
  try{mkdirSync(lock);}catch(e){if(e.code==='EEXIST')throw Error('Field-slot writer active; verify it ended before recovering an abandoned lock.');throw e;}
  const tmp=path+'.'+randomUUID()+'.tmp';
  try{
    const journal=readJournal(path);
    if(base){
      // A changed prior receipt must be reconciled before a new booking. An active holder
      // may still release with new proof so the declared resource cannot become stranded.
      if(event.action==='book')fail(!verifyReceipts(base,journal).length,'Prior field receipts missing/changed; reconcile before a new booking.');
      const current=receipt(base,event.receipt.path);
      fail(current.sha256===event.receipt.sha256,'New field receipt changed before journal append');
      fail(realpathSync(resolve(base,event.receipt.path))!==realpathSync(path),'The mutable reservation journal cannot be its own evidence');
    }
    journal.events.push(event);
    const state=replay(journal);
    writeFileSync(tmp,JSON.stringify(journal,null,2)+'\n',{flag:'wx'});
    renameSync(tmp,path);return state;
  }finally{
    if(existsSync(tmp))unlinkSync(tmp);
    rmdirSync(lock);
  }
}

function liveTask(id){
  const raw=execFileSync(process.execPath,[resolve(root,'tools/athens.mjs'),'show',id],{cwd:root,encoding:'utf8',maxBuffer:10_000_000});
  const task=JSON.parse(raw);fail(task.id===id,'Unknown board task');return task;
}
const usage=`node tools/athens-field-slot.mjs status | check
node tools/athens-field-slot.mjs book TASK HOLDER PROFILE CHANNEL PURPOSE EXPECTED_SHA256 EVIDENCE "Confirmed fresh clearance, scope and limits"
node tools/athens-field-slot.mjs release BOOKING_ID HOLDER OUTCOME ACTUAL_SHA256_OR_unknown EVIDENCE "Stopped/released; archive and handback"
Purpose: diagnostic | motion | timing. Outcome: completed | aborted | not-run.
Book only after affirmative current holder/owner clearance and, for timing, idle-host verification. The record is declarative, not a Chrome or GPU mutex. Use an immutable dated evidence file, not a mutable journal. Record the booking and release in the task note.`;

function main(args){
  const [cmd,...rest]=args;
  if(['status','check'].includes(cmd)&&!rest.length){
    const journal=readJournal(filename),state=replay(journal),receiptIssues=verifyReceipts(root,journal);
    console.log(JSON.stringify({...state,receiptIssues,limitations:'Shared-checkout declaration only; verify current Chrome/host clearance and own channel before capture. No automatic expiry; no private session or idle-host discovery.'},null,2));
    if(cmd==='check'&&receiptIssues.length)process.exitCode=1;
    return;
  }
  if(cmd==='book'&&rest.length===8){
    const [task,holder,profile,channel,purpose,expectedBuild,evidence,note]=rest;
    const board=liveTask(task);
    fail(board.status!=='accepted'&&(board.owner===holder||board.reviewer===holder),'Holder must be the open task owner or assigned independent critic; coordinate native ownership first.');
    const event={id:randomUUID(),at:new Date().toISOString(),action:'book',task,holder,profile,channel,purpose,expectedBuild,receipt:receipt(root,evidence),note};
    console.log(JSON.stringify(append(filename,event,{base:root}),null,2));return;
  }
  if(cmd==='release'&&rest.length===6){
    const [booking,holder,outcome,actualBuild,evidence,note]=rest;
    const active=replay(readJournal(filename)).active;
    fail(active&&active.id===booking&&active.holder===holder,'No matching active booking for holder');
    const event={id:randomUUID(),at:new Date().toISOString(),action:'release',booking,holder,outcome,actualBuild,task:active.task,channel:active.channel,receipt:receipt(root,evidence),note};
    console.log(JSON.stringify(append(filename,event,{base:root}),null,2));return;
  }
  throw Error(usage);
}

if(process.argv[1]&&existsSync(process.argv[1])&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
