// A named pass owns a durable receipt per location. Repeating the same
// command resumes interrupted work and retries failures without re-rendering
// complete sets. Historical and artistic approval are always independent.
import {districtViews,monumentViews} from '../pipeline/district-views.mjs';
import {existsSync,mkdirSync,readFileSync,openSync,closeSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {completeFrame} from './city-frame.mjs';
import {spawnSync} from 'node:child_process';
import {reviewRoute} from './city-scenes.mjs';
import {atomic} from './city-loop.mjs';
import {prepareWorld,inspectLocation} from './city-geometry.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'out/city-loop');
const route=reviewRoute(new URLSearchParams('through=roads&people=0')).route;
const records=path=>JSON.parse(readFileSync(path,'utf8'));
export function renderPlan(scene){
  const {id,views}=scene;
  if(views[0].room)return {dir:'rooms',prefix:id,frames:['threshold','inside','reverse','detail'],
    args:['pipeline/facade-study.mjs','--rooms',id]};
  if(Object.hasOwn(monumentViews,id))return {dir:'',prefix:id,frames:Object.keys(monumentViews[id]),
    args:['pipeline/agora-study.mjs','--scene='+id]};
  if(Object.hasOwn(districtViews,id))return {dir:'',prefix:id,frames:Object.keys(districtViews[id]),
    args:['pipeline/cart-study.mjs','--scene='+id]};
  if(['market','copyist','grove','tripods'].includes(id))return {
    dir:'',prefix:id==='copyist'?'cart':id,frames:views.map(v=>v.id),
    args:['pipeline/cart-study.mjs','--scene='+id]};
  return null;
}

export function resume(stops,folder,run,valid=()=>true){
  mkdirSync(folder,{recursive:true});
  const results=[];
  for(const scene of stops){
    const file=join(folder,scene.id+'.json');
    const old=existsSync(file)?records(file):null;
    if(old?.state==='complete'&&valid(old,scene)){
      results.push(old);continue;
    }
    const start={id:scene.id,state:'running',attempt:(old?.attempt||0)+1,started:new Date().toISOString()};
    atomic(file,JSON.stringify(start));
    let result;
    try{result={...start,...run(scene,start),state:'complete'}}
    catch(error){result={...start,state:'failed',error:error.message}}
    result.ended=new Date().toISOString();
    atomic(file,JSON.stringify(result,null,2)+'\n');
    results.push(result);
  }
  return results;
}

export function studySelection(first,last,ids){
  const begin=route.findIndex(s=>s.id===first),end=route.findIndex(s=>s.id===last);
  if(begin<0||end<begin)throw Error('Use locations in route order');
  const stops=route.slice(begin,end+1),selected=new Set(ids.split(','));
  if(ids!=='all'&&[...selected].some(id=>!stops.some(s=>s.id===id&&renderPlan(s))))
    throw Error('Choose Blender locations within the requested route');
  return {stops,planFor:s=>ids==='all'||selected.has(s.id)?renderPlan(s):null};
}
function render(plan,log){
  const base=join(output,plan.dir);
  mkdirSync(base,{recursive:true});
  const existing=new Set(readdirSync(base)),fd=openSync(log,'wx');
  let child;
  try{
    child=spawnSync(process.execPath,plan.args,{cwd:root,stdio:['ignore',fd,fd],timeout:20*60*1000});
  }finally{closeSync(fd)}
  if(child.error||child.status!==0)throw Error('Renderer failed. See '+log);
  const match=new RegExp('^'+plan.prefix+'(?:-[0-9]+)?$');
  const found=readdirSync(base).filter(id=>!existing.has(id)&&match.test(id));
  if(found.length!==1)throw Error('Expected one new study in '+base);
  const frames=plan.frames.map(name=>join(plan.dir,found[0],name+'.png'));
  if(!frames.every(path=>completeFrame(join(output,path))))throw Error('Missing frame in '+found[0]);
  return frames;
}

async function main(){
  const args=process.argv.slice(2);
  const value=(name,fallback)=>args.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)??fallback;
  const round=value('round','');
  if(!/^[a-z0-9][a-z0-9-]{0,37}$/.test(round))throw Error('Use --round=<name> to start or resume a pass');
  if(args.some(a=>!/^--(from|through|round|render)=/.test(a)))throw Error('Unknown study option');
  const {stops,planFor}=studySelection(value('from',route[0].id),value('through',route.at(-1).id),value('render','all'));
  const folder=join(output,'passes',round);
  const world=await prepareWorld();
  const results=resume(stops,folder,(scene,attempt)=>{
    const geo=inspectLocation(scene,world),plan=planFor(scene);
    console.log(scene.id,geo.checks.length,'checks',plan?'· rendering':'· geometry only');
    if(geo.issues.length)throw Error(geo.issues.join(', '));
    const frames=plan?render(plan,join(folder,scene.id+'-'+attempt.attempt+'.log')):[];
    return {checks:geo.checks.length,frames};
  },(record,scene)=>{
    const plan=planFor(scene);
    return !plan||plan.frames.every(name=>record.frames.some(f=>f.endsWith('/'+name+'.png')&&completeFrame(join(output,f))));
  });
  const failed=results.filter(r=>r.state!=='complete');
  const rendered=results.filter(r=>r.frames?.length);
  console.log({round,locations:results.length,rendered:rendered.length,
    frames:rendered.reduce((n,r)=>n+r.frames.length,0),failed:failed.map(r=>r.id)});
  for(const r of failed)console.error(r.id,r.error);
  if(failed.length)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
