import {sceneHistory} from './city-history.mjs';
// Compute the next location from saved evidence. A fast benchmark cannot
// substitute for a visual review. Reports remain immutable on disk.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {locations} from './city-scenes.mjs';
import {verifiedFrame} from './city-archive.mjs';

export const criteria=['lighting','materials','composition','movement','rendering'];
const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const validName=name=>typeof name==='string'&&/^[a-z0-9-]{1,38}$/.test(name);
const peak=ms=>ms>100&&ms<100.05?'100+':Number(ms).toFixed(1);

// These are necessary conditions. The signed-off judgement about the
// appearance, sound and play of each scene lives with the review notes.
export function technicalIssues(scene,r){
  if(r.scout)return ['Visual survey only. Capture timings and required walks.'];
  const issues=[];
  if(r.scene!==scene.id || !validName(r.round))issues.push('Wrong location or round');
  if(r.visible!==true)issues.push('Capture the whole pass with the tab visible');
  if(!['WebGPU','WebGPU HDR','WebGL 2'].includes(r.backend)||r.width!==1440||r.height!==810)issues.push('Confirm native WebGL 2 or WebGPU capture size');
  if(r.errors?.length!==0||r.failedResources?.length!==0)issues.push('Check page errors and resource status');
  const frames=Array.isArray(r.frames)?r.frames:[];
  if(frames.length!==scene.views.length)issues.push('Incomplete camera set');
  for(const view of scene.views){
    const f=frames.find(v=>v?.id===view.id);
    if(!f?.post || !Number.isFinite(f.hour)||f.hour<0||f.hour>=24)issues.push(view.id+' missing post or hour');
    // A large near surface could be intentional in a detail shot. Only
    // flag wide historical views or an almost completely covered lens.
    if(Number.isFinite(f?.depth?.median)&&(f.depth.underHalf>.85||(/^v[0-9]{3}$/.test(view.id)&&f.depth.underTwo>.65)))
      issues.push(view.id+' inspect central obstruction at '+f.depth.median.toFixed(2)+' m');
    if(view.id==='study')continue;
    if(f?.worst>100)issues.push(view.id+' hitch '+peak(f.worst)+' ms');
    if(!(f?.ms>=2000&&f.frames>0&&f.p95>0&&f.frames*1000/f.ms>=30))issues.push(view.id+' below 30 fps or unmeasured');
    if(!(f?.worst>=f?.p95))issues.push(view.id+' missing or invalid peak frame time');
  }
  if(scene.id==='parthenon'){
    const a=r.ascent,m=a?.climb;
    if(!(a?.station>-28.1&&a.station<-25.3&&Math.abs(a.offset)<.4&&a.rise>6&&m?.displacement>35&&
        m.collisions?.length===0&&a.footsteps?.length>=8))issues.push('Check the west climb and doorway clearance');
    if(!(m?.fps>=30&&m.p95>0&&m.worst>=m.p95&&m.path?.length>2)||m.inputLost)
      issues.push('Check climb input and pacing');
    if(m?.worst>100)issues.push('West climb hitch '+peak(m.worst)+' ms');
    if(!(a?.inside>-15&&a.inside<-13&&a.outside<-26.7&&a.outside>-28.5))
      issues.push('Cross the bronze doors and return to the porch');
    for(const section of ['inward','outward']){
      const leg=a?.[section];
      if(!(leg?.displacement>11 && leg.fps>=30 && leg.p95>0 && leg.worst>=leg.p95 &&
          leg.path?.length>2 && leg.collisions?.length===0) || leg.inputLost)
        issues.push('Check '+section+' chamber movement');
      if(leg?.worst>100)issues.push('Chamber '+section+' hitch '+peak(leg.worst)+' ms');
    }
    const east=r.east;
    if(!(east?.inside>8.5&&east.inside<10&&east.outside>28.5&&east.outside<30.5&&east.footsteps?.length>=8))
      issues.push('Approach Athena through the east doorway and return');
    for(const section of ['inward','outward']){
      const leg=east?.[section];
      if(!(leg?.displacement>18 && leg.fps>=30 && leg.p95>0 && leg.worst>=leg.p95 &&
          leg.path?.length>2 && leg.collisions?.length===0) || leg.inputLost)
        issues.push('Check east '+section+' movement');
      if(leg?.worst>100)issues.push('East '+section+' hitch '+peak(leg.worst)+' ms');
    }
  }
  if(scene.id==='market'){
    const w=r.walk;
    if(!w?.entered||!w?.returned||!(w?.footsteps?.length>=2))issues.push('Incomplete jar interaction or footstep check');
    if(!(w?.approach?.displacement>2.4 && w?.retreat?.displacement>2.3 && Math.abs(w?.turn?.rotation)>1.2))
      issues.push('Incomplete approach, return or turn');
    for(const key of ['approach','retreat','turn']){
      const m=w?.[key];
      if(!(m?.fps>=30&&m.p95>0&&m.worst>0)||m.inputLost)issues.push('Check '+key+' input and pacing');
      if(m?.worst>100)issues.push('Review '+key+' hitch '+peak(m.worst)+' ms');
    }
  }
  if (scene.id==='copyist'){
    if(r.people===false&&r.architectureOnly===true)return [...issues,'Verify dialogue and cart walk separately with people enabled'];
    const v=r.visit;
    for(const id of ['damon','myrto']){
      const t=v?.[id];
      if(t?.id!==id||!t.found||!t.focused||!t.restored)issues.push('Check conversation with '+id);
    }
    if(!(v?.footsteps?.length>=4))issues.push('Check footsteps past the cart');
    for(const name of ['outbound','inbound']){
      const m=v?.[name];
      if(!(m?.displacement>4.3&&m.fps>=30&&m.p95>0&&m.worst>0&&m.worst<=100)||m.inputLost)
        issues.push('Check '+name+' movement past the cart');
    }
  }
  return issues;
}

export function decision(scene,review,archive){
  const reasons=[];
  if(!Array.isArray(review?.passes)||review.passes.length!==2)return ['Need two consecutive visual reviews'];
  const rounds=[...review.passes.map(p=>p.round),review.contrast];
  if(rounds.some(r=>!validName(r))||new Set(rounds).size!==rounds.length)return ['Need three distinct archived rounds'];
  const reports=rounds.map(archive);
  for(const [i,r] of reports.entries()){
    if(r?.round!==rounds[i]){reasons.push('Missing archive '+rounds[i]);continue}
    for(const problem of technicalIssues(scene,r))reasons.push(r.round+' · '+problem);
  }
  if(reasons.length)return reasons;
  if(!reports[0].frames.every(f=>reports[1].frames.find(g=>g.id===f.id)?.hour===f.hour))
    reasons.push('Repeat both reviews at the same time of day');
  if(reports[2].frames.every(f=>reports[0].frames.find(g=>g.id===f.id)?.hour===f.hour))
    reasons.push('Check a different time of day');
  for(const p of review.passes){
    if(!p.consoleClean||!p.checkedInMotion)reasons.push(p.round+' · verify console and motion');
    for(const k of criteria){
      const check=p[k];
      if(!(Number.isFinite(check?.score)&&check.score>=9&&check.score<=10&&check.note?.trim()))
        reasons.push(p.round+' · '+k+' needs evidence or refinement');
    }
  }
  return reasons;
}

export function locationProblems(scene){
  const notes=join(root,'docs','scene-reviews',scene.id+'.json');
  const review=existsSync(notes)?read(notes):null;
  const problems=decision(scene,review,name=>{
    const folder=join(root,'out','city-review',scene.id,name);
    const path=join(folder,'capture.json');
    if(!existsSync(path)||scene.views.some(v=>!existsSync(join(folder,v.id+'.jpg'))))return null;
    const report=read(path);
    for(const frame of report.frames)verifiedFrame(folder,frame);
    return report;
  });
  problems.push(...sceneHistory(scene).problems);
  return problems;
}

export function currentLocation(){
  for(const [i,scene] of locations.entries()){
    const problems=locationProblems(scene);
    if(problems.length)return {index:i+1,total:locations.length,scene:scene.id,problems};
  }
  return {total:locations.length,scene:null,problems:['Verify the final city walk and optional skyline']};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(currentLocation(),null,2));
