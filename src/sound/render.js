// One take of one voice, brought to a common loudness. Used by the worker, the
// tests and the measuring tool, so all three hear the same thing.
import {voices} from './voices.js';
import {dice,loudest,peak} from './dsp.js';
export const LEVEL=-23,PEAK=.89;                       // LUFS over the loudest 400 ms, unless peaks forbid
export function take(id,i=0,seed=406){
  const v=voices[id],r=dice(id+'/'+i+'/'+seed),made=v.make(r,v.sr,i),chans=Array.isArray(made)?made:[made];
  return {id,i,sr:v.sr,...level(chans,v.sr)};
}
/** Scale in place; says how loud the result is. Recordings pass here too. */
export function level(chans,sr){
  const l=loudest(chans,sr),p=peak(chans)||1e-6,g=Math.min(10**((LEVEL-l)/20),PEAK/p);
  for(const c of chans)for(let i=0;i<c.length;i++)c[i]*=g;
  return {chans,loud:l+20*Math.log10(g)};
}
