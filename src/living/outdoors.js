// What the sky does to a crowd: how cold the day is and how hard it rains. The
// story sets both from the day (life/weather/index.js); without one they stay
// nought and everybody dresses and sits as in late summer.
//
// The poor man's year in Hesiod: a thick cloak over a long tunic, a felt cap
// that keeps the ears dry, and home before the rain comes down (Works and Days
// 536-560). How many went cloaked or kept indoors is conjecture.
export const outdoors={cold:0,rain:0,
  /** 1 is an ordinary breeze, as in life/weather/days.js. */
  wind:1,
  /** Day of the year, 1 to 365, or null in the late summer without a date. */
  day:null,
  /** (x,z) → true under a roof. Set by the city. */
  under:null};

// Who has to stay, and who sits where the wine or his bed is, stays.
const loose={rest:[.95,.35],quiet:[.95,.35],noon:[.9,.2],forenoon:[.7,.2],daylight:[.6,.1],work:[.40,.05],landing:[.4,.1],water:[.55,.05],evening:[.5,.2]};
/** How many of those who would be out at this hour are: a factor, by what they do and whether a roof is over them. */
export function turnout(when,roofed){
  const {rain,cold}=outdoors;if(!rain&&!cold)return 1;
  const [wet,chill]=loose[when]??[0,0];if(!wet)return 1;
  // The porches fill up when it rains.
  if(roofed)return when==='work'?1:1+.6*rain-.4*chill*cold;
  return (1-wet*Math.min(1,rain*1.8))*(1-chill*cold);
}
/** Work that has its weeks: [first, last] day of the year. */
export const inSeason=days=>!days||outdoors.day===null||outdoors.day>=days[0]&&outdoors.day<=days[1];
/** People in the streets, as a factor. */
export const abroad=()=>(1-.62*Math.min(1,outdoors.rain*1.6))*(1-.12*outdoors.cold);

/** Clothes for the cold, out of what the crowd wears anyway: cloak, cap, the arm in the sleeve. h: dice of the person. */
export function wrapUp(who,h,{load=false,head=false,seated=false,busy=false}={}){
  const c=outdoors.cold;if(!c||who.trousers||who.festive)return who;
  const wears=who.wears??[];
  if(who.sex==='women'){if(!wears.length&&!head&&h(71)<.55*c)who.wears=['veil'];return who}
  if(who.bare&&!busy&&h(71)<.9*c)who.bare=false;
  if(who.age==='child'||who.dress==='himation')return who;
  const more=[...wears];
  if(!head&&!more.some(w=>/^(pilos|petasos|cap|helmet)/.test(w))&&h(73)<.42*c)more.push('pilos');
  if(who.dress==='tunic'&&!load&&!seated&&!busy&&!more.includes('chlamys')&&h(72)<.62*c)more.push('chlamys');
  if(more.length>wears.length)who.wears=more;
  return who;
}
