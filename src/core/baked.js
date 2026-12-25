// Results of long calculations, worked out beforehand by `node tools/bake-city.mjs`.
// A result is used only if the source files it came from are unchanged. The page
// reads them and compares a checksum. If it differs, the page says so once and
// calculates as before. ?bake=0 always calculates.
import {at as addressOf} from './address.js';
const M=0x9e3779b1;
/** A checksum of 53 bits over words (Uint32Array) or text. */
export function checksum(of,seed=0){
  let a=0xdeadbeef^seed,b=0x41c6ce57^seed;const n=of.length,text=typeof of==='string';
  for(let i=0;i<n;i++){const c=text?of.charCodeAt(i):of[i];a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);a=(a<<13)|(a>>>19);b=(b<<11)|(b>>>21)}
  a=Math.imul(a^(a>>>16),M)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),M)^Math.imul(a^(a>>>13),3266489909);
  return ((b>>>0&2097151)*4294967296+(a>>>0)).toString(36);
}
export const sumOf=texts=>checksum(texts.map(t=>checksum(t)).join(' '));
/** Numbers written so that they come back the same, minus nought included. */
export const write=value=>JSON.stringify(value,(k,v)=>v===0&&Object.is(v,-0)?'\u0000-0':v).replaceAll('"\\u0000-0"','-0');

const here=typeof document!=='undefined'&&typeof location!=='undefined'?new URLSearchParams(location.search):null;
const wanted=here&&here.get('bake')!=='0'&&here.get('plan')!=='old'&&here.get('chalkotheke')!=='early';
const get=async(at,as)=>{const r=await fetch(at,{priority:"high"});if(!r.ok)throw new Error(at+' '+r.status);return r[as]()};
/** The baked result `name`, or null when the page has to calculate. */
export async function baked(name){
  if(!wanted)return null;
  try{
    const file=await get(addressOf(`/src/data/baked/${name}.json`),'json'),bin=get(addressOf(`/src/data/baked/${name}.bin`),'arrayBuffer');
    bin.catch(()=>{});
    const found=sumOf(await Promise.all(file.inputs.map(f=>get(f,'text'))));
    if(found===file.sum){
      file.words=new Uint32Array(await bin);
      if(checksum(file.words)!==file.binSum)throw new Error('The numbers do not belong to the plan.');
      return file;
    }
    console.info(`[athens] ${name}: a source file has changed since it was baked, so it is calculated here. Run node tools/bake-city.mjs.`);
  }catch(e){console.info(`[athens] ${name}: no baked file, so it is calculated here. ${e.message}`)}
  return null;
}
