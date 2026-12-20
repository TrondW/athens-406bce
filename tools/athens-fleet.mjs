// Advisory scheduling over the authoritative Athens board, never a claim or agent launcher.
import {execFileSync} from 'node:child_process';
import {existsSync,realpathSync} from 'node:fs';
import {dirname,resolve,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const states=new Set(['accepted','active','blocked','changes','ready','review','stale','waiting']);
const queues=new Set(['project','scene','archaeology']);
const fail=(condition,message)=>{if(!condition)throw Error(message)};
const lite=t=>({id:t.id,queue:t.queue,priority:t.priority,title:t.title,owner:t.owner??null,reviewer:t.reviewer??null,status:t.status,critic:t.critic,pending:[...t.pending],issues:[...t.issues],updated:t.updated??null});
const ownerless=t=>!t.owner&&!t.reviewer;
const validHandle=h=>typeof h==='string'&&/^[a-z][a-z0-9_-]*$/.test(h);
const scope=p=>{
  fail(typeof p==='string'&&p.length>0&&p.trim()===p&&!p.includes('\0'),'Invalid input path');
  const rel=relative(root,resolve(root,p.replace(/\\/g,'/')));
  fail(rel!=='..'&&!rel.startsWith('..'+sep),'Input path outside checkout: '+p);
  return rel.split(sep).join('/')||'.';
};
const overlaps=(a,b)=>{a=scope(a);b=scope(b);return a===b||a==='.'||b==='.'||a.startsWith(b+'/')||b.startsWith(a+'/')};

export function planFleet(tasks,{workers=5}={}){
  fail(Array.isArray(tasks)&&tasks.length>0,'No live task rows');
  fail(Number.isInteger(workers)&&workers>=1&&workers<=5,'Use 1–5 workers plus a distinct critic');
  const ids=new Set();
  for(const t of tasks){
    fail(t&&typeof t.id==='string'&&t.id&&!ids.has(t.id)&&queues.has(t.queue)&&states.has(t.status)&&
      Number.isInteger(t.priority)&&t.priority>=0&&t.priority<=2&&Array.isArray(t.pending)&&Array.isArray(t.issues)&&Array.isArray(t.inputs)&&
      t.inputs.every(p=>typeof p==='string'&&p.length>0)&&[t.owner,t.reviewer].every(h=>h==null||validHandle(h))&&
      (t.authors==null||Array.isArray(t.authors)&&t.authors.every(validHandle))&&
      (!['active','blocked','changes','review'].includes(t.status)||validHandle(t.owner))&&
      (!t.reviewer||(t.reviewer!==t.owner&&!(t.authors??[]).includes(t.reviewer)))&&
      (t.status!=='accepted'||!t.pending.length),
      'Invalid/duplicate live task row: '+t?.id);
    for(const p of t.inputs)scope(p);
    ids.add(t.id);
  }
  for(const t of tasks)for(const p of t.pending){
    fail(ids.has(p),'Missing prerequisite '+p+' for '+t.id);
    fail(p!==t.id,'Self prerequisite '+p);
  }
  const liveFirst=tasks.find(t=>t.queue==='scene'&&t.status!=='accepted')??null;
  const occupied=tasks.filter(t=>['active','changes','review'].includes(t.status)&&t.owner);
  const fleetInFlight=occupied.filter(t=>t.owner.startsWith('fleet-'));
  const remainingWorkerBudget=Math.max(0,workers-new Set(fleetInFlight.map(t=>t.owner)).size);
  // A blocked/stale owner may retain an unfinished patch, even though it does not consume an active lane.
  const reservedPaths=new Set(tasks.filter(t=>t.status!=='accepted'&&t.owner).flatMap(t=>t.inputs));
  const conflicts=(paths,p)=>[...paths].some(q=>overlaps(p,q));
  const pathConflicts=t=>t.inputs.filter(p=>conflicts(reservedPaths,p));
  const pendingUnclaimed=tasks.filter(t=>ownerless(t)&&t.status==='ready'&&t.pending.length);
  const stale=tasks.filter(t=>t.status==='stale'||t.native==='stale').map(lite);
  const ready=tasks.filter(t=>ownerless(t)&&t.status==='ready'&&!t.pending.length);
  const reviews=tasks.filter(t=>t.status==='review'&&!t.reviewer&&!t.pending.length).sort((a,b)=>a.priority-b.priority).map(t=>({...lite(t),purpose:t.issues.length?'independent-return-or-verify-regression':'independent-review',excludedHandles:[...new Set([t.owner,...(t.authors??[])].filter(Boolean))]}));
  const scenePrep=ready.filter(t=>t.queue==='scene').map(t=>({...lite(t),stage:t===liveFirst?'first-catalogue-preparation':'parallel-preparation-only',declaredSharedPaths:pathConflicts(t),writeScope:'Unique evidence/report/visual paths only unless separately coordinated; no scene score or shared-source edit authorized.'}));
  const eligibleOwners=ready.filter(t=>t.queue!=='scene'&&!t.issues.length&&
    (t.queue!=='archaeology'||t.native==='ready')).sort((a,b)=>a.priority-b.priority).map(t=>({...lite(t),stage:t.queue==='archaeology'?'native-scheduler':'project-claim',declaredSharedPaths:pathConflicts(t)}));
  // Advisory: prioritize actual unblocked non-scene tasks and the earliest live scene.
  // Scene summaries may be prepared in parallel despite overlapping read inputs. Never treat them as write reservations.
  const suggestions=[];
  const selectedInputs=new Set(reservedPaths);
  function select(t){const src=tasks.find(x=>x.id===t.id);if(src.inputs.some(p=>conflicts(selectedInputs,p)))return false;
    suggestions.push(t);for(const p of src.inputs)selectedInputs.add(p);return true}
  for(const t of eligibleOwners.filter(x=>x.priority===0))if(suggestions.length<remainingWorkerBudget)select(t);
  const firstPrep=scenePrep.find(t=>t.id===liveFirst?.id);
  if(firstPrep&&suggestions.length<remainingWorkerBudget)suggestions.push(firstPrep);
  for(const t of eligibleOwners.filter(x=>x.priority!==0))if(suggestions.length<remainingWorkerBudget)select(t);
  for(const t of scenePrep)if(suggestions.length<remainingWorkerBudget&&t!==firstPrep)suggestions.push(t);
  const counts=Object.fromEntries([...states].map(status=>[status,tasks.filter(t=>t.status===status).length]));
  return {total:tasks.length,counts,complete:tasks.every(t=>t.status==='accepted'),workers,criticSlots:1,
    firstOpenScene:liveFirst?lite(liveFirst):null,unclaimedReady:ready.length,unclaimedWaitingOnPrerequisites:pendingUnclaimed.map(lite),
    existingOwners:occupied.map(lite),fleetInFlight:fleetInFlight.map(lite),remainingWorkerBudget,blocked:tasks.filter(t=>t.status==='blocked').map(lite),stale,
    eligibleReviews:reviews,eligibleNonSceneOwners:eligibleOwners,unclaimedScenePreparation:scenePrep,suggestions,
    limits:['Advisory board snapshot; run show before each claim or review and use the authoritative board/native CLI.',
      'Excluded handles cannot independently review their own contributions. Verify real reviewer identity and actual claims.',
      'One distinct critic slot; no automatic write, claim release, agent restart, live reservation or historical/field approval.',
      'Existing owners and review assignments prevail. Blocked/stale owners retain potential file reservations, but fleet-prefixed active, returned and review-waiting owners consume advisory lanes. These are not proof sessions are alive. Check actual shared files, capture/bake channels and sources; declared paths are incomplete.',
      'Only first open catalogue scene has live priority; parallel scene preparation is evidence-only.',
      'After a completed scoped dossier, a remaining field blocker stays with its owner. Never manufacture a pass or accumulate claims without substantive work.']};
}

function main(args){
  fail(args.length<=1,'Usage: node tools/athens-fleet.mjs [worker-count]');
  const workers=args.length?Number(args[0]):5;
  const result=execFileSync(process.execPath,[resolve(root,'tools/athens.mjs'),'json'],{cwd:root,encoding:'utf8',maxBuffer:50_000_000});
  console.log(JSON.stringify(planFleet(JSON.parse(result),{workers}),null,2));
}
if(process.argv[1]&&existsSync(process.argv[1])&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
