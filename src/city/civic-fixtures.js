// Reconstructed street furniture. Keep the rendered bearings and player
// collision outlines on the same footprints, including their turned corners.
export const bronzePedestal={x:-362.5,z:-454.5,rotY:.92};
// East verge at the junction of the Way with the western Melite road.
export const mintCrossingHerm=[-192.6,-261.3];
// Face the junction from the southwest shoulder, beyond both gutters.
export const kollytosHerm=[21.5,367.95];
// Conjectural markers on the Tripods street. Leave the narrow house
// approaches open on both sides of their marble feet.
export const northTripodsHerm=[161.5,-209.25];
export const southTripodsHerm=[219.25,66.75];
export const fountainHouses=[
  {x:-368.5,z:-488.5,rotY:.58},
  {x:126,z:154,rotY:-.55},
];
// Six shafts of the draw house. Leave the outer drums and their abaci
// clear of the projecting anta bases and keep a triglyph on each axis.
export function southeastFixtures(W,D){
  const pitch=(W-2*1.45)/5;
  const columns=Array.from({length:6},(_,i)=>[(i-2.5)*pitch,D/2-.72]);
  const triglyphs=[-W/2+.45,...Array.from({length:11},(_,i)=>(i-5)*pitch*.5),W/2-.45];
  return {columns,triglyphs,basinW:W-2.4,basinZ:-D/2+1.85};
}

export const publicWells=[
  {x:-367.5,z:-482.5,rotY:.35},
  {x:-318,z:-362,rotY:-.40},
  {x:88,z:154,rotY:.15},
];

// Interpretive placements outside the Royal Stoa. The south bench is
// parallel to the hall and beyond the scribe's guy ropes. The basin
// stands beside the north entrance to the square, clear of the Lithos.
export const royalSeats=[
  {x:-377.36,z:-505.78,ry:68*Math.PI/180},
  {x:-371,z:-511,ry:1.92},
];
export const royalBasin={x:-371.35,z:-514.22};
export const civicBasins=[
  // Before the steps of the Stoa of Zeus, clear of the base of the god at (-384, -484).
  {x:-388,z:-481.2},royalBasin,{x:-358,z:-446},
  {x:-327,z:-356},{x:98,z:143},
];

// The larger marble basins at the ways in to sanctuaries. Drawn in
// athens_living_props.js and solid in collision_world.js, so that nobody walks
// or stands through them. The order sets the turn of each.
export const washingBasins=[
  [-133.31,-27.36],[-132.18,-22.04],       // in the Propylaia, before the piers on either side of the way
  [-124,-26],[-86,-30],[-36,-30],     // before the Propylaia and the Parthenon
  [-374.5,-478],                      // the steps of the Stoa of Zeus
  [94,144],[110,152],                 // sanctuary and theatre of Dionysos
  [-742,-756],
];

// The seats and their occupants share one list, ordered to preserve the
// seeded choice of citizen at each end. The last bench flanks the Way.
export const agoraSeats=[
  // The second stands end to end with the fourth, clear of the path to the stoa: at (-384, -484) rises the base of Zeus Eleutherios.
  {x:-382,z:-489.1,ry:1.75}, {x:-384.97,z:-472.08,ry:1.75},
  {x:-385,z:-476,ry:1.75}, {x:-384.5,z:-469.5,ry:1.75},
  ...royalSeats,
  {x:-356,z:-478,ry:.45}, {x:-344,z:-453,ry:-2.4},
];

export const southernSeats=[{x:-298,z:-302,ry:.05},{x:-282,z:-302,ry:.05}];
// Clear the theatre fountain house, both festival stalls and the rim
// of the stepped forecourt. The bearings follow the local slopes.
export const theatreSeats=[
  {x:78,z:138,ry:.72},{x:93,z:151,ry:.50},{x:100,z:152,ry:.67},
  {x:116,z:144,ry:.18},{x:128.71,z:157.53,ry:.52},{x:72,z:156,ry:.42},
];
export const civicSeats=[...agoraSeats,...southernSeats,...theatreSeats];
