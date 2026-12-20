// Validate each camera against the production road plan, including the
// off-road sectors. Reject partial exports instead of silently filling gaps.
import {roadTrace,THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {districts,inWorld,surveyRoad,surveyRoads,quarterTurns,roadPoseSpacing} from './street-grid.mjs';
import {frameDigest} from './city-archive.mjs';
import {readFileSync,writeFileSync,mkdirSync,renameSync,mkdtempSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const check=(ok,message)=>{if(!ok)throw Error(message)};
export function verifyPatrol({round,group,hour,expected,errors,shots,plan,turns}){
  check(/^[a-z0-9-]{1,32}$/.test(round)&&group==='all'&&Number.isFinite(hour)&&hour>=0&&hour<24,'Expected full street survey');
  check(Array.isArray(errors)&&errors.length===0,'Capture errors '+errors);
  const tiles=[...districts()];
  check(plan.limit===3800&&plan.radius===.42&&plan.height===1.72,'Unexpected capsule');
  check(plan.sectors.length===tiles.length&&plan.roads.length===surveyRoads.length,'Incomplete plan');
  const cameras=[{id:'shop',area:'industrial_district',x:-456,z:-306,yaw:Math.atan2(9,-5),pitch:-.096}];
  for(const [i,r] of plan.roads.entries()){
    const road=surveyRoads[i],stations=[],baseline=surveyRoad(road,()=>0,plan.radius,undefined,s=>stations.push(s));
    check(r.id===road.id&&r.samples===baseline.samples&&Math.abs(r.length-baseline.length)<.01,'Stale route '+r.id);
    check(r.alignment===baseline.alignment,'Incorrect alignment label '+r.id);
    check(r.width===baseline.width&&JSON.stringify(r.trace)===JSON.stringify(baseline.trace),
      'Stale district geometry '+r.id);
    check(r.poseSpacing===baseline.poseSpacing&&r.entryWidth===baseline.entryWidth&&
      JSON.stringify(r.widths)===JSON.stringify(baseline.widths)&&
      JSON.stringify(r.widthProfile)===JSON.stringify(baseline.widthProfile),'Stale approach sampling '+r.id);
    check(typeof r.stationMask==='string'&&r.stationMask.length===r.samples&&/^[01]+$/.test(r.stationMask),'Invalid station mask '+r.id);
    const closed=stations.filter(s=>r.stationMask[s.station]==='0');
    check(r.closed===closed.length&&Number.isInteger(r.offsets)&&r.offsets>=0&&r.offsets<=r.samples-r.closed,'Invalid station count '+r.id);
    const expectedPoses=[];
    let next=0;
    for(const st of stations){
      if(r.stationMask[st.station]!=='1'||st.at<next&&!st.routeEnd)continue;
      expectedPoses.push(st);
      next=st.at+roadPoseSpacing(road,st.x,st.z);
    }
    if(road.poseSpacing){
      const lastOpen=stations.findLast(s=>r.stationMask[s.station]==='1');
      if(lastOpen&&expectedPoses.at(-1)?.station!==lastOpen.station)expectedPoses.push(lastOpen);
    }
    check(Array.isArray(r.poses)&&r.poses.length===expectedPoses.length,'Missing station or stale direction '+r.id);
    for(let j=0;j<r.poses.length;j++){
      const p=r.poses[j],st=expectedPoses[j];
      const yaw=Math.atan2(-st.dx,-st.dz)+(j%2)*Math.PI;
      check(p.station===st.station&&p.id===r.id+'-'+String(j+1).padStart(3,'0')&&p.area===r.id&&
        [p.x,p.y,p.z,p.yaw,p.pitch,p.offset,p.at].every(Number.isFinite)&&Math.abs(p.at-st.at)<.000001&&
        Math.abs(p.yaw-yaw)<.000001&&Math.abs(p.pitch+.07)<.000001&&
        Boolean(p.routeEnd)===st.routeEnd&&
        Boolean(p.availableEnd)===Boolean(road.poseSpacing&&(j===0||j===r.poses.length-1))&&Math.abs(p.offset)<=st.side+.000001&&
        Math.hypot(p.x-st.x-p.offset*st.dz,p.z-st.z+p.offset*st.dx)<.000001,
        'Missing station or stale direction '+r.id+' '+j);
    }
    // All blocked ranges must account for exactly the stations in the mask.
    check(Array.isArray(r.spans)&&r.spans.every(s=>[s.from,s.to,s.x,s.z].every(Number.isFinite)&&s.from<=s.to),'Invalid blocked spans '+r.id);
    for(const st of stations){
      const marked=r.spans.some(s=>st.at>=s.from-1e-7&&st.at<=s.to+1e-7);
      check(marked===(r.stationMask[st.station]==='0'),'Blocked span mismatch '+r.id);
    }
    const c=r.continuity;
    check(c&&typeof c.connected==='boolean'&&Array.isArray(c.failures)&&Array.isArray(c.detours)&&
      [c.edges,c.length,c.maxEdge,c.maxStep,c.maxGrade,c.probes].every(n=>Number.isFinite(n)&&n>=0)&&
      Number.isInteger(c.edges)&&Number.isInteger(c.probes)&&
      c.connected===(c.failures.length===0&&c.edges>0),'Missing or invalid continuity '+r.id);
    check(c.detours.every(d=>Number.isFinite(d.from)&&Number.isFinite(d.to)&&d.from<=d.to&&
      d.from>=0&&d.to<=r.length+1e-7&&Array.isArray(d.points)&&d.points.length>1&&
      d.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&inWorld(p[0],p[1]))),
      'Invalid detour geometry '+r.id);
    if(c.connected){
      const first=stations[0],last=stations.at(-1);
      const lowerBound=Math.max(0,Math.hypot(last.x-first.x,last.z-first.z)-first.side-last.side);
      check(r.stationMask[0]==='1'&&r.stationMask.at(-1)==='1'&&
        c.probes>0&&c.length>0&&c.maxEdge>0&&c.maxEdge<=.24000001&&c.maxStep<=.72000001&&
        c.length<=c.edges*c.maxEdge+1e-5&&c.length+1e-5>=lowerBound,
        'Impossible connected route '+r.id);
    }
    const blocked=r.samples>0&&r.closed===r.samples&&!c.connected&&c.failures.length>0&&r.spans.length>0;
    check(r.poses.length||blocked,'Missing road '+r.id);
    cameras.push(...r.poses);
  }
  for(const [i,t] of tiles.entries()){
    const sector=plan.sectors[i];
    check(Object.keys(t).every(k=>sector[k]===t[k])&&sector.samples===t.w*t.d/t.step**2,'Wrong tile '+t.id);
    const {open,pose}=sector;
    check(Number.isInteger(open)&&open>=0&&open<=sector.samples&&
      Number.isInteger(sector.water)&&sector.water>=0&&sector.water<=open,'Invalid open count '+t.id);
    if(!open){check(!pose,'Unexpected pose '+t.id);continue}
    check(pose?.id===t.id&&pose.x>=t.x&&pose.x<t.x+t.w&&pose.z>=t.z&&pose.z<t.z+t.d,'Missing sector '+t.id);
    cameras.push(pose);
  }
  if(turns)cameras.push(...quarterTurns(cameras));
  check(cameras.length===expected.length&&shots.length===expected.length,'Incomplete street survey');
  for(const [i,p] of cameras.entries()){
    const s=shots[i];
    check(p.id===expected[i]&&s.id===p.id&&[s.x,s.y,s.z,s.yaw,s.pitch,s.shift].every(Number.isFinite)&&
      inWorld(s.x,s.z)&&Math.hypot(s.x-p.x,s.z-p.z)<.05&&s.shift>=0&&s.shift<.05&&
      s.area===p.area&&Math.abs(p.yaw-s.yaw)<1e-6&&Math.abs(p.pitch-s.pitch)<1e-6&&
      ['land','wading','afloat'].includes(s.surface),'Unexpected camera '+p.id);
    if(p.id!=='shop'){
      check(Number.isFinite(p.y)&&Math.abs(s.y-p.y-1.68)<.005,'Stale eye height '+p.id);
      check(s.surface===(p.y< -1.30?'afloat':p.y<0?'wading':'land'),'Stale water level '+p.id);
    }
    check(/^data:image\/jpeg;base64,/.test(s.data),'Missing image '+p.id);
    s.sha256=frameDigest(Buffer.from(s.data.split(',')[1],'base64'),960,540);
  }
}
export function includeRecheck(survey,recheck){
  check(/^[a-z0-9-]{1,32}$/.test(recheck.round)&&recheck.hour===survey.hour&&recheck.group==='all'&&!recheck.errors.length,'Recheck mismatch');
  const replacements=new Map(recheck.shots.map(s=>[s.id,s]));
  check(replacements.size===recheck.shots.length&&replacements.size===recheck.expected.length&&
    recheck.expected.every((id,i)=>recheck.shots[i].id===id),'Incomplete recheck');
  const refreshed=survey.shots.map(s=>{
    const current=replacements.get(s.id);
    if(!current)return s;
    replacements.delete(s.id);
    return {...current,source:recheck.round};
  });
  check(!replacements.size,'Unknown recheck view');
  const rechecks=[...(survey.rechecks??[]),recheck.round];
  const merged={...survey,shots:refreshed,plan:recheck.plan,recheck:recheck.round,rechecks};
  // Validate all retained camera positions against the newest clearance
  // survey, too. A change in the road or a displaced eye needs a recapture.
  verifyPatrol(merged);
  return merged;
}

export function importPatrol(file,root='out/street-review',...recheckFiles){
  let survey=JSON.parse(readFileSync(file,'utf8'));
  verifyPatrol(survey);
  for(const name of recheckFiles)survey=includeRecheck(survey,JSON.parse(readFileSync(name,'utf8')));
  const {round,plan,shots,hour}=survey;
  mkdirSync(root,{recursive:true});
  const dir=mkdtempSync(join(root,'.import-'));
  for(const shot of shots){
    writeFileSync(join(dir,shot.id+'.jpg'),Buffer.from(shot.data.split(',')[1],'base64'));
    delete shot.data;
  }
  const totals={};
  for(const key of ['samples','open','water'])totals[key]=plan.sectors.reduce((s,t)=>s+t[key],0);
  for(const key of ['length','offsets','closed','steps','breaks','samples']){
    totals['road_'+key]=plan.roads.reduce((s,r)=>s+(Array.isArray(r[key])?r[key].length:r[key]),0);
  }
  const paths=plan.roads.flatMap(r=>r.continuity?.detours.map(d=>d.points)??[]);
  const routes=plan.roads.filter(r=>r.continuity).map(({id,alignment,closed,samples,poses,continuity:c})=>({
    id,alignment,closed,samples,cameras:poses.length,failures:c.failures.length,connected:c.connected,metres:c.length,detours:c.detours.length,edges:c.edges
  }));
  const atlas={round,hour,shots,totals,paths,routes,roads:surveyRoads.map(roadTrace),
    alignments:surveyRoads.map(r=>r.alignment??'base'),wall:THEMISTOCLEAN_WALL_RING};
  const data=JSON.stringify(atlas).replaceAll('<','\\u003c');
  const layout=readFileSync(new URL('./street-atlas.html',import.meta.url),'utf8');
  writeFileSync(join(dir,'Street-Atlas.html'),layout.replace('/*ATLAS*/null',()=>data));
  writeFileSync(join(dir,'capture.json'),JSON.stringify(survey,null,2));
  renameSync(dir,join(root,round));
  console.log(join(root,round,'Street-Atlas.html'),shots.length,totals);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))importPatrol(process.argv[2],undefined,...process.argv.slice(3));
