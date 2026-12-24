// Goes over one crossing of src/city/crossings.js the way visitors do.
import {beside} from '../../src/city/crossings.js';
import {groundFor} from '../../src/game/horse.js';
import {follow} from './city-rig.mjs';

/** The highest step on foot and on horseback, and the length of the rope. */
export const most={foot:.21,horse:.35,rope:3.4};
/** Every pass over a crossing, both ways: {how, lane, back, r, fail}. */
export function* passes(rig,c,{lanes=true,dt=1/60}={}){
  const side=Math.max(0,Math.min(c.half-.95,2.2)),beds=!lanes||side<.3||c.kind==='gate'&&c.over==='city'&&c.id.includes('panathenaic')?[0]:[0,side,-side];
  // On foot he goes twice: through his own eyes and as Lykos, whose body has to turn first.
  for(const by of ['eyes','foot','horse']){
    if(by==='horse'&&!(c.cart||c.horse))continue;
    const how=by!=='horse'?'foot':c.line.some(([x,z])=>groundFor(x,z)==='lead')?'lead':'ride';
    for(const lane of by==='horse'?[0]:beds)for(const back of [false,true]){
      const line=beside(c.line,lane);if(back)line.reverse();
      const r=follow(rig,line,how,{dt,third:by==='foot'});
      yield {how:by==='eyes'?'first person':how,lane,back,r,fail:!!(r.stuck||r.reached<r.length||r.step>most[by==='horse'?by:'foot']||r.near>most.rope)};
    }
  }
}
