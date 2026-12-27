// What Lykos carries and has on his feet (game/hero-gear.js, hero-sandals.js, hero-staff.js, living/goatskin-bag.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
import {on} from '../src/game/bus.js';
import {HIGH,GRIP} from '../src/game/hero-staff.js';
import {LIMBS,THIN,OWN} from '../src/core/gl-movers.js';
import {Drape,NODES,tunicOf} from '../src/game/hero-strap.js';
import {finest} from '../src/game/hero-sandals.js';
import {goatskinBag,RINGS,RING} from '../src/living/goatskin-bag.js';
import {load} from '../src/living/film-loads.js';
import {bothHands,carryBoth} from '../src/game/hero-carry.js';
import {embrace} from '../src/game/hero-gestures.js';
import {BELLIES} from '../src/game/hero-press.js';

const {body,motion}=await dressed(),{root,pose,parts,wardrobe}=body,v=new T.Vector3();
// His hands are a mesh of their own, or one with his body.
const hands=()=>root.getObjectByName('hero-hands')??parts.hands??parts.body;
let z=0;const go=(seconds,speed=1.3,each=()=>{},more={})=>{for(let i=0;i<seconds*60;i++){z+=speed/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:speed,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0,...more});more.before?.();body.follow(1/60,motion);motion.hands(1/60);pose.write();root.position.set(motion.x,motion.y+.0095*body.height,motion.z);root.rotation.y=motion.yaw;each()}};
const fresh=()=>{motion.place(0,0,0,0,()=>0);body.reset();z=0};
const drawn=(m,i,out)=>m.getVertexPosition(i,out).applyMatrix4(m.matrixWorld);
const used=(m,n)=>{const [a,c]=m.geometry.userData.levels[n];return new Set(m.geometry.index.array.subarray(a,a+c))};

/** The skin of the feet as it is drawn now: distance of a point from it, below 0 inside. Up to .42: the boots end at .27, and the triangles of the calf there are long. */
function skin(){
  const g=parts.body.geometry,I=finest(g),rest=g.attributes.position,near=[];for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>rest.getY(I[i+k])<.42&&Math.abs(rest.getX(I[i+k]))<.3))near.push(i);
  const at=new Map(),point=i=>{let p=at.get(i);if(!p)at.set(i,p=drawn(parts.body,i,new T.Vector3()).clone());return p},tri=new T.Triangle(),c=new T.Vector3(),n=new T.Vector3();
  return (p,left)=>{let best=9,sign=1;for(const i of near){if(rest.getX(I[i])>0!==left)continue;tri.set(point(I[i]),point(I[i+1]),point(I[i+2]));tri.closestPointToPoint(p,c);const d=c.distanceTo(p);if(d<best){best=d;sign=Math.sign(n.copy(p).sub(c).dot(tri.getNormal(new T.Vector3())))||1}}return best*sign};
}
test('sandals: the straps lie on the skin and stay on it when foot and toes bend; the sole bends with the toes',async()=>{
  for(const feet of ['f-plain','f-laced','f-boots']){
    await body.dress({feet});assert.deepEqual(wardrobe.missing,[]);const m=parts.shoes,p=m.geometry.attributes.position,E=m.geometry.attributes.strap,pick=[];
    // The ends of the bows hang free, on a bone of their own that only follow() moves: they are not laid on the skin.
    const free=i=>/^hero-bow/.test(m.skeleton.bones[m.geometry.attributes.skinIndex.getX(i)].name);
    // Since round 3 the sides of the straps go 14 mm down into the flesh on purpose, so that no light passes under them: only their face is measured.
    for(let i=0;i<p.count;i+=19)if(p.getY(i)>.012&&Math.abs(E.getX(i))<.88&&!free(i))pick.push(i);assert(pick.length>60,feet);
    const measure=bend=>{pose.rest();for(const s of ['L','R'])for(const [bone,a] of bend)pose.bend(s+bone,new T.Vector3(1,0,0),a);pose.write();m.userData.bend();root.updateMatrixWorld(true);m.skeleton.update();parts.body.skeleton.update();const far=skin();return pick.map(i=>far(drawn(m,i,v),p.getX(i)>0))};
    const still=measure([]);// Where the toe straps go in between foot and sole (below 34 mm) they press into the side of the foot by up to 6 mm, as they should.
    assert(still.filter((d,i)=>d<(p.getY(pick[i])<.034?-.0065:-.002)).length<=pick.length*.02,feet+' cuts into the foot: '+still.filter(d=>d<-.002).length);
    for(const bend of [[['_Toe0',-.87]],[['_Foot',.7]],[['_Foot',-.5]]]){const now=measure(bend).map((d,i)=>d-still[i]).sort((a,b)=>a-b),q=x=>now[Math.floor(x*(now.length-1))];assert(q(.03)>-.004&&q(.97)<.004,feet+' '+bend[0][0]+' leaves the skin: '+[q(.03),q(.97)].map(x=>(1000*x).toFixed(1)))}
    // The ground is the ground: at rest the leather ends where hero.js has the road, and the toe end lifts with the toes.
    pose.rest();pose.write();m.userData.bend();root.updateMatrixWorld(true);m.skeleton.update();let low=9,tip=-9,at=0;for(let i=0;i<p.count;i++){low=Math.min(low,p.getY(i));if(p.getY(i)<-.005&&p.getZ(i)>tip){tip=p.getZ(i);at=i}}
    assert(Math.abs(low+m.userData.sole)<.0013,'sole '+low);const was=drawn(m,at,v).y;pose.bend('L_Toe0',new T.Vector3(1,0,0),-.6);pose.bend('R_Toe0',new T.Vector3(1,0,0),-.6);pose.write();m.userData.bend();root.updateMatrixWorld(true);m.skeleton.update();assert(drawn(m,at,v).y-was>.02);
  }
  pose.rest();pose.write();
});
test('the toes lie on the sole, and the sole goes up with them and never down away from them',async()=>{
  for(const feet of ['f-plain','f-laced']){
    await body.dress({feet});fresh();const m=parts.shoes,skin=parts.body,p=skin.geometry.attributes.position,Z=pose.list[pose.at.L_Toe0],tip=root.getObjectByName('hero-sole-L'),low=[];
    for(let i=0;i<p.count;i++)if(p.getX(i)>.02&&p.getY(i)<.016&&p.getZ(i)>Z.P0.z+.024)low.push(i);assert(low.length>60);
    let most=-9,least=9,down=0;const q=new T.Quaternion();const look=()=>{root.updateMatrixWorld(true);skin.skeleton.update();
      // Seen from the sole: how high the lowest of the pads is over it.
      let h=9;for(const i of low){drawn(skin,i,v);tip.worldToLocal(v);h=Math.min(h,v.y+Z.P0.y)}most=Math.max(most,h);least=Math.min(least,h);
      const F=pose.list[pose.at.L_Foot];q.copy(F.Q).multiply(F.Q0.clone().invert()).invert().multiply(tip.quaternion);down=Math.max(down,2*Math.asin(q.x*Math.sign(q.w)))};
    go(1,0,()=>{});look();assert(Math.abs(most)<.0035,feet+': standing, the toes are '+(1000*most).toFixed(1)+' mm off the sole');
    let n=0;go(2.5,1.3,()=>{if(n++%3===0)look()});go(2,3.2,()=>{if(n++%3===0)look()});assert(most<.008&&least>-.009&&down<.04,feet+' '+[most,least,down].map(x=>x.toFixed(4)));
  }
});
test('three levels of detail, each far lighter, and none has holes in its numbers',async()=>{
  await body.dress({feet:'f-laced',hand:'s-staff'});
  for(const m of [parts.shoes,parts.bag,parts.strap]){
    const [a,b,c]=m.geometry.userData.levels.map(l=>l[1]/3);assert(b<a*.5&&c<b*.45,m.name+' '+[a,b,c]);for(const n of ['position','normal','color','strap'])assert(m.geometry.attributes[n].array.every(Number.isFinite),m.name+' '+n);
  }
  // Round 3: four crossed laces over the instep with two tight turns, a closed heel cup, and a strap of 66 joints with its rings. The studio's clock says that this costs nothing at 3 m and at 12 m.
  const count=n=>[parts.shoes,parts.bag,parts.strap].reduce((s,m)=>s+m.geometry.userData.levels[n][1]/3,0);assert(count(0)<62000&&count(1)<18500&&count(2)<4700,[0,1,2].map(count).join(' '));
  assert(used(parts.bag,2).size>60);
});
test('the bag: one shape for him and for the boy, and the strap ends in its rings however it swings',async()=>{
  const {pouch,flap}=goatskinBag();for(const g of [pouch,flap]){g.computeBoundingBox();const {min,max}=g.boundingBox;assert(min.y>-.215&&max.y<.02&&max.x-min.x<.20&&max.x-min.x>.12)}
  // The rings are drawn with the strap since round 3 and hang on its first and last joint: the tab of the bag has to be in them.
  fresh();const {strap}=parts.strap.userData,tab=RINGS.map(r=>new T.Vector3(...r)),a=new T.Vector3(),b=new T.Vector3();
  let far=0,out=9;go(4,3.2,()=>{const spun=parts.bag.userData.spun;for(const [i,k] of [[0,0],[NODES-1,1]]){strap.at(i,a,b);a.addScaledVector(b,k?-RING:RING);far=Math.max(far,Math.min(...tab.map(t=>t.clone().applyQuaternion(spun).add(parts.bag.position).distanceTo(a))))}
    const low=new T.Vector3(0,-.13,0).applyQuaternion(parts.bag.quaternion).add(parts.bag.position),A=pose.P('L_Thigh'),B=pose.P('L_Calf'),k=B.clone().sub(A),t=Math.min(1,Math.max(0,low.clone().sub(A).dot(k)/k.lengthSq()));low.sub(A.clone().addScaledVector(k,t));out=Math.min(out,Math.hypot(low.x,low.z))});
  assert(far<RING+.006,'strap and ring part by '+far);assert(out>.095,'the bag goes into the thigh: '+out);
});
test('the staff: he walks with it, its foot does not slide, his hand is on it, and it meets the road once in two steps',async()=>{
  fresh();const staff=parts.staff.userData.staff,hits=[];const end=on('staff',e=>hits.push(e));go(1,0);assert.equal(staff.mode,'walk');assert(staff.down&&Math.abs(staff.contact.y)<1e-6);
  let slip=0,off=0,low=9,last=null;const foot=new T.Vector3(),h=new T.Vector3(),p=new T.Vector3();
  go(1.5,1.3);hits.length=0;const steps=motion.phase;let turns=0,was=steps;
  go(6,1.3,()=>{turns+=(motion.phase-was+1)%1;was=motion.phase;root.updateMatrixWorld(true);foot.set(0,0,0).applyMatrix4(parts.staff.matrixWorld);low=Math.min(low,foot.y);if(staff.down){if(last)slip=Math.max(slip,foot.distanceTo(last));last=foot.clone()}else last=null;pose.hold('L',h);staff.at(GRIP.walk,p);off=Math.max(off,p.distanceTo(h))});
  assert(slip<.012,'slides '+slip);assert(low>-.012,'goes into the ground '+low);assert(off<.035,'the hand is beside it by '+off);assert(Math.abs(hits.length-turns)<=1.2,hits.length+' strokes in '+turns.toFixed(1)+' strides');assert(hits.every(e=>e.strength>0&&e.strength<=1));
  if(typeof end==='function')end();
});
test('looking down moves the neckline but leaves the walking staff in the visible fist',()=>{
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  parts.staff.material.onBeforeCompile(shader);
  const {heroSetback,heroCoverage}=shader.uniforms;
  assert.notEqual(heroSetback,body.keep.setback);
  assert.deepEqual(heroSetback.value.toArray(),[0,0,0,0]);
  assert.equal(heroCoverage,body.keep);
});
test('the smoothing of the picture knows the staff as a thing of its own: all of the wood goes its way, also in his fist',()=>{
  // It slides through the hand at the top of a flight. With the way of the hand its upper end was frayed and had the colour of the sky behind it.
  const list=body.limbs(),mine=list.find(l=>l.o===parts.staff);assert(mine&&list.length<=LIMBS,`${list.length} limbs`);assert(mine.r<=THIN&&list.every(l=>l===mine||l.r>THIN));
  const p=parts.staff.userData.levels[0].attributes.position,share=d=>Math.max(0,1-(d/mine.r)**2)**4;let least=9;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const y=Math.min(1,Math.max(0,v.y/mine.end.y))*mine.end.y;least=Math.min(least,OWN*share(Math.hypot(v.x,v.y-y,v.z)))}
  assert(least>2,`somewhere the wood counts only ${least.toFixed(2)} times as much as the hand round it`);
});
test('the staff goes along when he runs and over the back when his hands are wanted, without a jump',()=>{
  fresh();const staff=parts.staff.userData.staff,top=new T.Vector3(),foot=new T.Vector3(),seen=new Set();let was=null,jump=0;
  const watch=()=>{seen.add(staff.mode);root.updateMatrixWorld(true);const a=root.worldToLocal(top.set(0,HIGH,0).applyMatrix4(parts.staff.matrixWorld)).clone(),b=root.worldToLocal(foot.set(0,0,0).applyMatrix4(parts.staff.matrixWorld)).clone();if(was)jump=Math.max(jump,a.distanceTo(was[0]),b.distanceTo(was[1]));was=[a,b];assert(Number.isFinite(a.x+b.x))};
  go(1,0,watch);go(2,1.3,watch);go(2,3.2,watch);assert.equal(staff.mode,'trail');go(1.5,1.2,watch);assert.equal(staff.mode,'walk');
  const both=()=>{pose.grip('L',.3);pose.grip('R',.3)};go(1.5,1.2,watch,{before:both});assert.equal(staff.mode,'back');assert(staff.arm<.01);go(2,1.2,watch);assert.equal(staff.mode,'walk');go(1,0,watch);go(1,0,watch,{before:both});assert.equal(staff.mode,'lean');
  // Up a wall with both hands: over the back; over a low one on his right hand it stays in the left.
  let up=0;go(1,0,watch,{before:()=>{both();motion.y=up+=.01}});assert.equal(staff.mode,'back');go(2,1.2,watch);assert.equal(staff.mode,'walk');for(let i=0;i<30;i++){go(1/60,1.2,watch,{before:()=>{motion.move={top:1}}});motion.move=null}assert.equal(staff.mode,'trail');
  assert.deepEqual([...seen].sort(),['back','lean','trail','walk']);assert(jump<.15,'it jumps '+jump.toFixed(3)+' m in one picture');
});
test('at the run and at the sprint the staff leans: its top before him and up, its foot behind him over the ground, clear of his legs',()=>{
  const staff=parts.staff.userData.staff,a=new T.Vector3(),b=new T.Vector3(),on=new T.Vector3(),off=new T.Vector3(),leg=new T.Line3();
  for(const speed of [3.2,4.6,6.2]){
    fresh();go(1,1.3);go(1.5,speed);assert.equal(staff.mode,'trail');let low=99,high=-99,near=9,over=9;
    go(2,speed,()=>{staff.at(0,a);staff.at(HIGH,b);const up=Math.atan2(b.y-a.y,b.z-a.z)*180/Math.PI;low=Math.min(low,up);high=Math.max(high,up);over=Math.min(over,a.y);
      for(const [p,q,r] of [['L_Thigh','L_Calf',.088],['L_Calf','L_Foot',.062],['R_Calf','R_Foot',.062]]){leg.set(pose.P(p),pose.P(q));for(let i=0;i<=20;i++){on.copy(a).lerp(b,i/20);near=Math.min(near,leg.closestPointToPoint(on,true,off).distanceTo(on)-r-.014)}}});
    assert(low>=28&&high<=46,`${speed} m/s: ${low.toFixed(0)} to ${high.toFixed(0)} degrees`);assert(near>.03,`${speed} m/s: ${(100*near).toFixed(1)} cm from his leg`);assert(over>.15,`${speed} m/s: ${(100*over).toFixed(0)} cm over the ground`);
  }
});
test('his hand brings the staff to the back: it is on it until it hangs, no arm over the head, no jump, the line clear of him',async()=>{
  await body.dress({feet:'f-laced',hand:'s-staff'});fresh();const staff=parts.staff.userData.staff,h=new T.Vector3(),p=new T.Vector3(),both=()=>{pose.grip('L',.3);pose.grip('R',.3)};go(1.5,1.3);
  let off=0,high=-9,near=9,jump=0,was=null,done=false;
  const see=()=>{const F=staff.at(0,new T.Vector3()),Z=staff.at(HIGH,new T.Vector3());if(was)jump=Math.max(jump,F.distanceTo(was[0]),Z.distanceTo(was[1]));was=[F,Z];
    if(staff.home<1&&staff.arm>.99){pose.hold('L',h);staff.at(staff.grip,p);off=Math.max(off,h.distanceTo(p))}
    high=Math.max(high,pose.P('L_Forearm').y-pose.P('L_UpperArm').y);const c=new T.Vector3();new T.Line3(F,Z).closestPointToPoint(pose.P('Head').clone().setY(pose.P('Head').y+.08),true,c);near=Math.min(near,c.distanceTo(pose.P('Head').clone().setY(pose.P('Head').y+.08)));if(staff.home>=1)done=true};
  go(1.6,1.2,see,{before:both});assert(done,'it hangs');go(1.6,1.2,see);assert.equal(staff.mode,'walk');
  assert(off<.03,'the hand leaves it by '+off);assert(near>.16,'too near to his hair: '+near);assert(high<-.10,'the elbow comes up to '+high);assert(jump<.12,'it jumps '+jump);
});
test('set down somewhere the staff is in his hand at once, and nothing but a load, a climb or work of both hands keeps it on his back',async()=>{
  const both=()=>{pose.grip('L',.3);pose.grip('R',.3)},left=()=>pose.grip('L',.3);
  for(const mantle of [null,'m-madder']){
    await body.dress({feet:'f-laced',hand:'s-staff',mantle});const staff=parts.staff.userData.staff,home=(s,more)=>{let t=0,at=null;go(s,0,()=>{t+=1/60;if(at===null&&staff.home<1)at=t},more);return at};
    const hang=()=>{fresh();go(1.6,1.3,()=>{},{before:both});assert.equal(staff.home,1,'it hangs')};
    // A journey, a load of the game, the end of a scene: from the first picture on.
    hang();fresh();go(2,0,()=>assert(staff.home===0&&staff.mode==='walk'&&staff.arm===1));
    hang();fresh();go(1,0,()=>assert.equal(staff.home,0),{before:left});
    // Not set down, only free again: his hand has it within half a second, and a gesture of that hand does not keep it there.
    hang();let t=home(1.5);assert(t!==null&&t<.65,'free, and it leaves his back after '+t);go(.8,0);assert(staff.home===0&&staff.arm>.9);
    hang();t=home(1.5,{before:left});assert(t!==null&&t<.65,'with a gesture of his left hand after '+t);
    hang();assert.equal(home(1.5,{before:both}),null,'both hands have work, it stays');
    // On a ladder no time of his own passes, and he is moved: there it goes to the back.
    fresh();go(1,1.3);for(let i=0;i<60;i++){motion.y+=.01;body.follow(1/60,motion)}assert.equal(staff.mode,'back');
  }
  await body.dress({mantle:null});
});
test('the toes bend as far as a sole does, and no farther',()=>{
  // As they are drawn: how far they lie down on the sole of a shoe is not in the joint any more, but beside it (lies, hero-sandals.js).
  const turned=n=>{const b=pose.list[pose.at[n]],D=b.Q.clone();if(b.lies)D.multiply(b.lies);return D.multiply(b.Q0.clone().invert())},bend=s=>turned(s+'_Foot').angleTo(turned(s+'_Toe0')),lies=s=>Math.abs(new T.Vector3(0,0,1).applyQuaternion(turned(s+'_Toe0')).y)<.10;
  // Since the sprint of round 3 (hero-motion.js) his heel comes up to 63 degrees while the toes still press on the road. Flat on the road they have to
  // bend as far as that, or their tips would go into it: a man's toes do it, 65 degrees, and an ox-hide sole does. In the air, where nothing bends them, the old measure holds.
  for(const speed of [1.3,3.2,5.5]){fresh();go(1.5,speed);let most=0,down=0;go(1.2,speed,()=>{for(const s of ['L','R'])if(lies(s))down=Math.max(down,bend(s));else most=Math.max(most,bend(s))});assert(most<.95&&down<(speed>4?1.12:.95)&&Math.max(most,down)>.3,speed+' '+most+' '+down)}
});
test('the felt cap hangs outside the cloth and does not swing like a bell',()=>{
  const cap=parts.cap,coat=parts.chiton,G=coat.geometry.attributes.position,pick=[],ray=new T.Raycaster(),out=new T.Vector3(),inv=new T.Matrix4(),l=new T.Vector3();
  for(let i=0,k=0;i<G.count;i++)if(G.getZ(i)<0&&G.getY(i)<1.06&&G.getY(i)>.75&&Math.abs(G.getX(i))<.26&&k++%9===0)pick.push(i);
  for(const speed of [0,1.3,3.6]){fresh();go(1.5,speed);let tilt=0,through=0,n=0,i=0;
    go(1.2,speed,()=>{tilt=Math.max(tilt,out.set(0,1,0).applyQuaternion(cap.quaternion).angleTo(new T.Vector3(0,1,0)));if(i++%8)return;root.updateMatrixWorld(true);cap.skeleton.update();coat.skeleton?.update();inv.copy(cap.matrixWorld).invert();cap.computeBoundingSphere();cap.computeBoundingBox();out.set(0,0,1).transformDirection(cap.matrixWorld);
      for(const j of pick){coat.getVertexPosition(j,v);coat.localToWorld(v);l.copy(v).applyMatrix4(inv);if(Math.abs(l.x)>.1||l.y>-.03||l.y<-.2)continue;n++;ray.set(v,out);if(ray.intersectObject(cap,false).length)continue;ray.set(v,out.clone().negate());if(ray.intersectObject(cap,false)[0]?.distance<.12)through++}});
    assert(tilt<.42,speed+' swings '+tilt);assert(n>20&&through<=n*.05,speed+': cloth through the felt '+through+' of '+n)}
});
test('from nine metres on all of it is one mesh that lies where the single pieces lay',async()=>{
  fresh();await body.dress({feet:'f-laced',hand:'s-staff'});go(1,1.3);const far=parts.far,singles=['shoes','bag','strap','strigil','cap','staff'].map(k=>parts[k]),drawn_=()=>{const g=far.geometry;return [g.drawRange.start,g.drawRange.count]},{staff,body:mine,bag}=far.geometry.userData.groups;
  assert(!far.visible&&!far.castShadow&&singles.every(m=>m.visible));body.see(20,56,1);
  assert(far.visible&&far.castShadow&&singles.every(m=>!m.visible));assert(far.geometry.index.count/3<5400,far.geometry.index.count/3); // 5000 before the crossed laces of round 3
  assert.deepEqual(drawn_(),[0,staff[1]+mine[1]+bag[1]]);
  // Every point of it is a point of one of them, now, in the middle of a step.
  go(.4,1.3);root.updateMatrixWorld(true);far.skeleton.update();for(const m of singles)m.skeleton?.update();
  const cells=new Set(),key=(p,x=0,y=0,z=0)=>[Math.round(p.x*250)+x,Math.round(p.y*250)+y,Math.round(p.z*250)+z].join(),put=m=>{for(let i=0;i<m.geometry.attributes.position.count;i++)cells.add(key(drawn(m,i,v)))};
  singles.slice(0,5).forEach(put);const pole=new T.Mesh(parts.staff.userData.levels[2]);pole.matrixWorld.copy(parts.staff.matrixWorld);put(pole);
  for(const m of [parts.cap.children.find(c=>c.name==='hero-cap-loop')])put(m);
  let lost=0;const n=far.geometry.attributes.position.count;for(let i=0;i<n;i+=3){drawn(far,i,v);let hit=false;for(let x=-1;x<2&&!hit;x++)for(let y=-1;y<2&&!hit;y++)for(let z_=-1;z_<2&&!hit;z_++)hit=cells.has(key(v,x,y,z_));if(!hit)lost++}assert(lost<n*.005,lost+' points of '+n+' are elsewhere');
  // Without the bag, in other cloth, and near again.
  body.wear(false);assert.deepEqual(drawn_(),[0,staff[1]+mine[1]]);await body.dress({tunic:'t-work'});assert(far.visible&&!parts.bag.visible);assert.deepEqual(drawn_()[1],parts.far.geometry.userData.groups.staff[1]+parts.far.geometry.userData.groups.body[1]);
  body.wear(true);body.see(3,56,1);assert(!parts.far.visible&&['shoes','bag','strap','strigil','cap','staff'].every(k=>parts[k].visible));
});
test('what he carries is held: both hands on it, no finger deep in it, the elbows down',async()=>{
  fresh();const wall={coals:[[-.105,.066],[-.035,.104],[.015,.112],[.066,.108]],pot:[[-.178,.0594],[-.149,.054],[-.13,.066],[-.086,.103],[-.026,.1135],[.040,.0924],[.086,.0475],[.168,.066]],lump:[[-.078,.01],[-.06,.062],[-.03,.092],[0,.1],[.04,.085],[.078,.02]]};
  const ring=(w,y)=>{for(let i=1;i<w.length;i++)if(y<=w[i][0]&&y>=w[i-1][0])return w[i-1][1]+(w[i][1]-w[i-1][1])*(y-w[i-1][0])/(w[i][0]-w[i-1][0]);return -1};
  for(const n of ['pot','coals','lump','oil']){
    const m=new T.Mesh(load(bothHands[n]?'both':'hand',n),new T.MeshBasicMaterial());m.name='hero-held';m.userData.load=n;root.add(m);
    go(1.5,0,()=>{},{before:()=>{if(n==='pot'){embrace(pose,m.position);m.quaternion.identity()}else carryBoth(pose,m,null)}});root.updateMatrixWorld(true);
    assert.equal(parts.staff.userData.staff.mode,'back',n+': the staff is out of the way');
    for(const s of ['L','R']){assert(pose.hold(s).distanceTo(m.position)<.21,n+' '+s+' is not at it: '+pose.hold(s).distanceTo(m.position));assert(pose.P(s+'_Forearm').y<pose.P(s+'_UpperArm').y-.12,n+' '+s+' elbow')}
    if(wall[n]){const skin=hands(),g=skin.geometry,J=g.attributes.skinIndex,inv=m.matrixWorld.clone().invert();skin.skeleton.update();let deep=0;for(let i=0;i<g.attributes.position.count;i+=3){if(!/Hand|Finger/.test(skin.skeleton.bones[J.getX(i)].name))continue;drawn(skin,i,v).applyMatrix4(inv);const r=ring(wall[n],v.y);if(r>0)deep=Math.max(deep,r-Math.hypot(v.x,v.z))}assert(deep<.016,n+': a finger stands '+deep+' in it')}
    m.removeFromParent();
  }
});
test('the strap lies tight on the cloth, keeps its length and runs in one line to the bag',async()=>{
  await body.dress({feet:'f-laced',hand:'s-staff'});const band=parts.strap.userData.strap,p=new T.Vector3(),q=new T.Vector3(),o=new T.Vector3();
  for(const speed of [0,1.3,3.2]){
    fresh();go(1.5,speed);let off=0,n=0,kink=0,long=0;go(1.2,speed,()=>{
      long=Math.max(long,Math.abs(band.length/band.rest-1));const coat=tunicOf(root),k=band.drape;k.now();
      for(let i=10;i<NODES-10;i++){band.at(i,p,q,o);if(i>10){const t=band.at(i-1,new T.Vector3());band.at(i+1,q);kink=Math.max(kink,p.clone().sub(t).angleTo(q.sub(p)))}
        // Cloth over the strap within its own width.
        let top=-9;for(let c=0;c<k.n;c++){v.fromArray(k.P,3*c).sub(p);const h=v.dot(o);if(v.lengthSq()-h*h<.00012&&Math.abs(h)<.03)top=Math.max(top,h)}if(top>-9){n++;if(top>.012)off++}}
      assert(coat);});
    assert(n>200&&off<n*.06,speed+': cloth over the strap at '+off+' of '+n);// The skinned chiton of the older rounds has a fold at the breast that no strap can press flat: with a net the cloth gives way.
    assert(kink<(band.net?.9:1.3),speed+': it has a corner of '+kink);assert(long<.07,speed+': it is '+long+' longer or shorter');
  }
});
test('his skin under the strap is taken where it is drawn, also where it hangs on the ball of the shoulder',async()=>{
  // Those bones hang on another bone and not on him: read as if in his own space, a few points of skin flew metres off and the strap after them.
  const m=parts.body,rest=m.geometry.userData.rest,g=m.geometry.attributes.position;let i=0;const near=()=>{const k=i++,y=rest?rest[3*k+1]:g.getY(k);return y>.85&&y<1.55&&!(k%5)?k:-1};near.high=0;const d=new Drape(m,pose,near);
  if(rest)d.ids.forEach((k,q)=>{for(let c=0;c<3;c++)d.rest[3*q+c]=rest[3*k+c]});
  for(const speed of [0,3.2]){fresh();go(1.4,speed);root.updateMatrixWorld(true);m.skeleton.update();d.now();let worst=0;const p=new T.Vector3();d.ids.forEach((k,q)=>{// In his space, less what the skin gives way under his clothes.
      root.worldToLocal(drawn(m,k,p));const in_=rest?Math.hypot(rest[3*k]-g.array[3*k],rest[3*k+1]-g.array[3*k+1],rest[3*k+2]-g.array[3*k+2]):0;worst=Math.max(worst,p.distanceTo(v.fromArray(d.P,3*q))-1.1*in_)});assert(worst<.004,speed+': '+worst+' m off')}
});
test('he puts on another tunic: the strap lies on that one',async()=>{
  for(const tunic of ['t-work','t-cream','t-sack']){await body.dress({tunic});assert(parts.chiton);const band=parts.strap.userData.strap;go(1,1.3);assert.equal(band.cloth,tunicOf(root),tunic);
    // As many of its points lie near the strap as of any other.
    assert(band.many>400,tunic+' '+band.many);assert(Math.abs(band.length/band.rest-1)<.07,tunic+' '+band.length/band.rest)}
});
test('no sling for a staff on a man who has none',async()=>{
  await body.dress({hand:null});const n=parts.strap.geometry.attributes.position.count;assert.equal(parts.strap.userData.strap.slings.length,0);await body.dress({hand:'s-staff'});
  assert.equal(parts.strap.userData.strap.slings.length,2);assert(parts.strap.geometry.attributes.position.count>n+200);
});
test('one shader for hide, bronze, wood and felt, and one for the shadow of thin things',()=>{
  const keys=new Set();for(const k of ['shoes','bag','strap','strigil','cap','staff','far']){const m=parts[k];keys.add(m.material.customProgramCacheKey());assert(m.material.normalMap,k)}assert.deepEqual([...keys],['hero-leather|keep']);
  // hero-skin.js finds the shoe by this: skinned, from the ground to below .46.
  const low=[];root.traverse(m=>{if(!m.isSkinnedMesh||m===parts.body||!(m.geometry.attributes.position?.count>1))return;m.geometry.computeBoundingBox();const {min,max}=m.geometry.boundingBox;if(min.y<.03&&max.y<.46)low.push(m.name)});assert.deepEqual(low,['hero-sandals']);
  for(const m of [parts.staff,parts.far,parts.bag,parts.cap])assert.equal(m.customDepthMaterial.customProgramCacheKey(),'hero-stout');
});
test('with free hands his arm swings past the bag and the strigil, not through them',async()=>{
  await body.dress({feet:'f-plain',hand:null});const skin=hands(),J=skin.geometry.attributes.skinIndex,names=skin.skeleton.bones.map(b=>b.name),hand=[],m=parts.strigil,p=m.geometry.attributes.position,Y=new T.Vector3(0,1,0),inv=new T.Matrix4(),w=new T.Vector3();
  for(let i=0;i<J.count;i+=3)if(/L_(Hand|Finger)/.test(names[J.getX(i)]))hand.push(i);
  for(const speed of [0,1.3,3.2]){
    fresh();go(1.5,speed);let deep=0,near=9,i=0,wide=0;
    go(1.2,speed,()=>{wide=Math.max(wide,pose.P('L_Hand').x);if(i++%4)return;root.updateMatrixWorld(true);skin.skeleton.update();inv.copy(parts.bag.matrixWorld).invert();const at=hand.map(j=>drawn(skin,j,new T.Vector3()).clone());
      for(const q of at){v.copy(q).applyMatrix4(inv).applyAxisAngle(Y,.35-Math.PI/2);const f=1-(v.x/.085)**2-((v.y+.10)/.105)**2;if(f>0)deep=Math.max(deep,.036*Math.sqrt(f)-Math.abs(v.z))}
      for(let k=0;k<p.count;k+=12){w.fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld);for(const q of at)near=Math.min(near,q.distanceTo(w))}});
    assert(deep<.012,speed+': the hand is in the bag by '+deep);assert(near>.006,speed+': the strigil is in his hand '+near);assert(wide<.48,speed+': he holds the arm out like a wing '+wide);
  }
  await body.dress({feet:'f-laced',hand:'s-staff'});
});
/** How many of 174 points on the face of the strap lie more than 2.5 mm under the cloth, on the mean of the pictures. */
const hidden=(speed,rate=0)=>{
  let x=0,z=0,yaw=0,n=0,pics=0;const v=new T.Vector3(),p=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3(),c=new T.Vector3(),band=parts.strap.userData.strap,all=q=>{if(q.y<.80||q.y>1.62)return -1;all.high=0;return all.i++};all.i=0;const d=new Drape(tunicOf(root),pose,all);
  const step=k=>{yaw+=rate/60;const vx=Math.sin(yaw)*speed,vz=Math.cos(yaw)*speed;x+=vx/60;z+=vz/60;motion.update(1/60,{x,y:0,z,vx,vz,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0,yaw,face:yaw});body.follow(1/60,motion);motion.hands(1/60);pose.write();root.position.set(motion.x,motion.y+.0095*body.height,motion.z);root.rotation.y=motion.yaw;
    if(k<90||k%7)return;pics++;d.now();const P=d.P,cell=new Map(),key=(x,y,z)=>((Math.floor(x/.03)+99)*200+Math.floor(y/.03))*200+Math.floor(z/.03)+99;for(let k=0;k<d.n;k++){const q=key(P[3*k],P[3*k+1],P[3*k+2]);let l=cell.get(q);if(!l)cell.set(q,l=[]);l.push(k)}
    for(let q=4;q<NODES-4;q++){band.at(q,p,a,o);c.crossVectors(a,o).normalize();for(const s of [-.010,0,.010]){v.copy(p).addScaledVector(c,s);let top=-9;for(let X=-1;X<2;X++)for(let Y=-1;Y<2;Y++)for(let Z=-1;Z<2;Z++)for(const k of cell.get(key(v.x+X*.03,v.y+Y*.03,v.z+Z*.03))??[]){const A=P[3*k]-v.x,B=P[3*k+1]-v.y,C=P[3*k+2]-v.z,h=A*o.x+B*o.y+C*o.z;if(A*A+B*B+C*C-h*h<.00006&&h<.25)top=Math.max(top,h)}if(top>.0025)n++}}};
  motion.place(0,0,0,0,()=>0);body.reset();for(let k=0;k<174;k++)step(k);return n/pics;
};
test('the strap lies on the cloth and not under it: standing, walking, running and in turns, in the first tunic, the cream one and with the mantle',async()=>{
  for(const [name,wear,limits] of [['cream',{tunic:'t-cream',belt:'b-woven'},[1,3,5,8,4,9]],['sack',{tunic:'t-sack',belt:'b-cord'},[1,4,8,13,5,10]],['mantle',{tunic:'t-cream',belt:'b-woven',mantle:'m-madder'},[1,2,3,5,3,5]]]){
    await body.dress({feet:'f-laced',hand:'s-staff',mantle:null,...wear});assert.deepEqual(wardrobe.missing,[]);
    for(const near of [0,1]){body.see(near?3:1.2,56,1);const n=[[0],[1.3],[3.6],[5.6],[1.3,1.6],[3.6,2.2]].map(a=>hidden(...a));assert(n.every((h,i)=>h<=limits[i]),name+(near?' at 3 m':' near')+': points of the strap under the cloth, stand/walk/run/sprint/turns: '+n.map(h=>h.toFixed(1)))}
  }
  body.see(1.2,56,1);
});
test('after every change of clothes, in the middle of a walk: his things are there, whole, of one leather, and nothing is lost',async()=>{
  const start={tunic:'t-cream',belt:'b-woven',feet:'f-laced',hand:'s-staff',mantle:'m-madder'};await body.dress(start);fresh();go(.6);
  const whole=(m,what)=>{assert(m&&m.visible!==false,what+' is missing');root.updateMatrixWorld(true);m.skeleton?.update();const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=Math.ceil(p.count/60)){drawn(m,i,v);root.worldToLocal(v);assert(Number.isFinite(v.x+v.y+v.z)&&Math.abs(v.x)<1.6&&v.y>-.3&&v.y<2.6&&Math.abs(v.z)<1.6,what+' is nowhere: '+v.toArray().map(x=>x.toFixed(2)))}};
  const list=[...['f-plain','f-boots','f-laced',null,'f-laced'].map(feet=>({feet})),...['s-karion',null,'s-staff'].map(hand=>({hand})),...['b-cord','b-leather','b-woven'].map(belt=>({belt})),...['m-madder',null,'m-plain','m-white','m-old','m-winter','m-madder'].map(mantle=>({mantle})),...['t-sack','t-cream'].map(tunic=>({tunic}))];
  let now=start;for(const one of list){now={...now,...one};await body.dress(now);const what=JSON.stringify(one);assert.deepEqual(wardrobe.missing,[],what);go(.5);
    whole(tunicOf(root),what+' the tunic');whole(parts.strap,what+' the strap');whole(parts.bag,what+' the bag');if(now.feet)whole(parts.shoes,what+' the shoes');
    if(now.hand)whole(parts.staff,what+' the staff');else assert(!parts.staff?.visible,what+' the staff is still there');
    // Foil is leather whose shader or attributes went away with the old clothes.
    for(const m of [parts.strap,parts.bag,now.feet&&parts.shoes]){if(!m)continue;assert(m.geometry.attributes.strap&&m.geometry.attributes.color,what+' '+m.name+' has lost its leather');assert(m.material.normalMap,what+' '+m.name+' has lost its grain');assert.equal(m.material.customProgramCacheKey(),'hero-leather|keep',what+' '+m.name+' is drawn as something else')}
  }
});
test('with the mantle on both hands hold what he carries, and the cloth stays between it and him',async()=>{
  await body.dress({tunic:'t-cream',belt:'b-woven',feet:'f-laced',hand:'s-staff',mantle:'m-madder'});
  for(const n of ['pot','coals','lump','oil'])for(const speed of [0,1.3]){
    fresh();const m=new T.Mesh(load(bothHands[n]?'both':'hand',n),new T.MeshBasicMaterial()),mantle=root.getObjectByName('hero-mantle'),at=mantle.geometry.attributes.position,[ax,az,wall]=BELLIES[n],inv=new T.Matrix4();m.name='hero-held';m.userData.load=n;root.add(m);
    let inside=0,all=0,worst=0,far=0,i=0;const before=()=>{if(n==='pot'){embrace(pose,m.position);m.quaternion.identity()}else carryBoth(pose,m,null)};go(1.5,speed,()=>{},{before});
    go(1.1,speed,()=>{for(const s of ['L','R'])far=Math.max(far,pose.hold(s).distanceTo(m.position));if(i++%11)return;root.updateMatrixWorld(true);inv.copy(m.matrixWorld).invert();all++;
      for(let k=0;k<at.count;k+=7){drawn(mantle,k,v).applyMatrix4(inv);if(v.y<=wall[0][0]||v.y>=wall.at(-1)[0])continue;let q=0;while(v.y>wall[q+1][0])q++;const f=(v.y-wall[q][0])/(wall[q+1][0]-wall[q][0]),d=wall[q][1]+(wall[q+1][1]-wall[q][1])*f-Math.hypot(v.x-ax,v.z-az);if(d>.006){inside++;worst=Math.max(worst,d)}}},{before});
    const all_=Math.ceil(at.count/7);assert(far<.23,n+' at '+speed+': a hand is '+far.toFixed(3)+' from it');assert(inside/all<all_*.004,n+' at '+speed+': '+(inside/all).toFixed(1)+' of '+all_+' points of the cloth run through it, up to '+(1000*worst).toFixed(0)+' mm');
    if(process.env.SAY)console.log(n,speed,'hands',far.toFixed(3),'inside',(inside/all).toFixed(1),'of',all_,(1000*worst).toFixed(0)+' mm');m.removeFromParent();
  }
});
test('empty, the slings lie flat along the strap and in the belt',async()=>{
  for(const [tunic,belt] of [['t-cream','b-woven'],['t-sack','b-cord']]){
    await body.dress({tunic,belt,hand:'s-staff',mantle:null});fresh();go(1,0);const band=parts.strap.userData.strap,M=band.slings.map(b=>b.matrix.elements),x=new T.Vector3(),t=new T.Vector3(),p=new T.Vector3();
    let best=9;for(let k=6;k<NODES-6;k++){band.at(k,p,x);const d=Math.hypot(p.x-M[0][12],p.y-M[0][13],p.z-M[0][14]);if(d<best){best=d;t.copy(x)}}
    assert(Math.abs(x.set(M[0][0],M[0][1],M[0][2]).normalize().dot(t))>.98,tunic+': the one on the strap does not lie along it');
    root.updateMatrixWorld(true);const m=root.getObjectByName('hero-belt'),g=m.geometry.attributes.position;m.skeleton?.update();let lo=9,hi=-9;for(let i=0;i<g.count;i++){root.worldToLocal(drawn(m,i,v));if(Math.abs(v.x-M[1][12])<.02&&v.z<-.03){lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}}
    assert(Math.abs(M[1][13]-(lo+hi)/2)<.008,belt+': the loop is '+(1000*(M[1][13]-(lo+hi)/2)).toFixed(0)+' mm beside the middle of the belt');
  }
});
test('up a flight the end of the staff stays clear of his face, with the mantle and without',async()=>{
  const c=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  for(const mantle of [null,'m-madder'])for(const [rise,speed] of [[.17,1.3],[.24,1.6]]){
    await body.dress({tunic:'t-cream',belt:'b-woven',hand:'s-staff',mantle});fresh();const staff=parts.staff.userData.staff,tread=z=>rise*Math.max(0,Math.floor((z-.6)/.32)+1);let low=9,y=0,way=0;
    for(let i=0;i<270;i++){way+=speed/60;y+=(tread(way)-y)*.18;motion.update(1/60,{x:0,y,z:way,vx:0,vz:speed,vy:0,grounded:true,ground:(x,z)=>tread(z),look:[0,0],grade:rise/.32});body.follow(1/60,motion);motion.hands(1/60);pose.write();if(i<60)continue;
      const h=pose.list[pose.at.Head];c.set(0,.075,0).applyQuaternion(h.Q0.clone().invert()).applyQuaternion(h.Q).add(h.P);staff.at(0,a);staff.at(HIGH,b);low=Math.min(low,new T.Line3(a,b).closestPointToPoint(c,true,v).distanceTo(c)-.115)}
    assert(low>.11,(mantle??'without')+', treads of '+rise+': '+(100*low).toFixed(1)+' cm beside his hair');
  }
});
