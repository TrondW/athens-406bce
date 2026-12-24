// The view in Lykos's own house, at three stages of its rebuilding: through his
// own doors, on lines that are never the same twice (B093). With the view that
// always stood behind him the middle walk had a jolt of 1100 m/s2 by hand and
// 210 by stick, and the lens stood at his neck for two to four seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import {houseLab} from './support/house-lab.mjs';

const lab=await houseLab(),mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
for(const by of ['hand','stick'])test(`through his doors by ${by} the view goes in and out without a jump`,()=>{
  const all=[];
  for(const stage of [2,5,7])for(let k=0;k<4;k++){
    const r=lab.walk(stage,by,k),say=`stage ${stage}, line ${k}: ${r.most.toFixed(0)} m/s2 at ${r.rows[r.at].t.toFixed(2)} s`;all.push(r.most);
    assert(r.most<340,'thrown. '+say);assert.equal(r.stone,0,'in the wall. '+say);assert(r.hid<.1,'a wall between. '+say);assert(r.neck<.7,`at his neck for ${r.neck.toFixed(2)} s. `+say);if(!r.stuck)assert(r.eyes>2,'not in his eyes. '+say);
  }
  assert(mid(all)<130,'most walks: '+all.map(v=>v.toFixed(0)));
});
