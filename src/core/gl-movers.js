// Object velocity without a second draw of the crowd. The nearest moving
// people, animals and carts become upright cylinders. A pixel inside one
// takes that body's motion, everything else moves with the camera.
//
// A cylinder holds more than the body: uphill the street before his feet rises into it, and a stair, a kerb or a wall beside him.
// They went along with him then, and a round patch of blurred ground walked through the city around his feet. So the fourth channel of
// the picture is asked too (gl-own-normal.js): people, animals and all they wear write a number of their own there, everything else
// writes 1. What is `plain` in this way stays where it is, unless it is higher above his soles than that body's `bare`: something he
// carries may have no number.
//
// One body comes nearer to the eye than all others: the man we walk with. His arms and legs swing against his walk, and
// his head turns while he stands. So each of his limbs brings its own movement since the last picture, turn included.
import {Matrix4,Vector3,Vector4} from 'three';

export const MOVERS=12,LIMBS=17,THIN=.03,OWN=64; // THIN, m: what is no thicker is a thing that he holds, not a part of him, and counts OWN times
export const moversGLSL=/* glsl */`
  uniform vec4 moverBase[${MOVERS}],moverStep[${MOVERS}],moverFlow[${MOVERS}]; // place and radius, step and height, speed and bare
  uniform int moverCount;
  uniform vec3 moverUp;
  // Which body contains this view-space point? The ground under the feet
  // stays still, so start just above it.
  int moverAt(vec3 p,bool plain){
    if(p.z<-45.)return -1;
    for(int i=0;i<moverCount;i++){
      vec3 d=p-moverBase[i].xyz;
      float h=dot(d,moverUp);
      if(h<(plain?moverFlow[i].w:.035)||h>moverStep[i].w)continue;
      vec3 r=d-moverUp*h;
      if(dot(r,r)<moverBase[i].w*moverBase[i].w)return i;
    }
    return -1;
  }
  uniform vec4 limbHome,limbA[${LIMBS}],limbB[${LIMBS}];
  uniform mat4 limbWas[${LIMBS}];
  uniform int limbCount;
  uniform float limbRate;
  uniform vec4 limbFrame; // where he is in the picture: left, bottom, right, top
  uniform vec4 limbGround; // where he stands, and his bare
  bool limbless(vec3 p,bool plain){return limbCount==0||plain&&dot(p-limbGround.xyz,moverUp)<limbGround.w;}
  // The limb that this point belongs to: the one it lies deepest in, measured by how thick each is with its clothes.
  int limbAt(vec3 p,bool plain){
    int found=-1;
    vec3 h=p-limbHome.xyz;
    if(limbless(p,plain)||dot(h,h)>limbHome.w*limbHome.w)return found;
    float best=1.;
    for(int i=0;i<limbCount;i++){
      vec3 d=p-limbA[i].xyz;
      d-=limbB[i].xyz*clamp(dot(d,limbB[i].xyz)*limbB[i].w,0.,1.);
      float far=dot(d,d)*limbA[i].w;
      if(far<best){best=far;found=i;}
    }
    return found;
  }
  // Where this point of him was in the picture before. Between two limbs, and out to the hem that no limb holds, one way passes
  // into the other: where they met in a line, the cloth had a crack in every picture that is worked out from the way of its points.
  bool limbsWere(vec3 p,bool plain,out vec3 was){
    was=p;
    vec3 h=p-limbHome.xyz;
    if(limbless(p,plain)||dot(h,h)>limbHome.w*limbHome.w)return false;
    int body=moverAt(p,plain);
    vec3 sum=body<0?vec3(0.):-.0016*moverStep[body].xyz;float all=body<0?0.:.0016;
    for(int i=0;i<limbCount;i++){
      vec3 d=p-limbA[i].xyz;
      d-=limbB[i].xyz*clamp(dot(d,limbB[i].xyz)*limbB[i].w,0.,1.);
      float in_=1.-dot(d,d)*limbA[i].w;
      if(in_<=0.)continue;
      in_*=in_;in_*=in_;
      if(limbA[i].w>${(1/THIN**2).toFixed(1)})in_*=${OWN.toFixed(1)}; // his staff slides through his fist: on the wood its own way counts, not that of the hand all round it
      sum+=in_*((limbWas[i]*vec4(p,1.)).xyz-p);all+=in_;
    }
    if(all<=0.)return false;
    was=p+sum/all;return true;
  }
  // Where this point was in the picture before, still seen from the eye of today.
  vec3 wasAt(vec3 p,bool plain){
    vec3 was;
    if(limbsWere(p,plain,was))return was;
    int body=moverAt(p,plain);
    return body<0?p:p-moverStep[body].xyz;
  }
  // Its way in the given time, at the speed it has now: for the streaks of the shutter.
  vec3 wayAt(vec3 p,bool plain,float time){
    vec3 was;
    if(limbsWere(p,plain,was))return (p-was)*limbRate*time;
    int body=moverAt(p,plain);
    return body<0?vec3(0.):moverFlow[body].xyz*time;
  }
`;

/** Whether the picture has no number of its own here. One with eight bits a channel cuts them all to 1: there every place counts by its cylinder alone. Needs tScene. */
export const plainGLSL=/* glsl */`
  uniform bool marked;
  bool plainAt(vec2 uv){
    ivec2 size=textureSize(tScene,0);
    return marked&&abs(texelFetch(tScene,clamp(ivec2(uv*vec2(size)),ivec2(0),size-1),0).a-1.)<.004;
  }
`;
/**
 * The outline of the man we walk with. A pixel of its rim shows half of him and half of what is behind, yet its depth is that of
 * one of them: when he runs, it finds no picture of itself in the one before, and his outline frays. So whatever lies
 * within a pixel of him goes with him: his nearest point next door gives its movement. Needs viewAt, plainAt and tDepth.
 */
export const rimGLSL=/* glsl */`
  // p becomes the point whose way counts, plain whether that one is, step the way to it in the picture. 0: not he. 1: he. 2: his rim, inside and outside.
  int rimAt(inout vec3 p,inout bool plain,out vec2 toIt){
    toIt=vec2(0.);
    if(limbCount==0||any(lessThan(vUv,limbFrame.xy))||any(greaterThan(vUv,limbFrame.zw)))return 0;
    vec2 one=1./vec2(textureSize(tDepth,0));vec3 near=p;float far=p.z;vec2 way=toIt;
    for(int i=0;i<4;i++){
      vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*one;vec3 q=viewAt(vUv+o);
      if(q.z>near.z){near=q;way=o;}
      far=min(far,q.z);
    }
    bool bare=way==toIt?plain:plainAt(vUv+way);
    if(limbAt(near,bare)<0&&moverAt(near,bare)<0)return 0; // a fold of his cloak hangs outside his limbs: it goes with all of him
    if(near.z-far<.02-.004*near.z)return 1;
    p=near;plain=bare;toIt=way;return 2;
  }
`;
export function createMovers(){
  const many=()=>({value:Array.from({length:MOVERS},()=>new Vector4())});
  const list=make=>({value:Array.from({length:LIMBS},make)});
  const uniforms={moverBase:many(),moverStep:many(),moverFlow:many(),moverCount:{value:0},moverUp:{value:new Vector3(0,1,0)},
    limbHome:{value:new Vector4()},limbA:list(()=>new Vector4()),limbB:list(()=>new Vector4()),limbWas:list(()=>new Matrix4()),limbCount:{value:0},limbRate:{value:0},limbFrame:{value:new Vector4(1,1,0,0)},limbGround:{value:new Vector4()}};
  const sources=[],known=new Map(),near=[],spare=[],v=new Vector3();
  let tick=0,eyeX=0,eyeZ=0,dtNow=0;
  // key must stay the same for one body between frames. bare: from this height on, in metres, what has no number of its own goes with it too.
  function visit(key,x,y,z,radius,height,bare=.035){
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
    b.x=x;b.y=y;b.z=z;b.tick=tick;b.d=d;b.radius=radius;b.height=height;b.bare=bare;
    if(b.vx*b.vx+b.vz*b.vz>.02||b.dx*b.dx+b.dz*b.dz>1e-7)near.push(b);
  }
  // The limbs of one man: () => [{o,end,r}] or null while he is not to be seen. o moves the limb, it reaches to `end`,
  // an object or a place in o, and is r thick with what he wears over it. The first one tells whether he has jumped.
  // `at` is where he stands and `bare` as in visit; a list without them has nothing plain that could be taken for him.
  // Has the list another `look` than before, he is in other clothes, and the pictures before show none of what he wears now.
  let man=null,look;const seen=[],now=new Matrix4(),back=new Matrix4(),out=new Matrix4(),here=new Vector3(),there=new Vector3();
  function limbs(view,root,dt,lens){
    const list=man?.()??null,n=list?Math.min(LIMBS,list.length):0;uniforms.limbCount.value=n;
    if(!n){seen.length=0;return}
    out.copy(view).invert();let cut=seen.length!==n||look!==list.look;look=list.look;seen.length=Math.min(seen.length,n);const mid=uniforms.limbHome.value;let reach=0;
    for(let i=0;i<n;i++){
      const {o,end,r}=list[i],s=seen[i]??=new Matrix4();now.copy(o.matrixWorld);
      now.elements[12]-=root.x;now.elements[13]-=root.y;now.elements[14]-=root.z;
      if(!i)cut||=Math.hypot(now.elements[12]-s.elements[12],now.elements[13]-s.elements[13],now.elements[14]-s.elements[14])>Math.max(.25,25*dt);
      // today's eye → today's place → place in the limb → its place before → today's eye
      const W=uniforms.limbWas.value[i];
      if(cut)W.copy(NOWHERE);
      else{
        back.copy(now).invert().premultiply(s);
        // The city's origin may lie anywhere: turn about it, not about the origin of the picture.
        const e=back.elements,x=e[12]+root.x-(e[0]*root.x+e[4]*root.y+e[8]*root.z),y=e[13]+root.y-(e[1]*root.x+e[5]*root.y+e[9]*root.z),z=e[14]+root.z-(e[2]*root.x+e[6]*root.y+e[10]*root.z);
        e[12]=x;e[13]=y;e[14]=z;W.copy(view).multiply(back).multiply(out);
      }
      s.copy(now);
      here.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view);
      if(end?.isObject3D)there.setFromMatrixPosition(end.matrixWorld);else there.copy(end??ORIGIN).applyMatrix4(o.matrixWorld);
      there.applyMatrix4(view).sub(here);
      uniforms.limbA.value[i].set(here.x,here.y,here.z,1/(r*r));
      uniforms.limbB.value[i].set(there.x,there.y,there.z,1/Math.max(1e-6,there.lengthSq()));
      if(!i)mid.set(here.x,here.y,here.z,0);
      reach=Math.max(reach,here.distanceTo(mid)+r,here.add(there).distanceTo(mid)+r);
    }
    mid.w=reach;uniforms.limbRate.value=dt>0&&!cut?1/dt:0;
    if(list.at){here.set(list.at.x+root.x,list.at.y+root.y,list.at.z+root.z).applyMatrix4(view);uniforms.limbGround.value.set(here.x,here.y,here.z,list.bare??ALL)}else uniforms.limbGround.value.set(0,0,0,ALL);
    // Behind or beside the lens nothing is cut off: then it is the whole picture.
    const f=uniforms.limbFrame.value,P=lens.elements,z=-mid.z-reach;
    if(z<.1)f.set(0,0,1,1);
    else{const x=.5+.5*(P[0]*mid.x+P[8]*mid.z)/-mid.z,y=.5+.5*(P[5]*mid.y+P[9]*mid.z)/-mid.z,w=.5*P[0]*reach/z*1.15,h=.5*P[5]*reach/z*1.15;f.set(x-w,y-h,x+w,y+h)}
  }
  return {
    uniforms,
    add(source){sources.push(source)},
    limbs(source){man=source},
    // Root-space eye position, seconds since the last frame.
    update(camera,root,dt){
      tick++;dtNow=dt;near.length=0;
      eyeX=camera.position.x-root.x;eyeZ=camera.position.z-root.z;
      if(dt>0)for(const s of sources)s(visit);
      if(near.length>MOVERS)near.sort((a,b)=>a.d-b.d);
      const n=Math.min(MOVERS,near.length);
      uniforms.moverCount.value=n;
      const view=camera.matrixWorldInverse;limbs(view,root,dt,camera.projectionMatrix);
      for(let i=0;i<n;i++){
        const b=near[i];
        v.set(b.x+root.x,b.y+root.y,b.z+root.z).applyMatrix4(view);
        uniforms.moverBase.value[i].set(v.x,v.y,v.z,b.radius);
        v.set(b.dx,b.dy,b.dz);turn(v,view);
        uniforms.moverStep.value[i].set(v.x,v.y,v.z,b.height);
        v.set(b.vx,b.vy,b.vz);turn(v,view);
        uniforms.moverFlow.value[i].set(v.x,v.y,v.z,b.bare);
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
const ORIGIN=new Vector3();
/** The bare of a body all of whose parts have a number: nothing plain goes with it, however high. */
export const ALL=99;
/** And of one that may carry a jar or a basket: above the knee, where no slope and no stair reaches within its cylinder. */
export const LADEN=.5;
// Behind the eye: what was there has no place in the picture before, so it is drawn from today's picture alone, without a streak.
const NOWHERE=new Matrix4().set(0,0,0,0, 0,0,0,0, 0,0,0,1, 0,0,0,1);
function turn(v,m){
  const {x,y,z}=v,e=m.elements;
  v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z);
}
