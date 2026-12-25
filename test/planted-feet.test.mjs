// The way people walk, measured on the real bodies: a foot that bears weight
// stays where it was put, on the flat, on a bend, on a slope and on stairs; no
// joint bends farther than a living one; hands stay on what they carry. A hoof
// goes back as fast as the animal goes forward.
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf,person,reader,angles,stroll,bearing,T} from './support/folk-rig.mjs';
import {stepFeet} from '../src/living/folk-feet.js';
import {GAIT,go,halt,graspOf,mannerOf,change,gaitOfFace} from '../src/living/folk-gait.js';
import {props} from '../src/living/folk-props.js';
import {load} from '../src/living/film-loads.js';
import {forearms} from '../src/living/limbs.js';
import {stride,hoof,kinds} from '../src/living/beasts.js';

const PEOPLE={
  citizen:[{dress:'himation'},{},1.02],slave:[{age:'youth'},{habit:{hurry:1}},1.6],woman:[{sex:'women',tall:.93},{},.98],
  elder:[{age:'elder',dress:'himation',tall:.96,stoop:.15},{},.72],child:[{age:'child',tall:.68},{},.9],
};
const GROUND={flat:()=>0,slope:(x,z)=>.22*z,down:(x,z)=>-.22*z,stairs:(x,z)=>.17*Math.max(0,Math.ceil((z-1.6)/.36)),descent:(x,z)=>-.17*Math.max(0,Math.ceil((z-1.6)/.36))};
// Degrees no healthy joint passes in walking or climbing.
const LIMIT={hip:[-45,100],knee:[0,145],bend:[-1,145],ankle:[-56,36],elbow:[0,120]};

for(const [name,[look,more,speed]] of Object.entries(PEOPLE))test(`${name}: feet that bear do not slide, joints stay in their range`,async()=>{
  const S=await sexOf(look.sex??'men');
  for(const [where,ground] of Object.entries(GROUND)){
    const held=[null,null],bones={};let most=0,steps=0,top=-9,low=9;
    stroll(S,person(look,more),{speed,ground,seconds:9,turn:t=>where==='flat'&&t>3&&t<5?.9:0},(p,r,i,t)=>{
      if(t<1.2)return;
      for(const k of [0,1]){
        if(!p.feet[k].down){held[k]=null;continue}
        const b=bearing(S,p,r,k);if(held[k]?.on!==b.on){steps+=!held[k];held[k]=b}
        if(b.at[1]>held[k].at[1]+.008)continue; // pushed off already
        most=Math.max(most,Math.hypot(b.at[0]-held[k].at[0],b.at[2]-held[k].at[2]));
      }
      const a=angles(r);
      for(const s of ['L','R']){
        for(const [j,[lo,hi]] of Object.entries(LIMIT))assert.ok(a[s+j]>=lo&&a[s+j]<=hi,`${where}: ${s} ${j} at ${a[s+j].toFixed(0)} degrees`);
        for(const b of ['thigh','shin','arm','fore']){bones[s+b]??=a[s+b];assert.ok(Math.abs(a[s+b]-bones[s+b])<.004,`${where}: ${s} ${b} changes its length`)}
      }
      assert.ok(Math.abs(a.head)<12,'he looks where he goes');
      if(where==='flat'){const h=r.joint('Head')[1];top=Math.max(top,h);low=Math.min(low,h)}
    });
    assert.ok(steps>6,`${where}: ${steps} steps`);assert.ok(most<(where==='stairs'?.03:.006),`${where}: slid ${(most*1000).toFixed(1)} mm`);
    if(where==='flat')assert.ok(top-low<.075,`the head bobs ${((top-low)*1000).toFixed(0)} mm`);
  }
});

test('nobody walks like his neighbour, and steps fit legs',async()=>{
  const seen=[];
  for(const [name,[look,more,speed]] of Object.entries(PEOPLE)){
    const S=await sexOf(look.sex??'men'),p=stroll(S,person(look,more),{speed,seconds:4},()=>{}),step=S.speed*S.clips.walk.seconds*p.look.tall*p.stride/2;
    const size=step/(1.8*p.look.tall);assert.ok(size>.23&&size<.47,`${name}: steps of ${step.toFixed(2)} m`);const rate=60*speed/step;assert.ok(rate>85&&rate<165,`${name}: ${rate.toFixed(0)} steps a minute`);seen.push(step/p.look.tall);
  }
  assert.ok(new Set(seen.map(v=>v.toFixed(2))).size>=4);
});

test('trade and mood show in the walk, and a change comes in between two steps without a jump',async()=>{
  const WAYS=[...['porter','country','sailor','archer','bench'].map(trade=>({trade})),...['glad','low','stern','tired','proud'].map(mood=>({mood})),{mood:'glad',trade:'porter'},{mood:'low',trade:'sailor'}];
  for(const sex of ['men','women']){
    const S=await sexOf(sex),p=person({sex}),JOINTS=['Pelvis','Head','L_Hand','R_Hand','L_Foot','R_Foot'],held=[null,null];let n=-1,plain=0,most=0,slid=0,trail=[];const swing=WAYS.map(()=>[9,-9]);
    stroll(S,p,{speed:1.05,seconds:8+WAYS.length*2.4},(p,r,i,t)=>{
      const k=Math.floor((t-8)/2.4),into=t-8-2.4*k;if(k>=0&&k!==n&&k<WAYS.length){n=k;change(p,mannerOf(p.look,{seed:7,...WAYS[k]}))}
      trail=[...trail.slice(-2),JOINTS.map(j=>{const q=r.joint(j);return [q[0],q[1],q[2]+p.z]})];
      // How suddenly any joint changes its speed, against his plain walk.
      if(trail.length===3&&t>1.2){const jolt=3600*Math.max(...JOINTS.map((_,j)=>Math.hypot(...[0,1,2].map(c=>trail[2][j][c]-2*trail[1][j][c]+trail[0][j][c]))));if(n<0)plain=Math.max(plain,jolt);else most=Math.max(most,jolt)}
      if(n>=0&&into>.8){const h=r.joint('L_Hand')[2]-r.joint('Pelvis')[2];swing[n][0]=Math.min(swing[n][0],h);swing[n][1]=Math.max(swing[n][1],h)}
      const a=angles(r);for(const s of ['L','R'])for(const [j,[lo,hi]] of Object.entries(LIMIT))assert.ok(a[s+j]>=lo&&a[s+j]<=hi,`${JSON.stringify(WAYS[n])}: ${s} ${j} at ${a[s+j].toFixed(0)} degrees`);
      for(const k of [0,1]){if(!p.feet[k].down||t<1.2){held[k]=null;continue}const b=bearing(S,p,r,k);if(held[k]?.on!==b.on)held[k]=b;if(b.at[1]>held[k].at[1]+.008)continue;slid=Math.max(slid,Math.hypot(b.at[0]-held[k].at[0],b.at[2]-held[k].at[2]))}
    });
    assert.ok(slid<.006,`${sex}: slid ${(slid*1000).toFixed(1)} mm`);assert.ok(most<plain*1.3,`${sex}: a joint jolts, ${most.toFixed(0)} against ${plain.toFixed(0)}`);
    const reach=i=>swing[i][1]-swing[i][0];assert.ok(reach(5)>reach(6)*1.5,'the glad swing their arms, the downcast do not');
  }
  assert.ok(gaitOfFace({worry:.95,smile:0}).low>.9&&gaitOfFace({smile:.62}).glad===1&&gaitOfFace({knit:.75}).stern===1);
});

test('hands stay on the jar, the sack and the stick, and the stick stands still',async()=>{
  const t=new T.Triangle(),v=new T.Vector3(),c=new T.Vector3();
  const off=(g,q)=>{const p=g.attributes.position,x=g.index?.array??[...Array(p.count).keys()];let best=9;v.set(...q);for(let i=0;i<x.length;i+=3){t.a.fromBufferAttribute(p,x[i]);t.b.fromBufferAttribute(p,x[i+1]);t.c.fromBufferAttribute(p,x[i+2]);t.closestPointToPoint(v,c);best=Math.min(best,c.distanceTo(v))}return best};
  for(const [sex,act,thing,most] of [['women','carry','head-hydria',.025],['women','carry','head-loaves',.02],['men','shoulder','sack',.03],['men','walkStaff','staff',.015]]){
    const S=await sexOf(sex),p=person({sex},{act,was:act}),g=thing.startsWith('head-')?load('head',thing.slice(5)):props[thing].make();p.grasp=graspOf([thing]);
    S.rig.relax();const palm=S.rig.hold('R').toArray();let worst=0,slip=0,from=null;
    stroll(S,p,{speed:.9,seconds:5},(p,r,i,t)=>{
      if(t<2||i%5)return;const h=r.joint('R_Hand',palm);let q;
      if(thing==='staff'){
        q=r.on(0,h);const tip=r.tool(0),z=p.z+tip[2]*p.look.tall*p.look.broad;
        if(tip[1]<.004){from??=z;slip=Math.max(slip,Math.abs(z-from))}else from=null;
      }else{const head=thing.startsWith('head-'),b=head?'Head':'Spine2',at=head?[0,.188,.022]:props[thing].at;q=r.on(b,h).map((x,k)=>x-r.rest(b)[k]-at[k])}
      worst=Math.max(worst,off(g,q));
    });
    assert.ok(worst<most,`${thing}: the palm is ${(worst*1000).toFixed(0)} mm off`);assert.ok(slip<.005,`the stick slides ${(slip*1000).toFixed(1)} mm`);
  }
});

test('from standing to walking and back nothing jumps',async()=>{
  const S=await sexOf('men'),p=person({},{act:'stand',was:'stand',walk:0}),r=reader(S),dt=1/60;let was=null,speed=0,most=0;
  const set=act=>{p.was=p.act;p.wasTime=p.time;p.act=act;p.mix=1;if(act==='walk')p.time=.1};
  for(let i=0;i<420;i++){
    if(i===60)set('walk');if(i===280)set('standR');
    const goes=p.act==='walk',v=i<60?0:goes?Math.min(1,(i-60)/50):Math.max(0,1-(i-280)/20);p.z+=v*dt;p.mix=Math.max(0,p.mix-dt/.5);
    if(goes){p.time=(p.time+v*dt/S.speed)%S.clips.walk.seconds;p.stride=1;p.phase=p.time/S.clips.walk.seconds}else p.time+=dt;
    stepFeet(p,dt,S,()=>0);r.solve(p);
    const now=['Pelvis','Head','L_Hand','R_Hand','L_Foot','R_Foot','L_Calf','R_Calf'].map(k=>{const q=r.joint(k);return [q[0],q[1],q[2]+p.z]});
    if(was)now.forEach((q,k)=>{speed=Math.hypot(q[0]-was[k][0],q[1]-was[k][1],q[2]-was[k][2])/dt;most=Math.max(most,speed)});was=now;
  }
  assert.ok(most<6.5,`a joint moves at ${most.toFixed(1)} m/s`);
});

test('whoever stops comes to rest over one foot and closes up with the other',async()=>{
  const dt=1/60;let extra=0,n=0;
  for(const [name,[look,more,speed]] of Object.entries(PEOPLE))for(let k=0;k<8;k++){
    const S=await sexOf(look.sex??'men'),p=person(look,{...more,act:'idle',was:'idle',walk:0,speed:0}),at=2.6+k*.14,far=[-9,-9],where=`${name}, stopped after ${at.toFixed(2)} s`;let steps=0,still=NaN,v=0,held=[null,null];
    const act=a=>{p.was=p.act;p.wasTime=p.time;p.mix=1;p.act=a;p.time=1};
    for(let t=0;t<at+2.6;t+=dt){
      p.mix=Math.max(0,p.mix-dt/.45);if(!GAIT.test(p.act))p.time+=dt;
      if(t<at||GAIT.test(p.act)){p.z+=go(p,t<at?speed:0,dt,S);if(t>=at&&p.speed<.42)act('idle')}else p.z+=(p.speed=halt(p,dt,2.2))*dt;
      const modes=p.feet?.map(f=>f.mode);stepFeet(p,dt,S,()=>0);
      if(t>at){
        assert.ok(v-p.speed<.09,`${where}: ${((v-p.speed)/dt).toFixed(1)} m/s² is a jerk`);if(!(p.speed>0)&&!(still<t))still=t;
        p.feet.forEach((f,i)=>{
          far[i]=Math.max(far[i],f.z);assert.ok(far[i]-f.z<.12,`${where}: a foot goes back ${((far[i]-f.z)*100).toFixed(0)} cm`);
          if(!f.mode){held[i]??=f.z;assert.ok(Math.abs(f.z-held[i])<.002,`${where}: a foot slides`)}else held[i]=null;
          if(modes[i]&&!f.mode&&still<t)steps++;
        });
      }
      v=p.speed;
    }
    assert.ok(still-at<1.4&&steps<3&&p.feet.every(f=>!f.mode),`${where}: ${steps} steps after he stands`);extra+=steps;n++;
  }
  assert.ok(extra/n<1.4,`${(extra/n).toFixed(1)} steps after standing`);
});

test('the skin of a forearm turns in a solved pose as it does in the tables',async()=>{
  for(const sex of ['men','women']){
    const S=await sexOf(sex),{texture}=S,t=forearms({texture,width:texture.image.width,rows:texture.image.height},S.rig).texture.image,r=reader(S),at=12*S.rig.columns;let most=0;
    for(const act of ['talk','hammer','show','sit','clasp'])if(S.clips[act]){const c=S.clips[act];for(let f=0;f<c.frames;f+=9){
      S.body.solve(person({sex},{act,was:act,time:(f+1e-6)/c.frames*c.seconds,walk:0,planted:false}),r.out,0,0);
      for(let i=0;i<48;i++)most=Math.max(most,Math.abs(r.out[at+i]-t.data[4*t.width*(c.row+f)+at+i]));
    }}
    assert.ok(most<1e-3,`${sex}: ${(most*1000).toFixed(1)} mm off`);
  }
});

test('hooves keep pace with the ground',()=>{
  for(const [id,k] of Object.entries(kinds)){
    if(k.rest)continue;
    const step=stride({k,size:k.size});
    for(let n=0;n<4;n++){
      let was=null,on=0;
      for(let i=0;i<=400;i++){const d=i/400*step,h=hoof(k,n,d/step),z=h.z*k.size+d;if(h.lift===0){if(was!==null)assert.ok(Math.abs(z-was)<1e-6,id+' slides');was=z;on++}else was=null}
      assert.ok(on>200,id+' stands on each foot most of the time');
    }
  }
});

test('the arm under a mantle keeps to the pose its cloth was woven on, and the hand that speaks comes up in front of him',async()=>{
  const S=await sexOf('men');let far=0,out=-9;
  stroll(S,person({dress:'himation'},{}),{speed:1.02,seconds:5},(p,r,i,t)=>{
    if(t<1.2)return;const hand=()=>r.on('Spine2',r.joint('L_Hand')),a=hand();S.body.solve(p,r.out,0,0);const b=hand();
    far=Math.max(far,Math.hypot(...a.map((v,k)=>v-b[k])));out=Math.max(out,a[0]-b[0]);
  });
  assert.ok(far<.075,`the wrapped hand is ${(100*far).toFixed(1)} cm from where its cloth expects it`);assert.ok(out<.004,`${(100*out).toFixed(1)} cm outward`);
  for(const high of [0,1])stroll(S,person({dress:'himation'},{hand:1,say:1,high,beat:0}),{speed:1.02,seconds:6},(p,r,i,t)=>{
    p.beat+=1/60;if(t<1.2)return;const h=r.joint('R_Hand'),a=angles(r);
    assert.ok(h[1]>(high?1.2:.95)&&h[2]>.2,`hand at ${h.map(v=>v.toFixed(2))}`);assert.ok(a.Relbow<LIMIT.elbow[1],`elbow ${a.Relbow.toFixed(0)}`);
  });
});

test('who squats has the balls of both feet on the ground, on a slope too (B185)',async()=>{
  const {lowest}=await import('../src/living/folk-life.js');
  for(const sex of ['men','women']){
    const S=await sexOf(sex),r=reader(S),p=person({sex},{act:'squat',was:'squat',walk:0});p.planted=false;p.act=p.was='squat';r.solve(p);
    for(const k of ['L_Toe0','R_Toe0']){const y=r.joint(k)[1];assert.ok(Math.abs(y)<.02,`${sex}: ${k} ${(y*100).toFixed(1)} cm off the ground`)}
    for(let yaw=0;yaw<6.3;yaw+=.8){
      p.yaw=yaw;const slope=(x,z)=>.18*x+.05*z,y=lowest(p,slope);
      for(const k of ['L_Toe0','R_Toe0']){const [a,b,d]=r.joint(k),X=Math.cos(yaw)*a+Math.sin(yaw)*d,Z=Math.cos(yaw)*d-Math.sin(yaw)*a;assert.ok(y+b-slope(X,Z)<.025,`${sex}: a foot in the air by ${((y+b-slope(X,Z))*100).toFixed(1)} cm`)}
    }
  }
});
