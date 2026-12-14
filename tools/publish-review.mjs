// A complete review is one append-only directory. Rebuild with --index.
import {readFile,writeFile,mkdir,readdir,rename,copyFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {cameras} from './studio.mjs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const base = fileURLToPath(new URL('../docs/visual-review/',import.meta.url));
const root = join(base,'rounds');
const arg = process.argv[2];
await mkdir(root,{recursive:true});
const load = async path=>JSON.parse(await readFile(path,'utf8'));
const list = await Promise.all((await readdir(root)).filter(id=>/^[a-z0-9-]+$/.test(id)).map(id=>load(join(root,id,'review.json'))));
list.sort((a,b)=>a.number-b.number);
const prose = value=>typeof value==='string' && value.trim().length>0;
if(arg!=='--index'){
  const round = await load(arg);
  const {id,frames,scores}=round;
  if(!prose(id)||!/^[a-z0-9-]{1,40}$/.test(id)||list.some(r=>r.id===id)) throw Error('Use a new round ID');
  for(const key of ['title','summary','next','method','odyssey','gta']) if(!prose(round[key])) throw Error('Missing '+key);
  for(const key of ['highlights','issues']) if(!Array.isArray(round[key])||!round[key].length||!round[key].every(prose)) throw Error('Invalid '+key);
  if(scores.length!==7||!scores.every(([n,note])=>(n===null||Number.isFinite(n)&&n>=0&&n<=5)&&prose(note))) throw Error('Each criterion needs a score or null and a note');
  if(!Object.keys(frames).length) throw Error('No frames');
  const work=join(root,'.stage-'+id+'-'+process.pid);
  if(round.archive && !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(round.archive)) throw Error('Invalid archive');
  const folder=round.archive?'city-review/'+round.archive:'chrome-review/'+id;
  const source=fileURLToPath(new URL('../out/'+folder+'/',import.meta.url));
  const report=round.archive?await load(join(source,'capture.json')):null;
  if(report){
    if(report.scene+'/'+report.round!==round.archive||report.backend!=='WebGPU')throw Error('Invalid archive report');
    for(const view of Object.keys(frames)){
      const frame=report.frames.find(f=>f.id===view);
      if(!frame || !/^[a-z0-9-]+$/.test(view))throw Error('Unknown camera '+view);
      frames[view]=[frames[view][0],frame.fps??null];
    }
  }
  await mkdir(work);
  for(const [view,[label,fps]] of Object.entries(frames)){
    if((!report && !Object.hasOwn(cameras,view))||!prose(label)||!(fps===null||Number.isFinite(fps)&&fps>0)) throw Error('Invalid view '+view);
    const name=view+'.jpg';
    const photo=join(source,name);
    if(!(await stat(photo)).size || (await readFile(photo)).readUInt16BE(0)!==0xffd8) throw Error('Missing JPEG '+name);
    await copyFile(photo,join(work,name));
    execFileSync('magick',[photo,'-resize','340x240>','-quality','85',join(work,view+'-sm.jpg')]);
  }
  if(round.movie){
    if(!Object.hasOwn(frames,round.movie))throw Error('Missing movie pose');
    await copyFile(join(source,round.movie+'.mp4'),join(work,'motion.mp4'));
  }
  if(round.detail){
    if(!prose(round.detail))throw Error('A comparison needs a caption');
    await copyFile(join(source,'detail.jpg'),join(work,'detail.jpg'));
  }
  round.number=(list.at(-1)?.number??-1)+1;
  round.published=new Date().toISOString();
  await writeFile(join(work,'review.json'),JSON.stringify(round,null,2)+'\n');
  await rename(work,join(root,id));
  list.push(round);
}
const temp=join(base,'rounds.'+process.pid+'.tmp');
await writeFile(temp,'window.athensRounds='+JSON.stringify(list)+';\n');
await rename(temp,join(base,'rounds.js'));
console.log(list.map(r=>r.number+' '+r.id).join(', '));
