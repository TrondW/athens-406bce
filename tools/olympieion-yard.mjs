// Finds room for the olives and stones round the unfinished temple of Zeus and
// writes src/data/olympieion-yard.js. Run it again when houses, streets or walls move.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const table=fileURLToPath(new URL('../src/data/olympieion-yard.js',import.meta.url));
if(!fs.existsSync(table))fs.writeFileSync(table,'export const yardRows=[];\n');
const {plantingClearance}=await import('../src/world/house-clearance.js'),{RNG}=await import('../src/core/rng.js');
const {openGround}=await import('../src/data/open-ground.js'),{altar,away,rooms}=await import('../src/world/olympieion-yard-plan.js');
const bands=[[545,634,203,217],[506,641,267.5,289],[637,650,205,280]],count={olive:9,stack:7,drums:8,drum:9,chips:9,block:14};
export function findYard(){
  const r=new RNG('olympieion yard'),free=plantingClearance(),out=[],taken=openGround.filter(o=>typeof o?.[1]==='number');
  for(const [kind,n] of Object.entries(count)){const room=rooms[kind];
    for(let i=0,tries=0;i<n&&tries<240;tries++){
      const [a,b,c,d]=bands[tries%7<3?0:tries%7<6?1:2],x=r.range(a,b),z=r.range(c,d),yaw=r.range(0,6.283),scale=r.range(.82,1.1);
      if(!free(x,z,room*.7,false,true)||away(x,z)<room*.75||Math.hypot(x-altar.x,z-altar.z)<room+4||
        out.some(o=>Math.hypot(o[1]-x,o[2]-z)<rooms[o[0]]+room+.4)||taken.some(o=>Math.hypot(o[1]-x,o[2]-z)<room+3.5))continue;
      out.push([kind,...[x,z,yaw,scale].map(v=>+v.toFixed(2)),i++]);
    }}
  return out;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  // Its own stones must not stand in the way of the search.
  const rows=findYard();fs.writeFileSync(table,`// Written by tools/olympieion-yard.mjs. Conjectural.\nexport const yardRows=[\n${rows.map(o=>'  '+JSON.stringify(o)).join(',\n')}\n];\n`);console.log(rows.length,'places');
}
