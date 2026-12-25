// Finds the gentlest free ground for every farmhouse outside the wall and writes it down, so that
// the page need not search (gentler() in src/city/athens_neighborhoods.js, about a second).
//   node tools/farm-places.mjs          writes src/data/farm-places.js
//   node tools/farm-places.mjs --check  exits 1 if ground, roads or story have changed since
// Run after a change to the ground, the roads or the plots outside the wall, after
// tools/story-ground.mjs and before tools/farmsteads.mjs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=fileURLToPath(new URL('../src/data/farm-places.js',import.meta.url));
/** The search as the page would do it without the list. */
export async function searchFarms(){
  globalThis.__withoutFarmPlaces=true;globalThis.__withoutFarmsteads=true;const found=globalThis.__farmSearch=new Map(),{warn}=console;console.warn=()=>{};
  await (await import('../test/support/city-rig.mjs')).buildCity({trees:false});
  const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');found.clear();buildAthensNeighborhoods({layoutOnly:true});
  console.warn=warn;return found;
}
export const written=found=>`// Written by tools/farm-places.mjs: {house: [its plot, x, z, yaw]}, the gentlest free ground near the plot.
export const farmPlaces=globalThis.__withoutFarmPlaces?{}:{
${[...found].map(([id,v])=>`  ${JSON.stringify(id)}:${JSON.stringify(v)}`).join(',\n')}
};
`;
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const found=await searchFarms(),text=written(found);
  if(process.argv.includes('--check')){if(!existsSync(file)||readFileSync(file,'utf8')!==text){console.error('The farmhouses would stand elsewhere now. Run node tools/farm-places.mjs');process.exit(1)}console.log('farm places: up to date',found.size)}
  else{writeFileSync(file,text);console.log(found.size,'farmhouses placed')}
  process.exit(0);
}
