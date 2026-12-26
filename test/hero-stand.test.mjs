// What hero-stand.js, hero-perform.js and hero-gestures.js promise: he stands on one leg and changes it, he breathes,
// his hands arrive where they are sent, nothing jumps, and his feet stay where they stand.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {Stand} from '../src/game/hero-stand.js';
import {gestures,HABITS,aimAt} from '../src/game/hero-gestures.js';
import {pinched} from '../src/game/hero-props.js';

const {motion:m}=await dressed();Stand.on(m,{seed:7});const {pose}=m,D=180/Math.PI,V=()=>new T.Vector3();
const s={x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]};
const place=()=>{m.gesture=null;m.goal=null;m.talking=0;m.place(0,0,0,0,()=>0)};
const tick=(more)=>{m.update(1/60,{...s,...more});m.stand.after(pose,1/60)};
const hipLine=()=>{const l=pose.P('L_Thigh'),r=pose.P('R_Thigh');return Math.atan2(l.y-r.y,Math.hypot(l.x-r.x,l.z-r.z))*D};
const shoulders=()=>{const l=pose.P('L_UpperArm'),r=pose.P('R_UpperArm');return Math.atan2(l.y-r.y,Math.hypot(l.x-r.x,l.z-r.z))*D};

test('he stands on one leg, the hip over it high and the shoulder low, and changes it now and then',()=>{
  place();let one=0,against=0,n=0,changes=0,side=0;
  for(let i=0;i<60*90;i++){tick();if(i<180)continue;n++;const h=hipLine();if(Math.abs(h)>3.5){one++;if(shoulders()*h<0)against++;if(side&&Math.sign(h)!==side)changes++;side=Math.sign(h)}}
  assert(one/n>.72,`on one leg ${(100*one/n).toFixed()} % of the time`);assert(against/one>.9,`shoulders against the hips ${(100*against/one).toFixed()} %`);assert(changes>=4&&changes<=14,`${changes} changes in 90 s`);
});
test('no second of standing is a frozen picture, and none jumps',()=>{
  place();for(let i=0;i<240;i++)tick();let was=pose.list.map(b=>b.q.clone()),still=0,sec=0,top=0,where='';
  for(let i=1;i<60*40;i++){tick();let a=0;pose.list.forEach((b,k)=>{const d=2*Math.acos(Math.min(1,Math.abs(b.q.dot(was[k]))))*D;if(d>top){top=d;where=b.name??k}a+=d;was[k].copy(b.q)});sec+=a;if(i%60===0){if(sec<4)still++;sec=0}}
  assert.equal(still,0);assert(top<6,`${where} turns ${top.toFixed(1)} degrees in one picture`);
});
test('the feet do not slide while he shifts his weight',()=>{
  place();let worst=0;const was=[V(),V()],now=V();
  for(let i=0;i<60*60;i++){tick();m.feet.forEach((f,k)=>{now.copy(pose.P(f.side+'_Toe0'));m.toWorld(now.x,now.z,now);if(i&&f.mode==='lock'&&f.held)worst=Math.max(worst,Math.hypot(now.x-was[k].x,now.z-was[k].z));f.held=f.mode==='lock';was[k].copy(now)})}
  assert(worst<.006,`a standing foot moves ${(100*worst).toFixed(2)} cm in one picture`);
});
test('no hand jumps between two pictures in any gesture',()=>{
  const p=V(),a=V();
  for(const [name,g] of Object.entries(gestures)){
    place();for(let i=0;i<200;i++)tick();const was={};
    for(let i=0;i<=g.time*60+20;i++){
      const t=i/60,u=Math.min(1,t/g.time),w=T.MathUtils.smoothstep(t,0,.28)*(1-T.MathUtils.smoothstep(t,g.time-.35,g.time));m.gesture=t<g.time?(P,dt,mm)=>g.draw(P,u,w,mm??m,dt):null;tick();
      for(const side of ['L','R']){p.copy(pose.P(side+'_Hand'));if(was[side]){const d=p.distanceTo(a.copy(was[side]));assert(d<(name==='throw'?.24:.09),`${name} ${t.toFixed(2)}: the ${side} hand moves ${(100*d).toFixed(1)} cm in one picture`)}was[side]=(was[side]??V()).copy(p)}
    }
  }
});
test('he picks things up from the ground, and takes, gives and knocks where the thing is',()=>{
  const p=V();
  for(const [name,at,near] of [['pickup',[-.10,.035,.40],.02],['take',[-.10,.80,.46],.02],['give',[-.05,1.10,.55],.03],['knock',[-.06,1.42,.46],.05],['greet',null,0]]){
    if(!at||!gestures[name])continue;const g=gestures[name];place();for(let i=0;i<200;i++)tick();aimAt(m,m.toWorld(at[0],at[2],V()).setY(at[1]*m.scale));let best=9;
    for(let i=0;i<=g.time*60;i++){const t=i/60,u=Math.min(1,t/g.time),w=T.MathUtils.smoothstep(t,0,.28)*(1-T.MathUtils.smoothstep(t,g.time-.35,g.time));m.gesture=(P,dt,mm)=>g.draw(P,u,w,mm??m,dt);tick();
      // What he picks up lies between finger and thumb, not in the palm: that is what has to come to the place.
      if(/pickup|take/.test(name))pinched(pose,'R','bit',p);else pose.hold('R',p);best=Math.min(best,Math.hypot(p.x-at[0],p.y-at[1],p.z-at[2]))}
    assert(best<near,`${name}: the hand stays ${(100*best).toFixed(1)} cm away`);
  }
});
test('he has habits enough for a minute without one of them twice',()=>{assert(HABITS.length>=12,HABITS.join(' '));for(const n of HABITS)assert(gestures[n],n)});
test('turned round while a foot is still to be set down, he goes on, and nothing breaks',()=>{
  // Both feet were busy, so the one that was to be set down waits; his weight is over already; and then the turn takes his places away.
  const S=m.stand;place();for(let i=0;i<60*40&&!(S.turnover&&S.spots);i++)tick();assert(S.turnover,'he never changed his leg');
  S.side.x=.9*S.carry;S.spots=null;S.quiet=0;for(let i=0;i<30;i++)tick();assert(!S.turnover||S.spots);
});
test('the staff never stands by itself: a hand has it, or it lies against his arm, whatever he does while he stands',async()=>{
  const {Vector3,Line3}=await import('three'),{HIGH}=await import('../src/game/hero-staff.js'),{gestures}=await import('../src/game/hero-gestures.js'),{climbLab}=await import('./support/climb-lab.mjs');
  const {w,hero,place}=await climbLab(),m=hero.motion,p=m.pose,line=new Line3(),c=new Vector3(),h=new Vector3(),bad=[];let tilt=0;const to=P=>{line.closestPointToPoint(P,true,c);return c.distanceTo(P)};
  const arm=()=>{let d=9;for(const [a,b] of [['L_UpperArm','L_Forearm'],['L_Forearm','L_Hand']])for(let k=0;k<=16;k++)d=Math.min(d,to(h.copy(p.P(a)).lerp(p.P(b),k/16)));return d};
  for(const mantle of [null,'m-madder']){
    await hero.body.dress({feet:'f-laced',hand:'s-staff',mantle});const staff=hero.body.parts.staff.userData.staff,say=n=>n+(mantle?' in the mantle':'');
    /** The longest time that nobody has it, in seconds, and how near to his bones the wood is while it leans there. */
    const see=sec=>{let alone=0,most=0,deep=9;for(let i=0;i<sec*60;i++){w.update(1/60);h.copy(p.P('Neck')).sub(p.P('Pelvis'));tilt=Math.max(tilt,57.3*Math.abs(Math.atan2(h.x,h.y)));if(staff.mode==='back'){alone=0;continue}staff.at(0,line.start);staff.at(HIGH,line.end);const held=Math.min(to(p.hold('L',h)),to(p.hold('R',h)))<.04,a=arm(),leans=staff.mode==='lean'&&a<.065;alone=held||leans?0:alone+1/60;most=Math.max(most,alone);if(staff.arm===0&&staff.mode==='lean')deep=Math.min(deep,a)}return [most,deep]};
    // Things done with both hands lean it on his arm; the way there and back is all that it may be alone for.
    for(const n of ['eat','drink','pay','give','dust','talk','listen','staff']){hero.gesture=m.gesture=null;place();see(1.5);assert(hero.play(n),n);tilt=0;const [t,d]=see(gestures[n].time+.8);if(tilt>9)bad.push(`${say(n)}: it draws him ${tilt.toFixed(0)} degrees over`);if(t>.36)bad.push(`${say(n)}: nobody has it for ${t.toFixed(2)} s`);if(d<.045)bad.push(`${say(n)}: it goes ${(100*(.054-d)).toFixed(1)} cm into his arm`)}
    // Left alone for four minutes he never lets go of it.
    hero.gesture=m.gesture=null;place();see(1);const did=new Set(),play=hero.play;hero.play=n=>{did.add(n);return play.call(hero,n)};let off=0;for(let i=0;i<240*60;i++){w.update(1/60);staff.at(0,line.start);staff.at(HIGH,line.end);if(staff.mode!=='walk'||to(p.hold('L',h))>.03)off++}hero.play=play;
    if(off)bad.push(`${say('left alone')} his left hand is off it for ${(off/60).toFixed(1)} s (${[...did].join(' ')})`);assert(did.size>5,'he does something: '+[...did]);
  }
  assert.equal(bad.length,0,bad.join(', '));
});
// The lead saw him say a line behind his own hand. The habits asked only whether the recording of a talk ran, not whether he was saying something.
test('while he says something no hand is at his face: none goes up, and one that is there goes down',async()=>{
  const {rig}=await import('./support/hero-rig.mjs').then(async r=>({rig:await r.dressed()})),{motion:m,body}=rig,st=Stand.on(m,{seed:3});let says=0,played=[];
  const hero={walker:{_isGrounded:true},body:{face:{act:{get speaking(){return says}}}},talks:[],play(n){played.push(n);this.gesture={t:0,time:gestures[n].time};return gestures[n].time}};
  st.hero=hero;st.quiet=9;m.talking=0;void body;const wait=s=>{for(let t=0;t<s;t+=.1){st.quiet=9;st._alone(.1,true)}};
  says=2;st.next=0;wait(20);assert.equal(played.length,0,'he began '+played.join(' ')+' while he spoke');
  says=0;wait(12);assert.equal(played.length,1);const g=hero.gesture;assert.ok(HABITS.includes(g.name),g.name);
  for(const [name,down] of [['shade',true],['brow',true],['nape',true],['belt',false]]){Object.assign(g,{name,t:1.5,ends:undefined});says=2;st._alone(.1,true);assert.equal(g.ends!==undefined,down,name);if(down)assert.ok(g.ends<=2.11,name+' is away from him in six tenths of a second')}
});
// Up and down it goes outside his cheek: before his face there is never more of it than the edge over his brow.
test('the hand that shades his eyes never passes before eyes or mouth',()=>{
  for(const [n,H] of [['shade','R'],['shadeL','L']]){place();for(let i=0;i<30;i++)tick();const g=gestures[n],T_=g.time,near=[],head=pose.list[pose.at.Head],p=V(),k=new T.Quaternion();
    for(let i=0;i<T_*60;i++){const t=i/60,w=Math.min(1,t/.28,(T_-t)/.35);m.gesture=q=>g.draw(q,t/T_,w,m);tick();
      k.copy(head.Q).multiply(new T.Quaternion().copy(head.Q0).invert()).invert();for(const j of [H+'_Hand',H+'_Middle2',H+'_Index2']){if(!(j in pose.at))continue;p.copy(pose.P(j)).sub(pose.P('Head')).applyQuaternion(k).add(head.P0);if(p.z>.05&&Math.abs(p.x)<.055&&p.y>1.55&&p.y<1.69)near.push(j+' at '+t.toFixed(2))}}
    m.gesture=null;assert.equal(near.length,0,n+': '+near.slice(0,4))}
});
