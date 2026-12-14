import { writeFile, rename, mkdir } from 'node:fs/promises';
import { cameras } from './studio.mjs';

const [round, ...requested]=process.argv.slice(2);
if (!round || !/^[a-z0-9-]{1,40}$/.test(round)) throw Error('Expected a unique round name');
const views={};
for (const id of requested) {
  if (!Object.hasOwn(cameras,id)) throw Error('Unknown viewpoint '+id);
  views[id]=cameras[id];
}
if (!requested.length && round!=='play') throw Error('Choose at least one viewpoint');
const movie=process.env.MOVIE;
if(movie && !Object.hasOwn(views,movie))throw Error('Movie view must also be a requested viewpoint');
await mkdir('out',{recursive:true});
const channel=process.env.CHANNEL||'';
if(channel&&!/^[a-z0-9-]{1,24}$/.test(channel))throw Error('Invalid studio channel');
const file='out/athens-review'+(channel?'-'+channel:'')+'.json';
await writeFile(file+'.tmp',JSON.stringify({round,views,movie,refresh:!process.env.REUSE,hour:process.env.HOUR ? Number(process.env.HOUR) : undefined,play:round==='play'}));
await rename(file+'.tmp',file);
