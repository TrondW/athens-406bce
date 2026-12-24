import {places,distanceTo} from '../data/reserved-ground.js';
// Houses. The scattered houses were set out around every place of both scenes,
// and their numbered paths and doors depend on that, so all are asked here.
const kept=places.filter(p=>p.keep.houses!==undefined);
const lens={at:[315,238],keep:{houses:22}}; // the view to the Ilissos bridge
export function isV6MonumentExcluded(x,z,pad=0){
  return [...kept,lens].some(p=>distanceTo(p,x,z)<p.keep.houses+pad);
}
