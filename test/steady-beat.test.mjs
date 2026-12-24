import test from 'node:test';import assert from 'node:assert/strict';
import {steadyBeat} from '../src/core/steady-beat.js';
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// A screen that refreshes every `period` ms, and work that begins at a refresh.
function run(beat,period,cost,seconds,start=0){
  const shown=[];let t=start,busy=0;const end=start+seconds*1000;
  while(t<end){
    if(t>=busy&&beat.plays(t)){const c=cost(t-start);busy=t+c;beat.took(c);shown.push(t)}
    t+=period;
  }
  const gaps=shown.slice(1).map((v,i)=>v-shown[i]);return {gaps,end:t,uneven:gaps.slice(1).filter((g,i)=>Math.abs(g-gaps[i])>4).length/gaps.length};
}
const free={plays:()=>true,took(){}};
test('work that does not fit into every refresh is shown at every second one, evenly',()=>{
  const cost=()=>11+rnd()*20,plain=run(free,1000/60,cost,20),beat=steadyBeat(),paced=run(beat,1000/60,cost,20);
  assert.equal(beat.every,2);assert.ok(plain.uneven>.3,'without it '+plain.uneven);assert.ok(paced.uneven<.04,'with it '+paced.uneven);
});
test('light work keeps the full beat, and it returns when the work grows light',()=>{
  const beat=steadyBeat();let r=run(beat,1000/60,()=>6+rnd()*6,10);assert.equal(beat.every,1);assert.ok(r.uneven<.02);
  r=run(beat,1000/60,()=>24,10,r.end);assert.equal(beat.every,2);
  r=run(beat,1000/60,()=>8,20,r.end);assert.equal(beat.every,1);
});
test('it does not go to and fro',()=>{
  // Light enough to tempt, with a burst of heavy pictures every four seconds.
  const beat=steadyBeat();let changes=0,n=1,end=0;
  for(let i=0;i<120;i++){end=run(beat,1000/60,t=>(i%4===3?26:9),1,end).end;if(beat.every!==n){changes++;n=beat.every}}
  assert.ok(changes<14,'changed '+changes+' times in two minutes');
});
test('a quicker screen gets its own beat, and never fewer than thirty pictures',()=>{
  const beat=steadyBeat();run(beat,1000/120,()=>13+rnd()*8,20);assert.equal(beat.every,3);
  const slow=steadyBeat(),r=run(slow,1000/60,()=>45,10);assert.equal(slow.every,2);
  assert.ok(Math.max(...r.gaps)<51,'heavier work is not held up further');
  slow.reset();assert.ok(slow.plays(1e7));
});
