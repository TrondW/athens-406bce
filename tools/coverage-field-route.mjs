// Isolated diagnostic route runner. No scene edits or synthetic walker updates.
import {slopeWalks,slopeFlights} from '../src/city/peripatos-route.js';

const copy=p=>p.map(q=>[...q]);
const length=pts=>pts.slice(1).reduce((n,p,i)=>n+distance(pts[i],p),0);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const heading=(a,b)=>Math.atan2(a[0]-b[0],a[1]-b[1]);
export const cycleRoutes=()=>[
  ...['upper','saddle','west','apron'].map((id,i)=>({id,source:slopeWalks[i].name,mesh:slopeWalks[i].name,
    pts:copy(slopeWalks[i].pts),width:slopeWalks[i].width,kind:'shelf'})),
  ...['flight-saddle','flight-west','flight-healing'].map((id,i)=>({id,source:'slopeFlights['+i+']',mesh:'peripatos-stone-stair-flights',
    pts:copy(slopeFlights[i].pts),width:slopeFlights[i].width,kind:'flight'})),
].map(r=>({...r,length:length(r.pts)}));

export const fingerprintPaths=[
  'index.html','package-lock.json','tools/coverage-field-walk.html','tools/coverage-field-walk.js','tools/coverage-field-route.mjs',
  'tools/city-capture-metadata.js','src/athens_main.js','src/data/period.js','src/core/walker_controller.js','src/core/collision_world.js',
  'src/city/peripatos-route.js','src/city/peripatos-stone.js','src/city/athens_roads.js','src/city/athens_master_plan.js',
  'src/living/crowds.js','src/ui/song.js','src/world/athens_heightfield.js','src/world/athens_terrain_mesh.js',
  'data/history/terrain.json','external_assets/terrain/athens_terrain_meta.json','external_assets/terrain/athens_core_2400m.bin',
  'external_assets/terrain/athens_macro_30km.bin',
];


const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const slug=/^[a-z0-9][a-z0-9-]{0,63}$/;
const sha=/^[0-9a-f]{64}$/;
const isTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
const isPath=p=>typeof p==='string'&&!p.startsWith('/')&&!p.includes('\\')&&p.split('/').every(k=>k&&k!=='.'&&k!=='..');
// Read-only mirror of the field-slot replay boundary. Not an authorization or
// host lock; the CLI and coordinator still own booking, release and clearance.
export function matchBooking(journal,options){
  if(journal?.version!==1||!Array.isArray(journal.events))throw Error('Unreadable field slot ledger');
  const ids=new Set(),channels=new Set();let active=null,lastTime='';
  for(const e of journal.events){
    if(!e||!uuid.test(e.id??'')||ids.has(e.id)||!isTime(e.at)||e.at<lastTime||!slug.test(e.holder??'')||!slug.test(e.channel??'')||
      !isPath(e.receipt?.path)||!sha.test(e.receipt?.sha256??'')||typeof e.task!=='string'||!e.task)
      throw Error('Invalid field slot ledger record');
    ids.add(e.id);lastTime=e.at;
    if(e.action==='book'){
      if(active||channels.has(e.channel)||!slug.test(e.profile??'')||!['diagnostic','motion','timing'].includes(e.purpose)||!sha.test(e.expectedBuild??''))
        throw Error('Conflicting or invalid field booking');
      channels.add(e.channel);active=e;
    }else if(e.action==='release'){
      if(!active||e.booking!==active.id||e.holder!==active.holder||e.task!==active.task||e.channel!==active.channel||
        !['completed','aborted','not-run'].includes(e.outcome)||!(e.actualBuild==='unknown'||sha.test(e.actualBuild??''))||
        (e.outcome==='completed'&&e.actualBuild!==active.expectedBuild))throw Error('Invalid field release record');
      active=null;
    }else throw Error('Unknown field slot event');
  }
  if(!active||active.id!==options.reservation||active.task!=='coverage'||active.holder!=='datum'||active.channel!==options.round||
    active.profile!==options.profile||!['motion','diagnostic'].includes(active.purpose))throw Error('No matching active coverage booking for datum, profile, and unique round');
  return active;
}

// Match the separately frozen field-manifest schema to our mandatory selected
// served inputs. Extra runtime resources are reconciled by the CLI after run.
export function matchManifestSelection(manifest,origin,selection=null){
  if(manifest?.schema!==1||manifest.origin!==origin||!isTime(manifest.createdAt)||typeof manifest.limitation!=='string'||
    !sha.test(manifest.manifestBodySha256??'')||!Array.isArray(manifest.entries))throw Error('Invalid or wrong-origin boundary manifest');
  const entries=new Map();let previous='';
  for(const e of manifest.entries){
    if(!e||!isPath(e.path)||entries.has(e.path)||e.path<=previous||!['observed','boundary-only'].includes(e.role)||
      !Number.isSafeInteger(e.bytes)||e.bytes<0||!sha.test(e.sha256??''))throw Error('Invalid/unsorted frozen manifest file entry');
    entries.set(e.path,e);previous=e.path;
  }
  if(!manifest.entries.some(e=>e.role==='observed'))throw Error('Frozen manifest lacks observed resource entries');
  for(const path of fingerprintPaths)if(!entries.has(path))throw Error('Frozen manifest missing selected input '+path);
  if(selection){
    if(!Array.isArray(selection)||selection.length!==fingerprintPaths.length||new Set(selection.map(e=>e.path)).size!==fingerprintPaths.length)
      throw Error('Selected fingerprint boundaries incomplete');
    for(const e of selection){const declared=entries.get(e.path);
      if(!fingerprintPaths.includes(e.path)||!declared||declared.sha256!==e.sha256||declared.bytes!==e.bytes)
        throw Error('Selected served input differs from frozen manifest '+e.path);
    }
  }
  return {entryCount:entries.size,selectedCount:fingerprintPaths.length,selectionMatched:!!selection};
}

export function fieldOptions(url){
  const u=new URL(url),p=u.searchParams;
  if(u.protocol!=='http:'||u.username||u.password||u.hash||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||!u.port||u.port==='8080')
    throw Error('Use a separately reserved loopback port, not the usual game origin (8080).');
  const accepted=new Set(['round','reservation','profile','manifest','mode','weather','hour','route','clip']);
  if([...p.keys()].some(k=>!accepted.has(k)||p.getAll(k).length!==1))throw Error('Unknown or duplicate field probe option.');
  const round=p.get('round'),reservation=p.get('reservation'),profile=p.get('profile'),manifest=p.get('manifest'),mode=p.get('mode')??'architecture',weather=p.get('weather')??'clear';
  const hour=Number(p.get('hour')??'9.5'),route=cycleRoutes().find(r=>r.id===(p.get('route')??'apron'));
  if(!round||!/^[a-z0-9-]{1,26}$/.test(round))throw Error('Choose a unique round (1–26 lowercase ASCII letters, digits or hyphens).');
  if(!uuid.test(reservation??''))throw Error('Record the exact globally coordinated field booking UUID.');
  if(!slug.test(profile??''))throw Error('Record the booked browser profile alias.');
  if(!/^docs\/coordination\/evidence\/[a-zA-Z0-9_-]+\.json$/.test(manifest??''))throw Error('Supply the immutable, booked capture manifest repository path.');
  if(!['architecture','inhabited'].includes(mode)||!['clear','mist','rain'].includes(weather)||!(hour>=0&&hour<24)||!route||p.get('hour')===''||(p.has('clip')&&!['0','1'].includes(p.get('clip'))))
    throw Error('Invalid route, mode, solar hour or weather.');
  const flags=new URLSearchParams({review:'city-cov-'+round,renderer:'webgl',people:String(+(mode==='inhabited')),
    animals:String(+(mode==='inhabited')),hour:String(hour),weather,fantasy:'0'});
  return {round,reservation,profile,manifest,mode,hour,weather,route,gamePath:'/?'+flags,clip:p.get('clip')==='1'};
}

// Geometry-based diagnostic only: nearest horizontal distance to the nominated
// model path; the recorded actual support/mesh heights must be inspected too.
export function routeOffset(pos,pts){
  let best=Infinity;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz;
    const f=d2?Math.max(0,Math.min(1,((pos[0]-a[0])*dx+(pos[1]-a[1])*dz)/d2)):0;
    best=Math.min(best,distance(pos,[a[0]+dx*f,a[1]+dz*f]));
  }
  return best;
}
const keyNames=['alt','w','arrowleft','arrowright'];
const clearInput=walker=>keyNames.forEach(k=>walker.keys.delete(k));
const externalInput=walker=>!!walker.gamepadConnected||!!walker._codes?.size||[...walker.keys].some(k=>!keyNames.includes(k));
const xy=walker=>[walker.worldPos.x,walker.worldPos.z];
const finite=x=>Number.isFinite(x)?x:null;
const desired=(walker,target,tolerance)=>{
  const delta=angle(heading(xy(walker),target)-walker.yaw);
  if(Math.abs(delta)>tolerance)return [delta>0?'arrowleft':'arrowright'];
  return [];
};
const configure=(walker,keys)=>{clearInput(walker);keys.forEach(k=>walker.keys.add(k));};

// Actual game's live requestAnimationFrame and normal keyboard flags must
// drive the controller. Nothing here calls update() or writes worldPos/yaw/Y.
// Tests explicitly supply a fake walker and clock; their results are NOT field.
export async function driveFieldLeg({walker,pts,tick,phase,visible=()=>true,cancelled=()=>false,
  sampleGround=()=>({}),sampleGeometry=null,status=()=>{},tolerance=.23,limitMs=length(pts)*3200+90000,stallMs=8000,maxOffset=.60,maxStep=.50,maxVerticalStep=.55,maxSupportGap=.45}){
  const data=[],visits=[],meshProbes=[];let target=1,prior=xy(walker),moved=0,lastProgress=0,commanded=[],lastGeometryDistance=-Infinity;
  const initialFeet=walker._feetY;
  let error=null,reason='incomplete',start=await tick(),previous=start,settleAt=null,lastProgressDistance=0;
  function append(t,commanded){
    const p=xy(walker),feet=walker._feetY;
    const step=distance(p,prior),prevFeet=data.at(-1)?.feetY??initialFeet;
    moved+=step;prior=p;
    const extra=sampleGround(walker);
    const row={ms:t-start,x:p[0],z:p[1],feetY:finite(feet),eyeY:finite(walker.worldPos.y),yaw:finite(walker.yaw),
      velocity:finite(Math.hypot(walker.velocity?.x,walker.velocity?.z)),grounded:walker._isGrounded===true,
      groundY:finite(extra.groundY),samplerY:finite(extra.samplerY),terrainY:finite(extra.terrainY),step,verticalStep:finite(Math.abs(feet-prevFeet)),contact:walker.lastCollision?.hitTag??null,
      hitCount:walker.lastCollision?.hitCount??null,keys:commanded.slice(),targetIndex:target,
      offset:routeOffset(p,pts),moved,targetDistance:distance(p,pts[Math.min(target,pts.length-1)])};
    data.push(row);return row;
  }
  try{
    while(true){
      if(!visible()){reason='hidden';break;}if(cancelled()){reason='cancelled';break;}
      const t=await tick(),row=append(t,commanded);
      if(sampleGeometry&&moved-lastGeometryDistance>=.5){
        lastGeometryDistance=moved;meshProbes.push({ms:row.ms,x:row.x,z:row.z,feetY:row.feetY,...sampleGeometry(walker)});
      }
      if(!visible()){reason='hidden';break;}if(cancelled()){reason='cancelled';break;}
      if(!Number.isFinite(t)||!Number.isFinite(start)||t<=previous){reason='clock-invalid';break;}previous=t;
      if(externalInput(walker)){reason='external-input';break;}
      if(commanded.some(k=>!walker.keys.has(k))){reason='input-lost';break;}
      if(![row.x,row.z,row.feetY,row.groundY,row.samplerY,row.terrainY,row.yaw,row.step,row.verticalStep,row.offset,row.velocity,row.eyeY].every(Number.isFinite)){reason='invalid-live-sample';break;}
      if(row.step>maxStep||row.verticalStep>maxVerticalStep){reason='discontinuous-motion';break;}
      if(row.offset>maxOffset){reason='off-route';break;}
      if(Math.abs(row.groundY-row.feetY)>maxSupportGap){reason='unsupported-feet';break;}
      if(t-start>limitMs){reason='timeout';break;}
      if(target===pts.length){
        // End only after normal braking, preserving actual arrival displacement.
        if(settleAt===null)settleAt=t;
        commanded=[];configure(walker,commanded);
        if(t-settleAt>=350&&(row.velocity??Infinity)<.07){reason='arrived';break;}
        if(t-settleAt>3500){reason='failed-to-settle';break;}
        continue;
      }
      if(row.targetDistance<=tolerance){
        visits.push({targetIndex:target,atMs:t-start,error:row.targetDistance,x:row.x,z:row.z,feetY:row.feetY});
        target++;lastProgress=t-start;
      }
      if(target===pts.length){commanded=[];configure(walker,commanded);continue;}
      // Use keyboard look, not direct orientation assignment. Coast through
      // shallow bends; halt and steer if a large correction is required.
      const turns=desired(walker,pts[target],.11);
      const delta=Math.abs(angle(heading(xy(walker),pts[target])-walker.yaw));
      const walk=delta<.23;
      commanded=[...turns,...(walk?['alt','w']:[])];
      configure(walker,commanded);
      if(moved-lastProgressDistance>.2){
        lastProgressDistance=moved;lastProgress=t-start;
      }
      // A stopped controller must not consume the entire long-route timeout.
      if(t-start-lastProgress>stallMs){reason='stalled';break;}
      status(`${phase} · waypoint ${target}/${pts.length-1} · ${moved.toFixed(1)} m`);
    }
  }catch(e){reason='probe-error';error=String(e.message??e)}finally{clearInput(walker)}
  const last=data.at(-1),intervals=data.slice(1).map((r,i)=>r.ms-data[i].ms).sort((a,b)=>a-b),duration=last?.ms??0;
  const contacts={};for(const row of data)if(row.contact)contacts[row.contact]=(contacts[row.contact]??0)+1;
  return {phase,reason,error,complete:reason==='arrived'&&target===pts.length&&distance(xy(walker),pts.at(-1))<=.35,
    expectedLength:length(pts),moved,meshProbes,targetCount:pts.length-1,visits,endpointError:distance(xy(walker),pts.at(-1)),
    limits:{tolerance,maxOffset,maxStep,maxVerticalStep,maxSupportGap},samples:data,duration,fps:duration>0?intervals.length*1000/duration:null,p95:intervals.length?intervals[Math.ceil(intervals.length*.95)-1]:null,
    worst:intervals.at(-1)??null,contacts,airFrames:data.filter(r=>!r.grounded).length,
    maxOffset:data.length?data.reduce((n,r)=>Math.max(n,r.offset),0):null,
    meshAvailable:meshProbes.length>0&&meshProbes.every(m=>Number.isFinite(m.y)),
    meshMaxGap:meshProbes.some(m=>Number.isFinite(m.y))?meshProbes.reduce((n,m)=>Number.isFinite(m.y)?Math.max(n,Math.abs(m.y-m.feetY)):n,0):null,
    maxGroundDelta:data.length?data.reduce((n,r)=>Number.isFinite(r.feetY)&&Number.isFinite(r.groundY)?Math.max(n,Math.abs(r.feetY-r.groundY)):n,0):null};
}

export async function fieldTurn({walker,target,tick,visible=()=>true,cancelled=()=>false,sampleGround=()=>({})}){
  const initial=walker.yaw,initialPos=xy(walker),initialFeet=walker._feetY,start=await tick(),samples=[];
  let reason='timeout',error=null,commanded=[],settled=null,previous=start;
  try{
    for(;;){
      if(!visible()){reason='hidden';break;}if(cancelled()){reason='cancelled';break;}
      const t=await tick(),delta=angle(heading(xy(walker),target)-walker.yaw);
      const ground=sampleGround(walker),drift=distance(initialPos,xy(walker)),heightDrift=Math.abs(walker._feetY-initialFeet);
      samples.push({ms:t-start,yaw:finite(walker.yaw),delta:finite(delta),x:walker.worldPos.x,z:walker.worldPos.z,feetY:walker._feetY,
        groundY:finite(ground.groundY),samplerY:finite(ground.samplerY),terrainY:finite(ground.terrainY),drift,heightDrift,grounded:walker._isGrounded,
        contact:walker.lastCollision?.hitTag??null,keys:commanded.slice()});
      if(!Number.isFinite(t)||!Number.isFinite(start)||t<=previous){reason='clock-invalid';break;}previous=t;
      if(![walker.yaw,walker.worldPos.x,walker.worldPos.z,walker._feetY,delta,ground.groundY,ground.samplerY,ground.terrainY,drift,heightDrift].every(Number.isFinite)){reason='invalid-live-sample';break;}
      if(drift>.35||heightDrift>.45||Math.abs(ground.groundY-walker._feetY)>.45){reason='turn-drift-or-support';break;}
      if(!visible()){reason='hidden';break;}if(cancelled()){reason='cancelled';break;}
      if(externalInput(walker)){reason='external-input';break;}
      if(commanded.some(k=>!walker.keys.has(k))){reason='input-lost';break;}
      if(t-start>12000)break;
      commanded=Math.abs(delta)>.11?[delta>0?'arrowleft':'arrowright']:[];
      configure(walker,commanded);
      if(!commanded.length){settled??=t;if(t-settled>=300){reason='aligned';break;}}
      else settled=null;
    }
  }catch(e){reason='probe-error';error=String(e.message??e)}finally{clearInput(walker)}
  return {reason,error,complete:reason==='aligned',rotation:finite(angle(walker.yaw-initial)),maxDrift:samples.reduce((m,r)=>Math.max(m,r.drift||0),0),samples};
}

const weatherFields=['rainIntensity','wetness','puddleLevel','mistBoost','windStrength','godRayStrength'];
export function weatherConverged(s,tolerance=.01){
  return !!s?.requested&&s.mode===s.requested&&!!s.actualSource&&weatherFields.every(k=>
    Number.isFinite(s.target?.[k])&&Number.isFinite(s.actual?.[k])&&Math.abs(s.target[k]-s.actual[k])<=tolerance);
}
