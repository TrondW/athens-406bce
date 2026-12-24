// The Acropolis walls and rim as surveyed, in our metres (x east, z south).
// Outer face of the circuit, clockwise from the back of the Propylaea's north
// wing. Two independent plans agree here within about three metres: G. P.
// Stevens, Hesperia 5 (1936), fig. 66, fitted by
// docs/coordination/evidence/stevens-plan-fit.py, and OpenStreetMap ways
// 910010382 (south) and 910010328 (north). OpenStreetMap contributors, ODbL.
// Bends shorter than about eight metres are drawn as one straight run.
export const circuitFace=[
  [-151.5,-50],[-137,-59],[-98,-75.5],[-96.5,-84],[-30,-91.5],[-20,-81.5],
  [20,-88],[29,-75],[69,-62],[86,-48],[118.5,-42.5],[121,-26],
  [143.5,22.5],[104,29],[50,36],[-10,44.5],[-45,39],[-75,28.5],[-111,16],[-147,5],
];
// Reused stone in the north wall. The entablature of the Old Temple lies west
// of the Erechtheion and the column drums east of it. `run` counts the faces
// above. The drums are divided between the two straight lengths that hold them.
export const spolia=[
  {run:3,kind:'frieze',start:21.6,intervals:24},
  {run:5,kind:'drums',start:3.4,count:17},
  {run:7,kind:'drums',start:4.2,count:9},
];

// Level of the summit along its length, before the terraces are cut.
const levels=[[-160,142],[-140,143],[-120,144],[-100,145],[-80,147],[-60,149],[-40,150.4],[-20,150.86],[150,150.86]];
export function plateauLevel(x){
  if(x<=levels[0][0])return levels[0][1];
  for(let i=1;i<levels.length;i++){
    const [b,q]=levels[i];if(x>b)continue;
    const [a,p]=levels[i-1];return p+(q-p)*(x-a)/(b-a);
  }
  return levels.at(-1)[1];
}

// Distance from the wall face, positive outside, with the nearest run and the
// distance past either end of the line, where the western approach is open.
const runs=circuitFace.slice(1).map(([c,d],i)=>{const [a,b]=circuitFace[i],dx=c-a,dz=d-b;return {a,b,dx,dz,l:Math.hypot(dx,dz)}});
export function rimDistance(x,z){
  let best=Infinity,side=1,run=0,past=0,foot;
  const n=runs.length;
  for(let i=0;i<n;i++){
    const {a,b,dx,dz,l}=runs[i];
    const s=((x-a)*dx+(z-b)*dz)/l,t=Math.min(l,Math.max(0,s)),u=x-a-dx*t/l,v=z-b-dz*t/l;
    // Clearly farther than the nearest so far. Close calls are measured below.
    if(u*u+v*v>best*best*1.000001+1e-6)continue;
    const e=Math.hypot(u,v);
    const cross=((x-a)*dz-(z-b)*dx)/l;
    // At a corner two runs are equally near. The one faced more squarely tells the side.
    if(e<best-1e-9||e<best+1e-9&&Math.abs(cross)>Math.abs(side)){
      best=e;side=cross;run=i;foot=[a+dx*t/l,b+dz*t/l];past=i===0&&s<0?-s:i===n-1&&s>l?s-l:0;
    }
  }
  return {d:side>=0?best:-best,run,past,foot};
}

// The entrance court between the gate and the Parthenon, measured on the same
// plan (Stevens 1936, fig. 66, within three metres). See D24.
// Outer face of the early retaining wall behind the Promachos, 1.5 to 2.4 m
// thick. Stevens infers a height near 4.5 m from the trenches cut for it.
export const terraceWall={line:[[-31.5,-28.5],[-78,-22],[-82,-48],[-60,-58]],thick:1.9,fill:150.4,top:151.35};
// Ground of the sanctuary of Artemis Brauronia. Its rock-cut steps leave the
// way at `stair`, with a row of stelai on the west side of them.
export const brauronTerrace={level:146.4,line:[[-124,-12.6],[-103.5,-16.2],[-93.6,-17.9],[-86.8,-15.6]],
  outline:[[-124,-12.6],[-103.5,-16.2],[-93.6,-17.9],[-86.8,-15.6],[-92.6,2],[-88.6,17],[-101,21],[-135,9],[-134,-4]],
  stair:[-104.6,-16.1]};
// The Parthenon's west court, 3.77 m below the terrace of the temple, and the
// broad steps between them. `foot` and `head` run north to south.
export const westCourt={level:147.09,top:150.86,foot:[[-61,-16.4],[-55.2,14.4]],head:[[-54.1,-17.7],[-48.3,13.1]],risers:16,
  outline:[[-85.5,-9],[-61,-10],[-55.2,14.4],[-60,20],[-84,17],[-90.5,3]]};
// Middle line of the way. Cross grooves for a sure foothold run from the gate
// to 25 m past the sanctuary's steps and turn south to the small gateway. No
// slab paving was found. The line east of there is conjecture.
export const summitWay=[[-124.6,-26.7],[-108,-25],[-92,-22.8],[-78.5,-18.9],[-66,-19.4],
  [-48,-21],[-30,-22.6],[-6,-27.4],[18,-33],[31.5,-31],[37.5,-19],[38.5,-4]];
export const gatePath=[[-80,-19.3],[-77,-16.6],[-76.2,-14.2]];
export const groovesEnd=-78;
