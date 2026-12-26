import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab,X,Z} from './support/climb-lab.mjs';
import {findHold,around,Keys,addHold,holds,LOW,TALL,DROP} from '../src/game/hero-climb.js';

const lab=await climbLab(),{rig,w,hero}=lab;
const rough=()=>{let s=7;return ()=>{s=s*16807%2147483647;return [1/60,1/60,1/40,1/90,1/30][s%5]}};
const said=(r,n)=>r.heard.filter(e=>e[0]===n);

import {scruple,behind} from '../src/game/hero-ledges.js';
import {clean,fresh} from '../src/game/save.js';
test('up a terrace: from standing, walking and running, whatever its height',()=>{
  for(const how of ['stand','walk','run'])for(const h of [1.08,1.3,1.38,1.7,2.0,2.14])for(const clock of [()=>1/60,()=>1/30,rough()]){
    lab.wall(h,3);const r=lab.go({how,clock}),name=`${how} ${h} m`,fine=clock()===1/60;
    assert.equal(r.kind,'up',name);assert(r.time-r.way.lead<1.64,`${name}: ${r.time} s`);assert(Math.abs(r.end.y-h)<.01&&r.end.z>3.2&&r.free,`${name}: stands at ${JSON.stringify(r.end)}`);
    assert(r.hands<.07,`${name}: a hand is ${(100*r.hands).toFixed(0)} cm off the edge`);assert(r.feet<.06,`${name}: a foot is ${(100*r.feet).toFixed(0)} cm off its hold`);
    if(fine){assert(r.jolt.hip<85&&r.jolt.head<120&&r.jolt.eye<140,`${name}: ${JSON.stringify(r.jolt)}`)}
    assert(r.near>1.2,`${name}: the camera comes ${r.near} m near`);assert.equal(said(r,'climbed').length,1);
  }
});
test('at a sprint as well',()=>{
  for(const h of [1.08,1.8,2.14])for(const deep of [.24,.54,3]){
    lab.wall(h,deep);const r=lab.go({how:'sprint'}),name=`sprint ${h} m, ${deep} m thick`;assert.equal(r.kind,deep===3?'up':'over',name);
    assert(r.time-r.way.lead<2.1&&r.free&&r.hands<.135&&r.feet<.06,`${name}: ${r.time} s, hand ${r.hands}, foot ${r.feet}`);assert(r.jolt.hip<90&&r.jolt.head<120&&r.jolt.eye<150,`${name}: ${JSON.stringify(r.jolt)}`);
  }
});
test('over a wall: astride, down on the other side, and seen there',()=>{
  for(const how of ['stand','walk','run'])for(const h of [1.08,1.36,1.8,2.14])for(const deep of [.24,.54])for(const clock of [()=>1/60,()=>1/30]){
    lab.wall(h,deep);const r=lab.go({how,clock}),name=`${how} ${h} m, ${deep} m thick`,fine=clock()===1/60;
    assert.equal(r.kind,'over',name);assert(r.way.fall.at<1.75&&r.time<2.2,`${name}: ${r.way.fall.at} s, ${r.time} s`);assert(r.end.y===0&&r.end.z>3.4+deep&&r.free,`${name}: ${JSON.stringify(r.end)}`);
    assert(r.hands<.135&&r.feet<.06,`${name}: hand ${r.hands}, foot ${r.feet}`);
    if(fine)assert(r.jolt.hip<90&&r.jolt.head<130&&r.jolt.eye<150,`${name}: ${JSON.stringify(r.jolt)} ${r.eyeAt}`);
    assert(r.near>1.2&&r.view>2.6,`${name}: camera ${r.near} m, then ${r.view} m`);assert.equal(said(r,'land').length,1);
  }
});
test('a wall with the ground behind it as high: he stands up at its edge and does not slide on',()=>{
  for(const deep of [.24,.4,.55])for(const lower of [0,.1,.3]){
    lab.wall(1.4,deep,{ground:(x,z)=>z>3+deep-.01?1.4-lower:0});const r=lab.go({how:'stand'}),name=`${deep} m thick, ${lower} m lower behind`;
    assert.equal(r.kind,'up',name);assert(r.end.z>3.15&&r.end.z<3.75&&r.free&&w._feetY>1.05,`${name}: ${JSON.stringify(r.end)}`);assert(r.jolt.hip<85&&r.jolt.head<120&&r.feet<.06,`${name}: ${JSON.stringify(r.jolt)} ${r.feet} ${r.footAt}`);
  }
});
test('asked for a stride too early he goes up when he gets there',()=>{
  lab.wall(1.6,2);const r=lab.go({how:'run',gap:2.0,keep:true});assert.equal(r.kind,'up');assert.equal(said(r,'jump').length,0);
});
test('what he cannot or may not climb',()=>{
  const none=(r,name)=>{assert.equal(r.kind,null,name);assert(r.end.y<.01&&r.end.z<3,name)};
  lab.wall(2.3,1);none(lab.go({how:'stand'}),'too high');
  for(const tag of ['temple:wall','altar','outwork:wall','wall:circuit','monument:parthenon','statue','tomb']){lab.wall(1.6,1,{tag});const r=lab.go({how:'stand'});none(r,tag)}
  lab.wall(1.6,1,{tag:'altar'});const r=lab.go({how:'stand'});assert.equal(said(r,'barred').length,1);assert.equal(said(r,'jump').length,0,'nor does he hop at it');
  // Whose it is goes with the word, for low things and for high ones.
  for(const high of [.8,1.6])for(const [tag,holy] of [['altar','god'],['grave:base','dead'],['wall:circuit',null]]){if(!holy&&high<1)continue;lab.wall(high,1,{tag});const b=said(lab.go({how:'stand'}),'barred');assert.equal(b.length,1,`${tag} ${high}`);assert.equal(b[0][1].holy,holy,`${tag} ${high}`)}
  // Behind it the ground lies too deep.
  lab.wall(1.6,.3,{ground:(x,z)=>z>3.2?-1.2:0});const d=lab.go({how:'stand'});none(d,'deep');assert.equal(said(d,'barred')[0][1].why,'deep');
  // Something stands behind it, or over it.
  lab.build([[0,3.15,6,.15,1.6],[0,4.2,6,.7,3]]);none(lab.go({how:'stand'}),'no room behind');
  lab.build([[0,4,6,1,1.6],[0,4,6,1,3.4,'house',2.6]]);none(lab.go({how:'stand'}),'a roof above it');
  // A pit he would not get out of.
  lab.build([[0,3.15,3,.15,1.6],[-1.6,4.6,.15,1.5,4],[1.6,4.6,.15,1.5,4],[0,6.2,2,.15,4]],(x,z)=>z>3.2&&z<6.1&&Math.abs(x)<1.5?-.7:0);const t=lab.go({how:'stand'});none(t,'a trap');assert.equal(said(t,'barred')[0][1].why,'trap');
});
test('somebody\'s yard: the neighbours hear of it, once, and always by the same name',()=>{
  const yard=[[0,3.15,4,.15,1.7],[0,9.15,4,.15,1.7],[-4,6.15,.15,3.15,1.7],[4,6.15,.15,3.15,1.7]];
  lab.build(yard);const r=lab.go({how:'walk'}),a=said(r,'trespass');assert.equal(a.length,1);assert(/^yard /.test(a[0][1].house));assert(Math.abs(a[0][1].z-w.worldPos.z)<.5);
  // Out again it is the street.
  lab.place(0,8.4);rig.down('Space');for(let i=0;i<4;i++)w.update(1/60);rig.up('Space');
  const l=hero.vault?.l;assert.equal(l?.kind,'over');assert.equal(l.yard,null);hero.appear();
  // From the other side: the same yard.
  lab.place(-4.75,6,-Math.PI/2);const h=findHold(w,hero.world,Math.PI/2,0);assert.equal(h?.kind,'over');assert.equal(h.yard,a[0][1].house);
});
test('he can think better of it',()=>{
  lab.wall(2.0,1);lab.place(0,2.5);rig.down('Space');for(let i=0;i<22;i++)w.update(1/60);assert(hero.vault?.climb);rig.up('Space');rig.down('KeyS');for(let i=0;i<20;i++)w.update(1/60);rig.up('KeyS');assert.equal(hero.vault,null);
  let low=9;for(let i=0;i<70;i++){w.update(1/60);low=Math.min(low,hero.motion.pose.P('Head').y)}assert.equal(w._feetY,0);assert(w._isGrounded);assert(low>.9);
});
test('he never ends inside something, nor where he cannot leave',()=>{
  let s=11;const R=(a,b)=>{s=s*16807%2147483647;return a+(b-a)*(s/2147483647)};let climbs=0;
  for(let n=0;n<110;n++){
    const deep=R(.1,.8),boxes=[[0,3+deep,R(.6,4),deep,R(1.0,2.2)]];for(let i=0;i<7;i++)boxes.push([R(-4,4),R(3.6,8),R(.1,1.6),R(.1,1.2),R(.3,3.2)]);
    const cw=lab.build(boxes);lab.place(R(-1.2,1.2),R(2.2,2.55));if(cw.resolveCapsule(w.worldPos.x,w.worldPos.z,.02,.3,1.6).hitCount)continue;
    rig.down('Space');let up=false;for(let t=0;t<.3||hero.vault||!w._isGrounded;t+=1/30){w.update(1/30);if(t>.1)rig.up('Space');up||=!!hero.vault?.climb}climbs+=up;
    const p=w.worldPos,y=w._feetY,tight=cw.resolveCapsule(p.x,p.z,y+.02,w.playerRadius*.7,1.5);assert(!tight.hitCount,`${n}: he sticks in something at ${p.x-X}, ${Z-p.z}, ${y}`);
    if(y<.01){const a=around(w,cw,p.x,p.z,y,9);assert(a.n>8,`${n}: shut in, ${a.n}`)}
  }
  assert(climbs>50,`only ${climbs} climbs`);
});
test('looking for a hold costs next to nothing',()=>{
  lab.wall(1.7,.4);lab.place(0,2.5);for(let i=0;i<60;i++)findHold(w,hero.world,Math.PI,0);
  // The best of ten rounds: other programs on the machine are not his doing.
  let best=9;for(let n=0;n<10;n++){const t=performance.now();for(let i=0;i<12;i++)findHold(w,hero.world,Math.PI,0);best=Math.min(best,(performance.now()-t)/12)}assert(best<2,`${best} ms`);
});
test('keys: they pass through every value and swing over none',()=>{
  const k=new Keys([[0,0],[1,1],[2,1],[3,0]]);assert.equal(k.at(1)[0],1);for(let t=1;t<=2;t+=.05)assert(Math.abs(k.at(t)[0]-1)<1e-9);for(let t=0;t<=3;t+=.05)assert(k.at(t)[0]<=1+1e-9&&k.at(t)[0]>=-1e-9);
  assert(LOW===1.06&&TALL===2.15&&DROP===2.4);const off=addHold({x:0,z:0,top:1,base:0});assert.equal(holds().length,1);off();assert.equal(holds().length,0);
});
test('he says why once in a lived day, also after a pause in the game',()=>{
  const flags={};assert.match(scruple('god',12,flags),/That’s the god’s/);assert.equal(scruple('god',12,flags),null);assert.equal(scruple('dead',12,flags),null);assert.match(scruple('dead',13,flags),/Somebody lies there/);
  assert.equal(scruple(null,14,flags),null);assert.equal(clean({...fresh(),flags}).flags.scruple,13);
});
test('altars and yards of the sanctuaries that come tagged as houses are barred all the same',async()=>{
  const {placeBases,siteThings}=await import('../src/city/public-places.js'),{AthensCollisionWorld}=await import('../src/core/collision_world.js'),{sacred,pulls,climbable}=await import('../src/game/hero-ledges.js');
  const world=new AthensCollisionWorld();world.populateNeighborhoodHouses([...placeBases(()=>0),{id:'yard-wall-1',cx:9e3,cz:9e3,halfW:4,halfD:.24,rotY:0,minY:-1,maxY:2},{cx:9e3,cz:9100,halfW:9,halfD:9,rotY:0,minY:-1,maxY:6,collisionParts:[{cx:9e3,cz:9100,halfW:.55,halfD:.55,rotY:0,minY:0,maxY:1.36},{cx:9e3,cz:9109,halfW:9,halfD:.2,rotY:0,minY:0,maxY:2}]}]);
  const at=(x,z)=>world._collect(x-.01,x+.01,z-.01,z+.01).filter(c=>Math.hypot(c.cx-x,c.cz-z)<.01),holy=siteThings().filter(o=>/altar|hearth|hekate|votive|stele|horos|axones|basin/i.test(o.trade));assert(holy.length>40);
  for(const o of holy)for(const c of at(o.x,o.z))assert(sacred(c)&&!pulls(c)&&!climbable(c),`${o.trade} at ${o.x}, ${o.z}: ${c.name}`);
  assert(pulls(at(9e3,9e3)[0]),'a yard wall');assert(!pulls(at(9e3,9100)[0]),'the altar of a court');assert(pulls(at(9e3,9109)[0]),'the wall of a court');
});
test('his body has turned aside: he goes up where the eyes or the key point, and the hint asks the same question',()=>{
  const press=(turn,key)=>{lab.wall(1.6,2);lab.place(0,2.5);assert(hero._before()?.kind);hero.motion.yaw+=turn;if(key)rig.down('KeyW');rig.down('Space');const u=[];for(let i=0;i<12;i++){w.update(1/60);if(hero.vault?.climb)u.push(hero.vault.climb.l.kind)}rig.up('Space');rig.up('KeyW');for(let i=0;i<150;i++)w.update(1/60);return u[0]??null};
  for(const turn of [-1.4,-1.1,1.1,1.4])for(const key of [false,true])assert.equal(press(turn,key),'up',`${turn} rad aside, key ${key}`);
  assert.equal(press(2.6,false),null,'with his back to it he only hops');
  // The fork of an old olive, reached a little beside the middle, sliding along the bark.
  const off=addHold({x:X,z:Z-3,yaw:Math.PI,top:1.5,base:0,kind:'tree',radius:.45});
  for(const x of [-.3,-.12,.12,.3]){lab.build([[0,3,.42,.42,4,'tree']]);lab.place(x,1.2);rig.down('KeyW');for(let i=0;i<70;i++)w.update(1/60);const at=hero._before();rig.down('Space');w.update(1/60);w.update(1/60);const up=hero.vault?.climb?.l.kind;rig.up('Space');rig.up('KeyW');for(let i=0;i<200;i++)w.update(1/60);assert.equal(at?.kind,'tree',`${x} m beside the middle: the hint`);assert.equal(up,'tree',`${x} m beside the middle`);if(hero.vault){w.isCrouching=true;for(let i=0;i<200;i++)w.update(1/60)}}
  off();
});
test('why he leaves an ordinary wall alone is said once for each reason',()=>{
  const flags={};assert.match(behind('deep',flags),/long way down/);assert.equal(behind('deep',flags),null);assert.ok(behind('trap',flags));assert.equal(behind('rule',flags),null);
});
test('over a wall and down again no limb turns over from one picture to the next',()=>{
  const p=hero.motion.pose,N=['Thigh','Calf','UpperArm','Forearm','Hand'].flatMap(n=>['L_'+n,'R_'+n]),KEYS=['KeyW','ShiftLeft','Space'];
  for(const [deep,h,how] of [[2,.9,'stand'],[2,1.2,'stand'],[2,1.6,'stand'],[2,2.0,'stand'],[2,1.6,'jog'],[2,1.2,'run'],[.2,1.2,'run'],[.2,1.6,'jog']]){
    lab.build([]);lab.place();for(let i=0;i<60;i++)w.update(1/60);lab.wall(h,deep,{at:3});rig.down('KeyW');if(how==='run'){w._shiftAt=-1e4;rig.down('ShiftLeft')}
    let old=null,most=0,at='',jumps=null;for(let i=0;i<330;i++){
      if(jumps===null&&(how==='stand'?i===62:Z-w.worldPos.z>3-(how==='run'?1.25:.9))){jumps=i;rig.down('Space')}if(jumps!==null&&i===jumps+6)rig.up('Space');if(how==='stand'&&i===70)rig.up('KeyW');
      w.update(1/60);const now=N.map(n=>p.list[p.at[n]].q.clone());if(old&&jumps!==null)now.forEach((q,k)=>{const a=q.angleTo(old[k])*180/Math.PI;if(a>most){most=a;at=`${N[k]} at picture ${i-jumps}`}});old=now;
    }
    KEYS.forEach(k=>rig.up(k));assert.ok(jumps!==null);assert.ok(most<75,`${how}, ${h} m high, ${deep} m deep: ${most.toFixed(0)} degrees in one picture, ${at}`);
  }
});
test('up a step or a table-high terrace out of the run: no leg is thrown round, and his hips stay up when he stands there',()=>{
  const N=['L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot'],p=hero.motion.pose,all=[];let sinks=[0,''];
  // On stride 2.5 the foot meant for the top of the .6 m step was up at his hip a stride too early. The place he starts from and the foot he is on decide: from close by he is up before the stride is over, from far off he flew up with both feet at his hips.
  for(const [kind,h] of [['terrace',.6],['terrace',.79],['terrace',.8],['terrace',1.05],['block',1.05],['block',1.3]])for(const stride of h===.6?[0,1,2.5,2.75]:[0,1])for(const at of stride%1?[1.45,1.5,1.55,1.6,1.95,2.25,2.5]:[.30,.42,.66,1.38,1.74,2.22,2.58]){
    for(const c of ['KeyW','ShiftLeft','Space'])rig.up(c);hero.gesture=null;hero.vault=null;w._shiftAt=-1e4;const z=9+.6*stride;if(kind==='terrace')lab.build([],(x,b)=>b>z?h:0);else lab.build([[0,z+1.5,6,3,h]]);lab.place();
    for(let i=0;i<40;i++)w.update(1/60);rig.down('KeyW');rig.down('ShiftLeft');for(let i=0;i<500&&Z-w.worldPos.z<z-at;i++)w.update(1/60);
    rig.down('Space');let was=null,last=null,up=false,stands=0,worst=[0,''];const say=`${kind} of ${h} m from ${at.toFixed(2)} m, stride ${stride}`;
    for(let i=0;i<140&&stands<9;i++){if(i===4)rig.up('Space');const climbs=!!hero.vault;w.update(1/60);up||=w._isGrounded&&w._feetY>h-.02;if(up&&!hero.vault)stands++;const q=N.map(n=>p.Q(n).clone()),y=hero.motion.y+hero.motion.scale*p.P('Pelvis').y;
      if(was){const g=q.map((x,j)=>x.angleTo(was[j])*57.3),t=Math.max(...g);if(t>worst[0])worst=[t,`${say}: ${N[g.indexOf(t)]} in picture ${i}`];if(climbs&&!hero.vault&&last-y>sinks[0])sinks=[last-y,say]}
      was=q;last=y}
    assert(up,`${say}: he does not get up`);all.push(worst);
  }
  for(const c of ['KeyW','ShiftLeft'])rig.up(c);all.sort((a,b)=>b[0]-a[0]);const five=all.slice(0,5).map(([t,name])=>`${name} turns ${t.toFixed(0)} degrees`);
  console.log(`${all.length} climbs, ${all.filter(a=>a[0]>=50).length} of them over 50 degrees in one picture; the five worst:\n  ${five.join('\n  ')}\n  most his hips sink as he stands: ${(100*sinks[0]).toFixed(1)} cm, ${sinks[1]}`);
  assert(all[0][0]<50,five[0]);assert(sinks[0]<.04,`${sinks[1]}: his hips fall ${(100*sinks[0]).toFixed(0)} cm in the picture in which he stands`);
});
