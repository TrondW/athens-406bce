// Jars that can be knocked over (src/world/jars). They rock, tip, roll and come
// to rest; none goes into a wall; nobody is held up by one; what is in them is
// settled by the jar and the day; and on the next day all is in its place.
import test from 'node:test';import assert from 'node:assert/strict';
import {BatchedMesh,BoxGeometry,Color,Group,InstancedMesh,InterleavedBuffer,InterleavedBufferAttribute,Matrix4,MeshStandardMaterial,Quaternion,Vector3} from 'three';
import {feelRig} from './support/feel.mjs';
import {shape,rings,edge,Patch,Body,Rocker} from '../src/world/jars/jar-body.js';
import {cut,pieces,small,outside,reading,LOOSE} from '../src/world/jars/jar-parts.js';
import {breaks,brittle,contents,hidden,things,hash} from '../src/world/jars/fate.js';
import {createJars} from '../src/world/jars/jars.js';
import {transportAmphora} from '../src/city/street-jars.js';
import {frontModel,standing} from '../src/world/house-front-kit.js';
import {surfaced} from '../src/world/sanctuary-surface.js';
import {on} from '../src/game/bus.js';

const set=cut('jars',1),[amphora,,,jar,pot]=set.jars;
test('a set knows its own jars, corner for corner as it is drawn',()=>{
  for(const name in LOOSE)for(const seed of [0,1]){
    const mine=cut(name,seed),old=frontModel(standing,name,seed);assert.deepEqual(mine.geometry.attributes.position.array,old.attributes.position.array);assert.equal(mine.jars.length,LOOSE[name]);
    const p=old.attributes.position,v=new Vector3();for(const j of mine.jars){const back=j.pose.clone().invert();let out=0;for(let i=j.from;i<j.from+j.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(back);out=Math.max(out,Math.hypot(v.x,v.z))}
      assert.ok(out<.17+.03&&out>=Math.max(...j.outline.map(o=>o[0]))*.98,name+' '+j.kind+': '+out)}
  }
  assert.deepEqual(set.jars.map(j=>j.kind),['amphora','amphora','amphora','jar','pot']);assert.ok(set.jars[0].handles.length===2&&set.jars[3].lid);
});
test('a push sets it rocking, a hard one takes it over; it lies down, rolls a little and sleeps',()=>{
  for(const def of [amphora,jar,pot])for(const slope of [0,.06,.14])for(const [hard,over] of [[.8,false],[1.25,true],[1.9,true]]){
    const f=shape(def.outline,{handles:def.handles}),r=new Rocker(f,f.foot<.03?{lean:.27}:{}),land=x=>-slope*x,F=new Vector3(0,0,0),Q=new Quaternion();r.knock(1,0,hard,.3);let t=0,far=0;
    while(!r.over&&r.moving&&t<6){r.step(1/60);t+=1/60;far=Math.max(far,r.tilt)}
    assert.equal(r.over,over);if(!over){assert.ok(t<3&&far>.04,`rocks ${far.toFixed(2)} for ${t.toFixed(1)} s`);assert.equal(r.tilt,0);continue}
    assert.ok(t>.05&&t<1.2);const b=r.fall(F,Q,hard>1.5?.9:.1),patch=new Patch(x=>land(x)),a=new Vector3();let T=0,deep=0;
    while(!b.asleep&&T<12){b.step(1/60,patch);T+=1/60;a.set(0,1,0).applyQuaternion(b.q);for(const [R,y] of f.rings)deep=Math.max(deep,land(b.p.x+a.x*y)-(b.p.y+a.y*y-R*Math.sqrt(1-a.y*a.y)))}
    assert.ok(b.asleep&&T>.6&&T<8,`${def.kind} on ${slope}: ${T.toFixed(1)} s`);assert.ok(deep<.035,'into the ground by '+deep);assert.ok(Math.abs(a.y)<.62,'it lies: '+a.y.toFixed(2));assert.ok(b.p.length()<2.4);
  }
});
test('down steps, against a wall: it ends on the ground and outside the wall',()=>{
  const f=shape(jar.outline),stairs=x=>-.18*Math.max(0,Math.min(6,Math.floor(x/.32))),wall={kind:'obb',cx:0,cz:.75,halfW:9,halfD:.3,cosR:1,sinR:0,minY:-3,maxY:3},e={};
  for(let i=0;i<12;i++){const w=i*.5,r=new Rocker(f);r.knock(Math.cos(w),Math.sin(w),1.5,i%3-1);while(!r.over)r.step(1/60);const b=r.fall(new Vector3(-.1,0,0),new Quaternion(),1.2),patch=new Patch(stairs);let T=0;while(!b.asleep&&T<14){b.step(1/60,patch,()=>[wall]);T+=1/60}
    assert.ok(b.asleep,'still going');assert.ok(edge(wall,b.p.x,b.p.z,e).out>.1,'in the wall: '+e.out);assert.ok(b.p.y>stairs(b.p.x)-.02&&b.p.y<stairs(b.p.x)+.55,`${b.p.y} over ${stairs(b.p.x)}`)}
});
test('its sherds have two sides, a raw edge, and make up the jar again',()=>{
  for(const def of [amphora,jar,pot,{...reading(transportAmphora()),colour:[.4,.2,.1]}]){
    const list=pieces(def),h=def.outline.at(-1)[1];assert.ok(list.length>=9&&list.length<=15,list.length+' pieces');let n=0;
    for(const s of list){n+=s.geometry.attributes.position.count;assert.ok(!s.geometry.attributes.position.array.some(v=>v!==v));assert.ok(s.points.length>=3&&s.size>.01&&s.size<.4*Math.max(h,.6))}
    assert.ok(n<11000,n+' corners');const area=g=>{const p=g.attributes.position,a=new Vector3(),b=new Vector3(),c=new Vector3();let s=0;for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);s+=b.cross(c).length()/2}return s};
    let skin=0;const o=def.outline;for(let i=1;i<o.length;i++)skin+=Math.PI*(o[i][0]+o[i-1][0])*Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]);
    const all=list.reduce((s,q)=>s+area(q.geometry),0)/skin;assert.ok(all>1.85&&all<2.75,'outside and inside: '+all.toFixed(2));
  }
  for(const k in small)assert.ok(small[k]().attributes.position.count>20,k);
});
test('what is in it is settled by the jar and the day, seldom anything, and trying again helps nobody',()=>{
  let found=0,coins=0,rings_=0;const kinds=new Set(),N=6000;
  for(let i=0;i<N;i++){const key='j'+i,t=hidden('jar',key,40);assert.equal(t,hidden('jar',key,40));if(t){found++;kinds.add(t);if(t==='obol')coins++;if(t==='ring')rings_++}assert.equal(contents('jar',key),contents('jar',key))}
  assert.ok(found/N>.05&&found/N<.11,'one in '+(N/found).toFixed(0));assert.ok(coins/N<.02);assert.ok(rings_/N<.01);assert.equal(kinds.size,things.length);
  let walk=0,run=0,big=0;for(let i=0;i<N;i++){const o={kind:'jar',h:.56};walk+=breaks('j'+i,3,o);run+=breaks('j'+i,3,{...o,ran:true});big+=breaks('j'+i,3,{kind:'jar',h:.95,ran:true})}
  assert.ok(walk/N>.15&&walk/N<.35&&run>walk*1.6&&big<run*.7,[walk,run,big].join());assert.ok(brittle({kind:'pot',h:.3,ran:true,drop:3})<=.95);
});

// ---- in a street, with the real hero ----
const rig=await feelRig(),{walker:w,hero}=rig,world=w.collisionWorld,X=-1500,Z=-1900,heard=[];
for(const e of ['knock','jar','clack'])on(e,o=>heard.push([e,o.what??o.force??'',o.kind]));
world.addOBB({cx:X-.9-2,cz:Z,halfW:2,halfD:60,rotY:0,minY:-1,maxY:4,tag:'house'});
/** Sets along a wall on his left, a third of a metre into the street; the wall looks along +x. */
function street(places,{name='jars'}={}){
  const root=new Group(),loose=places.map(([z,x=-.9],i)=>({name,seed:i%2,base:new Matrix4().makeRotationY(Math.PI/2).setPosition(X+x,0,Z+z),near:false,open:false,n:-1})),lent=[],fronts={loose,lend:(f,o)=>{f.open=o;lent.push(o)}};
  const jars=createJars({root,walker:w,collision:world,fronts});return {root,jars,lent,loose};
}
let live=null;const start=(x,keys)=>{for(const k of ['KeyW','ShiftLeft','AltLeft','KeyD','KeyA'])rig.up(k);rig.land(()=>0);w.enterAt(X+x,Z,0,-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;heard.length=0;for(let i=0;i<30;i++)step();for(const k of keys)rig.down(k)};
const step=()=>{w.update(1/60);live?.jars.update(1/60)};
// He goes far away, so that none of these jars stays in anybody's way in the next test.
const off=s=>{w.enterAt(X+300,Z+300,0,-.1);for(let i=0;i<900&&(i<30||s.jars.near.length);i++)s.jars.update(1/60);live=null;
  assert.equal(s.jars.near.length,0,'a herm carries him off, and the jars stay near');assert.ok(!world._collect(X-2,X+2,Z-12,Z).some(c=>c.tag==='person:jar'),'nobody is there and a jar still stops people')};
test('nobody near: the sets stay in the batch, and no jar costs a thing',()=>{
  live=street([[-40],[-60]]);start(0,[]);for(let i=0;i<60;i++)step();assert.equal(live.jars.stats.open,0);assert.equal(live.root.children[0].children.length,0);off(live);
});
test('he brushes along a wall with jars: they rock and tip, he gets by, and all of it comes to rest outside the wall',()=>{
  for(const keys of [['KeyW'],['KeyW','ShiftLeft']]){
    live=street([[-5],[-8.2],[-11.4]]);start(-.30,keys);let t=0;while(w.worldPos.z>Z-14&&t<12){step();t+=1/60}for(const k of keys)rig.up(k);assert.ok(t<11,'held up: '+t.toFixed(1)+' s');
    for(let i=0;i<60*9;i++)step();const e={},wall={kind:'obb',cx:X-2.9,cz:Z,halfW:2,halfD:60,cosR:1,sinR:0};
    const all=live.jars.items.flatMap(i=>i.pieces),struck=all.filter(o=>o.mesh||o.state==='gone');assert.ok(struck.length>=3,struck.length+' were touched');
    for(const o of all){if(!o.body)continue;assert.ok(o.body.asleep,'still moving');assert.ok(edge(wall,o.body.p.x,o.body.p.z,e).out>.02,'in the wall '+e.out)}
    if(keys.length>1)assert.ok(heard.some(h=>h[0]==='jar'&&h[1]==='over'),'at a run some go over');assert.ok(heard.some(h=>h[0]==='knock'));assert.ok(live.jars.heaps.every(h=>!h.awake));off(live);
  }
});
test('nobody is held up by jars in a narrow lane, at any pace',()=>{
  const other={kind:'obb',cx:X+.55+.5,cz:Z-6,halfW:.5,halfD:6,cosR:1,sinR:0,minY:-1,maxY:4,tag:'house',isPassable:null,blocksCamera:false};let lane=true;world.addDynamicProvider(()=>lane?[other]:[]);
  for(const keys of [['KeyW'],['KeyW','ShiftLeft'],['KeyW','AltLeft']]){live=street([[-5],[-6.4],[-7.8]]);start(-.17,keys);let t=0;while(w.worldPos.z>Z-10&&t<30){step();t+=1/60}assert.ok(t<28,`${keys}: stands at ${(w.worldPos.z-Z).toFixed(2)}`);off(live)}
  lane=false;
});
test('on the next day everything stands in its place; what broke is missing for some days and then there again',()=>{
  live=street([[-5]]);start(.6,[]);const {jars,lent}=live;jars.dawn(50);for(let i=0;i<20;i++)step();w.enterAt(X,Z-3.4,0,-.1);for(let i=0;i<20;i++)step();const it=jars.items[0];assert.ok(jars.near.includes(it));
  let broke=null;for(const o of it.pieces){jars.hit(o,1,0,5.2,.2)}for(let i=0;i<60*8;i++)step();broke=it.pieces.filter(o=>o.state==='gone');assert.ok(it.pieces.every(o=>o.state==='gone'||o.body),'all went over');assert.ok(broke.length>=1&&broke.length<5,broke.length+' broke');
  assert.equal(jars.heaps.length,broke.length);assert.ok(jars.stats.bits>8*broke.length);
  jars.dawn(51);assert.equal(jars.stats.bits,0);assert.equal(it.pieces.filter(o=>o.state==='gone').length,broke.length);assert.ok(it.open);for(const o of it.pieces)if(o.state==='home')assert.ok(o.at.distanceTo(o.home0.at)<1e-9);
  // Coming back does not break it a second time, nor find a second thing.
  assert.ok(!jars.near.flatMap(i=>i.pieces).some(o=>o.state==='gone'&&o.mesh?.visible));jars.dawn(55);assert.ok(!it.open&&it.pieces.every(o=>o.state==='home'));assert.equal(lent.at(-1),false);off(live);
});
test('one that lies there whole can be set up again and stands as before',()=>{
  live=street([[-5]]);const {jars}=live;start(.6,[]);jars.dawn(3);w.enterAt(X,Z-3.4,0,-.1);for(let i=0;i<20;i++)step();const it=jars.items[0];let o=null;
  for(let d=3;d<40&&!o;d++){jars.dawn(d);for(let i=0;i<14;i++)step();jars.hit(it.pieces[3],1,0,2.9,.2);for(let i=0;i<420;i++)step();if(it.pieces[3].state==='free')o=it.pieces[3]}
  assert.ok(o,'always breaks');assert.ok(jars.right(it.key+'.3'));for(let i=0;i<90;i++)step();assert.equal(o.state,'home');assert.ok(o.at.distanceTo(o.home0.at)<1e-9);assert.ok(!jars.moving.has(o));off(live);
});
test('an amphora of the main street leaves its own batch and comes back to it',()=>{
  const root=new Group(),m=new InstancedMesh(transportAmphora(),new MeshStandardMaterial(),3);m.name='athens-street-amphorae:c0_0';for(let i=0;i<3;i++)m.setMatrixAt(i,new Matrix4().makeScale(.9,.9,.9).setPosition(X+.5*i,.05,Z-4));root.add(m);
  const jars=createJars({root,walker:w,collision:world,fronts:null});live={jars,root};start(0,[]);w.enterAt(X-.2,Z-2.6,0,-.1);for(let i=0;i<20;i++)step();assert.equal(jars.near.length,3);const M=new Matrix4();
  jars.hit(jars.items[1].pieces[0],0,-1,5);m.getMatrixAt(1,M);assert.ok(M.determinant()===0,'taken out');for(let i=0;i<400;i++)step();const o=jars.items[1].pieces[0];assert.ok(o.state==='gone'||o.body.asleep);jars.dawn(9);jars.dawn(20);m.getMatrixAt(1,M);assert.ok(M.determinant()>.5,'and back');off(live);
});
test('the sets by the doors of Piraeus leave their mesh as they are drawn there, and come back to it',()=>{
  const root=new Group(),g=surfaced(frontModel(standing,'jars',1)),m=new InstancedMesh(g,new MeshStandardMaterial(),2);m.name='port-town:door-jars';for(let i=0;i<2;i++)m.setMatrixAt(i,new Matrix4().makeRotationY(Math.PI/2).setPosition(X-.9,0,Z-5-30*i));root.add(m);
  const jars=createJars({root,walker:w,collision:world,fronts:null});live={jars,root};start(.6,[]);jars.dawn(7);w.enterAt(X,Z-3.4,0,-.1);for(let i=0;i<20;i++)step();assert.equal(jars.items.length,2);assert.equal(jars.near.length,1);
  const it=jars.items[0],set=cut('jars',1);assert.deepEqual(g.attributes.position.array,set.geometry.attributes.position.array,'corner for corner');const M=new Matrix4();
  jars.hit(it.pieces[3],1,0,5,.2);m.getMatrixAt(0,M);assert.equal(M.determinant(),0);m.getMatrixAt(1,M);assert.ok(M.determinant()>.9);const drawn=jars.group.children.filter(k=>k.name==='jars:set'||k.name==='jars:one');
  assert.ok(drawn.length>=2&&drawn.every(k=>k.isInstancedMesh&&k.material===m.material&&k.geometry.attributes.surf),'drawn as before');
  for(let i=0;i<400;i++)step();assert.ok(it.pieces[3].state==='gone'||it.pieces[3].body?.asleep);jars.dawn(8);jars.dawn(20);m.getMatrixAt(0,M);assert.ok(M.determinant()>.9,'and back');off(live);
});
test('run against a wall, what stands at the wall goes over beside it and not into it',()=>{
  let over=0,n=0;for(let i=0;i<8;i++){live=street([[-5-i*.01]]);const {jars}=live;start(.6,[]);jars.dawn(60+i);w.enterAt(X,Z-3.4,0,-.1);for(let k=0;k<20;k++)step();const o=jars.items[0].pieces[i%3];jars.hit(o,-.88,-.475,4.4,.1);for(let k=0;k<480;k++)step();
    n++;if(o.state!=='home')over++;if(o.body)assert.ok(o.body.p.x>X-.9+.02,'in the wall');off(live)}
  assert.ok(over>=n*.6,over+' of '+n+' went over');
});
test('who runs straight at a jar by a wall tips it, though the wall slows him; who walks up to it mostly rocks it',()=>{
  const went={run:0,walk:0},N=6;for(const [how,keys] of [['run',['KeyW','ShiftLeft']],['walk',['KeyW']]])for(let i=0;i<N;i++){
    live=street([[-5-i*.013]]);const {jars}=live;start(.6,[]);jars.dawn(90+i);w.enterAt(X+4.2,Z-5,Math.PI/2,-.1);for(let k=0;k<20;k++)step();const o=jars.items[0].pieces.reduce((a,b)=>Math.abs(a.at.z-Z+5)<Math.abs(b.at.z-Z+5)?a:b);
    w.enterAt(X+4.2,o.at.z,Math.PI/2,-.1);for(let k=0;k<10;k++)step();heard.length=0;for(const k of keys)rig.down(k);for(let k=0;k<150;k++)step();for(const k of keys)rig.up(k);
    if(heard.some(h=>h[0]==='knock'&&h[1]==='tip'))went[how]++;for(let k=0;k<200;k++)step();off(live)}
  assert.ok(went.run>=N-1,'running: '+went.run+' of '+N);assert.ok(went.walk<=N/2,'walking: '+went.walk+' of '+N);
});
test('sherds have the colour of their jar; however many break, none is invisible and none is lost',()=>{
  const root=new Group(),N=60,m=new InstancedMesh(transportAmphora(),new MeshStandardMaterial({color:0xb87048}),N);m.name='athens-street-amphorae:c0_0';
  for(let i=0;i<N;i++){m.setMatrixAt(i,new Matrix4().makeScale(.9,.9,.9).setPosition(X+.3+(i%4)*.6,.0,Z-4-Math.floor(i/4)*.6));m.setColorAt(i,new Color(.3+.7*((i*7)%N)/N,.3+.6*((i*5)%N)/N,.3+.5*((i*11)%N)/N))}
  root.add(m);const jars=createJars({root,walker:w,collision:world,fronts:null});live={jars,root};start(0,[]);const keys=new Set();let broke=0;
  // The store is full just when the crumbs of a jar are wanted: its own sherds have to stay.
  const add=BatchedMesh.prototype.addGeometry,drop=BatchedMesh.prototype.deleteGeometry;let full=0,gone=0;
  BatchedMesh.prototype.addGeometry=function(g,...r){if(g.attributes.position.count<400&&jars.heaps.length>1&&!g.userData.late&&full<3){g.userData.late=true;full++;throw new Error('full')}return add.call(this,g,...r)};BatchedMesh.prototype.deleteGeometry=function(i){gone++;return drop.call(this,i)};
  jars.items.forEach((it,i)=>{const o=it.pieces[0],c=new Color();m.getColorAt(i,c);c.multiply(m.material.color);c.toArray().forEach((v,k)=>assert.ok(Math.abs(v-o.def.colour[k])<.011,'colour '+i))});
  for(let i=0;i<N;i++){const it=jars.items[i],o=it.pieces[0];w.enterAt(it.x-1.1,it.z+1,0,-.1);for(let k=0;k<12;k++)step();jars.hit(o,0,-1,6.4,.1);for(let k=0;k<110;k++)step();
    if(o.state!=='gone')continue;broke++;const h=jars.heaps.at(-1);keys.add(h.k);assert.ok(h.parts.filter(p=>p.body?.constructor===Body).length>=9,'sherds that nobody sees: '+i)}
  BatchedMesh.prototype.addGeometry=add;BatchedMesh.prototype.deleteGeometry=drop;assert.ok(full===3&&gone>0,'the store was never full');assert.ok(broke>=11,broke+' broke');assert.ok(keys.size>=8,keys.size+' colours');off(live);
});
void BoxGeometry;void rings;void outside;void Body;void hash;
test('an ordinary walk is no run',()=>{
  let ran=0,n=0;for(const from of [2,4,7]){const root=new Group(),off1=cut('pithos',0).jars[0].pose.elements[12],loose=[{name:'pithos',seed:0,base:new Matrix4().setPosition(X-off1,0,Z-4),near:false,open:false,n:-1}];
    const jars=createJars({root,walker:w,collision:world,fronts:{loose,lend(){}}});live={jars,root};start(from-4,[]);jars.dawn(8);w.enterAt(X,Z-4+from,0,-.1);for(let i=0;i<20;i++)step();
    const hear=e=>{n++;if(e.ran)ran++};on('knock',hear);rig.down('KeyW');for(let i=0;i<60*4;i++)step();rig.up('KeyW');off(live)}
  assert.ok(n>0);assert.equal(ran,0);
});
test('in a lane as narrow as the jar he pushes it on before him',()=>{
  let lane=true;const walls=[-1,1].map(s=>({kind:'obb',cx:X+s*1.02,cz:Z,halfW:.5,halfD:30,cosR:1,sinR:0,minY:-1,maxY:4,tag:'house',isPassable:null,blocksCamera:false}));world.addDynamicProvider(()=>lane?walls:[]);
  const root=new Group(),ox=cut('pithos',0).jars[0].pose.elements[12],loose=[{name:'pithos',seed:0,base:new Matrix4().setPosition(X-ox,0,Z-4),near:false,open:false,n:-1}];
  const jars=createJars({root,walker:w,collision:world,fronts:{loose,lend(){}}});live={jars,root};jars.dawn(8);start(0,['KeyW']);w.enterAt(X,Z,0,-.1);let t=0;while(w.worldPos.z>Z-6&&t<14){step();t+=1/60}rig.up('KeyW');lane=false;
  assert.ok(w.worldPos.z<Z-5,'held up at '+(w.worldPos.z-Z).toFixed(2));off(live);
});
test('a jar wedged on every side stands still, however long he leans on it',()=>{
  let shut=true;const wall=(cx,cz,halfW,halfD)=>({kind:'obb',cx,cz,halfW,halfD,cosR:1,sinR:0,minY:-1,maxY:4,tag:'house',isPassable:null,blocksCamera:false}),belly=shape(cut('pithos',0).jars[0].outline).belly;
  const box=[wall(X-.5-belly-.004,Z-4,.5,2),wall(X+.5+belly+.004,Z-4,.5,2),wall(X,Z-4.5-belly-.004,3,.5)];world.addDynamicProvider(()=>shut?box:[]);
  const root=new Group(),ox=cut('pithos',0).jars[0].pose.elements[12],loose=[{name:'pithos',seed:0,base:new Matrix4().setPosition(X-ox,0,Z-4),near:false,open:false,n:-1}];
  const jars=createJars({root,walker:w,collision:world,fronts:{loose,lend(){}}});live={jars,root};jars.dawn(8);start(0,['KeyW']);w.enterAt(X,Z-2.6,0,-.1);
  for(let i=0;i<60*4;i++)step();let shakes=0;for(let i=0;i<60*4;i++){step();if(jars.stats.moving)shakes++}rig.up('KeyW');shut=false;off(live);
  assert.ok(shakes<40,'it trembles in '+shakes+' of 240 frames');
});
test('loose jars do not lie in one another',()=>{
  const root=new Group(),m=new InstancedMesh(transportAmphora(),new MeshStandardMaterial({color:0xb87048}),2);m.name='athens-street-amphorae:c0_0';for(let i=0;i<2;i++)m.setMatrixAt(i,new Matrix4().setPosition(X+.55*i,0,Z-4));root.add(m);
  const jars=createJars({root,walker:w,collision:world,fronts:null});live={jars,root};start(3,[]);jars.dawn(8);w.enterAt(X-1.5,Z-4,0,-.1);for(let i=0;i<20;i++)step();const [a,b]=jars.items.map(i=>i.pieces[0]);assert.notEqual(a.id,b.id);
  jars.hit(a,1,0,3.4,.1);jars.hit(b,-1,0,3.4,-.1);let near=9;for(let i=0;i<400;i++){step();if(a.body&&b.body&&a.state==='free'&&b.state==='free'){const r=a.form.belly;if(a.body.asleep&&b.body.asleep)near=Math.min(near,a.body.p.distanceTo(b.body.p)/r)}}
  assert.ok(near>1.2,'they lie '+near.toFixed(2)+' radii apart');off(live);
});
test('a set of the harbour that was packed small keeps its colours when he touches it',()=>{
  const root=new Group(),g=surfaced(frontModel(standing,'jars',1)),n=g.attributes.position.count,tints=Uint8Array.from({length:8*n},(_,i)=>i%251),ib=new InterleavedBuffer(tints,8);
  g.setAttribute('color',new InterleavedBufferAttribute(ib,3,4,true));const m=new InstancedMesh(g,new MeshStandardMaterial(),1);m.name='port-town:door-jars';m.setMatrixAt(0,new Matrix4().setPosition(X-.9,0,Z-5));root.add(m);
  const jars=createJars({root,walker:w,collision:world,fronts:null});live={jars,root};start(.6,[]);jars.dawn(7);w.enterAt(X,Z-3.4,0,-.1);for(let i=0;i<20;i++)step();jars.hit(jars.items[0].pieces[2],1,0,5,.2);
  const own=jars.group.children.find(k=>k.name==='jars:set').geometry.attributes.color;for(const i of [0,7,n-1])assert.ok(Math.abs(own.getY(i)-g.attributes.color.getY(i))<1e-9,'colour of corner '+i);off(live);
});
test('a find has its place, however full the store is, and a new story starts with its own street',()=>{
  live=street([[-5]]);const {jars}=live;start(.6,[]);jars.dawn(4);w.enterAt(X,Z-3.4,0,-.1);for(let i=0;i<20;i++)step();jars.inside=()=>'obol';const add=BatchedMesh.prototype.addGeometry;let room=false;
  BatchedMesh.prototype.addGeometry=function(...a){if(!room)throw new Error('full');return add.apply(this,a)};jars.hit(jars.items[0].pieces[1],1,0,5.4,.2);for(let i=0;i<500;i++)step();
  assert.equal(jars.finds.length,0,'what nobody can see cannot be taken');BatchedMesh.prototype.addGeometry=add;jars.dawn(5);
  jars.keep({});jars.hit(jars.items[0].pieces[1],1,0,5.4,.2);for(let i=0;i<300;i++)step();const o=jars.items[0].pieces[1];assert.notEqual(o.state,'home');jars.keep({});jars.dawn(5,{anew:true});assert.equal(o.state,'home');off(live);
});
