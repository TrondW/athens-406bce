// Which herms he has greeted, and what of it is kept in a save. Plain sums,
// the same for the story (life.mine('herms')) and for whoever walks freely
// (a small box of its own in the browser).
import {herms} from '../../data/herms.js';
export const GREET=2.2,KEY='athens.herms.1';
export const hermById=new Map(herms.map(h=>[h.id,h]));
export const cap=t=>t[0].toUpperCase()+t.slice(1);
/** 'the herm at the Dipylon', 'the herm on the way to the Delphinion', 'the herm halfway to the Academy' */
export const called=h=>h.id==='the-herms'?h.name:'the herm '+(/^(halfway|on|outside|below|above) /.test(h.name)?'':/^the (way|road|hill|south slope|Sacred Way)\b/.test(h.name)?'on ':/^the Street\b/.test(h.name)?'in ':'at ')+h.name;
/** Those a man has long greeted who came ashore at Zea, lives by the Dipylon and has gone to market. */
export const LONG=['dipylon','the-herms','zea'];
//   met    id → the day on which it was first greeted
//   day    id → the day on which it was last greeted
//   told   ids that somebody has only spoken of
//   gift   the find of a day: {slot,id,kind,done}
//   left   how many small things he has left at a herm himself, and on which day the last
//   half   he has half an obol, and waits for the other half
//   said   which words of recognition have been heard
export const fresh=()=>({v:0,met:{},day:{},told:[],gift:null,left:0,leftOn:-1,half:false,askedOn:-1,said:[]});
export function clean(raw){
  const f=fresh();if(!raw||typeof raw!=='object')return f;const n=v=>Number.isFinite(v)?Math.round(v):null;
  f.v=raw.v?1:0;f.left=Math.max(0,n(raw.left)??0);f.leftOn=n(raw.leftOn)??-1;f.half=!!raw.half;f.askedOn=n(raw.askedOn)??-1;
  // An id that this table does not know is kept: another one may.
  for(const k of ['met','day'])if(raw[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k]))for(const [id,v] of Object.entries(raw[k]).slice(0,200))if(id.length<40&&n(v)!==null)f[k][id]=n(v);
  for(const k of ['told','said'])if(Array.isArray(raw[k]))f[k]=[...new Set(raw[k].filter(v=>typeof v==='string'&&v.length<40))].slice(0,200);
  const g=raw.gift;if(g&&typeof g==='object'&&typeof g.id==='string'&&n(g.slot)!==null&&['fig','coin'].includes(g.kind))f.gift={slot:n(g.slot),id:g.id,kind:g.kind,done:!!g.done};
  return f;
}
export const met=(own,id)=>own.met[id]!==undefined;
export const greeted=own=>herms.filter(h=>met(own,h.id));
/** A hermaion: what somebody has left at the foot of a herm, for whoever comes by. One in a day at the most, and only where he has not been that day. */
export function find(own,id,slot){
  if(own.day[id]===slot||own.gift?.slot===slot)return null;
  const n=(Math.imul(slot+11,2654435761)^[...id].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,7))>>>0;
  return n%5<2?own.gift={slot,id,kind:n%3===0?'coin':'fig',done:false}:null;
}
/** What people say when he has greeted so many. Each is said once. */
export const praise=[
  {id:'ten',n:10,who:'A man with a mule',line:'It’s you again! You say good day to all of them, don’t you? My mule stops at every one as well.'},
  {id:'twenty',n:20,who:'A water seller',line:'You know all the corners by now, don’t you? People are always asking me the way. I’ll send them to you.'},
  {id:'all',n:herms.length,who:'An old woman',line:'You’ve been to every one? My husband always wanted to do that. Here, you have this. It used to stand by our door.'},
];
export const due=own=>{const n=greeted(own).length;return praise.filter(p=>n>=p.n&&!own.said.includes(p.id)).at(-1)??null};
/** True the first time. */
export function greet(own,id,slot=0){const first=!met(own,id);if(first){own.met[id]=slot;own.told=own.told.filter(t=>t!==id)}own.day[id]=slot;return first}
export function tell(own,id){if(met(own,id)||own.told.includes(id)||!hermById.has(id))return false;own.told.push(id);return true}
/** A save from before there were herms: those where he has long been (LONG) count as greeted. */
export function begin(own,{been=()=>false,slot=0}={}){if(own.v)return false;own.v=1;for(const id of LONG)if(hermById.has(id)&&been(id))own.met[id]??=slot;return true}
export function near(x,z,r=GREET){let best=null,d=r;for(const h of herms){const e=Math.hypot(h.x-x,h.z-z);if(e<d){d=e;best=h}}return best}
/** For whoever walks without a story. */
export function box(store=globalThis.localStorage){let raw=null;try{raw=JSON.parse(store.getItem(KEY))}catch{}const own=clean(raw);return {own,save(){try{store.setItem(KEY,JSON.stringify(own))}catch{}}}}
