// Test complete object bounds against a room's exits. The envelope sits
// inside the shell's solid walls and foundation. Treat every window, the
// whole front, and even a roofed courtyard as open to the outside.
import {Sphere,Vector3} from 'three';

function outside(lo,hi,len,u,d,r){
  // Signed distances to the planes through the eye and aperture edges.
  // Unnormalised normals avoid a divide near parallel viewing directions.
  return u*len-lo*d < -r*Math.sqrt(len*len+lo*lo) ||
         u*len-hi*d >  r*Math.sqrt(len*len+hi*hi);
}

export function roomVisibility(entries,root,horizon){
  const eye=new Vector3(),bound=new Sphere();
  let room,land,ex,ey,ez,hw,hd,top,c,s;
  function begin(camera){
    land=horizon?.begin(camera);
    room=null;
    eye.setFromMatrixPosition(camera.matrixWorld).sub(root.position);
    if(camera.near>.16)return !!land;
    for(const {spec,floorY,shell} of entries){
      const x=eye.x-spec.x,z=eye.z-spec.z;
      if(!shell.openings||x*x+z*z>(spec.w+spec.d)**2)continue;
      c=Math.cos(spec.rotY);s=Math.sin(spec.rotY);
      ex=x*c-z*s;ey=eye.y-floorY;ez=x*s+z*c;
      hw=spec.w*.5-shell.openings.inset;
      hd=spec.d*.5-shell.openings.inset;
      top=spec.h-.08;
      // Leave extra clearance for the near clip plane at an oblique angle.
      if(Math.abs(ex)>hw-.49||ey<.5||ey>top-.5||ez< -hd+.49||ez>hd+2)continue;
      room=shell.openings;
      return true;
    }
    return !!land;
  }
  function behindWalls(local,world){
    bound.copy(local).applyMatrix4(world);
    const p=bound.center;
    const vx=p.x-eye.x-root.position.x,vz=p.z-eye.z-root.position.z;
    const x=vx*c-vz*s,y=p.y-eye.y-root.position.y,z=vx*s+vz*c,r=bound.radius+.08;
    // Never discard anything that could be in the room, or seen looking
    // back through the entrance. At the doorstep all rays to the object
    // must cross the front rectangle before we can use the other walls.
    if(z+r>=0 || (Math.abs(x+ex)<=hw+r&&z+ez>=-hd-r&&y+ey>=-r&&y+ey<=top+r))return false;
    if(ez>=hd){
      const len=ez-hd;
      if(-z-r<=len||outside(-hw-ex,hw-ex,len,x,-z,-r)||
         outside(-ey,top-ey,len,y,-z,-r))return false;
    }
    // The sky opening must be kept even if the current room has rafters.
    if(y+r>=top-ey && !outside(-hw-ex,hw-ex,top-ey,x,y,r) &&
       !outside(-hd-ez,hd-ez,top-ey,z,y,r))return false;
    for(const side of [-1,1]){
      const len=hw-side*ex,d=side*x;
      if(d+r<len)continue;
      const windows=side<0?room.left:room.right;
      for(const w of windows){
        if(!outside(w.z-w.w*.5-ez,w.z+w.w*.5-ez,len,z,d,r)&&
           !outside(w.sill-ey,w.sill+w.h-ey,len,y,d,r))return false;
      }
    }
    return true;
  }
  return {begin,occluded(local,world){
    return !!((room&&behindWalls(local,world))||(land&&horizon.occluded(local,world)));
  }};
}
