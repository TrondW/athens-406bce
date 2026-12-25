// One question for all planting code: does this ground belong to a field that
// sets its own plants? The fields stand in the register of reserved ground.
import {fieldAt} from '../data/reserved-ground.js';
import {gardenSward} from './garden-plan.js';
import {groveSward,nearOrchard} from './great-grove-plan.js';
import {inPasture,pastureSward} from './pasture-plan.js';
import {fruitSward} from './fruit-plan.js';
import {waysideSward} from './wayside-plan.js';
import {farmSward} from './farmstead-plan.js';
import {innerSward} from './inner-fields-plan.js';
import {inVintage,vintageSward} from './vintage-plan.js';

export const onTilledLand=(x,z,pad=0)=>Boolean(fieldAt(x,z,pad));
export const nearTilledLand=(x,z,r=8)=>nearOrchard(x,z,r)||inVintage(x,z,r)||inPasture(x,z,r);
/** 0 bare, 1 full stubble; undefined off these plots. */
export const tilledSward=(x,z)=>groveSward(x,z)??vintageSward(x,z)??pastureSward(x,z)??gardenSward(x,z)??fruitSward(x,z)??waysideSward(x,z)??innerSward(x,z)??farmSward(x,z);
