// Lists every place outside the wall that the story uses: where its people stand, the steps of
// their matters, the race, errands and walks. The farmhouses are set out while the page starts and
// cannot read the whole story for that, so they read this list (src/data/story-ground.js).
//   node tools/story-ground.mjs          writes it
//   node tools/story-ground.mjs --check  exits 1 if the story has moved since
// Run after a change to a place of the story, then tools/farmsteads.mjs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {packs} from '../src/game/packs.js';
import {neighbours} from '../src/life/people/neighbours.js';
import {isInsideThemistocleanWall} from '../src/city/athens_master_plan.js';

const file=fileURLToPath(new URL('../src/data/story-ground.js',import.meta.url));
export async function storyGround(){
  const found=new Map(),add=(x,z)=>{if(Math.hypot(x,z)<2200&&!isInsideThemistocleanWall(x,z))found.set(Math.round(x)+','+Math.round(z),[Math.round(x),Math.round(z)])};
  // A place is a list that begins with two numbers of the size of the map; lists of places are walked through.
  const walk=(v,seen=new Set())=>{
    if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);
    if(Array.isArray(v)&&typeof v[0]==='number'){if(v.length<5&&typeof v[1]==='number'&&Math.hypot(v[0],v[1])>150)add(v[0],v[1]);return}
    for(const w of Object.values(v))walk(w,seen);
  };
  for(const p of packs)for(const part of [p.spots,p.way,p.cast,p.asks,p.quests])walk(part);
  for(const n of neighbours)for(const a of n.at)add(a[2],a[3]);
  const days=await import('../src/life/days/stage.js'),{threads}=await import('../src/life/dues/threads.js'),{places}=await import('../src/life/trades/places.js'),{sellers}=await import('../src/life/market/sellers.js');
  for(const v of [days.run,days.stages,threads,places,sellers])walk(v);
  return [...found.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export const written=list=>`// Written by tools/story-ground.mjs: places of the story outside the wall, [x, z] in whole metres.
export const storyGround=[${list.map(p=>JSON.stringify(p)).join(',')}];
`;
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const list=await storyGround(),text=written(list);
  if(process.argv.includes('--check')){if(!existsSync(file)||readFileSync(file,'utf8')!==text){console.error('The story has moved. Run node tools/story-ground.mjs');process.exit(1)}}
  else{writeFileSync(file,text);console.log(list.length,'places of the story outside the wall')}
  process.exit(0);
}
