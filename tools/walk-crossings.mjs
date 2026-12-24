// node tools/walk-crossings.mjs [part of an id]. Goes over every crossing of
// src/city/crossings.js on foot in three lanes, and with the horse, both ways.
import {buildCity,buildRider} from '../test/support/city-rig.mjs';
import {passes} from '../test/support/crossing-walk.mjs';
import {crossings} from '../src/city/crossings.js';
const city=await buildCity(),rig=await buildRider(city),only=process.argv[2];
let bad=0;
for(const c of crossings(city.height)){
  if(only&&!c.id.includes(only))continue;
  for(const {how,lane,back,r,fail} of passes(rig,c)){
    bad+=fail;
    console.log(fail?'FAULT':'ok   ',c.id,how,lane.toFixed(1),back?'back':'out ',`${r.reached.toFixed(0)}/${r.length.toFixed(0)} m`,'step',(r.step*100).toFixed(0)+' cm',fail?'at '+r.at:'',r.stuck?'stuck '+r.stuck:'',Object.keys(r.tags).join(' '));
  }
}
console.log(bad?bad+' faults':'all crossings are free');process.exitCode=bad?1:0;
