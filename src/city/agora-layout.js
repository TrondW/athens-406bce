// Local fits to primary plans. See docs/AGORA_QUARTERS.md for controls,
// unresolved phases and analytic simplifications. +z points south.
// A wing is a roofed volume. It need not correspond to one ancient room.
// Its outline runs clockwise from local NW. Doors are offsets from the
// start of the indicated side (N,E,S,W = 0,1,2,3). Widths in metres.
import {industrialPoint} from './industrial-houses.js';
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

export const quarterPoint=({origin:[x,z],rotY},u,v)=>{
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return [x+c*u+s*v,z-s*u+c*v];
};
const wing=(rect,doors=[],options={})=>({rect,doors,...options});
const lot=(id,origin,rotY,outline,wings,options={})=>({
  id:'agora-'+id,origin,rotY,outline,wings,edges:[],...options,
});
const box=(w,d)=>[[0,0],[w,0],[w,d],[0,d]];
const yard=(id,x,z,w,d,wings,options)=>lot('industrial-'+id,industrialPoint(x,z),-.49,box(w,d),wings,options);

// Young, Hesperia 20 (1951), fig. 7 and pp. 188–201, 228–233, 238–249.
// Use the standing C/D model as the datum even where the independent
// site registration differs. No fourth-century built drain or workshop K.
const valley=[
  // A: an unresolved southern edge. Width 3.90 clear in the east room.
  yard('a',14.36,39.58,5.95,6.3,[
    wing([0,0,5.95,6.3],[[0,3.825,1.25]],{socle:.45,partitions:[[1.60,0,1.60,6.3,2.1]]}),
  ],{front:[3.825,0],note:'north wall and passage, inferred south limit'}),
  // B retains the entire 21.5+ m roadway line, leaving a yard against
  // the western rise. The two transverse wings are a housing hypothesis.
  yard('b',2.2,18,12.16,21.58,[
    wing([0,0,12.16,4.6],[[2,4.68,1.05]],{partitions:[[4.4,0,4.4,4.6,2.25]],ridge:.77}),
    wing([0,16.02,12.16,21.58],[[0,7.01,1.1]],{partitions:[[5.5,16.02,5.5,21.58,18.23]]}),
  ],{edges:[[0,4.6,0,16.02],[12.16,4.6,12.16,16.02,8.5,1.18]],
     front:[12.16,8.5],note:'retaining wall, conjectural yellow clay yard and wings'}),
  // The 8 m gap between D and E preserves the open square. F continues
  // the west frontage. Its trough has three plastered sides.
  yard('e',11,-26.91,5.5,7.8,[
    wing([0,0,5.5,7.8],[[2,2.52,1.1]],{turn:true}),
  ],{front:[2.98,7.8],note:'rectangle on retaining wall, opening restored'}),
  yard('f',11,-31.26,3.7,4.35,[],{
    edges:[[0,0,0,4.35,2.07,.97],[0,0,3.7,0],[3.7,0,3.7,4.35]],
    front:[0,2.07],vat:[.225,.225,3.475,4.125],note:'early open work court, plastered trough'}),
  // K: east closure not found. Leave the NE room open, with well.
  // The south pair is connected. No NW–SW doorway is shown.
  yard('k',22.35,-3.5,8.4,8.6,[
    // The door stands clear of the well curb. Its place is inferred.
    wing([0,0,4.03,3],[[1,2.25,.94]],{socle:.60}),
    wing([0,3,8.4,8.6],[[0,6.55,1.02]],{socle:.60,partitions:[[4.03,3,4.03,8.6,4.95]]}),
  ],{edges:[[4.03,0,6.90,0],[8.4,0,8.4,3]],well:[5.38,1.42,.48],
    front:[7.65,0],note:'four spaces, open NE room, conjectural east closure'}),
  // L: preserve 7.60 m on the west. A depth of 12 m is only possible.
  // Stop the modeled return well short of the uncertain outer cutting.
  yard('l',21.55,5.88,7.72,7.60,[
    wing([0,0,7.72,7.6],[[3,4.58,1.08]],{socle:.47}),
  ],{front:[0,3.02],note:'NW returns, fitted roof and rear. Post supports unresolved'}),
];

// Shear 1973 figs. 4–5, pp. 147–151. Tie the terrace to the later
// overlying house c. 50 m west of the rising Way (Shear 1971 p. 266).
// The fourth-century combined central property is deliberately absent.
const terrace=[
  lot('ne-west',[-291,-215.3],.03,box(10.2,13.15),[
    wing([0,0,5.45,3.74],[[2,2.45,1.02]]),
    wing([5.45,0,10.2,4.27],[[3,1.53,.94]],{socle:.36}),
    // The middle room has 4.30 by 2.70 m clear and an off-centre west opening.
    wing([5.45,4.27,10.2,7.42],[[3,1.01,.98]],{socle:.36}),
    wing([5.45,7.42,10.2,13.15],[[3,3.12,.96]],{socle:.36}),
  ],{edges:[[0,3.74,0,13.15,5.43,1.06],[0,13.15,5.45,13.15]],front:[0,5.43],
    well:[4.14,11.85,.49],note:'three eastern rooms. Western and southern enclosure restored'}),
  lot('ne-east',[-248.8,-215.7],-.063,box(12.60,12.10),[
    wing([0,0,12.6,3.77],[[0,4.93,1.1],[2,7.67,1.1]],{partitions:[[3.7,0,3.7,3.77,2],[6.15,0,6.15,3.77,1.63]]}),
    wing([0,3.77,3.12,8.4],[[1,2.3,1]],{turn:true}),
    wing([9.28,3.77,12.6,8.4],[[3,2.17,1]],{turn:true}),
    wing([0,8.4,12.6,12.1],[[0,7.62,1.03]],{partitions:[[4.1,8.4,4.1,12.1,10.29]]}),
  ],{front:[4.93,0],note:'four exterior walls. Interior court wings and circulation inferred'}),
];

// Shear 1969 p. 384 fig. 1. Reduce the southwest-to-northeast corner
// line to one 19.75 m baseline and take the 8 m socle parallel to it.
// The short projecting wing preserves the return of room 4. The light
// divisions across 8–10, later orthostates and cisterns are omitted.
const workers=lot('mikion',[-418.1,-276.3],.469,
  [[0,0],[0,-5.2],[10.8,-8.1],[19.75,-4.3],[19.75,0],[11.75,0],[13.6,5.7],[9.75,6.45],[8.4,1]],[
    wing([11.75,-4.3,19.75,0],[[3,2.22,1.06]],{socle:.55}),
    wing([0,-5.2,7.7,0],[[1,2.76,1.12]]),
    wing([9.76,0,13.44,5.58],[[3,3.92,.97]],{turn:true}),
  ],{edges:[[7.7,0,9.76,0,8.61,1.14],[7.7,-5.2,11.75,-4.3]],front:[8.61,0],
    note:'corner span and southeast socle. Conjectural west wing and room 4 roof'});

// Young 1951 pp. 164–165 records the east wall and road rise only.
// Limit the visual hypothesis to the short corner bay. Keep the later
// southern extension out of the crossing.
const corner=lot('corner-house',[-455.5,-329.2],-.12,box(7.45,6.38),[
  wing([0,0,7.45,6.38],[[1,3.52,1.02]]),
],{front:[7.45,3.52],note:'street-facing east line. Bay depth and entrance inferred'});

// North and east workshops. One measured bay among the eastern shops,
// the other divisions and openings are regularisations of broken walls.
const shops=[
  // Shear 1971, pp. 265–266, pl. 52a. Post-Persian western row.
  // The room count is a sample, the later metalworking unrepresented.
  lot('ne-west-shops',[-251.6,-504.4],-.085,box(12.36,4.12),[
    wing([0,0,12.36,4.12],[[2,2.05,1.17],[2,6.17,1.22],[2,10.32,1.15]],
      {partitions:[[4.12,0,4.12,4.12],[8.24,0,8.24,4.12]]}),
  ],{front:[6.19,4.12],note:'sample of the post-Persian western row, number of shops unknown'}),
  lot('ne-east-shops',[-232.2,-506.8],-.085,box(23.55,7.48),[
    wing([0,0,7.72,7.48],[[2,2.04,1.19],[2,5.81,1.18]],
      {poros:true,socle:.65,partitions:[[3.97,0,3.97,7.48],[0,3.63,3.97,3.63,1.35],[3.97,3.63,7.72,3.63,4.94]]}),
    wing([7.72,0,15.73,7.48],[[2,2.25,1.16],[2,6,1.18]],{poros:true,socle:.65}),
    wing([15.73,0,23.55,7.48],[[2,2.11,1.21],[2,6.17,1.13]],{poros:true,socle:.65}),
  ],{front:[5.68,7.48],note:'3.30 × 3.40 clear second bay. West and rear returns conjectural'}),
  lot('east-first-shops',[-226.8,-409.5],-.104,box(17.25,8.5),[
    wing([0,0,8.65,8.5],[[0,2.1,1.09],[0,6.32,1.16]],{poros:true,socle:.7,
      partitions:[[0,4.15,8.65,4.15,2.15],[4.17,0,4.17,4.15]]}),
    wing([8.65,0,17.25,8.5],[[0,2.17,1.06],[0,6.2,1.1]],{poros:true,socle:.7,
      partitions:[[8.65,4.15,17.25,4.15,14.75],[13.02,0,13.02,4.15]]}),
  ],{front:[2.1,0],note:'double compartments with median wall. Extent restored before shortening by 3.20 m'}),
];

// Camp 2007 p. 657 gives a 27 × 20 m trapezoid, with the west badly
// robbed. The eastern range follows the 2006 report. Keep the centre
// as a court and avoid assuming offices, a treasury or a barracks.
const southOfTholos=lot('strategeion',[-453.3,-368.2],-.112,
  [[0,0],[27,0],[27,20],[3.5,20]],[
    // The last opening, from the third room into the court, is a choice made
    // so that the court and its two other ranges can be reached at all.
    wing([19.95,0,27,20],[[1,2.55,1.23],[1,7.7,1.24],[1,12.87,1.27],[1,17.55,1.23],[3,7.13,1.2]],
      {poros:true,socle:.67,turn:true,partitions:[[19.95,5,27,5],[19.95,10,27,10],[19.95,15,27,15]]}),
    wing([0,0,19.95,5.35],[[2,9.5,1.31]],{poros:true,socle:.67}),
    wing([3.5,14.87,19.95,20],[[0,7.76,1.25]],{poros:true,socle:.67}),
  ],{edges:[[0,5.35,3.5,14.87]],front:[27,12.87],
    note:'poros shell, three eastern crosswalls, speculative court and doors'});
// "Simon's" house, at the north tip of a wedge of small buildings between two
// streets (Agora XIV, pp. 173-174 and pl. 5). Attested: a yard of about 5.40 by
// 5.30 m in the angle, an open shed on its north side facing south, a more
// substantial room to the south, floors of yellowish clay, and a terrace whose
// retaining walls were fitted limestone. CONJECTURE: depth of shed and room,
// doors, roofs and furniture. Its south limit was not found.
// Kept out of quarterPlans so that no seeded city plot moves.
const simon=MONUMENTS_406BCE.simon_shoemaker;
const simonYaw=bearingToRotY(simon.bearingDeg);
export const simonPlot=lot('simon',simon.enu,simonYaw,
  [[-2.925,-6.2],[2.925,-6.2],[2.925,6.2],[-2.925,6.2]],[
    wing([-2.925,-6.2,2.925,-2.9],[],{socle:.55,openSide:2,ridge:.62}),
    wing([-2.925,2.65,2.925,6.2],[[0,3.2,1.05]],{socle:.72}),
  ],{edges:[[2.925,-2.9,2.925,2.65,.3,1.1],[-2.925,-2.9,-2.925,2.65]],front:[2.925,.3],
    note:'yard, open shed and south room after Agora XIV pp. 173-174, depths and doors conjectural'});
// The rest of the wedge held "small buildings" of unpublished plan. These three
// are CONJECTURE inside its outline, on both sides of the excavated side street.
export const forkPlots=[simonPlot,
  lot('fork-yard',simon.enu,simonYaw,[[-11.4,.2],[-3.45,.2],[-3.45,6.7],[2.925,6.7],[2.925,9.1],[-11.4,9.1]],[
    wing([-11.4,.2,-3.6,3.9],[[2,3,1.05]],{partitions:[[-6.2,.2,-6.2,3.9,2.7]]}),
  ],{edges:[[2.925,6.42,2.925,9.1],[-11.4,9.1,2.925,9.1,-2.2,1.15],[-11.4,3.9,-11.4,9.1],[-3.6,3.9,-3.6,6.4]],
    front:[-2.2,9.1],note:'conjectural range and yard within the excavated outline'}),
  lot('fork-south',[-403.9,-336.2],-.535,[[-4.2,-3.4],[4.2,-3.4],[4.2,5.5],[-4.2,5.5]],[
    wing([-4.2,-3.4,4.2,.1],[[2,2.1,1.05],[2,6.4,1.05]],{partitions:[[0,-3.4,0,.1]]}),
    wing([-4.2,.1,-1,5.5],[[1,3.2,1]],{turn:true}),
  ],{edges:[[4.2,.1,4.2,5.5,2.6,1.15],[-1,5.5,4.2,5.5]],
    front:[4.2,2.6],note:'conjectural court house within the excavated outline'}),
  lot('fork-west',[-416.9,-341.6],.616,[[-5.6,-4.2],[5.6,-4.2],[5.6,3.8],[-5.6,3.8]],[
    wing([-5.6,-4.2,5.6,-.7],[[0,3.2,1.1],[2,7.4,1.05]],{partitions:[[-.4,-4.2,-.4,-.7,-1.8]]}),
    wing([1.9,.1,5.6,3.8],[],{openSide:2,ridge:.6}),
  ],{edges:[[-5.6,-.7,-5.6,3.8],[-5.6,3.8,1.9,3.8,-2.2,1.2]],
    front:[-2.4,-4.2],note:'conjectural workshop within the excavated outline'}),
];

const painted=MONUMENTS_406BCE.stoa_poikile;
const angle=(180-painted.bearingDeg)*Math.PI/180;
export const rearPoint=(u,v)=>quarterPoint({origin:painted.enu,rotY:angle},u,v);
const laneZ=-painted.D/2-.84;
// A cropped return, not a building count or the later commercial row.
const rearPlot=lot('poikile-rubble',rearPoint(-21.75,laneZ-.84),angle,
  [[0,-4.07],[0,0],[6.05,0]],[],{
    edges:[[0,-4.07,0,0],[0,0,6.05,0]],note:'representative rubble returns only',
  });
export const pipeEnds=[rearPoint(-24.5,laneZ),rearPoint(-12.45,laneZ)];
export const quarterPlans=[...valley,...terrace,workers,corner,...shops,southOfTholos,rearPlot];
export const plotPoints=plan=>plan.outline.map(p=>quarterPoint(plan,...p));
const valleyLine=(width,...pts)=>({width,pts:pts.map(p=>industrialPoint(...p))});
const path=(width,...pts)=>({width,pts});
export const quarterApproaches=[
  // These are inferred wear lines. Do not treat the width of a worn
  // walk as the archaeological width of the entire passage.
  valleyLine(1.84,[18.68,-25],[19.36,-15.2],[21,-5.24],[19.25,5.2],[18.71,17.22],[17.68,29],[18.16,38.68]),
  valleyLine(1.55,[-5.0,-4.1],[1,-8.35],[7,-13.64],[13.98,-15.2],[19.36,-15.2]),
  valleyLine(1.1,[13.98,-15.2],[13.98,-18.20]),
  valleyLine(1.04,[7,-13.64],[9.1,-19.2],[8.85,-28.84],[10.10,-29.19]),
  valleyLine(1.1,[21,-5.24],[30,-5.24],[30,-3.83]),
  valleyLine(1.1,[17.90,26.5],[15.26,26.5]),
  valleyLine(1.1,[19.09,8.9],[20.65,8.9]),
  // The fourth-century cart bridge cannot join the two banks in this
  // phase. End the inferred Piraeus approach before the western coping.
  path(2.36,[-445,-315],[-422.5,-298],[-407,-292.8],[-403,-291.6]),
  path(1.19,[-445,-315],[-445.5,-324.65],[-447.61,-324.65]),
  // The northeast corner is too tight for a clear path beside the
  // drain. Approach the conjectural Mikion door around the west end.
  path(1.14,[-422.5,-298],[-424,-288],[-423,-281],[-419.5,-274.4],[-414,-276.9],[-410,-279.35]),
  path(1.22,[-293,-220],[-293,-210],[-291.75,-209.88]),
  path(1.22,[-243.88,-220],[-243.88,-216.3]),
  path(2.42,[-339,-485],[-300,-495],[-247,-493],[-235,-492.7],[-207,-490]),
  path(2.0,[-235,-492.7],[-235,-511]),
  path(1.3,[-227,-491.9],[-227,-497.95]),
  path(1.3,[-245.8,-492.8],[-245.8,-498.87]),
  path(2.64,[-319,-418],[-260,-422],[-225,-413.6],[-206,-411],[-167,-401]),
  path(1.16,[-224.9,-413.6],[-224.9,-410.19]),
  path(2.8,[-384,-530],rearPoint(-24.5,4),pipeEnds[0],rearPoint(-24.5,-14.5)),
  path(1.16,pipeEnds[0],rearPoint(-18.4,laneZ),rearPoint(-2,laneZ)),
  path(1.37,[-422.22,-351.20],quarterPoint(southOfTholos,28.1,12.87)),
  // The main street up the east side of the wedge, past both boundary stones
  // and the shrine of the heroes (Agora XIV, pp. 117-118, pl. 5).
  path(3.4,[-384.5,-365],[-388.8,-357.5],[-391.4,-346],[-393.4,-339.5],[-395.4,-334],[-399,-326.5],[-401.4,-318],[-402.8,-311]),
];
