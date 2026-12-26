// One step in his way, the first stride of a run, and turning about on a flight: moments in which a foot already in the air has to go somewhere else than it was sent.
import test from 'node:test';import assert from 'node:assert/strict';
import {flightLab,gait} from './support/flight-lab.mjs';
const lab=await flightLab(),{rig,m}=lab,w=rig.walker,{pose}=rig.hero.body,D=180/Math.PI,Z=-1900;let rows=[];
{const update=w.update;w.update=function(dt){const r=update.call(w,dt),o={hip:pose.P('Pelvis').y,y:m.y};
  for(const [i,s] of ['L','R'].entries()){const h=pose.P(s+'_Thigh'),k=pose.P(s+'_Calf'),a=pose.P(s+'_Foot'),leg=a.clone().sub(h);o[s]={thigh:k.clone().sub(h).normalize(),shin:a.clone().sub(k).normalize(),knee:k.clone().sub(h).angleTo(a.clone().sub(k))*D,back:-Math.atan2(leg.z,-leg.y)*D,ankle:a.y,mode:m.feet[i].mode}}
  rows.push(o);return r}}
const go=o=>{rows=[];lab.run(o);return rows};

// Counted anew at the last footfall, the step over the edge fell to a foot that was in the air already and thought the ground level: it came down with its toes against the
// stone, was lifted by 38 cm for a picture and dropped again. 6 of 96 starts, the worst 67 degrees.
for(const way of ['up','down'])test(`${way} one step of 40 cm, at a walk, a jog and a run, from starts 5 cm apart: no thigh and no shin leaps`,()=>{
  const land=way==='up'?(x,z)=>z<Z?.4:0:(x,z)=>z<Z?0:.4,bad=[];
  for(const [g,far] of [['walk',1],['jog',3.6],['run',5]])for(let k=0;k<20;k++){
    const r=go({at:[30,far+k*.05],keys:[...gait(g),[2.4,'']],time:3.2,ground:land,dice:k+1});let most=0,at=0;
    for(let i=30;i<r.length;i++)for(const s of ['L','R'])for(const p of ['thigh','shin']){const v=r[i][s][p].angleTo(r[i-1][s][p])*D;if(v>most){most=v;at=i/60}}
    assert(Math.abs(r.at(-1).y-r[25].y)>.3,`${g}, start ${k}: he did not get over it`);if(most>45)bad.push(`${g}, start ${k}: ${most.toFixed(0)} degrees in one picture at ${at.toFixed(2)} s`);
  }
  assert.deepEqual(bad,[]);
});
// The foot stayed behind him, 65 cm and more, and the leg flew out after it straight and level: 67 degrees from the plumb line, 47 in his running stride.
test('at the set-off into a run the leg behind him bends, as in his running stride',()=>{
  for(let k=0;k<4;k++){const r=go({at:[30,0],keys:[[.5+k*.03,'KeyW ShiftLeft']],time:1.7,ground:()=>0,dice:k+1});let most=0;for(let i=30;i<r.length;i++)for(const s of ['L','R']){const q=r[i][s];if(q.mode!=='lock'&&q.knee<40)most=Math.max(most,q.back)}assert(most<50,`start ${k}: a straight leg ${most.toFixed(0)} degrees behind him`)}
});
// Turned about on his way up, a foot went on to a tread that was behind him by then: 6 cm of hips over the lower ankle, and half a second of it. 45 is what it should be:
// 30 of 36 keep to that, but for two pictures. Where he has a foot behind him already and runs off down the flight it is still less.
test('turned about on a flight at a jog he does not sink onto his heels',()=>{
  const low=[];
  for(const [x,z,keys] of [[4.4,-5,[[.5,'KeyW KeyD'],[1.6,'KeyW'],[2.2,'KeyS']]],[5.5,-5,[[.5,'KeyW'],[2,'KeyS']]],[5.5,-12,[[.5,'KeyW'],[2,'KeyS']]]])for(let k=0;k<12;k++){
    const turn=keys.at(-1)[0]+k*.04,r=go({at:[x,z],keys:keys.map((q,i)=>i===keys.length-1?[turn,q[1]]:q),time:turn+1.3});let least=9,n=0;
    for(let i=Math.round(turn*60);i<r.length;i++){if(r[i].L.mode==='air')continue;const h=r[i].hip-Math.min(r[i].L.ankle,r[i].R.ankle);least=Math.min(least,h);n+=h<.45}
    assert(least>.24,`from ${z}, turned at ${turn.toFixed(2)} s: his hips ${(100*least).toFixed(0)} cm over the lower ankle`);low.push(n>2);
  }
  assert(low.filter(Boolean).length<=7,`${low.filter(Boolean).length} of 36 turns under 45 cm for longer than two pictures`);
});
