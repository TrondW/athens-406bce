// Reliefs, lion, hound and siren of the street of tombs.
import {buildGraveMarbles} from '../sculpt/grave-marbles.js';
import {packGeometries} from '../core/cache.js';
export const bake=async()=>({'grave-marbles-v1':packGeometries(await buildGraveMarbles({log:console.log}))});
