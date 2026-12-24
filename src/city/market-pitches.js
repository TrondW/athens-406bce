// Shared by the renderer, solid obstacles and optional vendor placement.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {earlierHeroesPlan} from '../arch/eponymous-heroes.js';
import {openDrain,coveredDrain} from '../world/agora-drain.js';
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

// The Agora's stalls stand in rows, back to back, with an aisle before every
// counter and a gap after each fourth booth. Buyers knew each part of the
// market by what was sold there, so one trade keeps together. The middle of
// the square, the altars and the monuments stay open. Which trade stood where
// is conjecture.
const clearings=[
  // [x, z, half width, half depth]; a booth's own reach is added.
  [-355,-408,19,19],[-349,-468,13,12],[-379,-306,23,24],[-392,-330,4,8],[-392.5,-347,2.7,16],[-310,-293,42,22],[-285,-336,11,12],[-285,-324,8,7],[-371.5,-488,5,5],
  [-364,-431,3.4,3.2],[-333,-370.5,2,2],[-318,-362,2,2],[-327,-356,2,2],[-308,-348,2,2],[-342,-418,2,2],[-390.5,-410,2,4],
];
export function marketRows(count,way){
  const rot=.05,c=Math.cos(rot),s=Math.sin(rot),runs=[];
  const small=[...Object.values(marketAnimals),...wayMarkers,...agoraCounters,...stripedStalls,...potteryTables];
  for(let row=-7;row<=7;row++)for(const side of [0,1]){
    let run=[];
    for(let i=-9;i<=13;i++){
      const u=i*5.4+Math.floor(i/5)*2.6,v=row*12.9+(side?2.15:-2.15);
      const x=-350+c*u+s*v,z=-386-s*u+c*v,k=way.findIndex(([,b])=>b>z),[p,q]=[way[k-1],way[k]];
      const free=x>-391&&z>-464&&z<-326&&p&&x<p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1])
        &&distToPolylineWithTangent(x,z,way).dist>=11.2
        &&distToPolylineWithTangent(x,z,openDrain.pts).dist>4.6&&distToPolylineWithTangent(x,z,coveredDrain).dist>3.4
        &&!clearings.some(([a,b,w,d])=>Math.abs(x-a)<w+2.7&&Math.abs(z-b)<d+2.3)
        &&!small.some(o=>Math.hypot(o.x-x,o.z-z)<4.6);
      if(free)run.push({x,z,rotY:rot+(side?0:Math.PI),row:2*row+side,i});
      else if(run.length){runs.push(run);run=[]}
    }
    if(run.length)runs.push(run);
  }
  // Whole rows first; the shortest scraps of row are left empty.
  runs.sort((a,b)=>b.length-a.length||a[0].row-b[0].row);
  const slots=[];for(const run of runs)slots.push(...run.slice(0,count-slots.length));
  return slots.sort((a,b)=>a.row-b.row||a.i-b.i);
}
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
    // Relocated out of the wet Eridanos channel (-724,-754; 1.16m) onto open outside-wall Sacred Way ground (35.9m from Eridanos, 22.7m from wall, 11.8m outside road edge, 5.7m from tombs, resolveCapsule r=3.6m clear).
    { x: -757.0, z: -729.0, rotY: -0.41, type: 3 },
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

  const first=stalls.length;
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
  // The draw above fixes how many stalls of each kind there are, and keeps the
  // random sequence for everything after it. The rows decide where they stand.
  const drawn=stalls.splice(first).sort((a,b)=>a.type-b.type),rows=marketRows(drawn.length,panathenaic);
  for(const [i,{x,z,rotY}] of rows.entries())stalls.push({x,z,rotY,type:drawn[i].type});

  return {stalls,rnd};
}

// Allow for the full exposed water table below the upper coping, the
// side walls of the descent, and the draw ropes on neighbouring booths.
export function aiakeionApproach(stalls,heightAt){
  const {enu:[cx,cz],bearingDeg,W,L}=MONUMENTS_406BCE.aiakeion;
  const rotY=bearingToRotY(bearingDeg),d=L/2+3.4;
  const heroes=earlierHeroesPlan(heightAt);
  const plots=[
    {cx,cz,rotY,halfW:W/2+2.48,halfD:L/2+2.48},
    {cx:cx+d*Math.sin(rotY),cz:cz+d*Math.cos(rotY),rotY,halfW:3.65,halfD:3.4},
    {cx:heroes.cx,cz:heroes.cz,rotY:0,halfW:heroes.width/2+.25,halfD:heroes.length/2+1.55},
  ];
  for(const {x,z,type,rotY} of stalls){
    // The last booth centre is 30.46 m away. Its browsing aisle
    // reaches back into the circle walked by the western group.
    if(Math.abs(x-cx)>27||Math.abs(z-cz)>34)continue;
    const [w,d]=stallBearings[type];
    plots.push({cx:x,cz:z,rotY,halfW:w/2+.52,halfD:d/2+.45});
    // Keep the people browsing both halves of the stand clear as well.
    plots.push({cx:x+3.12*Math.sin(rotY),cz:z+3.12*Math.cos(rotY),rotY,halfW:1.48,halfD:.70});
  }
  return plots;
}

// Sun-bleached and mineral-dyed linen, grouped by trade.
export const stallDyes = [
  [0xc4b79f, 0x9e8b70, 0x8b5e4f, 0x626e74], // 0: Pottery — sun-bleached flax, oatmeal hemp, faded madder, dusty slate-woad
  [0x8f5b4d, 0x9d8458, 0x616c72, 0xb8a991], // 1: Textile Dyer — weathered madder, muted ochre, faded woad-slate, raw linen
  [0x6b725d, 0xb8a991, 0x9d8458, 0x8b5e4f], // 2: Olive Oil / Wine / Produce — dried olive-sage, unbleached flax, ochre, faded red
  [0x6e6a62, 0x875a4c, 0x9b8359, 0x666e5c], // 3: Bronze-Smith / Armorer — soot-weathered canvas, iron-oxide, ochre, olive
  [0x626e74, 0xc4b79f, 0x9b8359, 0x6b725d], // 4: Money-Changer / Scribe — muted civic slate, raw flax, ochre, sage
];

// Exchange existing cloth between merchants of the same trade. This retains
// the seeded distribution and draw order. The booths stand in rows, so what
// matters is the cloth on either side, behind and next but one.
export function separateAwnings(stalls){
  const market=stalls.filter(s=>s.x>-410&&s.x<-240&&s.z>-525&&s.z<-284);
  const near=new Map(market.map(a=>[a,market.filter(b=>b!==a).map(b=>[b,Math.hypot(b.x-a.x,b.z-a.z)]).filter(([,d])=>d<15)]));
  const cost=a=>near.get(a).reduce((sum,[b,d])=>sum+(a.tint===b.tint?(d<7.6?40:0)+15-d:0),0);
  for(let pass=0;pass<6;pass++){
    let moved=false;
    for(let i=market.length-1;i>=0;i--){
      const a=market[i];
      let gain=.01,choice;
      for(const b of market){
        if(a.type!==b.type||a.tint===b.tint)continue;
        const before=cost(a)+cost(b);
        [a.tint,b.tint]=[b.tint,a.tint];
        const saved=before-cost(a)-cost(b);
        [a.tint,b.tint]=[b.tint,a.tint];
        if(saved>gain){gain=saved;choice=b;}
      }
      if(choice){[a.tint,choice.tint]=[choice.tint,a.tint];moved=true;}
    }
    if(!moved)break;
  }
}

// Use the shop's own bearing and leave the empty aisle behind the counter
// open. Dimensions use the same small collision inset as other market props.
// x, z, width, depth, top above the stall datum
export const produceDisplays=[
  [0,.45,3.85,1.22,.98],[0,-1.08,3.20,.66,.64],
  [-1.62,1.43,.84,.64,.49],[1.42,1.43,.80,.62,.42],
];
const fixtures=[
  [[.25,.65,2.80,.95],[0,-1.24,3.90,.72],[-1.78,.15,.75,1.96],[1.97,.36,.49,1.69]],
  [[0,.62,3.20,1.05],[0,-1.25,4.40,.14]],
  produceDisplays,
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

// The five striped tents beside the well have different spans and heights.
// The last three entries are the three visible dyes on the merchant's board.
export const stripedStalls=[
  {x:-364.2,z:-468.8,ry:.54,w:3.2,d:2,hF:2.34,hB:2.68,dye:0,bolts:[0,1,3]},
  {x:-365.4,z:-472.6,ry:.44,w:3.1,d:2,hF:2.32,hB:2.66,dye:2,bolts:[2,3,1]},
  {x:-361.8,z:-490.2,ry:.24,w:3.1,d:2,hF:2.32,hB:2.66,dye:1,bolts:[1,2,0]},
  {x:-373,z:-471.5,ry:.52,w:3.6,d:2.3,hF:2.38,hB:2.74,dye:2,bolts:[0,1,2]},
  {x:-373.8,z:-491,ry:.32,w:3.8,d:2.4,hF:2.4,hB:2.78,dye:1,bolts:[1,3,0]},
];
export const stripedCounter=({w,d})=>[0,.12,w-.32,d*.52,.885];

export const stripedObstacles=stripedStalls.flatMap(stall=>{
  const {x,z,ry,w,d}=stall;
  const at=(u,v,w,d)=>({x:x+Math.cos(ry)*u+Math.sin(ry)*v,
    z:z-Math.sin(ry)*u+Math.cos(ry)*v,rotY:ry,w,d});
  return [at(...stripedCounter(stall)),...[-1,1].flatMap(i=>[-1,1].map(j=>at(i*w/2,j*d/2,.15,.15)))];
});

// Between a front post and the board is a gap of a hand and a half: whoever
// walked along the board went into it and stuck. A round cheek fills it, set
// back towards the board, so that a shoulder slides out and round the post.
export const counterCheeks=[
  ...agoraCounters.map(({x,z,ry=0,sc=1})=>({x,z,ry,sc,u:1.55,post:1.05,board:.22+.96*.45})),
  ...stripedStalls.map(({x,z,ry,w,d})=>({x,z,ry,sc:1,u:w/2,post:d/2,board:.12+d*.52*.45})),
].flatMap(({x,z,ry,sc,u,post,board})=>[-1,1].map(i=>{
  const v=(post+.07+board)/2-.02,r=(post+.07-board)/2;
  const at=(u,v,r)=>({x:x+sc*(Math.cos(ry)*u*i+Math.sin(ry)*v),z:z+sc*(-Math.sin(ry)*u*i+Math.cos(ry)*v),r:sc*r});
  // The others round the narrow side, between the posts.
  return [at(u,v,r),at(u-.15,.4,.4),at(u-.3,-.1,.56)];
}).flat());

// Sites paired with a small jar on the boards and a pithos beside the
// table. Its offsets are local so that neither handle crosses the legs.
export const potteryTables=[
  [-374.05,-480.32,1.72,.22,-.99],[-368,-468,.25,-.67,-.97],
  [-364,-492,1.45,-.26,-.95],
  [83.75,139.79,.22,-.61,-.99],[111.14,148,-.30,-.82,.99],
  [-707.73,-794.71,2.38,.65,-.96],
].map(([x,z,ry,u,v])=>({x,z,ry,u,v,sc:1.02}));

// Keep the second table beneath each shade clear of the corner post.
// Select alternating shops in their original order before filtering by district.
export function sideTables(stalls){
  const tables=[];
  for(const [type,u,v,angle,sc] of [[1,0,1.85,0,.96],[3,1.55,1.45,-.18,.94],[4,-.05,1.48,0,.92]]){
    const row=stalls.filter(s=>s.type===type);
    for(const [i,{x,z,rotY}] of row.entries()){
      if(type!==3&&i%2)continue;
      const s=Math.sin(rotY),c=Math.cos(rotY);
      tables.push({x:x+u*c+v*s,z:z-u*s+v*c,ry:rotY+angle,sc,small:type!==1});
    }
  }
  return tables;
}

export function tableBounds(stalls){
  return [...potteryTables,...sideTables(stalls)].map(({x,z,ry,sc,small})=>({
    x,z,rotY:ry,w:sc*(small?1.135:2.754),d:sc*(small?.706:1.006),
  }));
}
