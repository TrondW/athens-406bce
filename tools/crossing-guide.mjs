// Optional controller trial for a loaded pedestrian. Use only on an
// uninterrupted approach from the last western lane to the well fork.
// No claim of ancient traffic regulation, public access or a new path.
import {pedestrianLine} from './pedestrian-line.mjs';
import {carrierLine} from './carrier-approach.mjs';
import {vergeLine} from './sacred-verge.mjs';
import {followGateRoute} from './west-gates-route.js';

const entry=[-711.5,-715.75],junction=[-709.090339,-718.613941];
const norm=Math.hypot(145,122),tx=145/norm,tz=122/norm;
function parallel(lateral,east=0){
  return [junction[0]+tz*lateral+tx*east,junction[1]-tx*lateral+tz*east];
}
const north=parallel(3.1),south=parallel(-.85);
const near=(a,b)=>a&&Math.hypot(a[0]-b[0],a[1]-b[1])<1e-5;
export function crossingLine(points){
  const extended=vergeLine(points);
  for(let j=1;j<points.length-1;j++){
    if(!near(extended[j],north))continue;
    if(near(points[j-1],entry)||near(points[j+1],entry))return extended;
  }
  // Keep smaller branches on their tested public route. Only apply the
  // Kollytos wall adjustment on household trips that pass that corner.
  if(points.some(p=>near(p,[-224,623])))return carrierLine(points);
  return pedestrianLine(points);
}

// Use the nearest unobstructed crossing. When a cart is over the junction,
// walk along the shoulder until clear of the bed and the ox. Remain under
// the walking controller throughout, retaining the normal route targets.
export function followCarrier(walker,points,traffic,tolerance=.08){
  const route=[];
  for(const p of points){
    const last=route.at(-1);
    if(near(last,north)&&near(p,entry)||near(last,entry)&&near(p,north))route.push(south);
    route.push(p);
  }
  const run=followGateRoute(walker,route,tolerance);
  const checks=[],via=[];
  let observed;
  function advance(){
    if(run.advance())return true;
    const target=run.targets[0],p=walker.worldPos;
    const fromNorth=near(target,south);
    const fromSouth=near(target,north);
    const from=fromNorth?north:south;
    if((fromNorth||fromSouth)&&target!==observed&&Math.hypot(p.x-from[0],p.z-from[1])<tolerance+.01){
      observed=target;
      const cart=traffic.getDynamicColliders().find(o=>o.tag==='traffic:ox-cart-1');
      const along=(cart.cx-junction[0])*tx+(cart.cz-junction[1])*tz;
      const half=Math.abs(cart.sinR*tx+cart.cosR*tz)*cart.halfD+
        Math.abs(cart.cosR*tx-cart.sinR*tz)*cart.halfW;
      const blocked=Math.abs(along)<half+walker.playerRadius+1;
      checks.push({fromNorth,along,half,blocked});
      if(blocked){
        via.push(parallel(fromNorth?3.1:-.85,9),parallel(fromNorth?-.85:3.1,9));
      }
    }
    if(via.length&&Math.hypot(p.x-via[0][0],p.z-via[0][1])<tolerance)via.shift();
    if(via.length)walker.yaw=Math.atan2(p.x-via[0][0],p.z-via[0][1]);
    return false;
  }
  return {...run,advance,checks};
}
