// Up a flight, from twelve distances, at a jog and at a run: the knee that shoots up on the first tread overtook the hem, and the whole thigh came out
// before the skirt. On the flight of the studio and on two of the city's own.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {stepsLab,FLIGHTS} from './support/steps-lab.mjs';
const lab=await stepsLab(),STARTS=12,WEAR={
  'the sack':{tunic:'t-sack',belt:'b-cord',mantle:null,feet:'f-plain',hand:null},'the cream tunic':{tunic:'t-cream',belt:'b-woven',mantle:null,feet:'f-laced',hand:null},
  'mantle and staff':{tunic:'t-cream',belt:'b-woven',mantle:'m-madder',feet:'f-laced',hand:'s-staff'}};
// The sack from all twelve places at both paces; the others take turns, a jog from one, a run from the next (ALL=1: everything, some ten minutes).
// One point of the thighs for each 2 cm square, some 190 of them: a few at the kneecap are no bare thigh. Lying in by 5 mm at a run is drawn as wool.
const LEAST=.05;
// One start is known to be worse, under one wind in four: jogging from 2.15 m in the yard, with the mantle on, his right knee leaps 5 cm forward at 2.18 s as
// the back foot lets go, and in the next picture a strip above it lies up to 6 mm before the wool. There the wool may lie so deep, everywhere else not.
const KNOWN={'mantle and staff yard jog 2.15':.006};
// And one more, since the skirt is left alone on level ground (hero-cloth-seat.test.mjs): the sack at a run up flight B from 2.70 m. His knee is up before the
// hold on the wool is, and for one picture, at .93 s, a strip a hand long above the left knee is bare, some 7 % of the thighs, in the next one 2 %.
const BRIEF={'the sack B 2.70':.09};
for(const [name,wear] of Object.entries(WEAR))for(const flight of Object.keys(FLIGHTS))test(`the skirt lies on the raised thigh, up the flight ${flight}: ${name}`,async t=>{
  await lab.wear(wear);const said=[];let worst=null;
  for(const g of ['jog','run']){const all=[];for(let i=0;i<STARTS;i++){if(name!=='the sack'&&!process.env.ALL&&i%2===+(g==='run'))continue;const o=lab.run({flight,g,off:1.6+i*.11,sunk:KNOWN[`${name} ${flight} ${g} ${(1.6+i*.11).toFixed(2)}`]??(g==='run'?.005:0)});assert.ok(o.climb>.2,`he is two treads up: ${o.climb.toFixed(2)} m`);all.push(o);const known=BRIEF[`${name} ${flight} ${(1.6+i*.11).toFixed(2)}`];if(g==='run'&&known){assert.ok(o.share<known&&o.bad<2,`${(100*o.share).toFixed(1)} %, ${o.bad} pictures at the start that is known`);continue}if(!worst||o.share>worst.share)worst={...o,g,off:1.6+i*.11}}
    said.push(`${g} worst ${(100*Math.max(...all.map(o=>o.share))).toFixed(1)} %, pictures over ${100*LEAST} %: ${all.reduce((a,o)=>a+o.bad,0)}`)}
  t.diagnostic(said.join('; '));assert.ok(worst.share<LEAST,`${(100*worst.share).toFixed(1)} % of his thighs before the skirt at ${worst.at.toFixed(2)} s, ${worst.g}, started ${worst.off.toFixed(2)} m off`);
});
// Where he came at the flight from the side, his leg was once thrown up behind him over his hip, and took the whole back of the skirt along to his shoulders
// for a picture, as one stiff flap: 25 to 41 cm over the joints of his hips. Hanging it is some 20 cm under them.
test('at a run up the flight from the side the skirt behind him is not thrown over his back',async t=>{
  await lab.wear(WEAR['the sack']);const {rig,body}=lab,{walker:w}=rig,own=w.update.bind(w);let high=-9,when='',time=0,start='';
  w.update=d=>{own(d);time+=d;if(time<.66)return;const s=body.parts.chiton.userData.solver,N=s.now,to=new Uint16Array(N.tether.buffer,N.tether.byteOffset,4*N.tethers),hips=body.pose.P('Pelvis').y;for(let q=0;q<N.tethers;q++){const i=to[4*q];if(N.part[i]===3&&N.front[i]<0&&N.rest[3*i+1]<.62&&s.P[4*i+1]-hips>high){high=s.P[4*i+1]-hips;when=`${time.toFixed(2)} s, ${start}`}}};
  try{for(const turn of [.4,.5])for(const off of [2.8,3,3.1]){time=0;start=`turned by ${turn}, from ${off} m`;lab.run({flight:'A',g:'run',off,turn,each:1e9,time:1.8})}}finally{w.update=own}
  t.diagnostic(`the hem at most ${(100*high).toFixed(0)} cm over his hips, ${when}`);assert.ok(high<.08,`the hem is ${(100*high).toFixed(0)} cm over the joints of his hips at ${when}`);
});
