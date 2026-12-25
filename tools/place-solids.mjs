// Reads off every small model of the public places what of it stands in a man's way and what carries him, and writes src/data/place-solids.js.
// node tools/place-solids.mjs [--check]   Run it after a change to a model of place-shapes.js, trade-kit.js, sanctuary-kit.js or gymnasium-kit.js.
import {readFileSync,writeFileSync} from 'node:fs';
import {solidKinds,floorKinds,floorRoom} from '../src/city/public-places.js';
import {placeShape} from '../src/city/place-shapes.js';
import {drawnSolids,drawnFloors} from '../src/core/drawn-solid.js';
const file=new URL('../src/data/place-solids.js',import.meta.url),out={},floors={};
for(const kind of floorKinds()){const f=drawnFloors(placeShape(kind),{room:floorRoom(kind)});if(f.length)floors[kind]=f}
for(const kind of solidKinds())out[kind]=drawnSolids(placeShape(kind),{most:40,floors:floors[kind]});
const rows=o=>'={\n'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n};\n';
const text='// Made by tools/place-solids.mjs from the models themselves. In metres, in the frame of each model.\n// Every solid part: [u, v, half width, half depth, from, to].\nexport const placeSolids'+rows(out)+'// Every raised floor and step: [u, v, half width, half depth, top].\nexport const placeTreads'+rows(floors);
if(process.argv.includes('--check')){const same=readFileSync(file,'utf8')===text;console.log(same?'up to date':'out of date: run node tools/place-solids.mjs');process.exit(same?0:1)}
writeFileSync(file,text);console.log(Object.keys(out).length+' kinds, '+Object.values(out).flat().length+' parts, '+Object.keys(floors).length+' kinds with '+Object.values(floors).flat().length+' floors and steps, '+Math.round(text.length/1024)+' KB');
