// Close-ups of hands, of Lykos and of the people of the town, in a bare yard.
// Not part of the game. node tools/hands-study.mjs takes the pictures.
//   __sheet([[subject,view],...], columns, cell) returns a JPEG as a data address.
import * as T from 'three';
import {HeroMotion} from '../src/game/hero-motion.js';
import {loadHeroBody} from '../src/game/hero-body.js';
import {gestures} from '../src/game/hero-gestures.js';
import {loadTownsfolk} from '../src/living/folk.js';
import {makeLook} from '../src/living/folk-wardrobe.js';
import {mannerOf,tread,graspOf} from '../src/living/folk-gait.js';
import {stepFeet} from '../src/living/folk-feet.js';

const query=new URLSearchParams(location.search),only=query.get('who');
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xa9bccb);
const camera=new T.PerspectiveCamera(30,1,.02,200);
const sun=new T.DirectionalLight(0xfff0d8,3.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:.1,far:30});sun.shadow.bias=-.0002;sun.shadow.normalBias=.004;
scene.add(sun,sun.target,new T.HemisphereLight(0xbcd2ea,0x9a8468,1.7));
const floor=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xb5a88f,roughness:1}));floor.receiveShadow=true;scene.add(floor);

const hero=only==='folk'?null:await loadHeroBody(),motion=hero&&new HeroMotion(hero.pose,hero.clips,{scale:hero.height});if(hero){scene.add(hero.root);hero.root.visible=false}
const folk=only==='hero'?null:await loadTownsfolk();if(folk)scene.add(folk.group);

// ---- the hero
/** How: {speed, phase, gesture, u, held, extra}. Leaves him at the origin, facing +z. */
function lykos({speed=0,phase=.2,gesture=null,u=.5,talking=0,seconds=6,extra={}}={}){
  const m=motion,p=hero.pose;m.gesture=null;m.place(0,0,0,0,()=>0);hero.reset();m.talking=talking;m.crouch=0;let z=0;const dt=1/120,g=gesture&&gestures[gesture];
  if(g)m.gesture=(pose,dt,m)=>g.draw(pose,u,1,m);
  for(let i=0;i<seconds*120*(speed?2:1);i++){z+=speed*dt;m.update(dt,{x:0,y:0,z,vx:0,vz:speed,grounded:true,vy:0,ground:()=>0,look:[0,0],...extra});hero.follow(dt,m);if(i>(speed?500:240)&&(!speed||Math.abs(m.phase-phase)<.012))break}
  m.hands?.(1);p.write();m.gesture=null;hero.root.position.set(0,.0095,0);hero.root.rotation.y=0;hero.root.visible=true;hero.root.updateMatrixWorld(true);
  const list=p.list,k=hero.height;
  return side=>{const h=p[side+'hand'],b=list[p.at[side+'_Hand']],turn=b.Q.clone().multiply(b.Q0.clone().invert()),along=h.along.clone().applyQuaternion(turn),palm=h.palm.clone().applyQuaternion(turn),across=h.across.clone().applyQuaternion(turn);
    return {at:b.P.clone().addScaledVector(along,.085).multiplyScalar(k),along,palm,across,fore:b.P.clone().sub(p.P(side+'_Forearm')).normalize()}};
}

// ---- the others
let serial=0;
function someone(who,act,{time=.3,things=[],speed=0,say=0,seed=who.seed,beat=1.3,high=0,seconds=2.5,mount=false,was=null,mix=0}={}){
  const look=makeLook(folk,who),S=folk.sexes[look.sex],c=S.clips[act];if(!c)throw Error('no movement '+act);
  const p={id:serial++,look,x:0,y:0,z:0,yaw:0,shown:true,act,was:was??act,time:time*c.seconds,wasTime:0,mix,walk:0,phase:0,pitch:0,lean:0,twist:0,gaze:0,sit:0,rise:0,grasp:graspOf(things),
    things:[...look.things,...things.map(t=>{const g=folk.thing(t,look.sex);if(!g)console.warn('no thing '+t+' '+look.sex);return g}).filter(Boolean)],say,hand:say?1:-1,beat,high,planted:!/squat|sleep|tread|ground|^sit|ride|wheel|lyre/.test(act),speed:0};
  p.manner=mannerOf(look,{seed,load:act==='carry'?'head':act==='shoulder'?'shoulder':null,staff:act==='walkStaff'});
  if(speed){p.walk=1;p.speed=speed;let n=0;for(let t=0;t<seconds||Math.abs(p.time/S.clips.walk.seconds-time)>.012&&n<4000;t+=1/60,n++){p.z+=speed/60;tread(p,speed/60,1/60,S);p.phase=p.time/S.clips.walk.seconds;stepFeet(p,1/60,S,()=>0)}}
  else if(p.planted)for(let i=0;i<90;i++)stepFeet(p,1/60,S,()=>0);
  return p;
}
function townsman(who,act,o={}){
  const p=someone(who,act,o),S=folk.sexes[p.look.sex];
  // Where he has walked to is kept: the camera goes there.
  const out=new Float32Array(S.body.columns*12);S.body.solve(p,out,0);
  const m=n=>{const q=12*S.rig.index[n];return new T.Matrix4().set(...out.subarray(q,q+12),0,0,0,1)},wide=p.look.tall*p.look.broad,world=v=>v.multiply(new T.Vector3(wide,p.look.tall,wide)).applyAxisAngle(T.Object3D.DEFAULT_UP,p.yaw).add(new T.Vector3(p.x,p.y,p.z));
  const rest=n=>new T.Vector3().setFromMatrixPosition(S.rig.rest[S.rig.index[n]]);
  const hand=side=>{
    const M=m(side+'_Hand'),w=rest(side+'_Hand'),k=[1,2,3,4].map(f=>rest(side+'_Finger'+f)),along=k[1].clone().add(k[2]).multiplyScalar(.5).sub(w).normalize(),across=k[0].clone().sub(k[3]).normalize(),palm=along.clone().cross(across).normalize().multiplyScalar(side==='L'?1:-1);
    const at=world(w.clone().addScaledVector(along,.085).applyMatrix4(M)),d=v=>v.transformDirection(M).applyAxisAngle(T.Object3D.DEFAULT_UP,p.yaw);
    return {at,along:d(along),palm:d(palm),across:d(across),fore:world(w.clone().applyMatrix4(M)).sub(world(rest(side+'_Forearm').applyMatrix4(m(side+'_Forearm')))).normalize()};
  };
  return {p,hand};
}

// ---- pictures
const eye=new T.Vector3(),at=new T.Vector3(),up=new T.Vector3(0,1,0);
/** view: palm, back, thumb, little, front, behind (as the player sees him), body, face-to-face, or [x,y,z,X,Y,Z,fov]. */
function aim(view,side,h,{d=.62,fov=26}={}){
  camera.near=.02;camera.up.set(0,1,0);at.copy(h.at);Z=list[0]?.z??0;let w=null;
  const flat=v=>{const q=v.clone();q.addScaledVector(h.along,-q.dot(h.along)*.7);return q.normalize()};
  if(view==='palm'){w=flat(h.palm);camera.near=d-.085}
  else if(view==='back')w=flat(h.palm).negate();
  else if(view==='thumb')w=flat(h.across);
  else if(view==='little')w=flat(h.across).negate();
  if(w){eye.copy(at).addScaledVector(w,d);if(eye.y<.06)eye.y=.06;camera.fov=fov}
  else{
    const s=side==='L'?1:-1;camera.fov=fov;
    if(view==='front')eye.copy(at).add(new T.Vector3(s*.10,.12,1).normalize().multiplyScalar(d*1.25));
    else if(view==='behind'){eye.set(s*.45,1.75,Z-2.3);at.y=Math.max(.75,at.y);camera.fov=17}
    else if(view==='body'){eye.set(s*1.1,1.35,Z+3.2);at.set(0,.95,Z);camera.fov=34}
    else if(view==='rear'){eye.set(s*.6,1.6,Z-3.2);at.set(0,.95,Z);camera.fov=34}
    else if(view==='talk'){eye.set(-.35,1.62,Z+1.75);at.set(0,1.25,Z);camera.fov=44}
  }
  // In a palm view he is cut away in front of the hand, or his thigh would hide it.
  camera.position.copy(eye);camera.lookAt(at);camera.updateProjectionMatrix();
  sun.target.position.copy(at);sun.position.copy(at).add(new T.Vector3(3.2,5.6,4.4));sun.target.updateMatrixWorld();
}
let list=[],Z=0;
const subjects={};
window.__define=o=>Object.assign(subjects,o);
function set(name){
  const q=subjects[name];if(!q)throw Error('nobody called '+name);
  if(hero)hero.root.visible=false;list=[];
  if(q.hero)return lykos(q.hero);
  const {p,hand}=townsman({seed:q.seed??5,...q.who},q.act,q.o);list=[p];
  // The feet were planted along the way: put everything back to the origin.
  return hand;
}
window.__sheet=(cells,columns=4,cell=[360,360],options={})=>{
  const [W,H]=cell,rows=Math.ceil(cells.length/columns),cv=document.createElement('canvas');cv.width=W*columns;cv.height=H*rows;const g=cv.getContext('2d');renderer.setSize(W,H);camera.aspect=W/H;
  let last=null,hand;
  cells.forEach(([name,view,side='R',o={}],i)=>{
    if(name!==last){hand=set(name);last=name}
    aim(view,side,hand(side),{...options,...o});scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    if(folk)folk.draw(list,camera,H,{dt:1/60});
    renderer.render(scene,camera);g.drawImage(renderer.domElement,W*(i%columns),H*Math.floor(i/columns),W,H);
    g.font='13px Arial';g.fillStyle='#0008';g.fillRect(W*(i%columns),H*Math.floor(i/columns),W,19);g.fillStyle='#fff';g.fillText(`${name}  ${side}  ${view}`,W*(i%columns)+5,H*Math.floor(i/columns)+14);
  });
  return cv.toDataURL('image/jpeg',.9);
};
Object.assign(window,{__folk:folk,__hero:hero,__motion:motion,__READY:true});
