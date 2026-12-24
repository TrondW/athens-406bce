// The Attic year. The game lives six days of every month: the new moon, four
// days between, and the last, which the Athenians called "old and new". On
// that day interest and debts fell due (Aristophanes, Clouds 1131-1200).
//
// A slot is one lived day, counted from the new moon of Hekatombaion in the
// year of Kallias (406/5). Months began with the visible new moon, so the
// modern months beside them are near, not exact. Whether 406/5 had a
// thirteenth month is not known; none is assumed.
export const PER=6;
export const months=[
  {name:'Hekatombaion',greek:'Ἑκατομβαιών',near:'July',month:7},{name:'Metageitnion',greek:'Μεταγειτνιών',near:'August',month:8},
  {name:'Boedromion',greek:'Βοηδρομιών',near:'September',month:9},{name:'Pyanopsion',greek:'Πυανοψιών',near:'October',month:10},
  {name:'Maimakterion',greek:'Μαιμακτηριών',near:'November',month:11},{name:'Poseideon',greek:'Ποσειδεών',near:'December',month:12},
  {name:'Gamelion',greek:'Γαμηλιών',near:'January',month:1},{name:'Anthesterion',greek:'Ἀνθεστηριών',near:'February',month:2},
  {name:'Elaphebolion',greek:'Ἐλαφηβολιών',near:'March',month:3},{name:'Mounichion',greek:'Μουνιχιών',near:'April',month:4},
  {name:'Thargelion',greek:'Θαργηλιών',near:'May',month:5},{name:'Skirophorion',greek:'Σκιροφοριών',near:'June',month:6},
];
// The day of the month each slot stands for, and what people called it.
const dates=[1,6,12,18,24,30];
const called=['New moon','The 6th, waxing','The 12th, near full moon','The 18th, past the middle','The 24th, waning','Old and new'];
export const START=8; // 12 Metageitnion, 406 BCE: he comes ashore
// The sky of the lived days is the real one. Each month begins on the evening
// on which the crescent can first be seen after sunset: the true new moons of
// 406 to 404 BCE, reckoned with src/geo/ephemeris.js (test/lived-sky.test.mjs
// does it again), in the calendar of today, year -405 being 406 BCE. The
// moon is then of itself as old as the day of the month. That Hekatombaion of
// this year began with the moon of 25 July is the usual reckoning, not a record.
const evenings=[[-405,7,25],[-405,8,23],[-405,9,21],[-405,10,20],[-405,11,19],[-405,12,18],[-404,1,17],[-404,2,16],[-404,3,16],[-404,4,15],[-404,5,15],[-404,6,14],
  [-404,7,13],[-404,8,12],[-404,9,10],[-404,10,9],[-404,11,7],[-404,12,7],[-403,1,5],[-403,2,4],[-403,3,5],[-403,4,4],[-403,5,4],[-403,6,3],[-403,7,2]];
// The feast of the moon cakes was on the 16th of Mounichion. The lived day that
// stands for it has the sky of the eve, when the full moon is up before sunset.
const feastNight=s=>((s%72)+72)%72===9*PER+2?14:0;
const lengths=[31,28,31,30,31,30,31,31,30,31,30,31];
/** The date of a lived day as the sky needs it: {astronomicalYear,month,day}. */
export function skyDate(s){
  const m=Math.floor(s/PER),i=((s%PER)+PER)%PER,n=evenings.length-1,k=m<0?0:m<n?m:12+(m-12)%12;
  // "Old and new" is the day before the next crescent, whether the month had 29 days or 30.
  const [y,a,b]=evenings[i===PER-1?k+1:k];let year=y,month=a,day=b+(i===PER-1?-1:(feastNight(s)||dates[i])-1);
  const long=()=>lengths[month-1]+(month===2&&year%4===0?1:0);
  while(day>long()){day-=long();if(++month>12){month=1;year++}}
  if(day<1){if(--month<1){month=12;year--}day+=long()}
  return {astronomicalYear:year,month,day};
}
// Sunrise and sunset at Athens on the 1st and the 16th of each month, in the
// sun's own hours: the same reckoning, for 406 BCE.
const rises=[7.41,7.37,7.19,6.91,6.61,6.22,5.79,5.41,5.06,4.78,4.60,4.54,4.59,4.75,4.98,5.22,5.48,5.72,5.97,6.23,6.53,6.82,7.09,7.30];
const sets=[16.92,17.15,17.43,17.69,17.89,18.11,18.33,18.53,18.74,18.96,19.16,19.30,19.35,19.30,19.12,18.85,18.49,18.12,17.74,17.38,17.05,16.84,16.73,16.76];
/** When the sun rises and sets on a date: {rise,set}. */
export function sunOf({month,day}){
  const u=(month-1)*2+(day-1)/15.2,i=Math.floor(u)%24,f=u-Math.floor(u),at=t=>+(t[i]+(t[(i+1)%24]-t[i])*f).toFixed(3);
  return {rise:at(rises),set:at(sets)};
}
// Nobody in the city counted hours: a day was light, a full market, the lamps.
// So an hour here is a part of the light, as long in winter as the winter day
// allows. Sunrise and sunset keep the hours that they have in the late summer
// in which all of this was written, and with them the gates, the lamps, the
// shops and every errand. Only the engine asks for the sun's own hour
// (sunHour in src/geo/ephemeris.js), and the clock runs faster through a
// short day (paceOf).
export const LIGHT={rise:5.15,set:18.93};
/** Hours of the city that go by in one hour of the sun. */
export function paceOf(s,hour){
  const {rise,set}=sunOf(skyDate(s)),day=LIGHT.set-LIGHT.rise,lit=hour>=LIGHT.rise&&hour<LIGHT.set;
  return lit?day/(set-rise):(24-day)/(24-set+rise);
}
export const slot=(month,day=1,year=0)=>{ // slot('Gamelion',12) is Gamelion 12 of 405
  const m=typeof month==='number'?month:months.findIndex(x=>x.name===month);
  return (year*12+m)*PER+dates.findIndex(d=>d>=day);
};
export function date(s){
  const m=Math.floor(s/PER),i=((s%PER)+PER)%PER,k=months[((m%12)+12)%12],year=Math.floor(m/12);
  return {slot:s,month:k,day:dates[i],index:i,called:called[i],due:i===PER-1,newMoon:i===0,year,archon:['Kallias','Alexias','Eukleides'][year]??'',bce:406-year-(m%12>=6?1:0),
    sky:skyDate(s)};
}
/** Days from this lived day to the next: the lived day itself and those that pass in one night's reckoning. */
export const span=s=>[5,6,6,6,6,1][((s%PER)+PER)%PER];
/** How the year stands: for crops, grass, prices and clothes. */
export const season=s=>['summer','summer','autumn','autumn','winter','winter','winter','spring','spring','spring','summer','summer'][Math.floor(((s%72)+72)%72/PER)];
/** How green the land is, for src/world/green-ground.js: brown until the first heavy rain at the start of Pyanopsion, greenest in Elaphebolion. */
export const green=s=>{
  const k=(((s%72)+72)%72)/PER,m=Math.floor(k),at=[1,1,1,1,1.5,1.58,1.6,1.68,1.8,1.76,1.36,1.06];
  return +(at[m]+(at[(m+1)%12]-at[m])*(k-m)).toFixed(3);
};
// The months run from new moon to new moon, so these are near enough.
const parts=['High summer','Late summer','Early autumn','Autumn','Late autumn','Early winter','Midwinter','Late winter','Early spring','Spring','Late spring','Early summer'];
/** "Late autumn, 406 BCE" */
export const yearLine=d=>parts[months.indexOf(d.month)]+', '+d.bce+' BCE';
/** "12 Metageitnion" and friends */
export const sayDate=s=>{const d=date(s);return d.day+' '+d.month.name};
/** How old the moon is, in days, at nightfall on a day of the month. The sky and the journal both follow it. */
export const moonAge=day=>day+.5;
