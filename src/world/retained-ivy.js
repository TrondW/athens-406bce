import {hephaisteionLevel,hephaisteionCourt} from '../arch/hephaisteion.js';
import {odeionLevel} from '../arch/odeion.js';
import {courtGrade} from '../arch/civic-courts.js';
import {circuitRuns} from '../arch/summit-circuit.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

// Place the trailing stems in the projecting lower lip of each coping.
// A curtain's two layers start 8 cm above its origin, and both bend out
// from the wall. Compress depth independently of the spread of the leaves.
function footing(site,top,halfW,halfL,place){
  const a=bearingToRotY(site.bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const [cx,cz]=site.enu;
  return (nx,nz,along,width,height,depth=.14,lip=.28)=>{
    const x=nx?nx*(halfW+.044):along;
    const z=nz?nz*(halfL+.044):along;
    place(cx+x*c+z*s,top-lip-.08*height,cz-x*s+z*c,
      nx*c+nz*s,nz*c-nx*s,width,height,depth);
  };
}

// The old bands crossed the open forecourt, the theatre grove and the
// Areopagus. Keep their random draws in order for later plantings. Each
// station now sits in a measured gap between the real buttresses.
export function terraceIvy(ground,rng,place){
  const hall=MONUMENTS_406BCE.odeion_pericles;
  const odeion=footing(hall,odeionLevel(hall,ground)-.92,hall.W/2+3.5,hall.L/2+3.5,place);
  for(const [nx,nz,bays] of [
    [-1,0,[-21.1,-12.66,12.66,29.54]],
    [0,1,[-26.5,-17.66,-8.83,8.83,17.66,26.5]],
    [1,0,[-21.1,21.1]],
  ])for(const bay of bays){
    odeion(nx,nz,bay+rng.range(-.76,.76),rng.range(.56,1.04),rng.range(.32,.65),rng.range(.12,.19));
  }
  const {halfWidth,edge}=hephaisteionCourt;
  const heph=footing(MONUMENTS_406BCE.hephaisteion,hephaisteionLevel(ground)-1.05,halfWidth,edge,place);
  for(const [side,bays] of [[-1,[-11.9,-3.98,3.98,10.2,13.45]],[1,[-3.9,2.45,5.55,11.95]]]){
    for(const bay of bays){
      const short=bay<0;
      heph(side,0,bay+rng.range(-.19,.19),rng.range(.48,.84),
        rng.range(.24,short?.36:.64),rng.range(.12,.17),rng.range(.24,.31));
    }
  }
  for(const bay of [0,8.83,26.5]){
    odeion(0,-1,bay+rng.range(-.56,.56),rng.range(.53,.86),rng.range(.24,.34));
  }
}

// The old south terrace was removed when the festival road was moved.
// Use three empty bays of the Odeion and two intervals between ivy on
// the back wall of the Aiakeion, away from the stairs and entrances.
export function grapeCurtains(ground){
  const curtains=[];
  const place=(...p)=>curtains.push(p);
  const hall=MONUMENTS_406BCE.odeion_pericles;
  const odeion=footing(hall,odeionLevel(hall,ground)-.92,hall.W/2+3.5,hall.L/2+3.5,place);
  odeion(1,0,-29.54,.83,.58,.12);
  odeion(1,0,-12.66,.74,.64,.12);
  odeion(1,0,12.66,.87,.71,.12);
  const court=MONUMENTS_406BCE.aiakeion;
  const rear=footing(court,courtGrade(court,ground).floor+3.2,court.W/2,court.L/2,place);
  rear(0,-1,-7.89,.9,.6,.11,.06);
  rear(0,-1,8.10,.81,.68,.11,.06);
  return curtains;
}

// Reuse the actual circuit rather than interpolating another perimeter.
// The projecting ashlar facing reaches 88 mm beyond the 1.5 m wall.
// Leave the embedded drums, carved frieze, piers and mitres uncovered.
export function summitIvy(ground,rng,place){
  for(const run of circuitRuns(ground)){
    const c=Math.cos(run.yaw),s=Math.sin(run.yaw);
    const count=Math.max(3,Math.floor(run.length/11));
    function curtain(station,width,height){
      const half=1.55*width;
      const supported=run.plain.some(([a,b])=>station-half>a+1&&station+half<b-1)
        &&run.piers.every(p=>Math.abs(p-station)>half+1.25);
      place(run.x+c*station-s*1.588,run.top-.27-.08*height,run.z-s*station-c*1.588,
        -s,-c,width,height,.14,supported);
    }
    for(let k=0;k<count;k++){
      if(rng.chance(.45))continue;
      const u=run.length*(k+.2+rng.random()*.6)/count;
      curtain(u,rng.range(.65,1.16),rng.range(.62,1.25));
      if(rng.chance(.20))curtain(u+3.35,rng.range(.55,.78),rng.range(.4,.71));
    }
  }
  // Attach to the necking of Nike's upper bastion, outside the west
  // relief and the corner pilasters. The lower mouldings remain visible.
  const nike=MONUMENTS_406BCE.athena_nike;
  const bastion=footing(nike,ground(...nike.enu)+4.2-.85,5.7,6.9,place);
  bastion(1,0,-3.4,.76,.74,.14,.14);
  bastion(1,0,1.9,.61,.53,.14,.14);
  bastion(-1,0,-2.3,.77,.66,.14,.14);
  bastion(0,-1,-3.6,.60,.69,.14,.14);

  const hall=MONUMENTS_406BCE.chalkotheke;
  if(!hall)return;
  const c=Math.cos(bearingToRotY(hall.bearingDeg)),s=Math.sin(bearingToRotY(hall.bearingDeg));
  const [x,z]=hall.enu;
  let level=ground(x,z)+.4;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const u=i*(hall.W+3.1),v=j*(hall.L+3.1);
    level=Math.max(level,ground(x+c*u+s*v,z-s*u+c*v)+.42);
  }
  const treasury=footing(hall,level+6.2,hall.W/2,hall.L/2,place);
  for(const bay of [-4,-2,0,2,4]){
    treasury(1,0,bay*(hall.L-.9)/9,rng.range(.61,.91),rng.range(.46,.93),.14,.14);
  }
}
