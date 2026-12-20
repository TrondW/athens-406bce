// One full-size Cycles still per stop, always in walking order. An
// interrupted plate never replaces the archived .blend or its previews.
import {existsSync,readdirSync,readFileSync,mkdirSync,renameSync,rmSync,statSync,openSync,closeSync} from 'node:fs';
import {dirname,join,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {districtViews,monumentViews} from '../pipeline/district-views.mjs';
import {reviewRoute} from './city-scenes.mjs';
import {renderPlan} from './city-studies.mjs';
import {atomic} from './city-loop.mjs';
import {completeFrame} from './city-frame.mjs';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const source=join(root,'out','city-loop');
const worker=join(root,'pipeline','plate.py');
const scenes=reviewRoute(new URLSearchParams('through=roads&people=0')).route;
const selected={
  parthenon:'v014',market:'study',copyist:'portrait',grove:'shade',tripods:'offerings',
  'choragos-house-south':'inside','house-of-nikias':'inside','weavers-house':'detail',
  'pottery-of-euphronios':'detail','tripods-kapeleion':'inside','bakery-of-kriton':'detail',
  'olive-press-house':'detail','sculptors-atelier':'detail',
  garlands:'thaleia',theatre:'audience',odeion:'porch',peripatos:'court',propylaea:'nike-west',
  erechtheion:'gables',procession:'agora',stoas:'hearth',council:'portico',hephaistos:'porch',
  melite:'v099',kollytos:'v066',kydathenaion:'v069',pnyx:'bema',walls:'v042',dipylon:'outlet',
  kerameikos:'v058',academy:'crossing',olympieion:'drums',ilissos:'v087',lyceum:'v089',roads:'v091',
};
const labels={study:'Painted hydria',portrait:'The market table',shade:'Beneath the olive',
  offerings:'Offerings at the foot of the dedication',inside:'Interior',detail:'Workshop detail'};

export function selections(){
  return scenes.map(scene=>{
    const {id,title}=scene,plan=renderPlan(scene),camera=selected[id];
    if(!plan?.frames.includes(camera))throw Error('Missing Cycles camera at '+id);
    const subject=(districtViews[id]??monumentViews[id]??labels)[camera]||camera;
    return {id,title,subject,camera,dir:plan.dir,prefix:plan.prefix};
  });
}

// A numeric suffix records a later export. A draft, partial or corrupt
// preview cannot displace a previously usable camera.
export function findSource(base,{dir,prefix,camera}){
  const parent=join(base,dir);
  if(!existsSync(parent))return;
  const match=new RegExp('^'+prefix+'(?:-([0-9]+))?$');
  const choices=readdirSync(parent).filter(x=>match.test(x)).sort((a,b)=>
    Number(match.exec(b)[1]??1)-Number(match.exec(a)[1]??1));
  for(const name of choices){
    const folder=join(parent,name);
    if(!statSync(folder).isDirectory())continue;
    const files=readdirSync(folder).filter(n=>/^[a-z0-9_-]+\.blend$/i.test(n));
    if(files.length!==1||!completeFrame(join(folder,camera+'.png')))continue;
    const path=join(folder,files[0]);
    if(statSync(path).size>0)return path;
  }
}

export function settings(args){
  const opt={round:null,width:1920,samples:64,threads:6};
  for(const arg of args){
    const m=/^--(round|width|samples|threads)=([a-z0-9][a-z0-9-]{0,37})$/.exec(arg);
    if(!m)throw Error('Unknown plate option '+arg);
    opt[m[1]]=m[1]==='round'?m[2]:Number(m[2]);
  }
  if(!opt.round||!Number.isInteger(opt.width)||opt.width<640||opt.width>3840||opt.width%16||
     !Number.isInteger(opt.samples)||opt.samples<8||opt.samples>512||
     !Number.isInteger(opt.threads)||opt.threads<1||opt.threads>32)
    throw Error('Supply --round=name, a 16:9 width, 8–512 samples and 1–32 threads');
  return opt;
}

export function saveIndex(folder,options,scenes){
  const {width,samples}=options;
  const payload={title:'Athens · 406 BCE',width,samples,scenes};
  const template=readFileSync(join(root,'tools','city-plates.html'),'utf8');
  if(!template.includes('__PLATES__'))throw Error('Missing plate data slot');
  atomic(join(folder,'Athens-Cycles.html'),template.replace('__PLATES__',()=>
    JSON.stringify(payload).replaceAll('<','\\u003c')));
}

export function renderStills(folder,options,jobs,run,write=saveIndex){
  mkdirSync(folder,{recursive:true});
  const cards=jobs.map(({id,title,subject})=>({id,title,subject,state:'pending',url:null}));
  const manifest=join(folder,'progress.json');
  const receipt=existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):{};
  const stamp=()=>{
    atomic(manifest,JSON.stringify(receipt,null,2)+'\n');
    write(folder,options,cards);
  };
  for(const [i,job] of jobs.entries()){
    const {id,key}=job;
    if(key&&receipt[id]?.key===key&&receipt[id]?.state==='ready'&&completeFrame(join(folder,id+'.png')))
      Object.assign(cards[i],{state:'ready',url:id+'.png'});
  }
  stamp();
  for(const [i,job] of jobs.entries()){
    const {id,key,camera,path}=job;
    if(cards[i].state==='ready')continue;
    const scratch=join(folder,id+'.'+process.pid+'.tmp.png');
    receipt[id]={key,camera,source:path&&relative(source,path),started:new Date().toISOString(),state:'rendering'};
    stamp();
    try{
      if(!path)throw Error('Missing Blender study for '+id);
      run(job,scratch);
      if(!completeFrame(scratch))throw Error('Black or incomplete render for '+id);
      const img=readFileSync(scratch);
      if(img.readUInt32BE(16)!==options.width||img.readUInt32BE(20)!==options.width*9/16)
        throw Error('Unexpected dimensions at '+id);
      renameSync(scratch,join(folder,id+'.png'));
      Object.assign(cards[i],{state:'ready',url:id+'.png'});
    }catch(error){
      cards[i].state='failed';
      receipt[id].error=error.message;
    }finally{
      rmSync(scratch,{force:true});
      Object.assign(receipt[id],{state:cards[i].state,ended:new Date().toISOString()});
      stamp();
    }
  }
  return cards;
}

function main(){
  const options=settings(process.argv.slice(2));
  const {round,width,samples,threads}=options;
  const folder=join(source,'plates',round);
  const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
  const version=createHash('sha256').update(readFileSync(worker)).digest('hex');
  const jobs=selections().map(job=>{
    const path=findSource(source,job);
    const key=path&&JSON.stringify([relative(source,path),statSync(path).mtimeMs,job.camera,width,samples,version]);
    return {...job,key,path};
  });
  const cards=renderStills(folder,options,jobs,({id,camera,path},scratch)=>{
    console.log(new Date().toISOString(),id,camera);
    const log=openSync(join(folder,id+'.log'),'w');
    try{
      const result=spawnSync(blender,['-b','--factory-startup','--disable-autoexec',path,'-t',String(threads),
        '--python-exit-code','1','--python',worker,'--',id,camera,scratch,String(width),String(samples)],
        {cwd:root,stdio:['ignore',log,log],timeout:20*60*1000,killSignal:'SIGKILL'});
      if(result.error)throw result.error;
      if(result.status!==0)throw Error('See '+id+'.log');
    }finally{closeSync(log)}
  });
  const failed=cards.filter(s=>s.state==='failed').map(s=>s.id);
  console.log({locations:cards.length,ready:cards.length-failed.length,failed});
  if(failed.length)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main();
