// The pediment, acroterion and square figures of src/world/athens_sculptures.js.
import {bakeFigures} from '../world/athens_sculptures.js';
import {packGeometries} from '../core/cache.js';
export const bake=async()=>({'figures-v1':packGeometries(bakeFigures())});
