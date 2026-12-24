import test from 'node:test';import assert from 'node:assert/strict';
import {evenTime} from '../src/core/even-time.js';
const BEAT=1000/60;
/** A picture is begun on a beat, takes `cost(i)` ms, and is shown on the first beat after that. How even is the walk that one sees? */
function walk(cost,step,frames=1500){
  let at=0,x=0,before=null;const speeds=[];
  let begun=0;
  for(let i=0;i<frames;i++){
    const real=(at-begun)/1000;begun=at;if(i)x+=step(real);
    const shown=(Math.floor((at+cost(i))/BEAT+1e-6)+1)*BEAT;
    if(before&&i>50)speeds.push((x-before.x)*1000/(shown-before.shown));
    before={x,shown};at=shown;
  }
  const mean=speeds.reduce((a,b)=>a+b)/speeds.length;
  return {mean,uneven:Math.sqrt(speeds.reduce((a,b)=>a+(b-mean)**2,0)/speeds.length)/mean,x,clock:begun/1000};
}
const noise=seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
test('a walk in pictures of two and three beats looks much more even',()=>{
  const cost=()=>{const r=noise(7);return i=>27+9*r()};
  const plain=walk(cost(),t=>t),even=evenTime(),better=walk(cost(),t=>even.step(t));
  // By chance long and short: a third of the error lies in the past and can be taken out.
  assert.ok(better.uneven<.8*plain.uneven,`${better.uneven} against ${plain.uneven}`);
  assert.ok(Math.abs(better.x-better.clock)<.05,'it keeps the clock');
  // By turns: half of it.
  const turns=i=>i%2?28:38,e=evenTime(),a=walk(turns,t=>t),b=walk(turns,t=>e.step(t));assert.ok(b.uneven<.6*a.uneven,`${b.uneven} against ${a.uneven}`);
});
test('an even screen stays exactly as it is, and a change of pace is followed',()=>{
  const e=evenTime();for(let i=0;i<50;i++)assert.ok(Math.abs(e.step(1/60)-1/60)<1e-9);
  let clock=0,play=0;for(let i=0;i<60;i++){clock+=1/30;play+=e.step(1/30)}
  assert.ok(Math.abs(clock-play)<.004,`${clock-play}`);
});
test('a halt is played at once and leaves no debt',()=>{
  const e=evenTime();for(let i=0;i<20;i++)e.step(1/30);
  assert.equal(e.step(.4),.4);assert.equal(e.owed,0);assert.ok(Math.abs(e.step(1/30)-1/30)<1e-9);assert.equal(e.step(0),0);
});
