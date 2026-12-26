// He sits down, sits, gets up, squats and stoops: how much of his undergarment is seen between his knees from in front, and how evenly the wool moves.
import {buildRider} from './city-rig.mjs';import {T} from './hero-rig.mjs';import {sexOf} from './folk-rig.mjs';import {yard,gait,KEYS} from './flight-lab.mjs';
const W=165,H=220,HALF=Math.tan(17*Math.PI/180),step=1/60;
/** Where one looks from, seen from his hips: at the height of his knees, near by, and as in a talk. */
export const EYES={low:[-.5,-.55,2.8],near:[.9,.35,1.7],front:[.6,.2,3.6]};
/**
 * How many points of a picture 330 x 440 show the undergarment and no wool before it. It is no garment of its own but painted on the skin (hero-skin.js,
 * shifted); wool that has sunk in by up to half a centimetre is drawn over the skin all the same.
 */
export function undergarment(body,eye,SUNK=.005){
  body.pose.write();body.root.updateMatrixWorld(true);const M=body.root.matrixWorld.clone().invert(),v=new T.Vector3(),c=body.pose.P('Pelvis').clone(),from=c.clone().add(new T.Vector3(...eye)),at=c.clone().setY(c.y-(eye===EYES.near?-.1:.1)),
    cam=new T.Matrix4().lookAt(from,at,new T.Vector3(0,1,0)).setPosition(from).invert(),deep=new Float32Array(W*H).fill(9),is=new Uint8Array(W*H);
  const lay=(mesh,use,kind,near)=>{if(!mesh?.geometry?.index)return;mesh.skeleton?.update();const I=mesh.geometry.index,memo=[],own=mesh.matrixWorld.clone().premultiply(M).premultiply(cam),p=i=>memo[i]??=(mesh.getVertexPosition(i,v).applyMatrix4(own),[(v.x/(-v.z*HALF)*H/2+W/2),H/2-v.y/(-v.z*HALF)*H/2,-v.z-near]);
    for(let t=0;t<I.count;t+=3){const a=I.getX(t),b=I.getX(t+1),d=I.getX(t+2);if(use&&!use(a))continue;const [x0,y0,z0]=p(a),[x1,y1,z1]=p(b),[x2,y2,z2]=p(d),area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<1e-9)continue;
      for(let y=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));y<=Math.min(H-1,Math.max(y0,y1,y2));y++)for(let x=Math.max(0,Math.ceil(Math.min(x0,x1,x2)));x<=Math.min(W-1,Math.max(x0,x1,x2));x++){
        const q=((x1-x)*(y2-y)-(x2-x)*(y1-y))/area,r=((x2-x)*(y0-y)-(x0-x)*(y2-y))/area,s=1-q-r;if(q<0||r<0||s<0)continue;const z=q*z0+r*z1+s*z2,k=y*W+x;if(z<deep[k]){deep[k]=z;is[k]=kind?kind(q>r&&q>s?a:r>s?b:d):0}}}};
  const B=body.parts.body,R=B.geometry.userData.rest,shift=i=>R[3*i+1]>.72&&R[3*i+1]<1.02&&Math.abs(R[3*i])<.205?1:0;
  lay(B,i=>R[3*i+1]>.25&&R[3*i+1]<1.3,shift,0);lay(body.parts.chiton,null,null,SUNK);lay(body.parts.himation??body.parts.mantle,null,null,SUNK);
  let n=0;for(const k of is)n+=k;return 4*n;
}
/** A cast of one, as the scenes of the story have it: he plays its `lykos`. Its clock is turned here. */
class One {
  constructor(hero,ground,men){Object.assign(this,{hero,ground,people:new Map(),played:null,folk:{sexes:{men}}})}
  has(n){return this.people.has(n)} _face(){return null}
  put(x,z,yaw,act){this.people.set('lykos',{x,z,yaw,want:act,p:{id:'story:lykos',x,z,y:this.ground(x,z),yaw,act,was:act,time:1,wasTime:0,mix:0,own:[],shown:false,look:{sex:'men',tall:this.hero.body.height,things:[]}}})}
  act(act){const {p}=this.people.get('lykos');Object.assign(p,{was:p.act,wasTime:p.time,mix:1,act,time:.05})}
  step(dt){for(const {p} of this.people.values()){p.time+=dt;p.wasTime+=dt;p.mix=Math.max(0,p.mix-dt/.5)}}
}
export async function seatLab(){
  const {AthensCollisionWorld}=await import('../../src/core/collision_world.js'),rig=await buildRider({world:new AthensCollisionWorld(),floor:yard}),{walker:w,hero}=rig,m=hero.motion,{body}=hero,X=-1520,Z=-1890;
  let cast=null;const men=await sexOf('men'),scene=act=>{const q=w.worldPos,b=/^sit/.test(act)?.45:0;if(!cast){cast=new One(hero,yard,men);cast.put(q.x,q.z,m.yaw,'idle');hero.plays(cast);return}const {p}=cast.people.get('lykos');if(b){p.x-=Math.sin(p.yaw)*b;p.z-=Math.cos(p.yaw)*b}cast.act(act)};
  const still=()=>{cast=null;for(const k of KEYS)rig.up(k);rig.up('KeyC');hero.bed?.end?.(true);hero.bed=null;hero.scene?.end?.();hero.scene=null;w.isCrouching=false;hero.gesture=m.gesture=null;hero.waits=1e9;w.enterAt(X,Z,0,-.1);w.setThirdPerson(true);hero.camera.reset();for(let i=0;i<50;i++)w.update(step)};
  const place=()=>{const q=w.worldPos,y=m.yaw,f=[Math.sin(y),Math.cos(y)];return {stand:[q.x,q.z],seat:[q.x-f[0]*.45,q.z-f[1]*.45],high:.46,floor:w._feetY,yaw:y,door:[q.x+f[0]*3,q.z+f[1]*3],aim:[q.x,.9,q.z],lens:[[q.x+f[0]*3,1.8,q.z+f[1]*3]]}};
  const go=g=>gait(g,.3).map(([t,k])=>[t,()=>{for(const c of KEYS)rig.up(c);for(const c of k.split(' ').filter(Boolean))rig.down(c)}]);
  const DOES={walks:{time:5,do:go('walk')},jogs:{time:5,do:go('jog')},sits:{time:6,do:[[.2,()=>hero.rest(place(),{then(){}})]]},rises:{time:5,do:[[0,()=>hero.rest(place(),{seated:true})]]},stoops:{time:4,do:[[.2,()=>hero.play('pickup')]]},'sits on a bench':{time:6,do:[[.1,()=>scene('idle')],[.8,()=>scene('sit')],[4,()=>scene('idle')]]},'squats at a hearth':{time:5.6,do:[[.1,()=>scene('idle')],[.6,()=>scene('squat')],[3.6,()=>scene('idle')]]},crouches:{time:3.4,do:[[.2,()=>rig.down('KeyC')],[2,()=>rig.up('KeyC')]]}};
  return {rig,body,DOES,async wear(o){await body.dress(o)},
    /**
     * each: every which picture is looked at, 0: none. seen: a lens is three metres off, and he takes his bag off as in the game; look(t): called in every picture. → rows {t, n: points of undergarment by eye}; pictures, and jolts: in how many of them some thread of the
     * skirt changes its movement by more than 5 cm from one picture to the next.
     */
    run(what,{each=4,eyes=Object.keys(EYES),seen=false,look=null}={}){
      still();const o=DOES[what],todo=[...o.do],rows=[];let t=0,a=null,b=null,jolts=0,pictures=0;
      for(let i=0;t<o.time;i++){while(todo.length&&t>=todo[0][0]-1e-6)todo.shift()[1]();hero.looked=0;cast?.step(step);if(seen)body.see(3,34,step);w.update(step);t+=step;look?.(t);
        const s=body.parts.chiton.userData.solver,part=s.now.part,P=Float32Array.from(s.P);if(b&&t>.1){let most=0;for(let q=0;q<P.length;q+=4)if(part[q/4]===3)most=Math.max(most,Math.hypot(P[q]-2*b[q]+a[q],P[q+1]-2*b[q+1]+a[q+1],P[q+2]-2*b[q+2]+a[q+2]));pictures++;if(most>.05)jolts++}a=b;b=P;
        if(each&&i%each===0)rows.push({t,n:Object.fromEntries(eyes.map(e=>[e,undergarment(body,EYES[e])]))})}
      still();return {rows,jolts,pictures};
    }};
}
