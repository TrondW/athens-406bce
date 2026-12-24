// The year of the plants, in one place: when leaves turn and fall, when flowers
// are open and fruit hangs, how far the ground has greened. Nothing is planted
// or moved. Each plant keeps its model and its colours of late summer, and the
// numbers below are uniforms that its material already reads (year-finish.js).
// At the end of summer they are all nought, so a picture without a date stays
// as it was.
//
// Sources: which trees keep their leaves, Theophrastus, Enquiry into Plants
// 1.9.3 (olive, bay, myrtle, cypress and others); the stock as the first flower,
// sometimes with the first of winter, 6.8.1. The days of the year follow the same
// species in Attica today and are conjecture for 406 BC.
//
// Plain data and arithmetic, without three.js, for the tests and the workers.
import {species} from './species.js';

const months=[0,31,59,90,120,151,181,212,243,273,304,334];
/** Day of the year, 1 to 365, of a sky date ({month,day}). */
export const yearDay=({month,day})=>months[month-1]+day;

// The value at a day between points [day, value], round the turn of the year.
// The points may start in any month.
export function curve(points,day){
  let a=null,last=0;
  points.forEach((p,i)=>{if(p[0]<=day&&(a===null||p[0]>points[a][0]))a=i;if(p[0]>points[last][0])last=i});
  a??=last;
  const from=points[a],to=points[(a+1)%points.length],span=(to[0]-from[0]+365)%365||365;
  return from[1]+(to[1]-from[1])*((day-from[0]+365)%365)/span;
}
const between=(from,to,edge=12)=>[[from,0],[from+edge,1],[to-edge,1],[to,0]];
// turn: from the first yellow leaf to the last; fall: from the first bare twig
// to the bare tree; bud: from the first leaf to the full crown.
const leaves=(turn,fall,bud,most=1)=>({
  fall:[[bud[0],most],[bud[1],0],[fall[0],0],[fall[1],most]],
  turn:[[bud[0]-9,1],[bud[0]-8,0],[turn[0],0],[turn[1],1]],
  young:[[bud[0]-8,0],[bud[0],1],[bud[1],.8],[bud[1]+38,0]],
});
const yellow=0xc39a35,straw=0xb08f45;
/** What each kind does. open: days with flowers; ripe: days with fruit; wood: flowers on bare wood. */
export const habits={
  vine:       {...leaves([281,316],[303,338],[86,122]),tint:species.vine.autumn,open:[190,284]},
  fig:        {...leaves([288,318],[312,344],[84,114]),tint:0xb99a3c,open:[165,280]},
  plane:      {...leaves([292,326],[316,352],[84,116]),tint:0x9a7a42},
  elm:        {...leaves([288,314],[308,338],[76,106]),tint:yellow},
  poplar:     {...leaves([290,316],[312,342],[80,108]),tint:yellow},
  willow:     {...leaves([298,326],[320,352],[64,96]),tint:yellow},
  almond:     {...leaves([280,306],[298,334],[60,88]),tint:0xbb8f3c,open:[150,268],wood:between(28,66,11),petal:0xf4dfe2},
  pear:       {...leaves([292,320],[314,346],[80,108]),tint:0xa9623a,open:[170,285],wood:between(76,102,9),petal:0xf5f1e8},
  quince:     {...leaves([296,322],[318,346],[76,106]),tint:yellow,open:[200,308],wood:between(84,110,9),petal:0xf0cfd2},
  pomegranate:{...leaves([298,320],[314,346],[86,120]),tint:0xd2ab33,open:[140,312]},
  caper:      {...leaves([282,312],[300,332],[88,122],.96),tint:straw,open:[132,288]},
  bindweed:   {...leaves([284,312],[300,334],[70,104]),tint:straw,open:[118,296]},
  rose:       {...leaves([300,330],[318,348],[52,86],.5),tint:0x8d8a45,open:[94,312]},
  // The same bush built leaf by leaf, where a half lost leaf would show.
  briar:      {...leaves([300,330],[318,348],[52,86],0),tint:0x7d7f45,open:[94,312]},
  mallow:     {...leaves([300,326],[312,342],[46,80],.4),tint:straw,open:[78,302]},
  honeysuckle:{...leaves([304,332],[320,350],[40,72],.35),tint:0x7f8748,open:[98,292]},
  // Beans, gourds and melons by the house, and the vines built leaf by leaf.
  beds:       {...leaves([281,316],[303,338],[86,122]),tint:0xa98e44},
  oleander:{open:[138,304]},myrtle:{open:[146,282]},
  // Pots at the doors: basil and roses go, the stock opens early.
  pots:{open:[36,316]},
  'field-flowers':{open:[34,322]},
  // Straw of last summer, then new blades. `green` is set with the ground.
  grass:{tint:0x71863c,grass:.8},
  // The stubble lies until the ploughing. Barley is sown when the Pleiades set,
  // at the start of November (Hesiod, Works and Days 383-4), and cut in May.
  field:{tint:0x6f8f36,grass:1,sown:[[318,0],[352,.8],[60,1],[108,1],[136,0]]},
  none:{},
};
const kin={'plane-a':'plane','plane-b':'plane',arbour:'vine'};
/** Say whose leaves a material shows. The renderer reads it (gl-finish.js). */
export const grows=(material,name)=>{material.userData.species=name;return material};
/** Whether it stands bare or half bare in winter, so that its shadow has to follow. */
export const sheds=name=>!!habits[habitOf(name)].fall;
/** The habit of a species name, 'none' for the evergreens. */
export const habitOf=name=>habits[name]?name:kin[name]??'none';

const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},rgb=h=>[lin(h>>16&255),lin(h>>8&255),lin(h&255)];
const fresh=rgb(0x8fb043);
/**
 * [bare, turned, flowers shut, flowers on bare wood] and the colour it turns to.
 * `turned` below nought greens dry blades too. green: 0 in August, 1 in March.
 */
export function stateOf(habit,day,green=0){
  const h=habits[habit]??habits.none,at=c=>c?curve(c,day):0;
  if(day==null)return {year:[0,0,0,0],tint:[0,0,0]};
  if(h.grass)return {year:[0,-h.grass*(h.sown?at(h.sown):green),0,0],tint:rgb(h.tint)};
  const turn=at(h.turn),young=at(h.young),shut=h.open&&(day<h.open[0]||day>h.open[1])?1:0;
  return {year:[at(h.fall),Math.max(turn,.55*young),shut,at(h.wood)],
    tint:at(h.wood)>0&&at(h.fall)>.6?rgb(h.petal):turn>=young?rgb(h.tint??0):fresh};
}
/** Wild flowers in the grass, 0 to 1: anemones from February, most in March and April, gone in June. */
export const meadow=day=>day==null?0:curve([[30,0],[58,.65],[80,1],[112,1],[150,0]],day);
/** The grass itself: beaten down by the first rains, knee high again in April. */
export const standing=day=>day==null?1:curve([[293,1],[330,.55],[20,.5],[70,.8],[100,1.08],[130,1.05],[160,1]],day);

// What the materials hold on to.
const plants=new Map(),fruit=new Map();let now={day:null,green:0,snow:0};
const write=(name,e)=>{const {year,tint}=stateOf(name,now.day,now.green);year.forEach((v,i)=>e.year.value[i]=v);tint.forEach((v,i)=>e.tint.value[i]=v)};
/** The two uniforms of a species, shared by all its materials. */
export function yearOf(name){
  const key=habitOf(name);let e=plants.get(key);
  if(!e){plants.set(key,e={habit:key,year:{value:[0,0,0,0]},tint:{value:[0,0,0]}});write(key,e)}
  return e;
}
/** For ground and sward: how green, how many flowers, how high the grass, how much snow on the mountains. */
export const land={value:[0,0,1,0]};
const hangs=name=>now.day==null||(d=>now.day>=d[0]&&now.day<=d[1])(habits[habitOf(name)].open??[0,366]);
/** Fruit made as its own mesh. Its material is not drawn out of season. */
export function hangFruit(material,name){
  material.userData.fruit=name;if(!fruit.has(name))fruit.set(name,new Set());
  fruit.get(name).add(material);material.visible=hangs(name);return material;
}
/** Another day. `sky` as in calendar.js, null for the late summer of the pictures; green 0 to 1; snow 0 to 1. */
export function setYear(sky,green=0,snow=0){
  now={day:sky?yearDay(sky):null,green,snow};
  for(const [name,e] of plants)write(name,e);
  const v=land.value;v[0]=sky?green:0;v[1]=meadow(now.day);v[2]=standing(now.day);v[3]=sky?snow:0;
  for(const [name,list] of fruit)for(const m of list)m.visible=hangs(name);
}
export const yearNow=()=>now;
