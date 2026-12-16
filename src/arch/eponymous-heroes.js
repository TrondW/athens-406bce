import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

// Shear, Hesperia 39 (1970), pp. 204–207, fig. 16. The identification
// of this buried foundation under the later Middle Stoa is tentative.
// Its axis and dimensions are known. The elevation and bays are inferred.
export function earlierHeroesPlan(heightAt) {
  const {enu:[x,z],bearingDeg,W,L} = MONUMENTS_406BCE.aiakeion;
  const angle = bearingToRotY(bearingDeg);
  const c = Math.cos(angle), s = Math.sin(angle);
  // The NW corner of the enclosure called the Heliaia in the report.
  // Keep the SW corner of the proposed foundation 8 m from that
  // corner, with a slight eastward offset to clear the raised road edge.
  const foundationW = 2.35, foundationL = 9.70;
  const offset = 1.4;
  const cx = x + (W*c + L*s)/2 + offset + foundationW/2;
  const cz = z + (L*c - W*s)/2 - Math.sqrt(8**2-offset**2) - foundationL/2;
  const width = 1.86, length = 9.46;
  const levels = [];
  for (const i of [-1,0,1]) for (const j of [-1,0,1]) {
    levels.push(heightAt(cx+i*foundationW/2, cz+j*foundationL/2));
  }
  const bottomY = Math.min(...levels)-.24;
  const grade = Math.max(...levels);
  const topY = grade+1.68;
  const bays = Array.from({length:10}, (_,i) => (i-4.5)*.90);
  return {cx,cz,width,length,bottomY,grade,topY,bays};
}
