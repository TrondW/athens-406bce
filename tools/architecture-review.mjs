// The audit is independent of technical pass/fail. Use frames from the
// named survey only. The Blender camera studies are identified separately.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {verifiedFrame} from './city-archive.mjs';
import {matchesCamera} from './city-match.mjs';

// Show an earlier model only when the camera and time of day match.
function priorImage(root,scene,note){
  const previous=note.compareRound;
  if(!previous||previous===scene.round||!/^[a-z0-9-]+$/.test(previous))return null;
  const read=round=>{
    const path=join(root,scene.id,round,'capture.json');
    if(!existsSync(path))return null;
    const record=JSON.parse(readFileSync(path,'utf8'));
    return record.scene===scene.id && record.round===round && record.frames.find(f=>f.id===note.view);
  };
  const old=read(previous), current=read(scene.round);
  if(!old||!current||!matchesCamera(old,current))return null;
  verifiedFrame(join(root,scene.id,previous),old);
  return [scene.id,previous,old.id+'.jpg'].join('/');
}

export function architectureReport(data,root,name,total){
  const plates=[];
  const studies=new Set(['attic','bearing','sanctuary','frieze']);
  const reviewed=new Set();
  for(const scene of data){
    for(const note of scene.history.findings){
      const study=scene.id==='parthenon'&&studies.has(note.view);
      const camera=scene.views.find(f=>f.id===note.view);
      const image=study?'../parthenon/'+note.view+'.png':camera?.image;
      if(!image||!existsSync(join(root,image)))continue;
      const href=study?'../parthenon/Parthenon.html#'+
        (note.view==='frieze'?'stone':note.view==='sanctuary'?'east':'bases'):
        'Athens-'+name+'.html#'+scene.id+'/'+camera.id;
      const alternate=study&&note.view==='bearing'?'../parthenon/attic.png':priorImage(root,scene,note);
      plates.push({...note,location:scene.title,scene:scene.id,image,href,study,
        alternate:alternate&&existsSync(join(root,alternate))?alternate:null});
      reviewed.add(scene.id);
    }
  }
  if(!plates.length)return;
  const html=readFileSync(new URL('architecture-review.html',import.meta.url),'utf8');
  const report={plates,survey:'Athens-'+name+'.html',total,reviewed:reviewed.size};
  const json=JSON.stringify(report).replaceAll('<','\\u003c');
  writeFileSync(join(root,'Architecture-'+name+'.html'),html.replace('/*AUDIT*/null',()=>json));
}
