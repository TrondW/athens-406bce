// Object velocity without a second draw of the crowd. The nearest moving
// people, animals and carts become upright cylinders. A pixel inside one
// takes that body's motion, everything else moves with the camera.
import {Vector3,Vector4} from 'three';

export const MOVERS=12;
export const moversGLSL=/* glsl */`
  uniform vec4 moverBase[${MOVERS}],moverStep[${MOVERS}],moverFlow[${MOVERS}];
  uniform int moverCount;
  uniform vec3 moverUp;
  // Which body contains this view-space point? The ground under the feet
  // stays still, so start just above it.
  int moverAt(vec3 p){
    if(p.z<-45.)return -1;
    for(int i=0;i<moverCount;i++){
      vec3 d=p-moverBase[i].xyz;
      float h=dot(d,moverUp);
      if(h<.035||h>moverStep[i].w)continue;
      vec3 r=d-moverUp*h;
      if(dot(r,r)<moverBase[i].w*moverBase[i].w)return i;
    }
    return -1;
  }
`;

export function createMovers(){
  const many=()=>({value:Array.from({length:MOVERS},()=>new Vector4())});
  const uniforms={moverBase:many(),moverStep:many(),moverFlow:many(),moverCount:{value:0},moverUp:{value:new Vector3(0,1,0)}};
  const sources=[],known=new Map(),near=[],spare=[],v=new Vector3();
  let tick=0,eyeX=0,eyeZ=0,dtNow=0;
  // key must stay the same for one body between frames.
  function visit(key,x,y,z,radius,height){
    const d=(x-eyeX)**2+(z-eyeZ)**2;
    if(d>2025)return;
    let b=known.get(key);
    if(!b){b={x,y,z,vx:0,vy:0,vz:0,dx:0,dy:0,dz:0,tick,d};known.set(key,b)}
    const fresh=b.tick===tick-1;
    b.dx=fresh?x-b.x:0;b.dy=fresh?y-b.y:0;b.dz=fresh?z-b.z:0;
    // A pool slot or a respawn can jump. That is a cut, not a movement.
    if(b.dx*b.dx+b.dz*b.dz>Math.max(.04,(9*dtNow)**2)*4)b.dx=b.dy=b.dz=b.vx=b.vy=b.vz=0;
    // Distant groups step every few frames, so blur by their mean speed.
    const k=1-Math.exp(-dtNow*9);
    if(dtNow>0){b.vx+=(b.dx/dtNow-b.vx)*k;b.vy+=(b.dy/dtNow-b.vy)*k;b.vz+=(b.dz/dtNow-b.vz)*k}
    b.x=x;b.y=y;b.z=z;b.tick=tick;b.d=d;b.radius=radius;b.height=height;
    if(b.vx*b.vx+b.vz*b.vz>.02||b.dx*b.dx+b.dz*b.dz>1e-7)near.push(b);
  }
  return {
    uniforms,
    add(source){sources.push(source)},
    // Root-space eye position, seconds since the last frame.
    update(camera,root,dt){
      tick++;dtNow=dt;near.length=0;
      eyeX=camera.position.x-root.x;eyeZ=camera.position.z-root.z;
      if(dt>0)for(const s of sources)s(visit);
      if(near.length>MOVERS)near.sort((a,b)=>a.d-b.d);
      const n=Math.min(MOVERS,near.length);
      uniforms.moverCount.value=n;
      const view=camera.matrixWorldInverse;
      for(let i=0;i<n;i++){
        const b=near[i];
        v.set(b.x+root.x,b.y+root.y,b.z+root.z).applyMatrix4(view);
        uniforms.moverBase.value[i].set(v.x,v.y,v.z,b.radius);
        v.set(b.dx,b.dy,b.dz);turn(v,view);
        uniforms.moverStep.value[i].set(v.x,v.y,v.z,b.height);
        v.set(b.vx,b.vy,b.vz);turn(v,view);
        uniforms.moverFlow.value[i].set(v.x,v.y,v.z,0);
      }
      v.set(0,1,0);turn(v,view);uniforms.moverUp.value.copy(v);
      if(known.size>400){
        for(const [key,b] of known)if(b.tick<tick-1)spare.push(key);
        for(const key of spare)known.delete(key);
        spare.length=0;
      }
    },
  };
}
function turn(v,m){
  const {x,y,z}=v,e=m.elements;
  v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z);
}
