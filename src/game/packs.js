// Everything that can happen in the city besides "The Meal Tub", in packs.
// A pack is a module of plain data:
//   quests, scenes, people, things, drawings (figures for the satchel),
//   cast (who stands where and when), asks (who offers a side task),
//   later (things people say once), evidence ({questId:{known:[[a,b,source]],ours}}),
//   lessons ({id:{title,text,source,sure:'attested'|'inferred'|'disputed'}})
// story-mode.js joins them. A pack may leave out what it does not have.
import * as side from './story-side.js';
import * as one from './pack-one.js';
import * as house from './pack-home.js';
import * as market from './pack-market.js';
import * as trades from './pack-trades.js';
import * as peoplePack from './pack-people.js';
import * as four from './pack-four.js';
import * as two from './pack-two.js';
import * as three from './pack-three.js';
import * as five from './pack-five.js';
import * as book from './pack-book.js';
import * as gates from './pack-gates.js';
import * as cella from './pack-cella.js';
import * as wear from '../life/wear/lessons.js';
export const packs=[one,side,house,market,trades,peoplePack,two,three,four,five,book,gates,cella,wear];
const lists=k=>packs.flatMap(p=>p[k]??[]),maps=k=>Object.assign({},...packs.map(p=>p[k]??{}));
export const all={quests:lists('quests'),cast:lists('cast'),asks:lists('asks'),later:lists('later'),
  scenes:maps('scenes'),people:maps('people'),things:maps('things'),drawings:maps('drawings'),evidence:maps('evidence'),lessons:new Map(Object.entries(maps('lessons')))};
/** Two packs must not use the same name for different things. For the tests. */
export function clashes(){
  const out=[];for(const k of ['quests','scenes','people','things','drawings','evidence','lessons']){const seen=new Set();for(const p of packs)for(const id of Array.isArray(p[k])?p[k].map(q=>q.id):Object.keys(p[k]??{})){if(seen.has(id))out.push(k+': '+id);seen.add(id)}}return out;
}
/** Who is about at this moment, id → place or null. Where a scene of the story needs the spot,
 *  whoever only stands there with an errand is away until it is over; `busy` says whose errand is under way. */
export function stepAside(now,busy=()=>false){
  const scene=[...now.values()].filter(c=>c?.with);
  for(const [id,c] of now)if(c&&!c.with&&!busy(c)&&scene.some(o=>o.id!==id&&Math.hypot(o.at[0]-c.at[0],o.at[1]-c.at[1])<1.05))now.set(id,null);
  return now;
}
