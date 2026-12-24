// How a story about him goes through the city. Once a night everybody who
// knows one passes it to one or two others, and one time in five a word is
// changed on the way. Pure functions over plain data:
//   know = {neighbourId:[fact…]}       at most five facts each
//   fact = {d:deed, how:'saw'|'heard', from:neighbourId|'', at:slot, w:weight, v:'010'}
import {slots,deedOf} from './deeds.js';
export const KEEP=5,WEIGHT=6,TWIST=.2,STRAY=.25;
/** Numbers from a seed, the same ones every time. */
export function dice(seed){let a=Math.imul(seed,2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
/** Put a fact into somebody's head. What he saw himself nobody talks him out of. */
export function learn(know,id,fact){
  const list=know[id]??=[],old=list.find(f=>f.d===fact.d);
  if(old){if(old.how==='saw'||fact.how!=='saw')return false;Object.assign(old,fact);return true}
  list.push(fact);
  if(list.length>KEEP){list.sort((a,b)=>b.w-a.w||b.at-a.at);return list.pop()!==fact}
  return true;
}
export function witness(know,deed,slot,by=deed.by){for(const id of by)learn(know,id,{d:deed.id,how:'saw',from:'',at:slot,w:WEIGHT,v:'0'.repeat(slots(deed.tell).length)})}
/** One word goes wrong: another variant in one slot. */
export function twist(tell,v,roll){
  const all=slots(tell),i=Math.floor(roll()*all.length);if(!all.length||all[i].length<2)return v;
  const now=+v[i]||0,next=(now+1+Math.floor(roll()*(all[i].length-1)))%all[i].length;return v.slice(0,i)+next+v.slice(i+1);
}
/** One night. Returns what was passed on: [{from,to,d,v,twisted}]. */
export function night(know,{slot,ties,seed=slot}){
  const all=Object.keys(ties),roll=dice(seed+11),said=[],before=Object.entries(know).map(([id,l])=>[id,l.slice()]);
  for(const [id,facts] of before){
    // The heaviest first; among equals what is newest. After a week and more nobody brings it up.
    const f=facts.filter(f=>f.w>1&&slot-f.at<9).sort((a,b)=>b.w-a.w||b.at-a.at)[0],to=ties[id]??[];if(!f||!to.length)continue;
    const n=roll()<.55?1:2,first=Math.floor(roll()*to.length);let told=0;
    for(let k=0;k<to.length&&told<n;k++){
      // Mostly those they always talk to; now and then whoever stands beside them at the fountain.
      let o=to[(first+k)%to.length];if(roll()<STRAY)o=all[Math.floor(roll()*all.length)];if(o===f.from||o===id)continue;told++;
      const d=deedOf.get(f.d),v=d&&roll()<TWIST?twist(d.tell,f.v,roll):f.v;
      if(learn(know,o,{d:f.d,how:'heard',from:id,at:slot,w:f.w-1,v}))said.push({from:id,to:o,d:f.d,v,twisted:v!==f.v});
    }
    // What one has told is less of a wonder the next night.
    const mine=know[id].find(x=>x.d===f.d);if(mine&&told)mine.w=Math.max(1,mine.w-1);
  }
  return said;
}
/** Who told him, and who told that one: back to somebody who saw it. */
export function trace(know,id,d){
  const way=[id];let f=know[id]?.find(f=>f.d===d);
  while(f&&f.how==='heard'&&f.from&&!way.includes(f.from)&&way.length<12){way.push(f.from);f=know[f.from]?.find(x=>x.d===d)}
  return way;
}
