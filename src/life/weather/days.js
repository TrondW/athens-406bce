// The weather of every lived day, from the calendar and one fixed seed: the
// same day has the same weather in every telling. Plain numbers by the hour;
// what they do to the light, the ground and the people is elsewhere.
//
// What is known of the weather of Attica, month by month: the means of the
// Observatory of Athens (about 12 days with rain in December and January, 3 in
// September, 1 or 2 in July and August; the first heavy rain in October or
// November; sun on most days even in winter; snow on Parnes and Hymettos some
// days of most winters). Ancient writers have the same year: the north winds
// of high summer and the rains after the Pleiades set (Theophrastus, On Winds;
// Hesiod, Works and Days 414-419, 504-535, 663-677), a night of storm, sleet
// and a wind from the north-east in the winter of 428 (Thucydides 3.22-23),
// and Zeus the Raging, who gave Maimakterion its name (Harpokration).
// Which day had which weather nobody wrote down. That part is ours.
import {slot,months,PER} from '../calendar.js';
const SEED=406;
/** A number from 0 to 1 for a day and a question. */
export function dice(s,k){let n=Math.imul(s+1,0x9e3779b1)^Math.imul(k+SEED,0x85ebca6b);n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
/** Up before a, down after b, each within so many hours. */
const spell=(h,a,b,up,down=up)=>ease((h-a)/up+1)*ease((b-h)/down+1);

// How often a month has which kind of day. The rest are clear.
const chance={
  Hekatombaion:{wind:.42,haze:.15},Metageitnion:{wind:.30,haze:.17,cloud:.05},Boedromion:{haze:.12,cloud:.17,shower:.12},
  Pyanopsion:{cloud:.20,shower:.17,rain:.10,mist:.13},Maimakterion:{north:.15,cloud:.16,mist:.09,shower:.19,rain:.14,grey:.05},
  Poseideon:{north:.24,cloud:.14,shower:.16,rain:.13,grey:.11},Gamelion:{north:.30,cloud:.14,shower:.15,rain:.12,grey:.09},
  Anthesterion:{north:.17,cloud:.18,shower:.18,rain:.08,grey:.06},Elaphebolion:{north:.07,cloud:.20,shower:.17,rain:.05,mist:.07},
  Mounichion:{cloud:.19,shower:.10,haze:.08},Thargelion:{wind:.10,cloud:.10,haze:.12,thunder:.07},Skirophorion:{wind:.25,haze:.15,thunder:.05},
};
/** Every kind there is; the last six belong to days that were told. */
export const kinds=['clear','cloud','haze','mist','wind','north','shower','rain','grey','thunder','south','gale','first','storm','after','blow','dawnrain'];
const wetKinds=new Set(['shower','rain','grey','thunder','storm','after']);
// Days of the story that were told with a weather of their own.
const told=new Map([
  [['Metageitnion',12],'clear'],[['Metageitnion',18],'clear'],[['Boedromion',12],'clear'],
  [['Pyanopsion',1],'first'],[['Pyanopsion',18],'cloud'],[['Maimakterion',6],'storm'],[['Maimakterion',12],'after'],[['Maimakterion',18],'blow'],[['Mounichion',12],'clear'],
].map(([d,k])=>[slot(...d),k]));
// The market says of this fortnight that the boats stay in (market/prices.js).
for(const d of [12,18])told.set(slot('Poseideon',d),'south');
// Outdoor feasts of the state: if it rains at all it rains at night.
const feasts=new Set([['Hekatombaion',24],['Boedromion',18],['Pyanopsion',6],['Pyanopsion',12],['Gamelion',12],['Anthesterion',12],['Elaphebolion',12],['Mounichion',12],['Thargelion',6]].map(d=>slot(...d)%72));

function kindOf(s){
  if(told.has(s))return told.get(s);
  const list=chance[months[Math.floor((((s%72)+72)%72)/PER)].name];let x=dice(s,1);
  for(const [k,p] of Object.entries(list)){if(x<p)return k;x-=p}
  return 'clear';
}
/** What kind of day it is. Two wet ones in a row are rare: the second is mostly a clear one with wind. */
export function kind(s){
  const k=kindOf(s);if(told.has(s)||!wetKinds.has(k))return k;
  if(told.get(s+1)==='storm'||wetKinds.has(kindOf(s-1))&&dice(s,2)>.12)return 'north';
  return k;
}
const plans=new Map();
/** The day as a plan: how much cloud, how grey, which showers. */
export function plan(s,k=kind(s)){
  const key=s+k;if(plans.has(key))return plans.get(key);
  const r=i=>dice(s,10+i),cold=/Maim|Pos|Gam|Anth/.test(months[Math.floor((((s%72)+72)%72)/PER)].name);
  // cloud: heaps over a blue sky. grey: [how much, from, to]. rain: [from, to, how much].
  const p={kind:k,cloud:.22*r(0),grey:null,rain:[],mist:null,wind:1+.25*r(1),gust:null,cold};
  if(k==='haze')p.mist=[.20+.14*r(2),10,18.4,3];
  if(k==='mist')p.mist=[.42+.2*r(2),3,8.2+1.2*r(3),1.6];
  if(k==='wind')p.gust=[1.55+.35*r(2),10,18];
  if(k==='north'){p.cloud=.10+.2*r(2);p.gust=[1.6+.35*r(3),5,20]}
  if(k==='south'){p.cloud=.55;p.grey=[.3,5,19];p.mist=[.18,5,20,2];p.gust=[1.8,3,29]}
  if(k==='cloud'){p.cloud=.5+.25*r(2);const a=6+6*r(3);p.grey=[.22+.22*r(4),a,a+4+3*r(5)]}
  if(k==='grey'){p.cloud=.85;p.grey=[.78+.12*r(2),4,19+4*r(3)];if(r(4)<.6){const a=8+8*r(5);p.rain.push([a,a+1+1.5*r(6),.16+.08*r(7)])}}
  if(k==='shower'){
    p.cloud=.55;p.grey=[.25,7,19];p.gust=[1.35,7,20];
    const n=1+Math.floor(3*r(2));for(let i=0,h=6+5*r(3);i<n&&h<26;i++){const long=.5+1.0*r(4+i*3);p.rain.push([h,h+long,.35+.5*r(5+i*3)]);h+=long+2.6+4.5*r(6+i*3)}
  }
  if(k==='rain'){const a=5+17*r(2),b=a+3.5+3.5*r(3);p.cloud=.7;p.grey=[.62,a-3,b+2];p.gust=[1.5+.3*r(4),a-1,b+1];p.rain.push([a,b,.5+.35*r(5)])}
  if(k==='thunder'){const a=14+2.5*r(2);p.cloud=.45;p.grey=[.5,a-1.2,a+1.6];p.gust=[1.7,a-.6,a+1.4];p.rain.push([a,a+.8+.7*r(3),.95])}
  // The first rain of the year: a clear morning, a wall of cloud from the sea, and then all of it at once.
  if(k==='first'){p.cloud=.35;p.grey=[.8,13.4,18];p.gust=[1.75,13.6,17];p.rain.push([14.4,16.6,.95],[21,22.4,.4])}
  // The night in which the wall came down, and the morning after it.
  if(k==='storm'){p.cloud=.75;p.grey=[.85,14,29];p.gust=[1.95,15,29];p.rain.push([17.2,18.4,.45],[19.8,28,.95])}
  if(k==='after'){p.cloud=.42;p.grey=[.72,3,12.2];p.gust=[1.5,3,14];p.rain.push([3,7.3,.6],[9.1,10,.34])}
  // The kiln roof has let the rain in, and the wind is out for the coals.
  if(k==='blow'){p.cloud=.8;p.grey=[.74,3,24];p.gust=[1.85,4,24];p.rain.push([3,6.4,.7],[12,12.9,.22])}
  if(k==='gale'){p.cloud=.3;p.gust=[1.75,3,29]}
  if(k==='dawnrain'){p.cloud=.6;p.grey=[.8,3,11];p.rain.push([4,8.6,.42])}
  if(feasts.has(((s%72)+72)%72))p.rain=p.rain.map(([a,b,n])=>a<20?[a+(b>12?12:20)-0,b+(b>12?12:20)-0,n]:[a,b,n]).filter(x=>x[0]>=19.5&&x[0]<28).slice(0,1);
  if(feasts.has(((s%72)+72)%72)&&p.grey)p.grey=[Math.min(.35,p.grey[0]),p.grey[1],p.grey[2]];
  p.rain=p.rain.map(([a,b,n])=>[a,Math.min(b,29.5),n]);
  plans.set(key,p);if(plans.size>400)plans.delete(plans.keys().next().value);return p;
}
/**
 * The weather at an hour of a lived day. The day begins at four in the
 * morning, so one o'clock at night still belongs to it.
 *   rain   0 to 1     grey   how much of the sun is taken, never less than the rain
 *   cloud  0 to 1     mist   0 to 1      wind  1 is an ordinary breeze
 *   wet    0 to 1     pool   standing water
 */
export function weatherAt(s,hour,k,before){
  const h=hour<4?hour+24:hour,p=plan(s,k),w={kind:p.kind,cold:p.cold,rain:0,grey:0,cloud:p.cloud,mist:0,wind:p.wind,wet:0,pool:0};
  if(p.grey)w.grey=p.grey[0]*spell(h,p.grey[1],p.grey[2],1.6,2.2);
  if(p.mist)w.mist=p.mist[0]*spell(h,p.mist[1],p.mist[2],p.mist[3],1.4);
  if(p.gust)w.wind+=(p.gust[0]-w.wind)*spell(h,p.gust[1],p.gust[2],1.5);
  // What fell last night lies on the stones this morning.
  const last=plan(s-1,before);
  for(const [a,b,n,own] of [...p.rain.map(x=>[...x,true]),...last.rain.map(([a,b,n])=>[a-24,b-24,n,false])]){
    if(own){
      w.rain=Math.max(w.rain,n*spell(h,a,b,.30,.45));
      w.grey=Math.max(w.grey,Math.min(1,.55+.6*n)*spell(h,a-.4,b+.3,.9,1.3));
    }
    const dry=p.cold?3.2:1.9,soak=Math.min(1,.35+.85*n)*ease((h-a+.25)/.55)*(h>b?Math.max(0,1.05*Math.exp(-(h-b)/dry)-.05):1);
    w.wet=Math.max(w.wet,soak);
    if(n>.3)w.pool=Math.max(w.pool,clamp((n-.2)*1.6)*ease((h-a-.1)/1.1)*(h>b?Math.max(0,1.08*Math.exp(-(h-b)/(dry*.8))-.08):1));
  }
  w.grey=Math.max(w.grey,w.rain);w.cloud=Math.max(w.cloud,w.grey);w.mist=Math.max(w.mist,.48*w.rain);
  return w;
}
// The mean of a month in Athens is 9 degrees in January, 12 in March, 14 to 15
// in November and 28 in August. Here 1 is a January day with the wind off
// Parnes, and nought one on which nobody thinks of a cloak.
const chilly=[0,0,0,.22,.55,.82,.92,.78,.50,.20,0,0];
/** How cold it is, 0 to 1. The north wind and the night add to it. */
export function chill(s,hour,k=kind(s)){
  const at=(((s%72)+72)%72)/PER,m=Math.floor(at),mean=chilly[m]+(chilly[(m+1)%12]-chilly[m])*(at-m);
  if(mean<=0)return 0;
  const dark=hour<7.5||hour>18?.10:hour<9.5?.05:0;
  return clamp(mean+(/north|storm|blow|gale|after/.test(k)?.15:0)+(k==='clear'&&hour>11&&hour<16?-.08:0)+dark);
}
/** Hours of rain, weighted by its strength, between two hours of a day (up to 28). */
export function fell(s,from=4,to=28,k){return plan(s,k).rain.reduce((n,[a,b,m])=>n+m*Math.max(0,Math.min(b,to)-Math.max(a,from)),0)}
// Snow lies on the tops of Parnes and Hymettos on some days of the deep
// winter, and never in the city: 0, or how far down it reaches.
export function snow(s){
  const m=months[Math.floor((((s%72)+72)%72)/PER)].name,p={Poseideon:.16,Gamelion:.42,Anthesterion:.20}[m]??0;
  return dice(Math.floor((s+1)/2),7)<p?.45+.55*dice(s,6):0;
}
