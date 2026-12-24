// The walks of the townspeople, measured on the real bodies: what age, build, load, mood and trade do to steps and trunk (the sources stand in
// src/living/folk-gait.js), the skip of a child, getting up from a seat, and a minute of the town in which all of it happens without a jerk.
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf,person,stroll,bearing,reader} from './support/folk-rig.mjs';
import {skipRate} from '../src/living/folk-gait.js';
import {RISE} from '../src/living/folk-clips.js';
import {createTownLife,streetNet} from '../src/living/folk-life.js';

const deg=180/Math.PI,range=a=>Math.max(...a)-Math.min(...a),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
/** Four seconds of his walk in figures: metres, degrees, shares of the time. */
async function measure(look,{speed=1,act='walk',...habit}={}){
  const S=await sexOf(look.sex??'men'),p=person(look,{act,was:act,habit}),land=[],tip=[],lean=[],head=[],chest=[],nod=[];let down=[1,1],both=0,none=0,n=0,wide=[];
  stroll(S,p,{speed,seconds:8},(p,r,i,t)=>{
    if(t<3)return;const k=p.look.tall*p.look.broad,[a,b]=p.feet,on=[+(a.mode!==1),+(b.mode!==1)];n++;both+=on[0]&&on[1];none+=!on[0]&&!on[1];
    for(const i of [0,1])if(on[i]&&!down[i]){land.push([i,t]);wide.push(Math.abs((a.x-b.x)*Math.cos(p.yaw)-(a.z-b.z)*Math.sin(p.yaw)))}down=on;
    const q=j=>r.joint(j),H=[q('L_Thigh'),q('R_Thigh')],P=q('Pelvis'),C=q('Neck');tip.push(Math.atan2(H[0][1]-H[1][1],H[0][0]-H[1][0])*deg);
    lean.push(Math.atan2(C[2]-P[2],C[1]-P[1])*deg);head.push(q('Head')[0]*k);nod.push(q('Head')[1]*k);const f=r.dir('Spine2',[1,0,0]);chest.push(Math.asin(f[1])*deg);
  });
  const gaps=land.slice(1).map((l,i)=>[land[i][0],l[1]-land[i][1]]),every=mean(gaps.map(g=>g[1]));
  return {p,step:speed*every,rate:60/every,both:both/n,none:none/n,wide:mean(wide),tip:range(tip),lean:mean(lean),sway:range(head),chest:range(chest),bob:range(nod),odd:mean(gaps.filter(g=>!g[0]).map(g=>g[1]))/mean(gaps.filter(g=>g[0]).map(g=>g[1]))};
}

test('age, build, load, mood and trade each have a walk of their own',async()=>{
  const plain=await measure({}),old=await measure({age:'elder',tall:.97,stoop:.12},{speed:.72}),same=await measure({},{speed:.72}),stout=await measure({broad:1.15}),slim=await measure({broad:1});
  assert.ok(old.step<same.step*.88,`the old man's step: ${old.step.toFixed(2)} against ${same.step.toFixed(2)}`);assert.ok(old.tip<same.tip*.75,'his hips are quiet');assert.ok(old.lean>same.lean+4,'he is bent');
  assert.ok(stout.wide>slim.wide+.045,`the stout man's feet: ${stout.wide.toFixed(3)} against ${slim.wide.toFixed(3)}`);assert.ok(stout.both>slim.both+.02,'longer on both feet');assert.ok(stout.chest>slim.chest*1.4,'the trunk goes over each leg');
  const tired=await measure({},{speed:1,mood:'tired'}),glad=await measure({},{speed:1,mood:'glad'});assert.ok(tired.lean>glad.lean+3&&tired.step<glad.step*.92&&tired.bob<glad.bob*.95,'tired and glad differ');
  const woman=await measure({sex:'women'}),jar=await measure({sex:'women'},{act:'carry',load:'head'});
  assert.ok(jar.chest<1.2&&jar.sway<.03&&jar.bob<.05,`below the jar the head goes ${(100*jar.sway).toFixed(1)} cm to the sides, ${(100*jar.bob).toFixed(1)} up and down`);assert.ok(jar.tip>woman.tip*.8,'the hips go on under it');assert.ok(jar.step<woman.step);
  const pole=await measure({},{speed:1.05,act:'shoulderPole',load:'yoke'});assert.ok(pole.rate>112&&pole.rate<132,`two steps a second under the pole, not ${pole.rate.toFixed(0)} a minute`);
  const rite=await measure({dress:'himation'},{speed:.62,trade:'rite'});assert.ok(rite.rate<100&&rite.both>.17&&rite.chest<plain.chest*1.05,'slow and quiet before the god');
  const child=await measure({age:'child',tall:.68},{speed:.95});assert.ok(child.rate>135&&child.rate<165,`${child.rate.toFixed(0)} steps of a child a minute`);
});

test('nobody limps who has no reason to, and no picture of a stride is there twice',async()=>{
  for(const sex of ['men','women']){
    const m=await measure({sex});assert.ok(Math.abs(m.odd-1)<.04,`${sex}: one step takes ${m.odd.toFixed(2)} times the other`);
    const S=await sexOf(sex),W=S.width*4,data=S.texture.image.data;
    for(const act of ['walk','carry','shoulder','shoulderPole'])if(S.clips[act]){const c=S.clips[act];
      for(let f=0;f<c.frames;f++){let d=0;const a=(c.row+f)*W;for(let i=0;i<W;i++)d=Math.max(d,Math.abs(data[a+i]-data[a+W+i]));assert.ok(d>.004,`${sex} ${act}: the body stands still at picture ${f}`)}}
  }
});

test('a skip is a step and a hop on each foot, and no foot slides',async()=>{
  const S=await sexOf('men'),p=person({age:'child',tall:.68},{act:'skip',was:'skip',habit:{mood:'glad'}}),held=[null,null],lands=[0,0];let down=[1,1],slid=0,air=0,n=0;
  stroll(S,p,{speed:1.4,seconds:8},(p,r,i,t)=>{
    if(t<2)return;n++;const on=p.feet.map(f=>+(f.mode!==1));air+=!on[0]&&!on[1];for(const k of [0,1]){lands[k]+=on[k]&&!down[k];
      if(p.feet[k].mode){held[k]=null;continue}const b=bearing(S,p,r,k);if(held[k]?.on!==b.on)held[k]=b;if(b.at[1]>held[k].at[1]+.008)continue;slid=Math.max(slid,Math.hypot(b.at[0]-held[k].at[0],b.at[2]-held[k].at[2]))}
    down=on;
  });
  const strides=6*skipRate(.68);for(const k of [0,1])assert.ok(Math.abs(lands[k]/strides-2)<.35,`${(lands[k]/strides).toFixed(2)} landings of one foot in a stride`);
  assert.ok(air/n>.15&&air/n<.45,`in the air for ${(100*air/n).toFixed(0)} per cent`);assert.ok(slid<.006,`slid ${(slid*1000).toFixed(1)} mm`);
});

test('getting up begins on the seat, ends in the standing body, and the feet stay once they are under him',async()=>{
  for(const sex of ['men','women']){
    const S=await sexOf(sex),r=reader(S),J=['Pelvis','Head','L_Hand','R_Hand','L_Foot','R_Foot'],pose=(act,time)=>{r.solve(person({sex},{act,was:act,time,planted:false}));return J.map(j=>r.joint(j))};
    const c=S.clips.rise,first=pose('sitRise',0),sit=pose('sit',0),last=pose('rise',c.seconds-1e-4),up=pose('idle',0);assert.equal(c.loop,false);
    J.forEach((j,i)=>{assert.ok(Math.hypot(...[0,1,2].map(k=>first[i][k]-sit[i][k]))<.012,`${sex}: ${j} leaves the seat with a jump`);assert.ok(Math.hypot(last[i][0]-up[i][0],last[i][1]-up[i][1],last[i][2]-RISE.ahead-up[i][2])<.012,`${sex}: ${j} arrives with a jump`)});
    const feet=[];for(let u=.30;u<1;u+=.02)feet.push(pose('rise',u*c.seconds));for(const i of [4,5])assert.ok(range(feet.map(f=>f[i][0]))<.012&&range(feet.map(f=>f[i][2]))<.012,`${sex}: a foot slides`);
    // The head goes forward over the feet before the hips go up.
    const mid=pose('rise',.38*c.seconds);assert.ok(mid[1][2]>mid[4][2]-.06&&mid[0][1]<sit[0][1]+.12,'the trunk goes over the feet first');
  }
});

test('in a minute of the town children skip, friends halt to talk, some get up and sit down, and nothing jerks',async()=>{
  const men=await sexOf('men'),women=await sexOf('women'),sexes={men,women},folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes,part:n=>({n}),thing:n=>({n})};
  const seats=[0,1,2,3,4,5].map(i=>({x:9,z:-9+3*i,when:'rest',sure:true,people:[{x:9,z:-9+3*i,yaw:-1.57,act:'sit',sit:true,who:{sex:i%2?'women':'men'}}]})),eye={x:7,y:1.65,z:-16};
  const life=createTownLife(folk,{net:streetNet([{pts:[[0,-70],[0,70]],width:9,weight:1.3},{pts:[[-70,20],[70,20]],width:7}]),posts:seats,collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0})},ground:()=>0,hour:()=>10,player:()=>eye,camera:()=>({x:0,z:1}),throng:2.5,seed:3});
  const R={men:reader(men),women:reader(women)},past=new Map(),J=['Pelvis','Head'],seen={skip:0,halt:0,up:0,down:0},dt=1/60;let worst=[0],yoke=0,stout=0;
  for(let i=0;i<5400;i++){
    life.update(dt);if(i<60)continue;
    // Few children come by in a minute and a half, so now and then somebody who walks alone near by is made one.
    if(i%900===60){const p=life.people.find(p=>p.walker&&!p.with&&!p.mates&&p.gait==='walk'&&!p.things.length&&Math.hypot(p.x-eye.x,p.z-eye.z)<22);if(p)Object.assign(p,{look:{...p.look,age:'child',tall:.68,broad:.98},merry:true,spell:1,skipping:false,free:.95,grown:i})}
    for(const p of life.people){
      const q=past.get(p)??{};if(p.act==='skip'&&!q.skip)seen.skip++;if(p.lull>0&&!q.lull)seen.halt++;if(p.up?.at===1&&q.up===0)seen.up++;if(!p.up&&q.up===3)seen.down++;yoke+=p.gait==='shoulderPole'&&!q.id;stout+=p.look.broad>1.11&&!q.id;
      const s={id:1,skip:p.act==='skip',lull:p.lull>0,up:p.up?.at};past.set(p,s);if(i-(p.grown??-99)<60||Math.hypot(p.x-eye.x,p.z-eye.z)>20||p.mount||(i+p.id)%4>2&&!p.up&&p.act!=='skip'&&p.was!=='skip')continue;
      const r=R[p.look.sex];r.solve(p);const w=p.look.tall*p.look.broad,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);s.i=i;s.now=J.map(j=>{const a=r.joint(j);return [p.x+(a[0]*cs+a[2]*sn)*w,p.y+a[1]*p.look.tall,p.z+(a[2]*cs-a[0]*sn)*w]});s.before=q.i===i-1?q.now:null;
      if(s.before&&q.before)s.now.forEach((c,j)=>{const v=3600*Math.hypot(...[0,1,2].map(k=>c[k]-2*s.before[j][k]+q.before[j][k]));if(v>worst[0])worst=[v,J[j],p.was+'>'+p.act,p.mix.toFixed(2),p.time.toFixed(2),p.speed?.toFixed(2),JSON.stringify(p.up??null),p.look.age]});
    }
  }
  assert.ok(seen.skip>=2&&seen.halt>=2&&seen.up>=3&&seen.down>=2,JSON.stringify(seen));assert.ok(yoke>=1&&stout>=1,`${yoke} poles, ${stout} stout`);assert.ok(worst[0]<62,'a jerk of '+worst.join(' '));
});
