// Advance the production sweep independently of the acceptance queue. Run
// sequentially so only one location and its validation images are in flight.
import {readFileSync,existsSync,readdirSync,mkdirSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {reviewRoute} from './city-scenes.mjs';
import {locationProblems,technicalIssues} from './city-gate.mjs';
import {samePopulation,matchesCamera} from './city-match.mjs';
import {verifiedFrame} from './city-archive.mjs';
import {inspectLocation,prepareWorld} from './city-geometry.mjs';
import {sceneHistory} from './city-history.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'out/city-loop');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const route=reviewRoute(new URLSearchParams('through=roads&people=0')).route;

export function matchingView(current,frame,older) {
  // A route ID persists even if the camera moved. Compare the saved optical
  // centres, directions, lenses and sun, within a single renderer only.
  for(const report of older){
    if(report.backend!==current.backend||report.width!==current.width||report.height!==current.height||
       report.people!==false||!samePopulation(current,report)||report.visible!==true||report.citizens!==0||report.errors?.length||
       report.failedResources?.length||!(Date.parse(report.date)<Date.parse(current.date)))continue;
    const other=report.frames.find(v=>v.id===frame.id);
    if(other&&frame.post===other.post&&matchesCamera(frame,other))return {round:report.round,frame:other};
  }
}

export function archivedViews(scene,base=join(root,'out/city-review'),compare=false){
  const directory=join(base,scene.id);
  const warnings=[],candidates=[];
  for(const name of existsSync(directory)?readdirSync(directory):[]){
    if(!/^[a-z0-9-]{1,38}$/.test(name))continue;
    const file=join(directory,name,'capture.json');
    if(!existsSync(file))continue;
    try{
      const r=read(file);
      if(r.scene!==scene.id||r.round!==name||r.visible!==true||r.people!==false)continue;
      if(scene.id==='copyist'&&r.architectureOnly!==true)continue;
      if(!Number.isFinite(Date.parse(r.date))||!Array.isArray(r.frames)||!r.frames.length)continue;
      // A newly added close-up must not erase the comparison for the
      // old angles. Only accept ordered subsets for earlier references.
      let next=0;
      for(const v of scene.views)if(v.id===r.frames[next]?.id)next++;
      if(next!==r.frames.length)continue;
      candidates.push(r);
    }catch(error){warnings.push(name+' · '+error.message)}
  }
  candidates.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  for(const r of candidates){
    if(r.frames.length!==scene.views.length)continue;
    try{
      const folder=join(directory,r.round);
      for(const frame of r.frames)verifiedFrame(folder,frame);
      return {round:r.round,date:r.date,backend:r.backend,warnings,issues:technicalIssues(scene,r),
        frames:r.frames.map(f=>{
          const meta={id:f.id,hour:f.hour,label:f.subject||f.id,fps:f.fps};
          if(!compare)return meta;
          const pair=matchingView(r,f,candidates);
          if(pair){
            try{
              verifiedFrame(join(directory,pair.round),pair.frame);
              meta.prior={round:pair.round,fps:pair.frame.fps};
            }catch(error){warnings.push(error.message)}
          }
          return meta;
        })};
    }catch(error){warnings.push(r.round+' · '+error.message)}
  }
  return {round:null,frames:[],warnings,issues:['Needs a complete city-only capture']};
}

// Restart at an interrupted stop and include the earlier locations on
// wraparound. Edits while a sweep is down must not leave stale reports.
export function sweep(stops,first,visit,save){
  const index=stops.findIndex(s=>s.id===first);
  if(index<0)throw Error('Unknown starting location '+first);
  const results=new Map();
  for(let i=0;i<stops.length;i++){
    const scene=stops[(index+i)%stops.length];
    let result;
    try{result=visit(scene)}
    catch(error){result={error:error.message}}
    const record={id:scene.id,title:scene.title,...result};
    results.set(scene.id,record);
    save(record,stops[(index+i+1)%stops.length].id);
  }
  return stops.map(s=>results.get(s.id));
}

export function atomic(file,data){
  const path=file+'.'+process.pid+'.tmp';
  writeFileSync(path,data);
  renameSync(path,file);
}

async function main(){
  const cursor=join(output,'cursor.json'),records=join(output,'locations');
  mkdirSync(records,{recursive:true});
  const first=process.argv.find(v=>v.startsWith('--from='))?.slice(7)||
    (existsSync(cursor)&&read(cursor).next)||route[0].id;
  const world=await prepareWorld();
  const stops=sweep(route,first,scene=>{
    const geometry=inspectLocation(scene,world);
    const archive=archivedViews(scene,undefined,process.argv.includes('--gallery'));
    const history=sceneHistory(scene);
    return {geometry,archive,findings:history.findings.length,open:locationProblems(scene)};
  },(result,next)=>{
    atomic(join(records,result.id+'.json'),JSON.stringify(result,null,2)+'\n');
    atomic(cursor,JSON.stringify({last:result.id,next}));
    console.log(String(1+route.findIndex(s=>s.id===result.id)).padStart(2,'0'),result.id,
      result.error||[result.geometry.checks.length+' probes',result.archive.frames.length+' archived',
        ...result.geometry.issues,...result.archive.warnings].join(' · '));
  });
  const sum=fn=>stops.reduce((n,s)=>n+(s.error?0:fn(s)),0);
  const summary={stops:stops.length,failed:stops.filter(s=>s.error).length,
    cameras:sum(s=>s.geometry.checks.filter(v=>v.id!=='open-door').length),
    doorways:sum(s=>s.geometry.checks.filter(v=>v.id==='open-door').length),
    houses:world.houses.length,geometryIssues:sum(s=>s.geometry.issues.length),
    archived:sum(s=>s.archive.frames.length),archiveWarnings:sum(s=>s.archive.warnings.length),
    approved:sum(s=>Number(!s.open.length))};
  atomic(join(output,'survey.json'),JSON.stringify({summary,stops},null,2)+'\n');
  console.log(summary);
  if(summary.failed||summary.geometryIssues||summary.archiveWarnings)process.exitCode=1;
  if(process.argv.includes('--gallery')){
    const {gallery}=await import('./city-gallery.mjs');
    atomic(join(output,'Athens.html'),gallery(root,output,stops,summary));
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
