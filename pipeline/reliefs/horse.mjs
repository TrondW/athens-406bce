// The shares of the horse's bones for every point, for the relief workshop
import fs from 'node:fs';import {sharesAt} from '../../src/game/horse-body.js';import {joints} from '../../src/game/horse-gait.js';
const b=fs.readFileSync(new URL('../../external_assets/pbr/models/animals/horse_standing.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),o=28+n,out=[];
j.meshes[0].primitives.forEach((p,k)=>{const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],s=v.byteStride||12,at=o+(v.byteOffset||0)+(a.byteOffset||0),part=k===3?'mane':'body',r=[];for(let i=0;i<a.count;i++){const q=at+i*s;r.push(sharesAt(b.readFloatLE(q),b.readFloatLE(q+4),b.readFloatLE(q+8),part).flat().map(x=>+x.toFixed(4)))}out.push(r)});
fs.writeFileSync(process.argv[2]??'/Volumes/Loadstar/Code/athens-work/tmp/reliefs/horse.json',JSON.stringify({joints,out}));console.log(out.map(x=>x.length));process.exit(0)
