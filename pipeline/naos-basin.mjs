// Use the exact two runtime meshes in the Cycles study.
import {basin,basinGeometry} from '../src/arch/naos-basin.js';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=new URL('../out/city-loop/basin/',import.meta.url);
mkdirSync(out,{recursive:true});
const parts={};
for(const [name,geom] of Object.entries(basinGeometry())){
  const pos=geom.attributes.position;
  parts[name]={pos:Array.from(pos.array),indices:geom.index?Array.from(geom.index.array):null};
}
writeFileSync(new URL('basin.json',out),JSON.stringify({basin,parts}));
