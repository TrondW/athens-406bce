// The part of the save that belongs to his life in the city: money, goods,
// days, his name, his house. Anything that cannot be read falls back.
import {START} from './calendar.js';
export const fresh=()=>({v:1,open:false,slot:START,hour:null,obols:0,earned:0,accounts:[],goods:{},stash:{},name:{},deeds:[],skill:{},
  fed:1,bites:0,job:null,made:null,turn:false,slept:'',since:{},debts:[],book:{},lessons:[],people:{},ordinary:{year:0,sum:0},news:[],tips:[],plug:{}});
const bad=new Set(['__proto__','constructor','prototype']);
/** Plain data only, not too deep and not too much of it. */
export function plain(v,depth=6){
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='number')return Number.isFinite(v)?v:0;
  if(typeof v==='string')return v.slice(0,400);
  if(depth<=0||typeof v!=='object')return null;
  if(Array.isArray(v))return v.slice(0,600).map(x=>plain(x,depth-1));
  const out={};let n=0;for(const [k,x] of Object.entries(v)){if(bad.has(k)||k.length>80||++n>900)continue;out[k]=plain(x,depth-1)}return out;
}
const counts=(o,max=1e6)=>Object.fromEntries(Object.entries(o&&typeof o==='object'&&!Array.isArray(o)?o:{}).filter(([k,n])=>!bad.has(k)&&k.length<60&&Number.isFinite(n)&&n>0).map(([k,n])=>[k,Math.min(max,n)]));
const list=(a,n,ok)=>Array.isArray(a)?a.filter(ok).slice(-n).map(x=>plain(x,4)):[];
const whole=(n,least,most,other)=>Number.isInteger(n)&&n>=least&&n<=most?n:other;
// The best piece of the day. A save from before it was kept says at least where he was paid that day.
function made(raw){
  const ok=(slot,id,score)=>Number.isInteger(slot)&&slot>=0&&slot<=2000&&typeof id==='string'&&id.length<40&&Number.isFinite(score)?{slot,id,score:Math.max(0,Math.min(1,score))}:null;
  if(raw.made!==undefined)return raw.made&&typeof raw.made==='object'?ok(raw.made.slot,raw.made.id,raw.made.score):null;
  const day=raw.plug?.trades?.day,id=Array.isArray(day?.paid)?day.paid.at(-1):null;return id&&day.slot===raw.slot?ok(day.slot,id,.6):null;
}
export function clean(raw){
  const s=fresh();if(!raw||typeof raw!=='object'||raw.v!==1)return s;
  s.open=raw.open===true;s.slot=whole(raw.slot,0,2000,START);s.hour=Number.isFinite(raw.hour)?((raw.hour%24)+24)%24:null;
  s.obols=whole(raw.obols,0,1e8,0);s.earned=whole(raw.earned,0,1e9,0);s.fed=Number.isFinite(raw.fed)?Math.max(0,Math.min(1,raw.fed)):1;
  s.bites=whole(raw.bites,0,40,0);s.job=typeof raw.job==='string'?raw.job.slice(0,40):null;s.slept=raw.slept==='home'||raw.slept==='out'?raw.slept:'';
  s.made=made(raw);s.turn=raw.turn===true;
  s.goods=counts(raw.goods,9999);s.stash=counts(raw.stash,99999);s.name=counts(raw.name,100);s.skill=counts(raw.skill,100);
  s.accounts=list(raw.accounts,60,a=>Array.isArray(a)&&Number.isFinite(a[0])&&Number.isFinite(a[1]));s.deeds=list(raw.deeds,80,a=>Array.isArray(a)&&a.length===4);
  s.debts=list(raw.debts,20,d=>d&&typeof d==='object'&&Number.isFinite(d.obols)&&Number.isFinite(d.due));
  for(const k of ['since','book','people','plug'])if(raw[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k]))s[k]=plain(raw[k]);
  const o=raw.ordinary;if(o&&typeof o==='object')s.ordinary={year:whole(o.year,0,100,0),sum:Number.isFinite(o.sum)?Math.max(0,Math.min(200,o.sum)):0};
  for(const k of ['lessons','news','tips'])s[k]=Array.isArray(raw[k])?plain(raw[k],3).slice(-200):[];
  return s;
}
