// One running step on a long wall. His path remains the walker's swept
// capsule. There is no sideways teleport and no second push in mid-air.
import {Vector3} from 'three';
import {smooth} from './hero-gait.js';

const v=new Vector3(),pole=new Vector3(),goal=new Vector3(),fingers=new Vector3(),thumb=new Vector3();
const touch=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
export function wallStep(hero){
  const w=hero.walker,{x,z}=w.worldPos,speed=hero.speed;
  if(!hero.embodied||speed<3.35||hero.held||hero.practice?.weight||w.isCrouching||
    !w._codes?.has('Space')||!hero.world?._collect)return null;
  const dx=w.velocity.x/speed,dz=w.velocity.z/speed;
  for(const wall of hero.world._collect(x-.85,x+.85,z-.85,z+.85)){
    // A whole building footprint includes the door, lintel and fittings.
    // Only a distinct stretch of wall gives a reliable support plane.
    if(wall.tag==='house'&&Math.min(wall.halfW,wall.halfD)>.65)continue;
    if(wall.tag?.startsWith('door:')||wall.kind==='cyl'||wall.isPassable?.()||wall.maxY<w._feetY+2.45||wall.minY>w._feetY+.35||
      /^(person|resident|horse|animal|tree)/.test(wall.tag??''))continue;
    // Both faces of a rectangular wall are eligible. Distance is taken
    // to the actual face, and the whole stride must fit before the corner.
    for(const [ax,az,r,len] of [[wall.cosR,-wall.sinR,wall.halfW,wall.halfD],
      [wall.sinR,wall.cosR,wall.halfD,wall.halfW]]){
      const along=dx*ax+dz*az;if(Math.abs(along)>.09)continue;
      const u=(x-wall.cx)*ax+(z-wall.cz)*az;
      const dist=Math.abs(u)-r;
      if(!(dist>.35&&dist<.56&&dist+along*Math.sign(u)*.4*speed<.61))continue;
      const start=(x-wall.cx)*az-(z-wall.cz)*ax,end=start+(dx*az-dz*ax)*speed*.45;
      if(Math.max(Math.abs(start),Math.abs(end))>len-.14)continue;
      const nx=-Math.sign(u)*ax,nz=-Math.sign(u)*az;
      const sign=nx*dz-nz*dx>0?1:-1;
      return {wall,t:0,nx,nz,sign,side:sign>0?'L':'R',dx,dz,x:x+nx*dist,z:z+nz*dist,
        y:w._feetY,speed};
    }
  }
  return null;
}

export function leanOnWall(h,dt){
  const o=h.wallStep;if(!o)return;
  const w=h.walker,m=h.motion,p=m.pose,{side,sign,nx,nz,x,z,y,dx,dz}=o;
  const t=o.t+=dt;
  const gap=(x-m.x)*nx+(z-m.z)*nz;
  if(t>=.54||w._isGrounded||h.vault||!h.embodied||o.wall.isPassable?.()||
    gap>.67||gap<.30||dx*w.velocity.x+dz*w.velocity.z<1.8||
    Math.cos(m.yaw)*dz+Math.sin(m.yaw)*dx<.68){h.wallStep=null;return}
  // About one metre per second of upward impulse over the planted
  // interval. The normal gravity and ceiling tests still run each tick.
  const push=touch(t,.12,.19,.29,.36);
  if(push&&w._codes.has('Space'))w._velY+=5.6*push*dt;
  const step=touch(t,.025,.157,.296,.485);
  const fore=side+'_Thigh',foot=side+'_Foot';
  // Stick the ball of the near foot to one point on the wall.
  v.set(x+dx*o.speed*.225-nx*.066,y+.98,z+dz*o.speed*.225-nz*.066);
  m.toLocal(v,goal);goal.lerp(p.P(foot),1-step);
  pole.set(sign*.71,.21,.86);
  if(step>0)p.limb(fore,side+'_Calf',foot,goal,pole);
  // An open guiding hand glides along the surface. The elbow folds
  // before contact and follows the shoulder as he leaves.
  const reach=touch(t,0,.15,.315,.528);
  v.set(m.x+nx*(gap-.005)+dx*.34,w._feetY+1.32,m.z+nz*(gap-.005)+dz*.34);
  m.toLocal(v,goal);
  goal.lerp(p.hold(side,v),1-reach);
  // The thumb points in the direction of travel. Reversing this
  // cross product puts the back of the hand against the stone.
  fingers.set(0,.94,.34);thumb.set(-sign*.06,-.34,.94);
  pole.set(sign*.19,-.87,-.48);
  // Lift the palm before turning it away. Otherwise the back of the
  // hand brushes the wall during the last part of the descent.
  const facing=touch(t,0,.15,.38,.535);
  p.reach(side,goal,{elbow:pole,fingers,thumb,turn:facing,brace:.88*facing,seedGrip:true});
  p.grip(side,.26-.21*reach);
}
