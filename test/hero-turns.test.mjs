// Lykos is sent another way at speed, by real keys through the real walker. A
// standing foot stays where it stands and is not wrung under him; the hips pass
// over it without a jolt; whoever plays may change his mind at any moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelRig} from './support/feel.mjs';

const rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,pose=hero.body.pose,dt=1/60,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const PACE={walk:['AltLeft'],jog:[],run:['ShiftLeft']},WAY=['KeyW','KeyS','KeyA','KeyD'],ALL=[...WAY,'ShiftLeft','AltLeft'];
/** Straight on for a while, then the script: [seconds, keys…]. The worst of everything after the first change. */
function turn(act,script,late){
  rig.land(()=>0);for(const c of ALL)rig.up(c);hero.horse.state='none';w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);hero.camera.reset();hero.looked=0;w._shiftAt=w._altAt=-1e9;
  for(let i=0;i<60;i++)w.update(dt);for(const c of [...PACE[act],'KeyW'])rig.down(c);
  const out={twist:0,slid:0,hips:0,ankle:0,slowest:9,top:0,back:null},held=[null,null],h=[],A=[[],[]];let t=0;
  const step=on=>{
    hero.looked=0;w.update(dt);const v=Math.hypot(w.velocity.x,w.velocity.z),S=rig.soles();h.push(m.y+m.scale*pose.P('Pelvis').y);
    if(on){t+=dt;out.slowest=Math.min(out.slowest,v);if(v<.9*out.top)out.back=null;else out.back??=t}else out.top=v;
    m.feet.forEach((f,i)=>{
      const down=f.mode==='lock'&&!(m.air>.02),k=(f.pitch??0)<=0?'ball':'heel',q=pose.P(f.side+'_Foot'),p=m.toWorld(q.x,q.z,{}),a=A[i];a.push([p.x,m.scale*q.y,p.z]);
      if(!down)held[i]=null;else if(held[i]?.k!==k)held[i]={k,x:S[i][k].x,z:S[i][k].z};
      else if(on){out.slid=Math.max(out.slid,Math.hypot(S[i][k].x-held[i].x,S[i][k].z-held[i].z));out.twist=Math.max(out.twist,Math.abs(wrap(f.yaw-m.yaw))*57.3)}
      const n=a.length;if(on&&n>3)out.ankle=Math.max(out.ankle,60*Math.hypot(...[0,1,2].map(j=>a[n-1][j]-2*a[n-2][j]+a[n-3][j])));
    });
    const n=h.length;if(on&&n>3)out.hips=Math.max(out.hips,3600*Math.abs(h[n-1]-2*h[n-2]+h[n-3]));
  };
  for(let i=0;i<Math.round((2.4+late)*60);i++)step(false);
  for(const [sec,...keys] of script){for(const c of WAY)rig.up(c);for(const c of keys)rig.down(c);for(let i=0;i<Math.round(sec*60);i++)step(true)}
  for(const c of ALL)rig.up(c);out.end=Math.hypot(w.velocity.x,w.velocity.z);out.off=Math.abs(wrap(m.yaw-Math.atan2(w.velocity.x,w.velocity.z)))*57.3;return out;
}
const worst=(act,script)=>[0,.15,.3,.45].map(l=>turn(act,script,l)).reduce((a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,k==='slowest'||k==='end'?Math.min(a[k],b[k]):Math.max(a[k]??9,b[k]??9)])));
const TO={'a right angle':['KeyA'],'back at a slant':['KeyS','KeyD'],'right about':['KeyS']};

for(const act of ['walk','jog','run'])test(`${act}: a sudden turn goes over a planted foot`,()=>{
  for(const [name,keys] of Object.entries(TO)){
    const r=worst(act,[[1.6,...keys]]),say=`${act}, ${name}: ${JSON.stringify(r)}`;
    assert.ok(r.twist<62,'a standing foot is wrung. '+say);assert.ok(r.slid<.03,'a standing foot slides. '+say);
    assert.ok(r.hips<(act==='run'?55:36),'the hips jolt. '+say);assert.ok(r.ankle<11,'a foot jumps. '+say);
    // Until he has nine tenths of his speed again. He begins to turn at once (hero-weight.test.mjs), but his weight has to be
    // stopped and sent the other way: a man can push himself with one g or so, not with five.
    assert.ok(r.back<{walk:[.45,.55,.70],jog:[.55,.66,.84],run:[.75,1.08,1.25]}[act][Object.keys(TO).indexOf(name)],'he is slow to get going again. '+say);assert.ok(r.off<6,'he does not look where he goes. '+say);
  }
});
test('at a right angle he carries his speed round the corner',()=>{
  for(const [act,v] of [['walk',1.5],['jog',2.4],['run',4.6]])assert.ok(worst(act,[[1.6,'KeyA']]).slowest>.62*v,act);
});
test('he may think better of it at any moment',()=>{
  const S={'back again':[[.15,'KeyS'],[1.3,'KeyW']],'left, no, right':[[.2,'KeyA'],[1.3,'KeyD']],'about, no, left':[[.2,'KeyS'],[1.3,'KeyA']],'to and fro':[[.4,'KeyS'],[.4,'KeyW'],[.4,'KeyS'],[1.3,'KeyW']],'about and stop':[[.2,'KeyS'],[1.4]]};
  for(const act of ['walk','jog','run'])for(const [name,script] of Object.entries(S)){
    const r=worst(act,script),say=`${act}, ${name}: ${JSON.stringify(r)}`;
    assert.ok(r.twist<62,say);assert.ok(r.slid<.045,say);assert.ok(r.hips<70,say);assert.ok(r.ankle<15,say);
    if(name==='about and stop')assert.ok(r.end<.03,'he does not stop. '+say);else assert.ok(r.end>.95*{walk:1.5,jog:2.4,run:4.6}[act]&&r.off<6,say);
  }
});
