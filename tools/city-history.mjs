// History is reviewed per location, independently of FPS or the look of a frame.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { locations } from './city-scenes.mjs';

const content=value=>typeof value==='string'&&value.trim().length>0;

export function historyProblems(record){
  if(!record)return ['No architectural review for 406 BCE'];
  const reasons=[];
  if(record.yearBCE!==406)reasons.push('Check the construction phase in 406 BCE');
  if(!Array.isArray(record.findings)||!record.findings.length)return [...reasons,'Missing architectural evidence'];
  for(const item of record.findings){
    const label=content(item?.subject)?item.subject.trim():'Unnamed feature';
    if(!content(item?.subject)||!content(item?.evidence)||!content(item?.model))
      reasons.push(label+' · separate the evidence from the model');
    if(!Array.isArray(item?.sources)||!item.sources.length||item.sources.some(url=>
      typeof url!=='string'||!URL.canParse(url)||new URL(url).protocol!=='https:'))
      reasons.push(label+' · missing reference');
    if(!['corrected','verified','interpretation','open'].includes(item?.status))
      reasons.push(label+' · missing assessment');
    if(item?.status==='open')reasons.push(label+' · '+item.model);
  }
  return reasons;
}

export function sceneHistory(scene){
  const path=new URL('../docs/scene-reviews/'+scene.id+'.json',import.meta.url);
  const history=existsSync(path)?JSON.parse(readFileSync(path,'utf8')).history:null;
  return {findings:history?.findings??[],problems:historyProblems(history)};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  let pending=0, open=0, checked=0;
  for(const scene of locations){
    const {findings,problems}=sceneHistory(scene);
    if(!findings.length)pending++;
    else if(problems.length)open++;
    else checked++;
    console.log(scene.id+' · '+(problems.join(' | ')||'Reviewed · '+findings.length+' findings'));
  }
  console.log(checked+' reviewed, '+open+' with open flags, '+pending+' awaiting review');
}
