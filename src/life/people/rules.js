// Which line somebody says. The lines are text (lines-*.js); a head says when
// they may be said:
//   # topic who,who | key=value,value | …
// A line that not everybody can say has its speakers in front, as [husband] or
// [woman] (voices below). Whatever anybody may say, a child does not: children
// have lines of their own. A line with his name in it is only said by somebody
// who can know it: he has a name in the city, or they have met often enough.
// The most specific line that fits wins: what he has just done, before what he
// carries, before who walks with him, before the weather and the feast, before
// the war, the place, his name here, the trade, and at last anybody's words.
// So that not everybody talks about the same thing, a subject that has just
// been used rests for a while. Pure: no page, no city.
import {kinds} from './lines-kinds.js';
import {city} from './lines-city.js';
import {him} from './lines-him.js';
import {deeds} from './deeds.js';
import {bump} from './lines-bump.js';
import {wearLines} from '../wear/words.js';

export const WEIGHT={again:80,did:64,has:32,carries:32,with:16,new:14,fest:9,due:8,sky:7,him:6,war:5,wear:5,at:4,q:4,stand:3,known:3,hr:2,season:2};
/** Lived days before a line may come back. */
export const REST=3;
/** Which speakers somebody is: his kind, and what follows from it and from the sex. */
const town=['potter','mason','farmer','elder','juror','gentleman','youth','rower','guard','drover','seller','baker'],ladies=['wife','widow','spinner','priestess','baker','seller'];
const slaves=['servant','maid','tutor'],other=[...slaves,'archer','child','porter','water'];
export function voices(kind,sex='men'){
  const v=[kind],w=sex==='women',grown=kind!=='child';if(!grown)return v;
  v.push(w?'woman':'man');if(slaves.includes(kind))v.push('slave');if(!other.includes(kind))v.push('kin');
  const citizen=(w?ladies:[...town,'householder']).includes(kind);if(citizen)v.push('citizen');
  if(!w&&citizen&&kind!=='youth')v.push('voter');
  if(!w&&(citizen&&!['youth','guard'].includes(kind)||kind==='metic'))v.push('husband','parent');
  if(w&&['wife','spinner','baker','seller'].includes(kind))v.push('wife','parent');
  if(['elder','juror','widow'].includes(kind))v.push('old');if(['elder','juror','gentleman'].includes(kind))v.push('master');
  return v;
}
/** Everything that can stand in front of a line. */
export const speakers=['woman','man','slave','kin','citizen','voter','husband','parent','wife','old','master'];
const own=t=>{const m=/^\[([a-z,]+)\] /.exec(t);return m?{text:t.slice(m[0].length),by:m[1].split(',')}:{text:t}};
const line=(head,raw)=>{const o=own(raw);return {...head,...o,named:/\bLykos/.test(o.text),id:hash(o.text)}};
export const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return (h>>>0).toString(36)};
export function parse(text){
  const out=[];let head=null;
  for(const raw of text.split('\n')){
    const l=raw.trim();if(!l)continue;
    if(l[0]==='#'){
      const [first,...rest]=l.slice(1).split('|').map(s=>s.trim()),[topic,who='*']=first.split(/\s+/),when={};
      for(const r of rest){const [k,v='1']=r.split('=');when[k.trim()]=v.split(',').map(s=>s.trim())}
      const score=Object.keys(when).reduce((n,k)=>n+(WEIGHT[k]??0),0)+(who==='*'?0:1);
      head={topic,who:who==='*'?null:who.split(','),when,score,sort:Object.keys(when).sort((a,b)=>WEIGHT[b]-WEIGHT[a])[0]??(who==='*'?'any':'trade')};continue;
    }
    if(!head)throw Error('A line without a head: '+l);
    out.push(line(head,l));
  }
  return out;
}
export const lines=[...parse(kinds),...parse(city),...parse(him),...parse(bump),...parse(wearLines),
  ...deeds.flatMap(d=>d.say.map(text=>line({topic:'greet',who:null,when:{did:[d.id]},score:WEIGHT.did,sort:'did'},text)))];
const byTopic=new Map();for(const l of lines)(byTopic.get(l.topic)??byTopic.set(l.topic,[]).get(l.topic)).push(l);
/** What each key means in the moment. A value may be one word, a list or a set. */
function has(v,list){
  if(v==null||v===false)return false;
  if(v instanceof Set)return list.some(x=>v.has(x));
  if(Array.isArray(v))return list.some(x=>v.includes(x));
  return list.includes(v===true?'1':String(v));
}
export function fits(l,ctx){
  if(l.who?!l.who.includes(ctx.kind):ctx.kind==='child')return false;
  if(l.named&&!ctx.named||l.by&&!l.by.some(b=>(ctx.voices??voices(ctx.kind,ctx.sex)).includes(b)))return false;
  for(const k in l.when)if(!has(ctx[k],l.when[k]))return false;return true}
const rested=(heard,l,slot)=>heard[l.id]===undefined||slot-heard[l.id]>=REST;
/**
 * ctx {kind, at, q, war, hr, sky, season, fest, due, has, carries, with, known, stand, him, did, again,
 *   wear, new: what he has on (life/wear/state.js, tokens),
 *   sex, named: may this person know his name?}
 * heard {id:slot}, kept in the save. tired: the last subjects, changed here.
 */
export function choose(topic,ctx,{heard={},slot=0,roll=Math.random,tired=[],own=null}={}){
  const all=(byTopic.get(topic)??[]).filter(l=>fits(l,ctx)&&rested(heard,l,slot)&&(!own||own(l)));if(!all.length)return null;
  // What he has just done outranks tiredness once; after that it takes its turn too.
  const rank=l=>l.score*(l.sort==='any'||l.sort==='trade'?1:Math.pow(.12,tired.filter(t=>t===l.sort).length));
  let best=-1;for(const l of all)best=Math.max(best,rank(l));
  const top=all.filter(l=>rank(l)>=best-.75),l=top[Math.floor(roll()*top.length)%top.length];
  tired.push(l.sort);if(tired.length>5)tired.shift();
  return l;
}
export function hear(heard,l,slot){heard[l.id]=slot}
export function prune(heard,slot){for(const id in heard)if(slot-heard[id]>=REST)delete heard[id];const all=Object.keys(heard);if(all.length>800)for(const id of all.sort((a,b)=>heard[a]-heard[b]).slice(0,all.length-800))delete heard[id];return heard}
/** Every line of a topic that belongs to this kind of person alone: their facts. */
export const of=(topic,kind)=>(byTopic.get(topic)??[]).filter(l=>l.who?.includes(kind)&&!Object.keys(l.when).length);
