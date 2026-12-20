// Shared interpretation of the low approach at the eastern Eridanos bridge.
// Apply to the complete trace list before filtering by nearby doors.
import {eastRingCrossing} from './agrai.js';
import {ANCIENT_STREAMS} from './athens_master_plan.js';
const end=ANCIENT_STREAMS.eridanos.width/2+.9;

// The last point of the long northern trace lies on the *plan* of the
// eastern bridge ramp, well above the bank. For household errands, turn
// before that last leg and meet the street at the next existing projection.
// The graph and soil mask use this diversion. Preserve the solver evidence.
export function eastBankWalk(paths){
  const site=eastRingCrossing;
  const from=[75,-562],high=[69.5,-556],west=[55.5,-558.75];
  const same=(a,b)=>a?.[0]===b[0]&&a?.[1]===b[1];
  const affected=paths.filter(({pts})=>same(pts.at(-1),high));
  if(!affected.length)return paths;
  if(affected.length!==1||!same(affected[0].pts.at(-2),from)||
     !paths.some(({pts})=>same(pts.at(-1),west)))throw Error('Recheck east ramp junction');
  const {x,z,skew,point,ramps}=site;
  const [a,b]=point(skew,1),dx=a-x,dz=b-z;
  const projection=((west[0]-x)*dx+(west[1]-z)*dz)/(dx*dx+dz*dz);
  const toe=end+ramps[0],v=-toe-.95;
  if(projection>=v||site.half+Math.hypot(1,skew)>8.4)throw Error('East ramp fit changed');
  const bend=point(8.4+skew*v,v),join=point(skew*projection,projection);
  return paths.map(p=>p!==affected[0]?p:{...p,pts:[...p.pts.slice(0,-1),bend,join]});
}
