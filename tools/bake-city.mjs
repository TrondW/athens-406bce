// Works out the long calculations of loading beforehand (src/core/baked.js).
//   node tools/bake-city.mjs          writes src/data/baked/
//   node tools/bake-city.mjs --check  exits 1 if a source has changed since
// Run after any change to the plan of the city, and after a merge. It does
// nothing when the files are still right.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {checksum,sumOf,write} from '../src/core/baked.js';
import {modules} from './preload.mjs';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'src/data/baked');
const terrain=['/external_assets/terrain/athens_terrain_meta.json'];
export const inputsOf=()=>[...modules(['/src/world/city-grading.js']).filter(f=>!f.startsWith('/node_modules/')),...terrain].sort();
export const sumNow=inputs=>sumOf(inputs.map(f=>fs.readFileSync(root+f,'utf8')));
/** Calculates everything, whatever is baked. */
export async function calculate(){
  const real=globalThis.fetch;
  globalThis.fetch=async f=>{const b=fs.readFileSync(root+String(f).replace(/^\.?\/*/,'/'));return {ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
  try{
    const src=f=>import(pathToFileURL(path.join(root,'src',f)).href);
    const {cityPlan}=await src('city/city-plan.js'),{record,changes}=await src('world/city-grading.js');
    // Written before the ground is levelled, which notes a height on each plot.
    const {streets,blocks,lots,sites}=cityPlan(),plan=write({streets,blocks,lots,sites});
    record.on=true;await (await src('world/athens_heightfield.js')).loadAthensTerrain();record.on=false;
    const {before,after,pads}=record;
    return {plan,words:changes(before,after),start:checksum(new Uint32Array(before.buffer,before.byteOffset,before.length)),pads,before,after};
  }finally{globalThis.fetch=real}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  let old=null;try{old=JSON.parse(fs.readFileSync(path.join(dir,'city.json')))}catch{}
  const inputs=inputsOf(),sum=sumNow(inputs),right=old?.sum===sum&&fs.existsSync(path.join(dir,'city.bin'));
  if(right)console.log('baked: up to date');
  else if(process.argv.includes('--check')){console.error('The baked city is out of date. Run node tools/bake-city.mjs');process.exit(1)}
  else{
    const {plan,words,start,pads}=await calculate();fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'city.bin'),new Uint8Array(words.buffer,words.byteOffset,words.byteLength));
    fs.writeFileSync(path.join(dir,'city.json'),`{"sum":${JSON.stringify(sum)},"inputs":${JSON.stringify(inputs)},"binSum":${JSON.stringify(checksum(words))},"ground":${write({start,pads})},"plan":${plan}}\n`);
    for(const f of ['city.json','city.bin'])console.log('baked '+f,(fs.statSync(path.join(dir,f)).size/1e6).toFixed(2)+' MB');
  }
}
