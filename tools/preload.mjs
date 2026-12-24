// Lists every module the city imports, so the browser asks for all of them at
// once instead of finding them one import at a time. Run after adding modules:
//   node tools/preload.mjs          writes src/preload.js
//   node tools/preload.mjs --check  exits 1 if a listed file is gone
// A module missing from the list still loads, only later.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'src/preload.js');
const map=JSON.parse(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const resolve=(from,name)=>{
  if(name.startsWith('.'))return path.posix.join(path.posix.dirname(from),name);
  if(name.startsWith('/'))return name;
  if(map[name])return map[name];
  const k=Object.keys(map).filter(k=>k.endsWith('/')&&name.startsWith(k)).sort((a,b)=>b.length-a.length)[0];
  return k?map[k]+name.slice(k.length):null;
};
export function modules(entries=['/src/athens_main.js','/src/core/gl-engine.js','/src/living/living_traffic.js','/src/plants/sward.js','/src/city/lush-streets.js']){
  const seen=new Set(),queue=[...entries];
  for(let f;(f=queue.shift());){
    if(seen.has(f)||!f.endsWith(".js")||!fs.existsSync(root+f))continue;
    seen.add(f);
    const code=fs.readFileSync(root+f,'utf8').replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
    for(const m of code.matchAll(/^\s*(?:import|export)\b[^'"`;]*?(?:from\s*)?['"]([^'"\n]+)['"]|\}\s*from\s*['"]([^'"\n]+)['"]/gm)){
      const r=resolve(f,m[1]??m[2]);if(r)queue.push(r);
    }
  }
  return [...seen];
}
// The story's own code. It is wanted at the first press of New story or Continue,
// and is asked for once the city's own modules are in, so no picture waits for it.
export const STORY=['/src/game/story-mode.js','/src/game/story-shore.js','/src/game/story-street.js','/src/game/story-hands.js','/src/world/home-plot.js','/src/data/learn/piraeus.js'];
export const story=()=>{const city=new Set(modules());return modules(STORY).filter(f=>!city.has(f))};
export const listed=()=>JSON.parse(fs.readFileSync(out,'utf8').match(/\[[\s\S]*?\]/)[0]);
export const listedStory=()=>JSON.parse(fs.readFileSync(out,'utf8').match(/const story=(\[[\s\S]*?\]);/)[1]);
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--check')){
    const files=JSON.parse(fs.readFileSync(path.join(root,'src/data/early-files.json'),'utf8')).map(f=>f.href),gone=[...listed(),...listedStory(),...files].filter(f=>!fs.existsSync(root+f));
    if(gone.length){console.error('Gone: '+gone.join(' '));process.exit(1)}
  }else{
    const list=modules(),tale=story(),files=JSON.parse(fs.readFileSync(path.join(root,'src/data/early-files.json'),'utf8'));
    // The baked city, and the sources it is checked against, come before all pictures.
    const bake=JSON.parse(fs.readFileSync(path.join(root,'src/data/baked/city.json'),'utf8'));
    files.unshift(...['/src/data/baked/city.json','/src/data/baked/city.bin',...bake.inputs].filter(h=>!files.some(f=>f.href===h)).map(href=>({href,as:'fetch'})));
    fs.writeFileSync(out,`// Written by tools/preload.mjs. Asks for every module and the first data at once.
for(const href of ${JSON.stringify(list,null,0).replaceAll('","','",\n"')}){
  const link=document.createElement('link');link.rel='modulepreload';link.href=href;document.head.append(link);
}
// What the first picture reads, in the order it is wanted, behind the modules.
// Measured by tools/load-lab.mjs --list. Without this the disk or the network
// stands idle while the city is built, and the city then waits for them.
for(const [href,as] of ${JSON.stringify(files.map(f=>[f.href,f.as])).replaceAll('],[','],\n[')}){
  const link=document.createElement('link');link.rel='preload';link.as=as;link.crossOrigin='anonymous';link.fetchPriority='low';link.href=href;document.head.append(link);
}
// The story's own code, behind all that: when the city's modules have come, and before anybody can press New story in a city that stands.
{
  const story=${JSON.stringify(tale,null,0).replaceAll('","','",\n"')};
  addEventListener('load',()=>{for(const href of story){const link=document.createElement('link');link.rel='modulepreload';link.fetchPriority='low';link.href=href;document.head.append(link)}},{once:true});
}
`);
    console.log(list.length+' modules, and '+tale.length+' of the story');
  }
}
