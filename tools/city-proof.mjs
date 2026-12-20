import {samePopulation,matchesCamera} from './city-match.mjs';
import {verifiedFrame} from './city-archive.mjs';
// A portable, offline comparison. Use the actual archived WebGPU files.
// node tools/city-proof.mjs market start fired [morning reflect]
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {selectLocation} from './city-scenes.mjs';

const [key,...names]=process.argv.slice(2);
const scene=selectLocation(key);
if(!names.length||names.length%2||names.some(n=>!/^[a-z0-9-]{1,38}$/.test(n)))throw Error('Use pairs of round names');
const root=fileURLToPath(new URL('../out/city-review/'+scene.id+'/',import.meta.url));
const pairs=[];
const photos=new Map();
function archive(name){
  const report=JSON.parse(readFileSync(join(root,name,'capture.json'),'utf8'));
  if(report.scene!==scene.id||report.round!==name)throw Error('Mismatched archive');
  const photosForView=new Map();
  for(const view of scene.views){
    const frame=report.frames.find(f=>f.id===view.id);
    if(!frame)throw Error('Missing '+view.id);
    const image=verifiedFrame(join(root,name),frame).toString('base64');
    photosForView.set(view.id,{...frame,image:'data:image/jpeg;base64,'+image});
  }
  photos.set(name,photosForView);
  return report;
}
for(let i=0;i<names.length;i+=2){
  const a=archive(names[i]), b=archive(names[i+1]);
  const views=scene.views.map(v=>{
    const before=photos.get(a.round).get(v.id),after=photos.get(b.round).get(v.id);
    const matched=samePopulation(a,b)&&matchesCamera(before,after);
    return {id:v.id,before,after,matched};
  });
  const walk=b.walk;
  const ascent=b.ascent;
  const crossing=ascent?.inward&&ascent?.outward?{
    passed:ascent.passed,climb:ascent.climb.fps,enter:ascent.inward.fps,leave:ascent.outward.fps
  }:null;
  const visit=b.visit;
  pairs.push({before:a.round,after:b.round,views,visible:b.visible===true,crossing,
    visit:visit?{passed:visit.passed,out:visit.outbound.fps,back:visit.inbound.fps}:null,
    walk:walk?{passed:walk.passed,in:walk.approach.fps,out:walk.retreat.fps,turn:walk.turn?.fps}:null});
}
const template=readFileSync(new URL('city-proof.html',import.meta.url),'utf8');
const json=JSON.stringify({title:scene.title,pairs}).replaceAll('<','\\u003c');
const path=join(root,names[1],'Athens-Comparison.html');
writeFileSync(path,template.replace('/*DATA*/',()=>json));
console.log(path);
