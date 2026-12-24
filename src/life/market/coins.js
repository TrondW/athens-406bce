// Two kinds of trouble. (1) Coppers: from 406/5 bronze goes round in the city
// and everybody keeps the silver back (Aristophanes, Frogs 718-737). Sellers in
// the city have to take it, foreign skippers do not. (2) False silver: coins with
// a bronze core under a silver skin. Thousands lay in a hoard found in Piraeus in
// 1902, 15 to 25 per cent too light. Whether these ARE the bronze of the comedy,
// struck by the city itself (J. H. Kroll, GRBS 17, 1976, 329-341), or a forger's
// stock beside plain bronze small change (A. Giovannini, GRBS 16, 1975, 185-190)
// is DISPUTED. The game shows both and lets people argue about it. How many there
// were, the rates and the shares below are game choices.
import {slot} from '../calendar.js';
export const SINCE=slot('Poseideon',1),SCARCE=slot('Boedromion',12,1),values={badowl:24,baddrachma:6};
export const afoot=s=>s>=SINCE;
const grown=s=>Math.max(0,Math.min(1,(s-SINCE)/(SCARCE-SINCE)));
/** How much more than its face a silver obol is worth in coppers. */
export const agio=s=>afoot(s)?Math.round((.12+.33*grown(s))*100)/100:0;
/** The part of a sum that a city seller counts out in coppers: he keeps his silver, too. */
export const inCopper=s=>afoot(s)?.5+.4*grown(s):0;
const hash=(...a)=>{let x=2166136261;for(const c of a.join(':'))x=Math.imul(x^c.charCodeAt(0),16777619);x^=x>>>15;x=Math.imul(x,2246822519);x^=x>>>13;return (x>>>0)/4294967296};
export {hash};
/** Is there a bronze coin among what is counted out to him? Returns 'badowl', 'baddrachma' or null. */
export function among(sum,s,who,n){
  if(!afoot(s)||sum<6)return null;const r=hash('coin',s,who,n);if(r>(sum>=24?.3:.2))return null;
  return sum>=24&&r<.12?'badowl':'baddrachma';
}
/**
 * One coin, seen closely. kind: 'good', 'bad' (silver over bronze) or 'foreign' (good silver with an owl on it, struck
 * somewhere else). Every sign may fail except one: weight never lies about bronze, and a cut never lies at all.
 */
export function strike(seed,kind='good',value=24){
  const r=k=>hash('strike',seed,k),bad=kind==='bad';
  return {seed,kind,value,turn:Math.round(r('t')*50-25),off:[Math.round(r('x')*9-4),Math.round(r('y')*9-4)],wear:r('w'),
    // red at the edge shows on most, not on the fresh ones; an old scratch on a good coin looks nearly the same
    edge:bad?r('e')<.62:false,scratch:!bad&&r('e')<.3,style:kind==='foreign'?1:0,
    ring:bad?(r('r')<.85?'dull':'short'):r('r')<.92?'long':'short',grams:Math.round((value===24?17.1:4.25)*(bad?.76+.08*r('g'):.985+.02*r('g'))*10)/10};
}
/** The tester's tray: n coins, never dull: at least two of each that matters. */
export function tray(seed,n=12,{foreign=true}={}){
  const out=[];for(let i=0;i<n;i++){const r=hash('tray',seed,i);out.push(r<.36?'bad':foreign&&r<.5?'foreign':'good')}
  const need=(k,m)=>{for(let i=0;out.filter(x=>x===k).length<m&&i<n;i++){const j=Math.floor(hash('fill',seed,k,i)*n);if(out[j]==='good')out[j]=k}};need('bad',3);if(foreign)need('foreign',1);
  return out.map((k,i)=>strike(seed+'/'+i,k,hash('v',seed,i)<.75?24:6));
}
/** Does the man behind the counter see it? The better the player's hand, and the busier the stall, the less he sees. */
export const seen=(s,who,n,skill=0,known=false)=>hash('eye',s,who,n)<(known?.62-.08*skill:.5);
