// Lykos in the water: depth decides, nothing jumps, and the sea has an end.
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelRig} from './support/feel.mjs';
import {Swimmer,offing,stroke,FLOAT,STAND,PACE,TURN} from '../src/game/hero-swim.js';
import {coastElevation} from '../src/geo/attic-coast.js';

const rig=await feelRig(),{walker:w,hero}=rig,m=hero.motion,k=hero.body.height,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'];
w.seaLevel=0;
const hold=(...c)=>{for(const x of KEYS)rig.up(x);w._shiftAt=w._altAt=-1e9;for(const x of c)rig.down(x)};
const beach=(x,z)=>coastElevation(x,z,3);
/** In front of the sea at Zea, looking out to it. */
const start=(x=-6666,z=3868,yaw=Math.PI/2,land=beach)=>{hold();rig.land(land);hero.horse.state='none';w.enterAt(x,z,yaw,-.1);w.setThirdPerson(true);for(let i=0;i<30;i++)w.update(1/60)};
const bone=n=>{const P=hero.body.pose.P(n);return {x:m.x+k*(P.x*Math.cos(m.yaw)+P.z*Math.sin(m.yaw)),y:m.y+k*P.y,z:m.z+k*(P.z*Math.cos(m.yaw)-P.x*Math.sin(m.yaw))}};
const deep=()=>-w._feetY,speed=()=>Math.hypot(w.velocity.x,w.velocity.z);

test('the depth decides, and at the edge he does not flutter between standing and swimming',()=>{
  const s=new Swimmer(1);assert.deepEqual([0,.3,.8,FLOAT+.01].map(d=>(s.feel(d),s.state)),['dry','splash','wade','swim']);
  let turns=0;const t=new Swimmer(1);for(let i=0;i<400;i++)turns+=t.feel((FLOAT+STAND)/2+.06*Math.sin(i*.4))?1:0;assert.equal(turns,0);
  for(let i=0;i<400;i++)turns+=t.feel(FLOAT+.05*Math.sin(i*.4))?1:0;assert.equal(turns,1);
});
test('in from the beach and out again: slower with the depth, he swims, and finds his feet',()=>{
  start();hold('KeyW');const at={};let last=null,step=0,most=0,lens=0,cam=null;const seen=[];
  const go=n=>{for(let i=0;i<n;i++){
    w.update(1/60);const st=hero.swim.s.state;if(seen.at(-1)!==st)seen.push(st);if(st!=='dry')at[st]=speed();
    const h=bone('Head'),p=bone('Pelvis');
    // The eye, the hips and the lens go up or down by no more than two centimetres a picture.
    if(last&&deep()>.2){step=Math.max(step,Math.abs(w._feetY-last.f));most=Math.max(most,Math.abs(p.y-last.p));lens=Math.max(lens,Math.abs(rig.engine.camera.position.y-cam))}
    last={f:w._feetY,p:p.y,h:h.y};cam=rig.engine.camera.position.y;
    assert(cam>.25,'the lens stays over the water');if(hero.swim.on&&hero.swim.s.w.x>.95)assert(h.y>.05&&h.y<.4,`his head is over the water: ${h.y.toFixed(2)}`);
  }};
  go(60*26);assert.deepEqual(seen,['dry','splash','wade','swim']);
  assert(at.splash<2.4&&at.wade<at.splash+.3&&at.wade<1.05,JSON.stringify(at));assert(Math.abs(at.swim-PACE.easy*k**.5)<.06,`${at.swim}`);
  hold();go(180);assert(speed()<.05);assert(bone('L_Foot').y<bone('Pelvis').y-.35,'he treads water upright');
  w.yaw-=Math.PI;hold('KeyW');go(60*40);assert.equal(seen.at(-1),'dry');assert.deepEqual(seen,['dry','splash','wade','swim','wade','splash','dry']);
  assert(step<.02&&most<.02&&lens<.02,`${step.toFixed(3)} ${most.toFixed(3)} ${lens.toFixed(3)}`);
  assert(hero.swim.s.wet>.2,'wet wool');
});
test('Shift is a stronger stroke for a while; tired, he goes on slowly',()=>{
  start(-6700,3868);assert(hero.swim.on);hold('KeyD','ShiftLeft');const v=[];for(let i=0;i<60*20;i++){w.yaw=Math.PI/2;w.update(1/60);v.push(speed())}
  assert(Math.max(...v)>1.2&&Math.max(...v)<1.4);assert(v.at(-1)<.95&&v.at(-1)>.6,`${v.at(-1)}`);assert(hero.swim.s.tired);
});
test('no speed and no way depends on the number of pictures a second',()=>{
  const ways=[20,60,120].map(f=>{start(-6696,3868);w.yaw=Math.PI/2+.9;hold('KeyW');for(let i=0;i<f*8;i++)w.update(1/f);return [w.worldPos.x,w.worldPos.z]});
  for(const a of ways)assert(Math.hypot(a[0]-ways[1][0],a[1]-ways[1][1])<.12,JSON.stringify(ways));
});
test('he turns in a bow and not on the spot',()=>{
  start(-6700,3868);hold('KeyW');for(let i=0;i<200;i++)w.update(1/60);w.yaw+=Math.PI*.9;let most=0,yaw=m.yaw;for(let i=0;i<240;i++){w.update(1/60);most=Math.max(most,Math.abs(Math.atan2(Math.sin(m.yaw-yaw),Math.cos(m.yaw-yaw))));yaw=m.yaw}
  assert(most<.06,`${most}`);const face=Math.atan2(w.velocity.x,w.velocity.z);assert(Math.abs(Math.sin(face-w.yaw))<.1);
});
test('nobody swims out to nowhere: the current holds him long before the open sea, and lets him home',async()=>{
  const {on,off}=await import('../src/game/bus.js');const told=[],f=e=>told.push(e.what);on('swim',f);
  for(const [x,z,yaw] of [[-6672,3868,Math.PI/2],[-3500,4060,Math.PI]]){
    start(x,z,yaw);hold('KeyW','ShiftLeft');let far=0;for(let i=0;i<30*240;i++){w.update(1/30);far=Math.max(far,offing(w.worldPos.x,w.worldPos.z).out)}
    assert(far>TURN.word&&far<TURN.stop+14,`${far}`);w.yaw+=Math.PI;const from=offing(w.worldPos.x,w.worldPos.z).out;for(let i=0;i<30*20;i++)w.update(1/30);assert(offing(w.worldPos.x,w.worldPos.z).out<from-10);
  }
  off?.('swim',f);assert(told.includes('in')&&told.includes('far')&&told.includes('tired'),told.join());
});
test('from a mole he falls in, comes up, and gets out again at a quay',()=>{
  // A quay 1.6 m over the sea, water before it.
  const land=(x,z)=>x>-6700?1.6:-4;start(-6698,3868,Math.PI/2,land);hold('KeyW');let low=9,j=0;for(let i=0;i<240;i++){w.update(1/60);low=Math.min(low,bone('Head').y);if(hero.swim.on)j++}
  assert(hero.swim.on&&j>60);assert(low<.05,`under for a moment: ${low.toFixed(2)}`);assert(bone('Head').y>.05,'up again');
  w.yaw+=Math.PI;for(let i=0;i<400&&w.worldPos.x<-6700.6;i++)w.update(1/60);for(let i=0;i<60;i++)w.update(1/60);
  assert.equal(hero.offer,'Climb out');assert(hero.act());hold();let jump=0,y=bone('Head').y;for(let i=0;i<300;i++){w.update(1/60);const h=bone('Head').y;jump=Math.max(jump,Math.abs(h-y));y=h}
  assert(Math.abs(w._feetY-1.6)<.02,`stands on the quay: ${w._feetY.toFixed(2)}`);assert(jump<.07,`${jump.toFixed(3)}`);assert(!hero.swim.on);
});
test('with a load, or a horse by the rein, he goes in to the waist and no deeper',()=>{
  start();hero.held={id:'sack',mesh:{position:{set(){}},quaternion:{copy(){return this},multiply(){}},removeFromParent(){}}};const carry=hero._carryItem;hero._carryItem=()=>{};hold('KeyW');for(let i=0;i<60*25;i++)w.update(1/60);
  hero.held=null;hero._carryItem=carry;assert(deep()>.5&&deep()<FLOAT*k-.1&&!hero.swim.on,`${deep()}`);
});
test('the drawn swimmer: hands over the water on the way forward, under it on the way back, joints whole',()=>{
  start(-6700,3868);hold('KeyW');for(let i=0;i<240;i++)w.update(1/60);let over=0,under=0,n=0;
  for(let i=0;i<240;i++){w.update(1/60);const a=bone('L_Hand'),s=bone('L_UpperArm');n++;const ahead=(a.x-s.x)*Math.sin(m.yaw)+(a.z-s.z)*Math.cos(m.yaw);if(a.y>.05)over++;if(a.y<-.15)under++;assert(Math.hypot(a.x-s.x,a.y-s.y,a.z-s.z)<.62*k&&ahead>-.6&&ahead<.7)}
  assert(over/n>.2&&under/n>.25,`${over/n} ${under/n}`);void stroke;
});
// To the side he breathes on he rolls further.
test('a real stroke: he lies level, rolls with every arm, the water at his chin, and his face comes round for air once in two arms',()=>{
  start(-6700,3868);hold('KeyW');for(let i=0;i<300;i++)w.update(1/60);const seen=[];let turns=0,was=0,rings=0;const sea=hero.swim.sea,ring=sea&&sea.ring.bind(sea);if(sea)sea.ring=(...a)=>{rings++;return ring(...a)};
  const P=n=>m.pose.P(n);
  for(let i=0;i<300;i++){w.update(1/60);const a=P('L_UpperArm'),b=P('R_UpperArm'),h=P('Head'),q=m.pose.Q('Head').clone().multiply(m.pose.list[m.pose.at.Head].Q0.clone().invert()),face={x:0,y:0,z:1},v=b.clone().set(0,0,1).applyQuaternion(q);void face;
    seen.push({roll:Math.asin((a.y-b.y)/a.distanceTo(b)),level:Math.abs(P('Spine2').y-P('Pelvis').y)/P('Spine2').distanceTo(P('Pelvis')),head:bone('Head').y,side:v.x});const side=Math.abs(v.x)>.62;if(side&&!was)turns++;was=side}
  if(sea)sea.ring=ring;const rolls=seen.map(s=>s.roll),strokes=300/60*hero.swim.s.lie.x*Math.max(.34,speed()/1.72);
  assert(Math.max(...rolls)>.38&&Math.min(...rolls)<-.25&&Math.max(...rolls)<.80,`rolls ${Math.min(...rolls)} ${Math.max(...rolls)}`);assert(seen.every(s=>s.level<.45),`${Math.max(...seen.map(s=>s.level))}`);
  assert(Math.min(...seen.map(s=>s.head))>.04&&Math.max(...seen.map(s=>s.head))<.26,`head ${Math.min(...seen.map(s=>s.head))} ${Math.max(...seen.map(s=>s.head))}`);assert(Math.abs(turns-strokes)<1.6&&turns>0,`${turns} breaths, ${strokes} strokes`);if(sea)assert(rings>strokes*4,`${rings} rings`);
});

test('in first person the elbow leads the recovering hand through entry and treading',()=>{
  start(-6700);
  w.eyeBody='full';w.setThirdPerson(false,{asked:true});w.pitch=-.85;
  const p=m.pose,previous={};
  let turn=0,bend=0,steps=0;
  try{
    for(let i=0;i<610;i++){
      if(i===24||i===544)hold('KeyW');
      if(i===152)hold('KeyW','ShiftLeft');
      if(i===455)hold();
      w.update(1/60);
      if(!hero.swim.on||i<22)continue;
      steps++;
      for(const side of ['R','L']){
        const q=p.Q(side+'_Hand');
        if(previous[side])turn=Math.max(turn,q.angleTo(previous[side]));
        else previous[side]=q.clone();
        previous[side].copy(q);
        bend=Math.max(bend,Math.abs(p.wrist(side,{}).bent));
      }
    }
    assert(steps>550);
    assert(turn<.31,'single step rotation '+turn);
    assert(bend<.50,'flexion '+bend);
  }finally{hold();w.setThirdPerson(true)}
});
