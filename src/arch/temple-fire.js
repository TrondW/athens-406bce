// The temples' names for the fires of src/materials/fire-kit.js. New work calls
// the kit itself: fire('brazier',{x,y,z,bowl:.23}) says more than two numbers.
import {fire,fireMaterial} from '../materials/fire-kit.js';

export const getTempleFlameMaterial=fireMaterial;
export const getTempleSmokeMaterial=fireMaterial;
/** One fire on charcoal, its foot at y. width is that of its bed. Returns a list to push. */
export const makeTempleFlameVanes=(width=.14,height=.24,x=0,y=0,z=0)=>
  [fire('brazier',{x,y:y-.02,z,bowl:width,height:height*1.45,smoke:0})];
/** The thread of smoke above a bowl or a thymiaterion. */
export const makeTempleSmokeVanes=(width=.34,height=.85,x=0,y=0,z=0)=>
  [fire('incense',{x,y,z,bowl:Math.max(.06,width*.28)})];
