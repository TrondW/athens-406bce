import {clean as cleanLife} from '../life/state.js';
// The story's place in this browser. One key, one version. Anything that
// cannot be read is treated as no save at all, and never throws.
export const key='athens.game.1',version=1;
export const fresh=()=>({v:version,begun:false,step:{},done:[],flags:{},items:[],met:[],notes:[],seen:[],tracked:null,act:0,acts:[],hour:null,at:null});

const words=a=>Array.isArray(a)?[...new Set(a.filter(s=>typeof s==='string'&&s.length<200))]:[];
const plain=o=>{
  const out={};
  if(o&&typeof o==='object'&&!Array.isArray(o))for(const [k,v] of Object.entries(o)){
    if(['__proto__','constructor','prototype'].includes(k))continue;
    if(typeof v==='boolean'||typeof v==='string'&&v.length<200||Number.isFinite(v))out[k]=v;
  }
  return out;
};
export function clean(raw){
  const s=fresh();
  if(!raw||typeof raw!=='object'||raw.v!==version)return s;
  s.begun=raw.begun===true;
  for(const k of ['done','items','met','notes','seen'])s[k]=words(raw[k]);
  s.flags=plain(raw.flags);
  // Before the story asked for it by name, only the piece he had spoken told that the hill has heard of the man on the plank.
  if(s.flags.plank===undefined&&['spoken1','spoken2','spoken3'].some(k=>s.flags[k]==='big'))s.flags.plank='said';
  for(const [k,v] of Object.entries(plain(raw.step)))if(Number.isInteger(v)&&v>=0)s.step[k]=v;
  if(typeof raw.tracked==='string')s.tracked=raw.tracked;
  if(Number.isInteger(raw.act)&&raw.act>=0&&raw.act<=60)s.act=raw.act;
  s.acts=Array.isArray(raw.acts)?[...new Set(raw.acts.filter(n=>Number.isInteger(n)&&n>0&&n<=60))]:[];
  // A save from before he had a life in the city simply has none yet.
  if(raw.life)s.life=cleanLife(raw.life);
  if(Number.isFinite(raw.hour))s.hour=((raw.hour%24)+24)%24;
  const a=raw.at;
  if(a&&['x','z','yaw'].every(k=>Number.isFinite(a[k]))&&Math.abs(a.x)<2e4&&Math.abs(a.z)<2e4)s.at={x:a.x,z:a.z,yaw:a.yaw};
  return s;
}
export function load(store=globalThis.localStorage){try{return clean(JSON.parse(store.getItem(key)))}catch{return fresh()}}
export function save(state,store=globalThis.localStorage){try{store.setItem(key,JSON.stringify(state));return true}catch{return false}}
export function erase(store=globalThis.localStorage){try{store.removeItem(key)}catch{}}
