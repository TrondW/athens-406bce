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
  { pos: [-59.7, -17.95],  rot: -0.65, order: 'doric', fig: 'kore',       finish: 'marble' },
  { pos: [-48, -44],  rot: 2.50,  order: 'ionic', fig: 'athenaArmed',finish: 'patina' },
  { pos: [29, -18],   rot: 1.20,  order: 'ionic', fig: 'athenaArmed',finish: 'bronze' },
  { pos: [37, 4],     rot: 1.55,  order: 'doric', fig: offering,     finish: 'patina' },
  { pos: [24, -48],   rot: 2.40,  order: 'ionic', fig: 'kore',       finish: 'marble' },
];

export const votives = [
  // Propylaea inner exit onto the Acropolis sanctuary
  { pos: [-127.4, -29.8], rot: 1.35, fig: offering, finish: 'bronze', scale: 1.22, base: 'stepped', pedH: 1.00 },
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
  { pos: [28.6, -32.4], rot: 1.45, fig: 'athenaLemnia', finish: 'marble', scale: 1.28, base: 'round', pedH: 1.00 },
];

export const steleCluster = [
  [-85.0, -43.0, 2.30, 0.92], [-77.0, -43.2, 2.60, 1.06],
  [-65.5, -20.2, -1.05, 0.96], [-51.25, -16.2, -0.85, 0.92],
  [-61.0, -45.0, 2.42, 1.04], [-42.35, -23.6, -1.15, 1.00],
  // The six smaller street-batch markers join this plan so their
  // footprints cannot coincide with Hestia or the small herm at -48.6.
  [-58.75,-26.5,-.42,1.13],[-12,-30,.60,1.06],[31,-30.75,1.2,1.12],
  [-46.75,-21.25,.10,.98],[-10,-44,.18,1.03],[18,-42,.20,.94],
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
  {x:-102,z:-20,seated:true,ry:.12}, {x:-98,z:-38,ry:-.15}, {x:-82,z:-22,seated:true,ry:.15},
  {x:-69.8,z:-40.6,ry:-.12}, {x:-60.6,z:-23.4,seated:true,ry:.08}, {x:-46,z:-24,seated:true,ry:.06},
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
  {pos:[-86,-26.5],rot:2.85},
  {pos:[-66.5,-38.7],rot:.18},
  {pos:[-52,-26],rot:2.95}
];
export const lemnia={pos:[-99.5,-27.5],rot:-1.25};
export const nikephoros={pos:[-64.5,-24.5],rot:-.55};
export const inscribedBase={pos:[-59.1,-38.7],rot:.15,w:1.7,d:1.15};
export const exedraArc=.78*Math.PI,exedraSegments=10;
export const exedrae=[
  {pos:[-74.0,-44.0],rot:.08,r:3},
  {pos:[-56.0,-17.0],rot:Math.PI-.14,r:2.85}
];

// The lettered face is local +Z. Turn it toward the processional way.
export const steleSpecs = [
  { x: -104.8, z: -23.4, rot: -2.72, sc: 0.96, sy: 1.04 },
  { x: -103.4, z: -23.6, rot: -2.96, sc: 0.90, sy: 0.88 },
  { x: -97.2, z: -41.4, rot: -.36, sc: 1.02, sy: 1.08 },
  { x: -95.4, z: -42.5, rot: -.72, sc: 0.92, sy: 0.91 },
  { x: -82.6, z: -18.2, rot: 2.82, sc: 1.04, sy: 1.12 },
  { x: -80.8, z: -17.4, rot: 2.56, sc: 0.94, sy: 0.94 },
  { x: -72, z: -38.8, rot: -.19, sc: 1.00, sy: 1.05 },
  { x: -61.6, z: -15.4, rot: 2.69, sc: 0.98, sy: 1.06 },
  { x: -46.8, z: -37.2, rot: -.52, sc: 1.02, sy: 1.02 },
  { x: -36.4, z: 35.95, rot: 2.89, sc: 1.01, sy: .94 },
  { x: 15.9, z: 27.75, rot: 2.96, sc: .94, sy: 1.13 },
  { x: 33.4, z: 27.9, rot: -2.82, sc: .91, sy: .91 },
];

export const tripodSpecs = [
  { x: -103.6, z: -38.6, rot: 0.85, sc: 1.04 },
  { x: -92.4, z: -18.4, rot: -0.25, sc: 1.06 },
  { x: -77.4, z: -39.2, rot: 2.20, sc: 0.96 },
  { x: -69.6, z: -22.2, rot: -0.62, sc: 1.02 },
  { x: -53.4, z: -37.8, rot: 2.55, sc: 1.00 },
  { x: -30, z: 37.5, rot: .07, sc: .94 },
  { x: 42.5, z: 37.6, rot: -.28, sc: 1.03 },
];

// Rise of the surface under each table, from the exposed ground to
// the Promachos flags, north bedding and western sanctuary paving.
export const trapezaSpecs = [
  { x: -108.2, z: -33, rot: 1.42, sc: 1.02, paving: 0 },
  { x: -92.8, z: -24.4, rot: 0.12, sc: 0.98, paving: .11 },
  { x: -82.8, z: -39.2, rot: -0.22, sc: 1.04, paving: .02 },
  { x: -73.2, z: -19.2, rot: 0.28, sc: 0.96, paving: .045 },
  { x: -60.2, z: -27.9, rot: -0.15, sc: 1.00, paving: .045 },
  { x: -32.6, z: 37.2, rot: -.14, sc: 1.03, paving: 0 },
  { x: 40.4, z: 38.4, rot: .19, sc: .98, paving: 0 },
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
  { x: -101.3, z: -22.3, rot: 0.68, sc: 1.02 },
  { x: -77.6, z: -28.6, rot: 2.75, sc: 0.98 },
  { x: -48.6, z: -21.6, rot: -0.92, sc: 1.00 },
];

export const baseSpecs = [
  { x: -85.8, z: -32.2, rot: -2.92, sc: 1.00 },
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
