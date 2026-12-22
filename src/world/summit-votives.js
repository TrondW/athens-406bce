// Summit pedestals in world metres. Keep the collision footprint at
// walking height separate from the wider buried foundations.
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {fantasy} from '../data/period.js';

// The theatre portrait belongs to a later period. Bronze vessels on
// the same plinths are a conjectural substitute in the 406 BCE scene.
const offering=fantasy?'sophocles':'basin';

export const honorifics = [
  { pos: [-112.6, -17.8], rot: 2.95,  order: 'ionic', fig: 'kore',       finish: 'marble' },
  { pos: [-86.5, -9],  rot: -0.65, order: 'doric', fig: 'kore',       finish: 'marble' },
  { pos: [-48, -44],  rot: 2.50,  order: 'ionic', fig: 'athenaArmed',finish: 'patina' },
  { pos: [29, -18],   rot: 1.20,  order: 'ionic', fig: 'athenaArmed',finish: 'bronze' },
  { pos: [37, 4],     rot: 1.55,  order: 'doric', fig: offering,     finish: 'patina' },
  { pos: [24, -48],   rot: 2.40,  order: 'ionic', fig: 'kore',       finish: 'marble' },
];

export const votives = [
  // Beside the gate. The round base of Athena Hygieia survives against the
  // southernmost column of the porch. Pyrrhos made her in bronze (IG I3 506).
  { pos: [-121.2, -18.4], rot: 1.36,  fig: 'athenaArmed',  finish: 'bronze', scale: 1.24, base: 'round',   pedH: 0.95 },

  // Before the wall of Artemis Brauronia
  { pos: [-97.6, -18.9],  rot: 3.0, fig: 'hoplite',      finish: 'bronze', scale: 1.28, base: 'stepped',  pedH: 0.94 },

  // Northwest terrace
  { pos: [-72, -38],  rot: 2.65,  fig: 'hoplite',      finish: 'bronze', scale: 1.34, base: 'stepped', pedH: 0.94 },

  // South sanctuary
  { pos: [-58, -31],  rot: -1.45, fig: 'seatedHestia', finish: 'bronze', scale: 1.24, base: 'low',     pedH: 0.98 },
  { pos: [-74.5, -9.5],  rot: -0.65, fig: offering,       finish: 'patina', scale: 1.26, base: 'stepped', pedH: 0.96 },

  // North court
  { pos: [-53, -42],  rot: 2.25,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
  { pos: [-38, -44],  rot: 2.15,  fig: 'athenaArmed',  finish: 'patina', scale: 1.30, base: 'tall',    pedH: 0.94 },

  // Parthenon west approach
  { pos: [-70.5, -8.2],   rot: -1.10, fig: offering,       finish: 'patina', scale: 1.28, base: 'round',   pedH: 1.04 },
  { pos: [-42, -33],  rot: -1.25, fig: 'athenaArmed',  finish: 'bronze', scale: 1.28, base: 'stepped', pedH: 1.04 },
  { pos: [-46, 20],   rot: -1.55, fig: 'kore',         finish: 'marble', scale: 1.26, base: 'stepped', pedH: 1.00 },

  // Along North sanctuary terrace overlooking Erechtheion & Great Altar
  { pos: [-26, -42],  rot: 0.15,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
  { pos: [-18, -44],  rot: -0.35, fig: 'zeus',         finish: 'bronze', scale: 1.16, base: 'stepped', pedH: 1.04 },
  { pos: [-6, -45],   rot: -0.25, fig: offering,       finish: 'bronze', scale: 1.26, base: 'low',     pedH: 1.00 },
  { pos: [24.5, -38.5], rot: 1.45, fig: 'kore', finish: 'marble', scale: 1.28, base: 'round', pedH: 1.00 },
];

export const steleCluster = [
  // Three of the row that stood west of the rock-cut steps (Stevens p. 459).
  [-107.2, -17.7, 1.34, 0.92], [-107.5, -18.95, 1.30, 1.00], [-107.8, -20.2, 1.37, 0.96],
  [-61.0, -45.0, 2.42, 1.04], [-46, -29.5, -1.15, 1.00],
  [-62,-33.5,-.42,1.13],[-12,-31.5,.60,1.06],[27.8,-37.2,1.2,1.12],
  [-38,-31.5,.10,.98],[-10,-44,.18,1.03],[18,-42,.20,.94],
];

// Victory tripods belong to the Street of the Tripods. None is attested here.
export const choregicSpots = [];

export const votiveWidth=i=>.92+((i*17)%5)*.04;

export const decreeBase={pos:[-69,-12.6],rot:-.3,halfW:.71,halfD:.48,h:3.1};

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

// Planted urns come from the imagined city. No evidence supports them on the
// Acropolis in 406 BCE, so they appear with ?fantasy=1 alone. Keep the route
// through the gate open and the free-standing vessels clear of the stepped terraces and altar stairs.
export const summitUrns = fantasy ? [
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
  {pos:[58,-26],kind:'krater',h:1.10},
  // The two southern clusters sit between the dressed walks on earth.
  {pos:[-38.4,36.7],kind:'krater',h:1.02},
  {pos:[18,27],kind:'urn',h:1.12},
] : [];

const gate=bearingToRotY(MONUMENTS_406BCE.propylaea.bearingDeg);
const temple=bearingToRotY(MONUMENTS_406BCE.parthenon.bearingDeg);
export const summitBraziers = [
  {pos:[-119.2,-16.8],dia:1.15,stand:'pier',rot:gate},
  {pos:[-64.5,-6.2],dia:1.15,stand:'pier',rot:temple},
  {pos:[32,-1],dia:1.15,stand:'pier',rot:temple},
  {pos:[12.6,-49.4],dia:1.10,stand:'tripod',pad:.103},
  {pos:[-15,-56],dia:1,stand:'tripod',pad:.103}
];

export const summitSeats = [
  {x:-112.3,z:-20.6,seated:true,ry:.12},
  {x:-69.8,z:-40.6,ry:-.12}, {x:-57,z:-47,seated:true,ry:.08}, {x:-72,z:13,seated:true,ry:.06},
  {x:-64,z:-45,seated:true,ry:-.15}, {x:-38,z:-46.7,seated:true,ry:-.12},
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

// These dedications share the court with the tall plinths. Use a common
// plan for their stonework and the walking routes through the sanctuary.
export const courtHerms=[
  {pos:[-88.6,-17.6],rot:2.85},
  {pos:[-66.5,-38.7],rot:.18},
  {pos:[-53,-30.5],rot:2.95}
];
export const lemnia={pos:[-123,-39.5],rot:1.36};
export const nikephoros={pos:[-66,-30],rot:-.55};
export const inscribedBase={pos:[-59.1,-38.7],rot:.15,w:1.7,d:1.15};
export const exedraArc=.78*Math.PI,exedraSegments=10;
// Curved stone seats of this kind are not known here before the fourth century,
// so they belong to the imagined city.
export const exedrae=fantasy?[
  {pos:[-74.0,-44.0],rot:.08,r:3},
  {pos:[-80,9],rot:Math.PI-.30,r:2.85}
]:[];

// The lettered face is local +Z. Turn it toward the processional way.
export const steleSpecs = [
  { x: -109.4, z: -17.6, rot: -3.05, sc: 0.96, sy: 1.04 },
  { x: -101.2, z: -18.4, rot: -2.96, sc: 0.90, sy: 0.88 },
  { x: -92.2, z: -18.7, rot: 3.05, sc: 1.02, sy: 1.08 },
  { x: -90.4, z: -18.2, rot: 2.9, sc: 0.92, sy: 0.91 },
  { x: -95.6, z: -19.3, rot: 3.0, sc: 1.04, sy: 1.12 },
  { x: -99.4, z: -18.3, rot: 3.05, sc: 0.94, sy: 0.94 },
  { x: -68.5, z: -42, rot: -.19, sc: 1.00, sy: 1.05 },
  { x: -46.8, z: -37.2, rot: -.52, sc: 1.02, sy: 1.02 },
  { x: -36.4, z: 35.95, rot: 2.89, sc: 1.01, sy: .94 },
  { x: 15.9, z: 27.75, rot: 2.96, sc: .94, sy: 1.13 },
  { x: 33.4, z: 27.9, rot: -2.82, sc: .91, sy: .91 },
];

export const tripodSpecs = [
  { x: -73.5, z: -31, rot: 2.20, sc: 0.96 },
  { x: -70, z: -34.5, rot: -0.62, sc: 1.02 },
  { x: -53.4, z: -37.8, rot: 2.55, sc: 1.00 },
  { x: -30, z: 36, rot: .07, sc: .94 },
  { x: 42.5, z: 31.5, rot: -.28, sc: 1.03 },
];

// The first table is the altar of Athena Hygieia, east of her statue.
export const trapezaSpecs = [
  { x: -115.5, z: -20, rot: 1.36, sc: 0.98, paving: 0 },
  { x: -56, z: -35.5, rot: -0.15, sc: 1.00, paving: 0 },
  { x: -32.6, z: 35.6, rot: -.14, sc: 1.03, paving: 0 },
  { x: 36, z: 33, rot: .19, sc: .98, paving: 0 },
];

// Level the dressed course on the uphill edge, above the paving in its
// own court. The deep foundation carries the downhill side of the table.
export function tableBed({x,z,rot,sc,paving},ground){
  const c=Math.cos(rot),s=Math.sin(rot);
  let top=-Infinity;
  for(const u of [-.74*sc,.74*sc])for(const v of [-.43*sc,.43*sc]){
    top=Math.max(top,ground(x+u*c+v*s,z-u*s+v*c));
  }
  return top+paving+.038-.14*sc;
}

export const hermSpecs = [
  { x: -117.8, z: -21.4, rot: 2.98, sc: 1.02 },
  { x: -71.2, z: -28.6, rot: 2.75, sc: 0.98 },
  { x: -45, z: -37.4, rot: -0.92, sc: 1.00 },
];

export const baseSpecs = [
  { x: -83.6, z: -15.6, rot: 2.86, sc: 1.00 },
  { x: -63.4, z: -40.8, rot: -.30, sc: 1.04 },
];

export function* smallerDedications(){
  for(const herm of courtHerms)yield {...herm,halfW:.37,halfD:.37,h:2.2};
  yield {...lemnia,halfW:1.125,halfD:1.125,h:4.62};
  yield {...nikephoros,halfW:1.075,halfD:1.075,h:4.66};
  yield {...inscribedBase,halfW:.99,halfD:.715,h:1.14};
  const shapes=[
    [steleSpecs,.44,.29,2.42],[tripodSpecs,.71,.71,3.07],
    [trapezaSpecs,.81,.47,1.41],[hermSpecs,.34,.34,2.02],[baseSpecs,.89,.62,1.13]
  ];
  for(const [specs,w,d,h] of shapes)for(const {x,z,rot,sc,sy=sc,paving=0} of specs)
    yield {pos:[x,z],rot,halfW:w*sc,halfD:d*sc,h:h*sy+paving};
}

// Preserve the entrance and hollow centre of each curved seat.
export function* exedraWalls(){
  const step=exedraArc/exedraSegments;
  for(const {pos:[x,z],rot,r} of exedrae){
    for(let i=0;i<exedraSegments;i++){
      const angle=(i+.5-exedraSegments/2)*step-rot;
      const pos=[x+.975*r*Math.sin(angle),z-.975*r*Math.cos(angle)];
      yield {pos,rot:-angle,halfW:r*step*.52+.04,halfD:.55,h:1.46,tag:'exedra'};
    }
  }
}
