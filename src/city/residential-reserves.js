import {residentialPaths} from './residential-paths.js';
import {eastBankWalk} from './east-bank-walk.js';

// Keep the solver's open strip as well as the lower approach actually
// used on foot. Only placement uses this union. It is not a second road.
export function residentialReserves(){
  const extra=[];
  for(const [i,path] of eastBankWalk(residentialPaths).entries()){
    const raw=residentialPaths[i];
    if(path===raw)continue;
    // Include the last shared vertex so the first turn has no gap.
    const first=path.pts.findIndex((p,j)=>p!==raw.pts[j]);
    if(first>=0)extra.push({width:path.width,pts:path.pts.slice(Math.max(0,first-1))});
  }
  return residentialPaths.concat(extra);
}
