// The scenes in which Lykos sits, pours or works: he plays them himself (src/game/hero-scene.js). The cast's `lykos`
// says where he is and what he does; the hero stands in his place with his own body, face and clothes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {dressed,T} from './support/hero-rig.mjs';
import {sexOf} from './support/folk-rig.mjs';
import {Cast} from '../src/living/cast.js';
import {HeroScene,BEFORE} from '../src/game/hero-scene.js';
import {Pour,vessels} from '../src/game/story-pour.js';
import {dish} from '../src/game/story-vessels.js';
import {AGAIN,Armful,Basket,Bucket,DONE,LAID,LIFTED,POURED,TURN,WELL} from '../src/game/story-tools.js';
import {goodsMaterial} from '../src/world/house-fronts.js';
import {Hero} from '../src/game/hero.js';
import {Himself,WAIT} from '../src/game/story-himself.js';

const {body,motion:m}=await dressed(),men=await sexOf('men'),{pose}=body,K=body.height,step=1/60;
/** A hill that falls away before him: 0 is level. */
let slope=0;const ground=(x,z)=>-slope*z;
const walker={worldPos:{x:40,y:1.6,z:-7},_feetY:0,yaw:0,_groundYAt:(x,z)=>ground(x,z)};
const hero={body,motion:m,walker,heading:.4,held:null,face:null};
/** A cast without a town: his entry is as cast.js keeps it, its clock is turned here as cast._still does. */
let last=null;
function stage(fall=0){
  slope=fall;last?.end();
  const cast=new Cast({ground,town:()=>({folk:{sexes:{men}},life:null})});cast._face=()=>null;const s=last=new HeroScene(hero,cast);
  const raise=()=>{const e=cast.people.get('lykos');if(e&&!e.p)e.p={id:'story:lykos',x:e.x,z:e.z,y:e.fixedY??ground(e.x,e.z),yaw:e.yaw,act:e.want,was:e.want,time:1,wasTime:0,mix:0,own:[],shown:cast.played!==e.id,look:{sex:'men',tall:K,things:[]}};return e?.p};
  cast._act=(p,act)=>{if(p.act===act)return;p.was=p.act;p.wasTime=p.time;p.mix=1;p.act=act;p.time=.05};
  const run=(sec,each)=>{for(let t=0;t<sec;t+=step){const p=raise();if(p){p.time+=step;p.wasTime+=step;p.mix=Math.max(0,p.mix-step/.5)}s.draw(m,step);each?.(p)}};
  return {cast,s,run,p:()=>cast.people.get('lykos').p};
}
const at=(n,out=new T.Vector3())=>{const P=pose.P(n);m.toWorld(P.x,P.z,out);out.y=m.y+K*P.y;return out};
/** Heel, ball and ankle of a foot above the ground under them. */
const sole=side=>{const A=pose.P(side+'_Foot'),B=pose.P(side+'_Toe0'),d=new T.Quaternion().copy(pose.Q(side+'_Foot')).multiply(pose.Q0(side+'_Foot').clone().invert());
  return [[0,-.102,-.055],[0,-.102,.138]].map(p=>{const v=new T.Vector3(...p).applyQuaternion(d).add(A),o=m.toWorld(v.x,v.z,{});void B;return m.y+K*v.y-ground(o.x,o.z)})};

test('his skeleton is that of the crowd, joint for joint: the movements are taken as they are',()=>{
  for(const n of ['Pelvis','L_Thigh','L_Calf','L_Foot','R_UpperArm','R_Forearm','R_Hand','Head']){const e=men.rig.rest[men.rig.index[n]].elements,P=pose.list[pose.at[n]].P0;assert.ok(Math.hypot(e[12]-P.x,e[13]-P.y,e[14]-P.z)<1e-3,n)}
});
for(const s of [0,.12])test(`on the ground${s?' of a hill':''} his hips are on it, both soles flat and his hands round his shins`,()=>{
  const {cast,run}=stage(s);cast.place('lykos',{x:3,z:5,yaw:0,clip:'ground',ghost:true});
  run(2.5);assert.equal(cast.people.get('lykos').p.shown,false,'the townsman is drawn too');
  assert.ok(Math.abs(m.x-3)<1e-9&&Math.abs(m.z-5)<1e-9&&Math.abs(m.y-ground(3,5))<1e-9);
  const hip=pose.P('Pelvis').y;assert.ok(hip>.10&&hip<.16,'hips '+hip);
  for(const side of ['L','R']){const [heel,ball]=sole(side);assert.ok(Math.abs(heel)<.02&&Math.abs(ball)<.02,`${side} heel ${heel.toFixed(3)} ball ${ball.toFixed(3)}`);
    const H=pose.P(side+'_Hand'),k=Math.min(...['L','R'].map(q=>{const a=pose.P(q+'_Calf'),b=pose.P(q+'_Foot'),d=b.clone().sub(a),u=Math.max(0,Math.min(1,H.clone().sub(a).dot(d)/d.lengthSq()));return a.clone().addScaledVector(d,u).distanceTo(H)}));assert.ok(k>.05&&k<.235,side+' hand from the shin '+k.toFixed(3))}
});
test('he turns to somebody beside him: hands and elbows stay where they lay',()=>{
  const {cast,s,run}=stage();for(const [clip,far] of [['ground',.05],['sit',.03]]){cast.place('lykos',{x:0,z:0,yaw:0,clip,ghost:true});run(1);
    for(const turn of [.34,-.34]){run(.1);const was=['L','R'].map(q=>[pose.P(q+'_Hand').clone(),pose.P(q+'_Forearm').clone()]),between=was[0][0].distanceTo(was[1][0]);
      pose.bend('Spine1',new T.Vector3(0,1,0),turn*.45);pose.bend('Spine2',new T.Vector3(0,1,0),turn*.55);s.hands(pose);
      ['L','R'].forEach((q,i)=>{const h=pose.P(q+'_Hand').distanceTo(was[i][0]),e=pose.P(q+'_Forearm').distanceTo(was[i][1]);assert.ok(h<far+.03,`${clip} ${q} hand ${h.toFixed(3)}`);assert.ok(e<.11,`${clip} ${q} elbow ${e.toFixed(3)}`)});
      if(clip==='ground')assert.ok(Math.abs(pose.P('L_Hand').distanceTo(pose.P('R_Hand'))-between)<.02,'folded hands part');}}
});
test('on the ground the bag lies beside him and his clothes come to rest without moving him; afterwards he has it again',()=>{
  const {cast,s,run}=stage(.12),{bag,strap}=body.parts,gear=body.part('gear');assert.ok(gear.carries());cast.place('lykos',{x:0,z:0,yaw:0,clip:'ground',ghost:true});run(.5);
  const was=pose.list.map(j=>[j.P.clone(),j.Q.clone()]);s.settle=true;s.rest(m);
  pose.list.forEach((j,i)=>assert.ok(j.P.distanceTo(was[i][0])<1e-6&&Math.abs(j.Q.dot(was[i][1]))>1-1e-9,j.name));
  assert.ok(!gear.carries()&&!strap.visible&&bag.visible,'bag on the ground, no strap on him');
  let low=9,high=-9;const p=bag.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyQuaternion(bag.quaternion).add(bag.position);const o=m.toWorld(v.x,v.z,{}),h=m.y+K*v.y-ground(o.x,o.z);low=Math.min(low,h);high=Math.max(high,h)}
  assert.ok(low>-.05&&low<.02&&high<.20,`it lies from ${low.toFixed(3)} to ${high.toFixed(3)}`);
  s.end();assert.ok(gear.carries()&&strap.visible,'he forgets his bag');
});
test('on a bench: hips at the height of the seat, thighs level, soles on the floor, hands on his thighs',()=>{
  const {cast,run}=stage();cast.place('lykos',{x:-409.6,z:-370,yaw:.8,clip:'sit',ghost:true});run(3);
  const hip=pose.P('Pelvis').y;assert.ok(Math.abs(hip-.591)<.02,'hips '+hip);
  for(const side of ['L','R']){assert.ok(Math.abs(pose.P(side+'_Calf').y-hip)<.14,'thigh');for(const h of sole(side))assert.ok(Math.abs(h)<.02,side+' sole '+h.toFixed(3));
    const T0=pose.P(side+'_Thigh'),C=pose.P(side+'_Calf'),H=pose.P(side+'_Hand'),d=C.clone().sub(T0),u=H.clone().sub(T0).dot(d)/d.lengthSq();assert.ok(u>.1&&u<1&&H.y>T0.y,'hand along the thigh '+u.toFixed(2))}
});
test('asked to sit he sits down: from where he stood, no joint and no hip jumps, and he ends on the seat',()=>{
  const {cast,run}=stage(),seat=[-761.84,-521.11],yaw=-2.1;cast.place('lykos',{x:seat[0]+Math.sin(yaw)*BEFORE,z:seat[1]+Math.cos(yaw)*BEFORE,yaw,clip:'idle',ghost:true});run(1);
  const before=at('Pelvis').clone();assert.ok(before.y>.8,'he stands first '+before.y);let was=before.clone(),head=at('Head').clone(),most=0,top=0,first=null;
  cast.place('lykos',{x:seat[0],z:seat[1],yaw,clip:'sit',ghost:true});const turns=pose.list.map(b=>b.q.clone());let spin=0;
  run(3,()=>{const h=at('Pelvis').clone(),k=at('Head').clone();first??=h.distanceTo(was);most=Math.max(most,h.distanceTo(was));top=Math.max(top,k.distanceTo(head));pose.list.forEach((b,i)=>{spin=Math.max(spin,b.q.angleTo(turns[i]));turns[i].copy(b.q)});was=h;head=k});
  assert.ok(first<.01,'the first picture moves him '+first);assert.ok(most<.03,'hips '+most.toFixed(3)+' m in a picture');assert.ok(top<.045,'head '+top.toFixed(3));assert.ok(spin<.16,'a joint turns '+spin.toFixed(3)+' in a picture');
  assert.ok(Math.hypot(was.x-seat[0],was.z-seat[1])<.05&&Math.abs(was.y-.591*K)<.03,'he sits '+was.toArray());
});
test('a hand goes up on the hill and comes down again without a jump',()=>{
  const {cast,run}=stage();cast.place('lykos',{x:0,z:0,yaw:0,clip:'ground',ghost:true});run(1);let was=pose.P('R_Hand').clone(),most=0,high=0;const see=()=>{const h=pose.P('R_Hand');most=Math.max(most,h.distanceTo(was));high=Math.max(high,h.y);was.copy(h)};
  cast.clip('lykos','groundHand');run(2,see);cast.clip('lykos','ground');run(1.5,see);assert.ok(high>1.0,'the hand is up '+high);assert.ok(most<.075,'hand '+most.toFixed(3)+' m in a picture');
});
test('whoever asks the cast for him gets the answer as before, and at the end he stands where the walker is',()=>{
  const {cast,s,run,p}=stage();cast.place('lykos',{x:0,z:0,yaw:0,clip:'sit',ghost:true});run(1);
  assert.ok(cast.has('lykos'));const h=cast.head('lykos');assert.ok(Math.abs(h.y-(pose.P('Head').y*K+.07))<.16,`the cast says ${h.y}, he has ${pose.P('Head').y*K}`);
  cast.turn('lykos',5,0);run(.2);assert.ok(Math.abs(m.yaw-p().yaw)<1e-9);
  s.aside();assert.equal(p().shown,true,'in first person the townsman is drawn');run(.1);assert.equal(p().shown,false);
  s.end();assert.equal(cast.played,null);assert.ok(m.x===40&&m.z===-7&&m.wraps===null);
  const v={x:m.x,y:0,z:m.z,vx:0,vz:0,vy:0,grounded:true,crouch:0,grade:0,ground:()=>0,look:[.4,0]};let a=null,most=0;for(let i=0;i<90;i++){m.update(step,v);const P=at('Pelvis').clone();if(a)most=Math.max(most,P.distanceTo(a));a=P}assert.ok(most<.01,'he sways '+most);assert.ok(a.y>.8);
});
test('without a body, in first person or on a horse a townsman has to play him',()=>{
  const cast={people:new Map()},plays=o=>Hero.prototype.plays.call({leads:true,horse:null,vault:null,swim:{},scene:null,talks:[],motion:m,body,...o},cast);
  assert.equal(plays({leads:false}),false);assert.equal(plays({horse:{ridden:true}}),false);assert.equal(plays({vault:{}}),false);assert.equal(plays({}),true);assert.equal(cast.played,'lykos');
});
test('what the acting does to his head goes into the picture once, not into the attitude the next one comes from',()=>{
  const {cast,run}=stage(),yaw=.3,seat=[5,5];cast.place('lykos',{x:seat[0]+BEFORE*Math.sin(yaw),z:seat[1]+BEFORE*Math.cos(yaw),yaw,clip:'idle',ghost:true});run(1);
  const plain=pose.Q('Head').clone(),Y=new T.Vector3(0,1,0);pose.bend('Head',Y,1);cast.place('lykos',{x:seat[0],z:seat[1],yaw,clip:'sit',ghost:true});run(step);
  assert.ok(pose.Q('Head').angleTo(plain)<.25,`the head starts ${pose.Q('Head').angleTo(plain).toFixed(2)} from how he held it`);
});
test('the libation: the dish is in his right hand, runs out over the altar and stands on the step again',()=>{
  const {cast,s,run}=stage(),altar=new T.Group();altar.position.set(-385.5,ground(-385.5,-479),-479);altar.rotation.y=Math.PI/2;const d=dish();d.position.set(.36,.22,.54);altar.add(d);vessels(altar,d);altar.updateMatrixWorld(true);
  const home=d.position.clone(),game={cast,hero:{scene:s,motion:m},props:{up:new Map([['altar',altar]])}},pour=new Pour(game),[x,z,yaw]=pour.spot;
  cast.place('lykos',{x,z,y:pour.y,yaw,clip:'libate',ghost:true});const lands=[];let ran=0,tilt=0;
  for(let t=0;t<9.5;t+=step){pour.update(step);run(step);altar.updateMatrixWorld(true);
    if(t>.3){const c=d.getWorldPosition(new T.Vector3()),palm=at('R_Hand');assert.ok(c.distanceTo(palm)<.17,`${t.toFixed(1)} s: the dish is ${c.distanceTo(palm).toFixed(2)} m from his wrist`);const h=pose.hold('R');m.toWorld(h.x,h.z,palm);palm.y=m.y+K*h.y;const over=c.sub(palm).dot(new T.Vector3(0,1,0).applyQuaternion(d.getWorldQuaternion(new T.Quaternion())));assert.ok(Math.abs(over)<.02,`${t.toFixed(1)} s: it lies ${over.toFixed(3)} m over his hand`)}
    const {thread}=altar.userData;if(thread.visible){ran+=step;const P=thread.geometry.attributes.position;for(let i=0;i<P.count;i++)assert.ok(P.getY(i)>1.09&&Number.isFinite(P.getX(i)));lands.push([P.getX(P.count-1),P.getZ(P.count-1)])}
    tilt=Math.max(tilt,Math.hypot(pour.up?.x??0,pour.up?.z??0))}
  assert.ok(ran>1.2&&ran<4,`the wine falls for ${ran.toFixed(1)} s`);assert.ok(lands.every(([x,z])=>Math.abs(x)<.44&&Math.abs(z)<.40),'on to the stone');assert.ok(tilt>.5);assert.equal(altar.userData.thread.visible,false);
  for(const side of ['L','R'])for(const h of sole(side))assert.ok(Math.abs(h-.22)<.03,`he stands on the step, not ${h.toFixed(2)} m over the grass`);
  pour.end();assert.ok(d.position.distanceTo(home)<1e-9);assert.equal(altar.userData.wine.visible,false);assert.equal(s.dish,null);
});

// Nothing appears, rises or goes away by itself: whatever moves in one of his works has a hand on it, from the first picture to the last.
/** A work without a town: `tool` as story-work.js makes it, one picture at a time; `things` are the meshes that may move. */
function works(make,{at=[0,0],yaw=0,clip='tip'}={}){
  const {cast,s,run,p}=stage();cast.place('lykos',{x:at[0],z:at[1],yaw,clip,ghost:true});run(step);const root=new T.Group(),story={cast,hero:{scene:s,away:false,motion:m}};
  const work={story,root,at,yaw,y:0,eye:[at[0]-2,1.2,at[1]+1],goods:goodsMaterial(),xp:{engine:{scene:null}}},tool=make(work,root);
  const v=new T.Vector3(),h=[new T.Vector3(),new T.Vector3()],corners=o=>{const P=o.geometry.attributes.position,out=[];for(let i=0;i<P.count;i++)out.push(v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).clone());return out.length===o.geometry.attributes.position.count&&o.userData.lent&&P.count===150?out.flatMap((a,i)=>i+6<150?[a,a.clone().lerp(out[i+6],.25),a.clone().lerp(out[i+6],.5),a.clone().lerp(out[i+6],.75)]:[a]):out};
  /** How far the nearer hand is from these meshes. */
  const near=list=>{root.updateMatrixWorld(true);['L','R'].forEach((q,i)=>{pose.hold(q,v);m.toWorld(v.x,v.z,h[i]);h[i].y=m.y+K*v.y});let d=9;for(const o of list)for(const c of corners(o))d=Math.min(d,c.distanceTo(h[0]),c.distanceTo(h[1]));return d};
  const where=o=>{root.updateMatrixWorld(true);const b=o.geometry.boundingSphere??(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere);return b.center.clone().applyMatrix4(o.matrixWorld)};
  const go=(sec,things,held,each,far=.075)=>{let was=things.map(where),n=0;for(let t=0;t<sec;t+=step){each?.(t);tool.update(step);run(step*.5);const now=things.map(where),most=Math.max(...now.map((a,i)=>a.distanceTo(was[i])));
    assert.ok(things.every(o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}),`gone at ${t.toFixed(2)}`);assert.ok(most<.085,`a jump of ${most.toFixed(3)} m at ${t.toFixed(2)}`);
    if(most>.0025&&n++%5===0){const d=near(held??things);assert.ok(d<far,`it moves at ${t.toFixed(2)} s and the nearer hand is ${d.toFixed(3)} m away`)}was=now}return n};
  return {tool,work,go,near,where,s,p,root};
}
test('nothing appears without a hand: the bucket of the well',()=>{
  let jar;const {tool,work,go,near,where}=works(w=>{const a=w.yaw+WELL.round;w.jar=[Math.sin(a)*WELL.jar,0,Math.cos(a)*WELL.jar];w.at=[0,0];w.stage='up';w.fill=0;w.in=0;w.water=new T.Mesh();jar=w.jar;return new Bucket(Object.assign(w,{at:[0,0],to:[0,WELL.stands]}))});
  // Without a garden the well is where the work says he looks.
  tool.C.set(0,0,WELL.stands);const pail=tool.pail.children.find(o=>o.isMesh),bow=tool.bow.children[0],held=[pail,bow,tool.rope];tool.update(0);go(.5,[pail],held);assert.ok(near([tool.rope])<.05,'his hands are not on the rope');
  work.stage='down';work.depth=0;assert.ok(go(1.5,[pail],held,()=>{work.depth=Math.min(1,work.depth+step/1.5)})>60,'it does not go down');assert.ok(where(pail).y<-.6,'down there '+where(pail).y);work.fill=1;
  work.stage='pour';work.in=0;let ran=0,lip=9;const seen=[];
  assert.ok(go(DONE,[pail],held,()=>{work.in+=step;seen.push(where(pail));if(tool.thread.visible){ran+=step;tool.lip&&(lip=Math.min(lip,Math.hypot(tool.lip.x-jar[0],tool.lip.z-jar[2])))}})>100);
  assert.ok(ran>.7&&ran<1.6,'water runs for '+ran);assert.ok(lip<.13,'the lip is '+lip.toFixed(3)+' m beside the jar');
  const rim=seen[Math.round(1.85/step)],rest=seen[Math.round(1.92/step)];assert.ok(rim.distanceTo(rest)<.004,'it stands on the rim first');assert.ok(POURED>TURN[0]&&TURN[1]<DONE);
  assert.ok(where(pail).distanceTo(seen[0].setY(where(pail).y))<.12,'it hangs over the well again');tool.close();
});
test('nothing appears without a hand: the basket at the winnowing',()=>{
  const {tool,go,near,where,s}=works(w=>new Basket(w)),low=where(tool.mesh).y;assert.ok(low<.20&&tool.mesh.position.y<.13,'it stands on the ground first');
  go(LIFTED+.1,[tool.mesh]);assert.ok(where(tool.mesh).y>.85&&tool.ready,'he has it before him '+where(tool.mesh).y);for(const [q,x] of [['L',1],['R',-1]]){const H=pose.hold(q,new T.Vector3());assert.ok(H.x*x>.12,'a hand on each side')}
  tool.throw();assert.ok(go(AGAIN,[tool.mesh])>30);assert.ok(tool.full>.99&&near([tool.mesh])<.06);assert.ok(!tool.mesh.material.transparent,'one can see through it');tool.close();assert.equal(s.work,null);
});
test('his palms lie in one place on the basket, from the ground through two throws and back into the heap',()=>{
  const {tool,go,root,p}=works(w=>new Basket(w)),lo={},hi={},v=new T.Vector3(),w=new T.Vector3();let run=0;
  const see=()=>{root.updateMatrixWorld(true);for(const q of ['L','R']){pose.hold(q,v);m.toWorld(v.x,v.z,w);w.y=m.y+K*v.y;tool.mesh.worldToLocal(w);(lo[q]??=w.clone()).min(w);(hi[q]??=w.clone()).max(w)}};
  go(1.6,[tool.mesh]);for(let n=0;n<2;n++){for(;run<LIFTED+.2+n*AGAIN;run+=step){if(run>1.6||n)see();go(step*.99,[tool.mesh])}tool.throw()}for(let t=0;t<AGAIN;t+=step){see();go(step*.99,[tool.mesh])}
  for(const q of ['L','R']){const d=hi[q].distanceTo(lo[q]);assert.ok(d<.02,`${q} wanders ${(100*d).toFixed(1)} cm over the weave`)}tool.close();
});
test('nothing appears without a hand: the wood on the stump goes beside him and stays there',()=>{
  const pile=new T.Group();pile.layers3=[0,1,2].map(n=>{const o=new T.Mesh(new T.BoxGeometry(.9,.12,.9,18,2,18).translate(0,.46-n*.13,0),new T.MeshStandardMaterial());pile.add(o);return o});pile.position.set(0,0,.95);pile.rotation.y=.3;
  const {tool,go,where}=works((w,root)=>{root.add(pile);return new Armful(w,pile,new T.Group())},{clip:'turnOver'});
  for(let n=0;n<3;n++){tool.lift(n);assert.ok(go(LAID+.3,pile.layers3,[pile.layers3[n]],null,.12)>20,'armful '+n);const at=where(pile.layers3[n]);assert.ok(Math.abs(at.x)>.75&&at.y<.36,'armful '+n+' lies at '+at.toArray().map(a=>a.toFixed(2)))}
  assert.ok(pile.layers3.every(o=>o.visible));tool.close();
});

/** A story with nothing in it but who is there and which way he is seen. */
function tale({third=true,ready=true,fetch=null}={}){
  let now=0;const classes=new Set(['lift']),say=[],w={thirdPerson:third,showAvatar:true,setThirdPerson(v){this.thirdPerson=v&&!!g.hero?.ready;this._wantsThird=false;return this.thirdPerson}};
  const him=()=>({ready:true,motion:{},vault:null,body:{root:{visible:false}}}),g={hero:ready?him():null,holds:new Set(),cast:{people:new Map()},xp:{walker:w,veil:{hidden:true,classList:classes}},
    busy(k){this.holds.add(k)},free(k){this.holds.delete(k);if(!this.holds.size)h.leave()}},h=new Himself(g,()=>now);classes.remove=classes.delete;
  if(fetch)w.callHero=()=>{say.push('fetched');return fetch};
  return {g,w,h,say,come(){g.hero=him()},after(sec){now+=sec*1000;h.update()},begin(){h.call(()=>{g.busy('talk');say.push(w.thirdPerson&&g.hero?.ready?'himself':'another')})}};
}
test('a scene of his is played by himself: seen through his eyes too, and also when he is still on his way',async()=>{
  let t=tale();t.begin();assert.deepEqual(t.say,['himself'],'at once');t.g.free('talk');assert.ok(t.w.thirdPerson);
  // In first person he steps out for the scene. The view cannot leave him in the middle of it, and goes back afterwards.
  t=tale({third:false});t.begin();assert.deepEqual(t.say,['himself']);assert.ok(t.g.hero.body.root.visible);t.g.hands={};t.g.hero.scene={};t.w.setThirdPerson(false);t.after(.1);assert.ok(t.w.thirdPerson,'he vanished in the middle of the scene');
  t.g.hands=null;t.g.free('talk');assert.ok(!t.w.thirdPerson,'the player looks through his eyes, and has lost them');
  // On his way: dark, and the scene begins with him.
  t=tale({third:false,ready:false,fetch:new Promise(()=>{})});t.begin();assert.deepEqual(t.say,['fetched']);assert.ok(!t.g.xp.veil.hidden&&!t.g.xp.veil.classList.has('lift'),'dark');t.after(1);assert.equal(t.say.length,1);
  t.come();t.after(.2);assert.deepEqual(t.say,['fetched','himself']);assert.ok(!t.g.holds.has('himself'));
  // He does not come: two seconds, no more; and not a moment if it is known that he cannot.
  t=tale({third:false,ready:false,fetch:new Promise(()=>{})});t.begin();t.after(WAIT-.1);assert.equal(t.say.length,1);t.after(.2);assert.deepEqual(t.say,['fetched','another']);assert.ok(WAIT<=2);
  t=tale({third:false,ready:false,fetch:Promise.resolve()});t.begin();await new Promise(r=>setTimeout(r,1));t.after(.02);assert.deepEqual(t.say,['fetched','another']);
  t=tale({third:false,ready:false});t.begin();assert.deepEqual(t.say,['another']);
});
test('every scene in which he can be seen asks for him first',()=>{
  const read=f=>readFileSync(new URL('../src/game/'+f,import.meta.url),'utf8'),mode=read('story-mode.js');
  assert.match(mode,/_talk\(scene,done\)\{this\.himself\.call\(\(\)=>this\._plays\(scene,done\)\)\}/);assert.match(mode,/fireside\(scene,done\)\{this\.himself\.call\(\(\)=>this\.talk\.play\('fireside',scene,done\)\)\}/);assert.equal(mode.split('this.talk.play(').length,3,'in _plays and by the fire, and nowhere else');assert.equal(mode.split('this._plays(').length,2);
  assert.match(mode,/return this\.himself\.call\(\(\)=>this\._works\(kind,done\)\)/);assert.match(mode,/this\.himself\.call\(\(\)=>this\._sits\(s\)\)/);assert.equal(mode.split('this._sits(').length,2);
  // Nobody else puts a `lykos` of the cast into a picture.
  for(const f of readdirSync(new URL('../src/game/',import.meta.url)))if(f.endsWith('.js')&&!['story-mode.js','story-work.js','talk.js'].includes(f))assert.ok(!/place\('lykos'/.test(read(f)),f);
});
test('the fire for the kiln: when the picture begins the coals are in it, and the bowl that held them stands at its mouth',async()=>{
  const {scenes}=await import('../src/game/pack-two.js'),{Kindling,mouth}=await import('../src/game/story-kiln.js');
  assert.equal(scenes['b2-light'].beats[0].fire,1,'with the cut, not later: otherwise it comes up by itself');
  const mesh=new T.Mesh(new T.BoxGeometry(.2,.2,.2)),left=[],lift={off:null,_leave(o){left.push(o);this.off=null}},him={held:{id:'coals',mesh},motion:{scale:1,jolt:{lift}},hold(){lift.off={mesh:this.held.mesh,id:'coals'};this.held=null}};
  Kindling.prototype.empty.call({story:{cast:{ground:()=>50}}},him);
  assert.equal(left.length,1);assert.equal(him.held,null);const {x,y,z}=left[0].place;assert.ok(Math.abs(y-50.1)<.01,'it stands on the ground');assert.ok(Math.hypot(x-mouth.at[0],z-mouth.at[1])<.9,'at the mouth');assert.ok(Math.hypot(x-mouth.lykos[0],z-mouth.lykos[1])>.45,'not on his feet');
  Kindling.prototype.empty.call({},{held:null});
});
