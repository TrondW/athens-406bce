// Child of plant-models.test.mjs. Models read their colours once, on import, so
// each palette needs its own process.
import {createHash} from 'node:crypto';
import {species} from '../../src/plants/species.js';
const [ids,change]=[JSON.parse(process.argv[2]),process.argv[3]];
const shift=v=>Array.isArray(v)?v.map(shift):Number.isInteger(v)?v^0x3f3f3f:v;
if(change)for(const id of [...ids,'grass'])for(const k in species[id])if(k!=='outline')species[id][k]=shift(species[id][k]);
const {library}=await import('../../src/plants/library.js');
const digest=made=>{
  const h=createHash('sha1'),walk=v=>{
    if(Array.isArray(v))return v.forEach(walk);
    if(v?.isBufferGeometry){if(v.attributes.color)h.update(new Uint8Array(v.attributes.color.array.slice().buffer))}
    else if(v)h.update(JSON.stringify({color:v.color,
      // Without a canvas a painted spray is one pixel of its middle leaf.
      spray:v.map?.image?.data?.length===4?[...v.map.image.data]:undefined}));
  };
  walk(made);return h.digest('hex');
};
const out={};
for(const id of ids)for(const f of library[id]??[])if(f.make&&f.file!=='plants/curtains.js')out[id+' / '+f.form]=digest(await f.make());
process.send(out,()=>process.exit(0));
