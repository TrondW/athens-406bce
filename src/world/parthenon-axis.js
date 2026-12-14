// The short west walk follows the actual axis of the game monument.
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';

const p=MONUMENTS_406BCE.parthenon;
const rot=bearingToRotY(p.bearingDeg);
const c=Math.cos(rot), s=Math.sin(rot);

// Centre the extra steps on the bay beside the narrow Chalkotheke terrace.
export const westBay=4.30748502994;
export const westYaw=rot-Math.PI;
export function summitPoint(x,z) {
  return [p.enu[0]+c*x+s*z, p.enu[1]-s*x+c*z];
}
export function summitLocal(x,z) {
  const dx=x-p.enu[0],dz=z-p.enu[1];
  return [c*dx-s*dz,s*dx+c*dz];
}
