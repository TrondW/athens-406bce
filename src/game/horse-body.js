// Korax, a cavalryman's horse, close enough to touch. The body is the city's
// scanned horse, given bones here: every point takes its share of them from
// where it lies. Cloth, bridle and reins are laid on the body itself, so they
// fit. No saddle and no stirrups: neither was known (Xenophon, On Horsemanship
// 7). Bridle with a bronze bit and cheek pieces as on the Parthenon frieze; the
// saddle cloth with a breast band follows Xenophon 7.5 and 12.8 and vases. His
// colours and the pattern of the cloth are conjectural. The brand is a koppa:
// a koppatias in Aristophanes, Clouds 23 and 438; lead tablets of the cavalry
// from the Kerameikos and the Agora list each horse by colour, brand and price.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SIZE,BACK,joints,legs} from './horse-gait.js';
import {clamp,smooth,mix} from './hero-gait.js';
import {eyeGL,flowGL,hairGL,sheenGL,wetGL} from '../living/hair-coat.js';
import {soften,refine} from '../living/soften.js';
import {buildHair,tailShare} from './horse-hair.js';
import {attachOwnNormal} from '../core/gl-own-normal.js';

// Bones: 0 quarters, 1 forehand, 2 3 neck, 4 head, 5 6 7 tail, then four for each leg, the loin, four hooves, and the ears.
const LEG=8,LOIN=24,HOOF=25,EAR=29,POLL=[1.44,.52],N1=[1.00,.24],N2=[1.22,.39],TAIL=[[.98,-.69],[.76,-.775],[.50,-.80]],EARS=[[1.503,.553,-.018],[1.503,.540,-.118]];
const pivots=[BACK.quarters,BACK.forehand,N1,N2,POLL,...TAIL],jointsOf=l=>l.fore?joints.fore:joints.hind;
for(const l of legs){const j=jointsOf(l);pivots.push(j.S,j.E,j.K,j.F)}
pivots.push(BACK.loin,...legs.map(l=>jointsOf(l).C),...EARS);
const V=(...a)=>new T.Vector3(...a),resting=([y,z,x=0])=>V(x,y,z);

/** How much of a point the leg under it carries: nothing on the trunk, all of it from elbow and stifle down. */
export function legShare(x,y,z){
  if(y>=1.02)return 0;const side=Math.abs(x);
  if(z<=-.10)return (1-smooth(y,.58,.97))*Math.max(smooth(side,.02,.09),1-smooth(y,.54,.64))*(1-smooth(z,-.32,-.15));
  // The breast goes with the foreleg that reaches forward, less towards its middle and its top.
  const up=smooth(y,.58,.70);
  return (1-smooth(y,.60,1.02))*Math.max(smooth(side,.0,.125),1-smooth(y,.55,.65))*smooth(z,mix(-.06,.05,up),mix(.11,.20,up))*(1-smooth(z,.32,.48)*(.22+.56*smooth(y,.58,.88)));
}
/** Which bones carry a point of the resting body. */
export function sharesAt(x,y,z,part='body'){
  const out=[];
  const headed=Math.max(smooth((z-.50)+(1.36-y)*.35,-.035,.055),part==='body'&&z>.47?smooth(y,1.44,1.49):0);
  const s=(y-1.0)*.857+(z-.24)*.51,front=smooth(z,.13,.30)*smooth(y,.86,1.02);
  const n1=smooth(s,-.10,.17)*front,n2=smooth(s,.13,.36)*front,h=headed*front;
  const neck=[n1*(1-n2),n2*(1-h),h];
  const tail=part==='body'?smooth(-z,.655,.70)*(1-smooth(y,.96,1.02))*(y<.74||z<-.685?1:0):0;
  let leg=0,base=0,own=null;
  // The band across the breast goes with the skin under it, the girth stays with the trunk.
  if((part==='body'||part==='bands'&&z>.07)&&!tail&&y<1.02){
    const fore=z>-.10,j=fore?joints.fore:joints.hind;leg=legShare(x,y,z);
    base=LEG+4*((x>0?0:2)+(fore?1:0));
    const e=smooth(j.E[0]-y,-.10,.09),k=smooth(j.K[0]-y,-.055,.055),f=smooth(j.F[0]+.012-y,-.035,.035),c=smooth(.057-y,-.014,.014);
    own=[1-e,e*(1-k),k*(1-f),f*(1-c),f*c];
  }
  // The back bends before the croup and behind the withers, over a hand's length each.
  // Each ear turns on its own root.
  const ear=part==='body'&&z>.49?EARS.map(e=>smooth(y,1.499,1.523)*(1-smooth(Math.abs(x-e[2]),.018,.034))):null;
  if(ear)ear.forEach((w,k)=>w&&(out.push([EAR+k,neck[2]*w]),neck[2]*=1-w));
  const trunk=(1-n1)*(1-leg)*(1-tail),fw=smooth(z,-.17,.15),bw=1-smooth(z,-.50,-.20);
  out.push([0,trunk*bw],[LOIN,trunk*(1-bw-fw)],[1,trunk*fw]);neck.forEach((w,i)=>out.push([2+i,w*(1-leg)]));
  if(tail){const a=smooth(.90-y,-.05,.16),b=smooth(.62-y,-.05,.16);out.push([0,(1-tail)],[5,tail*(1-a)],[6,tail*a*(1-b)],[7,tail*a*b])}
  if(own)own.forEach((w,i)=>out.push([i<4?base+i:HOOF+(base-LEG)/4,w*leg]));
  out.sort((a,b)=>b[1]-a[1]);out.length=4;const sum=out.reduce((a,b)=>a+b[1],0)||1;return out.map(([b,w])=>[b,w/sum]);
}
function skin(g,part){
  const lock=g.attributes.lock;
  const p=g.attributes.position,J=new Uint16Array(4*p.count),W=new Float32Array(4*p.count);
  for(let i=0;i<p.count;i++)(lock?.getY(i)>.5?tailShare(p.getY(i)):sharesAt(p.getX(i),p.getY(i),p.getZ(i),part)).forEach(([b,w],k)=>{J[4*i+k]=b;W[4*i+k]=w});
  if(part==='body'){ // which way, and how fast, the leg's share grows: for the normals of drawn-out skin
    const e=.012,G=new Float32Array(3*p.count);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);G[3*i]=(legShare(x+e,y,z)-legShare(x-e,y,z))/(2*e);G[3*i+1]=(legShare(x,y+e,z)-legShare(x,y-e,z))/(2*e);G[3*i+2]=(legShare(x,y,z+e)-legShare(x,y,z-e))/(2*e)}
    g.setAttribute('grow',new T.BufferAttribute(G,3));
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(J,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4));return g;
}

/** Where a ray from o along d leaves the body, among the triangles near it. */
export function shell(g,box,first=false){
  const p=g.attributes.position,x=g.index.array,tri=[];
  for(let i=0;i<x.length;i+=3){const t=[0,1,2].map(k=>[p.getX(x[i+k]),p.getY(x[i+k]),p.getZ(x[i+k])]);if(t.some(v=>box(...v)))tri.push(t)}
  return (o,d)=>{
    let far=first?9:0;
    for(const [a,b,c] of tri){
      const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],h=[d[1]*f[2]-d[2]*f[1],d[2]*f[0]-d[0]*f[2],d[0]*f[1]-d[1]*f[0]],D=e[0]*h[0]+e[1]*h[1]+e[2]*h[2];
      if(Math.abs(D)<1e-10)continue;const s=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],u=(s[0]*h[0]+s[1]*h[1]+s[2]*h[2])/D;if(u<0||u>1)continue;
      const q=[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/D;if(v<0||u+v>1)continue;
      const t=(f[0]*q[0]+f[1]*q[1]+f[2]*q[2])/D;if(first?t>.015&&t<far:t>far)far=t;
    }
    return far===9?0:far;
  };
}
/** A grid of points as a surface, with thickness given by the points. */
function sheet(rows,cols,at,closed=false){
  const p=[],uv=[],x=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){p.push(...at(r/rows,c/cols));uv.push(c/cols,r/rows)}
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=r*(cols+1)+c,b=a+cols+1;x.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(x);g.computeVertexNormals();void closed;return g;
}
/** A strap with rounded edges, laid along points that lie on the body. n: outward there. Its uv runs in metres along it. */
function strap(points,wide,thick=.0055){
  const n=points.length-1,at=[],v=new T.Vector3(),w=new T.Vector3(),u=new T.Vector3(),K=[-1,-.95,-.72,.72,.95,1],H=[-.003,thick*.6,thick,thick,thick*.6,-.003],far=[0];
  for(let i=0;i<=n;i++){
    if(i)far.push(far[i-1]+Math.hypot(...points[i].p.map((q,k)=>q-points[i-1].p[k])));
    const a=points[Math.max(0,i-1)].p,b=points[Math.min(n,i+1)].p;u.fromArray(b).sub(v.fromArray(a)).normalize();w.fromArray(points[i].n);const s=new T.Vector3().crossVectors(u,w).normalize();
    at.push(K.map((k,q)=>v.fromArray(points[i].p).addScaledVector(s,k*wide/2).addScaledVector(w,H[q]).toArray()));
  }
  const g=sheet(n,5,(r,c)=>at[Math.round(r*n)][Math.round(c*5)]),t=g.attributes.uv;
  for(let i=0;i<t.count;i++)t.setXY(i,(K[i%6]+1)/2,far[Math.floor(i/6)]);
  return g;
}
/** Both eyes: a ball set into the head on each side, and lids that run out into the skin. cast: from the axis of the head to the skin. */
function eyes(cast,skinOf){
  const lids=[],balls=[],R=.0215,V=(...a)=>new T.Vector3(...a);
  for(const k of [1,-1]){
    const o=[-.085,1.398,.622],n=V(k*.93,.10,.36).normalize(),r0=cast(o,n.toArray())||.066,P=V(...o).addScaledVector(n,r0),C=P.clone().addScaledVector(n,-.0125);
    // Along the slit, from the back corner to the lower front one, and across it.
    const a=V(0,-.36,.93).addScaledVector(n,-V(0,-.36,.93).dot(n)).normalize(),b=V().crossVectors(a,n).multiplyScalar(k>0?1:-1).normalize();if(b.y<0)b.negate();
    const at=(x,y,h)=>C.clone().addScaledVector(a,x).addScaledVector(b,y).addScaledVector(n,h),N=40,M=12;
    const slit=t=>{const c=Math.cos(t),s=Math.sin(t);return [c*.0190,s>0?.0128*Math.pow(s,.85):-.0092*Math.pow(-s,.95)]};
    const skin=(x,y)=>{const q=at(x,y,.0125),d=q.sub(V(...o)),l=d.length();d.divideScalar(l);const h=cast(o,d.toArray())||l;return V(...o).addScaledVector(d,h-.0015)};
    const grid=[];for(let i=0;i<=N;i++){
      const t=i/N*Math.PI*2,[x,y]=slit(t),h=Math.sqrt(Math.max(0,(R+.0006)**2-x*x-y*y)),out=skin(Math.cos(t)*.044,Math.sin(t)*.038),lip=at(x,y,h),row=[at(x*.985,y*.97,h-.0030),lip];
      const fat=y>0?.0036:.0022,edge=at(x*1.10,y*1.16,h+fat*.72);row.push(edge);
      for(let m=1;m<=M-2;m++){const u=m/(M-2),e=u*u*(3-2*u),p=edge.clone().lerp(out,u);
        // The upper lid is thick, with a crease above it; the brow stands over the eye.
        const lift=Math.sin(Math.PI*u)*(y>0?.0050:.0016)-.0026*Math.exp(-(((u-.16)/.07)**2));p.addScaledVector(n,lift*(1-.2*e));row.push(p)}
      grid.push(row);
    }
    const flip=V().crossVectors(a,b).dot(n)>0,g=sheet(N,M,(u,v)=>grid[Math.round((flip?1-u:u)*N)%N][Math.round(v*M)].toArray());
    g.computeVertexNormals();{const q=g.attributes.normal,p=g.attributes.position,v=V();let s=0;for(let i=0;i<q.count;i++)s+=v.fromBufferAttribute(q,i).dot(n);
      if(s<0){const x=g.index.array;for(let i=0;i<x.length;i+=3)[x[i+1],x[i+2]]=[x[i+2],x[i+1]];g.computeVertexNormals()}
      for(let c=0;c<=M;c++){const i=c,j=N*(M+1)+c;v.fromBufferAttribute(q,i).add(V().fromBufferAttribute(q,j)).normalize();q.setXYZ(i,v.x,v.y,v.z);q.setXYZ(j,v.x,v.y,v.z)}}
    // At its edge the lid takes the shading of the skin it runs into.
    {const q=g.attributes.normal,p=g.attributes.position,bp=skinOf.attributes.position,bn=skinOf.attributes.normal,near=[];for(let i=0;i<bp.count;i++)if(Math.hypot(bp.getX(i)-P.x,bp.getY(i)-P.y,bp.getZ(i)-P.z)<.09)near.push(i);
      for(let i=0;i<q.count;i++){const c=i%(M+1),w=smooth(c,M*.45,M-.5);if(!w)continue;const s=V();for(const j of near){const d=Math.hypot(bp.getX(j)-p.getX(i),bp.getY(j)-p.getY(i),bp.getZ(j)-p.getZ(i));s.addScaledVector(V().fromBufferAttribute(bn,j),1/(d*d*d+1e-7))}
        const v=V().fromBufferAttribute(q,i).lerp(s.normalize(),w).normalize();q.setXYZ(i,v.x,v.y,v.z)}}
    lids.push(g);
    const ball=new T.SphereGeometry(R,28,18),p=ball.attributes.position,uv=ball.attributes.uv,q=V();
    for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const x=q.dot(a),y=q.dot(b),f=q.dot(n)>0?1:9;uv.setXY(i,.5+.31*x*f/.0172,.5+.31*y*f/.0172)}
    ball.translate(C.x,C.y,C.z);balls.push(ball);
  }
  return [merge(lids),merge(balls)];
}
const merge=list=>{
  const p=[],n=[],u=[],x=[];let o=0;
  for(const g of list){p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array);for(const i of g.index.array)x.push(i+o);o+=g.attributes.position.count}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(x);return g;
};

const chance=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)},DOWN=V(0,-9.81,0);
/**
 * The tail, as three weights on a string that hangs from the dock. The dock's
 * own muscles hold its first piece, and higher the faster he goes; the hair
 * below only hangs, trails in the air, swings on after a turn or a halt, and
 * swishes at flies. joints: where its bones are at rest.
 */
function hung(joints){
  const ends=[joints[1],joints[2],V(0,.03,-.775)],rest=joints.map((p,i)=>ends[i].clone().sub(p)),long=rest.map(r=>r.length()*SIZE),dir=rest.map(r=>r.clone().normalize());
  const p=[V(),V(),V()],u=[V(),V(),V()],was=V(),at=V(),D=V(),a=V(),b=V(),c=V(),Q=new T.Quaternion(),R=new T.Quaternion(),I=new T.Quaternion(),turn=new T.Quaternion(),out=[0,1,2].map(()=>new T.Quaternion()),X=V(1,0,0);
  let fresh=true,wait=2,swish=9,way=1,n=0;
  return (dt,root,dock,hips,v,t,set)=>{
    // The croup rocks; the dock goes along with half of it.
    D.copy(dock).multiplyScalar(SIZE).applyQuaternion(root.quaternion).add(root.position);Q.copy(root.quaternion).multiply(R.identity().slerp(hips,.5));I.copy(root.quaternion).invert();
    if(fresh||was.distanceToSquared(D)>1){fresh=false;was.copy(D);let o=D;p.forEach((q,i)=>{q.copy(dir[i]).applyQuaternion(Q).multiplyScalar(long[i]).add(o);u[i].set(0,0,0);o=q})}
    const steps=Math.max(1,Math.ceil(dt/.009)),h=dt/steps,raise=.10*smooth(v,.8,2)+.42*smooth(v,2,5)+.42*smooth(v,5,9.5);
    if((wait-=dt)<0){wait=2.5+6*chance(++n*2.3);if(v<3){swish=0;way=chance(n*4.1)<.5?-1:1}}
    for(let k=1;k<=steps&&h>0;k++){
      at.lerpVectors(was,D,k/steps);swish+=h;const flick=swish<.34?Math.sin(Math.PI*swish/.34):swish<.72?-.8*Math.sin(Math.PI*(swish-.34)/.38):0;
      for(let i=0;i<3;i++){
        const o=i?p[i-1]:at,w=u[i],hair=i?.29:.07;
        a.copy(DOWN).addScaledVector(w,-hair*w.length());
        // Held: the dock towards its own place, the hair a little towards going on straight.
        if(i)c.copy(o).sub(i>1?p[i-2]:at).normalize();else c.copy(dir[0]).applyQuaternion(turn.setFromAxisAngle(X,raise)).applyQuaternion(Q);
        b.copy(o).addScaledVector(c,long[i]).sub(p[i]).addScaledVector(w,-h);a.addScaledVector(b,i===0?620:i===1?36:12);
        // Friction of hair on hair, against the piece above it.
        b.copy(i?u[i-1]:b.copy(D).sub(was).multiplyScalar(1/dt)).sub(w);a.addScaledVector(b,i===0?36:7);
        if(flick&&i)a.addScaledVector(b.copy(X).applyQuaternion(Q),flick*way*(i>1?15:11));
        c.copy(p[i]);p[i].addScaledVector(w,h).addScaledVector(a,h*h);
        // Not into his hocks, and not longer than it is.
        b.copy(p[i]).sub(root.position).applyQuaternion(I);const over=b.z-(ends[i].z+.02)*SIZE;if(over>0)p[i].addScaledVector(b.set(0,0,1).applyQuaternion(root.quaternion),-over);
        b.copy(p[i]).sub(o);p[i].copy(o).addScaledVector(b,long[i]/(b.length()||1));w.copy(p[i]).sub(c).multiplyScalar(1/h);
      }
    }
    was.copy(D);
    // Each bone turned from where the hips would carry it to where it hangs.
    let from=D;b.copy(dock);
    for(let i=0;i<3;i++){
      a.copy(dir[i]).applyQuaternion(Q);c.copy(p[i]).sub(from).normalize();R.setFromUnitVectors(a,c).multiply(Q).premultiply(I);out[i].copy(R);set(5+i,b.clone(),out[i]);b.addScaledVector(a.copy(rest[i]).applyQuaternion(out[i]),1);from=p[i];
    }
  };
}
/** The mane: how far its free ends are from where they lie at rest, from one weight on a spring at the middle of the crest. */
function crest(){
  const p=V(),u=V(),was=V(),C=V(),a=V(),b=V(),I=new T.Quaternion();let fresh=true;
  return (dt,root,mid,out)=>{
    C.copy(mid).multiplyScalar(SIZE).applyQuaternion(root.quaternion).add(root.position);
    if(fresh||was.distanceToSquared(C)>1){fresh=false;was.copy(C);p.copy(C);u.set(0,0,0)}
    const steps=Math.max(1,Math.ceil(dt/.012)),h=dt/steps;
    for(let k=1;k<=steps&&h>0;k++){b.lerpVectors(was,C,k/steps).sub(p).addScaledVector(u,-h);a.copy(b).multiplyScalar(105).addScaledVector(u,-.10*u.length()).addScaledVector(b.copy(C).sub(was).multiplyScalar(1/dt).sub(u),5.6);u.addScaledVector(a,h);p.addScaledVector(u,h)}
    was.copy(C);b.copy(p).sub(C).applyQuaternion(I.copy(root.quaternion).invert());const l=b.length();if(l>.15)b.multiplyScalar(.15/l);out.set(b.x/SIZE,b.y/SIZE,b.z/SIZE,out.w);
  };
}

const noise=/* glsl */`
  float kh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Between trunk and leg the skin is drawn out by where the leg went, not only turned: its normals must turn with it
// (the inverse transpose of the skinning's own derivative, a change of rank one), or they look away from the eye and shine like water.
const drawnGL=/* glsl */`{vec4 P=bindMatrix*vec4(position,1.);vec3 on=vec3(0.),off=vec3(0.);float a=0.;
  for(int i=0;i<4;i++){float w=skinWeight[i],b=skinIndex[i];vec3 q=w*((i==0?boneMatX:i==1?boneMatY:i==2?boneMatZ:boneMatW)*P).xyz;if(b>7.5&&abs(b-${LOIN}.)>.5){on+=q;a+=w;}else off+=q;}
  if(a>.01&&a<.99){vec3 d=(bindMatrixInverse*vec4(on/a-off/(1.-a),0.)).xyz,G=(skinMatrix*vec4(grow,0.)).xyz;objectNormal=normalize(objectNormal-G*dot(d,objectNormal)/max(.35,1.+dot(d,G)));}}`;
// Muscles at work: over the leg that carries him croup, thigh, shoulder and forearm harden and stand out, over the one in
// the air they lie flat. The flanks go with his breath. Places on his side: height, length, breadth, how far they rise.
const worksGL=/* glsl */`
  uniform vec4 uWork;uniform float uBreath;varying float vWork;
  float swells(vec3 p,vec3 n,out vec3 slope){
    float side=smoothstep(.02,.09,abs(p.x)),hind=p.x>0.?uWork.x:uWork.z,fore=p.x>0.?uWork.y:uWork.w,h=0.;vec2 g=vec2(0.);vWork=0.;
    ${[['hind',1.035,-.40,.115,.0150],['hind',.865,-.560,.095,.0140],['hind',.850,-.350,.085,.0100],['fore',.815,.120,.085,.0130],['fore',.985,.215,.095,.0095],['fore',.700,.215,.055,.0070]].map(([w,y,z,r,a])=>`{vec2 d=p.yz-vec2(${y.toFixed(3)},${z.toFixed(3)});float k=${w}*exp(-dot(d,d)/${(r*r).toFixed(5)});h+=k*${a.toFixed(4)};g-=k*${(2*a/r/r).toFixed(4)}*d;vWork=max(vWork,k);}`).join('\n    ')}
    {vec2 d=p.yz-vec2(.80,-.21);float k=uBreath*exp(-dot(d,d)/.034);h+=k;g-=k*58.8*d;}
    slope=vec3(0.,g*side);vWork*=side;return h*side;
  }`;
/** map: colour. rough: roughness. tilt: changes the normal. last: after the lamps. drawn: turn the normals of drawn-out skin. way: GLSL that sets vLies and the flow of the hair. */
function painted(m,key,map,rough='',{uv=false,way='',tilt='',last='',more='',move='',works=false,drawn=false,uniforms={}}={}){
  if(uv)m.defines={...m.defines,USE_UV:''};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vK;'+(drawn?'attribute vec3 grow;':'')+(works?worksGL:'')+(way?'varying vec3 vFlow;varying vec4 vLies;'+flowGL+more:'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvK=position;'+move)
      .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\n'+(drawn?drawnGL:'')+(way?`{${way}\nvFlow=normalMatrix*(skinMatrix*vec4(flow,0.)).xyz;}`:''));
    if(works)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 swellAt;float swell=swells(position,normal,swellAt);objectNormal=normalize(objectNormal-swellAt+objectNormal*dot(swellAt,objectNormal));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*swell;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vK;'+(works?'varying float vWork;':'')+noise+(way?hairGL+'float wetRim=0.,brand=0.;'+(key==='coat'?reliefGL:''):'')+(way?'':more)).replace('#include <map_fragment>','#include <map_fragment>\n'+map).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+tilt).replace('#include <aomap_fragment>',(way?sheenGL+'\n':'')+(last||'#include <aomap_fragment>'));
  };
  m.customProgramCacheKey=()=>'horse-'+key;m.userData.keepShader=true;
  attachOwnNormal(m); // the engine does not dress him: without it the smoothing takes him for a piece of the street (gl-movers.js)
  return m;
}
// Muscles, tendons and veins as ridges and furrows, given on the side of the
// body (z forward, y up) in the scan's metres: from, to, width, height.
const relief=[
  [.10,1.02,.17,.72,.034,-.0050],[.33,1.00,.38,.84,.030,-.0030],[.20,.75,.30,.69,.026,-.0040],[.24,.90,.31,.76,.045,.0045], // shoulder
  [-.60,.94,-.55,.62,.026,-.0050],[-.51,.90,-.46,.66,.022,-.0026],[-.31,1.02,-.40,.84,.050,.0050],[-.34,.80,-.33,.68,.030,-.0055],[-.44,.68,-.52,.50,.024,-.0032], // haunch
  [-.02,.66,-.30,.74,.030,-.0022],
  [.252,.60,.246,.42,.012,-.0024],[.224,.36,.222,.17,.0065,-.0026],[-.566,.34,-.572,.17,.0075,-.0026],[-.565,.52,-.590,.40,.012,-.0034], // tendons
  [.585,1.352,.665,1.300,.0085,.0040],[.60,1.31,.67,1.262,.014,-.0024],[.735,1.262,.70,1.222,.012,-.0020], // face
  [.605,1.300,.655,1.268,.0040,.0017],[.655,1.268,.700,1.262,.0036,.0015],[.655,1.268,.690,1.236,.0036,.0015],
  [.13,.670,-.02,.655,.0055,.0022],[-.02,.655,-.17,.690,.0052,.0020],[-.02,.655,-.10,.735,.0042,.0014], // veins
  [.335,.800,.292,.665,.0050,.0019],[.292,.665,.262,.500,.0045,.0018],[-.400,.640,-.470,.500,.0050,.0019],[-.470,.500,-.520,.360,.0042,.0016],
];
const f3=v=>v.toFixed(4),reliefGL=`
  vec3 kGrad=vec3(0.);
  void furrow(vec2 q,vec2 a,vec2 b,float w,float h){vec2 k=b-a,e=q-a-k*clamp(dot(q-a,k)/dot(k,k),0.,1.);float d=dot(e,e)/(w*w);if(d>7.)return;kGrad.zy-=2.*h*exp(-d)/(w*w)*e;}
  void reliefAt(vec3 p){
    vec2 q=p.zy+vec2(.0035*sin(p.y*67.),.0035*sin(p.z*59.+1.));
    ${relief.map(([a,b,c,d,w,h])=>`furrow(q,vec2(${f3(a)},${f3(b)}),vec2(${f3(c)},${f3(d)}),${f3(w)},${h.toFixed(5)});`).join('\n    ')}
    // Ribs, just to be felt.
    float in_=smoothstep(-.27,-.18,p.z)*(1.-smoothstep(.02,.09,p.z))*smoothstep(.66,.74,p.y)*(1.-smoothstep(.90,1.0,p.y));
    kGrad.zy+=in_*.00065*150.*cos((p.z+p.y*.32)*150.)*vec2(1.,.32);
  }`;

/** The one horse of the city. Asked for early, he is made ready behind the title. */
let files=null;
export const horseFiles=()=>files??=loadHorseBody().catch(e=>{files=null;throw e});
export async function loadHorseBody(){
  const work={value:new T.Vector4()},flanks={value:0};
  const file=await new GLTFLoader().loadAsync('/external_assets/pbr/models/animals/horse_standing.glb');
  file.scene.updateMatrixWorld(true);const list=[];file.scene.traverse(o=>{if(o.isMesh)list.push(o)});
  const root=new T.Group();root.name='horse';root.scale.setScalar(SIZE);
  const P=pivots.map(resting),bones=P.map((p,i)=>{const b=new T.Bone();b.name='horse'+i;b.position.copy(p);root.add(b);return b});
  const skeleton=new T.Skeleton(bones,P.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)));
  const put=(g,m,name,part)=>{const o=new T.SkinnedMesh(skin(g,part),m);o.name='horse-'+name;o.bind(skeleton,new T.Matrix4());o.frustumCulled=false;o.receiveShadow=true;root.add(o);return o};
  let shape=null;
  for(const o of list){
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld),from=o.material,name=(from.name??'').toLowerCase();for(const a of ['tangent','uv1'])if(g.attributes[a])g.deleteAttribute(a);
    if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);
    if(/eye|lid/.test(name))continue; // one of them lay beside its socket: see eyes()
    if(/mane/.test(name))continue; // loose cards, not good enough this close
    // The scan carries a modelled mane, lying in flaps along the throat: smoothed into the neck.
    soften(g,([x,y,z])=>.9*smooth(y,.86,.95)*(1-smooth(y-(z-.50)*.5,1.33,1.40))*smooth(z,.10,.22)*(1-smooth(z+(y-1.25)*.25,.555,.60))
      +.85*(1-smooth(Math.min(...[1,-1].map(k=>Math.hypot((x+.085-k*.066)*.6,y-1.396,z-.642))),.030,.062)),40);
    // The face would show corners against the sky.
    refine(g,([,y,z])=>z>.58&&y>1.1);refine(g,([,y,z])=>z>.71&&y<1.33);
    shape=g;if(from.map)from.map.anisotropy=8;
    // Raven black, brown where the sun has bleached it.
    const m=painted(new T.MeshStandardMaterial({map:from.map,roughness:.6}),'coat',`{
      float wide=fwidth(vK.y)+fwidth(vK.z)+fwidth(vK.x),fine=1.-smoothstep(.0022,.0060,wide),coarse=1.-smoothstep(.008,.022,wide);
      float horn=1.-smoothstep(.050,.056,vK.y-.10*(vK.z>0.?.33-vK.z:-.47-vK.z)),shorn=1.-horn;
      vec2 mz=vK.zy-vec2(.795,1.215);float muzzle=1.-smoothstep(.055,.125,length(mz*vec2(1.,.9)));
      float hair=coarse>.01?hairAt(vK,fine):.5,patchy=kn(vK*vec3(6.,5.,4.)),blot=kn(vK*vec3(19.,15.,17.));
      hairLift=mix(.5,hair,coarse*shorn*(1.-.75*muzzle));hairSheen=shorn*(1.-.8*muzzle)*(1.-.55*vLies.w);
      vec3 black=vec3(.0165,.0125,.0110),brown=vec3(.046,.023,.013);
      float bleach=.70*smoothstep(.34,.80,patchy)*smoothstep(.45,.8,vK.y)*(1.-smoothstep(.98,1.12,vK.y))+.42*smoothstep(1.25,1.15,vK.y)*smoothstep(.70,.78,vK.z)+.38*smoothstep(-.20,-.34,vK.z)*smoothstep(.60,.72,vK.y)*(1.-smoothstep(.80,.90,vK.y));
      vec3 coat=mix(black,brown,clamp(bleach,0.,.85))*(.84+.32*blot);
      coat*=.62+.76*hairLift;
      if(vK.z<-.70)coat=black*.8;
      // Bare, soft skin about the nose, with the wet rim of the nostril.
      coat=mix(coat,vec3(.040,.031,.028)*(.8+.4*kn(vK*170.)),muzzle*.75);
      float hole=min(length((vK-vec3(-.082,1.247,.787))*vec3(1.,.85,1.)),length((vK-vec3(-.152,1.247,.785))*vec3(1.,.85,1.)));
      coat=mix(coat,vec3(.0045,.0026,.0022),1.-smoothstep(.012,.020,hole));
      wetRim=smoothstep(.013,.018,hole)*(1.-smoothstep(.022,.030,hole));coat=mix(coat,vec3(.026,.015,.013),wetRim*.7);
      // A dark, hairless rim about the eye.
      float lid=min(length(vK-vec3(-.024,1.404,.645)),length(vK-vec3(-.146,1.404,.645)));coat*=mix(1.,.42,1.-smoothstep(.020,.034,lid));hairSheen*=smoothstep(.018,.034,lid);
      // Hooves: rings of growth, a pale worn rim with chips, dust in the grooves.
      float ring=.5+.5*sin(vK.y*620.+3.*kn(vK*40.)),worn=1.-smoothstep(.006,.015,vK.y+.006*kn(vK*vec3(150.,0.,150.)));
      vec3 hoof=vec3(.060,.045,.034)*(.70+.35*kn(vec3(vK.x*130.,vK.y*9.,vK.z*130.))+.22*ring*fine);hoof=mix(hoof,vec3(.17,.135,.095),worn*.8);coat=mix(coat,hoof,horn);
      // Dust of the road: legs, under the belly, a breath of it everywhere.
      float dirt=.44*smoothstep(.34,.03,vK.y)+.30*smoothstep(.72,.60,vK.y)*smoothstep(.50,.58,vK.y)*smoothstep(-.34,-.26,vK.z)*(1.-smoothstep(.06,.13,vK.z))+.045;dirt*=smoothstep(.16,.72,.62*kn(vK*vec3(26.,15.,26.))+.38*kn(vK*90.)+.12);
      coat=mix(coat,vec3(.27,.205,.135),clamp(dirt*(1.15-.5*hairLift)*(1.-.55*horn),0.,.8));hairSheen*=1.-min(1.,dirt*1.2);
      // The koppa on the near haunch, a ring on a stem: pale scar without hair, its edge raised.
      if(vK.x>.03){
        vec2 q=vK.zy-vec2(-.475,.915);q.x+=.10*q.y;float o=abs(length(q)-.0300),stem=max(abs(q.x),max(q.y+.030,-.092-q.y)),d=min(o,stem)+.0012*(kn(vK*160.)-.5);
        float scar=1.-smoothstep(.0050,.0066,d),rim=exp(-pow((d-.0072)/.0020,2.));
        float aged=.45+.55*smoothstep(.25,.65,kn(vK*vec3(60.,55.,65.)));scar*=aged;coat=mix(coat,vec3(.090,.062,.050)*(.65+.7*kn(vK*120.)),scar*.80);coat*=1.-.35*rim;hairLift=mix(hairLift,.5,scar);hairSheen*=1.-scar;brand=scar*fine;
      }
      reliefAt(vK);kGrad*=smoothstep(.055,.10,vK.y)*step(-.70,vK.z)*(.75+1.5*vWork);
      diffuseColor.rgb=coat;}`,'roughnessFactor=mix(mix(.74,.60,smoothstep(.55,.95,vK.y)),.20,wetRim);',{
        drawn:true,works:true,uniforms:{uWork:work,uBreath:flanks},way:`vec3 p=position;float f=step(1.,p.y)*smoothstep(-.035,.055,(p.z-.50)+(1.36-p.y)*.35),n=(1.-f)*smoothstep(0.,.24,(p.y-1.)*.857+(p.z-.24)*.51)*smoothstep(.13,.30,p.z),d=(1.-f)*(1.-n)*(1.-smoothstep(.56,.80,p.y));vLies=vec4(max(0.,1.-f-n-d),n,d,f);vec3 flow=hairWay(vLies);`,
        tilt:`{vec2 d=vec2(dot(kGrad,dFdx(vK)),dot(kGrad,dFdy(vK)))*${SIZE.toFixed(3)};d+=.0011*vec2(dFdx(hairLift),dFdy(hairLift))+.0012*vec2(dFdx(brand),dFdy(brand));normal=hairTilt(-vViewPosition,normal,d,faceDirection);}`});
    const [lids,balls]=eyes(shell(g,(x,y,z)=>z>.50&&y>1.28),g);
    put(balls,painted(new T.MeshStandardMaterial({roughness:.14}),'eye',eyeGL('horse').replace('EYE_UV','vUv'),'',{uv:true,last:wetGL}),'eye','head');
    const o2=put(merge([g,lids]),m,'body','body');o2.castShadow=o2.userData.castShadow=true;
  }

  // ---- mane, forelock and tail ----
  // The head hangs along a line from poll to muzzle, a little to one side.
  const A0=[-.052,1.425,.560],A1=[-.112,1.255,.745],along=t=>A0.map((v,i)=>mix(v,A1[i],t));
  const F=new T.Vector3(...A1).sub(new T.Vector3(...A0)).normalize(),side=new T.Vector3(0,1,0).cross(F).normalize(),front=new T.Vector3().crossVectors(F,side).normalize();
  const lay=(o,d,r)=>({p:[o[0]+d[0]*r,o[1]+d[1]*r,o[2]+d[2]*r],n:d}),sway={value:new T.Vector4()};
  {
    const brow=shell(shape,(x,y,z)=>z>.42&&y>1.30),face=(t,a,off)=>{const d=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(front,Math.sin(a)).normalize().toArray(),o=along(t);return lay(o,d,(brow(o,d)||.06)+off)};
    const g=buildHair({neck:shell(shape,(x,y,z)=>z>0&&y>.85&&Math.abs(x)<.3&&!(z>.52&&y<1.45)),face});
    const m=painted(new T.MeshStandardMaterial({roughness:.60,side:T.DoubleSide}),'mane',`{
      float close=1.-smoothstep(.0025,.009,fwidth(vK.y)+fwidth(vK.z)),edge=abs(vUv.x*2.-1.),s=hn(vec3(vUv.x*17.,vUv.y*2.2,vLock.x*61.)),thin=hn(vec3(vUv.x*46.,vUv.y*3.,vLock.x*83.));
      float strand=mix(s,.45*s+.55*thin,close);
      // Loose at the sides, ragged at the end.
      if(strand<.62*smoothstep(.52,1.,edge)+.60*smoothstep(.55,1.,vUv.y))discard;
      hairLift=clamp(.5+(strand-.5)*1.7,0.,1.);hairSheen=1.6;
      diffuseColor.rgb=mix(vec3(.0150,.0120,.0108),vec3(.050,.030,.019),smoothstep(.45,1.,vUv.y)*(.35+.65*vLock.x))*(.35+1.15*hairLift)*(.75+.4*vLock.x);
      if(vLock.y>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.165,.11),.28*smoothstep(.40,.10,vK.y)*hairLift);}`,'',{uv:true,way:'vLies=vec4(0.);vec3 flow=way;',uniforms:{sway},
      tilt:'normal=hairTilt(-vViewPosition,normal,.0016*vec2(dFdx(hairLift),dFdy(hairLift)),faceDirection);',
      // Flung about, a lock lifts off the neck it lies on; it never goes into it.
      move:`vLock=lock;{float t=uv.y*uv.y,far=length(sway.yz),on=1.-lock.y,away=transformed.x>-.03?1.:-1.;vec3 go=sway.xyz*(.65+.7*lock.x);go.x=mix(go.x,away*max(away*go.x,0.)+away*far*(.25+.5*fract(lock.x*7.)),on);
        transformed+=t*(go*mix(1.,.30,lock.y)+vec3(.007*sin(sway.w*1.9+lock.x*40.),0.,.006*sin(sway.w*1.4+lock.x*23.))+far*.16*vec3(sin(sway.w*17.+lock.x*50.),cos(sway.w*21.+lock.x*31.),sin(sway.w*19.+lock.x*77.)));}`});
    const was=m.onBeforeCompile;m.onBeforeCompile=(q,r)=>{was(q,r);q.vertexShader=q.vertexShader.replace('varying vec3 vK;','varying vec3 vK;attribute vec3 way;attribute vec2 lock;varying vec2 vLock;uniform vec4 sway;');q.fragmentShader=q.fragmentShader.replace('varying vec3 vK;','varying vec3 vK;varying vec2 vLock;')};
    const o=put(g,m,'mane','mane'),eye=new T.Vector3(),at=new T.Vector3();
    o.onBeforeRender=(r,s,camera)=>{const far=eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(at.setFromMatrixPosition(root.matrixWorld))>13;g.setDrawRange(0,far?g.userData.few:g.index.count)};
  }

  // ---- cloth, girth and breast band ----
  const trunk=shell(shape,(x,y,z)=>z>-.55&&z<.50&&y>.50&&y<1.35),axis=z=>[0,.86,z];
  const round=(z,a,off)=>{ // a: from the top, + to the near side
    const o=axis(z),d=[Math.sin(a),Math.cos(a),0],r=(trunk(o,d)||.2)+off;return [o[0]+d[0]*r,o[1]+d[1]*r,z];
  };
  const wool=new T.TextureLoader().load('/external_assets/people-web/linen-normal.jpg');wool.wrapS=wool.wrapT=T.RepeatWrapping;wool.repeat.set(7,7);
  const Z0=-.40,Z1=.085,A=1.62;
  const clothAt=(r,c)=>{
    const a=mix(-A,A,r),fold=.004*Math.sin(c*31+r*5)*smooth(Math.abs(a),.7,1.4)+.012*smooth(Math.abs(a),1.15,1.62);
    // The lower corners are cut round.
    const cut=.050*Math.pow(Math.abs(2*c-1),6)*smooth(Math.abs(a),1.2,1.62);
    return round(mix(Z0,Z1,c),a*(1-cut),.013+fold);
  };
  const cloth=painted(new T.MeshStandardMaterial({normalMap:wool,roughness:.93,side:T.DoubleSide}),'cloth',`{
    // Madder red with a woven border of white and dark waves; wool in heavy threads.
    vec2 q=vNormalMapUv/7.;float e=min(min(q.x,1.-q.x)*.42,min(q.y,1.-q.y)*.78);
    float run=q.x<.06||q.x>.94?q.y*.78:q.x*.42;
    vec3 c=vec3(.115,.018,.014);float wave=step(.0,sin(run*170.)*.0045+(.021-e));
    c=mix(c,mix(vec3(.33,.27,.18),vec3(.035,.026,.032),wave),step(.012,e)*step(e,.030));
    c=mix(c,vec3(.33,.27,.18),step(.034,e)*step(e,.038));
    float thread=.80+.20*sin(q.x*520.)*sin(q.y*900.)*(1.-smoothstep(.001,.004,fwidth(q.x)));diffuseColor.rgb=c*thread*(.82+.36*kn(vK*38.));}`);
  cloth.normalScale.set(.8,.8);
  const rug=put(sheet(56,30,clothAt),cloth,'cloth','cloth');rug.castShadow=rug.userData.castShadow=false;
  const hide=(key,sewn)=>painted(new T.MeshStandardMaterial({color:0x5a3018,roughness:.62,side:T.DoubleSide}),key,`{
    float grain=kn(vK*340.),worn=kn(vK*24.);diffuseColor.rgb*=(.62+.55*worn)*(.86+.28*grain);tooled=.35*grain;
    ${sewn?`// Burnished edges and a row of flax stitches along each.
    float e=abs(vUv.x*2.-1.),row=1.-smoothstep(.05,.09,abs(e-.66)),dash=smoothstep(.20,.30,abs(fract(vUv.y*150.)-.5));
    float seen=1.-smoothstep(.002,.006,fwidth(vUv.y));diffuseColor.rgb*=mix(1.,.38,smoothstep(.76,.97,e));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.25,.15),row*dash*seen*.85);diffuseColor.rgb*=1.-.4*row*(1.-dash)*seen;tooled+=seen*row*(dash-.6);`:''}}`,
    'roughnessFactor=mix(.70,.46,kn(vK*24.));',{uv:sewn,more:`float tooled=0.;
    vec3 raise(vec3 at,vec3 n,vec2 d,float face){vec3 X=dFdx(at),Y=dFdy(at),A=cross(Y,n),B=cross(n,X);float k=dot(X,A)*face;return normalize(abs(k)*n-sign(k)*(d.x*A+d.y*B));}`,
    tilt:'normal=raise(-vViewPosition,normal,.0009*vec2(dFdx(tooled),dFdy(tooled)),faceDirection);'}),leather=hide('leather',true),plain=hide('rein',false);
  const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const bands=[strap(line(64,t=>{const a=t*Math.PI*2,z=.045,o=axis(z),d=[Math.sin(a),Math.cos(a),0],off=Math.abs(Math.atan2(d[0],d[1]))<A?.020:.006;return lay(o,d,(trunk(o,d)||.22)+off)}),.042)];
  bands.push(strap(line(40,t=>{const a=mix(-1.75,1.75,t),o=[0,.90,.06],d=[Math.sin(a),0,Math.cos(a)],l=Math.hypot(...d);const u=d.map(v=>v/l);return lay(o,u,(trunk(o,u)||.2)+.007)}),.030));
  put(merge(bands),leather,'girth','bands');

  // ---- bridle ----
  const skull=shell(shape,(x,y,z)=>z>.42&&y>1.10,true);
  const hoop=(t,a,off=.004,lean=0)=>{const d=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(front,Math.sin(a)).addScaledVector(F,lean).normalize().toArray(),o=along(t);return lay(o,d,(skull(o,d)||.06)+off)};
  const ring=(t,w,lean=0,a0=0,a1=Math.PI*2,off)=>strap(line(28,k=>hoop(t,mix(a0,a1,k),off,lean)),w);
  const sideOf=k=>k>0?0:Math.PI,cheek=k=>strap(line(12,t=>hoop(mix(.02,.80,t),sideOf(k)+k*.10)),.013);
  put(merge([ring(.60,.015),ring(.12,.014,0,.0,Math.PI),ring(.03,.015,-.35,-.05,Math.PI+.05),ring(.12,.012,.10,Math.PI,Math.PI*2),cheek(1),cheek(-1)]),leather,'bridle','head');
  const bronze=painted(new T.MeshStandardMaterial({color:0xb98a44,metalness:.85,roughness:.32}),'bronze',`diffuseColor.rgb*=.8+.4*kn(vK*120.);`),metal=[],bits=[];
  for(const k of [1,-1]){
    const c=hoop(.83,sideOf(k)+k*.12,.006),p=new T.Vector3(...c.p),n=new T.Vector3(...c.n);bits.push(p.clone().addScaledVector(n,.012));
    // An S-shaped cheek piece and the ring for the rein.
    const curve=new T.CatmullRomCurve3([[-.055,-.018],[-.045,.006],[-.012,.004],[.012,-.004],[.045,-.006],[.055,.018]].map(([a,b])=>p.clone().addScaledVector(front,a*.62).addScaledVector(F,b*.8).addScaledVector(n,.004)));
    metal.push(new T.TubeGeometry(curve,24,.0046,7));
    metal.push(new T.TorusGeometry(.0135,.003,7,18).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n)).translate(...p.clone().addScaledVector(n,.010)));
    const boss=hoop(.12,sideOf(k),.008);metal.push(new T.SphereGeometry(.013,12,8).scale(1,1,.5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...boss.n))).translate(...boss.p));
  }
  metal.push(new T.TubeGeometry(new T.LineCurve3(bits[0],bits[1]),4,.0045,6));
  put(merge(metal),bronze,'bit','head');

  // ---- reins: two ribbons that hang between bit and hand ----
  const SEG=14,reins=new T.Mesh(new T.BufferGeometry(),plain);
  {const g=reins.geometry,x=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(2*(SEG+1)*4*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(2*(SEG+1)*4*3),3));
    for(let r=0;r<2;r++)for(let i=0;i<SEG;i++)for(let k=0;k<4;k++){const a=(r*(SEG+1)+i)*4,b=a+4,q=(k+1)%4;x.push(a+k,b+k,a+q,a+q,b+k,b+q)}
    g.setIndex(x);reins.frustumCulled=false;reins.receiveShadow=true;reins.name='horse-reins';root.add(reins)}

  const q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),w=new T.Vector3(),X=new T.Vector3(1,0,0);
  const seat=round(-.13,0,.016),rest=new T.Vector3(...seat),mats=bones.map(()=>({p:new T.Vector3(),q:new T.Quaternion()}));
  const set=(i,p,r)=>{bones[i].position.copy(p);bones[i].quaternion.copy(r);mats[i].p.copy(p);mats[i].q.copy(r)};
  const carry=(i,p,out)=>out.copy(p).sub(P[i]).applyQuaternion(mats[i].q).add(mats[i].p);
  let blown=0;const tail=hung(P.slice(5,8)),mane=crest(),ears=EARS.map((_,k)=>({k,n:k*7,wait:.6+k,turn:0,lean:0,to:[0,0]}));
  // Half his width at the rider's leg, from belly to back, in the scan's metres.
  const widths=Array.from({length:12},(_,i)=>{const y=.62+i*.04;return (trunk([0,y,-.04],[1,0,0])+trunk([0,y,-.04],[-1,0,0]))/2||0});for(let i=11;i--;)widths[i]=Math.max(widths[i],widths[i+1]-.05);
  const barrel=y=>{const t=clamp((y-.62)/.04,0,10.999),i=Math.floor(t);return mix(widths[i],widths[i+1],t-i)};
  const horse={root,barrel,sway:sway.value,seat:new T.Vector3(),seatPitch:0,bits:[new T.Vector3(),new T.Vector3()],withers:new T.Vector3(),
    /** gait: a HorseGait. look: small wishes {turn, up}. */
    pose(gait,dt,look={turn:0,up:0}){
      const b=gait.body,n=gait.neck,t=gait.time;
      root.rotation.set(0,gait.yaw,0);root.position.set(gait.x,gait.y,gait.z);
      // The slope tilts the whole frame.
      q.setFromAxisAngle(X,gait.tilt);root.quaternion.multiply(q);
      // Into a turn the whole horse leans; his head stays more upright, and his hooves flat.
      const cant=gait.cant;q.setFromAxisAngle(v.set(0,0,1),cant);root.quaternion.multiply(q);
      // Breath: slow at rest; at canter and gallop one breath goes with every stride; after a run fast and deep, and only slowly calm again.
      const run=smooth(Math.max(0,gait.speed),4,9.5),running=clamp(gait.wC??0);horse.spent=clamp((horse.spent??0)+(run>.05?run/12:-1/30)*dt);
      blown+=mix(mix(1.4,8.4,horse.spent),Math.PI*2*gait.rate,running)*dt;const breath=(.0030+.0030*horse.spent)*Math.sin(blown);flanks.value=mix(.0040,.0150,horse.spent)*Math.sin(blown);
      // The muscles over a leg harden while it carries, the more the faster he goes.
      const effort=mix(.35,1,smooth(Math.abs(gait.speed),1.2,8))+.25*(gait.drive??0)+.30*Math.max(gait.check??0,gait.coil??0),soft=1-Math.exp(-17*dt);
      gait.feet.forEach((f,i)=>{const to=f.mode==='stand'?.16+.6*(gait.coil??0)*(i%2?.3:1):f.mode==='down'?Math.min(1.25,effort)*Math.sin(Math.PI*clamp(.12+.84*(gait.phase-f.down)/gait.now.duty)):0,was=work.value.getComponent(i);work.value.setComponent(i,was+(to-was)*soft)});
      for(const [i,bend,roll] of [[0,-b.tuck,b.hips],[LOIN,0,0],[1,b.flex,0]]){const p=gait.trunk(pivots[i],0,'loin');v.set(b.x,p[0]+breath,p[1]);e.set(b.pitch+bend,0,b.roll+roll);set(i,v,q.setFromEuler(e))}
      // Neck and head: each keeps part of what the trunk does out of the picture.
      const up=n.up+look.up,bend=n.turn+look.turn;
      const joint=(i,parent,ex,ey,ez)=>{carry(parent,P[i],w);const base=mats[parent].q;q2.setFromEuler(e.set(ex,ey,ez));set(i,w.clone(),q.copy(base).multiply(q2))};
      const tilt=b.pitch+b.flex;
      joint(2,1,up*.55+n.nod*.68-tilt*.55,bend*.42+.05,-cant*.12);joint(3,2,up*.45+n.nod*.52-tilt*.30,bend*.36+.07,-cant*.18);joint(4,3,-up*.62-n.nod*.60-n.poll,bend*.30+.06,-bend*.10-cant*.30);
      // Ears: forward when he looks ahead, now and then one of them to the side or back to the man; half laid back when he runs, and flat when he is pulled up hard.
      const v0=Math.max(0,gait.speed),fast=smooth(v0,4,9),sour=smooth(gait.check??0,.35,.9);
      for(const E of ears){
        if((E.wait-=dt)<0){const r=chance(++E.n*3.7+E.k),s=chance(E.n*9.1+E.k);E.wait=.5+3.2*chance(E.n*5.3+E.k);E.to=r<.5?[.25*s,0]:r<.78?[.7+.6*s,-.08]:[1.8+.5*s,-.22]}
        const toward=clamp(bend*(E.k?-1:1)*1.4,0,.8),turn=mix(mix(E.to[0]*(1-.5*smooth(v0,1.5,4))+toward,1.35+.25*Math.sin(t*2.1+E.k*2),fast),2.1,sour),lean=mix(mix(E.to[1],-.62,fast),-.95,sour),k=1-Math.exp(-11*dt);
        E.turn+=(turn-E.turn)*k;E.lean+=(lean-E.lean)*k;q2.setFromAxisAngle(v.set(0,.936,.352),E.turn*(E.k?-1:1));q.setFromAxisAngle(X,E.lean).multiply(q2);
        carry(4,P[EAR+E.k],w);set(EAR+E.k,w.clone(),q2.copy(mats[4].q).multiply(q));
      }
      // Mane and tail have their own weight: they hang behind, swing on, and stream when he runs.
      carry(0,P[5],w);tail(dt,root,w.clone(),mats[0].q,v0,t,set);carry(2,P[3],w);mane(dt,root,w,sway.value);sway.value.w=t%600;
      gait.feet.forEach((f,i)=>{
        const o=LEG+4*i,p=f.pose,off=f.lx-f.x;
        [p.S,p.E,p.K,p.F,p.C].forEach((at,j)=>{
          const share=[0,.25,.6,1,1][j];q.setFromAxisAngle(X,j<4?p.a[j]:p.tip);
          // A leg that goes sideways leans, about its own line and not about the middle of the horse.
          const a=j<3?clamp(off*1.05,-.3,.3):j<4?-cant*.25:-cant;q2.setFromAxisAngle(v.set(0,0,1),a);
          set(j<4?o+j:HOOF+i,v.set(off*share+b.x*(1-share)+f.x*(1-Math.cos(a)),at[0]-f.x*Math.sin(a),at[1]),q2.multiply(q));
        });
      });
      carry(LOIN,rest,horse.seat);horse.seatPitch=b.pitch;horse.roll=b.roll;
      bits.forEach((p,k)=>carry(4,p,horse.bits[k]));carry(1,w.set(0,1.13,.14),horse.withers);
      root.updateMatrixWorld(true);
    },
    /** hands: [near, off] in the horse's own frame, or one point for both. sag in metres of the scan. */
    rein(hands,sag=.05){
      reins.visible=!!hands;if(!hands)return;
      const a=reins.geometry.attributes.position,nn=reins.geometry.attributes.normal,s=new T.Vector3();
      for(let r=0;r<2;r++)for(let i=0;i<=SEG;i++){
        const u=i/SEG,A=horse.bits[r],B=hands[r]??hands[0];
        // Round the neck, not through it.
        v.copy(A).lerp(B,u);v.y-=sag*4*u*(1-u);const keep=(r?-1:1)*.105*Math.sin(Math.PI*Math.min(1,u*1.15))*smooth(1-u,.02,.3);if(hands.length>1&&(r?v.x>keep:v.x<keep))v.x=keep;
        w.copy(B).sub(A).normalize();s.set(-w.z,0,w.x).normalize();
        for(let k=0;k<4;k++){const c=[[-1,-1],[1,-1],[1,1],[-1,1]][k];a.setXYZ((r*(SEG+1)+i)*4+k,v.x+s.x*.0022*c[0],v.y+.007*c[1],v.z+s.z*.0022*c[0]);nn.setXYZ((r*(SEG+1)+i)*4+k,s.x*c[0]*.8,c[1]*.6,s.z*c[0]*.8)}
      }
      a.needsUpdate=nn.needsUpdate=true;
    },
  };
  root.traverse(o=>{if(o.isMesh&&o.userData.castShadow===undefined){o.castShadow=false;o.userData.castShadow=false}});
  return horse;
}
