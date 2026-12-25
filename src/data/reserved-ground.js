// The one list of ground that belongs to something. Whoever sets out houses,
// plants, stalls or people asks here, instead of typing a building's position
// again. Moving a place, or taking it out of a scene, then holds for everyone.
//
//   id     name for people and tests
//   at     [x, z] of the middle; `r` its radius, or `to` for a strip `w` wide
//   on     instead of `at`: (x, z, pad) => is this on the land of the field
//   round  with `on`, for many round things: (x, z, far) => the middles [x, z]
//          of those within `far` metres; `r` is then the radius of each
//   scene  'fantasy' for what stands only in the older imagined skyline
//          (?fantasy=1); without it the place stands in every scene
//   built, until   years, as in dates.js, where they matter
//   keep   metres from the middle that stay free, for each purpose:
//          houses, plants (trees and shrubs), trees, grass, people,
//          wild (whatever seeds itself: grass, herbs, weeds)
//   why    the reason, where the name does not say it
import {fantasy} from './period.js';
import {stood} from './dates.js';
import {onPlot,orchard,vineyard} from './farm-plots.js';
import {gardenAt} from '../world/garden-plan.js';
import {inPasture} from '../world/pasture-plan.js';
import {inFruitGarden} from '../world/fruit-plan.js';
import {inInnerField} from '../world/inner-fields-plan.js';
import {inYard,onYardPath} from '../world/olympieion-yard-plan.js';
import {onFieldWork} from '../world/wayside-plan.js';
import {farmTrees,onFarmstead} from '../world/farmstead-plan.js';
import {onGrandGround} from '../city/grand-garden-plan.js';
import {HERO_ENTERABLE_BUILDINGS} from '../streaming/hero-buildings.js';
import {onReliefStand,standRadius,standsNear} from './relief-places.js';
import {herms} from './herms.js';

const imagined=[
  {id:'areopagus-rotunda',at:[-165,-155],keep:{houses:24,plants:24,grass:23},ring:[26.5,32.5,8,14,1.05,1.48]},
  {id:'pnyx-tholos',at:[-540,-310],keep:{houses:24,plants:24,grass:23}},
  {id:'kydathenaion-rotunda',at:[285,55],keep:{houses:24,plants:24,grass:23},ring:[26.5,32.5,8,14,1.05,1.48]},
  {id:'kerameikos-rotunda',at:[-652,-708],keep:{houses:24,plants:24,grass:23},ring:[27.5,33,6,12,1,1.42]},
  {id:'ilissos-rotunda',at:[340,265],keep:{houses:26,plants:24,grass:24.5}},
  {id:'ilissos-rotunda-approach',at:[292,208],to:[340,265],keep:{grass:7.2}},
  {id:'agora-nymphaeum',at:[-355,-408],keep:{houses:22,plants:22,people:23,pebbles:22},ring:[26,31,6,12,.95,1.32]},
  {id:'academy-peristyle',at:[-596,-844],keep:{houses:34,plants:30.5},ring:[34.5,40,8,14,1.08,1.5]},
  {id:'dionysos-reflecting-court',at:[66,160],keep:{houses:20,plants:20,people:19.5}},
  {id:'ilissos-aqueduct',at:[245,-110],to:[485,115],keep:{houses:11,plants:11}},
  {id:'eridanos-aqueduct',at:[-910,-835],to:[-690,-655],keep:{houses:11,plants:11}},
].map(p=>({...p,scene:'fantasy'}));

// Free ground around the eight houses that can be entered: the walls, the
// steps and room to walk past. Their position is read from the house itself.
const margins={
  'house-of-nikias':[9.8,9.6],'pottery-of-euphronios':[9.2,9],'bakery-of-kriton':[9,8.8],
  'weavers-house':[9.4,9.2],'tripods-kapeleion':[9.2,9.2],'olive-press-house':[9.2,9],
  'sculptors-atelier':[9.2,9],'choragos-house-south':[9.8,9.6],
};
const entered=HERO_ENTERABLE_BUILDINGS.map(({id,x,z})=>
  ({id,at:[x,z],keep:{houses:margins[id][0],plants:margins[id][1]}}));

const civic=[
  {id:'pnyx-assembly',at:[-639,-7],keep:{houses:64}},
  {id:'southeast-fountain',at:[-255.8,-275.2],keep:{houses:15}},
  {id:'melite-crossing',at:[-512,-135],keep:{houses:12.5}},
  {id:'dionysos-theatre',at:[92.1,100.8],keep:{houses:44}},
  // Ground that people kept open. No tree may stand here.
  {id:'acropolis-court',at:[-58,-12],to:[21,-12],keep:{trees:34},why:'bare rock and paving between the gate and the great altar; the sacred olive stands apart, north of it'},
  {id:'pnyx-auditorium',at:[-658,-36],to:[-605,-12],keep:{trees:15},why:'seats of the assembly'},
  {id:'panathenaic-ship',at:[-303,-331],to:[-293,-331],keep:{houses:5,plants:6.5,trees:7,grass:3.6,people:4.6},why:'the festival ship on its stand (data/athena-festival.js)'},
  {id:'stoa-of-zeus-front',at:[-398,-476.5],to:[-358,-476.5],keep:{trees:7.5},why:'the steps and the statue of Zeus face the square'},
  {id:'hephaisteion-altar',at:[-425,-458],keep:{trees:18},why:'altar and sacrifice before the east front; the planting pits around the temple are later'},
];

// Farm plots plant themselves.
const farmhouseTrees=farmTrees(),orchardTree=new Set();for(const t of farmhouseTrees)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)orchardTree.add(Math.floor(t.x/5+i)+','+Math.floor(t.z/5+j));
export const fields=[
  {id:'farm-trees',on:(x,z,pad=0)=>orchardTree.has(Math.floor(x/5)+','+Math.floor(z/5))&&farmhouseTrees.some(t=>Math.hypot(t.x-x,t.z-z)<3.8+pad),keep:{trees:0},why:'the figs, pears and almonds round a farmhouse keep wild trees at a distance'},
  {id:'great-orchard',on:(x,z,pad)=>onPlot(orchard,x,z,pad),keep:{plants:0,trees:0}},
  {id:'vineyard',on:(x,z,pad)=>onPlot(vineyard,x,z,pad),keep:{plants:0,trees:0}},
  {id:'east-pasture',on:inPasture,keep:{plants:0,trees:0},why:'grazing, sheepfold and threshing floor'},
  {id:'kitchen-gardens',on:(x,z,pad)=>Boolean(gardenAt(x,z,pad)),keep:{plants:0,trees:0}},
  {id:'grand-houses',on:onGrandGround,keep:{plants:0,trees:0,wild:0},why:'slaves sweep the street before a large house, and the land beside it is dug; its own plants are in city/grand-garden-plan.js'},
  {id:'fruit-orchard',on:inFruitGarden,keep:{plants:0,trees:0}},
  {id:'wayside-fields',on:(x,z,pad)=>Boolean(onFieldWork(x,z,pad)),keep:{plants:0,trees:0},why:'walls, heaps and paths; the fields between them stay open'},
  {id:'farmsteads',on:onFarmstead,keep:{plants:0,trees:0},why:'yards, tracks, floors and small fields of the farmhouses outside the wall'},
  // The tool that finds room for the stones asks for wild ground: it must not see its own stones.
  {id:'olympieion-paths',on:onYardPath,keep:{wild:0},why:'paths round the unfinished temple'},
  {id:'olympieion-yard',on:inYard,keep:{plants:0,trees:.4},why:'paths, drums and blocks round the unfinished temple (world/olympieion-yard-plan.js)'},
  {id:'inner-fields',on:inInnerField,keep:{plants:0,trees:0},why:'plots, huts and lanes on the land inside the wall (data/inner-fields.js); they set their own plants'},
];
// A herm of the ways, and the ground in front of it where he who comes to it stands.
const beforeHerms=herms.filter(h=>h.stands==='here').map(h=>[h,[0,.5,1,1.5].map(d=>[h.x+Math.sin(h.yaw)*d,h.z+Math.cos(h.yaw)*d])]);
const roundHerms=(x,z,far)=>beforeHerms.flatMap(([h,at])=>Math.abs(x-h.x)<far+2&&Math.abs(z-h.z)<far+2?at:[]);
export const atHerm=(x,z,pad)=>roundHerms(x,z,pad).some(([a,b])=>Math.hypot(x-a,z-b)<pad);
// Small things of which there are many: they answer from a grid of their own.
const small=[
  {id:'votive-reliefs',on:(x,z,pad)=>Boolean(onReliefStand(x,z,pad)),round:(x,z,far)=>standsNear(x,z,far).map(o=>[o.x,o.z]),r:standRadius,keep:{plants:.25,trees:1.2,people:.35,pebbles:.1},why:'carved slabs on pillars and steps (data/relief-places.js), with room to stand before them'},
  {id:'herms',on:atHerm,round:roundHerms,r:0,keep:{plants:.6,trees:1.3,people:.5,pebbles:.45,wild:.45},why:'the herms he greets (data/herms.js), with room to arrive before them'},
];
/** The field this point lies on, if any. */
export const fieldAt=(x,z,pad=0)=>fields.find(f=>f.on(x,z,pad));

export const places=[...imagined,...civic,...entered,...fields,...small];
export const standsIn=(place,scene=fantasy?'fantasy':'historical')=>
  (!place.scene||place.scene===scene)&&(scene!=='historical'||stood(place)!=='no');
export const standing=places.filter(p=>standsIn(p));

// The middle of a place, or the nearest point on the middle line of a strip.
function middle({at:[a,b],to},x,z){
  if(!to)return [a,b];
  const u=to[0]-a,v=to[1]-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
  return [a+u*t,b+v*t];
}
export function distanceTo(place,x,z){
  const [a,b]=middle(place,x,z);
  return Math.hypot(x-a,z-b);
}
const by=new Map();
/** The place that needs this ground for itself, or undefined if it is free. */
export function reservedBy(x,z,purpose,pad=0){
  let list=by.get(purpose);
  if(!list)by.set(purpose,list=standing.filter(p=>p.keep[purpose]!==undefined));
  return list.find(p=>p.on?p.on(x,z,p.keep[purpose]+pad):distanceTo(p,x,z)<p.keep[purpose]+pad);
}

// The nearest point outside circles of one size: on one of them, or where two of them cross.
function outside(circles,r,x,z){
  const out=[],far=([p,q],a,b)=>Math.hypot(p-a,q-b);
  for(const [i,[a,b]] of circles.entries()){
    const d=Math.hypot(x-a,z-b);out.push([a+(x-a)*r/d,b+(z-b)*r/d]);
    for(const [e,f] of circles.slice(0,i)){
      const u=(e-a)/2,v=(f-b)/2,l=Math.hypot(u,v),h=Math.sqrt(r*r-l*l)/l;
      if(l<r)out.push([a+u-v*h,b+v+u*h],[a+u+v*h,b+v-u*h]);
    }
  }
  return out.filter(p=>circles.every(c=>far(p,...c)>r-1e-6)).sort((p,q)=>far(p,x,z)-far(q,x,z))[0];
}
// The nearest point outside a field, sought along sixteen lines.
function overEdge(field,x,z,pad){
  let best=Infinity,out;
  for(let i=0;i<16;i++){
    const u=Math.cos(i*Math.PI/8),v=Math.sin(i*Math.PI/8),on=d=>field.on(x+u*d,z+v*d,pad);
    let near=0,far=.5;while(near<best&&on(far)){near=far;far+=.5}
    while(far-near>.02){const m=(near+far)/2;if(on(m))near=m;else far=m}
    if(far<best){best=far;out=[x+u*far,z+v*far]}
  }
  return out;
}
/**
 * The nearest free ground [x, z] for whoever is on ground that a place needs for
 * itself; undefined where he may stay. The way out follows the shape of the place,
 * so whoever would walk through it is led round it, without a jump at the rim.
 */
export function nearestFree(x,z,purpose){
  let out;
  for(let turn=0;turn<4;turn++){
    const p=reservedBy(x,z,purpose);
    if(!p)break;
    const keep=p.keep[purpose],r=keep+(p.round?p.r:0)+.01,circles=p.round?.(x,z,4*r)??(p.at&&[middle(p,x,z)]);
    // From the very middle any side will do.
    if(circles?.some(([a,b])=>Math.hypot(x-a,z-b)<1e-6))return nearestFree(x+.001,z+.001,purpose);
    out=circles?outside(circles,r,x,z):overEdge(p,x,z,keep);
    [x,z]=out;
  }
  return out;
}
