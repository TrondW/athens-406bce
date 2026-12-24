// Where the workplaces of world/workshop-kit.js stand: x, z of the middle and
// the turn of the front. Free ground beside existing streets and courts; no
// road, wall or plot was moved for them. Every address is invented, near where
// such work is known: bronze-casting below the Hephaisteion, marble-working in
// the street south-west of the Agora. The oven beside the baker's boards is
// one of city/street-supplies.js.
//
//   solids  [across, forward, half width, half depth, height]: one walks in
//           between them and under the roof
//   y       only where he stands on something built, such as the quay
//   fires   seats for materials/fire-kit.js, in the frame of the model
export const workYards=[
  {trade:'smithy',x:-409.5,z:-454.6,yaw:0,w:2.6,d:1.8,solids:[[-1.55,-1,.58,.5,1.7],[-1.55,-.05,.48,.31,.62],[.35,.42,.25,.25,.74],[1.12,.3,.2,.18,.8],[1.25,-1.25,.88,.26,.95],[1.95,-.35,.3,.3,.35],[-2.28,-.62,.3,.5,.55]],
    fires:[['coals',{x:-1.55,y:.585,z:-.05,bowl:.22}],['oven',{x:-1.55,y:.46,z:-.78,bowl:.17}],['flue',{x:-1.55,y:1.62,z:-1,bowl:.15}]]},
  {trade:'stoneYard',x:-492.2,z:-202.8,yaw:3.67,w:2.5,d:1.4,solids:[[0,-1.1,2.4,.3,1.5],[.7,.3,.83,.28,.95],[-1.75,.65,.5,.36,.95],[-.72,.55,.35,.18,.6]]},
  {trade:'loomShed',x:-616,z:-792.3,yaw:2.09,w:1.85,d:1.1,solids:[[0,-.72,.9,.3,2],[-1.28,.3,.26,.55,.35],[1.28,-.45,.2,.2,.3],[.98,.28,.2,.17,.45]]},
  {trade:'oilPress',x:-1049.9,z:-1010,yaw:Math.PI,w:2.95,d:1.4,solids:[[-1.45,-.4,.68,.85,1.2],[-2.75,-.55,.17,.45,1.95],[.15,.62,.62,.62,.65],[1.6,-.55,.55,.3,1.5],[-.1,-1.3,.8,.2,.7],[1.85,.55,.55,.35,.4],[-2.3,.65,.4,.3,.7]]},
  {trade:'bakerBoards',x:-335.87,z:-368.82,yaw:.45,w:1.45,d:.38,solids:[[0,.1,1.18,.24,1],[1.4,0,.13,.36,.35]]},
  {trade:'tallyTable',x:-7283.6,y:1.6,z:3037,yaw:.9,w:1.25,d:1,solids:[[.42,.3,.53,.27,.85],[0,-.45,1,.36,.7],[1,.62,.2,.2,.45]]},
];
export const yardPoint=({x,z,yaw},u,v)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [x+c*u+s*v,z-s*u+c*v]};
// Its solid parts as frames {x,z,yaw,w,d,h}, half sizes as for the other places.
export const yardSolids=()=>workYards.flatMap(o=>o.solids.map(([u,v,w,d,h])=>{const [x,z]=yardPoint(o,u,v);return {x,y:o.y,z,yaw:o.yaw,w,d,h,trade:o.trade}}));
