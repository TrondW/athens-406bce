// Shared by the renderer, solid obstacles and optional vendor placement.
import {mulberry32} from '../core/rng.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from './athens_master_plan.js';
import {kerameikosFurnishings} from './kerameikos-plots.js';
import {sacredPottery} from './sacred-way.js';

export const stallBearings=[
  [4.6,3.3,2.94,2.44],
  [4.8,3.4,3.04,2.48],
  [4.6,3.3,2.90,2.40],
  [4.8,3.5,3.00,2.46],
  [4.3,3.1,2.84,2.38],
];

export function marketPitches(){
  const rnd=mulberry32(4060930);
  const stalls = [
    { x: -366.5, z: -464.0, rotY: 2.48, type: 0 },
    { x: -374.5, z: -458.0, rotY: 2.28, type: 1 },
    { x: -383.5, z: -454.0, rotY: 1.52, type: 3 },
    { x: -364.5, z: -498.5, rotY: 0.25, type: 2 },
    { x: -375.0, z: -501.5, rotY: 0.20, type: 4 },
    { x: 74, z: 138, rotY: 0.28, type: 2 },
    { x: 86, z: 162, rotY: Math.PI - 0.15, type: 0 },
    { x: 118, z: 138, rotY: -0.32, type: 1 },
    { x: 132, z: 152, rotY: -0.58, type: 4 },
    { x: -692, z: -772, rotY: 0.78, type: 0 },
    { ...sacredPottery.stall },
    { ...kerameikosFurnishings.stall, type: 2 },
    { x: -724, z: -754, rotY: 1.15, type: 3 },
  ];

  // Complete the seeded shop plan against the same parcel frontages as
  // the adjacent houses. A change of street grading must not reshuffle it.
  const panathenaic = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way').frontages;
  const clusters = [
    { cx: -355, cz: -446, rx: 30, rz: 20, count: 14, rot: 0.20, types: [0, 1, 2, 4] },
    { cx: -340, cz: -380, rx: 38, rz: 30, count: 24, rot: 0.05, types: [0, 1, 2, 3, 4] },
    { cx: -290, cz: -340, rx: 30, rz: 24, count: 16, rot: -0.15, types: [1, 2, 0, 4] },
    { cx: -378, cz: -335, rx: 24, rz: 18, count: 12, rot: 0.10, types: [3, 0, 2, 1] }, // SW Agora near Simon's Workshop!
  ];

  for (const c of clusters) {
    let tries = 0;
    let added = 0;
    while (added < c.count && tries < c.count * 12) {
      tries++;
      const x = c.cx + (rnd() - 0.5) * c.rx * 2;
      const z = c.cz + (rnd() - 0.5) * c.rz * 2;
      if (distToPolylineWithTangent(x, z, panathenaic).dist < 11.2) continue;
      // Reserve the altar, the northern forecourt and the central open area.
      if (Math.hypot(x + 348, z + 478) < 22.0) continue;
      if (Math.hypot(x + 348.6, z + 468.1) < 15.0) continue;
      if (Math.hypot(x + 355, z + 408) < 22.0) continue;
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.4)) continue;
      stalls.push({
        x,
        z,
        rotY: c.rot + (rnd() - 0.5) * 0.28,
        type: c.types[(added + Math.floor(rnd() * c.types.length)) % c.types.length],
      });
      added++;
    }
  }

  // Resolve six pitches against the finished southeast courtyards.
  // Do this after the seeded draw so the rest of the city is unchanged.
  const setbacks=[
    [-286.8,-318.2,-286.8,-316.2],[-290.8,-327.6,-292.8,-328.1],
    [-278.6,-330.0,-277.6,-330.0],[-284.1,-339.9,-288.6,-347.9],
    [-290.7,-342.3,-296.7,-341.8],[-263.2,-354.4,-259.2,-348.9],
  ];
  for(const stall of stalls){
    const match=setbacks.find(([x,z])=>Math.hypot(stall.x-x,stall.z-z)<.1);
    if(match)[stall.x,stall.z]=match.slice(2);
    // Both northern dyers stand on the east verge.
    if(stall.type===1&&stall.x>-335&&stall.x<-326&&stall.z>-465&&stall.z<-448)stall.x=-323;
  }

  return {stalls,rnd};
}

// Use the shop's own bearing and leave the empty aisle behind the counter
// open. Dimensions use the same small collision inset as other market props.
const fixtures=[
  [[.25,.65,2.80,.95],[0,-1.24,3.90,.72],[-1.78,.15,.75,1.96],[1.97,.36,.49,1.69]],
  [[0,.62,3.20,1.05],[0,-1.25,4.40,.14]],
  [[0,.45,3.85,1.22],[0,-1.08,3.20,.66],[-1.62,1.32,.84,.64],[1.42,1.28,.80,.62]],
  [[1.15,.48,1.85,.88],[-.55,.55,.65,.65],[-1.82,1.18,.78,.58],[.85,-1.15,2.6,.55]],
  [[0,.35,3.35,1.10],[-1.18,-.92,.92,.58],[.85,-1.12,1.65,.44]],
];

export function marketObstacles(stalls){
  const obstacles=[];
  for(const {x,z,rotY,type} of stalls){
    const [w,d]=stallBearings[type],s=Math.sin(rotY),c=Math.cos(rotY);
    const add=(u,v,w,d)=>obstacles.push({x:x+c*u+s*v,z:z-s*u+c*v,rotY,w,d});
    for(const box of fixtures[type])add(...box);
    for(const i of [-1,1])for(const j of [-1,1])add(i*w/2,j*d/2,.17,.17);
  }
  return obstacles;
}


// Register exclusions from the same stations used by the animal and
// marker instances. This list remains live when citizens are hidden.
export const marketAnimals={
  northLoad:{x:-421,z:-524.8},
  southLoad:{x:-311,z:-389},
  southHorse:{x:-299,z:-370},
  eastHorse:{x:-314,z:-425},
};
export const wayMarkers=[
  {x:-435.4,z:-548.2,ry:.45,sc:.98},
  {x:-421.5,z:-540.8,ry:2.35,sc:.98},
  {x:-292,z:-390,ry:.95,sc:.96},
  {x:-330.2,z:-425,ry:-1.45,sc:.98},
];

// The four smaller, single-counter stands at the two entrances and by
// the cart. The north counter serves the street rather than the rear plot.
export const agoraCounters=[
  {x:-412.0,z:-521.5,ry:-2.32,sc:.98,tint:0xb6694a},
  {x:-282.5,z:-377.5,ry:-2.25,sc:1,tint:0xcba96e},
  {x:-304.4,z:-378.0,ry:1.89,sc:.96,tint:0xd8cab2},
  {x:-343.5,z:-432.0,ry:1.62,sc:.98,tint:0x9b5446},
];

export function counterBounds(counters){
  return counters.flatMap(({x,z,ry=0,sc=1})=>{
    const at=(u,v,w,d)=>({x:x+sc*(Math.cos(ry)*u+Math.sin(ry)*v),
      z:z+sc*(-Math.sin(ry)*u+Math.cos(ry)*v),rotY:ry,w:sc*w,d:sc*d});
    return [at(0,.22,2.75,.96),...[-1,1].flatMap(i=>[-1,1].map(j=>at(i*1.55,j*1.05,.15,.15)))];
  });
}
export const counterObstacles=counterBounds(agoraCounters);
