// Walls before he runs into them: how far it is to the next one on his way and
// which way it faces. With that he is slower in time and goes along it, as a
// man does who sees it, instead of being stopped by it from one picture to the next.

import {LOW} from './headroom.js';

const HIT={far:0,nx:0,nz:0,high:0,tag:null};
/**
 * The next upright thing a man of half width r, standing at height y, would
 * touch on the way (dx,dz), at most `range` metres off, or null. People are
 * left out: he goes round them. The answer is used again by the next call.
 */
export function wallAhead(world,x,z,y,dx,dz,range,r,tall=LOW){
  if(!world)return null;
  const pad=r+.1,ex=x+dx*range,ez=z+dz*range,list=world._collect(Math.min(x,ex)-pad,Math.max(x,ex)+pad,Math.min(z,ez)-pad,Math.max(z,ez)+pad);let best=null;HIT.far=range;
  for(const c of list){
    if(y>=c.maxY-(c.stepHeight??.20)||y+tall<=c.minY+.12||c.tag?.startsWith('person')||c.isPassable?.())continue;
    let s=0;
    for(let i=0;i<14;i++){
      const px=x+dx*s-c.cx,pz=z+dz*s-c.cz;let nx,nz,d;
      if(c.kind==='cyl'){d=Math.hypot(px,pz)||1e-6;nx=px/d;nz=pz/d;d-=c.radius}
      else{
        const lx=px*c.cosR-pz*c.sinR,lz=px*c.sinR+pz*c.cosR,ox=lx-Math.max(-c.halfW,Math.min(c.halfW,lx)),oz=lz-Math.max(-c.halfD,Math.min(c.halfD,lz));let ax,az;d=Math.hypot(ox,oz);
        if(d>1e-5){ax=ox/d;az=oz/d}else{const gx=c.halfW-Math.abs(lx),gz=c.halfD-Math.abs(lz);if(gx<gz){ax=Math.sign(lx)||1;az=0;d=-gx}else{ax=0;az=Math.sign(lz)||1;d=-gz}}
        nx=ax*c.cosR+az*c.sinR;nz=-ax*c.sinR+az*c.cosR;
      }
      d-=r;
      if(d<.004){if(nx*dx+nz*dz<-1e-3&&(s<HIT.far||!best)){best=HIT;HIT.far=s;HIT.nx=nx;HIT.nz=nz;HIT.high=c.maxY-y;HIT.tag=c.tag??null}break}
      s+=d;if(s>=HIT.far)break;
    }
  }
  return best;
}
const WAY={x:0,z:0};
const LATE=.12; // seconds by which his legs are behind what he wishes
/** The velocity he can wish for so close to a wall: (vx,vz) without what would run him into it. It fades over the way he needs to slow down. */
export function givesWay(world,x,z,y,vx,vz,r){
  WAY.x=vx;WAY.z=vz;
  for(let i=0;i<2;i++){
    const v=Math.hypot(WAY.x,WAY.z);if(v<.05)break;
    const w=wallAhead(world,x,z,y,WAY.x/v,WAY.z/v,v*v/14+LATE*v+.05,r);if(!w)break;
    // Up to a low wall he may run: he may want to go over it.
    const into=-(WAY.x*w.nx+WAY.z*w.nz),gap=Math.max(0,w.far-LATE*v)*into/v,most=Math.sqrt(2*(w.high<1.06?14:7)*gap);
    if(into<=most)break;
    WAY.x+=w.nx*(into-most);WAY.z+=w.nz*(into-most);
  }
  return WAY;
}
