// What things cost, and why it is never quite what they cost last month. Pure
// functions of the thing, the lived day (slot) and what the player himself has
// done to the market. Nothing is remembered here and nothing is thrown by
// chance: the same day always has the same prices. Sources, and what is a
// guess, are in docs/life/PRICES.md.
import {goods} from '../goods.js';
import {slot as at,date} from '../calendar.js';

// ---- the year ----  twelve months from Hekatombaion (July)
const year={
  grain:[.9,.9,1,1.05,1.2,1.35,1.5,1.5,1.4,1.25,1.1,.95],     // cheap on the threshing floor, dear at the bottom of the jar
  green:[.9,.9,1,1,1.1,1.3,1.4,1.3,1.1,.9,.9,.9],
  fish:[.9,.9,1,1,1.2,1.5,1.5,1.3,1.1,1,.9,.9],                // boats stay in when the wind is up
  oil:[1.1,1.1,1.15,1.15,1,.85,.85,.9,.95,1,1.05,1.1],         // pressed from November on
  wine:[1.1,1.15,1,.95,.95,1,1,.85,.85,.95,1,1.05],            // the new jars are opened at the Anthesteria
  wool:[.95,1,1,1.1,1.15,1.15,1.1,1.05,1,.9,.8,.85],           // shorn in spring
  fuel:[.8,.8,.9,1.1,1.3,1.5,1.5,1.4,1.15,1,.9,.8],
  sea:[.95,.9,.95,1.05,1.2,1.3,1.3,1.25,1.05,1,.95,.95],       // what comes by ship: few sail in winter
  build:[1,1,1.1,1.05,.95,.9,.9,.95,1.05,1.1,1.1,1.05],
  seed:[1,1,1.2,1.3,1.2,1,1,1,1,1,1,1],
  beast:[1,1,1.05,1,.95,.9,.9,1,1.15,1.15,1.1,1.05],
  craft:Array(12).fill(1),
};
export const group={
  barley:'grain',wheat:'grain',bread:'grain',beans:'grain',seedbarley:'seed',cutting:'seed',vine:'seed',seeds:'seed',
  onions:'green',garlic:'green',figs:'green',olives:'green',cheese:'green',honey:'green',sausage:'green',garland:'green',
  fish:'fish',eel:'fish',saltfish:'sea',oil:'oil',wine:'wine',chian:'sea',wool:'wool',cloak:'craft',oldcloak:'wool',tunic:'craft',
  wood:'fuel',charcoal:'fuel',timber:'build',brick:'build',stone:'build',tiles:'build',lime:'build',straw:'build',nails:'build',
  pitch:'sea',linen:'sea',papyrus:'sea',incense:'sea',dye:'sea',hide:'sea',rope:'sea',hen:'beast',goat:'beast',piglet:'beast',donkey:'beast',
};

// ---- news ----
// {id, from, to (the first day it is over), goods:{id:factor}, said: what people
// say, soon: what they say the day before. real: something that is known to have
// happened; the rest is ours.
const S=(m,d,y=0)=>at(m,d,y);
export const events=[
  {id:'fleet-timber',real:'Xenophon, Hellenika 1.6.24',from:0,to:S('Pyanopsion',30),goods:{timber:1.25,pitch:1.2,rope:1.2,linen:1.15},said:'They fitted out a hundred and ten ships in thirty days. You can’t get a straight plank anywhere in the harbour now.'},
  {id:'grain-ships',from:S('Boedromion',6),to:S('Boedromion',24),goods:{wheat:.8,bread:.9,barley:.9},soon:'Somebody’s seen the grain ships off Sounion. They’ll be in tomorrow.',said:'The grain ships are in! Eleven of them, and they’re loaded right down.'},
  {id:'mysteries',from:S('Boedromion',18),to:S('Boedromion',24),goods:{piglet:1.5,garland:2,wood:1.2,cloak:1.1},soon:'They’re all off to Eleusis tomorrow, and everybody wants a garland.',said:'They’re off to Eleusis, thousands of them, and there isn’t a garland left in the whole market.'},
  {id:'dye-late',from:S('Pyanopsion',6),to:S('Pyanopsion',24),goods:{dye:1.6,linen:1.2},said:'The boat with the madder’s been stuck at Aigina for nine days. They say the captain’s got a woman there.'},
  {id:'press',from:S('Maimakterion',12),to:S('Maimakterion',30),goods:{olives:.75,oil:.9},soon:'They start pressing tomorrow, up at Acharnai.',said:'They’ve started pressing the olives. You can smell it right down at the gate.'},
  {id:'storm',from:S('Poseideon',12),to:S('Gamelion',1),goods:{fish:2,eel:1.4,saltfish:1.35,wheat:1.2,papyrus:1.3,chian:1.25,pitch:1.2},soon:'The fishermen have pulled their boats right up to the road. They say it’s going to blow tomorrow.',said:'It’s been blowing from the south for three days. Nobody’s going out, and nothing’s coming in.'},
  {id:'lenaia',from:S('Gamelion',12),to:S('Gamelion',18),goods:{wine:1.3,sausage:1.5,garland:1.6,figs:1.2},soon:'It’s the Lenaia tomorrow. If you want sausages, get them tonight.',said:'It’s the Lenaia. There’s a queue for the sausages right round the corner.'},
  {id:'anthesteria',from:S('Anthesterion',12),to:S('Anthesterion',18),goods:{wine:.8,cup:1.5,jug:1.7,garland:1.8,honey:1.3},soon:'They’re opening the new wine tomorrow. All the little ones will want a jug.',said:'The new wine’s open! And the price they’re asking for a child’s jug, it’s daylight robbery.'},
  {id:'dionysia',from:S('Elaphebolion',12),to:S('Elaphebolion',18),goods:{wine:1.25,bread:1.15,garland:1.8,perfume:1.3,cloak:1.15,figurine:1.4},soon:'It’s the Dionysia tomorrow. The inns are full up with islanders.',said:'The city’s full of islanders, and they’re paying whatever anybody asks. It spoils the prices for the rest of us.'},
  {id:'shearing',from:S('Mounichion',12),to:S('Thargelion',1),goods:{wool:.75,cheese:.85},soon:'They’re shearing tomorrow, up behind Hymettos.',said:'The new wool’s in, whole cartloads of it. It’s hardly ever been so cheap.'},
  {id:'fleet-east',from:S('Skirophorion',1),to:S('Metageitnion',30,1),goods:{rope:1.2,saltfish:1.3,barley:1.15,garlic:1.4,onions:1.3},said:'The fleet’s buying up everything for the ships. There are thirty-six thousand rowers, and they all want onions.'},
  {id:'harvest',from:S('Hekatombaion',1,1),to:S('Metageitnion',1,1),goods:{barley:.85,straw:.7},said:'The new barley’s in, as much of it as they could cut before the garrison came down from Dekeleia.'},
  // Lysandros came to the Hellespont late in the summer of 405; the ships were lost there, and with them the grain road.
  {id:'lost-fleet',real:'Xenophon, Hellenika 2.1.27-2.2.4',from:S('Boedromion',12,1),to:S('Maimakterion',1,1),goods:{wheat:1.7,barley:1.6,bread:1.5,beans:1.5,saltfish:1.6,garlic:1.3,oil:1.3,cloak:.8,painted:.6,perfume:.6},said:'The fleet’s lost. That’s where our grain came from. They’re all out buying, as much as they can carry.'},
  {id:'siege',real:'Xenophon, Hellenika 2.2.9-11, 2.2.16, 2.2.21',from:S('Maimakterion',1,1),to:S('Mounichion',18,1),goods:{papyrus:2,incense:2,chian:2,pitch:1.5,dye:1.8,wood:1.6,charcoal:1.8,honey:2,wine:1.6,hide:.8,cloak:.5,oldcloak:.6,tunic:.6,painted:.4,perfume:.35,cup:.7,book:.4,chest:.6,timber:.8,donkey:.5,goat:2,hen:2.4,piglet:2.4,cutting:.5,vine:.5},said:'There’s a hundred and fifty ships across the harbour mouth. Nothing’s coming in. What’s in the city now is all we’ve got.'},
  {id:'peace',real:'Xenophon, Hellenika 2.2.23',from:S('Mounichion',18,1),to:S('Skirophorion',1,1),goods:{wheat:1.1,bread:1.1,barley:1.1,fish:1.1},said:'There are ships in the harbour again. They aren’t ours, but they’ve got grain on board.'},
];
/** What a hungry city pays: rises month by month through the siege. 1 outside it. */
const hunger=[1.7,2.1,2.6,3.0,3.2,3.2];
const eaten={wheat:1,barley:1,bread:1,beans:1,seedbarley:1.1,saltfish:1,cheese:.9,olives:.8,figs:.8,onions:.8,garlic:.7,oil:.7,sausage:.8,fish:.5,eel:.5};
export function siege(s){const a=S('Maimakterion',1,1),b=S('Mounichion',18,1);return s<a||s>=b?0:Math.min(6,1+Math.floor((s-a)/6))}
/** How much of the grain that people want can be had for silver, 0 to 1. Less from month to month of the siege, and on some days none. */
export function supply(s){const w=siege(s);if(w<2)return 1;const none=[.2,.34,.4,.4,.3][w-2];return wobble('grain',s)<none&&!(wobble('grain',s-1)<none&&siege(s-1)>1)?0:[.8,.65,.55,.5,.6][w-2]}
export const running=s=>events.filter(e=>s>=e.from&&s<e.to);
/** What will begin tomorrow, for those who listen today. */
export const coming=s=>events.filter(e=>e.soon&&e.from===s+1);

// ---- place ----  what the harbour has cheaper than the city, and the other way round
export const port={wheat:.8,barley:.9,saltfish:.6,chian:.62,papyrus:.62,incense:.6,dye:.62,linen:.65,hide:.7,rope:.7,pitch:.65,timber:.75,nails:.85,fish:.8,
  oil:1.25,wine:1.2,honey:1.4,figs:1.3,cheese:1.3,olives:1.2,charcoal:1.3,wood:1.4,cup:1.4,jug:1.35,jar:1.3,painted:1.45,lamp:1.3,garland:1.3,wool:1.15,shoes:1.1,knife:1.15};

// ---- the player's own doing ----
/** How many a buyer takes gladly in one day. */
export const lot=id=>{const g=goods[id];return g?.lot??((p=>p<=2?6:p<=5?4:p<=10?3:p<=20?2:1)(g?.price??1))};
/** After `n` of them have been brought lately, the next one is worth this much: each full load brings a third less than the one before. */
export const glut=(id,n=0)=>Math.max(.2,(2/3)**Math.floor(Math.max(0,n)/lot(id)+1e-9));
/** What is left of a glut a lived day later. A lived day is most of a week: half of it has been eaten or carried off. */
export const ease=n=>n<=1?0:Math.floor(n/2);

const wobble=(id,s)=>{let x=2166136261;for(const c of id+':'+s)x=Math.imul(x^c.charCodeAt(0),16777619);x^=x>>>13;return ((Math.imul(x,1274126177)>>>0)%1000)/1000};
/** Everything that works on a price today, as factors with names, the strongest first. For the page, which says why. */
export function reasons(id,s,{place='city'}={}){
  const out=[],m=Math.floor((((s%72)+72)%72)/6),g=group[id]??'craft',y=year[g][m];
  if(y!==1)out.push({k:'season',f:y});
  for(const e of running(s))if(e.goods[id])out.push({k:'news',id:e.id,f:e.goods[id]});
  const w=siege(s);if(w&&eaten[id])out.push({k:'siege',f:1+(hunger[w-1]-1)*eaten[id]});
  if(place==='port'&&port[id])out.push({k:'port',f:siege(s)?1:port[id]});
  return out.sort((a,b)=>Math.abs(Math.log(b.f))-Math.abs(Math.log(a.f)));
}
/** Small coin is halved: there were half obols. Above three obols, whole ones. */
export const round=n=>n<3.25?Math.max(.5,Math.round(n*2)/2):Math.round(n);
/** What one costs on this day, in obols. state: {place:'city'|'port', sold:{id:n}} */
export function priceAt(id,s,state={}){
  const g=goods[id];if(!g?.price)return 0;
  let f=1;for(const r of reasons(id,s,state))f*=r.f;
  if(g.price>=5)f*=.95+.1*wobble(id,s);
  f=Math.max(.35,Math.min(4.6,f));
  return round(g.price*f*Math.max(.75,glut(id,state.sold?.[id]??0)));
}
/** What n of them bring from a man who takes such things. ratio: how much of the price he gives. */
export function takings(id,n,s,{place='city',sold={},ratio=.66}={}){
  const each=priceAt(id,s,{place});let sum=0;const had=sold[id]??0;
  for(let i=0;i<n;i++)sum+=each*ratio*glut(id,had+i);
  return Math.floor(sum+1e-6);
}
/** In a word, for people who do not read tables. */
export function mood(id,s,state={}){const f=priceAt(id,s,state)/(goods[id]?.price||1);return f<.82?'cheap':f<1.2?'':f<1.7?'dear':f<2.5?'very dear':'more than anybody has'}
export const year406=s=>date(s).year;
