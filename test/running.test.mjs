// Running, and every way into it and out of it, on the real bodies. A change of
// gait may shake the trunk at most about one and a half times as much as the
// steady gait on either side of it, at whatever moment of the stride it begins.
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf,person,reader,angles,bearing} from './support/folk-rig.mjs';
import {go,slowing,GAIT} from '../src/living/folk-gait.js';
import {stepFeet} from '../src/living/folk-feet.js';
import {Cast} from '../src/living/cast.js';

const dt=1/60,KIND={man:{},boy:{age:'child',tall:.70},woman:{sex:'women',tall:.93}};
/** One person of the story from standing through plan: [[seconds, metres a second], …]. */
async function travel(look,plan,each){
  const S=await sexOf(look.sex??'men'),p=person(look,{act:'idle',was:'idle',walk:0}),r=reader(S),log=[];p.manner=undefined;p.speed=0;let t=0;
  for(const [seconds,pace] of plan)for(let n=Math.round(seconds/dt);n--;t+=dt){
    // As the crowd and the cast do it.
    if(p.mix>0&&!(p.run>0&&GAIT.test(p.act)))p.mix=Math.max(0,p.mix-dt/.45);if(p.act==='idle')p.time+=dt;let way;
    if(pace>0||GAIT.test(p.act)){way=go(p,pace,dt,S);if(!pace&&p.speed<.42&&GAIT.test(p.act)){p.was=p.act;p.wasTime=p.time;p.mix=1;p.act='idle';p.time=1}}
    else{p.speed=Math.max(0,p.speed-2.2*dt);way=p.speed*dt}
    p.z+=way;stepFeet(p,dt,S,()=>0);r.solve(p);const k=look.tall??1,u=r.dir('Spine2',[0,1,0]);
    log.push({t,trunk:r.joint('Spine2')[1]*k,lean:Math.atan2(u[2],u[1]),hips:r.joint('Pelvis')[1]*k,feet:['L_Foot','R_Foot'].map(b=>r.joint(b).map(v=>v*k)),down:p.feet.map(f=>f.down),run:p.run??0,speed:p.speed});each?.(S,p,r,t);
  }
  const n=log.length,smooth=q=>{const a=log.map(q);for(let r=0;r<2;r++){const b=a.slice();for(let i=1;i<n-1;i++)a[i]=(b[i-1]+2*b[i]+b[i+1])/4}return a},Y=smooth(l=>l.trunk),A=smooth(l=>l.lean);
  for(let i=1;i<n-1;i++)log[i].hard=[Math.abs(Y[i+1]-2*Y[i]+Y[i-1])/dt/dt,Math.abs(A[i+1]-2*A[i]+A[i-1])/dt/dt,Math.max(...[0,1].map(j=>Math.hypot(...[0,1,2].map(c=>(log[i+1].feet[j][c]-log[i-1].feet[j][c])/2/dt))))];
  return log;
}
const most=(log,a,b)=>[0,1,2].map(i=>Math.max(...log.filter(l=>l.hard&&l.t>=a&&l.t<b).map(l=>l.hard[i])));

for(const [name,look] of Object.entries(KIND))test(`${name}: into a run and out of it no harder than the gaits themselves`,async()=>{
  for(const [from,to] of [[1.25,4.1],[4.1,1.25]])for(const late of [0,.25,.6]){
    const at=3+late,log=await travel(look,[[at,from],[4,to]]),change=most(log,at-.1,at+2),before=most(log,at-1.2,at-.1),after=most(log,at+2.6,at+4);
    ['up and down','pitch','feet'].forEach((what,i)=>{const k=change[i]/Math.max(before[i],after[i]);assert.ok(k<1.65,`${from} to ${to} m/s at ${late}: ${what} ${k.toFixed(2)} times`)});
    assert.ok(log.at(-1).run===(to>2?1:0)&&Math.abs(log.at(-1).speed-to)<.05);
  }
});

test('a runner flies, lands under himself and does not slide',async()=>{
  for(const [name,look] of Object.entries(KIND)){
    const held=[null,null],lands=[];let slid=0,knee=0,low=[],high=[];
    const log=await travel(look,[[7,4.1]],(S,p,r,t)=>{
      if(t<3)return;const a=angles(r);knee=Math.max(knee,a.Lknee,a.Rknee);
      for(const s of ['L','R']){assert.ok(a[s+'hip']>-45&&a[s+'hip']<70&&a[s+'knee']<130&&a[s+'bend']>-1&&a[s+'ankle']>-56&&a[s+'ankle']<37&&a[s+'elbow']<120,`${name}: a joint out of range at ${t.toFixed(2)}`)}
      for(const k of [0,1]){if(!p.feet[k].down){held[k]=null;continue}const b=bearing(S,p,r,k);if(!held[k])lands.push([t,p.feet[k].z-p.z]);if(held[k]?.on!==b.on)held[k]=b;if(b.at[1]<held[k].at[1]+.008)slid=Math.max(slid,Math.hypot(b.at[0]-held[k].at[0],b.at[2]-held[k].at[2]))}
    });
    const steady=log.filter(l=>l.t>3),air=steady.filter(l=>!l.down[0]&&!l.down[1]);for(const l of steady)(l.down[0]||l.down[1]?low:high).push(l.hips);
    const tall=look.tall??1,rate=60*(lands.length-1)/(lands.at(-1)[0]-lands[0][0]),share=air.length/steady.length,mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
    assert.ok(share>.2&&share<.55,`${name}: in the air ${(share*100).toFixed(0)} % of the time`);assert.ok(mean(high)>mean(low)+.02*tall,`${name}: he is highest in the air`);
    assert.ok(rate>150&&rate<240,`${name}: ${rate.toFixed(0)} steps a minute`);assert.ok(knee>(look.sex?60:85),`${name}: the knee folds to ${knee.toFixed(0)}`);
    assert.ok(slid<.010,`${name}: slid ${(slid*1000).toFixed(1)} mm`);assert.ok(lands.every(([,z])=>z>.05*tall&&z<.36*tall),`${name}: feet land ${lands.map(l=>l[1].toFixed(2)).join()} ahead`);
  }
});

test('he may think better of it at any moment',async()=>{
  const steady=most(await travel({},[[7,4.1]]),3,6.9);
  for(const after of [.35,.6,.9]){const log=await travel({},[[2,1.25],[after,4.1],[3,1.25]]);const hard=most(log,2,4.6);assert.ok(hard[0]<1.5*steady[0]&&hard[1]<2*steady[1],`turned back after ${after} s: ${hard.map(v=>v.toFixed(1))}`)}
});

test('he slows down in time for the end of his way',()=>{
  for(const pace of [1.2,4]){let v=pace,rest=9;for(let i=0;i<2000&&rest>.05;i++){v+=Math.max(-3.2*dt,Math.min(2.7*dt,slowing(rest,pace)-v));rest-=v*dt}assert.ok(v<.6,`${pace}: still ${v.toFixed(2)} m/s at the end`)}
});

test('what is drawn on a recording does not pile up from frame to frame',async()=>{
  for(const sex of ['men','women']){const S=await sexOf(sex),W=S.texture.image.width*4,d=S.texture.image.data,fingers=S.rig.names.flatMap((n,i)=>/Finger/.test(n)?[i]:[]);
    for(const act of ['carry','shoulder','walkStaff','guard','lean','run']){const c=S.clips[act];let most=0;
      for(let f=0;f<c.frames;f++)for(const b of fingers){const o=(c.row+f)*W+12*b;let trace=0;for(const i of [0,1,2,4,5,6,8,9,10])trace+=d[o+i]*d[o+W+i];most=Math.max(most,Math.acos(Math.max(-1,Math.min(1,(trace-1)/2)))*57.3)}
      assert.ok(most<32,`${sex} ${act}: a finger turns ${most.toFixed(0)} degrees between two frames`)}
  }
});

test('whoever follows you keeps going past every mark on the way and stops with steps',async()=>{
  const S=await sexOf('men'),eye={x:0,y:1.6,z:2.6},folk={kin:{index:{},people:[]},sexes:{men:S,women:S},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.3,.2]}},part:key=>({key}),thing:(key,sex)=>({key,sex}),has:()=>true};
  const cast=new Cast({town:()=>({folk,life:{people:[],everyone:()=>[]}}),player:()=>eye});cast._face=()=>null;
  cast.place('mikon',{x:0,z:0});cast.update(dt);cast.follow('mikon',2.4);const p=cast.people.get('mikon').p;let was=[p.x,p.z],pace=0,seen=[],stand=0,run=0;
  for(let i=0;i<960;i++){
    const t=i*dt,v=t<5?1.3:t<9?4:0;eye.x+=Math.sin(t*.5)*.3*v*dt;eye.z+=v*dt;cast.update(dt);
    if(p.mix>0&&!(p.run>0&&GAIT.test(p.act)))p.mix=Math.max(0,p.mix-dt/.45);if(!GAIT.test(p.act))p.time+=dt;stepFeet(p,dt,S,()=>0);run=Math.max(run,p.run??0);
    const now=Math.hypot(p.x-was[0],p.z-was[1])/dt;assert.ok(Math.abs(now-pace)<.12,`${t.toFixed(2)} s: from ${pace.toFixed(2)} to ${now.toFixed(2)} m/s within one frame`);
    if(t>1&&t<9)seen.push(now);was=[p.x,p.z];pace=now;stand=GAIT.test(p.act)?0:stand+dt;
  }
  assert.ok(Math.min(...seen)>.3,'he never stands still on the way');assert.equal(run,1,'he runs to keep up');
  assert.ok(stand>2&&pace===0&&Math.hypot(p.x-eye.x,p.z-eye.z)<3.5,'he stands near you at the end');
});
