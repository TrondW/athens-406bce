// Smooth, whatever the machine does: the same hands on the keys are played with
// even and uneven pictures and once more in very fine steps. What is seen on the
// screen may not differ by more than a pixel from one picture to the next, the
// lens may not be thrown about, and he answers within two pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {glideLab,scripts,clocks,against,shake,eye,hips,head,project} from './support/glide-lab.mjs';

const run=await glideLab(),{rig}=run,{walker:w,hero}=rig;
const OPEN=['walk, stand, walk','run and stop','walk, run, sprint, walk','turns at a walk','turns at a run','view swept, standing','stairs up','stairs down','cobbles','kerbs','slope begins and ends','into a wall, along it, away','running into a wall','through a door'];
for(const ck of ['16','33','rough','evened','beats'])test(`he, the ground and the lens glide with the clock "${ck}"`,()=>{
  for(const n of OPEN){
    const a=run(scripts[n],{clock:clocks[ck]}),b=run(scripts[n],{clock:clocks[ck],split:4}),o=against(a,b),cam=shake(a,eye,{from:.4}),P=shake(a,hips,{from:.4}),H=shake(a,head,{from:.4}),say=`${n}: ${JSON.stringify({...o,cam:cam.acc,jerk:cam.jerk,hips:P.acc,head:H.acc})}`;
    assert(o.wobble<1.3,'he jumps on the screen. '+say);assert(o.ground<1.3,'the ground jumps. '+say);assert(o.way<8,'another way than on a fast machine. '+say);
    assert(cam.acc<(/stairs/.test(n)?22:17),'the lens is thrown. '+say);assert(cam.jerk<900,'the lens is jerked. '+say);assert(P.acc<38,'his hips are thrown. '+say);assert(H.acc<62,'his head is thrown. '+say);
  }
});
test('round the corner of a house, and with the view swung into a wall, the lens comes in without a jump',()=>{
  for(const ck of ['8','16','33','rough','evened','beats'])for(const n of ['past a corner of a house','the view swung into a wall']){
    const a=run(scripts[n],{clock:clocks[ck]}),c=shake(a,eye,{from:.4});assert(c.acc<230,`${n}, ${ck}: ${c.acc.toFixed(0)} m/s2 at ${c.at.toFixed(2)} s`);
    a.forEach((r,i)=>{const q=a[i-1];if(q)assert(Math.abs(r.dist-q.dist)<13*r.dt+.02,`${n}, ${ck}: ${(100*(r.dist-q.dist)).toFixed(0)} cm in one picture at ${r.t.toFixed(2)} s`)});
  }
});
test('the whole man is in the picture with ground under him, standing, walking and running',()=>{
  for(const [n,from,to] of [['walk, stand, walk',1.8,2.4],['walk, stand, walk',4.6,5.4],['walk, run, sprint, walk',2,3],['walk, run, sprint, walk',4,5]]){
    const a=run(scripts[n]).filter(r=>r.t>from&&r.t<to);
    for(const r of a){const low=Math.max(...r.feet.slice(0,2).map(p=>project(r,[p[0],p[1]-.09,p[2]])[1])),top=project(r,[r.P[1][0],r.P[1][1]+.22,r.P[1][2]])[1];assert(low<336,`${n} ${r.t.toFixed(2)}: feet at ${low.toFixed(0)} of 360`);assert(top>-340)}
    const last=a.at(-1);assert(project(last,[last.P[1][0],last.P[1][1]+.2,last.P[1][2]])[1]-project(last,[last.mid[0],0,last.mid[2]])[1]<-240,'he is too small');if(process.env.SAY)console.log(n,from,'feet',Math.max(...a.map(r=>Math.max(...r.feet.slice(0,2).map(p=>project(r,[p[0],p[1]-.09,p[2]])[1])))).toFixed(0),'head',Math.min(...a.map(r=>project(r,[r.P[1][0],r.P[1][1]+.22,r.P[1][2]])[1])).toFixed(0),'of 360, lens',last.dist.toFixed(2));
  }
});

// ---- from the hand to the screen ----
const pad=(x,y,rx=0,ry=0,b=[])=>({id:'x',connected:true,axes:[x,y,rx,ry],buttons:Array.from({length:17},(_,i)=>({pressed:b.includes(i),value:b.includes(i)?1:0}))}),len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
test('key, stick, thumb and mouse are answered within two pictures',()=>{
  const W=['KeyW'],R=['KeyW','ShiftLeft'];
  for(const [n,events] of Object.entries({walk:[[1,{keys:W}]],run:[[1,{keys:R}]],about:[[.2,{keys:R}],[2,{keys:['KeyS','ShiftLeft']}]],faster:[[.2,{keys:W}],[2,{keys:R}]],stop:[[.2,{keys:R}],[2,{keys:[]}]],stick:[[.2,{pad:pad(0,0)}],[1,{pad:pad(0,-1)}]],thumb:[[1,{stick:[0,-1]}]],look:[[.2,{pad:pad(0,0)}],[1,{pad:pad(0,0,1,0)}]],mouse:[[1,{view:.02}]]})){
    const mark=events.at(-1)[0],s={time:mark+.3,events},a=run(s),b=run(s,{until:mark-.001}),i=a.findIndex((r,i)=>r.t>mark-.001&&(Math.max(...[...r.P,...r.feet].map((p,j)=>len(p,[...b[i].P,...b[i].feet][j])))>.005||len(r.look,b[i].look)>.004)),first=a.findIndex(r=>r.t>mark-.001+r.dt);
    assert(i>=0&&i-first<2,`${n}: after ${i-first+1} pictures`);
  }
});
const start=(time=.5)=>{rig.land(()=>0);w.collisionWorld=hero.world=new rig.World();for(const c of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'])rig.up(c);w._dropKeys();w.setVirtualGamepad(null);w.isModalOpen=null;w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);w._desiredArmDist=3.2;step(time)},step=t=>{for(let i=0;i<t*60;i++)w.update(1/60)},pace=()=>Math.hypot(w.velocity.x,w.velocity.z);
test('nothing sticks: a key held through a page, a window that loses the keyboard, a Shift let go elsewhere',()=>{
  start();rig.down('KeyW');step(1);assert(pace()>2);
  let open=true;w.isModalOpen=()=>open;step(.6);assert(pace()<.05,'he walks on under the page');rig.up('KeyW');open=false;step(.6);assert(pace()<.05,'the key stuck');
  rig.down('KeyW');step(1);open=true;step(.5);open=false;step(1);assert(pace()>2,'still held, he goes on');
  rig.event('blur');step(1);assert(pace()<.05,'the window lost the keyboard');
  rig.event('keydown',{code:'KeyW',key:'w',isTrusted:true,shiftKey:false});rig.event('keydown',{code:'ShiftLeft',key:'Shift',isTrusted:true,shiftKey:true});step(1.4);assert(pace()>4);
  rig.event('mousemove',{isTrusted:true,shiftKey:false,altKey:false,timeStamp:1});step(1.2);assert(pace()>2&&pace()<2.6,'Shift stuck: '+pace());
  // Run put on another key: that made event is not undone by the hand on the mouse.
  rig.event('blur');rig.event('keydown',{code:'KeyW',key:'w',isTrusted:true,shiftKey:false});rig.event('keydown',{code:'ShiftLeft',key:'Shift',isTrusted:false,shiftKey:false});step(.5);w._dragging=true;rig.event('mousemove',{isTrusted:true,shiftKey:false,altKey:false,timeStamp:2,clientX:0,clientY:0});w._dragging=false;step(1);assert(pace()>4,'the changed key was dropped');rig.event('blur');step(1);
});
test('a press a little too early is remembered for an eighth of a second, and not longer',()=>{
  start();let there=false,done=0;const was=w._onInteract;w.onInteract(()=>{if(!there)return false;done++;return true});
  rig.down('KeyE');step(.08);there=true;step(.3);assert.equal(done,1);rig.up('KeyE');
  there=false;rig.down('KeyE');step(.2);there=true;step(.3);assert.equal(done,1,'forgotten by then');rig.up('KeyE');w._onInteract=was;
  rig.down('Space');step(.05);rig.up('Space');assert(!w._isGrounded);let n=0;while(!(w._velY<0&&w._feetY<.32)&&n++<200)w.update(1/60);
  rig.down('Space');rig.up('Space');step(.2);assert(!w._isGrounded||w._velY>0,'the second jump was lost');step(1.5);
});
test('mouse: raw, exact and without a leap that no hand made; wheel: nearer and further, softly',()=>{
  start();const asked=[];rig.dom.requestPointerLock=o=>{asked.push(o);return o?Promise.reject(Object.assign(new Error(),{name:'NotSupportedError'})):undefined};w._lockPointer(rig.dom);assert.equal(asked[0].unadjustedMovement,true);
  document.pointerLockElement=rig.dom;const turn=(dx,t)=>{const y=w.yaw;rig.event('mousemove',{movementX:dx,movementY:0,timeStamp:t});return y-w.yaw};
  turn(0,1000);const one=turn(10,1016);assert(Math.abs(turn(100,1032)-10*one)<1e-9,'no acceleration');assert(Math.abs(turn(500,1082)-50*one)<1e-9,'a quick flick on a slow machine is cut');assert(turn(5000,1090)<20*one,'a leap goes through');document.pointerLockElement=null;
  step(1);const near=hero.camera.dist;rig.event('wheel',{deltaY:1000,deltaMode:0});rig.event('wheel',{deltaY:1000,deltaMode:0});let last=near,most=0;for(let i=0;i<90;i++){w.update(1/60);most=Math.max(most,Math.abs(hero.camera.dist-last));last=hero.camera.dist}
  assert(last>near+.7&&most<.06,`${near} to ${last}, ${most} in a picture`);return Promise.resolve().then(()=>assert.equal(asked.length,2,'asked again without it'));
});
test('stick: a round dead zone, a fine middle, a turn that gathers speed at the rim and ends at once',()=>{
  start();const rate=(rx,ry,t)=>{const y=w.yaw;w.setVirtualGamepad(pad(0,0,rx,ry));step(t);return Math.abs(w.yaw-y)/t};
  assert(rate(.09,.09,.3)<1e-6);const slow=rate(.4,0,.5);assert(slow>.1&&slow<.6,'slow '+slow);rate(0,0,.4);
  const first=rate(1,0,.15),later=(rate(1,0,.7),rate(1,0,.3));assert(first>1.5&&later>3.6&&later<4.4,`${first}, then ${later}`);
  w.setVirtualGamepad(pad(0,0));step(.1);const y=w.yaw;step(.3);assert(Math.abs(w.yaw-y)<.02,'it goes on turning');w.setVirtualGamepad(null);
});
test('"behind him" brings the view round softly and to rest',()=>{
  start();w.yaw=2.2;step(.3);w.recenterCamera();let last=w.yaw,v=0,a=0,over=0;for(let i=0;i<90;i++){w.update(1/60);const u=(w.yaw-last)*60;a=Math.max(a,Math.abs(u-v)*60);v=u;last=w.yaw;over=Math.min(over,w.yaw)}
  assert(Math.abs(w.yaw)<.02&&over>-.02,'at '+w.yaw);assert(a<200,'at a stroke '+a);
});
