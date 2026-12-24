// What time it is for talk: feasts, weather, hour, and what the war has come
// to. Dates follow life/calendar.js; the war follows Xenophon, Hellenica
// 1.6-2.2, and Aristophanes, Frogs (Lenaia 405).
import {slot,date,season} from '../calendar.js';
const F={marathon:['Boedromion',6],mysteries:['Boedromion',18],pyanopsia:['Pyanopsion',6],thesmophoria:['Pyanopsion',12],apatouria:['Pyanopsion',24],chalkeia:['Pyanopsion',30],haloa:['Poseideon',24],lenaia:['Gamelion',12],
  anthesteria:['Anthesterion',12],dionysia:['Elaphebolion',12],delphinia:['Mounichion',6],mounichia:['Mounichion',18],thargelia:['Thargelion',6],skira:['Skirophorion',12],kronia:['Hekatombaion',12],panathenaia:['Hekatombaion',30]};
const feast=new Map(Object.entries(F).map(([id,[m,d]])=>[slot(m,d)%72,id]));
export const fest=s=>feast.get(((s%72)+72)%72)??null;
const at=(m,d,y=0)=>slot(m,d,y);
const war=[
  ['won',0,at('Boedromion',30)],['generals',at('Boedromion',12),at('Pyanopsion',24)],['trial',at('Pyanopsion',24),at('Maimakterion',6)],['regret',at('Maimakterion',6),at('Gamelion',6)],
  ['winter',at('Maimakterion',18),at('Elaphebolion',6)],['frogs',at('Gamelion',18),at('Mounichion',6)],['lysander',at('Elaphebolion',12),at('Skirophorion',12)],['wait',at('Skirophorion',12),at('Boedromion',24,1)],
  ['after',at('Boedromion',24,1),at('Pyanopsion',18,1)],['siege',at('Pyanopsion',6,1),at('Mounichion',18,1)],['walls',at('Mounichion',18,1),1e9],
];
export const warNews=s=>war.filter(([,a,b])=>s>=a&&s<b).map(w=>w[0]);
export const hourName=h=>h<4.5||h>=20.5?'night':h<8?'dawn':h>=11.5&&h<14.5?'noon':h>=17?'evening':null;
export const timeOf=(s,h)=>({war:warNews(s),fest:fest(s),due:date(s).due,season:season(s),hr:hourName(h)});
