// Lays out the terrace walls on the steep banks between the hill houses.
//   node tools/bank-walls.mjs          writes src/data/bank-walls.js
//   node tools/bank-walls.mjs --check  exits 1 if houses, ways or ground have changed since
// The rules are in src/city/bank-terraces.js. It costs a second, so the city does not do it while loading.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url)),file=root+'src/data/bank-walls.js';
export async function layOut(){
  const real=globalThis.fetch;
  globalThis.fetch=async f=>new Response(readFileSync(root+String(f).replace(/^\.?\/*/,'')));
  try{
    await (await import('../src/world/athens_heightfield.js')).loadAthensTerrain();
    const {planning}=await import('../src/city/bank-terraces.js');planning.on=true;
    (await import('../src/city/athens_neighborhoods.js')).prepareNeighborhoodPlan();
    planning.on=false;return planning.found;
  }finally{globalThis.fetch=real}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {walls,bankCells}=await layOut();
  const text=`// Written by tools/bank-walls.mjs. Conjectural terrace walls: corners [x,z] and the height of the coping.
export const walls=${JSON.stringify(walls).replaceAll('},{','},\n{')};
// Steep ground between houses, 8 m cells: column, then its rows.
export const bankCells=${JSON.stringify(bankCells)};
`;
  if(existsSync(file)&&readFileSync(file,'utf8')===text)console.log('bank walls: up to date,',walls.length);
  else if(process.argv.includes('--check')){console.error('The bank walls are out of date. Run node tools/bank-walls.mjs');process.exit(1)}
  else{writeFileSync(file,text);console.log('bank walls:',walls.length)}
}
