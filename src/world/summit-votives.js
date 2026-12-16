// Summit pedestals in world metres. Keep the collision footprint at
// walking height separate from the wider buried foundations.
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {fantasy} from '../data/period.js';

// The theatre portrait belongs to a later period. Bronze vessels on
// the same plinths are a conjectural substitute in the 406 BCE scene.
const offering=fantasy?'sophocles':'basin';

export const honorifics = [
  { pos: [-124, -15], rot: 0.55,  order: 'ionic', fig: 'kore',       finish: 'marble' },
  { pos: [-116, -36], rot: 2.35,  order: 'doric', fig: offering,     finish: 'bronze' },
  { pos: [-86, -46],  rot: 2.15,  order: 'ionic', fig: 'athenaLemnia',finish: 'patina' },
  { pos: [-58, -16],  rot: -0.65, order: 'doric', fig: 'kore',       finish: 'marble' },
  { pos: [-48, -44],  rot: 2.50,  order: 'ionic', fig: 'athenaArmed',finish: 'patina' },
  { pos: [33, -18],   rot: 1.20,  order: 'ionic', fig: 'athenaArmed',finish: 'bronze' },
  { pos: [37, 4],     rot: 1.55,  order: 'doric', fig: offering,     finish: 'patina' },
  { pos: [24, -48],   rot: 2.40,  order: 'ionic', fig: 'kore',       finish: 'marble' },
];

export const votives = [
  // Propylaea inner exit onto the Acropolis sanctuary
  { pos: [-127, -29], rot: 1.35,  fig: offering,       finish: 'bronze', scale: 1.22, base: 'stepped', pedH: 1.00 },
  { pos: [-126, -19], rot: 1.85,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.95 },

  // Southwest forecourt
  { pos: [-78, -23],  rot: -0.95, fig: 'athenaLemnia', finish: 'patina', scale: 1.28, base: 'tall',    pedH: 0.94 },

  // Northwest terrace
  { pos: [-75, -40],  rot: 2.65,  fig: 'hoplite',      finish: 'bronze', scale: 1.34, base: 'stepped', pedH: 0.94 },

  // South sanctuary
  { pos: [-56, -26],  rot: -1.45, fig: 'seatedHestia', finish: 'bronze', scale: 1.36, base: 'low',     pedH: 0.98 },
  { pos: [-49, -15],  rot: -0.65, fig: offering,       finish: 'patina', scale: 1.26, base: 'stepped', pedH: 0.96 },

  // North court
  { pos: [-53, -42],  rot: 2.25,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
  { pos: [-38, -44],  rot: 2.15,  fig: 'athenaArmed',  finish: 'patina', scale: 1.30, base: 'tall',    pedH: 0.94 },

  // Parthenon west approach
  { pos: [-49, -6],   rot: -1.10, fig: offering,       finish: 'patina', scale: 1.28, base: 'round',   pedH: 1.04 },
  { pos: [-40, -22],  rot: -1.25, fig: 'athenaArmed',  finish: 'bronze', scale: 1.28, base: 'stepped', pedH: 1.04 },
  { pos: [-46, 20],   rot: -1.55, fig: 'kore',         finish: 'marble', scale: 1.26, base: 'stepped', pedH: 1.00 },

  // Along North sanctuary terrace overlooking Erechtheion & Great Altar
  { pos: [-26, -42],  rot: 0.15,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
  { pos: [-18, -44],  rot: -0.35, fig: 'zeus',         finish: 'bronze', scale: 1.30, base: 'stepped', pedH: 1.04 },
  { pos: [-6, -45],   rot: -0.25, fig: offering,       finish: 'bronze', scale: 1.26, base: 'low',     pedH: 1.00 },
  { pos: [28, -32],   rot: 1.45,  fig: 'athenaLemnia', finish: 'marble', scale: 1.28, base: 'round',   pedH: 1.00 },
];

export const steleCluster = [
  [-85.0, -43.0, 2.30, 0.92], [-77.0, -43.2, 2.60, 1.06],
  [-65.5, -20.2, -1.05, 0.96], [-51.5, -17.2, -0.85, 0.92],
  [-61.0, -45.0, 2.42, 1.04], [-42.35, -23.6, -1.15, 1.00],
];

export const choregicSpots = [
  { pos: [-96, -15], rot: 0.35 },
  { pos: [-83.45, -46], rot: 2.75 },
];

export const votiveWidth=i=>.92+((i*17)%5)*.04;

export const decreeBase={pos:[-68,-18],rot:-.58,halfW:.71,halfD:.48,h:3.1};

export function* summitFootprints(){
  yield decreeBase;
  for(const {pos,rot} of honorifics)yield {pos,rot,halfW:.793,halfD:.793,h:6.25};
  for(const [i,{pos,rot,base}] of votives.entries()){
    const scale=votiveWidth(i);
    if(base==='round')yield {pos,radius:.84*scale,h:2.9};
    else{
      const [x,z]=base==='low'?[1.02,.76]:base==='tall'?[.59,.59]:[.806,.806];
      yield {pos,rot,halfW:x*scale,halfD:z*scale,h:3};
    }
  }
  for(const [x,z,rot,s] of steleCluster)yield {pos:[x,z],rot,halfW:.46*s,halfD:.31*s,h:2.2*s};
  for(const {pos,rot} of choregicSpots)yield {pos,rot,halfW:.91,halfD:.91,h:3.65};
}

// Scenic installations. Keep the route through the gate open and the
// free-standing vessels clear of the stepped terraces and altar stairs.
export const summitUrns = [
  {pos:[-123,-31],kind:'urn',h:1.05},
  {pos:[-123,-20],kind:'urn',h:1.05},
  {pos:[-104.8,-18.9],kind:'urn',h:1.10},
  {pos:[-82,-26],kind:'urn',h:1.05},
  {pos:[-64.7,-28.4],kind:'krater',h:1.15},
  {pos:[-45,-18],kind:'urn',h:1.10},
  {pos:[-43,-12.8],kind:'krater',h:1.15},
  {pos:[-24.85,-45.15],kind:'urn',h:1.05},
  {pos:[31.15,-3.65],kind:'urn',h:1.15},
  {pos:[29,-14],kind:'urn',h:1.15},
  {pos:[21.2,-55.4],kind:'krater',h:1.10},
  {pos:[3.8,-61.6],kind:'krater',h:1.10},
  {pos:[-74,-58],kind:'krater',h:1.15},
  {pos:[-42,-62],kind:'urn',h:1.05},
  {pos:[58,-26],kind:'krater',h:1.10}
];

const gate=bearingToRotY(MONUMENTS_406BCE.propylaea.bearingDeg);
const temple=bearingToRotY(MONUMENTS_406BCE.parthenon.bearingDeg);
export const summitBraziers = [
  {pos:[-96.2,-35.8],dia:1.05,stand:'tripod',pad:.192},
  {pos:[-86.8,-28],dia:1.05,stand:'tripod',pad:.192},
  {pos:[-129.1,-31.6],dia:1.15,stand:'pier',rot:gate},
  {pos:[-129.1,-15.1],dia:1.15,stand:'pier',rot:gate},
  {pos:[-54.2,.9],dia:1.15,stand:'pier',rot:temple},
  {pos:[32,-1],dia:1.15,stand:'pier',rot:temple},
  {pos:[12.6,-49.4],dia:1.10,stand:'tripod',pad:.103},
  {pos:[-15,-56],dia:1,stand:'tripod',pad:.103}
];

export const summitSeats = [
  {x:-102,z:-20,ry:.12}, {x:-98,z:-38,ry:-.15}, {x:-82,z:-22,ry:.15},
  {x:-71.2,z:-39.5,ry:-.12}, {x:-64,z:-24,ry:.08}, {x:-46,z:-24,ry:.06},
  {x:-64,z:-45,ry:-.15}, {x:-38,z:-46.7,ry:-.12},
  {x:-14,z:-43,ry:-.18}, {x:14,z:-42,ry:-.25}
];

export function* summitFixtures(){
  for(const {pos,h,kind} of summitUrns){
    const radius=kind==='urn' ? .66 : .60;
    yield {pos,radius:h*radius,h:.83+h*1.02,tag:'urn'};
  }
  for(const {pos,dia,stand,pad} of summitBraziers){
    const h=stand==='pier'?1.13+dia*.606:pad+dia*1.406;
    yield {pos,radius:dia*.55,h,tag:'brazier'};
  }
  for(const {x,z,ry} of summitSeats){
    yield {pos:[x,z],rot:ry,halfW:1.27,halfD:.34,h:.73,tag:'bench'};
  }
}
