// Lighter meshes of the shared head, for build_kin.py. Uses the city's own reducer.
// node pipeline/kin_lod.mjs JOB.json   {points, uv, jobs:[{index, share, keep, out}]}: files of f4, f4, u1, u4
import {readFileSync,writeFileSync} from 'node:fs';
import * as T from 'three';
import {lighter,lodReady} from '../src/living/people-lod.js';
await lodReady;
const job=JSON.parse(readFileSync(process.argv[2],'utf8')),read=(f,K)=>{const b=readFileSync(f);return new K(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const position=new T.BufferAttribute(read(job.points,Float32Array),3),uv=new T.BufferAttribute(read(job.uv,Float32Array),2);
for(const {index,share,out,keep} of job.jobs){
  const g=new T.BufferGeometry();g.setAttribute('position',position);g.setAttribute('uv',uv);g.setIndex(new T.BufferAttribute(read(index,Uint32Array),1));if(keep)g.userData.keep=read(keep,Uint8Array);
  const s=lighter(g,share).index.array;writeFileSync(out,Buffer.from(Uint32Array.from(s).buffer));console.log(out.split('/').pop(),g.index.count/3,'->',s.length/3);
}
