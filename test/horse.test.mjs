import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed,saddled} from './support/hero-rig.mjs';
import {on} from '../src/game/bus.js';
import * as G from '../src/game/horse-gait.js';
import {acts,ride,table} from './support/ride.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {FloatingOrigin} from '../src/geo/enu.js';

const {HorseGait,gaits,SIZE}=G;
const go=(gait,spin=0,ground=()=>0)=>{
  const beats=[];let t=0;const g=new HorseGait({onHoof:f=>beats.push([f.i,t])});g.place(0,0,0,ground);
  let x=0,z=0,yaw=0,s=0,short=0,slide=0,down=[];const v=gaits[gait].speed,old=[];
  for(;t<11;t+=1/60){s=Math.min(v,s+2/60);yaw+=spin/60*s/v;x+=Math.sin(yaw)*s/60;z+=Math.cos(yaw)*s/60;g.update(1/60,{x,z,yaw,gait,ground});
    if(t>5){short=Math.max(short,g.short*SIZE);down.push(g.feet.filter(f=>f.mode==='down').length);g.feet.forEach((f,i)=>{if(f.mode==='down'&&old[i])slide=Math.max(slide,Math.hypot(f.X-old[i][0],f.Z-old[i][1]));old[i]=f.mode==='down'?[f.X,f.Z]:null})}}
  return {beats:beats.filter(b=>b[1]>6),short,slide,down,g};
};
test('walk has four even beats, trot two, canter three and a moment in the air',()=>{
  const w=go('walk');assert.ok(Math.min(...w.down)>=2);assert.deepEqual(w.beats.slice(0,8).map((b,i,a)=>(b[0]-a[0][0]+4)%4),[0,1,2,3,0,1,2,3]);
  const t=go('trot'),pairs=new Set(t.beats.map((b,i,a)=>a.filter(c=>Math.abs(c[1]-b[1])<.03).map(c=>c[0]).sort().join('')));assert.deepEqual([...pairs].sort(),['03','12']);
  const c=go('canter');assert.ok(c.down.filter(n=>!n).length/c.down.length>.12);assert.ok(c.down.filter(n=>n===4).length===0);
  // The gallop has four beats: hind, hind, fore, fore, and he is gathered in the air after them.
  const q=go('gallop'),i=q.beats.findIndex(b=>b[0]===0);assert.deepEqual(q.beats.slice(i,i+8).map(b=>b[0]),[0,2,1,3,0,2,1,3]);assert.ok(q.down.filter(n=>!n).length/q.down.length>.12);assert.ok(Math.max(...q.down)<=2);
});
test('a foreleg is straight before it lands, in every gait',()=>{
  for(const n of G.order){const {rows}=ride(G,{plan:[[11,n]]}),late=[];
    for(let i=60*8;i<rows.length;i++)for(const k of [1,3])if(rows[i].down[k]&&!rows[i-1].down[k])for(let b=1;b<=3;b++)late.push(rows[i-b].bent[k]);
    assert.ok(late.length>9&&Math.min(...late)>.985,`${n}: bent to ${Math.min(...late).toFixed(3)} just before it lands`)}
});
test('no change of gait, no halt and no turn is rougher than the gaits he passes through',()=>{
  const all=new Map(table(G)),calm=Object.fromEntries(G.order.map(n=>[n,all.get('steady '+n)]));
  for(const [name,r] of all){
    const a=acts[name],passed=[...new Set(r.rows.filter(q=>q.t>=a.from).map(q=>q.gait))].filter(n=>calm[n]),worst=k=>Math.max(...passed.map(n=>calm[n][k])),say=(k,most)=>assert.ok(r[k]<=most,`${name}: ${k} ${r[k].toFixed(1)}, at most ${most.toFixed(1)}`);
    say('up',1.5*worst('up')+(a.back?2:.5));say('hoof',1.5*worst('hoof'));
    // The trunk of a trotting horse does not tilt at all; going over to it he may as much as at a canter.
    say('pitch',Math.max(1.5*worst('pitch'),calm.canter.pitch));
    say('short',2.5);say('slip',0);say('odd',0);say('lost',.05);say('side',7);
  }
});
test('from any gait he comes to a stand on four legs that are under him',()=>{
  for(const [n,hard] of [['walk',0],['trot',0],['canter',0],['gallop',0],['trot',1],['canter',1],['gallop',1]]){
    const {rows,g}=ride(G,{plan:[[12,n],[9,'halt',{hard}]]}),stood=rows.findIndex(r=>r.t>12&&r.v===0);
    assert.ok(stood>0,n);const after=rows.slice(stood),still=after.findIndex((r,i)=>r.down.every(Boolean)&&after.slice(i).every(q=>q.down.every(Boolean)));
    assert.ok(still>=0&&still<60*2.2,`${n} ${hard}: still after ${(still/60).toFixed(1)} s`);assert.equal(g.gait,'halt');
    for(const f of g.feet){const [x,z]=g.local(f.X,f.Z);assert.ok(Math.hypot(x-f.x,z-f.j.H[1])<.10,`${f.name} stands ${Math.hypot(x-f.x,z-f.j.H[1]).toFixed(2)} from its place`)}
  }
});
test('no hoof slides and every leg reaches the ground, straight, in a turn and on a slope',()=>{
  for(const gait of G.order)for(const [spin,ground] of [[0,()=>0],[.5,()=>0],[0,(x,z)=>z*.14]]){const r=go(gait,spin,ground);assert.equal(r.slide,0);assert.ok(r.short<.035,`${gait} ${spin} short by ${(r.short*100).toFixed(1)} cm`)}
});
test('the hooves as they are drawn stand flat where they were planted, also leaning into a turn, on a slope and in a halt',async()=>{
  const horse=await saddled();
  for(const [name,plan,from,spin,k] of [['walk',[[8,'walk']],5,0,0],['trot',[[9,'trot']],7,0,0],['canter',[[11,'canter']],9,0,0],['gallop',[[13,'gallop']],11,0,0],['trot, turning',[[9,'trot']],7,.95,0],['canter, turning',[[11,'canter']],9,-.72,0],['gallop, turning',[[14,'gallop']],12,.5,0],['trot, uphill',[[9,'trot']],7,0,.14],['canter, turning on a slope',[[11,'canter']],9,.72,.10],['gallop, halt!',[[12,'gallop'],[4,'halt',{hard:1}]],11.9,0,0]]){
    const ground=(x,z)=>z*k,was=[];let sinks=0,floats=0,moves=0,lean=0,t=0;
    ride(G,{plan,spin,ground,each(g){
      horse.pose(g,1/60);if((t+=1/60)<from)return;lean=Math.max(lean,Math.abs(g.cant));
      for(const f of g.feet){
        // While he rolls over his toe the heel is up.
        if(f.mode==='air'||f.tip>.03){was[f.i]=null;continue}
        const s=horse.sole(f.i,ground),w=was[f.i];sinks=Math.max(sinks,-s.low);floats=Math.max(floats,s.low);if(w)moves=Math.max(moves,Math.hypot(s.x-w.x,s.z-w.z));was[f.i]=s;
      }
    }});
    assert.ok(sinks<.005&&floats<.012&&moves<.004,`${name}: sinks ${(sinks*100).toFixed(1)}, floats ${(floats*100).toFixed(1)}, moves ${(moves*100).toFixed(2)} cm in a frame`);
    if(/turning/.test(name))assert.ok(lean>.17&&lean<.31,`${name}: leans ${lean.toFixed(2)}`);
  }
});

const listeners={},add=(n,f)=>(listeners[n]??=[]).push(f),dom={addEventListener:add,style:{},requestPointerLock(){}};
globalThis.window??=globalThis;window.addEventListener=add;globalThis.document={addEventListener:add,body:{classList:{toggle(){},add(){},remove(){}}},getElementById:()=>null,querySelector:()=>null};
const {StreetWalkerController}=await import('../src/core/walker_controller.js'),{Hero}=await import('../src/game/hero.js'),{Horse,groundFor}=await import('../src/game/horse.js'),{body}=await dressed();
const fire=(n,code,key)=>{for(const f of listeners[n]??[])f({code,key,target:null,preventDefault(){}})},name=c=>c==='ShiftLeft'?'Shift':c==='Space'?' ':c==='AltLeft'?'Alt':c.replace('Key','').toLowerCase();
const down=c=>fire('keydown',c,name(c)),up=c=>fire('keyup',c,name(c)),press=c=>{down(c);up(c)};
const world=new AthensCollisionWorld(),engine={camera:new T.PerspectiveCamera(56),floatingOrigin:new FloatingOrigin(),renderer:{domElement:dom},setViewMode(){}};
let land=()=>0;
const w=new StreetWalkerController(engine,{target:new T.Vector3(),update(){}},{getWalkableY:(x,z)=>land(x,z),collisionWorld:world}),hero=new Hero(w),group=new T.Group();hero.embody(body,group);
const horse=hero.horse=new Horse(hero,group);hero.ready=true;
{const root=new T.Group();root.scale.setScalar(SIZE);horse.body={root,seat:new T.Vector3(0,1.09,-.13),withers:new T.Vector3(0,1.13,.14),bits:[new T.Vector3(.05,1.25,.7),new T.Vector3(-.05,1.25,.7)],pose(g){root.position.set(g.x,g.y,g.z);root.rotation.y=g.yaw},rein(){}};group.add(root)}
const tick=n=>{for(let i=0;i<n;i++)w.update(1/60)},heard=[];for(const n of ['mount','dismount','lead'])on(n,()=>heard.push(n));let hoofs=0;on('hoof',e=>{hoofs++;assert.ok(e.surface&&e.gait)});
// Far out on the Academy side, away from every gate.
const wrapTo=a=>Math.atan2(Math.sin(a),Math.cos(a));
const X=-1500,Z=-1900,start=(x,z,at=[1.4,.2])=>{for(const c of ['KeyW','ShiftLeft','AltLeft'])up(c);if(horse.ridden)horse.dismount(true);horse.state='none';w.enterAt(x,z,0,-.1);w.setThirdPerson(true);horse.put(x+at[0],z+at[1],Math.PI,'Korax');tick(20);heard.length=0};
test('E gets on outside the walls; Shift is a gait more, Alt one less; Space gets down',()=>{
  start(X,Z);assert.equal(groundFor(X,Z),'ride');assert.equal(hero.offer,'Get on Korax');press('KeyE');tick(330);
  assert.equal(hero.kind,'horse',horse.state+' '+horse.stage);assert.deepEqual(heard,['mount']);
  down('KeyW');tick(240);assert.ok(Math.abs(hero.speed-gaits.walk.speed*1.12)<.1,'walk '+hero.speed);assert.equal(horse.gait.gait,'walk');
  press('ShiftLeft');tick(200);assert.ok(Math.abs(hero.speed-3.5)<.1,'trot '+hero.speed);assert.equal(horse.gait.gait,'trot');
  press('ShiftLeft');tick(300);assert.ok(Math.abs(hero.speed-6.3)<.1,'canter '+hero.speed);assert.equal(horse.gait.gait,'canter');assert.ok(hoofs>40);
  press('ShiftLeft');tick(360);assert.ok(Math.abs(hero.speed-9.5)<.15,'gallop '+hero.speed);assert.equal(horse.gait.gait,'gallop');
  press('AltLeft');tick(240);assert.ok(Math.abs(hero.speed-6.3)<.1,'back to a canter '+hero.speed);
  press('AltLeft');tick(200);assert.ok(Math.abs(hero.speed-3.5)<.1);up('KeyW');tick(240);assert.ok(hero.speed<.05);
  assert.equal(w.toggleThirdPerson(),true,'the view stays behind him');
  press('Space');tick(100);assert.equal(hero.kind,'foot');assert.deepEqual(heard,['mount','dismount']);assert.ok(Math.hypot(w.worldPos.x-horse.x,w.worldPos.z-horse.z)>.55);
});
test('a gate brings him down, and inside the walls the horse is led',()=>{
  // From the west towards the Piraeus Gate at (-940,-477).
  start(-1010,-490);assert.equal(groundFor(-1010,-490),'ride');horse.yaw=Math.PI/2;press('KeyE');tick(330);assert.equal(hero.kind,'horse');
  w.yaw=-Math.PI/2;w._recenterTargetYaw=null;down('KeyW');press('ShiftLeft');for(let i=0;i<60*70&&hero.kind==='horse';i++){w.yaw=-Math.PI/2-.2;tick(1)}up('KeyW');tick(80);
  assert.equal(hero.kind,'foot');assert.equal(horse.state,'led');assert.equal(groundFor(w.worldPos.x,w.worldPos.z),'lead');
  down('KeyW');for(let i=0;i<60*12;i++){w.yaw=-Math.PI/2-.2;tick(1)}up('KeyW');tick(120);assert.ok(horse.near<2.6,'he follows, '+horse.near.toFixed(1)+' m off');
  assert.match(hero.offer,/^Let /);
});
test('the story can hand him over anywhere',()=>{
  start(X,Z);horse.away();assert.equal(hero.mount('korax'),true);tick(330);assert.equal(hero.kind,'horse');hero.dismount();tick(100);
  start(-767,-529);horse.away();assert.equal(hero.mount('korax'),true);assert.equal(horse.state,'led');horse.away();
});
test('through a dense crowd nobody is brushed, and he walks',()=>{
  start(X,Z);press('KeyE');tick(330);assert.equal(hero.kind,'horse');
  // Forty people on a road nine metres wide: half stand, half come towards him or go his way.
  let n=3;const roll=()=>(n=n*16807%2147483647)/2147483647,folk=[];
  const x0=horse.x,z0=horse.z;w.yaw=horse.yaw+Math.PI;const s=Math.sin(horse.yaw),c=Math.cos(horse.yaw);
  for(let i=0;i<40;i++){const on=7+roll()*38,off=(roll()-.5)*9,o={kind:'cyl',radius:.27,minY:0,maxY:1.7,tag:'person',cx:x0+s*on+c*off,cz:z0+c*on-s*off,v:i%2?0:(roll()<.5?-1:1)*(.8+.4*roll())};folk.push(o)}
  const drop=world.addDynamicProvider(()=>folk);let least=9,fast=0,moved=0;
  down('KeyW');press('ShiftLeft');press('ShiftLeft');
  for(let i=0;i<60*75;i++){
    w.yaw=horse.yaw+Math.PI+wrapTo(Math.atan2(x0+s*60-horse.x,z0+c*60-horse.z)-horse.yaw);tick(1);
    // Walkers do as in folk-life.js: aside, off his line.
    const h=horse.path;for(const o of folk)if(o.v){const dx=o.cx-h.x,dz=o.cz-h.z,on=dx*h.fx+dz*h.fz,off=dx*h.fz-dz*h.fx;o.cx+=s*o.v/60;o.cz+=c*o.v/60;if(on>-1.6&&on<h.far&&Math.abs(off)<1.75){const k=(off<0?-1:1)*.6/60;o.cx+=h.fz*k;o.cz-=h.fx*k}}
    const on=(horse.x-x0)*s+(horse.z-z0)*c;moved=Math.max(moved,on);if(on>8&&on<40)fast=Math.max(fast,hero.speed);
    for(const o of folk)least=Math.min(least,Horse.gap(horse.x,horse.z,Math.sin(horse.yaw),Math.cos(horse.yaw),{x:o.cx,z:o.cz,r:.27}));
  }
  up('KeyW');drop?.();folk.length=0;console.log('least gap',least.toFixed(2),'fastest',fast.toFixed(1),'came',moved.toFixed(0));
  assert.ok(least>0,'gap '+least.toFixed(2));assert.ok(fast<2.6);assert.ok(moved>45,'came '+moved.toFixed(0)+' m');
});
test('at a gallop he comes to a stand before a man in his way, or goes round him; a man who steps out late is not ridden down either',()=>{
  // name, metres ahead, his pace, metres to the side, and how near the horse is when he sets out (-1: he comes towards him all the time)
  for(const [name,at,step,off,when] of [['stands on the road',60,0,0,0],['steps out late',60,1.5,3,14],['steps out at the last moment',60,1.5,3,10],['runs across',60,2.6,4,16],['walks across',70,1.3,5,22],['comes towards him',90,1.4,0,-1]]){
    start(X,Z);press('KeyE');tick(330);assert.equal(hero.kind,'horse');
    const x0=horse.x,z0=horse.z,s=Math.sin(horse.yaw),c=Math.cos(horse.yaw);w.yaw=horse.yaw+Math.PI;
    const o={kind:'cyl',radius:.27,minY:0,maxY:1.7,tag:'person',cx:x0+s*at+c*off,cz:z0+c*at-s*off};let on=true;const drop=world.addDynamicProvider(()=>on?[o]:[]);
    down('KeyW');for(let i=0;i<3;i++){press('ShiftLeft');tick(4)}let least=9,fast=0,hit=0;
    for(let i=0;i<60*14;i++){
      const far=(o.cx-horse.x)*s+(o.cz-horse.z)*c;if(when<0){o.cx-=s*step/60;o.cz-=c*step/60}else if(step&&far<when){o.cx-=c*step/60;o.cz+=s*step/60}
      w.yaw=horse.yaw+Math.PI+wrapTo(Math.atan2(x0+s*200-horse.x,z0+c*200-horse.z)-horse.yaw);tick(1);fast=Math.max(fast,hero.speed);
      const g=Horse.gap(horse.x,horse.z,Math.sin(horse.yaw),Math.cos(horse.yaw),{x:o.cx,z:o.cz,r:.27});if(g<least){least=g;hit=hero.speed}
    }
    up('KeyW');tick(200);on=false;drop?.();console.log(name,'fastest',fast.toFixed(1),'least gap',least.toFixed(2),'at',hit.toFixed(1),'m/s');
    assert.ok(fast>8.5,'he galloped '+fast.toFixed(1));assert.ok(least>.6&&(hit<4.2||least>1),`${name}: gap ${least.toFixed(2)} at ${hit.toFixed(1)} m/s`);
  }
});
test('past people who leave him room he canters on: only who is in his way, or three together, slow him, and behind them he takes up his gait again',()=>{
  const past=(off,gap)=>{
    start(X,Z);press('KeyE');tick(330);const x0=horse.x,z0=horse.z,s=Math.sin(horse.yaw),c=Math.cos(horse.yaw),folk=[];
    for(let i=0;i<7;i++){const on=34+i*gap,o=off*(i%2?1:-1);folk.push({kind:'cyl',radius:.27,minY:0,maxY:1.7,tag:'person',cx:x0+s*on+c*o,cz:z0+c*on-s*o})}
    let on=true;const drop=world.addDynamicProvider(()=>on?folk:[]);let slow=99,least=9;down('KeyW');for(let i=0;i<3;i++){press('ShiftLeft');tick(4)}
    for(let i=0;i<60*30;i++){w.yaw=horse.yaw+Math.PI+wrapTo(Math.atan2(x0+s*300-horse.x,z0+c*300-horse.z)-horse.yaw);tick(1);const at=(horse.x-x0)*s+(horse.z-z0)*c;if(at>38&&at<30+6*gap)slow=Math.min(slow,hero.speed);for(const o of folk)least=Math.min(least,Horse.gap(horse.x,horse.z,Math.sin(horse.yaw),Math.cos(horse.yaw),{x:o.cx,z:o.cz,r:.27}))}
    const after=hero.speed;up('KeyW');tick(240);on=false;drop?.();return {slow,least,after};
  };
  const wide=past(4.1,9),near=past(2.2,9),tight=past(1.45,9),many=past(2.2,3);console.log('past people at 4.1 m:',wide.slow.toFixed(1),' 2.2 m:',near.slow.toFixed(1),' 1.45 m:',tight.slow.toFixed(1),' many:',many.slow.toFixed(1),'m/s; least gap',Math.min(wide.least,near.least,tight.least,many.least).toFixed(2));
  assert.ok(wide.slow>8.5&&near.slow>5.5&&tight.slow<4.6&&many.slow<2.2);for(const r of [wide,near,tight,many]){assert.ok(r.least>.35,'gap '+r.least.toFixed(2));assert.ok(r.after>9,'afterwards '+r.after.toFixed(1))}
});
test('nobody gets down from a galloping horse: he is pulled up first, within twelve metres',()=>{
  start(X,Z);press('KeyE');tick(330);down('KeyW');for(let i=0;i<3;i++){press('ShiftLeft');tick(4)}tick(420);assert.ok(hero.speed>9);up('KeyW');
  const x=horse.x,z=horse.z;press('Space');tick(1);assert.equal(horse.state,'ridden');let most=0,was=hero.speed;for(let i=0;i<60*4&&hero.kind==='horse';i++){tick(1);if(was>.3)most=Math.max(most,(was-hero.speed)*60);was=hero.speed}
  tick(100);assert.equal(hero.kind,'foot');const way=Math.hypot(horse.x-x,horse.z-z);assert.ok(way>6&&way<12.5,'stood after '+way.toFixed(1)+' m');assert.ok(most<7,'checked with '+most.toFixed(1)+' m/s2');
});
test('the hand taken back at a gallop reins him in on his own line; held on, he steps back; only a new press turns him round, on the spot',()=>{
  start(X,Z);press('KeyE');tick(330);down('KeyW');for(let i=0;i<3;i++){press('ShiftLeft');tick(4)}tick(420);assert.ok(hero.speed>9);up('KeyW');
  const {x,z,yaw}=horse;down('KeyS');let t=0;while(Math.abs(horse.speed)>.01&&t<240){tick(1);t++}const way=Math.hypot(horse.x-x,horse.z-z);assert.ok(way>6&&way<14,'stood after '+way.toFixed(1)+' m');
  const sx=horse.x,sz=horse.z;tick(20);assert.ok(Math.hypot(horse.x-sx,horse.z-sz)<.02,'first he stands');tick(150);
  const back=(sx-horse.x)*Math.sin(yaw)+(sz-horse.z)*Math.cos(yaw);assert.ok(back>.6&&back<2.2,'back '+back.toFixed(2)+' m');assert.ok(Math.abs(wrapTo(horse.yaw-yaw))<.06,'turned by '+wrapTo(horse.yaw-yaw));
  up('KeyS');tick(60);assert.ok(Math.abs(horse.speed)<.01,'let go he stands');
  // About the forehand: the shoulders stay, the croup goes round.
  const fore=()=>[horse.x+Math.sin(horse.yaw)*.35,horse.z+Math.cos(horse.yaw)*.35],[fx,fz]=fore();let off=0;down('KeyS');
  for(let i=0;i<240;i++){tick(1);if(Math.abs(wrapTo(horse.yaw-yaw))<1.3){const [a,b]=fore();off=Math.max(off,Math.hypot(a-fx,b-fz))}}up('KeyS');
  assert.ok(Math.abs(wrapTo(horse.yaw-yaw))>2.4,'a new press: turned by '+wrapTo(horse.yaw-yaw));assert.ok(off<.2,'the shoulders went '+off.toFixed(2)+' m');
});
test('sent on he first gathers himself, and does not slide away under his standing legs',()=>{
  start(X,Z);press('KeyE');tick(330);const {x,z}=horse;for(let i=0;i<2;i++){press('ShiftLeft');tick(1)}down('KeyW');let coil=0,first=null;
  for(let i=0;i<60;i++){tick(1);coil=Math.max(coil,horse.gait.coil??0);if(first===null&&horse.speed>.02)first=i}up('KeyW');
  assert.ok(coil>.3,'gathered '+coil);assert.ok(first>=3&&first<22,'went after '+first+' frames');assert.ok(Math.hypot(horse.x-x,horse.z-z)>.4);
});
test('he pulls up before a wall by himself, evenly, his nose clear of it',()=>{
  for(const shifts of [3,1]){
    const x=X+500+60*shifts;start(x,Z);press('KeyE');tick(330);const s=Math.sin(horse.yaw),c=Math.cos(horse.yaw),far=70;assert.ok(Math.abs(s)<.05);
    world.addOBB({cx:horse.x,cz:horse.z+c*far,halfW:30,halfD:.4,minY:0,maxY:3});const wall=horse.z+c*(far-.4);down('KeyW');for(let i=0;i<shifts;i++){press('ShiftLeft');tick(4)}
    let nose=99,most=0,was=0,slow=0;for(let i=0;i<60*26;i++){tick(1);nose=Math.min(nose,(wall-horse.z)*c-1.25*Math.cos(horse.yaw)*c);most=Math.max(most,(was-horse.speed)*60);was=horse.speed;if(nose<3&&was<.05&&++slow>5)break}up('KeyW');
    assert.ok(nose>.1&&nose<1.6,shifts+': nose '+nose.toFixed(2)+' m from the wall');assert.ok(most<5.6,'pulled up with '+most.toFixed(1));
  }
});
test('the story keeps him in his place until it hands him over, and he goes home by himself',()=>{
  start(-767,-529);horse.away();assert.ok(horse.expect(-765.6,-529,2.6,'Korax'));w.enterAt(-767,-529,0,-.1);tick(10);
  assert.equal(hero.offer??null,null,'not to be taken yet');assert.equal(hero.mount('korax'),true);assert.equal(horse.state,'led');
  horse.unexpect();assert.equal(horse.state,'led','he is out with Lykos');
  const wy=w.yaw;down('KeyW');tick(420);up('KeyW');tick(60);void wy;const out=Math.hypot(horse.x+765.6,horse.z+529);assert.ok(out>5,'led '+out.toFixed(1)+' m');
  assert.ok(horse.expect(-765.6,-529,2.6));assert.equal(horse.state,'led','still out');assert.ok(horse.sendHome());assert.equal(horse.state,'home');tick(60*40);
  assert.equal(horse.state,'stand');assert.ok(Math.hypot(horse.x+765.6,horse.z+529)<.45);assert.ok(Math.abs(wrapTo(horse.yaw-2.6))<.1);assert.equal(hero.offer??null,null);
  horse.unexpect();assert.equal(horse.state,'none');
});
test('a led horse does not climb a terrace, but takes stairs',()=>{
  for(const [name,rise,up] of [['terrace',d=>d>4?1.6:0,false],['stairs',d=>d>4?Math.min(1.6,Math.floor((d-4)/.4+1)*.16):0,true]]){
    start(-767,-529);const z0=w.worldPos.z;land=(x,z)=>rise(z0-z);horse.away();hero.mount('korax');assert.equal(horse.state,'led');
    let hop=0,y=0;w.yaw=0;down('KeyW');for(let i=0;i<60*9;i++){w.yaw=0;if(!up&&z0-w.worldPos.z>3.4&&z0-w.worldPos.z<4.3){w.enterAt(w.worldPos.x,z0-5,0,-.1)}tick(1);const g=land(horse.x,horse.z);hop=Math.max(hop,Math.abs(g-y));y=g}fire('keyup','KeyW','w');
    if(up)assert.ok(z0-horse.z>7,name+' '+(z0-horse.z).toFixed(1));else assert.ok(z0-horse.z<4.05,name+' '+(z0-horse.z).toFixed(1));assert.ok(hop<.35,name+' hop '+hop);
    horse.away();land=()=>0;
  }
});
test('he is not lost at a house corner or in a narrow lane',()=>{
  const x0=-767,z0=-529,box=(cx,cz,halfW,halfD)=>world.addOBB({cx:x0+cx,cz:z0+cz,halfW,halfD,minY:0,maxY:3});
  start(x0,z0);box(-5.5,-8,4.6,.2);box(3.6,-7,2.7,3);box(-3.2,-12.6,5,.2);   // two turns, a gap of 1.8 m
  horse.away();hero.mount('korax');assert.equal(horse.state,'led');let far=0,close=9;down('KeyW');down('ShiftLeft');
  for(const [tx,tz] of [[-.1,-5],[-.1,-10.3],[-9,-10.3],[-9.6,-16]]){for(let i=0;i<60*30;i++){const p=w.worldPos,dx=x0+tx-p.x,dz=z0+tz-p.z;if(Math.hypot(dx,dz)<.4)break;w.yaw=Math.atan2(-dx,-dz);tick(1);far=Math.max(far,horse.near)}close=Math.min(close,Math.hypot(x0+tx-w.worldPos.x,z0+tz-w.worldPos.z));assert.ok(Math.hypot(x0+tx-w.worldPos.x,z0+tz-w.worldPos.z)<.5,`came to ${tx},${tz}`)}
  up('ShiftLeft');up('KeyW');tick(240);assert.equal(horse.state,'led');assert.ok(far<4.2,'rope '+far.toFixed(1));assert.ok(horse.near<2.6,'with him '+horse.near.toFixed(1));
});
test('facing a wall with the rope tight, he still comes round to the man',()=>{
  const x0=-767,z0=-440;start(x0,z0);horse.away();hero.mount('korax');world.addOBB({cx:x0+1.6,cz:z0-3.2,halfW:1.5,halfD:.2,minY:0,maxY:3});
  down('KeyW');w.yaw=0;for(let i=0;i<60*5;i++)tick(1);
  // Set him on the wrong side with his nose to the stone.
  horse.x=x0+1.6;horse.z=z0-2.2;horse.yaw=Math.PI/2;w.enterAt(x0-.2,z0-4.6,0,-.1);for(let i=0;i<20;i++)horse.trail.unshift([x0+.4-i*.03,z0-2-i*.13]);
  for(let i=0;i<60*12;i++){w.yaw=0;tick(1)}up('KeyW');assert.equal(horse.state,'led');assert.ok(w.worldPos.z<z0-9,'they went on '+(w.worldPos.z-z0).toFixed(1));assert.ok(horse.near<3.4);
});

test('a led horse comes along when Lykos is carried across the map',()=>{
  for(const [x,z] of [[X+60,Z],[X+400,Z-90],[-767,-529]]){
    start(X,Z);press('KeyE');if(horse.state!=='led'){horse.away();horse.put(X+1.4,Z,Math.PI);horse._take()}
    tick(30);assert.equal(horse.state,'led');
    world.addOBB({cx:x+3.2,cz:z,halfW:1,halfD:4,minY:-1,maxY:3,tag:'test'});
    w.enterAt(x,z,.4,-.1);tick(3);assert.equal(horse.state,'led',`${x}`);assert.ok(horse.near<3.2,'he is '+horse.near.toFixed(1)+' m off');
    for(const k of [-.8,0,.8])assert.equal(world.resolveCapsule(horse.x+Math.sin(horse.yaw)*k,horse.z+Math.cos(horse.yaw)*k,0,.4,1.5).hitTag==='test',false,'not in the wall');
    down('KeyW');tick(240);up('KeyW');tick(120);assert.ok(horse.near<3,'and follows');horse.away();
  }
});
test('left standing beside a wall he never shuts Lykos in',()=>{
  // Walls in the four quarters round one man: right beside him, a corner, a lane, a dead end.
  const sets=[[[-.55,0,.1,6]],[[-.55,0,.1,6],[0,-1.3,6,.1]],[[-.55,0,.1,6],[1.75,0,.1,6]],[[-.55,0,.1,6],[1.95,0,.1,6],[0,-1.5,6,.1]]];let moved=0,n=0;
  for(const set of sets)for(const [ox,oz,yaw] of [[.72,-.3,0],[.72,.3,Math.PI],[.75,0,0],[.75,-.2,Math.PI]]){
    const x0=-1500+40*++n,z0=-2300;for(const [a,b,c,d] of set)world.addOBB({cx:x0+a,cz:z0+b,halfW:c,halfD:d,minY:-1,maxY:3});
    start(x0,z0,[ox,oz]);horse.yaw=yaw;w.enterAt(x0,z0,0,-.1);horse.x=x0+ox;horse.z=z0+oz;horse.state='led';horse.gait.place(horse.x,horse.z,yaw,()=>0);
    const at=[horse.x,horse.z];horse._stand();for(let i=0;i<60*12&&horse.state==='aside';i++)tick(1);
    if(horse.state==='led')continue;assert.equal(horse.state,'stand');if(Math.hypot(horse.x-at[0],horse.z-at[1])>.3)moved++;
    // Walk off: in one of eight directions, or round a corner, he gets away.
    let far=0;for(const a of [0,Math.PI,.8,-.8,2.4,-2.4,1.6,-1.6]){w.yaw=a;down('KeyW');for(let i=0;i<90;i++){w.yaw=a;tick(1);far=Math.max(far,Math.hypot(w.worldPos.x-x0,w.worldPos.z-z0))}up('KeyW')}
    assert.ok(far>1.9,`set ${sets.indexOf(set)} yaw ${yaw.toFixed(1)}: only ${far.toFixed(2)} m`);
  }
  assert.ok(moved>0,'somewhere he had to step aside');horse.away();
});
test('there is one Korax: the stand-in leaves when the hero\'s horse comes',async()=>{
  const {oneKorax}=await import('../src/game/story-props.js'),herd=[],at={__FOLK:{herds:{herd,add:(...a)=>{const b={a};herd.push(b);return b}}},__GAME:{hero:null}};
  const g=oneKorax(-767.6,-529.6,2.6,at);assert.equal(herd.length,1);g.check();assert.equal(herd.length,1);
  start(-767,-529);horse.name='the horse';horse._take();horse.home=null;horse.out=false;at.__GAME.hero=hero;g.check();assert.equal(herd.length,1,'another horse is in his hand');
  assert.equal(hero.mount('korax'),true);g.check();assert.equal(herd.length,0);g.check();assert.equal(herd.length,0);
  horse.away();horse.home=null;const h=oneKorax(-767.6,-529.6,2.6,at);assert.equal(herd.length,0);assert.equal(horse.state,'stand');h.gone();assert.equal(horse.state,'none');
  // He leads Korax already when the story asks for him.
  start(-767,-529);horse.home=null;horse.out=false;horse.name='Korax';horse._take();const l=oneKorax(-767.6,-529.6,2.6,at);assert.equal(herd.length,0,'a second Korax');assert.equal(horse.state,'led');l.gone();horse.away();horse.home=null;
});
test('for a film he comes in at a canter, is on his mark when the shot begins, and is gone after it',async()=>{
  const {FilmLykos}=await import('../src/game/film-lykos.js');start(X,Z);const f=new FilmLykos(w,hero,{ride:{path:[[X,Z],[X+20,Z-40]],gait:'canter'}});
  for(let i=0;i<30;i++)f.step(1/30);assert.ok(!f.there&&hero.speed<.05,'he waits for the word');
  f.go();let n=0;while(!f.there&&n++<400)f.step(1/30);
  assert.ok(Math.hypot(w.worldPos.x-X,w.worldPos.z-Z)<.4);assert.equal(horse.gait.gait,'canter');assert.ok(Math.abs(hero.speed-6.3)<.1,''+hero.speed);
  f.step(1);assert.ok(Math.abs(Math.hypot(w.worldPos.x-X,w.worldPos.z-Z)-6.4)<.5,'one long step of a preview goes as far as thirty short ones');
  f.done();assert.equal(hero.kind,'foot');assert.equal(horse.state,'none');assert.equal(w.active,false);assert.equal(w.autoWalk,null);
});
test('handed over beside a rail he does not stand in it',()=>{
  start(X,Z);horse.away();const rail={kind:'box',cx:X,cz:Z+1.7,halfW:3,halfD:.1,cosR:1,sinR:0,minY:-1,maxY:1.4,tag:'rail'};let on=true;world.addDynamicProvider(()=>on?[rail]:[]);
  hero.motion.yaw=0;assert.equal(hero.mount('korax'),true);
  const s=Math.sin(horse.yaw),c=Math.cos(horse.yaw);for(const k of [-.8,0,.8])assert.equal(world.resolveCapsule(horse.x+s*k,horse.z+c*k,0,.3,1.5).hitCount,0,'at '+k);
  on=false;horse.away();
});
test('between two graves he makes himself narrow, comes through, and is wide again after',()=>{
  // The gap is 1.12 m: too narrow for his usual 1.24, wide enough for a horse.
  const X2=X+900,slab=k=>({kind:'box',cx:X2+k*(.56+1.5),cz:Z,halfW:1.5,halfD:1.2,cosR:1,sinR:0,minY:-1,maxY:3,tag:'grave:stone'}),two=[slab(1),slab(-1)];let on=true;world.addDynamicProvider(()=>on?two:[]);
  if(horse.ridden)horse.dismount(true);w.enterAt(X2,Z+5,0,-.1);w.setThirdPerson(true);horse.put(X2,Z+5,Math.PI,'Korax');horse.state='ridden';hero.kind='horse';horse.u=1;horse.want=horse.speed=horse.balk=horse.skirt=0;
  down('KeyW');let least=9;for(let i=0;i<60*20&&w.worldPos.z>Z-6;i++){w.yaw=0;w.update(1/60);least=Math.min(least,w.playerRadius)}
  for(let i=0;i<60;i++)w.update(1/60);up('KeyW');
  assert.ok(w.worldPos.z<Z-5,'he stands at '+(w.worldPos.z-Z).toFixed(1));assert.ok(least<.56);assert.equal(w.playerRadius,.62);
  on=false;horse.dismount(true);horse.away();
});
