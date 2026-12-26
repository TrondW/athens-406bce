// His bedroom: to bed, up in the morning, and out. One lens that stands still, he in the
// picture all the time, and back to the usual lens without a jerk (B120). And whoever is set
// down somewhere never has his face to a wall (B116).
import test from 'node:test';
import assert from 'node:assert/strict';
import {houseLab} from './support/house-lab.mjs';
import {homeAt,HOME} from '../src/world/home-site.js';
import {ballCast,inStone} from '../src/game/hero-camera.js';
import {inPicture} from '../src/game/hero-talk.js';
import {bedside,home} from '../src/life/home/index.js';

const lab=await houseLab(),{rig,plot,world}=lab,{walker:w,hero,engine}=rig,step=1/60;
const lens=()=>{const c=engine.camera.position,[x,z]=engine.floatingOrigin.worldToLocalXZ(0,0);return [c.x-x,c.y,c.z-z]};
/** Everything from the evening to the door. couch: has he a bed, or a mat? */
function night(stage,couch,{morning=false,reduced=false,aspect=16/9}={}){
  plot.stage=stage;rig.up('KeyW');hero.locks.clear();w.reducedMotion=reduced;engine.camera.aspect=aspect;const b=bedside(stage,couch);
  w.enterAt(...(morning?b.stand:homeAt(5.6,-6.95)),HOME.yaw-Math.PI/2,-.1);w.setThirdPerson(true);if(!morning)for(let i=0;i<60;i++)w.update(step);
  const rows=[];let page=null,t=0,gone=null;const go=s=>{for(const end=t+s;t<end;t+=step){w.update(step);hero.body.root.updateMatrixWorld(true);const m=hero.motion,p=hero.body.pose,H=p.P('Head').clone().applyMatrix4(hero.body.root.matrixWorld),[ox,oz]=engine.floatingOrigin.worldToLocalXZ(0,0),q=lens(),l=w.lookDir;
    rows.push({t,q,l:[l.x,l.y,l.z],k:hero.bed?.k.x??0,state:hero.bed?.state??'',head:[H.x-ox,H.y,H.z-oz],stone:inStone(world,q,.05),keep:hero.body.keep.value,o:{x:q[0],y:q[1],z:q[2],dx:l.x,dy:l.y,dz:l.z,fov:engine.camera.fov},hip:p.P('Pelvis').y+m.y-HOME.level,neck:p.P('Head').y-p.P('Pelvis').y,shut:m.shut??0,bag:m.jolt.laid.took>0&&m.jolt.laid.u>0})}};
  const ok=hero.rest(b,{seated:morning,then:morning?null:()=>{page=t;hero.locks.add('page')}});assert.ok(ok);
  if(!morning){go(7);assert.ok(page!==null,'the page never opened');hero.locks.clear();hero.bed.slept()}
  const up=t;go(7.6);const stood=t;rig.down('KeyW');go(3);rig.up('KeyW');gone=t;w.reducedMotion=false;
  const jerk=(from,to,k)=>{let most=0;for(let i=2;i<rows.length;i++)if(rows[i].t>from&&rows[i].t<to)most=Math.max(most,Math.hypot(...rows[i][k].map((v,j)=>v-2*rows[i-1][k][j]+rows[i-2][k][j]))/step/step);return most};
  return {rows,page,up,stood,gone,jerk,b};
}
for(const [stage,couch] of [[2,true],[4,false],[5,true],[7,true],[7,false]])test(`stage ${stage}, ${couch?'a couch':'a mat'}: one still picture with him in it, and softly back`,()=>{
  const {rows,page,up,stood,jerk,b}=night(stage,couch),still=rows.filter(r=>r.k===1);
  // It was three seconds while he only sat down. He lies down now (the critic of the first round: he never lay in his bed); the page comes when he is half down.
  assert.ok(page<(couch?4.6:3),'he waits '+page+' s for the page');assert.ok(still.length>300,'the lens stands');
  for(const r of still){assert.ok(Math.hypot(r.q[0]-still[0].q[0],r.q[1]-still[0].q[1],r.q[2]-still[0].q[2])<1e-6);const [x,y,ahead]=inPicture(r.o,r.head,16/9);assert.ok(Math.abs(x)<.6&&Math.abs(y)<.72&&ahead>2,`his head at ${x.toFixed(2)}, ${y.toFixed(2)}`);assert.ok(r.keep>.99)}
  const [bx,by]=inPicture(still[0].o,[b.seat[0],HOME.level+.5,b.seat[1]],16/9);assert.ok(Math.abs(bx)<.7&&Math.abs(by)<.8,'the bed is in the picture');
  assert.equal(rows.filter(r=>r.stone).length,0,'the lens in a wall');assert.equal(rows.at(-1).state,'','it is over when he has gone');
  if(couch){
    // Down on his side with his eyes shut, up again on his elbow, a moment on the edge of the bed, and then he stands: six seconds and a half, where it was four when he only sat.
    const lies=rows.filter(r=>r.t>up-2&&r.t<up);assert.ok(lies.every(r=>Math.abs(r.neck)<.25&&r.hip<.78),'he lies');assert.ok(lies.at(-1).shut>.9,'his eyes are shut');
    // Since the fourth round he goes down on his heels beside the bed for his bag: his hips are low then too, and it is not sitting. Both together are a second longer at the most.
    const low=rows.filter(r=>r.t>up&&r.neck>.5&&r.hip<.70),sat=low.filter(r=>!r.bag).length*step;assert.ok(sat>1.4&&sat<3.3,'sits '+sat.toFixed(2)+' s');assert.ok(low.length*step<sat+1,'on his heels '+(low.length*step-sat).toFixed(2)+' s');
    const h=still.map(r=>r.head[1]);for(let i=1;i<h.length;i++)assert.ok(still[i].t-still[i-1].t>.02||Math.abs(h[i]-h[i-1])<.032,'his head falls '+(100*(h[i-1]-h[i])).toFixed(1)+' cm in a picture at '+still[i].t.toFixed(2));
  }else assert.equal(rows.filter(r=>r.t>up&&r.hip<.70).length,0,'on a mat he does not sit');
  // Three seconds straight ahead, and he is out in the court: the open leaf of the door and the post before it once held him between them.
  const out=Math.hypot(rows.at(-1).head[0]-b.stand[0],rows.at(-1).head[2]-b.stand[1]);assert.ok(out>4.6,`out of bed he comes ${out.toFixed(2)} m and no farther`);
  assert.ok(rows.filter(r=>r.t>up+(couch?6.8:4)&&r.t<stood).every(r=>r.state==='up'&&r.k===1),'the picture holds until he goes');
  assert.ok(jerk(.1,stood+3,'q')<22,'lens '+jerk(.1,stood+3,'q'));assert.ok(jerk(.1,stood+3,'l')<22,'turn '+jerk(.1,stood+3,'l'));assert.ok(jerk(.1,stood+.1,'head')<45,'head '+jerk(.1,stood+.1,'head'));
});
test('in the morning he lies there from the first picture on; with reduced motion the lens cuts; on a tall screen he is in the picture too',()=>{
  const a=night(7,true,{morning:true});assert.equal(a.rows[0].k,1);assert.ok(a.rows[0].hip<.78&&Math.abs(a.rows[0].neck)<.25);
  const r=night(7,true,{reduced:true});assert.ok(r.rows.every(x=>x.k===0||x.k===1));assert.ok(r.page<1.6);
  const tall=night(7,true,{morning:true,aspect:.5});for(const x of tall.rows.filter(x=>x.k===1)){const [u,v]=inPicture(x.o,x.head,.5);assert.ok(Math.abs(u)<.95&&Math.abs(v)<.8,`${u} ${v}`)}
});
test('V shows the usual view at once, a jump of the story ends it, and in first person or far away it is not for him',()=>{
  const b=bedside(7,true);plot.stage=7;hero.locks.clear();w.enterAt(...b.stand,0,0);w.setThirdPerson(true);w.update(step);
  assert.ok(hero.rest(b,{seated:true}));for(let i=0;i<30;i++)w.update(step);assert.ok(hero.bed.holds);assert.ok(hero.seen);w.toggleThirdPerson();assert.ok(!hero.bed.holds);assert.ok(w.thirdPerson);for(let i=0;i<150;i++)w.update(step);assert.equal(hero.bed,null);assert.ok(!hero.seen,'in his eyes, and the button says so');w.toggleThirdPerson();for(let i=0;i<9;i++)w.update(step);assert.ok(hero.seen);hero.camera.refuse=false;
  assert.ok(hero.rest(b,{seated:true}));w.enterAt(-300,-300,0,0);assert.equal(hero.bed,null);assert.equal(hero.rest(b),false);
  const life={host:{},mine:()=>({stage:7,things:['kline']})},[x,z]=home.wakes(life);assert.deepEqual([x,z],b.stand);const y=home.wakes({...life,mine:()=>({stage:1,things:[]})});assert.ok(Math.hypot(y[0]-homeAt(1.7,-4.6)[0],y[1]-homeAt(1.7,-4.6)[1])<1e-9);
});
test('nobody is set down with his face to a wall, at whatever stage his house is',()=>{
  const far=()=>{const p=w.worldPos,y=w._feetY+1.5;return 3*ballCast(world,[p.x,y,p.z],[p.x-Math.sin(w.yaw)*3,y,p.z-Math.cos(w.yaw)*3],.1)};let n=0,tight=0;
  for(let stage=0;stage<=7;stage++){plot.stage=stage;
    // The place where the story set him down when his men's room was not there yet, and others all over the plot.
    for(let i=0;i<120;i++){const [x,z]=i?homeAt(-7.4+14.8*((i*.618)%1),-11.6+11*((i*.377)%1)):[-616,-776];w.enterAt(x,z,i*2.4,0,true);n++;if(!i)assert.ok(far()>=2,`the landing, stage ${stage}: ${far().toFixed(2)} m`);
      // Only in a corner, where a free view would have the lens at his neck, he may be seen from outside, looking into it.
      if(far()<.94){tight++;const [px,pz]=[w.worldPos.x,w.worldPos.z],y=w._feetY+1.5,to=(a,r)=>r*ballCast(world,[px,y,pz],[px-Math.sin(a)*r,y,pz-Math.cos(a)*r],.24);assert.ok(hero.camera.dist>1.2,`stage ${stage}, ${i}: ${far().toFixed(2)} m, lens ${hero.camera.dist.toFixed(2)}`);
        for(let a=0;a<6.28;a+=.1)assert.ok(to(a,1.2)<1.2||to(a+Math.PI,2.6)<2.6,`stage ${stage}, ${i}: there is a better view`)}}}
  assert.ok(tight<.04*n,tight+' of '+n);
  // Whoever is told to look at something close by, but not at his nose, still looks there.
  plot.stage=7;w.enterAt(...homeAt(5.4,-6.4),HOME.yaw+Math.PI/2,0);const yaw=w.yaw;w.enterAt(...homeAt(5.4,-6.4),yaw,0,true);assert.equal(w.yaw,yaw);
});
