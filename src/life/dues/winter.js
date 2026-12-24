// The larder of the hungry winter. The jar that he has divided (w-store) is
// eaten from, forty days, as he divided it. When it is empty there is what
// silver still buys, and on some days it buys nothing: then a dish of small
// fish, an errand for a loaf, or a neighbour's bowl is worth something.
//
// Attested: that ships stopped, that grain ran out and that many died of
// hunger (Xenophon, Hellenika 2.2.10-21). The amounts, the fish in the
// Eridanos and every bowl are ours. Nobody at his table dies, and nobody
// there is hungry on two lived days running.
import {date} from '../calendar.js';
import {siege,supply} from '../market/prices.js';
const DAYS=40,NEED=.62; // what a grown man needs in a day, in measures (works/ration.js)
export const spots={river:[-662,-690],oven:[-602.1,-742]};
const dayNo=s=>{const d=date(s);return (d.year*12+Math.floor((s%72)/6))*30+d.day};
const roll=(s,k)=>{let a=Math.imul(s*131+k*17+5,2654435761)>>>0;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return((a^a>>>14)>>>0)/4294967296};
export const fresh=()=>({from:-1,lean:false,fish:-1,oven:-1});
export function clean(r){const f=fresh();for(const k of ['from','fish','oven'])if(Number.isInteger(r?.[k])&&r[k]>=-1&&r[k]<2000)f[k]=r[k];f.lean=r?.lean===true;return f}
/** What he put into each of the six bowls, on average, in measures: Lykos, Mikon, Myrto, Ampelis, Phanes and a friend. */
export function gave(life){const a=String(life.flags['w:gave']??'').split(',').map(n=>+n/100);return a.length===6&&a.every(n=>n>=0&&n<=1)?a:Array(6).fill(.5)}
/** Which day of the forty it is, or 0. */
export const jarDay=(m,s)=>m.from<0?0:dayNo(s)-dayNo(m.from)+1;
export const inJar=(m,s)=>{const n=jarDay(m,s);return n>0&&n<=DAYS};
/** Begins when the jar has been divided. */
export function divide(life,m){if(m.from<0&&siege(life.s.slot)&&life.host.quests?.done?.('w-store'))m.from=life.s.slot}
/** How many days' food the jar puts on his table until the next lived day. */
export function table(life,m,mouths,days){
  divide(life,m);if(!inJar(m,life.s.slot))return 0;
  const left=Math.min(days,DAYS-jarDay(m,life.s.slot)+1),g=gave(life),rest=g.slice(1).reduce((a,b)=>a+b,0)/5;
  return left*(Math.min(1,g[0]/NEED)+(mouths-1)*Math.min(1,rest/NEED));
}
/** What silver finds on the days between, in days of food; null when there is enough for everybody. */
export function toBuy(life,mouths,days){const k=supply(life.s.slot);return k===1?null:Math.floor(mouths*days*k)}
const bowls=['Hagne has left a bowl on the step. It is blue on the inside, and that is not from paint.','Melinna sent her boy up with the end of a loaf. He had not bitten it. He said so before anybody asked.','Krates knocked, put down a pot of lentils, and talked about hinges until it was cold.','Somebody has put a bowl inside the door. It is Myrto’s, and she says that she has no idea.','Sostratos came with half of what he had. He had measured it with a lamp.'];
/** Whoever was hungry the last time finds a bowl on his step. */
export function bowl(life,m,short,report){if(!(short>0)||!m.lean||!siege(life.s.slot))return 0;report.push({kind:'food',text:bowls[life.s.slot%bowls.length]});return short}
const line=(life,n)=>{
  const [me,mikon,,,phanes]=gave(life);
  if(n>=DAYS)return 'Myrto has turned the jar over and swept it out with a feather.';
  if(n<9)return 'It is still full to the shoulder.';
  if(n<20)return mikon>=.55?'Mikon is up again.':mikon>=.4?'Mikon coughs, but he eats what he gets.':'Mikon lies down in the daytime.';
  if(n<30)return phanes>=.4?'Phanes has caught six small fish, and tells it as sixty.':'Phanes has stopped running on the stairs.';
  return me>=.55?'One can hear the scoop on the bottom.':'One can hear the scoop on the bottom. His belt has a new hole.';
};
/** The morning says how the jar stands, and what there was to buy. */
export function dawn(life,m,report){
  const s=life.s.slot;m.lean=life.s.fed<1;const n=jarDay(m,s),was=jarDay(m,s-1);
  if(n>1&&(n<=DAYS||was<=DAYS&&was>0))report.unshift({kind:'jar',text:'Day '+Math.min(n,DAYS)+' of 40. '+line(life,n)});
  if(siege(s)&&supply(s)===0)report.push({kind:'market',text:'There is no grain in the market today, not for silver and not for a silver cup.'});
}
/** The next thing to be had without silver. */
export function offers(see,life,m){
  const s=life.s.slot,h=life.host.hour();if(!siege(s))return;
  const spend=(hours,text)=>life.host.card([{text}],()=>life.host.setHour(life.host.hour()+hours));
  if(h>=6&&h<15&&m.fish!==s)see(spots.river,3,()=>({id:'dues:fish',text:'Fish with Phanes’ line',name:'until the afternoon',skips:true,act:()=>{
    m.fish=s;const n=Math.floor(roll(s,1)*4);if(n)life.stash.add('fish',n,{force:true});life.host.save?.();
    spend(3,n?['','One dish of fish, none longer than a finger. He ran home with it under his cloak.','Two dishes of small fish. Somebody offered him a ring for one of them.','Three dishes. He had to sit down on the bank, and counted them twice.'][n]:'Three hours, and one sandal. It was not even a pair of his own.')}}));
  if(h>=5.5&&h<14&&m.oven!==s)see(spots.oven,2.6,()=>({id:'dues:oven',text:'Fetch wood for Melinna, for a loaf',name:'',skips:true,act:()=>{
    m.oven=s;life.stash.add('bread',2,{force:true});life.name.add('potters',1,'Wood for Melinna’s oven.');life.host.save?.();
    spend(2,'He brought her a bench, two shutters and somebody’s fig tree. She gave him two loaves, and looked up and down the lane first.')}}));
}
