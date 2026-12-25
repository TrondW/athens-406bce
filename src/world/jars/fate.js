// What becomes of a jar: whether it breaks, what was in it, whether something
// lay in it or under it. Drawn once from the jar, the place and the day, so that
// going back and trying again changes nothing. Pure.
//
// Jars for water, wine, oil, grain and olives stood at every door, and people
// kept small things in old ones. Which jar holds what is OURS.
export const hash=(...a)=>{let h=2166136261;for(const c of a.join('/'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);return ((h^h>>>16)>>>0)/4294967296};
/** The same jar is the same jar on every day: what is kept in it. */
const holds={amphora:[['wine',.22],['water',.40],['oil',.55],['grain',.66],['',1]],jar:[['grain',.30],['olives',.50],['water',.68],['',1]],pot:[['olives',.18],['water',.34],['',1]]};
export function contents(kind,key){const u=hash('in',key);return (holds[kind]??holds.jar).find(([,k])=>u<k)[0]}
/** 0 to 1: how likely a jar of this kind is broken by its first fall. */
export function brittle({kind,h,ran=false,drop=0,full=false}){
  return Math.min(.95,Math.max(0,({pot:.30,jar:.24,amphora:.22}[kind]??.2)+(ran?.30:0)+(full?.05:0)+Math.max(0,drop-.3)*1.2)*(h>.85?.5:1));
}
export const breaks=(key,day,o)=>hash('fall',key,day)<brittle(o);
/** What an ordinary jar costs its owner, in obols. */
export const worth={pot:1,jar:2,amphora:3};

// One jar in twelve hides something. Money is the rarest of it.
const RARE=.085,FINDS=[['olives',.20],['figs',.36],['knucklebone',.50],['weight',.62],['ribbon',.71],['scrap',.80],['obol',.93],['ring',1]];
export const things=FINDS.map(f=>f[0]);
/** kind of thing, or null. `under`: only lifted off its place, not broken. */
export function hidden(kind,key,day,{under=false}={}){
  if(hash('find',key,day)>=RARE*(under?.6:1))return null;const u=hash('what',key,day),t=FINDS.find(([,k])=>u<k)[0];
  // What lies under a jar is flat or small; nobody hides olives there.
  return under&&['olives','figs','ribbon'].includes(t)?'obol':t;
}
/** Somebody small who lived behind it. */
export const lodger=(key,day)=>{const u=hash('lodger',key,day);return u<.07?'lizard':u<.11?'mouse':null};
