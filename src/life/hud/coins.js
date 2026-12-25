// Attic silver, drawn as line on metal. All four carry the owl; the size tells
// them apart, as it does in the hand: about 24, 15, 12 and 9 millimetres.
import {coins,say} from '../money.js';
const size={owl:46,drachma:32,half:26,obol:20},names={owl:'an owl, four drachmas',drachma:'a drachma',half:'three obols',obol:'an obol'};
const owl='<path d="M21 14c-5 1-8 6-7 13 1 6 4 9 8 11l4 4 1-5c5-3 7-9 5-15-1-6-5-9-11-8z"/><path d="M15 17c3-3 12-4 16 0M18 38l-1 5M23 40l0 4M19 27c2 4 6 6 10 6M18 31c2 3 5 4 8 5"/><circle cx="19.5" cy="20.5" r="3"/><circle cx="27" cy="20" r="3"/><circle cx="19.7" cy="20.6" r=".9" fill="#1b2214"/><circle cx="26.8" cy="20.1" r=".9" fill="#1b2214"/><path d="M23 22l.6 3 1-3"/>';
const letters='<path d="M37 14l2.6-5 2 5.3M37.8 12.4h3"/><circle cx="41" cy="22" r="2.6"/><circle cx="41" cy="22" r=".5"/><path d="M42.8 29.5l-4 .4.5 5.6 4-.4M39 32.6l3-.3"/><path d="M9 13c2-3 4-4 7-4M9 13c0-3 1-4 3-5M12 10c0-2 1-3 3-3"/>';
export const coinMark=kind=>`<svg viewBox="0 0 52 52" width="${size[kind]}" height="${size[kind]}" role="img" aria-label="${names[kind]}"><path d="M25 2C37 1 49 10 50 24 51 38 41 50 27 50 13 51 2 41 2 27 1 14 11 3 25 2z" fill="#c6cfcc" stroke="#4c574a" stroke-width="1.4"/><path d="M11 9c-6 7-8 17-4 27" fill="none" stroke="#fafcfb" stroke-width="2.4" stroke-linecap="round"/><g fill="none" stroke="#1b2214" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${kind==='owl'||kind==='drachma'?letters:''}<g transform="${kind==='owl'||kind==='drachma'?'':'translate(-3 -4) scale(1.22)'}">${owl}</g></g></svg>`;
/** The coins of a sum in a row. More than nine are not drawn one by one. */
export function pile(h,obols,most=9){
  const c=coins(obols),el=h('span.coins',{role:'img','aria-label':say(obols)});let n=0,html='';
  for(const kind of ['owl','drachma','half','obol'])for(let i=0;i<c[kind]&&n<most;i++,n++)html+=coinMark(kind);
  el.innerHTML=html;return el;
}
