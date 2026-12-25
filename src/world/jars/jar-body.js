// How a clay jar moves once somebody has walked into it. No library: a stiff
// body, touched only where a jar can touch: on the rings of its outline, at its
// foot and at its handles. Pure: it asks for the height of the ground and for
// the walls near by, and knows nothing about pictures.
//
//   rock     it stands and is tilted over the edge of its foot, falls back
//            with a clack, or past its balance and over
//   free     it falls, rolls on its belly, comes to rest and sleeps
//
// Metres, seconds, per kilogram: a full jar only takes a harder push.
import {Quaternion,Vector3} from 'three';
export const G=9.81;
const FRICTION=.52,BOUNCE=.16,ROLL=2.3,SUB=1/240;
const a=new Vector3(),C=new Vector3(),P=new Vector3(),n=new Vector3(),r=new Vector3(),s=new Vector3(),u=new Vector3(),d=new Vector3(),q=new Quaternion(),UP=new Vector3(0,1,0);

/** The outline that touches things: the hull of [radius, height] points, at most seven rings of it. */
export function rings(outline){
  const pts=outline.map(([x,y])=>[x,y]).sort((p,o)=>p[1]-o[1]||o[0]-p[0]),h=[];
  for(const p of pts){if(h.length&&p[1]-h.at(-1)[1]<1e-6)continue;while(h.length>1){const [o,m]=h.slice(-2);if((m[0]-o[0])*(p[1]-o[1])-(p[0]-o[0])*(m[1]-o[1])<=0)h.pop();else break}h.push(p)}
  while(h.length>7){let best=1,least=1e9;for(let i=1;i<h.length-1;i++){const [o,m,p]=[h[i-1],h[i],h[i+1]],k=o[0]+(p[0]-o[0])*(m[1]-o[1])/(p[1]-o[1]),e=m[0]-k;if(e<least){least=e;best=i}}h.splice(best,1)}
  return h;
}
/** What the outline weighs, where, and how unwilling it is to turn: a shell of even thickness. */
export function shape(outline,{handles=[]}={}){
  let m=0,c=0,ia=0,it=0;const seg=[];
  for(let i=1;i<outline.length;i++){const [r0,y0]=outline[i-1],[r1,y1]=outline[i],l=Math.hypot(r1-r0,y1-y0),R=(r0+r1)/2,k=Math.max(R,.004)*l;m+=k;c+=k*(y0+y1)/2;seg.push([k,R,(y0+y1)/2])}
  c/=m;for(const [k,R,y] of seg){ia+=k*R*R;it+=k*(R*R/2+(y-c)**2)}
  const list=rings(outline),h=list.at(-1)[1],foot=Math.max(.02,list[0][0]),belly=Math.max(...list.map(p=>p[0]));
  const feet=[0,1,2,3,4,5].map(i=>[foot*Math.cos(i*Math.PI/3),list[0][1]-c,foot*Math.sin(i*Math.PI/3)]);
  return {h,foot,belly,c,ka:ia/m,kt:it/m,rings:list.map(([R,y])=>[R,y-c]),feet,points:handles.map(([x,y,z])=>[x,y-c,z])};
}
/** A sherd: some corners round its middle. */
export function chip(points){let k=0;for(const p of points)k=Math.max(k,Math.hypot(...p));return {rings:[],feet:[],points,ka:.34*k*k,kt:.34*k*k,c:0,size:k}}

/** The ground near a thing that moves, asked for once in every eight centimetres. */
export class Patch{
  constructor(ground,step=.08,n=40){this.ground=ground;this.step=step;this.n=n;this.h=new Float32Array(n*n);this.x0=this.z0=NaN;this.held=false;this.gx=this.gz=0}
  _h(i,j){
    let a=i-this.x0,b=j-this.z0;
    if(!(a>=0&&b>=0&&a<this.n&&b<this.n)){
      // Held in its place for a heap: whatever has flown out of it asks for itself, or two far apart would wipe it in turns.
      if(this.held)return this.ground(i*this.step,j*this.step);
      this.x0=i-(this.n>>1);this.z0=j-(this.n>>1);this.h.fill(NaN);a=b=this.n>>1}
    const k=a+b*this.n;let y=this.h[k];if(y!==y)y=this.h[k]=this.ground(i*this.step,j*this.step);return y;
  }
  at(x,z){
    const u=x/this.step,v=z/this.step,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,A=this._h(i,j),B=this._h(i+1,j),D=this._h(i,j+1),E=this._h(i+1,j+1);
    this.gx=((B-A)*(1-g)+(E-D)*g)/this.step;this.gz=((D-A)*(1-f)+(E-B)*f)/this.step;
    return (A*(1-f)+B*f)*(1-g)+(D*(1-f)+E*f)*g;
  }
}

/** How far (x,z) is from an upright thing of the city, below 0 inside, and the way out. */
export function edge(c,x,z,o){
  const dx=x-c.cx,dz=z-c.cz;
  if(c.kind==='cyl'){const l=Math.hypot(dx,dz)||1e-6;o.nx=dx/l;o.nz=dz/l;o.out=l-c.radius;return o}
  const lx=dx*c.cosR-dz*c.sinR,lz=dx*c.sinR+dz*c.cosR,ox=lx-Math.max(-c.halfW,Math.min(c.halfW,lx)),oz=lz-Math.max(-c.halfD,Math.min(c.halfD,lz));let ux,uz,out=Math.hypot(ox,oz);
  if(out>1e-5){ux=ox/out;uz=oz/out}else{const gx=c.halfW-Math.abs(lx),gz=c.halfD-Math.abs(lz);if(gx<gz){ux=Math.sign(lx)||1;uz=0;out=-gx}else{ux=0;uz=Math.sign(lz)||1;out=-gz}}
  o.nx=ux*c.cosR+uz*c.sinR;o.nz=-ux*c.sinR+uz*c.cosR;o.out=out;return o;
}
const _e={out:0,nx:0,nz:0};
export class Body{
  constructor(form,p,q){this.form=form;this.p=new Vector3().copy(p);this.q=new Quaternion().copy(q);this.v=new Vector3();this.w=new Vector3();this.still=0;this.asleep=false;this.hit=this.side=0;this.touch=0;this.age=0;this.rest=0;this.walls=[];this.wx=this.wz=NaN}
  /** What one push of size 1 along n at the point r from the middle does there. */
  _give(n){
    const f=this.form;s.crossVectors(r,n);const k=s.dot(a);u.copy(s).multiplyScalar(1/f.kt).addScaledVector(a,k*(1/f.ka-1/f.kt));
    return 1+d.crossVectors(u,r).dot(n);
  }
  _push(n,j){
    const f=this.form;this.v.addScaledVector(n,j);s.crossVectors(r,n).multiplyScalar(j);const k=s.dot(a);
    this.w.addScaledVector(s,1/f.kt).addScaledVector(a,k*(1/f.ka-1/f.kt));
  }
  /** The point P is `deep` inside something whose surface looks along n. */
  _contact(deep,mu,bounce=BOUNCE){
    r.subVectors(P,this.p);const vel=_v.crossVectors(this.w,r).add(this.v),into=-vel.dot(n);this.touch++;
    if(into>0){
      if(n.y>.5){if(into>this.hit)this.hit=into}else if(into>this.side)this.side=into;
      // Clay that strikes hard loses more than it gives back: it does not go head over heels.
      if(into>.6)this.w.multiplyScalar(.93);
      const j=(1+(into>.5?bounce:0))*into/this._give(n);this._push(n,j);
      vel.crossVectors(this.w,r).add(this.v);vel.addScaledVector(n,-vel.dot(n));const t=vel.length();
      if(t>1e-5){_t.copy(vel).multiplyScalar(-1/t);this._push(_t,Math.min(mu*j,t/this._give(_t)))}
    }
    if(deep>.0015)this.p.addScaledVector(n,Math.min(.02,(deep-.0015)*.22));
  }
  _ground(patch){
    const y=patch.at(P.x,P.z);if(P.y>=y)return;
    n.set(-patch.gx,1,-patch.gz).normalize();this._contact((y-P.y)*n.y,FRICTION);
  }
  /** near(x,z): the walls about there. Asked again only when it has gone half a metre. */
  step(dt,patch,near){
    if(this.asleep)return;this.age+=dt;this.hit=this.side=0;this.touch=0;const f=this.form,k=Math.max(1,Math.ceil(dt/SUB-1e-6)),h=dt/k;
    if(near&&!(Math.hypot(this.p.x-this.wx,this.p.z-this.wz)<.5)){this.wx=this.p.x;this.wz=this.p.z;this.walls=near(this.p.x,this.p.z)}
    for(let i=0;i<k;i++){
      this.v.y-=G*h;a.set(0,1,0).applyQuaternion(this.q);const flat=Math.sqrt(Math.max(0,1-a.y*a.y)),before=this.touch;
      if(flat>.02)for(const [R,y] of f.rings){C.copy(this.p).addScaledVector(a,y);P.set(C.x+a.x*a.y/flat*R,C.y-flat*R,C.z+a.z*a.y/flat*R);this._ground(patch)}
      if(Math.abs(a.y)>.8)for(const o of f.feet){P.set(...o).applyQuaternion(this.q).add(this.p);this._ground(patch)}
      for(const o of f.points){P.set(...o).applyQuaternion(this.q).add(this.p);this._ground(patch)}
      for(const c of this.walls)this._wall(c);
      if(this.touch>before){
        // Clay on earth does not roll for ever, and a jar is never quite round.
        const w=this.w.length();if(w>1e-6)this.w.multiplyScalar(Math.max(0,1-ROLL*h/w)*Math.exp(-.5*h));this.v.multiplyScalar(Math.exp(-.35*h));
      }
      const w=this.w.length();if(w>28)this.w.multiplyScalar(28/w);
      this.p.addScaledVector(this.v,h);if(w>1e-6){q.setFromAxisAngle(_t.copy(this.w).multiplyScalar(1/w),Math.min(w,28)*h);this.q.premultiply(q).normalize()}
    }
    const slow=this.v.lengthSq()<.0036&&this.w.lengthSq()<.09&&this.touch;this.still=slow?this.still+dt:0;
    if(this.still>.3||this.age>9&&this.touch){this.asleep=true;this.v.set(0,0,0);this.w.set(0,0,0)}
  }
  _wall(c){
    const f=this.form;
    for(let i=0;i<(f.rings.length||1);i++){
      const [R,y]=f.rings[i]??[f.size*.5,0];C.copy(this.p).addScaledVector(a,y);if(C.y<c.minY||C.y>c.maxY-.02)continue;
      const {out,nx,nz}=edge(c,C.x,C.z,_e);
      if(out>=R)continue;n.set(nx,0,nz);P.copy(C).addScaledVector(n,-Math.min(R,Math.max(0,out)));this._contact(R-out,.3);
    }
  }
  /** His shin, a post of radius R at (x,z) from y0 to y1 that goes (vx,vz): it is pushed out of his way. True if he touched it. */
  shove(x,z,y0,y1,R,vx,vz){
    a.set(0,1,0).applyQuaternion(this.q);let met=false;const f=this.form;
    for(let i=0;i<(f.rings.length||1);i++){
      const [q0,y]=f.rings[i]??[f.size*.4,0];C.copy(this.p).addScaledVector(a,y);if(C.y<y0-.1||C.y>y1)continue;
      let nx=C.x-x,nz=C.z-z;const l=Math.hypot(nx,nz);if(l>=R+q0)continue;if(l>1e-4){nx/=l;nz/=l}else{nx=1;nz=0}
      n.set(nx,0,nz);P.copy(C).addScaledVector(n,-q0);r.subVectors(P,this.p);const vel=_v.crossVectors(this.w,r).add(this.v),want=Math.max(.25,vx*nx+vz*nz),by=want-vel.dot(n);
      if(by>0){this._push(n,Math.min(by/this._give(n),1.4));met=true;this.asleep=false;this.still=0;this.age=Math.min(this.age,5)}
    }
    return met;
  }
  /** Two that lie against each other. */
  meet(o){
    const f=this.form,g=o.form;if(this.p.distanceToSquared(o.p)>(f.h??f.size)*(g.h??g.size)*1.6)return;
    a.set(0,1,0).applyQuaternion(this.q);const b=_b.set(0,1,0).applyQuaternion(o.q);
    for(const [R,y] of f.rings)for(const [S,z] of g.rings){
      const dx=this.p.x+a.x*y-o.p.x-b.x*z,dy=this.p.y+a.y*y-o.p.y-b.y*z,dz=this.p.z+a.z*y-o.p.z-b.z*z,l=Math.hypot(dx,dy,dz);if(l>=R+S||l<1e-5)continue;
      const by=(R+S-l)*.12,k=(this.v.x-o.v.x)*dx/l+(this.v.y-o.v.y)*dy/l+(this.v.z-o.v.z)*dz/l,j=k<0?-k*.55:0;
      for(const [t,e] of [[this,1],[o,-1]]){if(t.asleep&&j<.12&&by<.004)continue;t.p.x+=e*dx/l*by;t.p.y+=e*dy/l*by;t.p.z+=e*dz/l*by;t.v.x+=e*dx/l*j;t.v.y+=e*dy/l*j;t.v.z+=e*dz/l*j;if(j>.12){t.asleep=false;t.still=0}}
      return;
    }
  }
}
const _v=new Vector3(),_t=new Vector3(),_b=new Vector3();

/**
 * A jar on its foot, tilted by (x,z) radians towards +x and +z. lean: how far it
 * goes before it falls. deaf: ways it cannot go, normals of the wall behind it.
 */
export class Rocker{
  constructor(form,{lean=null,walls=[]}={}){
    this.form=form;this.walls=walls;const k=form.kt+form.c*form.c+form.foot*form.foot;this.lean=lean??Math.min(.5,Math.atan2(form.foot,form.c));
    this.pull=Math.max(4.5,G*form.foot/k);this.x=this.z=this.vx=this.vz=0;this.spin=this.vs=0;this.over=false;this.clack=0;this.quiet=0;
  }
  /** The speed of tilting that just takes it over. */
  get need(){return Math.sqrt(this.pull*this.lean)}
  get tilt(){return Math.hypot(this.x,this.z)}
  get moving(){return !this.over&&(this.quiet<.12)}
  /** (x,z): the way he goes, as long as 1. hard: 1 is just enough to go over. off: how far beside the middle he met it, -1 to 1. */
  knock(x,z,hard,off=0){this.vx+=x*hard*this.need;this.vz+=z*hard*this.need;this.vs+=off*hard*5.5;this.quiet=0}
  step(dt){
    this.clack=0;if(this.over)return;const k=Math.max(1,Math.ceil(dt/SUB-1e-6)),h=dt/k;
    for(let i=0;i<k;i++){
      const t=Math.hypot(this.x,this.z),px=this.x,pz=this.z;
      if(t>1e-5){const g=this.pull*(1-t/this.lean)*h/t;this.vx-=this.x*g;this.vz-=this.z*g}
      const e=Math.exp(-.5*h);this.vx*=e;this.vz*=e;this.x+=this.vx*h;this.z+=this.vz*h;
      for(const [nx,nz] of this.walls){const o=this.x*nx+this.z*nz+.012;if(o<0){this.x-=nx*o;this.z-=nz*o;const v=this.vx*nx+this.vz*nz;if(v<0){if(-v>this.clack)this.clack=-v;this.vx-=1.25*v*nx;this.vz-=1.25*v*nz}}}
      // Over the middle: the other edge of the foot strikes the ground and takes some of it.
      if(this.x*px+this.z*pz<0){const v=Math.hypot(this.vx,this.vz);this.clack=Math.max(this.clack,v);this.vx*=.62;this.vz*=.62;if(v<.16){this.x=this.z=this.vx=this.vz=0}}
      this.spin+=this.vs*h;const up=t>.03?1.6:7;this.vs-=Math.sign(this.vs)*Math.min(Math.abs(this.vs),up*h);
      if(Math.hypot(this.x,this.z)>this.lean*1.02){this.over=true;return}
    }
    this.quiet=Math.hypot(this.x,this.z)<.003&&Math.hypot(this.vx,this.vz)<.05&&Math.abs(this.vs)<.05?this.quiet+dt:0;
  }
  /** Where it is now, from where it stood: foot at F, turned by Q. Writes into p (the foot) and o. */
  pose(F,Q,p,o){
    const t=this.tilt;q.setFromAxisAngle(UP,this.spin);o.copy(q).multiply(Q);p.copy(F);if(t<1e-5)return;
    const x=this.x/t,z=this.z/t,R=this.form.foot;q.setFromAxisAngle(_t.set(z,0,-x),t);o.premultiply(q);
    // It turns over the edge of its foot, not over the middle.
    p.sub(_b.set(F.x+x*R,F.y,F.z+z*R)).applyQuaternion(q).add(_b);
  }
  /** It has gone over: the body that falls. push: metres a second it is carried along as well. */
  fall(F,Q,push=0){
    const p=new Vector3(),o=new Quaternion();this.pose(F,Q,p,o);const f=this.form,t=this.tilt||1,x=this.x/t,z=this.z/t,b=new Body(f,p.add(_v.set(0,f.c,0).applyQuaternion(o)),o),w=Math.hypot(this.vx,this.vz);
    b.w.set(z*w,this.vs*.9,-x*w);r.set(b.p.x-F.x-x*f.foot,b.p.y-F.y,b.p.z-F.z-z*f.foot);b.v.crossVectors(b.w,r);b.v.x+=x*push;b.v.z+=z*push;return b;
  }
}
