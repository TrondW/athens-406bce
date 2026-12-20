import {architectureReport} from './architecture-review.mjs';
import {sceneHistory} from './city-history.mjs';
import {samePopulation,matchesCamera,compareSurvey} from './city-match.mjs';
import {verifiedFrame} from './city-archive.mjs';
// Assemble the requested survey only. Never mix in later captures from
// another build without naming each replacement on the command line.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {locations,selectLocation} from './city-scenes.mjs';
import {technicalIssues} from './city-gate.mjs';

const [base,...args]=process.argv.slice(2);
const portable=args.includes('--portable');
const valid=name=>typeof name==='string'&&/^[a-z0-9-]{1,38}$/.test(name);
if(!valid(base))throw Error('Supply a survey round');
const notes=new Map(readFileSync(new URL('../docs/CITY_SURVEY.md',import.meta.url),'utf8')
  .split('\n').map(line=>line.match(/^\| ([a-z0-9-]+) \| (.+) \|$/)).filter(Boolean)
  .map(([,key,text])=>[key,text]));
const replacements=new Map();
const name=args.find(x=>x.startsWith('--name='))?.slice(7)??base;
if(!valid(name))throw Error('Invalid report name');
const against=args.find(x=>x.startsWith('--against='))?.slice(10)??'circuit';
if(!valid(against))throw Error('Invalid comparison round');
if(portable&&args.some(x=>x.startsWith('--against=')))throw Error('Two-round comparisons need the local archive');
const visits=args.find(x=>x.startsWith('--visits='))?.slice(9).split(',')??[];
if(!visits.every(valid)||new Set(visits).size!==visits.length)throw Error('Supply distinct market rounds');
for(const item of args.filter(x=>x!=='--portable'&&!x.startsWith('--against=')&&!x.startsWith('--name=')&&!x.startsWith('--visits='))){
  const [key,round]=item.split('=');
  if(!valid(round))throw Error('Use location=round');
  replacements.set(selectLocation(key).id,round);
}
const root=fileURLToPath(new URL('../out/city-review/',import.meta.url));
const references={
  parthenon:[
    ['Parthenon · studies','../parthenon/Parthenon.html'],
    ['Blender · west front','../parthenon/west.png'],
    ['Blender · painted stone','../parthenon/frieze.png'],
    ['Blender · colonnade','../parthenon/porch.png'],
    ['Doric and Ionic bases','../parthenon/Parthenon.html#bases'],
    ['Blender · east chamber','../parthenon/sanctuary.png'],
  ],
  market:[
    ['Blender · focus pull','../market-take/surveyed/Tripods.mp4'],
    ['Blender · measured awning','../market-light/plaza/Market-Light.html'],
    ['09:00 walk · game audio','market/spindle-3/Walk-Audio.mp4'],
    ['09:00 walk · silent','market/facings-3/Market-Walk.mp4'],
  ],
  copyist:[
    ['Blender · Damon','../copyist/hands/Damon.png'],
    ['Blender · papyrus grip','../copyist/hands/Grip.png'],
    ['Blender · free hand','../copyist/hands/Free.png'],
    ['Blender · Myrto','../myrto/linen/Myrto.png'],
    ['Earlier walk · silent','copyist/seam/Conversation-Walk.mp4'],
  ],
  tripods:[
    ['Blender · offerings','../offerings/harvest/Offerings.png'],
    ['Blender · bronze lyre','../prize/wreath/Wreath.png'],
  ],
  garlands:[['Meeting Thaleia · before and after','garlands/madder/Athens-Comparison.html']],
  'choragos-house-south':[['Blender · courtyard shell','../choragos/court/Threshold.png']],
};
const data=[],missing=[];
let measured=0,failed=0;
for(const [i,scene] of locations.entries()){
  const round=replacements.get(scene.id)??base;
  const directory=join(root,scene.id,round);
  const file=join(directory,'capture.json');
  if(!existsSync(file)){
    if(replacements.has(scene.id))throw Error('Missing replacement '+scene.id);
    missing.push(scene.id);
    continue;
  }
  const record=JSON.parse(readFileSync(file,'utf8'));
  if(record.scene!==scene.id||record.round!==round)throw Error('Mismatched scene record');
  const issues=technicalIssues(scene,record);
  const previous=join(root,scene.id,against,'capture.json');
  const baseline=round!==against&&!portable&&existsSync(previous)?
    JSON.parse(readFileSync(previous,'utf8')):null;
  if(baseline&&(baseline.scene!==scene.id||baseline.round!==against))throw Error('Mismatched comparison record');
  const comparable=baseline&&baseline.visible===true&&record.visible===true&&
    baseline.width===record.width&&baseline.height===record.height&&baseline.backend===record.backend&&
    samePopulation(baseline,record);
  const views=scene.views.filter(v=>record.frames.some(f=>f.id===v.id)).map(v=>{
    const frame=record.frames.find(f=>f.id===v.id);
    const file=v.id+'.jpg';
    const bytes=verifiedFrame(directory,frame);
    const image=portable?'data:image/jpeg;base64,'+bytes.toString('base64'):
      [scene.id,round,file].join('/');
    const {id,hour,fps,p95,worst}=frame;
    if(fps!=null)measured++;
    if(fps!=null&&(fps<30||worst>100))failed++;
    const old=baseline?.frames.find(f=>f.id===id);
    let before=null;
    if(old&&existsSync(join(root,scene.id,against,file))){
      verifiedFrame(join(root,scene.id,against),old);
      const same=comparable&&matchesCamera(old,frame);
      // Before the live visibility snapshot, only eyeTriangles excluded
      // occluded solids. Keep both sides on the same definition.
      before={image:[scene.id,against,file].join('/'),same,triangles:old.work?.eyeTriangles??old.work?.triangles,fps:old.fps,p95:old.p95,worst:old.worst,hour:old.hour};
    }
    return {id,subject:frame.subject,hour,fps,p95,worst,image,before,triangles:frame.work?.eyeTriangles??frame.work?.triangles,depth:frame.depth,firstTick:frame.firstTick,settlePeak:frame.settlePeak,submission:frame.submission};
  });
  const actions=[];
  for(const [name,m] of Object.entries(record.ascent??record.walk??record.visit??{})){
    if(m?.path)actions.push({name,fps:m.fps,worst:m.worst});
  }
  for(const [name,m] of Object.entries(record.east??{})){
    if(m?.path)actions.push({name:'east '+name,fps:m.fps,worst:m.worst});
  }
  const links=portable?[]:(references[scene.id]??[]).filter(([,file])=>existsSync(join(root,file)));
  if(!portable){
    const addLink=(label,path)=>{
      if(existsSync(join(root,path)))links.unshift([label,path]);
    };
    addLink('Walk with game audio',[scene.id,round,'Walk-Audio.mp4'].join('/'));
    if(scene.id==='market'){
      addLink('Blender and WebGPU · two hours','../market-light/plaza/Athens-Light-'+round+'.html');
      addLink('Afternoon walk · 24 s',[scene.id,round,'Tripods-Walk.mp4'].join('/'));
    }
    if(scene.id==='copyist')
      addLink('Blender and WebGPU · Damon','../street-portrait/'+round+'/Athens-Portrait.html');
  }
  if(!portable&&existsSync(join(directory,'Athens-Comparison.html')))
    links.unshift(['Compare renders',[scene.id,round,'Athens-Comparison.html'].join('/')]);
  const repeats=scene.id!=='market'?[]:visits.map(round=>{
    const run=JSON.parse(readFileSync(join(root,'market',round,'capture.json'),'utf8'));
    if(run.scene!=='market'||run.round!==round||run.width!==1440||run.height!==810)
      throw Error('Mismatched market visit '+round);
    const poses=['opening','jar','hydria'].map(id=>run.frames.find(f=>f.id===id));
    const samples=[...poses,...['approach','retreat','turn'].map(k=>run.walk?.[k])];
    if(samples.some(f=>!Number.isFinite(f?.fps)||!Number.isFinite(f?.worst))||
       poses.some(f=>f.hour!==poses[0].hour))throw Error('Incomplete market visit '+round);
    const turn=run.walk.turn;
    const stages=turn.allocations?.flatMap(e=>e.stages??[]);
    const labels=stages?.length?[...new Set(stages.map(([name])=>name))]:[];
    const created=turn.allocations?.reduce((n,a)=>n+(a.stages?.length??Math.max(0,a.programs)),0);
    return {round,hour:poses[0].hour,rates:samples.map(f=>f.fps),peak:Math.max(...samples.map(f=>f.worst)),
      start:run.timings?.firstFrameDone,turnPeak:turn.worst,created,labels,visible:run.visible===true,
      interruptions:run.interrupted?.length??0};
  });
  data.push({id:scene.id,index:i+1,title:record.title??scene.title,history:sceneHistory(scene),round,views,issues,actions,links,repeats,note:notes.get(scene.id)});
  console.log([i+1,scene.id,round,views.length,Math.min(...views.filter(v=>v.fps!==null).map(v=>v.fps)).toFixed(1),issues.join(', ')].join('\t'));
}
if(!data.length)throw Error('No captures found');
const template=readFileSync(new URL('./city-survey.html',import.meta.url),'utf8');
if(!portable)architectureReport(data,root,name,locations.length);
const record=!portable&&existsSync(join(root,'Architecture-'+name+'.html'))?'Architecture-'+name+'.html':null;
const out=join(root,'Athens-'+name+(portable?'-portable':'')+'.html');
const json=JSON.stringify({data,total:locations.length,missing,record,against}).replaceAll('<','\\u003c');
writeFileSync(out,template.replace('/*REPORT*/null',()=>json));
const clean=data.filter(s=>!s.issues.length).length;
console.log(data.length,'locations,',data.flatMap(s=>s.views).length,'views,',failed,'of',measured,'timed poses outside limits,',clean,clean===1?'location':'locations','without technical flags');
const comparison=compareSurvey(data);
if(comparison.matched)console.log(JSON.stringify(comparison));
console.log(out);
