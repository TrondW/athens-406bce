// What a road is made of, beyond its line and width: which stretches stay
// level for carts, how its steep stretches are climbed, where a shoulder is
// raised and where a boundary stone gives way. Builders ask by property; none
// of them needs to know a road by name. Lines and widths are in
// src/city/athens_master_plan.js, whose records are keyed by the same ids.
//
//   lift, mesh   height of the surface over the earth and its mesh spacing (m)
//   surface      'rock-cut' | 'workshop' | 'beaten-earth'; otherwise street
//   steps        'sanctuary'  wide court stairs, laid by agrai-ascent.js
//                'cartway'    steps beside a lane that stays passable for carts
//                'climb'      contour steps of way-ascent.js, besides ordinary flights
//                'gravel'     no steps: a cart street whose strip beside the ruts nobody would keep to
//                (none)       steps across the road, following its side slope
//   stepWidth    how much of the width they take (m)
//   treads       where the steps lie across the road (m from its middle)
//   landing      depth of the landing at the head of the steps (m)
//   role         what the renderer has to know, see src/core/roles.js
//   level        stretches without steps: a circle {at,r} or a box {x,z}
//   shoulder     raised verge near turns: {at:[points], near, far, side}
//   stones       exceptions for boundary stones near a point

const PARTS={
  panathenaic_way:{role:{contact:'agora'},steps:'climb',level:[
    {z:[-555,-290],why:'gravel kept passable for carts across the Agora'},
    {z:[-210,Infinity],why:'the climb has contour steps of its own beside the cart lane'}],
    stones:[
      {at:[-575,-670],along:-1,why:'a household lane'},
      {at:[-465,null],along:-16,why:'the gate cheeks and the river portal'},
      {at:[-449,null],along:-12,why:'the river portal'},
      {at:[-235,-45],none:true,why:'the bend opens on to the ramp forecourt'}],
    openShoulder:{z:[-551,-294]}},
  peripatos:{lift:.108,mesh:1.5,surface:'beaten-earth',steps:'cartway',northBank:true,treads:[-1.86,-1.24,-.62],level:[
    {x:[-Infinity,-170],z:[-125,115],why:'graded for carts on both sides of the forecourt'}]},
  street_of_marble_workers:{mesh:1.45,surface:'workshop',steps:'gravel',
    shoulder:{at:[[-444.6,-314.6],[-938.6,-421.5]],near:5.4,far:8.8,side:'right'},
    sparseStones:true,stones:[
      {at:[-489,-236.5],opposite:true,why:'the prison'},
      {at:[-495,null],along:6.05,why:'the Koile junction'}]},
  // It joins inside the first turn of the workshop street.
  peiraic_street:{shoulder:{at:[[-444.6,-314.6]],near:5.4,far:8.8,side:'both'}},
  piraeus_highway:{role:{look:'fieldTrack'}},
  peiraic_road:{role:{look:'fieldTrack'}},
  koile_road:{mesh:1.55,surface:'rock-cut'},
  street_of_tripods:{mesh:2.6},
  lyceum_ground_road:{mesh:2.8},
  acharnian_road:{steps:'cartway',treads:[-3.31,-3,-2.48,-1.90],landing:.66,verge:{at:[[-325.8,-562.4],[-316.8,-577.6]],near:11,far:19}},
  phaleron_road:{stepWidth:5,level:[
    {at:[130,633.2],r:3.4,why:'a landing at the sharp bend outside the gate'}]},
  olympieion_road:{steps:'sanctuary',stones:[{near:[328.7,73.5],r:2,along:5,why:'a household lane'}]},
  delphinion_road:{steps:'gravel'},
  sacred_way:{stones:[
    {at:[-580,null],opposite:true,why:'the river wall'},
    {at:[-725,-732],along:12,why:'the gate cheeks'}]},
  demosion_sema:{stones:[{at:[-804.67,null],along:1.5,why:'the grain field'}]},
};
const NONE=Object.freeze({});
const within=([a,b]=[-Infinity,Infinity],v)=>v>a&&v<b;
const smooth=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const raised=(s,x,z)=>s?1-smooth(Math.min(...s.at.map(p=>Math.hypot(x-p[0],z-p[1]))),s.near,s.far):0;

export const roadParts=road=>PARTS[road?.id]??NONE;
export const roadsWithParts=()=>Object.keys(PARTS);
/** Is this stretch graded, so that no steps may be laid? */
export const isLevel=(road,x,z)=>(roadParts(road).level??[]).some(s=>s.at?Math.hypot(x-s.at[0],z-s.at[1])<s.r:within(s.x,x)&&within(s.z,z));
/** 0..1: how far the shoulder of a turn is raised here. */
export const shoulderAt=(road,x,z,left=false)=>{const s=roadParts(road).shoulder;return s&&(!left||s.side==='both')?raised(s,x,z):0};
/** 0..1: how far the outer verge is eased here, on both sides. */
export const vergeAt=(road,x,z)=>raised(roadParts(road).verge,x,z);
/** The exception for a boundary stone whose station is (x,z) and whose foot is (u,v). */
export const stoneAt=(road,x,z,u=x,v=z)=>(roadParts(road).stones??[]).find(s=>s.near?
  Math.hypot(u-s.near[0],v-s.near[1])<s.r:Math.abs(x-s.at[0])<.1&&(s.at[1]===null||Math.abs(z-s.at[1])<.1))??NONE;
