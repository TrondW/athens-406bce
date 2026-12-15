// Test complete object bounds against a room's exits. The envelope sits
// inside the shell's solid walls and foundation. Treat every window, the
// whole front, and even a roofed courtyard as open to the outside.
import {Matrix4,Sphere,Vector3} from 'three';
import {partitionZ,plan} from '../arch/parthenon.js';
import {sanctuary} from '../arch/naos.js';

function outside(lo,hi,len,u,d,r){
  // Signed distances to the planes through the eye and aperture edges.
  // Unnormalised normals avoid a divide near parallel viewing directions.
  return u*len-lo*d < -r*Math.sqrt(len*len+lo*lo) ||
         u*len-hi*d >  r*Math.sqrt(len*len+hi*hi);
}

// The temple shafts only translate. A sphere encloses the whole shaft,
// but in plan the capital is much narrower than half its height. Fall
// back to the sphere if a future reconstruction tilts or scales a row.
function shaftRadius(mesh){
  if(!mesh.isInstancedMesh)return Infinity;
  const m=new Matrix4(),identity=new Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    if(!m.setPosition(0,0,0).equals(identity))return Infinity;
  }
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox,{center}=g.boundingSphere;
  return Math.hypot(Math.max(max.x-center.x,center.x-min.x),Math.max(max.z-center.z,center.z-min.z))+.08;
}

// Each windowless chamber has exactly one way in or out. Clip only known
// interior pieces on entry, and only fully exterior bounds on the way out.
// The whole doorway is kept clear even where an open bronze leaf overlaps.
function templeDoors(temple,otherWalls){
  const inverse=new Matrix4(),eye=new Vector3(),bound=new Sphere();
  const half=plan.cw/2,door=plan.doorW/2+.12;
  const members=new WeakMap();
  let inside=0,active=false,clearance=.5;
  const ceiling=side=>side>0?sanctuary.ceiling:10.19;
  function setEye(camera){
    inside=0;
    if(!temple.visible || !camera.isPerspectiveCamera)return false;
    inverse.copy(temple.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const {x,y,z}=eye;
    if(Math.abs(x)>120||Math.abs(z)>120||Math.abs(y)>32)return false;
    // A near-plane corner must not reach through the walls. This also
    // handles wide aspect ratios and the precompile camera's wider lens.
    const m=camera.projectionMatrix.elements;
    const reach=camera.near*Math.hypot((1+Math.abs(m[8]))/m[0],(1+Math.abs(m[9]))/m[5],1);
    if(!(reach<1.4))return false;
    clearance=Math.max(.5,reach+.04);
    if(Math.abs(x)<half-plan.t-clearance && y>plan.floorY+clearance && y<ceiling(z-partitionZ)-clearance &&
       z>plan.z0+plan.t+clearance && z<plan.z1-plan.t-clearance && Math.abs(z-partitionZ)>.6+clearance)
      inside=z>partitionZ?1:-1;
    return true;
  }
  function missesDoor(local,world,side,entering,horizontal=Infinity){
    const end=side>0?plan.z1:plan.z0;
    const len=side*(end-eye.z)-plan.t;
    if(entering){
      // From beside the nave neither chamber can be seen through its
      // solid side wall. In the jamb or near a wall, use the normal draw.
      if(len>clearance && Math.abs(eye.x)>half+clearance)return true;
      if(len>=-plan.t-clearance)return false;
    }
    bound.copy(local).applyMatrix4(world).applyMatrix4(inverse);
    const p=bound.center,r=bound.radius+.08;
    if(!entering && Math.abs(p.x)<=half+r && p.y>=plan.floorY-r && p.y<=ceiling(side)+r &&
       side*(p.z-partitionZ)>=-r && side*(p.z-end)<=r)return false;
    const d=(entering?-side:side)*(p.z-eye.z);
    const width=horizontal<r&&world.equals(temple.matrixWorld)?horizontal:r;
    return d+r<0 || outside(-door-eye.x,door-eye.x,Math.abs(len),p.x-eye.x,d,width) ||
      outside(plan.floorY-.12-eye.y,plan.colH-eye.y,Math.abs(len),p.y-eye.y,d,r);
  }
  for(const [name,side] of [['eastLower',1],['eastUpper',1],['east-Athena',1],['westIonic',-1],['timber',-1]]){
    const mesh=temple.getObjectByName('Parthenon:'+name);
    if(!mesh?.isMesh)continue;
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    const radius=shaftRadius(mesh);
    members.set(mesh,{occluded:(local,world)=>missesDoor(local,world,side,true,radius)||otherWalls(local,world)});
  }
  return {
    begin(camera){active=setEye(camera);return active;},
    forMesh(mesh){if(active&&!inside)return members.get(mesh);},
    occluded(local,world){return inside!==0&&missesDoor(local,world,inside,false);}
  };
}

export function roomVisibility(entries,root,horizon,temple){
  const chambers=temple&&templeDoors(temple,otherWalls);
  const eye=new Vector3(),bound=new Sphere();
  let room,land,summit,ex,ey,ez,hw,hd,top,c,s;
  function begin(camera){
    land=horizon?.begin(camera);
    summit=chambers?.begin(camera);
    room=null;
    eye.setFromMatrixPosition(camera.matrixWorld).sub(root.position);
    if(camera.near>.16)return !!(land||summit);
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
    return !!(land||summit);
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
  function otherWalls(local,world){
    return !!((room&&behindWalls(local,world))||(land&&horizon.occluded(local,world)));
  }
  return {begin,forMesh:chambers?.forMesh,occluded(local,world){
    return !!(summit&&chambers.occluded(local,world)) || otherWalls(local,world);
  }};
}
