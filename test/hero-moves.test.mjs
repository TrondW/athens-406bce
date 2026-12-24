import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync,existsSync} from 'node:fs';
import {feelRig,stairs} from './support/feel.mjs';

const R=new URL('../',import.meta.url).pathname,rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'];
const hold=(...k)=>{for(const c of KEYS)rig.up(c);w._shiftAt=w._altAt=-1e9;for(const c of k)rig.down(c)};
const start=(land=()=>0,x=-1500)=>{hold();rig.land(land);hero.horse.state='none';w.enterAt(x,-1900,0,-.1);w.setThirdPerson(true)};
/** Goes on and measures: the way of the soles while they carry, the jolt at the hips, how deep a sole is in the ground. */
function go(seconds,land=()=>0){
  let slide=0,jolt=0,deep=0,a,b;const from=[null,null],names=[];
  for(let i=0;i<seconds*60;i++){
    w.update(1/60);if(m.move&&names.at(-1)!==m.move.move.name)names.push(m.move.move.name);
    m.feet.forEach((f,n)=>{if(f.mode!=='lock'){from[n]=null;return}from[n]??=f.P.clone();slide=Math.max(slide,Math.hypot(f.P.x-from[n].x,f.P.z-from[n].z));for(const d of [-.06,.10])deep=Math.max(deep,land(f.P.x+Math.sin(f.yaw)*d,f.P.z+Math.cos(f.yaw)*d)-f.P.y)});
    const P=hero.body.pose.P('Pelvis'),s=Math.sin(m.yaw),c=Math.cos(m.yaw),k=m.scale,h=[m.x+k*(P.x*c+P.z*s),m.y+k*P.y,m.z+k*(P.z*c-P.x*s)];
    if(a&&b)jolt=Math.max(jolt,3600*Math.hypot(...h.map((x,j)=>x-2*b[j]+a[j])));a=b;b=h;
  }
  return {slide,jolt,deep,names};
}
test('the motions come with their notices, the program they were made with does not',()=>{
  assert(statSync(R+'assets/vendor/stride/lykos-moves.bin').size<240e3);assert(!existsSync(R+'assets/vendor/stride/StrideCore.js'));
  assert.match(readFileSync(R+'assets/vendor/stride/NOTICE','utf8'),/jakey[\s\S]*blendi[\s\S]*WITHOUT WARRANTY/);
  assert.match(readFileSync(R+'ATTRIBUTIONS.md','utf8'),/lykos-moves\.bin[\s\S]*vendor\/stride\/NOTICE/);
});
test('starts, turns and stops: planted feet, no jerk, and he answers at once',()=>{
  for(const keys of [['KeyW','AltLeft'],['KeyW'],['KeyW','ShiftLeft']])for(const turn of [1.57,-1.57,2.36,3.14]){
    start();go(.5);hold(...keys);const x=w.worldPos.z;go(2/60);assert(Math.abs(w.worldPos.z-x)>.003,'under way in two pictures');
    let r=go(1.6);assert(r.slide<.01);w.yaw+=turn;hold(...keys);const yaw=m.yaw;go(2/60);assert(Math.abs(m.yaw-yaw)>.008,'turning in two pictures');
    r=go(2); // he turns on the ball of the foot: hero-turns.test.mjs measures there
    assert(r.jolt<65,`${keys} ${turn}: ${r.jolt.toFixed(0)} m/s2`);
    const real=Math.atan2(w.velocity.x,w.velocity.z);assert(Math.abs(Math.atan2(Math.sin(real-w.yaw-Math.PI),Math.cos(real-w.yaw-Math.PI)))<.05,'goes where the key says');
    hold();r=go(1.2);assert.equal(r.names[0],keys[1]==='ShiftLeft'?r.names.find(n=>n.startsWith('stop run')):undefined);if(keys[1]==='ShiftLeft')assert(r.names.length);assert(r.slide<.01);assert(Math.hypot(w.velocity.x,w.velocity.z)<.02);
  }
});
test('left and right are the same move',()=>{
  const t=hero.moves.find(m=>m.name==='start run 90 0'),k=t.mirror(hero.body.pose);assert.equal(k.turn,-t.turn);assert.equal(k.mirror(hero.body.pose),t);
  assert.equal(k.d[4]&1,t.d[4]>>1&1);
});
test('down a flight at a jog no sole is in the stone and the hips do not hammer',()=>{
  for(const [rise,keys,most] of [[-.17,['KeyW'],65],[-.17,['KeyW','AltLeft'],35],[.17,['KeyW'],45],[.17,['KeyW','AltLeft'],35]]){
    const land=stairs(rise);start(land);go(.4,land);hold(...keys);const r=go(4,land);assert(Math.abs(w._feetY)>.8);assert(r.deep<.005,`${rise} ${keys}: ${(r.deep*100).toFixed(1)} cm in the tread`);assert(r.jolt<most,`${rise} ${keys}: ${r.jolt.toFixed(0)}`);assert(r.slide<.01);
  }
});
test('over a wall on the run: a hand on it, nothing through it, and on he runs',()=>{
  let x=-1440;
  for(const [high,keys,at] of [[.6,['KeyW','ShiftLeft'],1.1],[.75,['KeyW'],.9],[.95,['KeyW','AltLeft'],.85]]){
    x+=9;hero.world.addOBB({cx:x,cz:-1906,halfW:1.5,halfD:.2,rotY:0,minY:0,maxY:high,tag:'wall'});start(()=>0,x);hold(...keys);
    while(w.worldPos.z+1905.8>at)go(1/60);hero.leap();assert(hero.vault?.move,'a recorded vault');
    let bears=0,clear=9;const {pose}=hero.body;
    while(hero.vault){go(1/60);if(m.palms.some(h=>h.w>.8))bears++;const s=Math.sin(m.yaw),c=Math.cos(m.yaw);for(const n of ['Pelvis','L_Foot','R_Foot','L_Toe0','R_Toe0']){const p=pose.P(n),z=m.z+m.scale*(p.z*c-p.x*s);if(Math.abs(z+1906)<.2)clear=Math.min(clear,m.y+m.scale*p.y-high)}}
    assert(bears>12,'the hand bears him');assert(clear>.05,`${high}: ${(clear*100).toFixed(0)} cm clear`);const z=w.worldPos.z;go(1);assert(z-w.worldPos.z>1);
  }
});
