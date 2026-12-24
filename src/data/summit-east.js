// Where things stand east and south-east of the Parthenon. The buildings are
// made in src/arch/summit-southeast.js, the people in src/living/summit-folk.js.
//
// Attested on the rock (G. P. Stevens, Hesperia 15, 1946, pp. 1-26, figs. 3,
// 22, 23; Hesperia Suppl. 3, 1940, pp. 41-51): beds for two walled courts open
// to the sky in the corner, about 39 by 16.5 m together. The front one had
// walls one Attic foot thick and a porch that looked to the middle of the
// Acropolis. The rear one, with a gate near its south-west corner, was a yard
// for the works. The rock was dressed level south and east of the precinct of
// Zeus; where the ground had to be filled up it was gravel. No paving was found.
// Conjectural: the name (Stevens says Pandion, whose statue Pausanias saw on
// the Acropolis, 1.5.4; others say Erechtheus), the four columns and the gable
// (his drawing), every height, all that stands inside the two courts, which
// stelai stood beside the way, the tripod, the basin, the bench under the
// south wall, and the line that feet had worn to the porch.
// Left out as later than 406: the round temple of Roma, the Attalid groups, Io
// and Kallisto, Iphikrates, and the monuments by the east steps.

import {MONUMENTS_406BCE as monuments} from './monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {summitPoint} from '../world/parthenon-axis.js';

// Stevens's fig. 22 laid on the surveyed circuit wall: the middle of the
// front, the quarter it looks to, half the width, and how deep each court is.
export const courts={x:91.97,z:-10.95,yaw:-2.098,half:8.25,front:20.6,back:38.4};
const C=Math.cos(courts.yaw),S=Math.sin(courts.yaw);
/** u to the south along the front, v out of the door (inside is negative). */
export const courtPoint=(u,v)=>[courts.x+C*u+S*v,courts.z-S*u+C*v];
export const thin=.328,door=.95,gate=[-24.9,-21.7],shed=[-34.6,-24.4];
// Straight pieces of wall: [u0,v0,u1,v1,kind].
export const courtWalls=[
  [-8.25,0,-4.45,0,'front'],[-4.45,0,-door,0,'porch'],[door,0,4.45,0,'porch'],[4.45,0,8.25,0,'front'],
  [-8.25,-.164,-8.25,-20.6,'front'],[8.25,-.164,8.25,-20.6,'front'],[-8.25,-20.6,8.25,-20.6,'front'],
  [-8.25,-20.6,-8.25,-38.4,'yard'],[-8.25,-38.4,8.25,-38.4,'yard'],[8.25,-38.4,8.25,gate[0],'yard'],[8.25,gate[1],8.25,-20.6,'yard'],
];
export const porchColumns=[-4,-1.42,1.42,4];

// Small gifts beside the way: kind, place, quarter turn. Cutting 40 is a bed of
// about 2.7 by 2.6 m that Stevens reads, perhaps, as a small altar.
export const smallGifts=[
  {kind:'altar',at:[38.7,-26.8],yaw:.18,halfW:1.36,halfD:1.31,h:1.5},
  {kind:'stele',at:[48.2,-26.6],yaw:.06,w:.56,h:1.62,t:.15,crown:'gable'},
  {kind:'stele',at:[49.75,-26.75],yaw:-.03,w:.48,h:1.24,t:.13,crown:'flat',page:'names'},
  {kind:'stele',at:[51.5,-26.55],yaw:.02,w:.64,h:1.98,t:.17,crown:'palm'},
  {kind:'stele',at:[67.0,-17.6],yaw:3.02,w:.52,h:1.42,t:.14,crown:'palm',page:'names'},
  {kind:'stele',at:[68.7,-17.2],yaw:2.94,w:.60,h:1.78,t:.16,crown:'gable'},
  {kind:'basin',at:[86.0,-18.9],yaw:0,radius:.46,h:1.1},
  {kind:'tripod',at:[74.2,-24.6],yaw:.5,radius:.66,h:2.7},
  // On the made ground to the south, off the line of the free walk.
  {kind:'pillar',at:[50.0,12.2],yaw:-1.3,w:.44,h:1.86,halfW:.42,halfD:.42,tops:[['br-athena',.86]]},
  {kind:'stele',at:[53.6,14.6],yaw:-1.22,w:.58,h:1.70,t:.16,crown:'gable',page:'names'},
  {kind:'stele',at:[54.3,15.8],yaw:-1.28,w:.50,h:1.30,t:.14,crown:'palm'},
  {kind:'basin',at:[47.6,17.6],yaw:0,radius:.46,h:1.1},
  {kind:'pillar',at:[69.6,14.6],yaw:-1.5,w:.60,h:.92,halfW:.60,halfD:.60,tops:[['br-ox',.62]]},
  {kind:'row',at:[43.6,20.6],yaw:-1.66,w:2.5,d:.72,h:.74,halfW:1.42,halfD:.53,tops:[['br-herakles',.62,-.84,.12],['br-nike',.74,0],['br-horse',.60,.80,-1.2]]},
  // A left-over block on its way to the yard, on a sledge with rollers.
  {kind:'sledge',at:[83.6,16.4],yaw:1.86,halfW:.80,halfD:1.75,h:1.2},
];
// Small statues on the middle step of the long sides of the temple. Eleven beds
// were counted on the south side and seven on the north, none at the ends, and
// the first came soon after the temple was done (Stevens 1940 pp. 62-63; 1946
// p. 26). How many there were by 406 is unknown; ten are shown. The bronzes
// follow types found on the Acropolis (src/data/small-types.js).
// [metres along the temple to the east, +1 south or -1 north, figure, height, base length, finish]
export const stepGifts=[
  [-27.2,1,'br-athena',.86,.62],[-18.6,1,'br-horse',.66,1.10],[-8.4,1,'br-nike',.80,.60],[4.8,1,'br-athena',.96,1.46],[14.1,1,'br-apollo',.88,.62,'stone'],[25.6,1,'br-ox',.60,1.05],
  [-24.0,-1,'br-hermes',.80,.60],[-9.2,-1,'br-athena',.90,.66],[3.6,-1,'br-goat',.52,.90],[15.4,-1,'br-herakles',.84,.62],
];

// Gifts with a baked figure; src/world/summit-gifts.js builds base and figure.
export const eastGifts=[
  // The four-horse chariot of Pronapes at cutting 18, by the corner of the
  // temple: a plinth of 3.118 by 3.598 m on steps of one Attic foot, letters of
  // the fifth century, horses with all four feet on the ground (IG II2 3123;
  // Stevens 1946 pp. 17-21, figs. 20, 21). It looks to those who come along
  // the north side. The figures and the short wording are ours.
  {name:'pronapes',model:'quadriga',pos:[26.65,-24.0],yaw:-2.955,w:3.12,d:3.60,h:1.32,s:.90,text:'ΠΡΟΝΑΠΕΣΑΝΕΘΕΚΕΝ'},
  // The bronze Apollo stood opposite the temple (Paus. 1.24.8). Stevens looks
  // for him at the east end of the terrace (1946 pp. 15-16).
  {name:'apollo',pos:[51.4,-3.2],yaw:-1.75,w:1.8,d:1.1,h:.85},
  // Xanthippos, who fought at Mykale, and near him Anakreon (Paus. 1.25.1).
  // The spot is ours. Xanthippos borrows the figure of the general his son.
  {name:'xanthippos',model:'perikles',pos:[60.6,3.6],yaw:-1.95,w:1.0,d:1.0,h:1.05,text:'ΧΣΑΝΘΙΠΠΟΣ'},
  {name:'anakreon',pos:[63.4,.4],yaw:-2.15,w:1.0,d:1.0,h:.80,text:'ΑΝΑΚΡΕΟΝΤΕΙΟΣ'},
];

// Slabs on low blocks against the foot of the south wall. The outer face of the
// wall runs from (104,29) to (50,36) and it is three metres thick.
export const benchTop=.455;
export const southBenches=[[16,3.8],[27,5.7],[36.5,3.8]].map(([s,l])=>{
  const [ax,az]=[104,29],[bx,bz]=[50,36],q=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/q,uz=(bz-az)/q;
  // The inward side of the wall is (-uz, ux), to the north.
  return {x:ax+ux*s-uz*3.42,z:az+uz*s+ux*3.42,l,yaw:Math.atan2(-uz,ux)};
});

// From the bend of the great way past the precinct of Zeus to the porch.
export const eastPath=[[42.4,-20.2],[52,-22.9],[64,-22.7],[77,-18.9],[88.0,-12.6]];
// Level places cut for gifts, and the empty beds in them:
// [x, z, half length, half depth, turn, cuttings [u, v, half w, half d]].
export const rockBeds=[
  [38.6,-27.1,3.0,2.3,.18,[[-2.2,1.2,.30,.12],[2.25,-.8,.12,.34]]],
  [50.4,-25.9,3.9,1.9,.0,[[-3.1,-.5,.30,.10],[3.0,-.7,.34,.11],[2.95,.55,.42,.42]]],
  [67.6,-17.6,3.3,1.8,-.16,[[2.5,.0,.33,.10],[-2.4,.3,.30,.30]]],
  [74.3,-24.8,2.5,2.2,.4,[[-1.5,1.1,.28,.28],[1.6,-.7,.13,.13],[1.6,.3,.13,.13]]],
  [57.6,-29.0,3.6,2.4,-.35,[[-1.2,.2,.62,.44],[.9,-.5,.32,.10],[1.9,-.3,.32,.10],[2.0,1.1,.12,.12]]],
  [84.4,-23.0,4.2,2.6,.6,[[-1.9,.6,.40,.40],[.6,-.9,.36,.11],[1.8,-.7,.36,.11],[1.2,1.2,.75,.55]]],
];
// Where the rock was dressed down to a level floor (Stevens 1946, fig. 3, the
// dotted field), carried on to the north corner of the courts, cut in rock too.
export const dressedRock=[[31.7,-11.9],[37,-15],[60,-20.6],[78,-21.5],[89,-12.5],[97.5,-19],[88,-33],[84,-37.5],[58,-37.5],[57,-29.5],[36,-29.5],[31,-27]];

// The middle of the middle step, from the axis of the temple.
export const templeTurn=bearingToRotY(monuments.parthenon.bearingDeg);
export const stepPoint=(along,side)=>summitPoint(-side*(monuments.parthenon.W/2+.36),along);

/** Everything solid, for the walker and for those who stand about. */
export function* southeastFootprints(){
  const box=(u,v,halfW,halfD,h,more)=>({pos:courtPoint(u,v),rot:courts.yaw,halfW,halfD,h,...more});
  for(const [a,b,c,d] of courtWalls){const along=a!==c;yield box((a+c)/2,(b+d)/2,along?Math.abs(c-a)/2:.19,along?.19:Math.abs(d-b)/2,3.2)}
  for(const u of porchColumns)yield {pos:courtPoint(u,3.15),rot:0,radius:.34,h:3.6};
  for(const e of [-1,1])yield box(e*(door-.05),-.62,.07,.46,2.9);
  yield box(0,-7.6,1.0,.66,1.2);yield box(0,-15.6,.86,.86,3.2);
  for(const v of [-5.2,-6.9,-8.8])yield box(-7.55,v,.16,.36,1.7);
  yield box(7.72,-9.4,.25,1.95,.47,{tag:'bench'});
  // The yard: stacks of stone, timber, the shed.
  yield box(3.6,-29.4,1.25,.8,1.3);yield box(4.5,-34.2,.7,1.3,1.0);yield box(.4,-36.4,2.7,.85,.5);
  for(const v of [shed[0],(shed[0]+shed[1])/2,shed[1]])yield {pos:courtPoint(-5.1,v),rot:0,radius:.12,h:2.3};
  yield box(-7.35,-29.2,.5,2.1,.95);
  for(const e of [0,1])yield box(8.25-.80,gate[e]+(e?.06:-.06),.80,.07,2.3);
  for(const o of smallGifts){
    if(o.radius)yield {pos:o.at,rot:0,radius:o.radius,h:o.h};
    else yield {pos:o.at,rot:o.yaw,halfW:o.halfW??o.w/2+.03,halfD:o.halfD??o.t/2+.03,h:o.h};
  }
  for(const b of southBenches)yield {pos:[b.x,b.z],rot:b.yaw,halfW:b.l/2,halfD:.21,h:benchTop,tag:'bench'};
  // Measured from the ground beside the steps, 1.1 m below the middle one.
  for(const [a,side,,tall,l] of stepGifts)yield {pos:stepPoint(a,side),rot:templeTurn,halfW:.24,halfD:l/2,h:1.3+tall};
}
