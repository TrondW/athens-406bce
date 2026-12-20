// Compare two published restorations with the scene. Approximate readings
// measured from top left in the cited full-page renders, x right, y down.
// No raster dependency. Keep the source scale bars out of the least squares
// fit to check the scale independently. See docs/ROAD_EVIDENCE.md.
import {pathToFileURL} from 'node:url';
import {MONUMENTS_406BCE as landmarks} from '../src/data/monuments_406bce.js';

const controls=['hephaisteion','tholos','altar_twelve_gods','aiakeion','se_fountain_house'];
const plans=[
  {
    title:'Shear 1984, fig. 2, Agora ca. 400 BCE',
    url:'https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3',
    scale100:[102,313], // horizontal endpoints, 0 and 100 metres
    points:{
      hephaisteion:[229,481], tholos:[339,652], altar_twelve_gods:[482,458],
      aiakeion:[416,803], se_fountain_house:[674,862],
      royal_stoa:[415,362], stoa_zeus:[376,424],
      old_bouleuterion_metroon:[358,582], new_bouleuterion:[310,576],
      south_stoa_i:[564,834],
    },
  },
  {
    title:'Gadbery 1992, fig. 1, end of fifth century BCE',
    url:'https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2',
    scale100:[103,310],
    points:{
      hephaisteion:[225,469], tholos:[330,638], altar_twelve_gods:[474,445],
      aiakeion:[408,789], se_fountain_house:[667,846],
      royal_stoa:[406,349], stoa_zeus:[368,410],
      old_bouleuterion_metroon:[349,569], new_bouleuterion:[301,562],
      south_stoa_i:[569,819],
    },
  },
];

const mean=values=>values.reduce((s,x)=>s+x,0)/values.length;
const rms=rows=>Math.sqrt(mean(rows.map(row=>row.errorM**2)));
const point=([x,y])=>Number.isFinite(x)&&Number.isFinite(y);

// Orientation-preserving uniform scale, rotation and translation in plan.
// Keep the same handedness, since game +Z and page +v both point south.
export function similarity(pairs){
  if(pairs.length<3||!pairs.every(({pixel,target})=>point(pixel)&&point(target)))
    throw Error('Expected at least three finite point pairs');
  const centre=key=>[0,1].map(i=>mean(pairs.map(p=>p[key][i])));
  const [u,v]=centre('pixel'),[x,z]=centre('target');
  let dot=0,cross=0,uu=0,vv=0,uv=0;
  for(const {pixel:[p,q],target:[e,s]} of pairs){
    const du=p-u,dv=q-v;
    dot+=du*(e-x)+dv*(s-z);
    cross+=du*(s-z)-dv*(e-x);
    uu+=du*du;
    vv+=dv*dv;
    uv+=du*dv;
  }
  const d=uu+vv;
  if(uu*vv-uv*uv<=1e-10*d*d||!(Math.hypot(dot,cross)>0))
    throw Error('Degenerate registration controls');
  const a=dot/d,b=cross/d;
  const tx=x-a*u+b*v,tz=z-b*u-a*v;
  return {
    a,b,tx,tz,mPerPixel:Math.hypot(a,b),degrees:Math.atan2(b,a)*180/Math.PI,
    project:([p,q])=>[a*p-b*q+tx,b*p+a*q+tz],
  };
}

function compare(plan){
  const rows=Object.entries(plan.points).map(([id,pixel])=>({
    id,pixel,target:landmarks[id].enu,control:controls.includes(id),
  }));
  const training=rows.filter(row=>row.control);
  const fit=similarity(training);
  const residuals=rows.map(row=>{
    const [x,z]=fit.project(row.pixel);
    const dx=x-row.target[0],dz=z-row.target[1];
    return {...row,dx,dz,errorM:Math.hypot(dx,dz)};
  });
  const validation=residuals.filter(row=>!row.control);
  const stoa=rows.find(row=>row.id==='south_stoa_i');
  // Drop each individual control. Then remove both southern controls so
  // the effect of extrapolating into the South Road district is visible.
  const stoaSensitivity=training.map(row=>[row.id]).concat([controls.slice(-2)]).map(omit=>{
    const f=similarity(training.filter(row=>!omit.includes(row.id)));
    const [x,z]=f.project(stoa.pixel);
    return {omit,x,z,errorM:Math.hypot(x-stoa.target[0],z-stoa.target[1])};
  });
  const {project,...transform}=fit;
  const scaleBarMPerPixel=100/(plan.scale100[1]-plan.scale100[0]);
  return {title:plan.title,url:plan.url,transform,scaleBarMPerPixel,
    scaleDifferencePct:100*(fit.mPerPixel/scaleBarMPerPixel-1),
    controlRmsM:rms(residuals.filter(row=>row.control)),heldOutRmsM:rms(validation),
    largestHeldOut:validation.reduce((a,b)=>a.errorM>b.errorM?a:b).id,
    residuals,stoaSensitivity};
}

// Minimum separation projected onto the stoa's long axis, using only the
// nominal rectangles. This is a lower bound on the distance between them.
// It does not measure paving, steps, roof projections or the traced street.
export function westernGap(){
  const {south_stoa_i:hall,aiakeion:enclosure}=landmarks;
  const t=hall.bearingDeg*Math.PI/180,angle=t-enclosure.bearingDeg*Math.PI/180;
  const centres=(hall.enu[0]-enclosure.enu[0])*Math.cos(t)
    +(hall.enu[1]-enclosure.enu[1])*Math.sin(t);
  const radius=(enclosure.W*Math.abs(Math.cos(angle))+enclosure.L*Math.abs(Math.sin(angle)))/2;
  return centres-hall.W/2-radius;
}
export const registrationReport=()=>plans.map(compare);
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=registrationReport();
  if(process.argv.includes('--json')){
    console.log(JSON.stringify({westernGapM:westernGap(),plans:report},null,2));
  }else{
    console.log('Projected gap between nominal western enclosure and South Stoa I in metres',westernGap().toFixed(2));
    for(const r of report){
      console.log(r.title,r.url);
      console.log('Scale in m/px',r.transform.mPerPixel.toFixed(4),'bar',r.scaleBarMPerPixel.toFixed(4),
        'rotation in degrees',r.transform.degrees.toFixed(2));
      console.log('RMS in metres, controls',r.controlRmsM.toFixed(2),'held out',r.heldOutRmsM.toFixed(2));
      console.table(r.residuals.map(({id,pixel,control,dx,dz,errorM})=>({
        id,pixel:pixel.join(','),control,eastM:+dx.toFixed(2),southM:+dz.toFixed(2),errorM:+errorM.toFixed(2),
      })));
      console.table(r.stoaSensitivity.map(({omit,errorM})=>({omitted:omit.join(', '),stoaErrorM:+errorM.toFixed(2)})));
    }
  }
}
