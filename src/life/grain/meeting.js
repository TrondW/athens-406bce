// The neighbours' meeting, the last evening of book five: who sits where, on
// what, and from where one sees it.
//
// The lane before his door falls towards Myrto's. The house across it has a
// flight of steps and a landing: that is where the chair stands, beside the
// neighbour's herm, with everybody in front of him. Two benches lie across the
// lane, a third against Lykos' own wall, beside his open door. On the house
// side one gets past them, and past the foot of the steps one gets on.
//
// All in the frame of the plot (world/home-site.js): [u,v] is u metres along
// the lane, towards Myrto's, and v metres out from the wall of the house.
import {homeAt,homeYaw} from '../../world/home-site.js';
import {round} from './round.js';
const to=(u,v,a,b)=>+homeYaw(Math.atan2(a-u,b-v)).toFixed(3);
/** Two ends of each bench, from above: how it lies on the slope is asked of the ground. */
export const benches=[[[-.95,.46],[-2.3,.46]],[[-3.38,1.05],[-3.38,2.87]],[[-4.62,1.05],[-4.62,2.87]]];
export const DEEP=.32,HIGH=.43;
/** The key to her door, on the wood between the two of them, once she has put it there. */
export const key=[-1.60,.44];
/** The chair's table with what somebody has brought, at the foot of the steps. */
export const table={at:[-1.14,2.86],w:.62,d:.42,h:.60};
/** The stone from the wall, if it became a step. */
export const step={at:[.04,.40],w:.42,d:.26,h:.12};
/** Where the talk begins: between the benches. */
export const middle=homeAt(-2.15,1.7).map(n=>+n.toFixed(3));
const seats={
  lykos:[-1.30,.50,-1.42,3,'sit'],myrto:[-1.92,.50,-1.95,3,'sit'],
  friend:[-3.34,1.36,0,1.9,'sit'],'g-ampelis':[-3.34,1.96,0,2.2,'sit'],'g-chrysis':[-3.34,2.56,0,2.4,'sit'],
  'g-kteson':[-2.30,3.02,.4,2.5,'handUp'],smikythion:[-.02,2.70,-2.6,1.5,'standStaff'],
  mikon:[1.25,2.58,.9,0,'sit'],'w-simylos':[-5.45,1.25,0,1.9,'idle'],
};
// Whoever else lives in the street. Nobody says anything, and all of them came.
const kinds={man:{sex:'men',age:'adult'},old:{sex:'men',age:'elder'},woman:{sex:'women',age:'adult'},crone:{sex:'women',age:'elder'},boy:{sex:'men',age:'child',dress:'tunic'}};
const rest=[
  [-4.58,1.36,'crone','sit'],[-4.58,1.96,'old','sit'],[-4.58,2.56,'woman','sit'],
  [-5.60,1.95,'man','folded'],[-5.55,2.62,'woman','hip'],[-6.15,1.55,'old','lean'],[-6.25,2.30,'man','idle'],
  [3.45,1.25,'man','folded'],[3.95,1.95,'woman','clasp'],[4.45,1.30,'boy','behind'],
];
export const neighbours=()=>rest.map(([u,v,k,act],i)=>{const [x,z]=homeAt(u,v);return {x,z,yaw:to(u,v,-.4,1.9),act,who:{seed:6203+i*37,...kinds[k]},things:act==='lean'?['staff']:[]}});
export const around={at:homeAt(-2.4,1.7),r:7.5};

// ---- the pictures ----
const wide={
  // From behind the last row, down the lane: all their backs, and the chair, the table, the open door.
  street:[-7.45,1.0,2.42,-.4,1.72,1.02,40],
  // From behind the chair: all their faces; and from beside him, with the table and the door.
  faces:[1.9,2.62,2.75,-3.3,1.45,.92,40],
  late:[2.2,1.2,2.6,-2.2,1.6,.35,54],
  // The chair, on the steps beside the herm, with the lamp and the bread before him.
  chair:[-2.95,.98,1.5,-.42,2.72,1.0,51],
  // From Kteson's side: the lane goes on behind him.
  steps:[-1.95,2.45,1.5,-.02,2.70,1.98,38],
  // Their hands, and what lies between them.
  key:[-1.56,1.42,1.12,-1.62,.42,.60,38],
  // What somebody has brought.
  bread:[-1.78,2.02,1.24,-1.12,2.86,.55,36],
  door:[-2.75,2.25,1.75,-.6,.2,.75,50],
  two:[-1.55,2.95,1.45,-1.62,.5,1.0,48],
  row:[-1.35,1.75,1.22,-3.9,1.95,1.02,44],
  // Simylos at the back, who puts his hand up over their heads: seen from between the two rows.
  back:[-4.15,.62,1.72,-5.45,1.26,1.50,40],
  // Kteson, with room for the hand that he has had up since they started.
  hand:[-1.0,1.55,1.5,-2.2,3.02,1.5,42],
};
const faces={
  lykos:[-.72,1.72,.02,34],myrto:[-1.42,1.86,.02,34],friend:[-2.10,1.62,.02,34],'g-ampelis':[-2.12,2.12,.02,34],'g-chrysis':[-2.14,2.10,.02,34],
  'g-kteson':[-1.15,1.98,-.05,34],smikythion:[-1.75,1.95,-.62,34],mikon:[.75,1.05,-.25,34],'w-simylos':[-4.05,1.75,.02,34],
};
/** The boy sits on the edge of the landing and lets his legs hang. */
export const street=round({seats,wide,faces,alias:{wide:'street',over:'two'},before:true,edge:.305,first:'faces'});
/** For the cast of the book: {at, yaw, clip}. */
export const cast=street.places;
