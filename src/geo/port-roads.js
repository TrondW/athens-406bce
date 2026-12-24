// Positive X east and positive Z south. The three published controls are
// archaeological locations on the southern (middle) wall. Their metre
// precision here allows a reproducible fit, not phase-level survey accuracy.
import {wgs84ToENU} from './enu.js';
import {PORT_GATES,PORT_WALL_ENDS} from './attic-coast.js';
import {longWallJunctions as joints} from './fortification-survey.js';
export const wallTies=[
  ['Tavros · Vrioulon',37.96235,23.7026,'380237FLW1'],
  ['Tavros · Thessalonikis',37.96197,23.70144,'380237FLW2'],
  ['Moschato · tower',37.95635,23.6843,'380237FLW3'],
].map(([name,lat,lon,slug])=>{
  const [x,,z]=wgs84ToENU(lat,lon);
  return {id:'long-wall-'+slug.toLowerCase(),name,lat,lon,point:[x,z],url:'https://topostext.org/place/'+slug};
});
const south=wallTies.map(t=>t.point);
const span=183;
const offset=([x,z],i)=>{
  const [a,b]=south[Math.max(i-1,0)],[c,d]=south[i+1]??PORT_WALL_ENDS.south;
  const length=Math.hypot(c-a,d-b);
  return [x-span*(d-b)/length,z+span*(c-a)/length];
};
const north=south.map(offset);
const midpoint=([x,z],i)=>[(x+north[i][0])/2,(z+north[i][1])/2];
// The two roads have different destinations. The curtains leave the city
// wall at the estimated junctions of docs/FORTIFICATION_SURVEY.md.
export const corridors={
  north:[joints.north,[-1400,0],[-1790,367],...north,PORT_WALL_ENDS.north],
  south:[joints.south,[-1270,584],[-1660,785],...south,PORT_WALL_ENDS.south],
  protected:[[-1390,507],[-1790,488],...south.map(midpoint),PORT_GATES.middle],
  external:[[-1480,48],[-1820,300],[-2220,745],[-3820,1415],[-5100,1930],[-6250,2410],PORT_GATES.asty],
  // Earlier Phaleric curtain. Its survival and exact course are uncertain.
  phaleric:[joints.phaleric,[-1050,1250],[-1360,2140],[-1630,3060],PORT_WALL_ENDS.phaleric],
};
