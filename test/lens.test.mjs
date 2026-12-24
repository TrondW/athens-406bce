// A cart keeps out of the picture of a talk: left out at the cut, halting before it otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lens,setLens,cartInLens,minded} from '../src/living/lens.js';
// A picture from (0,0) towards (6,0), half a metre to a metre and a half wide.
const wedge=(x,z,pad=0)=>x>-.5-pad&&x<6+pad&&Math.abs(z)<.6+pad+.2*Math.max(0,x);
const run=(c,seconds)=>{let v=.8;for(let t=0;t<seconds;t+=1/60){const halt=minded(c,c);v+=((halt?0:.8)-v)*Math.min(1,(halt?7:3.5)/60);c.z+=c.tz*v/60;if(c.root.visible)assert.ok(!cartInLens(c.x,c.z,c.tx,c.tz),'in the picture at '+c.z.toFixed(2))}return v};
test('a cart halts before the picture and goes on after it',()=>{
  const c={x:3,z:-12,tx:0,tz:1,root:{visible:true}};setLens(wedge);
  assert.ok(run(c,30)<.01);assert.ok(c.root.visible);const at=c.z;assert.ok(at>-9&&at<-4,String(at));
  setLens(null);assert.ok(run(c,30)>.7);assert.ok(c.z>at+15);
});
test('a cart that stands in the picture is left out until the next one',()=>{
  const c={x:3,z:0,tx:0,tz:1,root:{visible:true}};setLens(wedge);
  minded(c,c);assert.equal(c.root.visible,false);run(c,12);assert.equal(c.root.visible,false,'never in between');
  setLens(null);minded(c,c);assert.equal(c.root.visible,true);assert.equal(lens.inside,null);
});
