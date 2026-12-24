// What the game's own lens sees of a ride: the real horse and the real dressed
// man on open ground, moved by keys. For every frame it says whether the whole
// horse is in the picture, how much of the man his own horse hides, and how
// evenly the picture moves.   node test/support/lens.mjs [name of a ride]
import {T,saddled} from './hero-rig.mjs';
import {buildRider} from './city-rig.mjs';
import {AthensCollisionWorld} from '../../src/core/collision_world.js';
import {gaits} from '../../src/game/horse-gait.js';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export async function stage({world=new AthensCollisionWorld(),floor=()=>0,aspect=16/9}={}){
  const rig=await buildRider({world,floor}),{walker:w,hero,horse,engine}=rig;
  horse.body.root.removeFromParent();horse.body=await saddled();hero.body.root.parent.add(horse.body.root);
  const cam=engine.camera;cam.aspect=aspect;cam.updateProjectionMatrix();
  const skins=(root,step)=>{const out=[];root.traverse(m=>{if(!m.isSkinnedMesh||!m.visible)return;const at=m.geometry.attributes.position,own=new Set();for(const i of m.geometry.index?m.geometry.index.array:[...Array(at.count).keys()])own.add(i);out.push({m,at,list:[...own].filter((_,k)=>k%step===0)})});return out};
  const nag=skins(horse.body.root,23),man=skins(hero.body.root,97),v=new T.Vector3(),W=192,H=108,deep=new Float32Array(W*H);
  const local=(x,z)=>engine.floatingOrigin.worldToLocalXZ(x,z);
  const each=(set,f)=>{for(const {m,at,list} of set)for(const i of list){v.fromBufferAttribute(at,i);m.applyBoneTransform(i,v);m.localToWorld(v);f(v,m,i)}};
  /** How near every point of the picture the horse is. */
  function draw(){
    deep.fill(1e9);const skin=horse.body.root.getObjectByName('horse-body'),at=skin.geometry.attributes.position,x=skin.geometry.index.array,P=new Float32Array(at.count*3),done=new Uint8Array(at.count);
    const point=i=>{if(done[i])return;done[i]=1;v.fromBufferAttribute(at,i);skin.applyBoneTransform(i,v);skin.localToWorld(v);v.applyMatrix4(cam.matrixWorldInverse);const far=-v.z;v.applyMatrix4(cam.projectionMatrix);P[3*i]=(v.x*.5+.5)*W;P[3*i+1]=(.5-v.y*.5)*H;P[3*i+2]=far};
    for(let t=0;t<x.length;t+=3){const [a,b,c]=[x[t],x[t+1],x[t+2]];point(a);point(b);point(c);if(Math.min(P[3*a+2],P[3*b+2],P[3*c+2])<.05)continue;
      const [ax,ay,bx,by,cx,cy]=[P[3*a],P[3*a+1],P[3*b],P[3*b+1],P[3*c],P[3*c+1]],D=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(D)<1e-9)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
      for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const px=X+.5,py=Y+.5,u=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/D,q=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/D;if(u<-.01||q<-.01||u+q>1.01)continue;const far=P[3*a+2]+(P[3*b+2]-P[3*a+2])*u+(P[3*c+2]-P[3*a+2])*q,k=Y*W+X;if(far<deep[k])deep[k]=far}
    }
  }
  /** The picture now. Heights and sides run from -1 to 1 across it. */
  function see({hidden=false}={}){
    hero.body.root.parent.updateMatrixWorld(true);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const o={low:9,high:-9,left:9,right:-9};
    each(nag,p=>{p.applyMatrix4(cam.matrixWorldInverse);if(-p.z<.1){o.low=-9;return}p.applyMatrix4(cam.projectionMatrix);o.low=Math.min(o.low,p.y);o.high=Math.max(o.high,p.y);o.left=Math.min(o.left,p.x);o.right=Math.max(o.right,p.x)});
    // Of the man what lies above the horse's back counts: his legs hang at its sides.
    if(hidden)draw();let all=0,gone=0,top=-9,side=0;const back=horse.gait.y+1.36;
    each(man,p=>{const high=p.y>back;p.applyMatrix4(cam.matrixWorldInverse);const far=-p.z;p.applyMatrix4(cam.projectionMatrix);if(!high)return;top=Math.max(top,p.y);all++;side+=p.x;if(hidden){const X=Math.floor((p.x*.5+.5)*W),Y=Math.floor((.5-p.y*.5)*H);if(X>=0&&Y>=0&&X<W&&Y<H&&deep[Y*W+X]<far-.02)gone++}});
    o.head=top;o.man=side/all;o.hidden=gone/all;return o;
  }
  const X=-1500,Z=-1900,press=c=>{rig.down(c);rig.up(c)};
  /** Up on the horse, standing, seen from behind. */
  function mount(x=X,z=Z,yaw=Math.PI){
    for(const c of ['KeyW','KeyA','KeyD','KeyS','ShiftLeft','AltLeft'])rig.up(c);if(horse.ridden)horse.dismount(true);horse.state='none';horse.speed=horse.spin=0;hero.kind='foot';
    w.enterAt(x,z,yaw+Math.PI,-.1);w.setThirdPerson(true);horse.put(x,z,yaw,'Korax');horse.state='ridden';horse.u=1;hero.kind='horse';horse.want=0;horse.pace.v=0;horse.pace.a=0;horse.seenShift=w._shiftAt;horse.seenAlt=w._altAt;for(let i=0;i<120;i++)w.update(1/60);
  }
  /** The lens in the city, and against the horse. */
  const where=()=>{const [x,z]=local(0,0),c=cam.position;return {x:c.x-x,y:c.y,z:c.z-z,yaw:w.yaw,pitch:w.pitch,fov:cam.fov,dist:hero.camera.dist,v:hero.now,gait:horse.gait.gait,hx:horse.x,hy:horse.gait.y,hz:horse.z,course:horse.yaw}};
  return {...rig,w,cam,see,mount,where,press,gaits,local};
}
/** Rides: what is pressed when, in seconds. m: turn of the visitor's hand, rad/s. */
export const rides={
  walk:{for:9,keys:[[.2,'+KeyW']]},
  trot:{for:10,keys:[[.2,'+KeyW'],[.6,'ShiftLeft']]},
  canter:{for:12,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft']]},
  gallop:{for:14,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft'],[1.2,'ShiftLeft']]},
  'gallop, let go':{for:16,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft'],[1.2,'ShiftLeft'],[10,'-KeyW']]},
  'trot, turn by key':{for:16,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[7,'+KeyD'],[11,'-KeyD']]},
  'canter, turn by key':{for:18,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft'],[8,'+KeyA'],[12,'-KeyA']]},
  'gallop, turn by key':{for:20,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft'],[1.2,'ShiftLeft'],[10,'+KeyD'],[14,'-KeyD']]},
  'canter, turn by hand':{for:16,keys:[[.2,'+KeyW'],[.6,'ShiftLeft'],[.9,'ShiftLeft']],hand:t=>t>8&&t<9.5?.9*Math.sin((t-8)/1.5*Math.PI):0},
};
/** One ride. Returns a row for every frame; what costs more, every `look` frames. */
export function film(st,name,{look=6,hidden=false,fps=60,reduced=false}={}){
  const r=rides[name],{w}=st,rows=[],todo=[...r.keys];st.mount();w.reducedMotion=reduced;
  for(let i=0;i<r.for*fps;i++){const t=i/fps;
    while(todo.length&&todo[0][0]<=t){const k=todo.shift()[1];k[0]==='+'?st.down(k.slice(1)):k[0]==='-'?st.up(k.slice(1)):st.press(k)}
    if(r.hand)w.yaw+=r.hand(t)/fps;w.update(1/fps);
    const o={t,...st.where()};if(look&&i%look===0)Object.assign(o,{seen:st.see({hidden})});rows.push(o);
  }
  for(const c of ['KeyW','KeyA','KeyD'])st.up(c);return rows;
}
/** How the picture moves: greatest speed and acceleration of the lens against a point carried evenly with the horse, turn of the view, change of the field. */
export function smoothness(rows,dt=1/60,from=0){
  const a=rows.filter(r=>r.t>=from),rel=a.map(r=>[r.x-r.hx,r.y-r.hy,r.z-r.hz]),m={v:0,a:0,turn:0,swing:0,zoom:0,lift:0};
  for(let i=1;i<a.length;i++){const v=k=>(rel[i][k]-rel[i-1][k])/dt;m.v=Math.max(m.v,Math.hypot(v(0),v(1),v(2)));m.turn=Math.max(m.turn,Math.abs(wrap(a[i].yaw-a[i-1].yaw))/dt);m.zoom=Math.max(m.zoom,Math.abs(a[i].fov-a[i-1].fov)/dt);m.lift=Math.max(m.lift,Math.abs(v(1)));
    if(i>1){const u=k=>(rel[i][k]-2*rel[i-1][k]+rel[i-2][k])/dt/dt;m.a=Math.max(m.a,Math.hypot(u(0),u(1),u(2)));m.swing=Math.max(m.swing,Math.abs(wrap(a[i].yaw-2*a[i-1].yaw+a[i-2].yaw))/dt/dt)}}
  return m;
}
if(import.meta.url===new URL(process.argv[1],'file:').href){
  const st=await stage(),only=process.argv[2],n=(x,d=2,w=6)=>x.toFixed(d).padStart(w);
  console.log('ride                   lowest highest  left  right  man   head hidden | dist  high  fov  pitch | lens m/s m/s2 view rad/s rad/s2 field deg/s');
  for(const name of Object.keys(rides)){if(only&&only!==name)continue;
    const rows=film(st,name,{hidden:true,look:7}),s=smoothness(rows,1/60,.1),seen=rows.filter(r=>r.seen),f=k=>seen.map(r=>r.seen[k]),z=rows.at(-1);
    console.log(name.padEnd(22),n(Math.min(...f('low'))),n(Math.max(...f('high'))),n(Math.min(...f('left'))),n(Math.max(...f('right'))),n(f('man').at(-1)),n(Math.max(...f('head'))),n(Math.max(...f('hidden'))),'|',n(z.dist,2,5),n(z.y-z.hy,2,5),n(z.fov,1,5),n(z.pitch,2,5),'|',n(s.v),n(s.a,1),n(s.turn),n(s.swing,1),n(s.zoom,1));
  }
  // From every side: is he whole, and is the man hidden by his own horse?
  if(!only)for(const pitch of [-.5,-.1,.15]){let line='';for(let k=0;k<8;k++){st.mount();const {w}=st;w.yaw+=k*Math.PI/4;w.pitch=pitch;st.hero.looked=0;for(let i=0;i<50;i++){st.hero.looked=0;w.update(1/60)}const o=st.see({hidden:true}),q=st.where();line+=` ${k*45}: ${o.low.toFixed(2)}/${o.hidden.toFixed(2)}/${q.dist.toFixed(1)}`}console.log('standing, view at pitch',pitch,'lowest/hidden/distance',line)}
  process.exit(0);
}
