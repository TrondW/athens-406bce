// What hero-clear.js, hero-hold.js and hero-pinch.js promise: no arm goes through him, whatever he does with his hands,
// no elbow jumps, and his fingers lie on what he holds.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';
import {inside} from '../src/game/hero-clear.js';
import {gestures} from '../src/game/hero-gestures.js';
import {GRIPS} from '../src/game/hero-pinch.js';
import {PADS,THINGS,frame,pads} from '../src/game/hero-hold.js';
import {bend} from '../src/living/hands.js';

const {w,hero,build,place}=await climbLab(),m=hero.motion,p=m.pose;build([]);
const fresh=()=>{hero.gesture=m.gesture=null;place();for(let i=0;i<50;i++)w.update(1/60)};

test('forearm and hand never lie deeper than a centimetre in trunk or skirt, in any gesture, at any picture',()=>{
  const bad=[];
  for(const [n,g] of Object.entries(gestures)){
    fresh();assert(hero.play(n),n);let most=[-9];
    for(let t=0;t<g.time+.3;t+=1/60){w.update(1/60);for(const s of ['L','R']){const r=inside(p,s);if(r.deep>most[0])most=[r.deep,s,t.toFixed(2)]}}
    if(most[0]>.0105)bad.push(`${n} ${(100*most[0]).toFixed(1)} cm ${most[1]} @${most[2]}`);
  }
  assert.equal(bad.length,0,bad.join(', '));
});
test('he looks aside meanwhile, and the hand is where it was wanted all the same',()=>{
  const update=m.update,end=side=>{m.update=(dt,s)=>update.call(m,dt,{...s,look:[m.yaw+side,0]});try{fresh();hero.play('give');for(let i=0;i<112;i++)w.update(1/60);return p.hold('R')}finally{m.update=update}};
  const a=end(0),b=end(.9);assert(a.distanceTo(b)<.02,`${(100*a.distanceTo(b)).toFixed(1)} cm`);
});
test('no elbow and no hand jumps on the way',()=>{
  const bad=[];
  // The billet into the fire is slung, that is as fast as an arm goes.
  for(const [n,g] of Object.entries(gestures)){
    if(n==='throw')continue;fresh();hero.play(n);const was={};
    for(let t=0;t<g.time+.3;t+=1/60){w.update(1/60);for(const j of ['L_Forearm','R_Forearm','L_Hand','R_Hand']){const P=p.P(j).clone();if(was[j]){const v=P.distanceTo(was[j])*60;if(v>5.2)bad.push(`${n} ${j} ${v.toFixed(1)} m/s @${t.toFixed(2)}`)}was[j]=P}}
  }
  assert.equal(bad.length,0,bad.slice(0,8).join(', '));
});
test('every finger that is to touch a thing touches it',()=>{
  const hand=p.Lhand.model,F=frame(p.Lhand),W=new Float64Array(60),X=new Float64Array(60),near=[];
  const pad=f=>{const o=9*f+6,e=45+3*f,t=PADS[f];return F([X[o]+(X[e]-X[o])*t,X[o+1]+(X[e+1]-X[o+1])*t,X[o+2]+(X[e+2]-X[o+2])*t])};
  for(const [n,o] of Object.entries(THINGS)){
    bend(hand,Float32Array.from(GRIPS[n].s),W,X,true);
    if(o.pinch){const T=pad(0),M=o.pinch.map(pad).reduce((a,q)=>a.map((v,i)=>v+q[i]/o.pinch.length),[0,0,0]),thick=(Math.hypot(...T.map((v,i)=>v-M[i]))-(pads[0][2]+pads[1][2])*hand.size)*1000;if(Math.abs(thick-2000*o.half)>1.5)near.push(`${n} ${thick.toFixed(1)} mm between the pads`)}
    else for(let f=0;f<5;f++){const gap=(o.far(pad(f))-pads[f][2]*hand.size)*1000;if(gap>5||gap<-1.5)near.push(`${n} finger ${f} ${gap.toFixed(1)} mm`)}
  }
  assert.equal(near.length,0,near.join(', '));
});

test('what is in his hand is in his hand when the picture is drawn, whatever his neck has done since',async()=>{
  const {props}=m.jolt,far=[];await props.load();
  for(const [n,thing] of [['eat','bite'],['sip','wine'],['pay','coin']]){
    fresh();assert(hero.play(n),n);let seen=0,most=0;
    for(let t=0;t<gestures[n].time;t+=1/60){w.update(1/60);const o=props.made.get('R'+thing);if(o?.visible){seen++;most=Math.max(most,o.position.distanceTo(p.hold('R',undefined,.002)))}}
    if(!seen||most>.001)far.push(`${n}: ${seen} pictures, ${(100*most).toFixed(1)} cm`);
  }
  assert.equal(far.length,0,far.join(', '));
});
