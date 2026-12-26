// The page of the studio: Lykos alone on a marked floor, in the game's own engine
// (sky, sun, shadows, lamps, post processing), moved by the game's own controller
// and keys. Driven by tools/hero-stage.mjs, which describes the commands. Opened by
// hand it runs by itself: WASD, Shift, Alt, Space, V, mouse.
import * as T from 'three';
import {AthensGLEngine} from '/src/core/gl-engine.js';
import {StreetWalkerController} from '/src/core/walker_controller.js';
import {AthensCollisionWorld} from '/src/core/collision_world.js';
import {createNightLights} from '/src/core/night-lights.js';
import {WEATHER_UNIFORMS} from '/src/core/weather_system.js';
import {loadHero} from '/src/game/hero.js';
import {loadHeroBody} from '/src/game/hero-body.js';
import {session} from '/src/core/session.js';

const query=new URLSearchParams(location.search),DEG=Math.PI/180,began=performance.now(),clamp=(x,a,b)=>x<a?a:x>b?b:x;
// Far from the light that is baked round the monuments; everything here is counted from this point.
const X=-1500,Z=-1900;

// ---- the yard ----
const RISE=.17,TREAD=.34,FLIGHT=10,GRADE=.24;
/** Stairs at x 4..7: up from z -6, down again from z -13. A slope at x -7..-4: up from -6 to -14, down to -22. */
const height=(x,z)=>{
  if(x>4&&x<7&&z<-6)return z<-13?RISE*Math.max(0,FLIGHT-1-Math.floor((-13-z)/TREAD)):RISE*Math.min(FLIGHT,1+Math.floor((-6-z)/TREAD));
  if(x>-7&&x<-4&&z<-6)return z<-22?0:Math.min((-6-z)*GRADE,(z+22)*GRADE);
  return 0;
};
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;return t};
const speckle=(x,n,w)=>{let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<n;i++){x.fillStyle=`rgba(${r()<.5?'40,30,18':'255,240,215'},${.03+.05*r()})`;const q=1+3*r();x.fillRect(r()*w,r()*w,q,q)}};
/** One metre of floor; a line every 25 cm, the metre heavier. */
const marks=paint(1024,1024,x=>{x.fillStyle='#8c7b61';x.fillRect(0,0,1024,1024);speckle(x,9000,1024);x.strokeStyle='#54472f';for(let i=0;i<4;i++){x.lineWidth=i?2:7;x.beginPath();x.moveTo(i*256,0);x.lineTo(i*256,1024);x.moveTo(0,i*256);x.lineTo(1024,i*256);x.stroke()}});
const plain=(color,map=null)=>{const m=new T.MeshStandardMaterial({color,map,roughness:.95});m.userData.keepShader=true;return m};
const yard=new T.Group();yard.name='studio';yard.position.set(X,0,Z);
const ground=plain(0xffffff,marks),riser=plain(0x9a8f7d,marks),stone=plain(0xb9ac92),lime=plain(0xd2c8b4),solids=[];
const lay=(g,m,cast=true)=>{const o=new T.Mesh(g,m);o.userData.castShadow=cast;o.castShadow=cast;o.receiveShadow=true;yard.add(o);return o};
{ // the floor's picture goes on in metres over everything one can step on
  const flat=new T.PlaneGeometry(400,400,8,8).rotateX(-Math.PI/2),uv=flat.attributes.uv,p=flat.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),p.getZ(i));lay(flat,ground,false);
  const slab=(x0,x1,z0,z1,y0,y1)=>{const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),n=g.attributes.normal,q=g.attributes.position,u=g.attributes.uv;for(let i=0;i<q.count;i++)Math.abs(n.getY(i))>.5?u.setXY(i,q.getX(i),q.getZ(i)):Math.abs(n.getX(i))>.5?u.setXY(i,q.getZ(i),q.getY(i)):u.setXY(i,q.getX(i),q.getY(i));lay(g,[riser,riser,ground,ground,riser,riser])};
  for(let i=0;i<FLIGHT;i++)slab(4,7,i===FLIGHT-1?-13:-6-TREAD*(i+1),-6-TREAD*i,0,RISE*(i+1));
  for(let i=0;i<FLIGHT-1;i++)slab(4,7,-13-TREAD*(i+1),-13-TREAD*i,0,RISE*(FLIGHT-1-i));
  const wedge=new T.BufferGeometry(),t=8*GRADE,P=[-7,0,-6,-4,0,-6,-7,t,-14,-4,t,-14,-7,0,-22,-4,0,-22,-7,0,-14,-4,0,-14];
  wedge.setAttribute('position',new T.Float32BufferAttribute(P,3));wedge.setAttribute('uv',new T.Float32BufferAttribute(P.flatMap((v,i)=>i%3===0?[v,P[i+2]]:[]),2));
  wedge.setIndex([0,1,3,0,3,2, 2,3,5,2,5,4, 0,2,6,2,4,6, 1,7,3,3,7,5]);const w=wedge.toNonIndexed();w.computeVertexNormals();lay(w,ground);
}
const solid=new AthensCollisionWorld(),block=(x,z,w,d,h,tag)=>{lay(new T.BoxGeometry(w,h,d).translate(x,h/2,z),stone);solid.addOBB({cx:X+x,cz:Z+z,halfW:w/2,halfD:d/2,rotY:0,minY:-1,maxY:h,tag})};
block(0,-8,3,.42,.85,'wall');block(10,-10,3,3,1.6,'wall');
// For open shade: a high wall that is put between him and the sun. For the night: a lamp on a stand.
const shade=lay(new T.BoxGeometry(12,8,.4).translate(0,4,0),lime);shade.visible=false;
const lamp=new T.Group();lamp.visible=false;yard.add(lamp);
{const clay=plain(0x9a4a2a),wood=plain(0x4a3524),put=(g,m,y)=>{const o=new T.Mesh(g.translate(0,y,0),m);o.receiveShadow=true;lamp.add(o)};put(new T.CylinderGeometry(.045,.055,.03,20),clay,1.38);put(new T.CylinderGeometry(.012,.016,1.36,10),wood,.68);const f=new T.MeshBasicMaterial({color:new T.Color(6,3.2,1)});f.userData.keepShader=true;lamp.add(new T.Mesh(new T.SphereGeometry(.011,10,10).scale(1,2.2,1).translate(.035,1.425,0),f))}

// For the lens of a talk: trees, bright walls and sky far behind him, which that lens blurs. Only seen there: every loose hair stands against it.
const garden=lay(new T.PlaneGeometry(44,16.5),plain(0xffffff,paint(4096,1536,x=>{
  let s=5;const r=()=>(s=s*16807%2147483647)/2147483647,g=x.createLinearGradient(0,0,0,1536);g.addColorStop(0,'#8fc0e4');g.addColorStop(.62,'#dcebf2');x.fillStyle=g;x.fillRect(0,0,4096,1536);
  x.fillStyle='#cdbb95';x.fillRect(0,1130,4096,406);x.fillStyle='#e9dfc6';for(let i=0;i<9;i++)x.fillRect(200+i*470,960-90*(i%3),150,260);
  for(let i=0;i<2600;i++){const k=Math.floor(r()*17),a=r()*6.28,d=r()**.7*150;x.fillStyle=`hsl(${84+22*r()},${24+20*r()}%,${12+22*r()}%)`;x.beginPath();x.ellipse(120+k*243+Math.cos(a)*d,960-60*(k%4)+Math.sin(a)*d*1.25,9+15*r(),5+7*r(),r()*3,0,6.3);x.fill()}
})),false);garden.visible=false;

// ---- engine, controller, man ----
const engine=new AthensGLEngine({width:+(query.get('w')??960),height:+(query.get('h')??960)});await engine.init();
document.body.append(engine.renderer.domElement);engine.setViewMode('street');engine.addWorld(yard);
const night=engine.nightLights=createNightLights({root:engine.worldRoot,sills:[],ground:()=>0}),guest={x:0,y:0,z:0,power:0};night.guests.push(guest);
const controls={enabled:true,target:new T.Vector3(),update(){}},walker=new StreetWalkerController(engine,controls,{getWalkableY:(x,z)=>height(x-X,z-Z),collisionWorld:solid,isModalOpen:()=>false});
walker.enterAt(X,Z,0,-.1);const t0=performance.now();await fetch('/mark/hero',{method:'POST'}).catch(()=>{});
const hero=await loadHero({walker,engine}),{body}=hero,{pose,root}=body;walker.setThirdPerson(true);
for(let i=0;i<60&&!hero.moves;i++)await new Promise(r=>setTimeout(r,50));
await fetch('/mark/ready',{method:'POST'}).catch(()=>{});
const heroTime=performance.now()-t0;
// The studio decides how near the lens is, not the camera of the game behind it.
const see=body.see?.bind(body);if(see)body.see=()=>{};

// ---- keys ----
const held=new Set(),NAMES={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ShiftLeft:'Shift',AltLeft:'Alt',Space:' ',KeyE:'e',KeyC:'c'};
const key=(type,code)=>{type==='keydown'?held.add(code):held.delete(code);const e=new KeyboardEvent(type,{code,key:NAMES[code]??code,bubbles:true,cancelable:true,shiftKey:held.has('ShiftLeft'),altKey:held.has('AltLeft')});window.dispatchEvent(e)};
const hold=codes=>{const want=new Set(codes.split(' ').filter(Boolean));for(const c of [...held])if(!want.has(c))key('keyup',c);for(const c of want)if(!held.has(c))key('keydown',c)};

// ---- light ----
const altitude=h=>{engine.setSolarHour(h);return engine.skyState.sun.altitudeDeg},hourAt=(deg,from,to)=>{let best=from,by=99;for(let h=from;h<=to;h+=.05){const d=Math.abs(altitude(h)-deg);if(d<by){by=d;best=h}}return best};
const HOURS={high:12.4,low:hourAt(9,14,20),shade:9.4,lamp:22,far:22};let light='high',facing=0;
/** Which way he has to look (radians, 0 is +z) so that the light falls on him as a painter would want it. */
function setLight(name,hour=null){
  const other=light!==name;light=name;engine.setSolarHour(hour??HOURS[name]??12);const s=engine.sunDir,az=Math.atan2(s.x,s.z);
  facing=name==='lamp'||name==='far'?.4:name==='shade'?az+Math.PI-.5:az-40*DEG;
  shade.visible=name==='shade';shade.position.set(Math.sin(az)*4.4,0,Math.cos(az)*4.4);shade.rotation.y=az;
  lamp.visible=name==='lamp'||name==='far';guest.power=name==='lamp'?.62:name==='far'?1.2:0;if(lamp.visible)placeLamp(); // or its flame stands where he does, inside his neck
  engine._shadowsDirty=true;engine.post.reset();
  // The sky and its light are painted over several pictures.
  if(other)for(let i=0;i<24;i++)draw(1/60);
}
function placeLamp(){const a=facing,l=light==='far'?6.4:.95,f=light==='far'?2.9:.38,x=Math.cos(a)*l+Math.sin(a)*f,z=-Math.sin(a)*l+Math.cos(a)*f;lamp.position.set(x,0,z);guest.x=X+x+.035;guest.z=Z+z;guest.y=light==='far'?2.2:1.43}

// ---- time ----
const still={x:0,z:0,yaw:Math.PI};let clock=0;
/** Put him down, standing, everything about him at rest. yaw: the way he looks. */
function place({x=0,z=0,yaw=Math.PI}={}){
  hold('');walker.enterAt(X+x,Z+z,yaw-Math.PI,-.1);walker.setThirdPerson(true);hero.camera.reset();hero.looked=9;walker._shiftAt=-1e9;walker._altAt=-1e9;hero.breath=1;hero.winded=false;hero.idles=0;hero.waits=7;hero.gesture=null;hero.motion.gesture=null;hero.release?.('studio');
  Object.assign(still,{x,z,yaw});for(let i=0;i<72;i++)walker.update(1/60);clock=0;
}
const cam=engine.camera,_v=new T.Vector3(),_w=new T.Vector3(),_q=new T.Quaternion(),_t=new T.Quaternion();
/** Where the point p of the resting body (his own metres) is now, carried by a bone; in the picture's metres. */
const carried=(bone,p,out=new T.Vector3())=>{root.updateWorldMatrix(true,false);out.fromArray(p);if(bone){const b=pose.list[pose.at[bone]];out.sub(b.P0).multiplyScalar(b.o.scale.x).applyQuaternion(_q.copy(b.Q).multiply(_t.copy(b.Q0).invert())).add(b.P)}return root.localToWorld(out)};
/** A lens at `from` (metres in the frame of a man who looks along yaw) from the point `to`. */
function aim(to,from,fov,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw);cam.position.set(to.x+from[0]*c+from[2]*s,to.y+from[1],to.z-from[0]*s+from[2]*c);cam.up.set(0,1,0);cam.lookAt(to);
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}controls.target.copy(to);
}
/** The same for a lens that goes with his head, however he holds it: from and up are those of the resting body. */
function withHead(to,from,up,fov){
  const place=d=>carried('Head',d.map((v,i)=>v+LIKE[i]),new T.Vector3());aim(to,from,fov,0);
  cam.position.copy(place(from));cam.up.copy(place(up)).sub(to).normalize();cam.lookAt(to);cam.up.set(0,1,0);
}
/** He is drawn whole wherever the lens is, and as fine as it asks for. */
function whole(){if(body.keep)body.keep.value=1;root.visible=true;see?.(cam.position.distanceTo(carried('Head',[0,1.66,.03],_v)),cam.fov,1);}
const draw=dt=>{whole();engine.renderFrame(dt,controls)};
/** The picture as the city shows it when the Mac does not make one for every refresh: `share` of the way from the last one to this (gl-optics.js, show). */
const drawBetween=(dt,share)=>{whole();engine.post.hold=true;try{for(const _ of engine.frameSteps(dt,controls));engine.post.show(share)}finally{engine.post.hold=false}};
function size(w,h){if(engine.width!==w||engine.height!==h)engine.resize(w,h)}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const post=(url,blob)=>fetch(url,{method:'POST',body:blob}).then(r=>r.text()),jpeg=(c,q=.93)=>new Promise(d=>c.toBlob(d,'image/jpeg',q));
const turn=()=>new Promise(r=>setTimeout(r,0));

// ---- views ----
// [bone, point of the resting body, lens from there, field of view, width, height]. His left is +x, forward +z.
const hand=side=>{const H=pose.list[pose.at[side+'_Hand']].P0,F=pose.list[pose.at[side+'_Forearm']].P0,k=H.clone().sub(F).normalize();return H.clone().addScaledVector(k,.075).toArray()};
// Where the lens of each of the owner's pictures stood, from the fit of his head to them (pipeline/hero_head_fit.py, `cams`): the "profile"
// is turned 70 degrees and the half views 30, and every lens leans a little. [place of the lens, up, field of view]; they go with his head.
const LIKE=[0,1.641,.02],like=(eye,up,fov)=>['Head',LIKE,eye.map((v,i)=>v-LIKE[i]),fov,600,918,up];
const views={
  // The owner's five pictures of his head: the same sides, the same crop, a long lens.
  'like-front':like([-.0131,1.6651,2.5180],[.0001,.9999,.0141],8.183),'like-half-left':like([1.2055,1.6434,2.1970],[.0272,.9996,.0109],8.180),
  'like-half-right':like([-1.2187,1.6153,2.1890],[-.0286,.9993,.0234],8.210),'like-right':like([-2.2878,1.6342,.9032],[-.0315,.9995,-.0087],8.455),
  'like-back-right':like([-1.9221,1.7112,-1.3952],[.0218,.9996,-.0202],8.698),
  'face-front':['Head',[0,1.665,.05],[0,.01,1.05],21,900,900],'face-three-quarter':['Head',[0,1.665,.03],[.62,.03,.85],21,900,900],'face-side':['Head',[0,1.665,.0],[1.05,.01,.02],21,900,900],
  eyes:['Head',[0,1.686,.095],[.05,0,.25],21,1100,620],mouth:['Head',[0,1.612,.105],[.05,0,.25],22,1100,620],hairline:['Head',[0,1.755,.065],[.12,.17,.36],27,1000,700],
  ear:['Head',[.072,1.672,-.01],[.36,.02,-.12],22,700,700],nape:['Head',[0,1.60,-.06],[.17,.06,-.50],25,700,700],
  'hand-left':['L_Hand',hand('L'),[.40,.07,.20],27,700,700],'hand-right':['R_Hand',hand('R'),[-.40,.07,.20],27,700,700],
  feet:[null,[0,.075,.05],[.55,.42,.85],25,1000,700],cloth:['Spine',[0,1.12,.02],[.45,.12,1.35],32,800,1000],shoulder:['Spine2',[0,1.40,.0],[.65,.25,.95],28,900,900],
  'body-front':[null,[0,.86,0],[0,.25,3.7],31,620,1000],'body-three-quarter':[null,[0,.86,0],[1.75,.25,3.25],31,620,1000],'body-side':[null,[0,.86,0],[3.7,.25,0],31,620,1000],'body-back':[null,[0,.86,0],[-.5,.3,-3.67],31,620,1000],
  game:['game',null,null,0,1440,810],
  // As the talks of the game show him (src/game/talk.js), with their soft background.
  talk:['Head',[.05,1.655,.05],[.55,.03,1.20],34,1440,810,null,{soft:true}],'talk-behind':['Head',[0,1.665,0],[.75,.04,-1.1],34,1440,810,null,{soft:true}],
};
const sets={like:["like-half-left","like-front","like-half-right","like-right","like-back-right"],face:['face-front','face-three-quarter','face-side','eyes','mouth','hairline','ear','nape'],body:['body-front','body-three-quarter','body-side','body-back'],parts:['hand-left','hand-right','feet','cloth','shoulder'],all:Object.keys(views).filter(n=>!/^like|^talk/.test(n))};
const list=(names,of,groups)=>(Array.isArray(names)?names:String(names).split(',')).flatMap(n=>groups[n]??n).filter(n=>{if(of(n))return true;throw Error('Unknown: '+n)});

/** One picture of each name; he stands and breathes. Gives [{id,label,w,h}]. act: a gesture that is held at half its time. */
async function shoot(names,{lights=['high'],settle=30,act=null,yaw=0}={}){
  const out=[];
  for(const l of lights){
    setLight(l);facing+=yaw*DEG;placeLamp();place({yaw:facing});hero.waits=1e9;
    if(act){hero.play(act);const time=hero.gesture?.time??0;for(let i=0;i<time*30;i++)walker.update(1/60)}
    for(const n of list(names,n=>views[n],sets)){
      const [bone,p,from,fov,w,h,up,{soft=false}={}]=views[n];size(w,h);engine.post.reset();const game=bone==='game',lens=engine.post.uniforms;garden.visible=soft;
      let to;if(!game){to=carried(bone,p,new T.Vector3());if(up)withHead(to,from,up,fov);else aim(to,from,fov,facing)}
      lens.focusBlend.value=soft?1:0;lens.inspectionLens.value=soft?.05:0;if(soft){lens.focusDistance.value=cam.position.distanceTo(to);const a=Math.atan2(to.x-cam.position.x,to.z-cam.position.z),o=yard.worldToLocal(to.clone());garden.position.set(o.x+Math.sin(a)*18,5.2,o.z+Math.cos(a)*18);garden.rotation.y=a+Math.PI;garden.updateMatrixWorld(true)}
      const at=cam.position.clone(),turned=cam.quaternion.clone();
      for(let i=0;i<settle;i++){
        if(!act)walker.update(1/60);
        if(!game){cam.position.copy(at);cam.quaternion.copy(turned);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}}
        draw(act?1e-4:1/60);if(i===0&&engine.camera.position.distanceTo(at)>1){at.copy(cam.position)}
        if(i%6===5&&i<settle-1)await turn(); // never after the last: the browser empties the canvas in a pause
      }
      const c=canvas(w,h);c.getContext('2d').drawImage(engine.renderer.domElement,0,0,w,h);if(soft){garden.visible=false;lens.focusBlend.value=lens.inspectionLens.value=0}out.push({id:await post('/tile',await jpeg(c)),label:`${n} · ${l}${act?' · '+act:''}`,w,h});
    }
  }
  return out;
}

// ---- movement ----
const GAITS={walk:['KeyW AltLeft'],jog:['KeyW'],run:['KeyW ShiftLeft'],sprint:['KeyW ShiftLeft','KeyW','KeyW ShiftLeft']};
const go=(gait,t=.5)=>GAITS[gait].map((k,i)=>[t+.07*i,k]);
const lane={x:30,z:0},scripts={
  setoff:{at:lane,do:go('walk'),time:2.6,show:[.4,2.2]},'setoff-run':{at:lane,do:go('run'),time:2.6,show:[.4,2.0]},
  ...Object.fromEntries(Object.keys(GAITS).map(g=>[g,{at:lane,do:go(g),time:6,show:[4.4,g==='walk'?5.7:5.3],even:3}])),
  stop:{at:lane,do:[...go('walk'),[3.5,'']],time:5.5,show:[3.4,4.8]},'stop-run':{at:lane,do:[...go('run'),[3.5,'']],time:6,show:[3.4,5.2]},
  ...Object.fromEntries(Object.keys(GAITS).flatMap(g=>[[45,'KeyW KeyD'],[90,'KeyD'],[180,'KeyS']].map(([d,k])=>[`turn${d}-${g}`,{at:lane,do:[...go(g),[3.2,k+(g==='walk'?' AltLeft':g==='jog'?'':' ShiftLeft')]],time:5.6,show:[3.1,4.7]}]))),
  spin90:{at:lane,do:[[.5,()=>{hero.face=hero.motion.yaw+Math.PI/2}]],time:2.6,show:[.4,1.9]},spin180:{at:lane,do:[[.5,()=>{hero.face=hero.motion.yaw+Math.PI*.98}]],time:3,show:[.4,2.3]},
  'stairs-up':{at:{x:5.5,z:-4},do:go('jog'),time:5,show:[1.2,3.4]},'stairs-down':{at:{x:5.5,z:-11.4},do:go('jog'),time:5,show:[1.2,3.4]},'stairs-up-run':{at:{x:5.5,z:-3},do:go('run'),time:4,show:[1.1,2.7]},
  'slope-up':{at:{x:-5.5,z:-4},do:go('jog'),time:5,show:[1.6,3.4]},'slope-down':{at:{x:-5.5,z:-14.3},do:go('jog'),time:5,show:[1.6,3.4]},
  vault:{at:{x:0,z:-3},do:[...go('jog'),[()=>walker.worldPos.z-Z<-6.86,'KeyW Space'],[4.4,'']],time:5.4,show:[1.9,4.3]},
  climb:{at:{x:10,z:-8.0},do:[[.5,'Space'],[.7,'']],time:4.4,show:[.4,3.6]},
  idle:{at:lane,do:[],time:20,show:[0,20]},
};
const scriptOf=n=>scripts[n]??(/^act-/.test(n)?{at:lane,do:[[.4,()=>hero.play(n.slice(4))]],time:5,show:[.4,4.6]}:null);
const scriptSets={
  gaits:['walk','jog','run','sprint'],starts:['setoff','setoff-run','stop','stop-run'],turns:Object.keys(scripts).filter(n=>/^turn|^spin/.test(n)),ground:['stairs-up','stairs-down','stairs-up-run','slope-up','slope-down'],over:['vault','climb'],
  short:['setoff','walk','jog','run','sprint','stop-run','turn90-jog','turn180-run','spin90','stairs-up','stairs-down','slope-up','vault','climb'],all:Object.keys(scripts)};
/** Goes through a script in steps of dt; each(t, i) after every step. He looks along -z. */
async function perform(name,each,{dt=1/60,yaw=Math.PI}={}){
  const s=scriptOf(name);place({...s.at,yaw});const todo=[...s.do];let t=0;
  for(let i=0;t<s.time-1e-6;i++){
    while(todo.length&&(typeof todo[0][0]==='function'?todo[0][0]():t>=todo[0][0]-1e-6)){const [,k]=todo.shift();typeof k==='function'?k():hold(k)}
    walker.update(dt);t+=dt;if(await each(t,i,s)===false)break;
  }
  hold('');
}
// Lenses that go along with him but do not turn with him: [from, field of view, width, height].
const cams={side:[[3.5,.15,0],30,480,640],behind:[[0,.35,-3.5],30,480,640],front:[[.6,.2,3.6],30,480,640],high:[[2.2,2.4,-2.2],34,480,640],feet:[[2.6,.04,0],22,960,480,.20,.05],talk:[[.42,.03,1.05],25,480,480,1.60],game:[null,0,960,540]};
const mid=new T.Vector3();
function follow(name,yaw,first){
  const [from,fov,,,up=.86,least=.45]=cams[name];if(!from)return;const p=hero.motion,[x,z]=engine.floatingOrigin.worldToLocalXZ(p.x,p.z),y=p.y+up;
  // Steps and jumps do not shake it.
  if(first)mid.set(x,y,z);else mid.set(x,mid.y+(y-mid.y)*.3,z);aim(mid,from,fov,yaw);
  // Never inside the stairs or the slope.
  const [cx,cz]=[cam.position.x+p.x-x,cam.position.z+p.z-z],low=height(cx-X,cz-Z)+least;if(cam.position.y<low){cam.position.y=low;cam.lookAt(mid)}
}
/** For each script and lens one row: n moments, evenly over the part that matters. */
async function strip(names,{lights=['high'],lenses=['side','behind','game'],frames=12,tall=300,span=null,every=1,between=null,coarse=0}={}){
  const rows=[];engine.post.settings.coarse=coarse;
  for(const l of lights){
    setLight(l);lamp.visible=false;const yaw=Math.PI;
    for(const n of list(names,scriptOf,scriptSets))for(const lens of lenses){
      const [,,w,h]=cams[lens],cut=lens==='game'?.62:1,tw=Math.round(tall*w*cut/h),s=scriptOf(n),many=lens==='game'?Math.max(2,Math.round(frames*.68)):frames,c=canvas(tw*many,tall),x=c.getContext('2d'),[a,b]=span??s.show;size(w,h);engine.post.reset();let k=0;
      await perform(n,async(t,i)=>{
        if(t<a-.35)return;follow(lens,yaw,i===0||mid.lengthSq()===0||t-1/60<a-.35);if(i%every)return;if(between===null)draw(every/60);else drawBetween(every/60,between);
        if(k<many&&t>=a+(b-a)*k/(many-1)-1e-6){x.drawImage(engine.renderer.domElement,w*(1-cut)/2,0,w*cut,h,k*tw,0,tw,tall);x.fillStyle='rgba(0,0,0,.55)';x.fillRect(k*tw,0,44,17);x.fillStyle='#fff';x.font='12px system-ui';x.fillText(t.toFixed(2)+' s',k*tw+4,12);k++}
        if(i%8===7)await turn();if(k>=many)return false;
      },{yaw});
      rows.push([{id:await post('/tile',await jpeg(c)),label:`${n} · ${lens}${lights.length>1?' · '+l:''}`,w:c.width,h:c.height}]);
    }
  }
  return rows;
}
/** Every picture of a script goes to /frame, sixty a second. */
async function film(names,{lights=['high'],lens='side',w=1280,h=720}={}){
  setLight(lights[0]);lamp.visible=false;size(w,h);let n=0;const line=[];
  for(const name of list(names,scriptOf,scriptSets)){engine.post.reset();await perform(name,async(t,i)=>{follow(lens,Math.PI,i===0);draw(1/60);const c=canvas(w,h),x=c.getContext('2d');x.drawImage(engine.renderer.domElement,0,0,w,h);x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,0,190,22);x.fillStyle='#fff';x.font='14px system-ui';x.fillText(`${name}  ${t.toFixed(2)} s`,6,16);await post('/frame',await jpeg(c,.9));n++})}
  return n+line.length;
}

// ---- measures ----
const meshes=()=>{const l=[];root.traverse(o=>{if(o.isMesh)l.push(o)});return l},shown=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
const pointOf=(m,i,out)=>{const own=m.userData.points?.();if(own)return root.localToWorld(out.fromArray(own,3*i));return m.getVertexPosition(i,out).applyMatrix4(m.matrixWorld)};
const flush=()=>{root.updateMatrixWorld(true);const s=new Set(meshes().map(m=>m.skeleton).filter(Boolean));for(const k of s)k.update()};
/** What he stands on: the lowest points of footwear, or of the bare foot, for each foot. */
function soles(){
  place({...lane});flush();const out=[[],[]],m=body.parts.shoes??body.parts.feet??body.parts.body,n=m.geometry.attributes.position.count,L=pose.P('L_Foot'),R=pose.P('R_Foot'),p=new T.Vector3(),all=[];
  for(let i=0;i<n;i++){pointOf(m,i,p);if(p.y<.03){const q=root.worldToLocal(p.clone());all.push([i,p.y,q.distanceToSquared(L)<q.distanceToSquared(R)?0:1,q])}}
  for(const f of [0,1]){const mine=all.filter(a=>a[2]===f),low=Math.min(...mine.map(a=>a[1])),flat=mine.filter(a=>a[1]<low+.006),step=Math.max(1,Math.floor(flat.length/48));for(let i=0;i<flat.length;i+=step)out[f].push(flat[i][0])}
  return {mesh:m,feet:out};
}
/** Share of the hidden thigh that lies outside the cloth (as test/hero-cloth.test.mjs measures it). */
function bareCloth(){
  const B=body.parts.body,C=body.parts.chiton,rest=B?.geometry.userData.rest;if(!C||!rest)return null;
  let k=bareCloth.kept;if(k?.C!==C){const use=[],tris=[],cp=C.geometry.attributes.position,ci=C.geometry.index;for(let i=0;i<rest.length/3;i+=2)if(rest[3*i+1]>.66&&rest[3*i+1]<.93&&Math.abs(rest[3*i])<.24)use.push(i);for(let i=0;i<ci.count;i+=3){const t=[ci.getX(i),ci.getX(i+1),ci.getX(i+2)];if(cp.getY(t[0])<1)tris.push(t)}k=bareCloth.kept={C,use,tris}}
  const memo=[],inv=root.matrixWorld.clone().invert(),at=i=>memo[i]??=pointOf(C,i,new T.Vector3()).applyMatrix4(inv),boxes=k.tris.map(t=>{const p=t.map(at);return [p,new T.Box3().setFromPoints(p)]}),ray=new T.Ray(),hit=new T.Vector3(),v=new T.Vector3();let bad=0;
  for(const i of k.use){
    pointOf(B,i,v).applyMatrix4(inv);const s=rest[3*i]>0?'L':'R',h=pose.P(s+'_Thigh'),d=pose.P(s+'_Calf').clone().sub(h),o=h.clone().addScaledVector(d,clamp(v.clone().sub(h).dot(d)/d.lengthSq(),0,1)),e=v.clone().sub(o),len=e.length();if(len<1e-4)continue;
    ray.set(o,e.divideScalar(len));const box=new T.Box3().setFromPoints([o,v]);if(boxes.some(([p,b])=>b.intersectsBox(box)&&ray.intersectTriangle(...p,false,hit)&&hit.distanceTo(o)<len-.001))bad++;
  }
  return 100*bad/k.use.length;
}
const percentile=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(p*s.length))]:0},R2=v=>v==null?null:Math.round(v*100)/100;
/** The movement in numbers, without a picture. */
async function measure(names){
  setLight('high');const sole=soles(),out={},p=new T.Vector3(),local=(x,z)=>engine.floatingOrigin.localToWorldXZ?engine.floatingOrigin.localToWorldXZ(x,z):[x-engine.worldRoot.position.x,z-engine.worldRoot.position.z];
  const joints=pose.list.map((b,i)=>[b,i]).filter(([b])=>b.parent>=0&&!/Finger|Toe0Nub|Nub/.test(b.name));
  for(const n of list(names,scriptOf,scriptSets)){
    const s=scriptOf(n),before=[null,null],slip=[[],[]],P=[[],[]],track=[];let slide=0,slideAt=0,deep=0,deepAt=0,air=0,way=0,last=null,Qs=null,fast=0,fastOf='',bare=0,moved=null,slipAll=0;const start={x:0,z:0,set:false};
    // A contact is over. How far the point that moved least has slid, without the two pictures in which the foot comes down and leaves.
    const ended=k=>{const l=slip[k].slice(1,-2);slip[k]=[];const sum=l.reduce((a,b)=>a+b[0],0);slipAll+=sum;if(sum>slide){slide=sum;slideAt=l.at(-1)[1]}};
    await perform(n,(t,i)=>{
      flush();const m=hero.motion,dt=1/60;if(!start.set){start.x=m.x;start.z=m.z;start.set=true}
      if(moved===null&&Math.hypot(m.x-start.x,m.z-start.z)>.0005)moved=t;
      if(last)way+=Math.hypot(m.x-last[0],m.z-last[1]);last=[m.x,m.z];let lowest=9;
      sole.feet.forEach((f,k)=>{
        const now=[],was=before[k];let least=null;
        f.forEach((v,j)=>{pointOf(sole.mesh,v,p);const [x,z]=local(p.x,p.z);let g=9;for(const [a,b] of [[0,0],[.015,0],[-.015,0],[0,.015],[0,-.015]])g=Math.min(g,height(x+a-X,z+b-Z));
          if(s.at===lane||/stairs|slope/.test(n)){const up=p.y-g;if(-up>deep){deep=-up;deepAt=t}lowest=Math.min(lowest,up);now.push([x,z,up<.006]);if(up<.006&&was?.[j]?.[2]){const d=Math.hypot(x-was[j][0],z-was[j][1]);least=least===null?d:Math.min(least,d)}}else now.push([x,z,false])});
        before[k]=now;if(least===null)ended(k);else slip[k].push([least,t])
      });
      if(lowest<8)air=Math.max(air,lowest);
      for(const [k,b] of [[0,'Pelvis'],[1,'Head']]){carried(b,pose.list[pose.at[b]].P0.toArray(),p);const [x,z]=local(p.x,p.z);P[k].push([x,p.y,z])}
      const q=joints.map(([b])=>pose.list[b.parent]?pose.list[b.parent].Q.clone().invert().multiply(b.Q):b.Q.clone());if(Qs)q.forEach((v,j)=>{const a=v.angleTo(Qs[j])*180/Math.PI/dt;if(a>fast){fast=a;fastOf=joints[j][0].name.replace(/^Bip01_?/,'')+' at '+t.toFixed(2)}});Qs=q;
      if(i%Math.max(6,Math.round(s.time*60/9))===3)bare=Math.max(bare,bareCloth()??0);track.push(t);
    });
    ended(0);ended(1);
    const accel=P.map(a=>{const l=[];for(let i=1;i<a.length-1;i++)if(!s.even||track[i]>s.even)l.push(Math.hypot(...[0,1,2].map(c=>a[i+1][c]-2*a[i][c]+a[i-1][c]))*3600);return l});
    out[n]={slideCm:R2(slide*100),slideAt:R2(slideAt),slipPerMetreCm:way>.5?R2(slipAll/way*100):null,soleUnderMm:R2(deep*1000),soleUnderAt:R2(deepAt),bothFeetOverMm:R2(air*1000),pelvisP95:R2(percentile(accel[0],.95)),pelvisMax:R2(Math.max(...accel[0])),headP95:R2(percentile(accel[1],.95)),headMax:R2(Math.max(...accel[1])),jointMax:Math.round(fast),joint:fastOf,bareThighPercent:R2(bare),answerMs:s.do.length&&typeof s.do[0][1]==='string'&&moved!==null?Math.round((moved-s.do[0][0])*1000):null,wayM:R2(way)};
    await turn();
  }
  return out;
}
/** What he costs: milliseconds of picture and script, triangles, memory. The picture is timed by turns with and without him. */
async function cost({w=1440,h=810,rounds=24,each=6}={}){
  const gl=engine.renderer.getContext(),pixel=new Uint8Array(4),wait=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel),median=a=>percentile(a,.5),out={};size(w,h);setLight('high');
  const kept=body.follow.bind(body),write=pose.write.bind(pose);let follow_=0,calls=0;body.follow=(dt,m)=>{const a=performance.now();kept(dt,m);follow_+=performance.now()-a;calls++};
  const spots={walk3m:null,talk:[[0,.02,1.0],30],far12m:[[3,1.2,12],50]};
  for(const [name,spot] of Object.entries(spots)){
    place({...lane});if(!spot)hold('KeyW AltLeft');for(let i=0;i<60;i++)walker.update(1/60);const on=[],off=[],script=[];let steps=0,sum=0;
    for(let r=0;r<rounds*2;r++){
      const him=r%2===0;let best=1e9;
      for(let i=0;i<each;i++){
        if(!spot&&walker.worldPos.z-Z<-60){walker.enterAt(X+lane.x,Z,0,-.1);walker.setThirdPerson(true)}
        const a=performance.now();walker.update(1/60);sum+=performance.now()-a;steps++;
        if(spot){aim(carried('Head',[0,1.62,.03],_w),spot[0],spot[1],hero.motion.yaw)}
        whole();root.visible=him;wait();const b=performance.now();engine.renderFrame(1/60,controls);wait();if(i>1)best=Math.min(best,performance.now()-b);
      }
      (him?on:off).push(best);await turn();
    }
    const pairs=on.map((v,i)=>v-off[i]);out[name]={pictureMs:R2(median(pairs)),spread:[R2(percentile(pairs,.25)),R2(percentile(pairs,.75))],wholePictureMs:R2(median(on)),controllerAndHeroMs:R2(sum/steps),heroFrameMs:R2(hero.ms),lod:body.detail??null};
  }
  hold('');body.follow=kept;out.followMs=R2(follow_/calls);out.poseWriteMs=(()=>{const a=performance.now();for(let i=0;i<400;i++)write();return R2((performance.now()-a)/400)})();
  const parts={};let tri=0,casts=0,bytes=0;const seen=new Set(),pictures=new Set();
  for(const m of meshes()){
    const g=m.geometry,all=(g.index??g.attributes.position).count,r=g.drawRange,n=Math.round(Math.max(0,Math.min(all,r.start+r.count)-r.start)/3)*(m.isInstancedMesh?m.count:1);
    if(shown(m)||m.visible){parts[m.name+(parts[m.name]?'·'+m.id:'')]=n;tri+=n;if(m.castShadow)casts+=n}
    for(const a of [...Object.values(g.attributes),g.index])if(a?.array&&!seen.has(a.array.buffer)){seen.add(a.array.buffer);bytes+=a.array.byteLength}
    for(const q of [m.material].flat())for(const t of [...Object.values(q),...Object.values(engine.renderer.properties.get(q).uniforms??{}).map(u=>u?.value)])if(t?.isTexture&&t.image?.width&&!t.isRenderTargetTexture&&/people|hair|limb|nail|skin|linen|strand|hero|lykos/i.test((t.image.currentSrc||t.image.src||t.name||'')+(q.map===t||q.normalMap===t||q.roughnessMap===t||q.alphaMap===t?'hero':'')))pictures.add(t);
  }
  out.triangles=tri;out.shadowTriangles=casts;out.meshes=Object.keys(parts).length;out.trianglesByMesh=parts;out.geometryMB=R2(bytes/1048576);out.pictures=[...pictures].map(t=>`${t.name||'?'} ${t.image.width}x${t.image.height}`);out.picturesMB=R2([...pictures].reduce((s,t)=>s+t.image.width*t.image.height*(t.isCompressedTexture?1:4)*(t.generateMipmaps||t.mipmaps?.length?4/3:1),0)/1048576);
  out.heroLoadMs=Math.round(heroTime);return out;
}
/**
 * Another outfit while the pictures run. before: the longest picture of the same walk with nothing to do, which is what the Mac
 * itself is worth just now; during: with the change in it. script: what the thread was busy with in one go, waiting left out.
 */
async function change(ids,back){
  if(!body.dress)return null;if(back){const c=await import('/src/life/wear/catalogue.js'),r={};r.there=await change(ids);r.back=await change(Object.values(c.START).filter(Boolean).concat('m-old'));r.again=await change(ids);return r}
  place({...lane});hold('KeyW');for(let i=0;i<30;i++){walker.update(1/60);draw(1/60)}
  const walk=async(until)=>{
    const r={pictures:0,longest:0,script:0};let then=performance.now();
    while(!until(r)){await new Promise(q=>requestAnimationFrame(q));const t=performance.now();walker.update(1/60);draw(1/60);const now=performance.now();r.script=Math.max(r.script,now-t);r.longest=Math.max(r.longest,now-then);then=now;r.pictures++}
    r.longest=Math.round(r.longest);r.script=R2(r.script);return r;
  };
  const tasks=[],watch=new PerformanceObserver(l=>tasks.push(...l.getEntries().map(e=>Math.round(e.duration))));
  const before=await walk(r=>r.pictures>=120);watch.observe({entryTypes:['longtask']});
  let busy=true,ok;const wished=body.dress(ids).then(v=>{ok=v;busy=false}),during=await walk(()=>!busy);await wished;await turn();watch.disconnect();
  const after=await walk(r=>r.pictures>=60);hold('');
  return {ok,before,during,after,tasksOver50ms:tasks,...Object.fromEntries(Object.entries(body.wardrobe.times??{}).map(([k,v])=>[k,R2(v)]))};
}

/** Tiles in rows on one sheet. rows: [[{id,label,w,h}]]. Posted to /save?as=. */
async function compose(rows,{tall=0,wide=2400,as,title=''}={}){
  const lines=[];for(const r of rows){let line=[],x=0;for(const t of r){const k=tall?tall/t.h:1,w=Math.round(t.w*Math.min(k,wide/t.w)),h=Math.round(t.h*w/t.w);if(x+w>wide+1&&line.length){lines.push(line);line=[];x=0}line.push({...t,x,dw:w,dh:h});x+=w+6}if(line.length)lines.push(line)}
  const W=Math.max(...lines.map(l=>l.at(-1).x+l.at(-1).dw)),H=(title?30:0)+lines.reduce((s,l)=>s+Math.max(...l.map(t=>t.dh))+28,0),c=canvas(W,H),x=c.getContext('2d');x.fillStyle='#1d1b19';x.fillRect(0,0,W,H);let y=0;
  if(title){x.fillStyle='#fff';x.font='18px system-ui';x.fillText(title,8,21);y=30}
  for(const l of lines){for(const t of l){const i=new Image();i.src='/tile/'+t.id;await i.decode();x.drawImage(i,t.x,y,t.dw,t.dh);x.fillStyle='#e9e2d6';x.font='15px system-ui';x.fillText(t.label,t.x+6,y+t.dh+18)}y+=Math.max(...l.map(t=>t.dh))+28}
  await post('/save?as='+encodeURIComponent(as),await jpeg(c,.92));return [W,H];
}
async function wear(ids){if(!body.dress)return 'this copy knows no garments yet';const c=await import('/src/life/wear/catalogue.js'),what=ids==='picture'?c.PICTURE:ids==='start'?c.START:ids.split(',');if(Array.isArray(what))for(const id of what)if(!c.byId.has(id))throw Error(`Unknown garment ${id}. Known: ${[...c.byId.keys()].join(' ')}`);const ok=await body.dress(what),m=body.wardrobe.missing;return (ok?'':'NOT PUT ON. ')+Object.values(body.wardrobe.on).filter(Boolean).join(' ')+(m.length?' · stand-in for: '+m.join(' '):'')}
if(query.get('face'))body.face.hold=Object.fromEntries(query.get('face').split(',').map(q=>q.split('=')).map(([k,v])=>[k,+(v??1)]));
if(query.get('wind'))WEATHER_UNIFORMS.windStrength.value=+query.get('wind');

// The first pictures move the origin, ask for programs and fill what goes over from one picture to the next.
setLight('high');place();for(let i=0;i<12;i++){walker.update(1/60);draw(1/60);await turn()}
/** He is made once more, between pictures, as when he is called into a running game: how long, the longest steps, the longest picture. */
async function birth(){
  const was=session.phase;session.phase='ready';const long=[],began=performance.now();let last=began,on=true;(function f(t){if(!on)return;long.push(Math.round(t-last));last=t;requestAnimationFrame(f)})(began);
  globalThis.__breaths=[];try{const b=await loadHeroBody();b.dispose?.()}finally{on=false;session.phase=was}
  const steps=globalThis.__breaths.sort((a,b)=>b[0]-a[0]).slice(0,14).map(([t,w])=>t.toFixed(1)+' ms before '+w);delete globalThis.__breaths;
  return {ms:Math.round(performance.now()-began),pictures:long.sort((a,b)=>b-a).slice(0,8),steps};
}
Object.assign(window,{stage:{shoot,strip,film,measure,cost,compose,wear,change,birth,setLight,place,perform,follow,draw,size,views,sets,scripts,scriptSets,hero,body,walker,engine,openedMs:performance.now()-began},__ATHENS:engine,__WALKER:walker,__READY:true});
if(query.get('run')==='1'){
  size(innerWidth,innerHeight);addEventListener('resize',()=>size(innerWidth,innerHeight));setLight(query.get('light')??'high');placeLamp();place({yaw:facing});if(see)body.see=see;let then=performance.now();
  const loop=()=>{requestAnimationFrame(loop);const now=performance.now(),dt=clamp((now-then)/1000,.001,.1);then=now;walker.update(dt);engine.renderFrame(dt,controls)};loop();
}
