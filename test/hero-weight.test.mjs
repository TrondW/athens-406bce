// Weight and flow: what made his walk rough, held down as numbers. Before the
// way was steered by forces his hips were thrown about at 50-70 m/s2 in every
// turn, his head at twice that, and a machine at 25 pictures showed another
// walk than one at 60. Frames here are uneven, as real ones are.
import test from 'node:test';
import assert from 'node:assert/strict';
import {strideLab,worst,answers,lead,turn,straight,letGo,spot,eight,zigzag,wrap} from './support/stride-lab.mjs';
import {feelRig} from './support/feel.mjs';

const run=await strideLab(),names=(await feelRig()).hero.body.pose.list.slice(1).map(b=>b.name);
const say=o=>Object.entries(o).map(([k,v])=>`${k} ${v.toFixed(2)}`).join(', ');
const PACES=['stroll','jog','run'],TURNS=[45,90,135,180];
/** Never more than this. */
const within=(o,most,name)=>{for(const [k,v] of Object.entries(most))assert.ok(k==='apart'?o[k]>v:o[k]<v,`${name}: ${k} ${o[k].toFixed(2)}, not ${v}. ${say(o)}`)};

for(const fps of [60,25]){
  test(`straight on, a foot stands and the camera keeps its distance, at ${fps}`,()=>{
    for(const p of PACES){const s=straight(p);within(worst(run(s,{fps}),{from:s.from,names}),{slip:1,under:1,hips:26,head:28,trunk:2,apart:8,camera:3},p)}
  });
  test(`every turn goes over standing feet, with hips and head carried smoothly, at ${fps}`,()=>{
    for(const p of PACES)for(const d of TURNS){const s=turn(d,p);within(worst(run(s,{fps}),{from:s.from,names}),{slip:2.5,under:1,twist:60,hips:32,head:40,trunk:2.8,spin:8,apart:0},`${p}, ${d} degrees`)}
    for(const p of PACES){const s=letGo(p);within(worst(run(s,{fps}),{from:s.from,names}),{slip:2.5,under:1,twist:60,hips:36,head:40,spin:7.6},`${p}, let go in the turn`)}
    for(const a of [.8,1.57,3.1]){const s=spot(a);within(worst(run(s,{fps}),{from:s.from,names}),{slip:1,under:1,twist:60,hips:4,head:5,spin:6.5},`on the spot by ${a}`)}
  });
  test(`a stick that is never still does not shake him, at ${fps}`,()=>{
    for(const [n,s] of [['a figure of eight, walking',eight(false,.62)],['a figure of eight',eight(false)],['a figure of eight, running',eight(true)],['from side to side',zigzag(false)],['from side to side, running',zigzag(true)]])
      within(worst(run(s,{fps}),{from:s.from,names}),{slip:2.5,under:1,twist:60,hips:32,head:/running/.test(n)?55:36,spin:7.6,apart:0},n);
  });
  test(`he answers within a tenth of a second, at ${fps}`,()=>{
    for(const p of PACES)for(const [n,s] of [['start',straight(p)],['stop',letGo(p)],...TURNS.map(d=>[d,turn(d,p)])]){const t=answers(run,s,{fps});assert.ok(t<.1,`${p}, ${n}: ${t.toFixed(3)} s`)}
  });
}
test('eyes first, then the chest, the hips last',()=>{
  for(const p of PACES)for(const d of [90,135,180]){const s=turn(d,p),[head,chest,hips]=lead(run(s),s.mark,.5);
    // In a run the arms swing the shoulders to and fro beside.
    assert.ok(head<chest&&head<hips-.04&&chest<hips+(p==='run'?.1:.02),`${p}, ${d}: head ${head.toFixed(2)}, chest ${chest.toFixed(2)}, hips ${hips.toFixed(2)} s`)}
});
test('25 pictures a second show the same way as 60',()=>{
  for(const p of PACES)for(const d of TURNS){
    const s=turn(d,p),a=run(s).at(-1),b=run(s,{fps:25}).at(-1),off=Math.hypot(a.x-b.x,a.z-b.z);
    assert.ok(off<.25,`${p}, ${d}: ${off.toFixed(2)} m apart`);assert.ok(Math.abs(wrap(a.yaw-b.yaw))<.03,`${p}, ${d}: heading`);
  }
});
