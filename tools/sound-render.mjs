// Write the city's voices as WAV files, for the ear and for measuring.
//   node tools/sound-render.mjs OUT [voice…]      every take of the voices named, or of all
import {mkdirSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
import {voices} from '../src/sound/voices.js';import {take} from '../src/sound/render.js';
const [out,...ids]=process.argv.slice(2);mkdirSync(out,{recursive:true});
export function wav(chans,sr){
  const n=chans[0].length,c=chans.length,b=Buffer.alloc(44+n*c*2);b.write('RIFF',0);b.writeUInt32LE(36+n*c*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(c,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*c*2,28);b.writeUInt16LE(c*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*c*2,40);
  for(let i=0;i<n;i++)for(let k=0;k<c;k++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,chans[k][i]))*32767),44+(i*c+k)*2);return b;
}
for(const id of ids.length?ids:Object.keys(voices)){const v=voices[id];if(!v)throw Error('no voice '+id);for(let i=0;i<v.n;i++){const t=take(id,i);writeFileSync(join(out,`${id}-${i+1}.wav`),wav(t.chans,t.sr))}}
