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
const bowls=['Hagne’s left a bowl of beans on the step. The bowl’s got blue thumbs all round the edge.','Melinna’s sent her boy up with the end of a loaf. “I didn’t bite it,” he said. Nobody had asked him.','Krates knocked, and he had a pot of lentils with him. He said he’d only come to look at the hinges.','Somebody’s put a bowl of barley inside the door. It’s Myrto’s bowl. She says she’s got no idea how it got there.','Sostratos came round with half of what he had. It was four figs and an onion, and they had two figs each.'];
/** Whoever was hungry the last time finds a bowl on his step. */
export function bowl(life,m,short,report){if(!(short>0)||!m.lean||!siege(life.s.slot))return 0;report.push({kind:'food',text:bowls[life.s.slot%bowls.length]});return short}
const line=(life,n)=>{
  const [me,mikon,,,phanes]=gave(life);
  if(n>=DAYS)return 'Myrto’s turned the jar upside down and swept it out with a feather.';
  if(n<9)return 'It’s still full up to the shoulder.';
  if(n<20)return mikon>=.55?'Mikon’s up again.':mikon>=.4?'Mikon’s got a cough, but he’s eating.':'Mikon’s lying down in the daytime.';
  if(n<30)return phanes>=.4?'Phanes has caught six small fish. By the evening it was sixty.':'Phanes doesn’t run up the stairs any more.';
  return me>=.55?'You can hear the scoop scraping on the bottom.':'You can hear the scoop scraping on the bottom. He’s had to make a new hole in his belt.';
};
/** The morning says how the jar stands, and what there was to buy. */
export function dawn(life,m,report){
  const s=life.s.slot;m.lean=life.s.fed<1;const n=jarDay(m,s),was=jarDay(m,s-1);
  if(n>1&&(n<=DAYS||was<=DAYS&&was>0))report.unshift({kind:'jar',text:'Day '+Math.min(n,DAYS)+' of 40. '+line(life,n)});
  if(siege(s)&&supply(s)===0)report.push({kind:'market',text:'There’s no grain in the market today, not for any money.'});
}
/** The next thing to be had without silver. */
export function offers(see,life,m){
  const s=life.s.slot,h=life.host.hour();if(!siege(s))return;
  const spend=(hours,text)=>life.host.card([{text}],()=>life.host.setHour(life.host.hour()+hours));
  if(h>=6&&h<15&&m.fish!==s)see(spots.river,3,()=>({id:'dues:fish',text:'Fish with Phanes’ line',name:'until the afternoon',skips:true,act:()=>{
    m.fish=s;const n=Math.floor(roll(s,1)*4);if(n)life.stash.add('fish',n,{force:true});life.host.save?.();
    spend(3,n?['','There were a few fish, none of them longer than a finger. It’s one meal. He ran home with it under his cloak.','He got enough small fish for two meals. On the way back a man offered him a ring for them.','He got enough for three meals. He had to sit down on the bank and count them again.'][n]:'He sat there for three hours, and all he caught was a sandal.')}}));
  if(h>=5.5&&h<14&&m.oven!==s)see(spots.oven,2.6,()=>({id:'dues:oven',text:'Fetch wood for Melinna, for a loaf',name:'',skips:true,act:()=>{
    m.oven=s;life.stash.add('bread',2,{force:true});life.name.add('potters',1,'Wood for Melinna’s oven.');life.host.save?.();
    spend(2,'He brought her a broken bench, two shutters and most of a fig tree. She gave him two loaves. She looked up and down the lane first.')}}));
}
