// The jump from where he stands (hero-leap.js): the walker is off in the picture of the key, his body bends first, pushes off and
// lands in its knees; and nothing of it holds him up.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';
const lab=await climbLab(),{rig,w,hero,build,place}=lab,m=hero.motion,p=m.pose,k=()=>m.scale;
const run=n=>{for(let i=0;i<n;i++)w.update(1/60)},fresh=()=>{for(const c of ['Space','KeyW','ShiftLeft'])rig.up(c);build([]);place();run(260)};
function leap(n=75,each){fresh();const y0=w._feetY,rows=[],high=b=>p.P(b).y+.0095+(w._feetY-y0)/k();const start={hip:high('Pelvis'),head:high('Head'),L:high('L_Foot'),R:high('R_Foot')};rig.down('Space');
  for(let i=0;i<n;i++){each?.(i);w.update(1/60);if(i===5)rig.up('Space');rows.push({up:!w._isGrounded,hip:high('Pelvis'),head:high('Head'),L:high('L_Foot'),R:high('R_Foot'),toe:Math.min(high('L_Toe0'),high('R_Toe0')),hand:p.hold('R').clone(),rib:p.P('Spine1').y,hang:p.P('Pelvis').y,feet:m.feet.map(f=>({x:f.P.x,z:f.P.z,mode:f.mode}))})}return {start,rows}}

test('the key is answered in its own picture, and he bends before he is off',()=>{
  const {start,rows}=leap();assert(rows[0].up,'the walker waits');assert(start.head-rows[1].head>.02,'nothing is to be seen after two pictures');
  const off=rows.findIndex(r=>Math.min(r.L,r.R)>Math.max(start.L,start.R)+.03),low=Math.min(...rows.slice(0,off).map(r=>r.hip));
  assert(start.hip-low>.07&&start.hip-low<.18,'hips '+(start.hip-low));assert(off>=6&&off<=11,'his soles leave after '+off);
  for(const r of rows.slice(0,off-1))assert(Math.abs(r.L-start.L)<.03&&Math.abs(r.R-start.R)<.03);
  let most=0;for(let i=1;i<rows.length;i++)most=Math.max(most,Math.abs(rows[i].hip-rows[i-1].hip)*60*k());assert(most<6.2,'hips at '+most);
});
test('the arms go back, then forward to the ribs, and the hands are loose',()=>{
  const {rows}=leap(),back=Math.min(...rows.slice(0,8).map(r=>r.hand.z)),top=rows.slice(10,24);assert(back<-.05,'back '+back);
  assert(top.some(r=>r.hand.z>.22),'forward');for(const r of top)assert(r.hand.y<r.rib+.12,'as high as his breast at most');
  assert(p.Rhand.want.length>0);
});
test('he comes down on the spots he left, into his knees, and is up again in under half a second',()=>{
  const {start,rows}=leap(),down=rows.findIndex((r,i)=>i>8&&!r.up),after=rows.slice(down),low=Math.min(...after.map(r=>r.hip));
  assert(start.hip-low>.07&&start.hip-low<.20,'hips '+(start.hip-low));assert(after.slice(28).every(r=>start.hip-r.hip<.03),'still low after half a second');
  assert(after.every(r=>r.toe>-.012),'toes in the ground '+Math.min(...after.map(r=>r.toe)));assert(after.slice(4).every(r=>r.feet.every(f=>f.mode==='lock')),'he takes a step to put himself right');
});
test('a key pressed at the landing is not kept waiting',()=>{
  const {rows}=leap(70,i=>{if(i===20)rig.down('KeyW')}),down=rows.findIndex((r,i)=>i>8&&!r.up);assert(down>0&&m.speed>1);
  assert(Math.hypot(rows[down+20].feet[0].x-rows[down].feet[0].x,rows[down+20].feet[0].z-rows[down].feet[0].z)+Math.hypot(rows[down+20].feet[1].x-rows[down].feet[1].x,rows[down+20].feet[1].z-rows[down].feet[1].z)>.2);
});
test('on the run his hips go up with him, his feet touch down in the first picture and never go into the ground',()=>{
  for(const [g,keys] of [['walk',['AltLeft','KeyW']],['jog',['KeyW']],['run',['ShiftLeft','KeyW']]])for(const n of [100,107,114]){
    fresh();for(const c of keys)rig.down(c);run(n);rig.down('Space');const rows=[];
    for(let i=0;i<60;i++){w.update(1/60);if(i===5)rig.up('Space');rows.push({up:!w._isGrounded,hip:w._feetY+k()*p.P('Pelvis').y,y:w._feetY,feet:['L','R'].map(s=>k()*Math.min(p.P(s+'_Foot').y-.102,p.P(s+'_Toe0').y-.0028)),mode:m.feet.map(f=>f.mode)})}for(const c of keys)rig.up(c);
    const off=rows.findIndex(r=>r.up),down=rows.findIndex((r,i)=>i>off+8&&!r.up),say=`${g} ${n}`;assert(off>=0&&off<3&&down>0,say);
    // In the air nothing but his weight pulls at them: 16 m/s2 has the walker; his legs that are drawn up add to it.
    for(let i=off+2;i<down-1;i++){const a=(rows[i+1].hip-2*rows[i].hip+rows[i-1].hip)*3600;assert(a<4&&a>-34,`${say}: hips ${a.toFixed(0)} m/s2 in picture ${i-off}`)}
    assert(rows[down].mode.every(x=>x!=='air'),say+': he stands and his feet do not know it');
    const low=Math.min(...rows.slice(down,down+8).flatMap(r=>r.feet));assert(low>-.02,`${say}: ${(-100*low).toFixed(1)} cm in the ground`);
  }
});

test('from the stride his arms come over into the leap: no arm turns more than 30 degrees from one picture to the next',()=>{
  const N=['L_UpperArm','L_Forearm','L_Hand','R_UpperArm','R_Forearm','R_Hand'],bad=[];
  for(const how of [null,'ShiftLeft'])for(const ph of [0,8,16]){
    fresh();if(how){w._shiftAt=-1e4;rig.down(how)}rig.down('KeyW');run(100+ph);let O=null,most=[0];rig.down('Space');
    for(let i=0;i<80;i++){w.update(1/60);if(i===5)rig.up('Space');const Q=N.map(n=>p.list[p.at[n]].q.clone());if(O)Q.forEach((q,j)=>{const a=q.angleTo(O[j])*180/Math.PI;if(a>most[0])most=[a,N[j],i]});O=Q}
    if(most[0]>30)bad.push(`${how??'jog'} ${ph}: ${most[1]} ${most[0].toFixed(0)} degrees at picture ${most[2]}`);
  }
  for(const c of ['Space','KeyW','ShiftLeft'])rig.up(c);assert.equal(bad.length,0,bad.join(', '));
});

test('out of the stride the leap is one long step: legs open, arms against them, never a held pose, and on from the foot in front',()=>{
  const N=['L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot'];
  for(const [g,keys,wide] of [['walk',['AltLeft','KeyW'],.42],['jog',['KeyW'],.55],['run',['ShiftLeft','KeyW'],.75]])for(const n of [100,106,112,118,124]){
    fresh();for(const c of keys)rig.down(c);run(n);rig.down('Space');const rows=[];let was=null;
    for(let i=0;i<60;i++){w.update(1/60);if(i===5)rig.up('Space');const q=N.map(b=>p.Q(b).clone());
      rows.push({up:!w._isGrounded,L:p.P('L_Foot').clone(),R:p.P('R_Foot').clone(),arm:p.hold('L').z-p.hold('R').z,low:['L','R'].map(s=>Math.min(p.P(s+'_Foot').y-.102,p.P(s+'_Toe0').y-.0028)),turn:was?q.map((x,j)=>x.angleTo(was[j])*57.3):[0]});was=q}
    for(const c of keys)rig.up(c);const off=rows.findIndex(r=>r.up),down=rows.findIndex((r,i)=>i>off+8&&!r.up),air=rows.slice(off,down),say=`${g} ${n}`,at=rows[down],open=r=>r.L.z-r.R.z;
    assert(off<2,say+': the key waits');
    assert(Math.max(...air.map(r=>Math.abs(open(r))))>wide,`${say}: his legs open ${Math.max(...air.map(r=>Math.abs(open(r)))).toFixed(2)} m`);
    for(let i=8;i<air.length;i++)assert(air[i].arm*open(air[i])<0,`${say}: arm and leg of one side go together in picture ${i}`);
    for(let i=0;i+8<air.length;i++){const d=Math.max(air[i].L.distanceTo(air[i+8].L),air[i].R.distanceTo(air[i+8].R));assert(d>.02,`${say}: he hangs there from picture ${i} on, ${(100*d).toFixed(1)} cm in eight`)}
    const lead=open(at)>0?0:1,front=[at.L,at.R][lead],other=lead?'L':'R';
    assert(front.z>.10,`${say}: his foot comes down ${front.z.toFixed(2)} m before him`);assert(at.low[1-lead]>.02&&at.low[lead]<.02,say+': one foot comes down, the other one is still on its way');
    for(let i=down+3;i<down+12;i++)assert(rows[i][other].z>rows[i-1][other].z-.005,`${say}: the other foot goes back in picture ${i-down}`);
    rows.forEach((r,i)=>{const t=Math.max(...r.turn);assert(t<37,`${say}: ${N[r.turn.indexOf(t)]} turns ${t.toFixed(0)} degrees in picture ${i}`)});
  }
});
test('let go or turned about in the air, no foot is thrown to the ground',()=>{
  for(const to of [null,'KeyA','KeyS'])for(const at of [8,10,12,20,30]){
    fresh();rig.down('ShiftLeft');rig.down('KeyW');run(108);rig.down('Space');let was=null,down=-1;
    for(let i=0;i<60;i++){if(i===5)rig.up('Space');if(i===at){rig.up('KeyW');rig.up('ShiftLeft');if(to)rig.down(to)}w.update(1/60);if(down<0&&i>8&&w._isGrounded)down=i;
      const f=['L','R'].map(s=>p.P(s+'_Foot').clone());if(was&&down>0&&i<down+5){const v=Math.max(...f.map((x,j)=>x.distanceTo(was[j])))*60;assert(v<9.5,`${to??'let go'} at ${at}: a foot goes ${v.toFixed(1)} m/s in picture ${i-down} after the landing`)}was=f}
    if(to)rig.up(to);
  }
});
test('up a kerb and onto a low block out of the jog and the run: he gets there, and no leg is thrown round in one picture',()=>{
  const N=['L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot'],all=[];
  // What he leaps onto is tried from close by and at every 18 cm: from 30 to 45 cm before a kerb he is up there after three pictures, and that is where his knee was thrown round.
  for(const how of ['jog','run'])for(const kind of ['terrace','block'])for(const h of [.3,.4,.6])for(let at=h<.5?.30:.55;at<2.6;at+=h<.5?.18:.4){
    for(const c of ['KeyW','ShiftLeft','Space'])rig.up(c);const Z=how==='run'?9:6;w._shiftAt=-1e4;if(kind==='terrace')build([],(x,z)=>z>Z?h:0);else build([[0,Z+3,6,3,h]]);place();run(40);
    rig.down('KeyW');if(how==='run')rig.down('ShiftLeft');for(let i=0;i<500&&-1900-w.worldPos.z<Z-at;i++)w.update(1/60);
    rig.down('Space');let was=null,down=-1,high=0,worst=[0,''];const say=`${how}, ${kind} of ${h} m from ${at.toFixed(2)} m`;
    for(let i=0;i<100&&(down<0||i<down+7);i++){if(i===4)rig.up('Space');w.update(1/60);high=Math.max(high,w._feetY);const q=N.map(n=>p.Q(n).clone());if(down<0&&i>8&&w._isGrounded&&!hero.vault)down=i;
      if(was&&(down<0||i<down+6)){const g=q.map((x,j)=>x.angleTo(was[j])*57.3),t=Math.max(...g);if(t>worst[0])worst=[t,`${say}: ${N[g.indexOf(t)]} in picture ${i}${down<0?'':', down since '+down}`]}was=q}
    all.push(worst);
    if(kind==='block'&&h>.33&&at<1.2)assert(high>h-.02,`${say}: he stays at the foot of it, ${high.toFixed(2)} m`);
  }
  for(const c of ['KeyW','ShiftLeft'])rig.up(c);all.sort((a,b)=>b[0]-a[0]);const five=all.slice(0,5).map(([t,name])=>`${name} turns ${t.toFixed(0)} degrees`);console.log(`${all.length} leaps, ${all.filter(a=>a[0]>=50).length} of them over 50 degrees in one picture; the five worst:\n  ${five.join('\n  ')}`);assert(all[0][0]<50,five[0]);
});
test('a block of 35 to 40 cm is not too high for a leap and too low for a climb: from a stand he gets onto it',()=>{
  for(const h of [.34,.36,.38,.40,.42]){
    for(const c of ['KeyW','ShiftLeft','Space'])rig.up(c);build([[0,7.5,6,1.5,h]]);place();run(40);rig.down('KeyW');for(let i=0;i<400&&-1900-w.worldPos.z<5.5;i++)w.update(1/60);rig.up('KeyW');run(60);
    rig.down('KeyW');rig.down('Space');run(6);rig.up('Space');run(60);const z=-1900-w.worldPos.z,y=w._feetY;rig.up('KeyW');assert(y>h-.02&&z>6.2,`${h} m: he stands ${z.toFixed(2)} m on, ${y.toFixed(2)} m high`);
  }
});
