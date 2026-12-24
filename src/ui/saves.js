// Three places for a story beside the one that is always written, and a story
// as a file, to keep or to take to another computer. Whatever comes in goes
// through the same sieve as the save itself.
import {key,clean,load,save} from '../game/save.js';
import {dayLine} from '../life/hud/moon.js';
import {date,yearLine} from '../life/calendar.js';
export const SLOTS=3;
const slot=i=>key+'.slot'+i,store=()=>globalThis.localStorage;
const acts=['','Act 1, Ashore','Act 2, Four things in a bag','Act 3','Act 4','Act 5'];
/** Where a story stands, in one line. */
export function where(s){
  if(!s?.begun)return 'Nothing yet';
  const name=s.act>5||s.done.includes('bier')?'His life in the city':acts[s.act||1];
  if(!s.life?.open)return name;const d=date(s.life.slot);return name+'. '+dayLine(d)+'. '+yearLine(d);
}
function read(k,box){try{const r=JSON.parse(box.getItem(k));if(!r)return null;const state=clean(r.state);return state.begun?{at:Number.isFinite(r.at)?r.at:0,state}:null}catch{return null}}
export const list=(box=store())=>Array.from({length:SLOTS},(_,i)=>{const s=read(slot(i+1),box);return {n:i+1,empty:!s,at:s?.at??0,where:s?where(s.state):'Empty',state:s?.state??null}});
export function put(n,state=load(),box=store()){if(!state?.begun||n<1||n>SLOTS)return false;try{box.setItem(slot(n),JSON.stringify({at:Date.now(),state}));return true}catch{return false}}
/** Bring a kept story back: it becomes the one that is being played. */
export function take(n,box=store()){const s=read(slot(n),box);return !!s&&save(s.state,box)}
/** The same in the middle of a story. `leave` closes the running one, and closing writes it down once more: so it has to come first, or it
 *  would write itself over the place just taken. What was played last is kept for one step, to go back to (`BEFORE`). */
export const BEFORE='before';
export function swap(n,leave,box=store()){
  const want=read(slot(n),box);if(!want)return false;
  leave?.();const was=load(box);
  if(was.begun)try{box.setItem(slot(BEFORE),JSON.stringify({at:Date.now(),state:was}))}catch{}
  return save(want.state,box);
}
export const before=(box=store())=>{const s=read(slot(BEFORE),box);return s&&{n:BEFORE,at:s.at,where:where(s.state)}};
export function drop(n,box=store()){try{box.removeItem(slot(n))}catch{}}
/** Before another story is begun: the present one goes into the first free place. Returns its number, 0 if there was none to keep, or null if all are full. */
export function keep(box=store()){const s=load(box);if(!s.begun||!s.done.length&&!s.notes.length)return 0;const free=list(box).find(x=>x.empty);return free&&put(free.n,s,box)?free.n:null}
export const text=(state=load())=>JSON.stringify({game:'athens-406',at:new Date().toISOString(),state},null,1);
/** A file somebody chose. Returns the story, or null if it is not one. */
export function parse(t){try{if(typeof t!=='string'||t.length>3e6)return null;const r=JSON.parse(t),s=clean(r?.game==='athens-406'?r.state:r);return s.begun?s:null}catch{return null}}
/** The time of year in which a story stands, for the title. */
export const yearOf=s=>s?.begun&&s.life?.open?yearLine(date(s.life.slot)):null;
