// Lists every module the city imports, so the browser asks for all of them at
// once instead of finding them one import at a time. Run after adding modules:
//   node tools/preload.mjs          writes src/preload.js
//   node tools/preload.mjs --check  exits 1 if a listed file is gone
// A module missing from the list still loads, only later.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'src/preload.js');
/** Names this version of the city's shaders: every module that writes shader text, and three.js itself. */
export function shadersVersion(list=modules()){
  const sum=createHash('sha256');
  for(const f of [...list].sort()){const code=fs.readFileSync(root+f);if(/three\.(module|core)\.js$/.test(f)||/#include <|onBeforeCompile|glsl|gl_Position|gl_FragColor/.test(code))sum.update(f).update(code)}
  return sum.digest('hex').slice(0,16);
}
const map=JSON.parse(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const resolve=(from,name)=>{
  if(name.startsWith('.'))return path.posix.join(path.posix.dirname(from),name);
  if(name.startsWith('/'))return name;
  if(map[name])return map[name];
  const k=Object.keys(map).filter(k=>k.endsWith('/')&&name.startsWith(k)).sort((a,b)=>b.length-a.length)[0];
  return k?map[k]+name.slice(k.length):null;
};
// athens_main.js asks for these by import(). Found only then, they came one import after the other while the page was busy.
const asked=['/src/core/gl-engine.js','/src/living/living_traffic.js','/src/plants/sward.js','/src/city/lush-streets.js','/src/living/folk-city.js','/src/living/beasts.js',
  '/src/game/hero.js','/src/game/hero-body.js','/src/game/horse-body.js','/src/game/hero-fade.js','/src/game/hero-places.js','/src/world/live-fronts.js','/src/streaming/doorway-herm.js',
  '/src/city/court-green.js','/src/city/grand-garden.js','/src/world/great-grove.js','/src/world/vintage.js','/src/world/pasture-land.js','/src/world/kitchen-gardens.js','/src/world/fruit-garden.js',
  '/src/world/wayside-land.js','/src/world/lyceum-land.js','/src/world/home-plot.js'];
export function modules(entries=['/src/athens_main.js',...asked]){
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
export const listed=()=>JSON.parse(fs.readFileSync(out,'utf8').match(/const city=(\[[\s\S]*?\]);/)[1]);
export const listedStory=()=>JSON.parse(fs.readFileSync(out,'utf8').match(/const story=(\[[\s\S]*?\]);/)[1]);
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--check')){
    const files=JSON.parse(fs.readFileSync(path.join(root,'src/data/early-files.json'),'utf8')).map(f=>f.href),gone=[...listed(),...listedStory(),...files].filter(f=>!fs.existsSync(root+f));
    if(gone.length){console.error('Gone: '+gone.join(' '));process.exit(1)}
  }else{
    const first=modules(['/src/ui/threshold.js']),list=modules().filter(f=>!first.includes(f)),tale=story().filter(f=>!first.includes(f)),files=JSON.parse(fs.readFileSync(path.join(root,'src/data/early-files.json'),'utf8'));
    // First what the building of the city waits for, then what it reads on its way.
    const early=/\/terrain\/|\/baked\/|\/src\/data\/(parthenon|naos|choragos|prize|market_reeds)|\/data\/survey\/|parthenos-head|\/generated\/figures|people\.json|\.js$/;
    // Last of all the cliffs of the rock and the museum pieces, which the city puts in after the visitor has control.
    const need=f=>/\/people|\/dress\//.test(f)?0:/pbr-web|animals\/|\/irradiance\/|\/data\/finishes\//.test(f)?1:/\/models\/[a-z0-9_]+\.glb|\/scans\//.test(f)?3:2;
    // The baked city, and the sources it is checked against, come before all pictures.
    const bake=JSON.parse(fs.readFileSync(path.join(root,'src/data/baked/city.json'),'utf8'));
    files.unshift(...['/src/data/baked/city.json','/src/data/baked/city.bin','/src/data/baked/civic.json','/src/data/baked/civic.bin',...fs.existsSync(path.join(root,'src/data/baked/solids.bin'))?['/src/data/baked/solids.bin']:[],...fs.existsSync(path.join(root,'src/data/baked/shaders.bin'))?['/src/data/baked/shaders.bin']:[],...bake.inputs].filter(h=>!files.some(f=>f.href===h)).map(href=>({href,as:'fetch'})));
    fs.writeFileSync(out,`// Written by tools/preload.mjs. Asks for every module and the first data at once.
// The title and its choices come before all: seven small files. The city is asked for
// when they have run (index.html calls it), or after a second at the latest.
for(const href of ${JSON.stringify(first)}){
  const link=document.createElement('link');link.rel='modulepreload';link.fetchPriority='high';link.href=href;document.head.append(link);
}
window.__SHADERS_VERSION='${shadersVersion(modules())}';
let asked=false;
const askForCity=window.__askForCity=()=>{
if(asked)return;asked=true;
const city=${JSON.stringify(list,null,0).replaceAll('","','",\n"')};
for(const href of city){
  const link=document.createElement('link');link.rel='modulepreload';link.href=href;document.head.append(link);
}
// What the first picture reads, in the order it is wanted, behind the modules.
// Measured by tools/load-lab.mjs --list. Without this the disk or the network
// stands idle while the city is built, and the city then waits for them.
const preload=list=>Promise.all(list.map(([href,as])=>new Promise(done=>{
  const link=document.createElement('link');link.rel='preload';link.as=as;link.crossOrigin='anonymous';link.fetchPriority='low';link.href=href;
  link.onload=link.onerror=()=>{window.__CAME=performance.now();done()};document.head.append(link);
})));
const first=preload(${JSON.stringify(files.filter(f=>early.test(f.href)).map(f=>[f.href,f.as])).replaceAll('],[','],\n[')});
// The rest is read by a second hand (src/core/fetch-worker.js), in the order of need: people, then ground and walls, then things.
// It begins when the files are here without which no building starts. Side by side, these came last on an ordinary line.
const others=${JSON.stringify(files.filter(f=>!early.test(f.href)).sort((a,b)=>need(a.href)-need(b.href)).map(f=>[f.href,f.as])).replaceAll('],[','],\n[')};
Promise.race([first,new Promise(done=>setTimeout(done,15000))]).then(()=>{
try{const hand=new Worker('/src/core/fetch-worker.js');hand.onerror=()=>preload(others);hand.onmessage=()=>{window.__CAME=performance.now()};hand.postMessage({files:others.map(([href])=>href)})}catch{preload(others)}
});
// A second hand prepares the card (src/core/shader-worker.js).
if(!/[?&](renderer=webgpu|shaderstore=0|shaderhelp=0|shaderlog=1)/.test(location.search)&&typeof OffscreenCanvas==='function')window.__SHADER_HELP=(()=>{let linked,drawn,far;const help={linked:new Promise(r=>linked=r),drawn:new Promise(r=>drawn=r),far:new Promise(r=>far=r)},over=()=>{linked();drawn();far()};
  try{
    const hand=new Worker('/src/core/shader-worker.js',{type:'module'});
    hand.onmessage=({data})=>{if(data.times)console.info('[athens] shaders prepared',JSON.stringify(window.__SHADER_HELPED=data));if(data.linked)linked();else if(data.drawn){drawn();hand.postMessage({far:window.__THRESHOLD?.choice!=='begin'})}else over()};
    hand.onerror=over;hand.postMessage({version:window.__SHADERS_VERSION});
  }catch{over()}
  return help;
})();
};
// A phone is asked first (src/ui/fit.js). Nothing large is sent to it on the strength of a slow network.
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
if(!touch)setTimeout(()=>window.__HOLD||askForCity(),1000);
// The story's own code, behind all that: when the city's modules have come, and before anybody can press New story in a city that stands.
{
  const story=${JSON.stringify(tale,null,0).replaceAll('","','",\n"')};
  const read=()=>{for(const href of story){const link=document.createElement('link');link.rel='modulepreload';link.fetchPriority='low';link.href=href;document.head.append(link)}};
  const next=()=>window.__HOLD?window.__HOLD.then(read):read();
  addEventListener('load',next,{once:true});
}
`);
    console.log(list.length+' modules, and '+tale.length+' of the story');
  }
}
