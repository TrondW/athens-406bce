// What makes a walk a walk and a run a run, measured on the drawn skeleton: the
// real walker goes, the joints are read. Round 10, movement-plan.md A1 to A12.
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelRig,stairs} from './support/feel.mjs';
import {strideLab,turn,shins} from './support/stride-lab.mjs';

const rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,{pose}=hero.body,FPS=120,D=180/Math.PI;
const KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'],PACE={walk:['KeyW','AltLeft'],jog:['KeyW'],run:['KeyW','ShiftLeft'],sprint:['KeyW','ShiftLeft']};
const bent=s=>{const [a,b,c]=['_Thigh','_Calf','_Foot'].map(n=>pose.P(s+n)),u=a.clone().sub(b),v=c.clone().sub(b);return 180-u.angleTo(v)*D};
function start(land=()=>0){
  for(const k of KEYS)rig.up(k);rig.land(land);w.touchMove=null;hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;m.carry='none';m.load=0;
  w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);go(.5);
}
const press=p=>{for(const k of KEYS)rig.up(k);if(p)for(const k of PACE[p])rig.down(k);if(p==='sprint')w._dash=true};
/** Goes on and writes down each picture. */
function go(time){
  const rows=[];
  for(let i=0;i<time*FPS-1e-6;i++){
    hero.looked=0;hero.breath=1;w.update(1/FPS);const s=Math.sin(m.yaw),c=Math.cos(m.yaw),k=m.scale,at=n=>{const p=pose.P(n);return [m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s)]};
    const L=at('L_Thigh'),R=at('R_Thigh'),P=pose.P('Pelvis'),hand=S=>{const h=pose.P(S+'_Hand');return [h.x-P.x,h.y-P.y,h.z-P.z]};
    rows.push({t:i/FPS,v:Math.hypot(w.velocity.x,w.velocity.z),phase:m.phase,hip:[0,1,2].map(j=>(L[j]+R[j])/2),list:Math.asin((L[1]-R[1])/Math.hypot(...[0,1,2].map(j=>L[j]-R[j])))*D,knee:[bent('L'),bent('R')],
      down:m.feet.map(f=>f.mode==='lock'),foot:m.feet.map(f=>[f.P.x,f.P.y,f.P.z]),short:Math.max(...m.feet.map(f=>f.short??0)),hands:[hand('L'),hand('R')]});
  }
  return rows;
}
const steady=(p,time=2)=>{start();press(p);go(2.5);return go(time)},spread=a=>Math.max(...a)-Math.min(...a);

test('walking his hips drop on the side of the leg that swings, his knee is straight under him and bends before the foot leaves the ground',()=>{
  const r=steady('walk');assert.ok(spread(r.map(x=>x.list))>7,`the line of the hips moves by ${spread(r.map(x=>x.list)).toFixed(1)} degrees`);
  const under=r.filter(x=>Math.abs(x.phase-.40)<.02).map(x=>x.knee[0]),off=r.filter((x,i)=>x.down[0]&&r[i+1]&&!r[i+1].down[0]).map(x=>x.knee[0]);
  assert.ok(under.length&&Math.max(...under)<13,`${under.map(x=>x.toFixed(0))} under him`);assert.ok(off.length&&Math.min(...off)>32,`${off.map(x=>x.toFixed(0))} when the toes leave`);
});
test('in the air he falls freely, like any thrown thing',()=>{
  for(const p of ['jog','run','sprint']){
    const r=steady(p),a=[];
    // The middle of each flight; where a foot is about to take his weight the legs already fold.
    for(let i=3;i<r.length-3;i++)if([-2,-1,0,1,2].every(k=>!r[i+k].down[0]&&!r[i+k].down[1]))a.push((r[i+2].hip[1]-2*r[i].hip[1]+r[i-2].hip[1])*(FPS/2)**2);
    const mean=a.reduce((x,y)=>x+y,0)/a.length;assert.ok(a.length>12&&Math.abs(mean+9.81)<1.6,`${p}: ${mean.toFixed(1)} m/s2 over ${a.length} pictures`);
  }
});
test('no leg is stretched to its end while he goes on evenly',()=>{
  for(const p of ['walk','jog','run'])assert.ok(steady(p).filter(x=>x.short>.004).length<.01*2*FPS,p);
});
test('setting off his weight is ahead of his feet before he goes, and he does not lean back',()=>{
  for(const p of ['walk','jog']){
    // Seen on the way he goes, -z here: a tenth of a second after the key both feet are still behind the hips. This used to be the
    // middle of the two feet after an eighth of a second, and 5 cm; it was met because the first foot flicked 11 cm backward when
    // the key went down. Now that foot waits and then goes straight forward: so the foot he stands on is measured, and the flick.
    start();press(p);const set=go(1/60).at(-1).foot.map(f=>f[2]),l=go(5/60),r=l.at(-1),on=Math.sign(w.velocity.z),behind=r.foot.map(f=>on*(r.hip[2]-f[2]));
    assert.ok(Math.min(...behind)>.02,`${p}: ${behind.map(x=>(100*x).toFixed(1))} cm`);
    for(const k of [0,1])assert.ok(Math.min(...l.map(q=>on*(q.foot[k][2]-set[k])))>-.02,`${p}: a foot goes backward first, ${l.map(q=>(100*on*(q.foot[k][2]-set[k])).toFixed(1))} cm`);
    {const q=go(2/60).at(-1),far=Math.max(...q.foot.map(f=>on*(q.hip[2]-f[2])));assert.ok(far>.05,`${p}: the foot he stands on ${(100*far).toFixed(1)} cm behind`)}
    go(.1);const a=pose.P('Pelvis'),b=pose.P('Neck'),lean=Math.atan2(b.z-a.z,b.y-a.y)*D;assert.ok(lean>4,`${p}: he leans ${lean.toFixed(1)} degrees forward`);
  }
});
test('he stops in two or three steps and stands: nothing starts once more',()=>{
  for(const p of ['walk','jog','run']){
    start();press(p);go(2.4);press(null);const r=go(1.8);let falls=0,end=0;for(let i=1;i<r.length;i++){for(const f of [0,1])if(r[i].down[f]&&!r[i-1].down[f])falls++;if(r[i].v>.05)end=i}
    const on=Math.max(...r.slice(end+36).map((x,i,a)=>i<6?0:Math.hypot(x.hip[0]-a[i-6].hip[0],x.hip[2]-a[i-6].hip[2])*FPS/6));
    assert.ok(falls<=(p==='run'?5:3),`${p}: ${falls} steps`);assert.ok(on<.14,`${p}: the hips go off again at ${on.toFixed(2)} m/s`);
  }
});
test('in a turn the legs pass beside each other',async()=>{
  const run=await strideLab();
  for(const p of ['stroll','jog','run'])for(const deg of [90,180]){const s=turn(deg,p),near=Math.min(...run(s).filter(r=>r.t>2.9&&r.t<4.2).map(shins));assert.ok(near>.09,`${p}, ${deg}: ${(100*near).toFixed(1)} cm between the shins`)}
});
test('on a flight he takes one tread, or two, and stays with it',()=>{
  for(const rise of [.17,-.17])for(const p of ['walk','jog']){
    const land=stairs(rise);start(land);press(p);go(1.4);const r=go(2.2),at=[];
    for(let i=1;i<r.length;i++)for(const f of [0,1])if(r[i].down[f]&&!r[i-1].down[f])at.push(Math.round(r[i].foot[f][1]/Math.abs(rise)));
    const n=at.slice(1).map((x,i)=>Math.abs(x-at[i]));assert.ok(n.length>=3&&new Set(n).size===1&&n[0]>=1&&n[0]<=2,`${rise} ${p}: ${n}`);
  }
});
test('no foot goes through a tread, the one in the air as little as the one he stands on, onto a flight, over its top and down again',()=>{
  // Ten treads up, a landing, ten down. Heel, ball and tips of the toes; an edge is felt a finger's breadth late.
  const land=(x,z)=>{const d=-1900-z-2;return d<0?0:d<4.6?.17*Math.min(10,1+Math.floor(d/.34)):.17*Math.max(0,9-Math.floor((d-4.6)/.34))},edge=(x,z)=>Math.min(land(x,z),land(x,z+.015),land(x,z-.015));
  for(const p of ['walk','jog','run']){
    start(land);press(p);let deep=0,at='',down=false;
    for(let i=0;i<14*60&&!(down&&w._feetY<.01);i++){hero.breath=1;w.update(1/60);if(-1900-w.worldPos.z>7)down=true;rig.soles().forEach((s,k)=>{for(const n of ['heel','ball','tip']){const by=edge(s[n].x,s[n].z)-s[n].y;if(by>deep){deep=by;at=`${n}, ${m.feet[k].mode}, ${(i/60).toFixed(2)} s`}}})}
    assert.ok(down,`${p}: he did not get over it`);assert.ok(deep<.014,`${p}: ${(100*deep).toFixed(1)} cm through the tread (${at})`);
  }
});
test('no two strides are copies, and none is far from the other',()=>{
  start();press('walk');go(2.5);const r=go(9),long=[];let was=null;
  for(let i=1;i<r.length;i++)if(r[i].down[0]&&!r[i-1].down[0]){const p=r[i].foot[0];if(was)long.push(Math.hypot(p[0]-was[0],p[2]-was[2]));was=p}
  const by=spread(long)/long[0];assert.ok(by>.006&&by<.06,`${long.map(x=>x.toFixed(3))}`);
});
test('with a mantle over it the left arm keeps still and the other swings on; without it both swing',()=>{
  for(const p of ['walk','run']){
    let r=steady(p);const free=[0,1].map(i=>spread(r.map(x=>x.hands[i][2])));assert.ok(Math.min(...free)>.2);
    start();m.carry='forearm';press(p);go(2.5);r=go(2);const [L,R]=[0,1].map(i=>spread(r.map(x=>x.hands[i][2])));m.carry='none';
    assert.ok(L<.09&&R>.9*free[1],`${p}: left ${(100*L).toFixed(0)} cm, right ${(100*R).toFixed(0)} cm`);
  }
});
test('a heavy load makes his steps shorter',()=>{
  const step=()=>{const r=go(3),z=[];for(let i=1;i<r.length;i++)for(const f of [0,1])if(r[i].down[f]&&!r[i-1].down[f])z.push(r[i].foot[f][2]);return Math.abs(z.at(-1)-z[0])/(z.length-1)};
  start();press('walk');go(2.5);const free=step();m.load=1;go(1);const laden=step();m.load=0;assert.ok(laden<.92*free&&laden>.8*free,`${free} ${laden}`);
});
