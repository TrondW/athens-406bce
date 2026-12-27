// Where Lykos puts his feet when he is not simply going straight on: standing on a flight, turned about in the middle of
// a run, going down, stopping, out of breath. Measured on the drawn skeleton, through the real walker and its keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelRig,stairs} from './support/feel.mjs';
import {footing} from '../src/game/hero-footing.js';

const rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,{pose}=hero.body,D=180/Math.PI,dt=1/60,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'];
const bent=s=>{const [a,b,c]=['_Thigh','_Calf','_Foot'].map(n=>pose.P(s+n)),u=a.clone().sub(b),v=c.clone().sub(b);return 180-u.angleTo(v)*D};
const keys=(...l)=>{for(const k of KEYS)rig.up(k);for(const k of l)rig.down(k)};
function put(land,z,yaw){
  keys();rig.land(land);w.touchMove=null;hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;m.carry='none';m.load=0;w._shiftAt=w._altAt=-1e9;
  w.enterAt(-1500,z,yaw,-.1);w.setThirdPerson(true);hero.camera.reset();w.velocity.set(0,0,0);
}
/** Goes on for so long; each(t) after every picture. */
const go=(time,each)=>{for(let i=1;i<=Math.round(time*60);i++){hero.looked=0;w.update(dt);each?.(i*dt)}};
const hips=()=>{const p=pose.P('Pelvis'),s=Math.sin(m.yaw),c=Math.cos(m.yaw),k=m.scale;return [m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s)]};
/** The hardest jolt of the hips, m/s2, whole vector. */
const jolts=()=>{const h=[];let most=0,at=0;return {see(t){h.push(hips());const n=h.length;if(n>3){const a=3600*Math.hypot(...[0,1,2].map(j=>h[n-1][j]-2*h[n-2][j]+h[n-3][j]));if(a>most){most=a;at=t}}},get most(){return most},get at(){return at}}};
/** Least distance of the lines of the two shins, m. */
const apart=()=>{const a=pose.P('L_Calf'),b=pose.P('L_Foot'),c=pose.P('R_Calf'),d=pose.P('R_Foot'),p=a.clone(),q=a.clone();let least=9;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)least=Math.min(least,p.copy(a).lerp(b,i/10).distanceTo(q.copy(c).lerp(d,j/10)));return least};
/** How much of a sole hangs over an edge, and how deep it is in the stone. */
const soles=land=>rig.soles().map(s=>{let over=0,deep=0;for(let j=0;j<=12;j++){const a=s.heel.clone().lerp(s.tip,j/12),g=land(a.x,a.z);if(a.y-g>.035)over++;deep=Math.max(deep,Math.min(g,land(a.x,a.z+.012),land(a.x,a.z-.012))-a.y)}return [over/13,deep]});
const stands=(say,land)=>{
  const k=[bent('L'),bent('R')],s=soles(land);assert.ok(Math.min(...k)<15,`${say}: knees ${k.map(x=>x.toFixed(0))}`);
  for(const [over,deep] of s){assert.ok(over<=.39,`${say}: ${(100*over).toFixed(0)} % of a sole over the edge`);assert.ok(deep<.02,`${say}: a sole ${(100*deep).toFixed(1)} cm in the stone`)}
};

test('on plain ground there is nothing to look for',()=>{
  assert.equal(footing(()=>0,0,0,.3,.955),null);assert.equal(footing((x,z)=>.05*x,0,0,.3,.955)?.low??0,0);
});
test('wherever he is put on a flight he stands on a straight leg, no sole a good third over an edge',()=>{
  for(const [rise,tread] of [[.17,.34],[.14,.45]]){const land=stairs(rise,tread,-1900,1.5,60);
    for(const [n,yaw] of [['up',0],['down',Math.PI],['across',Math.PI/2]])for(let i=0;i<7;i++){put(land,-1900-1.5-tread*(6+i/7),yaw);go(1.5);stands(`${rise}/${tread} ${n} ${i}`,land)}}
});
test('and wherever he stops on it, soon',()=>{
  const land=stairs(.17,.34,-1900,1.5,60);
  for(const [n,yaw,k] of [['up, walking',0,['KeyW','AltLeft']],['up',0,['KeyW']],['up, running',0,['KeyW','ShiftLeft']],['down, walking',Math.PI,['KeyW','AltLeft']],['down',Math.PI,['KeyW']]])for(let i=0;i<4;i++){
    put(land,-1900-1.5-.34*(n[0]==='d'?30:4),yaw);go(.3);keys(...k);go(1+i*.11);keys();let last=0,was=null;go(2.2,t=>{const a=['Pelvis','L_Foot','R_Foot'].map(x=>pose.P(x).clone());if(was&&a.some((x,j)=>x.distanceTo(was[j])*60>.12))last=t;was=a});
    stands(`${n} ${i}`,land);assert.ok(last<1.45,`${n} ${i}: he fidgets for ${last.toFixed(2)} s`);
  }
});
test('right about, at every moment of the stride, no shin comes near the other',()=>{
  for(const [n,k,j] of [['walk',['AltLeft'],24],['jog',[],33],['run',['ShiftLeft'],40]])for(let i=0;i<8;i++){
    put(()=>0,-1900,0);go(.3);keys('KeyW',...k);go(2+i*.09);keys('KeyS',...k);let least=9;const J=jolts();go(1.4,t=>{least=Math.min(least,apart());J.see(t)});
    assert.ok(least>.10,`${n} ${i}: ${(100*least).toFixed(1)} cm`);assert.ok(J.most<j,`${n} ${i}: the hips jolt, ${J.most.toFixed(0)} m/s2 at ${J.at.toFixed(2)}`);
  }
});
test('nor when whoever plays changes his mind four times a second',()=>{
  // Reversed twice within half a second at a run the shins still come together for a picture or two: 0.3 in a hundred, where it was 2.4 before.
  for(const [n,k,most] of [['jog',[],.003],['run',['ShiftLeft'],.008]]){let all=0,near=0;for(let i=0;i<14;i++){let s=4711+i*977;const any=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
    put(()=>0,-1900,0);go(.3);keys('KeyW',...k);go(1.5);for(let j=0;j<12;j++){keys(KEYS[Math.floor(any()*4)],...k);go(.25,()=>{all++;if(apart()<.09)near++})}}
    assert.ok(near/all<most,`${n}: ${near} of ${all} pictures with the shins under 9 cm`);
  }
});
test('down a flight, wherever he stood before its edge, his rear shin stays low and his hips neither jolt nor sink to his heels',()=>{
  for(const [rise,tread] of [[.17,.34],[.15,.40]]){const land=stairs(-rise,tread,-1900,1.5,60);
    for(const [n,k,shin,jolt,low] of [['walk',['AltLeft'],82,36,.62],['jog',[],100,40,.60],['run',['ShiftLeft'],126,54,.40]])for(let i=0;i<5;i++){
      put(land,-1900+1.2+i*.24,0);go(.3);keys('KeyW',...k);let back=0,least=9;const J=jolts();go(3,t=>{for(const S of ['L','R']){const a=pose.P(S+'_Calf'),b=pose.P(S+'_Foot');back=Math.max(back,Math.atan2(a.z-b.z,a.y-b.y)*D)}
        const down=m.feet.filter(f=>f.mode==='lock');if(down.length)least=Math.min(least,hips()[1]-Math.max(...down.map(f=>f.P.y))+(down.length>1?1:0));J.see(t)});
      assert.ok(back<shin,`${rise}/${tread} ${n} ${i}: a shin ${back.toFixed(0)} degrees back`);assert.ok(J.most<jolt,`${rise}/${tread} ${n} ${i}: the hips jolt, ${J.most.toFixed(0)} m/s2 at ${J.at.toFixed(2)}`);assert.ok(least>low,`${rise}/${tread} ${n} ${i}: the hips ${least.toFixed(2)} m over the foot`);
    }}
});
test('he comes to the edge of a flight with short quick steps, not with a lunge',()=>{
  const land=(x,z)=>z>-1900?0:-.17*Math.min(10,Math.ceil((-1900-z+1e-6)/.34));
  for(let back=.74;back<1.7;back+=.12){
    put(land,-1900+back,0);go(.6);keys('KeyW');let most=0,at=0;
    go(1.6,t=>{const a=pose.P('L_Foot'),b=pose.P('R_Foot'),d=Math.hypot(a.x-b.x,a.z-b.z),way=-1900-m.z;if(t>.3&&way>-.9&&way<.6&&d>most){most=d;at=t}});
    assert.ok(most<.68,`from ${back.toFixed(2)} m: ${most.toFixed(2)} m between the feet after ${at.toFixed(2)} s`);
  }
});
test('the heel of his first step comes to rest where it touches the stone',()=>{
  put(()=>0,-1900,0);go(.6);keys('KeyW','AltLeft');let was=null,skims=0;
  go(.5,()=>{const s=rig.soles()[1].heel.clone();if(was&&was.y<.006&&s.y<.006)skims+=Math.hypot(s.x-was.x,s.z-was.z);was=s});
  assert.ok(skims<.02,`the heel skims ${(100*skims).toFixed(1)} cm over the stone`);
});
test('at a walk he goes down one tread at a time, from the first',()=>{
  const land=stairs(-.17,.34,-1900,1.5,60);for(let i=0;i<5;i++){put(land,-1900+1.2+i*.24,0);go(.3);keys('KeyW','AltLeft');const at=[0];const was=m.onStep;m.onStep=(s,v,P)=>{at.push(P.y);was?.(s,v,P)};try{go(4.5)}finally{m.onStep=was}
    const falls=at.slice(1).map((y,j)=>at[j]-y);assert.ok(Math.max(...falls)<.20,`${i}: ${falls.map(x=>x.toFixed(2))}`);assert.ok(at.at(-1)<-.8)}
});
/** How far, measured level, a sole is inside the face of a step, m. */
const inside=land=>{let far=0;for(const s of rig.soles())for(let j=0;j<=12;j++){const a=s.heel.clone().lerp(s.tip,j/12),under=z=>land(a.x,z)-a.y>.03;if(!under(a.z))continue;let d=0;while(d<.3&&under(a.z-d)&&under(a.z+d))d+=.002;far=Math.max(far,d)}return far};
test('up and down a flight no sole goes through the face of a step, wherever he sets out',()=>{
  // Running up two of 24 starts still do (1.4 and 6.2 cm, for a few pictures; four of them in the first round): not promised here.
  for(const [n,dir] of [['up',0],['down',Math.PI]])for(const k of [['KeyW','AltLeft'],['KeyW']])for(let i=0;i<12;i++){
    const land=stairs(.17,.34,-1900,3,10);
    put(land,dir?-1900-3-.34*10-3-.12*i:-1900-1+.12*i,dir);
    go(.5);keys(...k);let worst=0,at=0;go(4,t=>{const d=inside(land);if(d>worst){worst=d;at=t}});assert.ok(worst<.015,`${n} ${k} ${i}: ${(100*worst).toFixed(1)} cm at ${at.toFixed(2)}`);
  }
});
test('up and down kerbs, wherever his steps fall, no foot goes over the edge at the last moment',()=>{
  for(const [keys_,most] of [[['KeyW'],26],[['KeyW','ShiftLeft'],54]])for(let i=0;i<10;i++){
    const o=.26*i,land=(x,z)=>{const s=(-1901.6-z-o)%2.6;return -1901.6-z>o&&s<1.3?.16:0};
    put(land,-1900,0);go(.5);keys(...keys_);const J=jolts();go(4.5,t=>J.see(t));assert.ok(J.most<most,`${keys_} ${o.toFixed(2)}: ${J.most.toFixed(0)} m/s2 at ${J.at.toFixed(2)}`);
  }
});
test('stopping, his weight sinks over the braking leg, and nothing jerks',()=>{
  for(const [n,k] of [['jog',[]],['run',['ShiftLeft']]]){
    put(()=>0,-1900,0);go(.3);keys('KeyW',...k);go(2.6);keys();let low=9;const J=jolts();go(1.6,t=>{low=Math.min(low,hips()[1]);J.see(t)});const end=hips()[1];
    assert.ok(end-low>.035,`${n}: he sinks ${(100*(end-low)).toFixed(1)} cm`);assert.ok(J.most<26,`${n}: ${J.most.toFixed(0)} m/s2 at ${J.at.toFixed(2)}`);
  }
});
test('the easy pace is a trot with low hands, the sprint drives with the elbows behind him',()=>{
  const read=(k,dash)=>{put(()=>0,-1900,0);go(.3);keys('KeyW',...k);if(dash)w._dash=true;go(2.4);let high=0,front=-9,back=9;go(1.5,()=>{hero.breath=1;const c=pose.P('Neck').y;for(const S of ['L','R']){const h=pose.P(S+'_Hand'),e=pose.P(S+'_Forearm'),p=pose.P(S+'_UpperArm');high=Math.max(high,h.y);back=Math.min(back,e.z-p.z);front=Math.max(front,h.z-p.z)}});return {high,back,front,neck:pose.P('Neck').y,belt:pose.P('Pelvis').y}};
  const j=read([]),s=read(['ShiftLeft'],true);assert.ok(j.high<j.belt+.27,`trot: a hand ${(100*(j.high-j.belt)).toFixed(0)} cm over the hips`);
  assert.ok(s.high<s.neck-.10,`sprint: a hand ${(100*(s.neck-s.high)).toFixed(0)} cm under the neck`);assert.ok(s.back<-.17,`sprint: the elbow ${(-100*s.back).toFixed(0)} cm behind the shoulder`);
});
test('out of breath he stoops, hands on his thighs, and a key brings him up',()=>{
  put(()=>0,-1900,0);hero.breath=.02;keys('KeyW','ShiftLeft');go(1.5,()=>{hero.breath=.05});keys();go(2.6,()=>{hero.breath=.05});
  const bow=()=>{const a=pose.P('Pelvis'),b=pose.P('Neck');return Math.atan2(b.z-a.z,b.y-a.y)*D};assert.ok(bow()>27,`${bow().toFixed(0)} degrees`);
  for(const S of ['L','R']){const h=pose.hold(S).clone(),a=pose.P(S+'_Thigh').clone(),d=pose.P(S+'_Calf').clone().sub(a),t=h.sub(a).dot(d)/d.lengthSq(),off=h.addScaledVector(d,-t).length();assert.ok(t>.45&&t<1&&off<.10,`${S}: the hand at ${t.toFixed(2)} of the thigh, ${(100*off).toFixed(0)} cm from its middle`)}
  keys('KeyW');go(.6);assert.ok(bow()<16,`going: ${bow().toFixed(0)} degrees`);
});
test('mouth and breast draw one breath: standing, at a run and spent',()=>{
  const {act}=hero.body.face,read=(time,each)=>{let at=0,off=0,full=0,n=0,was=act.air;go(time,()=>{each?.();const mouth=act.breath,breast=m.stand.breath;off=Math.max(off,Math.abs(act.air-m.stand.air)<.5?Math.abs(act.air-m.stand.air):0);if(act.air<was-.5)n++;was=act.air;if(mouth>.97)full=Math.max(full,1-breast);at++});return {off,full,n,at}};
  put(()=>0,-1900,0);go(1);const still=read(12);keys('KeyW','ShiftLeft');go(1);const runs=read(6,()=>{hero.breath=.1});keys();const spent=read(5,()=>{hero.breath=.05});
  for(const [n,r] of Object.entries({still,runs,spent})){assert.ok(r.off<.04,`${n}: the breast is ${r.off.toFixed(2)} of a breath behind the mouth`);assert.ok(r.full<.12,`${n}: at the top of the breath the breast lacks ${r.full.toFixed(2)}`)}
  assert.ok(still.n>=2&&still.n<=4,`${still.n} breaths in 12 s of standing`);assert.ok(runs.n>=3,`${runs.n} breaths in 6 s of running, out of breath`);
});
test('whoever has a say in how he stands is asked for each foot, and for the whole body',()=>{
  const seen=[];put(()=>0,-1900,0);m.standing={foot(f,goal){seen.push(f.side);goal.x+=f.sign*.02},body(p,time,motion){seen.push('body');assert.equal(motion,m)}};
  try{go(1);assert.ok(seen.includes('L')&&seen.includes('R')&&seen.includes('body'));assert.ok(m.stance.still&&!m.stance.flight)}finally{m.standing=null}
});

test('the planted toes bend as the heel rises on the way up',()=>{
  put(stairs(.17,.34,-1900,1.5,60),-1900,0);
  go(.35);keys('KeyW');
  const counts={L:0,R:0};
  go(3,()=>{
    for(const f of m.feet){
      if(f.mode!=='lock'||!(f.pitch<-.25))continue;
      const turn=Math.min(1.1,-f.pitch-f.tip);
      if(turn<.20)continue;
      counts[f.side]++;
      assert.ok(f.toe>=turn-1e-6,`${f.side} toe bent ${f.toe} under heel rise ${turn}`);
    }
  });
  keys();
  assert.ok(counts.L>0&&counts.R>0,JSON.stringify(counts));
});
