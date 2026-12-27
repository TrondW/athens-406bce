// The strap of his bag: a band of hide that is pulled tight, in every picture, from one ring of the bag over his shoulder to
// the other. It lies on the cloth where that is now, takes its slope there, spans no more of a hollow than its weight allows,
// and its length stays: when he stoops the bag is drawn up or let down for it.
//
//   new Drape(mesh, pose, field)     a choice of the points of his tunic, and where they are in this picture
//       field(p) → number of the field of rest space that p lies in, or −1; field.high after that: how far out it lies.
//       Of each field the outermost point is kept.  .now(part, of) → P, three numbers a point, in the space of root;
//       .frame() and then .some(list, n) or .one(k): only those
//   tunicOf(root)                    the mesh of the tunic he has on or is about to put on
//   new Strap(ctx, material, shade, {side, slings}) → .mesh .dark .bones; slings: two loops for the staff lie on it and on the belt
//       .settle(ends)                finds its way over the cloth of today, at rest: once for each garment, 3 to 8 ms
//       .pull(dt, ends, out, much)   ends: the two places where the tabs of the bag hold the rings; out: which way each looks
//       .length, .rest               how long its way is now, and when he stands
//       .at(k, p, along, out)        node k of NODES: place, direction, and away from him
// The band is made once, flat, along +y with its face to +z; bone k lies at y = k·STEP. Rings and the ends that are drawn
// through them belong to the first and last bone, so they are always joined.
import * as T from 'three';
import {Leather,Shell,level} from './hero-leather.js';
import {RING} from '../living/goatskin-bag.js';
import {netOf} from './hero-press.js';

const V=T.Vector3,ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x),clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const NODES=66,STEP=.0262,WIDE=.0275;
/** How far off its ground a sling has the middle of the staff. */
export const LOOP=.0165;
const LONG=(NODES-1)*STEP,HUG=.0045,LIE=.0011,GUST=.018,BLOWN=.080,DEEP=.010,SHALLOW=.008,BESIDE=.045,RISE=.3,END=.10,FLESH=.002,OVER=.010,NEAR=.034,KNOT=.003,ARM=.020,DEEPER=.105,RELIEF=.003,MOST=.050,BEDS=[-.10,-.05,0,.05,.10];

/** The newest one: while he changes, the next hangs beside the one he has on. */
export const tunicOf=root=>{let m=null;for(const o of root.children)if(o.name==='chiton')m=o;return m??root.getObjectByName('chiton')??null};


export class Drape{
  constructor(mesh,pose,field){
    this.mesh=mesh;this.pose=pose;const p=mesh.geometry.attributes.position,best=new Map(),v=new V();
    for(let i=0;i<p.count;i++){const k=field(v.fromBufferAttribute(p,i));if(k<0)continue;const h=field.high,b=best.get(k);if(!b)best.set(k,[h,i]);else if(h>b[0]){b[0]=h;b[1]=i}}
    this.ids=Uint32Array.from(best.values(),b=>b[1]);this.n=this.ids.length;this.rest=new Float32Array(3*this.n);this.ids.forEach((i,k)=>{this.rest[3*k]=p.getX(i);this.rest[3*k+1]=p.getY(i);this.rest[3*k+2]=p.getZ(i)});
    this.P=this.rest.slice();this.own=!mesh.isSkinnedMesh;if(this.own)return;
    // Skinned to his bones: these few points are carried by hand, with the pose of this picture and not of the last.
    const g=mesh.geometry,used=new Map();this.J=new Uint16Array(4*this.n);this.W=new Float32Array(4*this.n);this.bones=[];
    // A bone of the skin that is not in the pose (the ball of the shoulder, the hip) hangs on one that is: up = the way from its place there to where that one stands at rest.
    const S=mesh.skeleton,known=o=>pose.list[pose.at[o.name.replace(/^Bip01_/,'')]],bone=j=>{const o=S.bones[j],b=known(o);if(b)return {o,b};const chain=[];let u=o;while(u?.isBone&&!known(u)){chain.unshift(u);u=u.parent}const i=S.bones.indexOf(u);return i<0?{o}:{o,b:known(u),chain,up:S.boneInverses[i].clone().invert()}};
    this.ids.forEach((i,k)=>{let sum=0;for(let c=0;c<4;c++){const w=g.attributes.skinWeight.getComponent(i,c);if(w<=0)continue;const j=g.attributes.skinIndex.getComponent(i,c);let q=used.get(j);if(q===undefined){used.set(j,q=this.bones.length);const o=mesh.skeleton.bones[j];this.bones.push({...bone(j),back:mesh.skeleton.boneInverses[j]})}this.J[4*k+c]=q;this.W[4*k+c]=w;sum+=w}for(let c=0;c<4;c++)this.W[4*k+c]/=sum||1});
    this.M=new Float64Array(12*this.bones.length);
  }
  only(l){
    const cut=(a,c)=>{const o=new a.constructor(c*l.length);l.forEach((k,i)=>{for(let q=0;q<c;q++)o[c*i+q]=a[c*k+q]});return o};
    this.n=l.length;this.ids=cut(this.ids,1);this.rest=cut(this.rest,3);this.P=cut(this.P,3);if(this.J){this.J=cut(this.J,4);this.W=cut(this.W,4)}
  }
  now(part=0,of=1){this.frame();for(let k=part;k<this.n;k+=of)this.one(k);return this.P}
  /** Only these of them; frame() once before it. */
  some(list,n){for(let q=0;q<n;q++)this.one(list[q])}
  frame(){
    if(this.own)return;const {M}=this;this.bones.forEach(({o,b,back,chain,up},q)=>{
      if(b)_m.compose(b.P,_q.copy(b.Q).multiply(_r.copy(b.Q0).invert()),_one).multiply(_n.makeTranslation(-b.P0.x,-b.P0.y,-b.P0.z));if(b&&chain){_m.multiply(up);for(const u of chain)_m.multiply(_n.compose(u.position,u.quaternion,u.scale));_m.multiply(back)}else if(!b)_m.compose(o.position,o.quaternion,o.scale).multiply(back);
      const e=_m.elements;for(let c=0;c<4;c++)for(let r=0;r<3;r++)M[12*q+4*r+c]=e[4*c+r];
    });
  }
  one(k){
    const {P}=this;if(this.own){this.mesh.getVertexPosition(this.ids[k],_v);P[3*k]=_v.x;P[3*k+1]=_v.y;P[3*k+2]=_v.z;return}
    const {M,J,W,rest}=this,x=rest[3*k],y=rest[3*k+1],z=rest[3*k+2];let X=0,Y=0,Z=0;
    for(let c=4*k;c<4*k+4;c++){const w=W[c];if(!w)continue;const m=12*J[c];X+=w*(M[m]*x+M[m+1]*y+M[m+2]*z+M[m+3]);Y+=w*(M[m+4]*x+M[m+5]*y+M[m+6]*z+M[m+7]);Z+=w*(M[m+8]*x+M[m+9]*y+M[m+10]*z+M[m+11])}
    P[3*k]=X;P[3*k+1]=Y;P[3*k+2]=Z;
  }
}

/** The way out of him at a place: away from the line between his hips and his breast, and over the shoulders away from its upper end. */
const LOW=new V(),HIGH=new V(),_l=new V();
function axis(pose){if(pose){LOW.copy(pose.P('Pelvis'));HIGH.copy(pose.P('Spine2')).lerp(pose.P('Neck'),.35)}else{LOW.set(0,.98,-.02);HIGH.set(0,1.30,-.02)}_l.copy(HIGH).sub(LOW)}
function outward(x,y,z,o){
  const t=clamp(((x-LOW.x)*_l.x+(y-LOW.y)*_l.y+(z-LOW.z)*_l.z)/_l.lengthSq(),-.35,1);o.set(x-LOW.x-_l.x*t,y-LOW.y-_l.y*t,z-LOW.z-_l.z*t);return o.normalize();
}

export class Strap{
  constructor(ctx,material,shade,{side,slings=false}){
    this.ctx=ctx;this.side=side;const {root,pose}=ctx;this.pose=pose;this.bones=Array.from({length:NODES},(_,k)=>{const b=new T.Bone();b.name='hero-strap-'+k;b.matrixAutoUpdate=false;root.add(b);return b});
    this.slings=slings?[0,1].map(k=>{const b=new T.Bone();b.name='hero-sling-'+k;b.matrixAutoUpdate=false;root.add(b);return b}):[];
    this.skeleton=new T.Skeleton([...this.bones,...this.slings],[...this.bones.map((_,k)=>new T.Matrix4().makeTranslation(0,-k*STEP,0)),...this.slings.map(()=>new T.Matrix4())]);
    // Drawn nearer to the lens than it is, by more than a fold of the wool may stand over it: it never comes and goes in pieces.
    for(const [m,by] of [[material,NEAR],[shade,NEAR-.001]])if(m.userData.over)m.userData.over.value=by;
    this.mesh=ctx.put(band(slings),material,'hero-strap',this.skeleton);this.dark=ctx.put(beside(),shade,'hero-strap-contact',this.skeleton);this.dark.renderOrder=1;
    // Its shade goes when it goes, whoever takes it from him.
    let on=true;Object.defineProperty(this.dark,'visible',{get:()=>on&&this.mesh.visible,set:v=>{on=v}});
    const n=NODES;this.p=new Float64Array(3*n);this.e=new Float64Array(3*n);this.f=new Float64Array(n);this.tilt=new Float64Array(n);this.ride=new Int32Array(3*n).fill(-1);this.across=new Float64Array(3*n);this.along=new Float64Array(3*n);this.sunk=new Float64Array(n);this.wool=false;
    this.length=0;this.rest=0;this.drape=null;this.turn=0;this.fresh=true;this.last=null;this.skip=0;
  }
  /** Over which cloth: its points near the way of the strap, and that way at rest. ends: the two tabs when he stands. */
  settle(ends,out){
    const {side,pose}=this,mesh=tunicOf(this.ctx.root);this.cloth=mesh;this.net=netOf(mesh);this.parts=this.off=this.hung=this.cell=this.knots=this.was=this.close=this.sleeve=this.threads=this.knob=undefined;this.skin=this.aside=null;const cell=this.net?.025:.021;axis(null);
    // All of the trunk first, a point for each field of 2 to 2.5 cm.
    const trunk=p=>{if(p.y<.80||p.y>1.60||Math.abs(p.x)>.30)return -1;outward(p.x,p.y,p.z,_o);trunk.high=(p.x-LOW.x)*_o.x+(p.y-LOW.y)*_o.y+(p.z-LOW.z)*_o.z;return ((Math.floor(p.x/cell)+40)*128+Math.floor(p.y/cell)+20)*64+Math.floor(p.z/cell)+32};
    const all=new Drape(mesh,pose,trunk);this.shoulder=new V(-.112*side,1.505,-.010);
    // A first guess well outside him: over the shoulder, breast and flank, the other way behind.
    const way=[ends[0],[.215,1.02,.135],[.120,1.15,.215],[.0,1.30,.225],[-.090,1.45,.150],[-.112,1.56,-.005],[-.085,1.45,-.180],[.010,1.30,-.225],[.125,1.13,-.215],[.215,1.02,-.180],ends[1]].map((p,i)=>i%10?new V(p[0]*side,p[1],p[2]):p.clone()),curve=new T.CatmullRomCurve3(way),n=NODES;
    for(let i=0;i<n;i++){curve.getPointAt(i/(n-1),_v);this.p[3*i]=_v.x;this.p[3*i+1]=_v.y;this.p[3*i+2]=_v.z}
    let best=9;for(let i=0;i<n;i++){const d=(this.p[3*i]-this.shoulder.x)**2+(this.p[3*i+2]-this.shoulder.z)**2;if(this.p[3*i+1]>1.4&&d<best){best=d;this.top=i}}
    this.near=null;this.P=all.P;this.count=all.n;this._lists(.075);this.anchor=this.shoulder.clone();this.ends=ends;this.out=out;this.away=1;
    for(let k=0;k<26;k++){if(k===12)this._lists(.05);this._floors();this._draw(12);this._even()}
    this.rest=this.length=this._length();
    // The skin beside it is sought from its frames at rest. Where it is drawn stays as it was until it is pulled again.
    const were=this.placed?this.bones.map(b=>b.matrix.clone()):null;this._frames();this._body();were?.forEach((m,i)=>this.bones[i].matrix.copy(m));this.placed=true;
    // From now on only what may ever come near this way, whatever the cloth does.
    {const far=[];for(let k=0;k<all.n;k++){let d=9;for(let i=0;i<n;i+=2){const x=all.P[3*k]-this.p[3*i],y=all.P[3*k+1]-this.p[3*i+1],z=all.P[3*k+2]-this.p[3*i+2];d=Math.min(d,x*x+y*y+z*z)}if(d<(this.net?.0320:.0190))far.push(k)}all.only(far)}
    this.drape=all;this.P=all.P;this.old=all.P.slice();this.live=new Uint8Array(all.n);this.list=new Uint16Array(all.n);this.many=0;this.sweep=0;this.ride.fill(-1);this.fresh=true;this.stand=this.p.slice();
  }
  /** The same with the net: its knots say at once which of its meshes lie near the strap, and these points are read anew. */
  _meshes(look=true){
    const {net,p,e,P,old,live,drape}=this,{data,wide,high,at}=net,near=this.knots??=new Uint8Array(wide*high),cell=this.cell??=Uint16Array.from(drape.ids,i=>Math.floor(at[4*i+1]/512)*wide+Math.floor(at[4*i]/512));
    // Only the knots that any of the points under question hangs on.
    const some=this.hung??=(()=>{const l=new Set();for(const c of cell)for(let r=0;r<4;r++)for(let g=0;g<4;g++)l.add(c+r*wide+g);return Uint16Array.from(l)})();
    if(look)for(let k=0;k<some.length;k++){
      const q=some[k],x=data[4*q],y=data[4*q+1],z=data[4*q+2];near[q]=0;if(y<.6)continue;let d=.0032;
      for(let i=2;i<NODES;i+=3){const a=x-p[3*i],b=y-p[3*i+1],c=z-p[3*i+2],l=a*a+b*b+c*c;if(l>.06)continue;const h=a*e[3*i]+b*e[3*i+1]+c*e[3*i+2],w=l-(h>0?.86*h*h:0);if(w<d){d=w;near[q]=1}}
    }
    // A point is the spline of the net and its own small way from it, along the thread. That way is asked anew in every fourth picture.
    const B=this.parts??=(()=>{const l=new Float32Array(16*drape.n),b=new Float64Array(8);drape.ids.forEach((i,k)=>{const s=at[4*i]/512,t=at[4*i+1]/512;spline(s-Math.floor(s),b,0);spline(t-Math.floor(t),b,4);for(let r=0;r<4;r++)for(let g=0;g<4;g++)l[16*k+4*r+g]=b[4+r]*b[g]});return l})(),off=this.off??=new Float32Array(3*drape.n),turn=this.odd=(this.odd??0)+1&3;
    let m=0;for(let k=0;k<drape.n;k++){const o=cell[k]+wide+1,on=near[o]|near[o+1]|near[o+wide]|near[o+wide+1];if(on){this.list[m++]=k;
      let x=0,y=0,z=0;for(let r=0,q=16*k,j=4*cell[k];r<4;r++,j+=4*wide-16)for(let g=0;g<4;g++,j+=4,q++){const b=B[q];x+=b*data[j];y+=b*data[j+1];z+=b*data[j+2]}
      if(live[k]&&(k&3)!==turn){P[3*k]=x+off[3*k];P[3*k+1]=y+off[3*k+1];P[3*k+2]=z+off[3*k+2]}else{drape.one(k);off[3*k]=P[3*k]-x;off[3*k+1]=P[3*k+1]-y;off[3*k+2]=P[3*k+2]-z}
      if(!live[k]){old[3*k]=P[3*k];old[3*k+1]=P[3*k+1];old[3*k+2]=P[3*k+2]}}live[k]=on}
    this.many=m;
  }
  /** Which points of his tunic lie near the strap now: a twentieth of them is asked in every picture, and who is near stays until he leaves. */
  _near(from,to){
    const {p,e,P,old,live,drape}=this; // a cloth that the wind blows up may stand far out over the strap and still lie on it
    for(let k=from;k<to;k++){
      const was=live[k];if(!was)drape.one(k);const x=P[3*k],y=P[3*k+1],z=P[3*k+2];let d=9;for(let i=1;i<NODES;i+=2){const a=x-p[3*i],b=y-p[3*i+1],c=z-p[3*i+2],h=a*e[3*i]+b*e[3*i+1]+c*e[3*i+2],l=a*a+b*b+c*c-(h>0?.86*h*h:0);if(l<d)d=l}
      live[k]=d<(was?.0042:.0031)?1:0;if(!was){old[3*k]=x;old[3*k+1]=y;old[3*k+2]=z}
    }
    let m=0;for(let k=0;k<drape.n;k++)if(live[k])this.list[m++]=k;this.many=m;
  }
  reset(){this.fresh=true;this.last=null;if(this.went)this.went.fresh=true}
  /** 1 where it runs over the shoulder blade and the nape, 0 before him and over the waist. z: how far its way out looks ahead. */
  _blade(i,z){return z<.2?ease((this.stand?.[3*i+1]??0)*7-8.6):0}
  /** How far the cloth lies over his body under each node when he stands: a gust can lift it no higher under the strap than a little more. */
  _body(){
    this.skin=null;if(!this.net)return;let m=null;for(const o of this.ctx.root.children)if(o.name==='hero-body'&&o.isSkinnedMesh&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o;if(!m)return;
    // Five places of his skin under each node, the nearest across the strap.
    const {p,e}=this,n=NODES,g=m.geometry.attributes.position,rest=m.geometry.userData.rest,at=rest?(i,v)=>v.set(rest[3*i],rest[3*i+1],rest[3*i+2]):(i,v)=>v.fromBufferAttribute(g,i),best=Array.from({length:n},()=>[]),side=Array.from({length:n},()=>BEDS.map(()=>[9,-1])),{bones}=this;
    const Y=rest??g.array;for(let i=0;i<g.count;i++){if(!(Y[3*i+1]>=.80&&Y[3*i+1]<=1.62&&Math.abs(Y[3*i])<=.30))continue;at(i,_v);for(let q=8;q<n-6;q++){const x=_v.x-p[3*q],y=_v.y-p[3*q+1],z=_v.z-p[3*q+2],r=x*x+y*y+z*z;if(r>.0272)continue;const h=x*e[3*q]+y*e[3*q+1]+z*e[3*q+2];if(h>.03||h<-.16)continue;const d=r-h*h,l=best[q];if(d<.0016&&(l.length<5||d<l[4][0])){l.push([d,i]);l.sort((a,b)=>a[0]-b[0]);if(l.length>5)l.pop()}}
      // And beside it, a hand to each side: there the cloth that it presses down must not go into him.
      for(let q=4;q<n-3;q+=2){const M=bones[q].matrix.elements,x=_v.x-p[3*q],y=_v.y-p[3*q+1],z=_v.z-p[3*q+2];if(x*x+y*y+z*z>.045)continue;const h=x*M[8]+y*M[9]+z*M[10];if(h>.11||h<-.16)continue;const a=x*M[4]+y*M[5]+z*M[6];if(a>.03||a<-.03)continue;const c=x*M[0]+y*M[1]+z*M[2];for(let k=0;k<5;k++){const d=a*a+(c-BEDS[k])**2;if(d<.0012&&d<side[q][k][0]){side[q][k][0]=d;side[q][k][1]=i}}}}
    const ids=[...new Set([...best,...side].flat().map(b=>b[1]).filter(i=>i>=0))],pick=new Map(ids.map(i=>[i,1])),d=new Drape(m,this.pose,(()=>{let i=-1;const f=()=>pick.has(++i)?i:-1;f.high=0;return f})());
    this.skin=d;const order=new Map([...d.ids].map((i,k)=>[i,k]));this.under=best.map(l=>l.map(b=>order.get(b[1])));this.beside=side.map(l=>l.map(b=>b[1]<0?-1:order.get(b[1])));this.bed=new Float64Array(5*n);
    if(rest){d.ids.forEach((i,k)=>{at(i,_v);_v.toArray(d.rest,3*k)});
      // What the flesh of a lifted shoulder does is written into the points of his skin (hero-relax.js).
      const now=g.array,{ids:own,rest:R}=d;this.flesh=()=>{for(let k=0,o=0;k<own.length;k++){const i=3*own[k];R[o++]=now[i];R[o++]=now[i+1];R[o++]=now[i+2]}}}d.P.set(d.rest);this.over=new Float64Array(n);
    for(let i=0;i<n;i++)this.over[i]=this.under[i].length?p[3*i]*e[3*i]+p[3*i+1]*e[3*i+1]+p[3*i+2]*e[3*i+2]-this._skin(i):NaN;
  }
  /** Which of the knots belong to a sleeve, 1 his left, 2 his right. */
  _sleeves(){
    const {hung,cloth}=this,s=cloth.userData.solver,out=new Uint8Array(hung.length);if(!s)return out;const {direct,ghost}=s.g,part=new Map();
    for(let q=0;q<direct.length;q+=2)part.set(direct[q],s.now.part[direct[q+1]]);for(let q=0;q<ghost.length;q+=3)part.set(ghost[q],part.get(ghost[q+1]));
    this.arms=[null,...['L','R'].map(k=>s.limbs.filter(l=>l.name===k+'_UpperArm'||l.name===k+'_Forearm').map(l=>Object.assign(Object.create(Object.getPrototypeOf(l)),l,{at:l.now})))];
    hung.forEach((k,i)=>{const p=part.get(k);if(p===1||p===2)out[i]=p});return out;
  }
  /** Which thread of the cloth each knot is, and how far that one hangs from his skin. */
  _threads(){
    const {hung,cloth}=this,s=cloth.userData.solver,own=new Int32Array(hung.length).fill(-1),far=new Float32Array(hung.length),gap=s?.now.st?.gap??s?.g.gap;if(!s||!gap)return {own,far};
    const of=new Map(),{direct,ghost}=s.g;for(let q=0;q<direct.length;q+=2)of.set(direct[q],direct[q+1]);for(let q=0;q<ghost.length;q+=3)of.set(ghost[q],of.get(ghost[q+1]));
    hung.forEach((k,i)=>{const t=of.get(k);if(t!==undefined){own[i]=t;far[i]=gap[t]}});return {own,far,s};
  }
  /** How far a knot may be pressed until it touches the skin that it hangs over itself. Lying across the horse the strap dips under his shoulder: led by it alone, the wool there was drawn a hand and a half down through him, and the blade was bare. */
  _over(k,x,y,z,M,by){
    const {own,far,s}=this.threads,t=4*own[k];if(t<0)return by;const {T,N}=s,a=N[t],b=N[t+1],c=N[t+2],l=Math.sqrt(a*a+b*b+c*c)||1,to=(M[8]*a+M[9]*b+M[10]*c)/l;
    // What hangs over another side of him than the strap runs on is not under it, and no strap draws wool along by more than two fingers' length.
    if(by>.6*MOST)by=MOST*(1-.4*Math.exp((.6*MOST-by)/(.4*MOST)));
    return Math.min(by*ease((to-.35)/.35),Math.max(0,((x-T[t])*a+(y-T[t+1])*b+(z-T[t+2])*c)/l+far[k]-OVER)/Math.max(to,.35));
  }
  /** How far the wool of a sleeve may be pressed down: an arm that swings past the strap is in it. Pressed like the rest, it was drawn through the arm. */
  _spare(arm,x,y,z,M,by){
    // Asked every two centimetres of the way: what comes out behind the arm has gone through it.
    const steps=Math.ceil(by/.02),X=by*M[8]/steps,Y=by*M[9]/steps,Z=by*M[10]/steps;let far=by;
    for(const l of this.arms[arm]){let a=l.gap(x,y,z);for(let k=1;k<=steps&&(k-1)*by/steps<far;k++){const b=l.gap(x-k*X,y-k*Y,z-k*Z);if(b<ARM){far=Math.min(far,(k-1+(a>8?0:Math.max(0,Math.min(1,(a-ARM)/((a-b)||1)))))*by/steps);break}a=b}}
    return far;
  }
  _skin(i){const l=this.under[i],{P}=this.skin,{e}=this;let h=0;for(const k of l)h+=P[3*k]*e[3*i]+P[3*k+1]*e[3*i+1]+P[3*k+2]*e[3*i+2];return h/l.length}
  /**
   * What of the cloth stands above the strap is held down by it, and beside it the folds rise again. The knots of the net themselves
   * are laid under it, five centimetres apart as they are: the cloth runs between its knots, so that nothing of it stands higher,
   * but for its own fine folds. Over the shoulder blade it is the other way round: there the strap lies on the wool and goes up with it.
   */
  _hold(press=true){
    const {net,p,bones,hung,skin,beside,bed}=this;if(!net||!hung)return;
    const up=(this.up??=new Float64Array(NODES)).fill(0),rise=this.rise??=new Float64Array(NODES);
    // How high his skin is under every second node: a hand to the left, half a hand, under it, and to the right.
    // Where nothing of him is found (towards the neck) the cloth keeps a finger over the strap.
    if(skin)for(let i=4;i<NODES-3;i+=2){const M=bones[i].matrix.elements,l=beside[i],b=5*i;for(let k=0;k<5;k++){const j=3*l[k];bed[b+k]=j<0?k===2?-.02:.012:Math.min(k===2?0:.03,(skin.P[j]-p[3*i])*M[8]+(skin.P[j+1]-p[3*i+1])*M[9]+(skin.P[j+2]-p[3*i+2])*M[10])}}
    const {data}=net,was=this.was??=new Float32Array(7*hung.length),close=this.close??=new Uint8Array(hung.length),sleeve=this.sleeve??=this._sleeves();this.threads??=this._threads();let n=0;
    for(let k=0;k<hung.length;k++){
      const o=4*hung[k],x=data[o],y=data[o+1],z=data[o+2];if(y<.6)continue;
      // The node of the strap that is nearest: near the one of the last picture, now and then sought along all of it.
      let i=close[k],d=9;const all=!i||(k+this.sweep)%7===0,from=all?4:Math.max(3,i-3),to=all?NODES-4:Math.min(NODES-4,i+3);
      for(let c=from;c<=to;c++){const a=x-p[3*c],b=y-p[3*c+1],w=z-p[3*c+2],l=a*a+b*b+w*w;if(l<d){d=l;i=c}}close[k]=i;if(d>.06)continue;
      const M=bones[i].matrix.elements,X=x-p[3*i],Y=y-p[3*i+1],Z=z-p[3*i+2];if(Math.abs(X*M[4]+Y*M[5]+Z*M[6])>END)continue;
      const c=X*M[0]+Y*M[1]+Z*M[2],h=X*M[8]+Y*M[9]+Z*M[10],u=Math.max(0,Math.abs(c)-BESIDE);let by=h+DEEP-SHALLOW*ease((this.stand[3*i+1]-1.16)*6)-u*(RISE+12*u); // toward the shoulder it lies closer: from the side one looks along under it
      if(by>.22)continue;
      const lies=Math.abs(c)<.036&&Math.abs(X*M[4]+Y*M[5]+Z*M[6])<.030&&h<.09,set=q=>{if(lies)up[i]=Math.max(up[i],q-KNOT*this._blade(i,M[10])+LIE)};
      // Over the shoulder blade nothing is pressed. Drawn down to the strap, the wool of a hard start slid off the shoulder beside it.
      if(by<=0||!press||this._blade(i,M[10])>.5){set(h);continue}
      if(skin){const s=clamp(c/.05+2,0,3.999),k=Math.floor(s),f=s-k,j=5*(i&~1);by=Math.min(by,h-FLESH-Math.max(.2*Math.abs(c),.45*Math.abs(c)-.006)-bed[j+k]*(1-f)-bed[j+k+1]*f);if(by<=0){set(h);continue}}
      by=this._over(k,x,y,z,M,by);if(by>0&&sleeve[k])by=this._spare(sleeve[k],x,y,z,M,by);if(by<=0){set(h);continue}
      set(h-by+RELIEF); // where it cannot be pressed deeper, its threads stand so far over the net
      data[o]-=by*M[8];data[o+1]-=by*M[9];data[o+2]-=by*M[10];const r=7*n++;was[r]=o;was[r+1]=x;was[r+2]=y;was[r+3]=z;was[r+4]=data[o];was[r+5]=data[o+1];was[r+6]=data[o+2];
    }
    // The strap lies on the wool as the wool lies now: a gust under it lifts both.
    for(let i=4;i<NODES-4;i++){let v=0;for(let q=-2;q<3;q++)v=Math.max(v,Math.min(.07,up[i+q]??0)*(1-Math.abs(q)*.3));rise[i]+=(v-rise[i])*(v>rise[i]?.7:.3)}
    for(let i=4;i<NODES-4;i++){const v=(rise[i-1]+2*rise[i]+rise[i+1])/4,M=bones[i].matrix.elements;if(v>1e-4)for(let q=0;q<3;q++)M[12+q]+=v*M[8+q]}
    this.pressed=n;if(n)net.picture.needsUpdate=true;
  }
  /** A cloth at rest is not solved anew: then it is as it was before the strap lay on it, or it would sink a little more in every picture. */
  _free(){
    const {was,net}=this;if(!was||!net)return;const {data}=net;for(let r=0;r<7*this.pressed;r+=7){const o=was[r];if(data[o]===was[r+4]&&data[o+1]===was[r+5]&&data[o+2]===was[r+6]){data[o]=was[r+1];data[o+1]=was[r+2];data[o+2]=was[r+3]}}this.pressed=0;
  }
  pull(dt,ends,out,much=0){
    // The hand comes a little farther forward when breathing in. Meet
    // the knuckles there, within the slack available over the chest.
    const grip=this.pose.strapGrip??0,lift=this.pose.strapLift??0;
    this.grasp=25+2*lift;
    this.tug=0;
    if(grip){
      const hand=this.pose.hold(this.side>0?'R':'L',_v);
      const forward=clamp((hand.z-.187)*.36,0,.007);
      this.sidePull=clamp(.20-12*(this.side*hand.x+.093),.05,.58);
      const reach=clamp((this.side*hand.x+.100)*.78,0,.025);
      this.tug=grip*(.010+.007*this.pose.strapTake+forward+lift*(.46+.54*lift)*(.020+1.38*reach));
    }
    this.pose.strapGrip=this.pose.strapLift=this.pose.strapTake=0;
    this.lift=much>1&&this.net?.009:0; // the cloth is not pressed there, so it lies a little higher
    const {pose,drape}=this,b=pose.list[pose.at.Spine2],c=pose.list[pose.at[(this.side>0?'R':'L')+'_Clavicle']],n=NODES;if(this.cloth?.parent!==this.ctx.root)return false;this._free();
    // Where it goes over the shoulder it is held by its own hold on the cloth.
    this.anchor.copy(this.shoulder).sub(b.P0).applyQuaternion(_q.copy(b.Q0).invert()).applyQuaternion(b.Q).add(b.P);_v.copy(this.shoulder).sub(c.P0).applyQuaternion(_q.copy(c.Q0).invert()).applyQuaternion(c.Q).add(c.P);this.anchor.lerp(_v,.5);
    this.aside=_a.set(1,0,0).applyQuaternion(_q.copy(b.Q0).invert()).applyQuaternion(b.Q);this.ends=ends;this.out=out;
    // From three metres on, unless he runs, it is pulled in every second picture, far off in every sixth, and between them it goes with his hips and his breast.
    const each=much>1?6:much&&this.calm?2:1;if(each>1&&!this.fresh&&this.last){if(this.skip=(this.skip+1)%each){this._ride(b,ends);this._hold(much<2);this._sink();return true}this.p.set(this.last.p);dt*=each}
    drape.frame();axis(pose);if(this.skin&&(this.fresh||!(this.sweep&1))){this.flesh?.();this.skin.now()}
    if(this.fresh){drape.now();const Q=_r.copy(b.Q).multiply(_q.copy(b.Q0).invert());for(let i=0;i<n;i++){_v.fromArray(this.stand,3*i).sub(b.P0).applyQuaternion(Q).add(b.P);_v.toArray(this.p,3*i)}this.away=1;this.live.fill(0);for(let k=0;k<14;k++){if(!(k%5)){this._near(0,drape.n);for(let i=0;i<n;i++)this._list(i)}this._floors();this._draw(10);this._even()}this.old.set(drape.P);this.fresh=false}
    else{
      const from=this._jolt(b);
      // Far off only half of the points move in one picture.
      if(this.net)this._meshes();else{const step=much>1?2:1,at=this.turn=(this.turn+1)%step;for(let q=at;q<this.many;q+=step)drape.one(this.list[q])}
      // It goes with the cloth under it before it is pulled.
      const {P,old,ride,p}=this;for(let i=1;i<n-1;i++){let x=0,y=0,z=0,m=0;for(let c=3*i;c<3*i+3;c++){const k=ride[c];if(k<0)continue;x+=P[3*k]-old[3*k];y+=P[3*k+1]-old[3*k+1];z+=P[3*k+2]-old[3*k+2];m++}if(m){
        const a=3*i,bx=p[a],by=p[a+1],bz=p[a+2];
        if(from)for(let c=a;c<a+3;c++)p[c]=from[c];
        m=1/m;p[a]+=x*m;p[a+1]+=y*m;p[a+2]+=z*m;
        if(from&&this.drops&&i>=27&&i<=43){
          // During the dip before a leap the fold can lag the shoulder.
          const dx=p[a]-bx,dy=p[a+1]-by,dz=p[a+2]-bz,d2=dx*dx+dy*dy+dz*dz;
          if(d2>.000324){const t=.018/Math.sqrt(d2);p[a]=bx+dx*t;p[a+1]=by+dy*t;p[a+2]=bz+dz*t}
        }
      }}for(let q=0;q<this.many;q++){const k=3*this.list[q];old[k]=P[k];old[k+1]=P[k+1];old[k+2]=P[k+2]}
      this.sweep=(this.sweep+1)%20;if(!this.net){const part=Math.ceil(drape.n/20),from=this.sweep*part;this._near(Math.min(drape.n,from),Math.min(drape.n,from+part))}const by=from?1:this.net?6:5;for(let i=this.sweep%by;i<n;i+=by)this._list(i);
      this.away=1-Math.exp(-28*dt);this._floors();this._draw(8);this._even();this._floors();this._draw(5);this._even();
    }
    this.length=this._length();this.rest+=(this.length-this.rest)*(1-Math.exp(-dt*.22));this._frames();
    if(much){this.last??={p:new Float64Array(3*n),q:[_q.clone(),_q.clone()],at:[new V(),new V()]};this.last.p.set(this.p);[b,pose.list[pose.at.Pelvis]].forEach((o,k)=>{this.last.q[k].copy(o.Q);this.last.at[k].copy(o.P)})}else{this.last=null;this.skip=0}this._hold(much<2);this._sink();
    return true;
  }
  /**
   * When he crouches for a leap he drops by a hand in one picture. Asked at the old place of the strap no thread is near it any more, and it stayed
   * in the air over his shoulder as a hoop: then it goes with his breast and his hips first. → where it was, or null when he moved as usual.
   */
  _jolt(b){
    const {p}=this,c=this.pose.list[this.pose.at.Pelvis],w=this.went??={q:[b.Q.clone(),c.Q.clone()],at:[b.P.clone(),c.P.clone()],from:new Float64Array(p.length),fresh:true};let from=null;
    if(!w.fresh&&(w.at[0].distanceToSquared(b.P)>6e-4||w.at[1].distanceToSquared(c.P)>6e-4)){
      this.drops=w.at[0].y-b.P.y>.03;from=w.from;from.set(p);const Q=_r.copy(b.Q).multiply(_q.copy(w.q[0]).invert()),S=_s.copy(c.Q).multiply(_q.copy(w.q[1]).invert()),span=(w.at[0].y-w.at[1].y)||1;
      for(let i=1;i<NODES-1;i++){_v.fromArray(p,3*i);const up=ease((_v.y-w.at[1].y)/span);_e.copy(_v).sub(w.at[0]).applyQuaternion(Q).add(b.P);_c.copy(_v).sub(w.at[1]).applyQuaternion(S).add(c.P);_c.lerp(_e,up).toArray(p,3*i)}
    }
    w.q[0].copy(b.Q);w.q[1].copy(c.Q);w.at[0].copy(b.P);w.at[1].copy(c.P);w.fresh=false;return from;
  }
  /** Where the bones have carried it since it was last pulled. */
  _ride(b,ends){
    const {last,p}=this,n=NODES,c=this.pose.list[this.pose.at.Pelvis];_r.copy(b.Q).multiply(_q.copy(last.q[0]).invert());const s=_s.copy(c.Q).multiply(_q.copy(last.q[1]).invert());
    for(let i=0;i<n;i++){_v.fromArray(last.p,3*i);const up=ease((_v.y-last.at[1].y)/((last.at[0].y-last.at[1].y)||1));_e.copy(_v).sub(last.at[0]).applyQuaternion(_r).add(b.P);_c.copy(_v).sub(last.at[1]).applyQuaternion(s).add(c.P);_c.lerp(_e,up).toArray(p,3*i)}
    for(const [k,o] of [[0,0],[1,n-1]]){_f.copy(ends[k]).sub(_v.fromArray(p,3*o));for(let q=0;q<9;q++){const i=k?n-1-q:q,w=1-ease(q/9);p[3*i]+=_f.x*w;p[3*i+1]+=_f.y*w;p[3*i+2]+=_f.z*w}}
    this._frames();
  }
  /** Which points of the cloth come into question under each node. */
  _lists(far){const {p,P,count}=this;this.lists=Array.from({length:NODES},(_,i)=>{const l=[];for(let k=0;k<count;k++){const x=P[3*k]-p[3*i],y=P[3*k+1]-p[3*i+1],z=P[3*k+2]-p[3*i+2];if(x*x+y*y+z*z<far*far)l.push(k)}return Uint16Array.from(l)})}
  _list(i){const {p,e,P,list,many}=this,l=[],x=p[3*i],y=p[3*i+1],z=p[3*i+2],u=e[3*i],v=e[3*i+1],w=e[3*i+2];for(let q=0;q<many;q++){const k=list[q],a=P[3*k]-x,b=P[3*k+1]-y,c=P[3*k+2]-z,h=a*u+b*v+c*w;if(a*a+b*b+c*c-(h>0?.86*h*h:0)<.0024)l.push(k)}this.lists[i]=l}
  /** The cloth under each node as a small plane: how high along the way out, and its slope across the strap. */
  _floors(){
    const {p,e,f,tilt,P,lists,ride,near:last}=this,n=NODES,first=!last;
    for(let i=0;i<n;i++){
      const a=Math.max(0,i-1),b=Math.min(n-1,i+1),x=p[3*i],y=p[3*i+1],z=p[3*i+2];_t.set(p[3*b]-p[3*a],p[3*b+1]-p[3*a+1],p[3*b+2]-p[3*a+2]).normalize();
      outward(x,y,z,_e);_e.addScaledVector(_t,-_e.dot(_t)).normalize();_c.crossVectors(_t,_e);
      const ex=_e.x,ey=_e.y,ez=_e.z,cx=_c.x,cy=_c.y,cz=_c.z,l=lists[i];let sw=0,sb=0,sbb=0,sh=0,sbh=0,m=0,d0=9,d1=9,d2=9,k0=-1,k1=-1,k2=-1;
      for(let q=0;q<l.length;q++){const k=l[q],X=P[3*k]-x,Y=P[3*k+1]-y,Z=P[3*k+2]-z,h=X*ex+Y*ey+Z*ez,lat=X*X+Y*Y+Z*Z-h*h;if(lat>.00075||h<-.075||h>.125)continue;const c=X*cx+Y*cy+Z*cz,w=1-lat/.00078;sw+=w;sb+=w*c;sbb+=w*c*c;sh+=w*h;sbh+=w*c*h;_h[m]=h;_b[m]=c;_w[m++]=lat;
        if(lat<d0){d2=d1;k2=k1;d1=d0;k1=k0;d0=lat;k0=k}else if(lat<d1){d2=d1;k2=k1;d1=lat;k1=k}else if(lat<d2){d2=lat;k2=k}}
      ride[3*i]=k0;ride[3*i+1]=k1;ride[3*i+2]=k2;e[3*i]=ex;e[3*i+1]=ey;e[3*i+2]=ez;
      if(m<3){f[i]=NaN;continue}
      const var_=sbb-sb*sb/sw,s=clamp(var_>1e-5?(sbh-sb*sh/sw)/(var_+4e-5):0,-.9,.9);tilt[i]+=(s-tilt[i])*(first?1:.35);
      let top=-9;for(let q=0;q<m;q++)top=Math.max(top,_h[q]-tilt[i]*clamp(_b[q],-.0145,.0145)-_w[q]*9-Math.max(0,Math.abs(_b[q])-.0145)*1.2);
      f[i]=x*ex+y*ey+z*ez+top+LIE;
      if(this.skin&&this.over[i]===this.over[i])f[i]=Math.min(f[i],this._skin(i)+this.over[i]+GUST+(BLOWN-GUST)*this._blade(i,ez)); // before him it holds the wool down, over the shoulder blade it goes up with it, over the waist hardly
    }
    this.near=true;
    // A tight strap does not go down into every fold nor up over it: the folds give way (_hold).
    if(this.skin){const g=_g;for(let i=0;i<n;i++)g[i]=f[i]===f[i]?f[i]-p[3*i]*e[3*i]-p[3*i+1]*e[3*i+1]-p[3*i+2]*e[3*i+2]:NaN;for(let i=2;i<n-2;i++){let v=0,w=0;for(let k=-2;k<=2;k++){const h=g[i+k];if(h===h){const b=3-Math.abs(k);v+=b*h;w+=b}}if(w&&g[i]===g[i])f[i]+=v/w-g[i]}}
    // No single thread decides how it lies.
    const {tilt:s}=this;for(let k=0;k<2;k++){let was=s[0];for(let i=1;i<n-1;i++){const v=s[i];s[i]=(was+2*v+s[i+1])/4;was=v}}
  }
  /** Pulled between its ends, over the cloth. */
  _draw(times){
    const {p,e,f,ends,top,anchor}=this,n=NODES,ax=this.aside?.x??1,ay=this.aside?.y??0,az=this.aside?.z??0;ends[0].toArray(p,0);ends[1].toArray(p,3*n-3);
    // Shoulder and rings lie in one plane, and what is pulled comes back to it.
    _a2.copy(ends[0]).sub(anchor);_f.copy(ends[1]).sub(anchor).cross(_a2).normalize();const px=_f.x,py=_f.y,pz=_f.z,pd=anchor.dot(_f);
    // Behind it does so down to the bag, in front only over the breast: from there it takes the short way to its ring.
    for(let k=0;k<times;k++){
      const back=k&1;
      for(let q=1;q<n-1;q++){
        const i=back?n-1-q:q,o=3*i,free=ease((Math.min(i,n-1-i)-3)/5);let x=p[o]+.92*((p[o-3]+p[o+3])/2-p[o]),y=p[o+1]+.92*((p[o-2]+p[o+4])/2-p[o+1]),z=p[o+2]+.92*((p[o-1]+p[o+5])/2-p[o+2]);
        const off=.16*(i<top?ease((i-14)/12):ease((n-3-i)/8))*(px*x+py*y+pz*z-pd);x-=px*off;y-=py*off;z-=pz*off;const hold=Math.max(0,1-Math.abs(i-top)/4);if(hold){const d=((anchor.x-x)*ax+(anchor.y-y)*ay+(anchor.z-z)*az)*hold;x+=ax*d;y+=ay*d;z+=az*d}
        if(f[i]===f[i]){const gap=x*e[o]+y*e[o+1]+z*e[o+2]-f[i],by=gap<0?Math.min(.014,-gap):-.45*free*Math.max(0,gap-HUG);x+=e[o]*by;y+=e[o+1]*by;z+=e[o+2]*by}
        p[o]=x;p[o+1]=y;p[o+2]=z;
      }
    }
  }
  /** Its joints are evenly far from each other again: hide does not run together. */
  _even(){
    const {p}=this,n=NODES,w=_p.subarray(0,3*n);w.set(p);let all=0;_g[0]=0;
    // A corner that one picture has thrown up goes first.
    for(let i=1;i<n-1;i++){const o=3*i,ax=w[o]-w[o-3],ay=w[o+1]-w[o-2],az=w[o+2]-w[o-1],bx=w[o+3]-w[o],by=w[o+4]-w[o+1],bz=w[o+5]-w[o+2],c=(ax*bx+ay*by+az*bz)/(Math.sqrt((ax*ax+ay*ay+az*az)*(bx*bx+by*by+bz*bz))||1);if(c<.92){const k=c<.75?1:.5;for(let q=o;q<o+3;q++)w[q]+=((w[q-3]+w[q+3])/2-w[q])*k}}
    for(let i=1;i<n;i++){all+=Math.hypot(w[3*i]-w[3*i-3],w[3*i+1]-w[3*i-2],w[3*i+2]-w[3*i-1]);_g[i]=all}
    for(let i=1,k=1;i<n-1;i++){const at=all*i/(n-1);while(k<n-1&&_g[k]<at)k++;const t=(at-_g[k-1])/((_g[k]-_g[k-1])||1),a=3*k-3;for(let q=0;q<3;q++)p[3*i+q]=w[a+q]+(w[a+3+q]-w[a+q])*t}
  }
  _length(){const {p}=this;let l=0;for(let i=1;i<NODES;i++)l+=Math.hypot(p[3*i]-p[3*i-3],p[3*i+1]-p[3*i-2],p[3*i+2]-p[3*i-1]);return l}
  // Pull only until the strip meets a curled finger. The leather is
  // 27.5 mm wide and 3 mm thick. Sample the face between neighbouring
  // bones along the shoulder, letting both ends remain on the tunic.
  _limitPull(){
    const {pose,bones,grasp}=this,side=this.side>0?'R':'L';
    const {places}=pose[side+'hand'],wrist=pose.list[pose.at[side+'_Hand']];
    _q.copy(wrist.Q0).invert().premultiply(wrist.Q);
    const dx=-this.side*this.sidePull,dy=.42,len2=dx*dx+dy*dy+1;
    let pull=this.tug;
    for(let f=45;f<60;f+=3){
      _v.fromArray(places,f).applyQuaternion(_q).add(wrist.P);
      // As the hand turns up the strip meets the end of the pad,
      // not the fuller side. Approach gently before taking weight.
      const radius=f===45?.009:.0136-.0029*ease((grasp-26.55)/.45);
      for(let i=20;i<33;i++){
        const a=bones[i].matrix.elements,b=bones[i+1].matrix.elements;
        if(Math.abs(_v.y-a[13])>.072)continue;
        for(let j=0;j<5;j++){
          const u=j/5,fall=ease(1-Math.abs(i+u-grasp)/9);
          for(let r=-3;r<=3;r++){
            const x=r*(WIDE-.001)/6;
            const X=_v.x-a[12]-u*(b[12]-a[12])-a[0]*x;
            const Y=_v.y-a[13]-u*(b[13]-a[13])-a[1]*x;
            const Z=_v.z-a[14]-u*(b[14]-a[14])-a[2]*x-.0017;
            // Distance along the pull to first contact with the pad.
            const d=X*dx+Y*dy+Z;
            const det=d*d-len2*(X*X+Y*Y+Z*Z-radius*radius);
            if(d>0&&det>0)pull=Math.min(pull,(d-Math.sqrt(det))/(len2*fall));
          }
        }
      }
    }
    this.tug=Math.max(0,pull);
  }
  /** Each bone: x across the strap, y along it, z away from him. */
  _frames(){
    const {p,e,tilt,bones,across,along,out}=this,n=NODES;
    for(let i=0;i<n;i++){
      const a=Math.max(0,i-1),b=Math.min(n-1,i+1);_t.set(p[3*b]-p[3*a],p[3*b+1]-p[3*a+1],p[3*b+2]-p[3*a+2]).normalize();
      _e.fromArray(e,3*i);_e.addScaledVector(_t,-_e.dot(_t)).normalize();_c.crossVectors(_t,_e).addScaledVector(_e,tilt[i]).normalize();
      // At the bag it lies as the bag lies.
      const own=ease(Math.min(i,n-1-i)/7);if(own<1){const o_=out[i<n/2?0:1];_o.copy(o_).addScaledVector(_t,-o_.dot(_t)).normalize();_f.crossVectors(_t,_o);_c.lerp(_f,1-own).normalize()}
      _c.toArray(across,3*i);_t.toArray(along,3*i);
    }
    for(let i=0;i<n;i++){
      const a=3*Math.max(0,i-1),b=3*Math.min(n-1,i+1),o=3*i;_t.fromArray(along,o);_c.set(across[a]+2*across[o]+across[b],across[a+1]+2*across[o+1]+across[b+1],across[a+2]+2*across[o+2]+across[b+2]);_c.addScaledVector(_t,-_c.dot(_t)).normalize();_e.crossVectors(_c,_t);
      const M=bones[i].matrix.elements;M[0]=_c.x;M[1]=_c.y;M[2]=_c.z;M[4]=_t.x;M[5]=_t.y;M[6]=_t.z;M[8]=_e.x;M[9]=_e.y;M[10]=_e.z;M[12]=p[o];M[13]=p[o+1];M[14]=p[o+2];
    }
    // Lift the leather between the bag and the clavicle. Let the pull
    // die away along the band, leaving both rings and the shoulder fixed.
    if(this.tug)this._limitPull();
    if(this.tug)for(let i=16;i<=36;i++){
      const M=bones[i].matrix.elements,h=this.tug*ease(1-Math.abs(i-this.grasp)/9);
      M[12]-=this.side*this.sidePull*h;M[13]+=.42*h;M[14]+=h;
    }
    // From one turn of the shoulder to the next the skin of a bone reaches a little beyond the curve: taken back by half of that.
    if(this.lift)for(let i=8;i<n-8;i++){const M=bones[i].matrix.elements;for(let q=0;q<3;q++)M[12+q]+=this.lift*M[8+q]}
    for(let i=1;i<n-1;i++){const o=3*i,M=bones[i].matrix.elements;if(!(this.f[i]===this.f[i]))continue;const s=((p[o-3]+p[o+3])/2-p[o])*M[8]+((p[o-2]+p[o+4])/2-p[o+1])*M[9]+((p[o-1]+p[o+5])/2-p[o+2])*M[10];if(s<0){M[12]+=.30*s*M[8];M[13]+=.30*s*M[9];M[14]+=.30*s*M[10]}}
    for(const b of bones)b.matrixWorldNeedsUpdate=true;
  }
  /** What of the strap lies under a mantle, as it lies now and not as he is about to wear it, is drawn DEEPER in him than it is: it is drawn nearer than any cloth, and
   *  would stand in the wool wherever that lies close. Whether a node lies under it the threads of his tunic say that it lies on. */
  _sink(){
    const s=this.cloth.userData.solver,{sunk,ride,bones}=this,n=NODES;if(!s||!this.net||!(s.over||s.veiled)){if(this.deep){sunk.fill(0);this.felt?.fill(0);this.deep=false}return}this.deep=true;
    const at=this.knob??=(()=>{const {wide}=this.net,to=new Map(),{direct}=s.g;for(let q=0;q<direct.length;q+=2)to.set(direct[q],direct[q+1]);return Int32Array.from(this.drape.ids,i=>to.get((Math.round(this.net.at[4*i+1]/512)+1)*wide+Math.round(this.net.at[4*i]/512)+1)??-1)})(),c=_g;
    for(let i=0;i<n;i++){let v=2;for(let q=3*i;q<3*i+3;q++){const k=ride[q]<0?-1:at[ride[q]];if(k>=0)v=Math.min(v,s.cover[k])}c[i]=v}
    // Off the cloth, on the way to its rings, it is as the last place on it.
    if(c[n>>1]>1)c[n>>1]=0;for(let i=n>>1;i<n;i++)if(c[i]>1)c[i]=c[i-1];for(let i=n>>1;i>=0;i--)if(c[i]>1)c[i]=c[i+1];
    // Let brief ripples pass over the strap. Release it within ten ticks
    // so it shows again as soon as the edge of the mantle lifts.
    const f=this.felt??=new Float32Array(n);for(let i=0;i<n;i++)c[i]=f[i]=Math.max(c[i],f[i]-.10);
    for(let i=0;i<n;i++){const d=sunk[i]=DEEPER*ease(1.25*(c[i]+Math.min(c[Math.max(0,i-1)],c[Math.min(n-1,i+1)]))-.6),M=bones[i].matrix.elements;M[12]-=d*M[8];M[13]-=d*M[9];M[14]-=d*M[10]}
  }
  at(k,p,along,out){const M=this.bones[k].matrix.elements;const d=this.sunk[k];p?.set(M[12]+d*M[8],M[13]+d*M[9],M[14]+d*M[10]);along?.set(M[4],M[5],M[6]);out?.set(M[8],M[9],M[10]);return p}
  detail(n){level(this.mesh.geometry,Math.min(n,2))}
  dispose(){this.skeleton.dispose();for(const b of [...this.bones,...this.slings])b.removeFromParent()}
}
/** Between two bones a point goes over from the one to the other without a corner. */
const hangs=y=>{const s=clamp(y/STEP,0,NODES-1-1e-6),i=Math.floor(s),f=s-i,w=f*f*(3-2*f);return y<.030?[[0,1]]:y>LONG-.030?[[NODES-1,1]]:[[i,1-w],[i+1,w]]};
/** The band itself: from inside at the front, round the ring, over him, round the other ring and back inside. */
function band(slings){
  const G=new Leather(new Shell(),()=>[[0,1]]),TH=.0030,TUBE=.0021,top=2*RING,zi=.0014,zo=.0050,zc=(zi+zo)/2,r=(zo-zi)/2,row=[],hide=new T.Color(0x5f3a20),flesh=new T.Color(0x6b4a30);
  // Its middle line from the one end to the other, in y and z.
  const end=s=>s?LONG:0,Y=(s,y)=>s?LONG-y:y,line=[];
  const half=s=>{const l=[];for(const y of [.118,.108,.097,.086,.076,.066,.056])l.push([y,zi]);l.push([.047,zi-.0002],[.040,zc-r*1.12]);for(const a of [-60,-25,10,45,75])l.push([top-(r+.0004)*Math.cos(a*Math.PI/180),zc+(r+.0004)*Math.sin(a*Math.PI/180)]);l.push([.040,zc+r*1.15],[.047,zo+.0002],[.056,zo],[.066,zo],[.076,zo],[.086,zo],[.097,zo],[.108,zo-.0006],[.118,zo-.0022],[.128,zi+.0003],[.138,zi]);return l};
  const a=half(0),b=half(1).reverse();for(const [y,z] of a)line.push([y,z]);const m=Math.round((LONG-2*.150)/.0116);for(let i=0;i<=m;i++)line.push([.150+(LONG-.300)*i/m,zi]);for(const [y,z] of b)line.push([Y(1,y),z]);void end;
  // [across, height, normal across, normal up]
  const cut=(h,t)=>[[-h+.0006,-t/2,-.8,-.6],[-h,0,-1,0],[-h+.0010,t*.46,-.5,.86],[-h*.5,t*.55,-.1,1],[0,t*.60,0,1],[h*.5,t*.55,.1,1],[h-.0010,t*.46,.5,.86],[h,0,1,0],[h-.0006,-t/2,.8,-.6]],grid=[],back=[];let run=0;
  line.forEach(([y,z],i)=>{
    const p=line[Math.max(0,i-1)],q=line[Math.min(line.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,ny=-(q[1]-p[1])/l,nz=(q[0]-p[0])/l;if(i)run+=Math.hypot(y-p[0],z-p[1]);
    // On the way in at the front the face looks to him: what is turned back shows its flesh side to the other layer.
    const h=(WIDE-.0010*Math.max(0,Math.sin(run*41+1))*Math.sin(run*97))/2*(i===0||i===line.length-1?.86:1)*(1-.16*(1-ease((Math.min(y,LONG-y)-.036)/.022))),w=hangs(y),inner=i<14||i>line.length-15,wave=.0004*Math.sin(run*53)*Math.sin(run*17);
    const at=(x,up,nx,nu)=>({p:new V(x,y+ny*up,z+nz*up+wave),n:new V(nx,ny*nu,nz*nu).normalize(),weights:w,u:run,v:x,half:h});
    grid.push(cut(h,TH).map(([x,up,nx,nu])=>({...at(x,up,nx,nu),colour:hide,edge:x/h,dust:.09+.07*Math.sin(run*23)**2,shade:nu<0?.5:inner?.7:Math.abs(nx)>.9?.8:1,stitch:1})));
    back.push([-h+.0006,0,h-.0006].map(x=>({...at(x,-TH/2-.0001,0,-1),colour:flesh,edge:0,half:.03,dust:.3,shade:.42})));row.push(run);
  });
  G.sheet(grid,{levels:[[1,1],[2,2],[4,4]]});G.sheet(back,{levels:[[1,1],[2,2],null]});
  for(const s of [0,1]){
    const W=[[s?NODES-1:0,1]],o=(x,y,z)=>new V(x,Y(s,y),z);
    for(const [L,x,y] of [[0,7,30],[1,5,16],[2,3,9]])G.solid(new T.TorusGeometry(RING,TUBE,x,y),new T.Matrix4().makeTranslation(0,Y(s,RING),zc),{colour:0x9a7434,weights:W,metal:true,least:L,most:L});
    // Sewn through both layers in two rows, and a rivet between them.
    for(const y of [.0475,.1000]){const w=hangs(Y(s,y));for(let k=-3;k<=3;k++)G.thong([o(k*.0034-.0011,y,zo+TH*.52),o(k*.0034,y,zo+TH*.75),o(k*.0034+.0011,y,zo+TH*.52)],{wide:.0010,thick:.0009,colour:0x9b7a52,weights:w,n:4,sides:5,levels:1})}
    G.solid(new T.SphereGeometry(.0042,10,5,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.55),new T.Matrix4().setPosition(o(0,.074,zo+TH*.5)),{colour:0x8a6a34,weights:hangs(Y(s,.074)),metal:true,most:1});
  }
  // In front a thong goes twice round it, where he makes it longer or shorter, and is tied.
  const h=WIDE/2+.0012,w=hangs(.150),c={colour:0x4c2c18,weights:w,normal:new V(0,1,0),levels:2};
  for(const [y,d] of [[.1475,.0014],[.1525,-.0012]])G.thong([[-h,.0018],[-h*.6,.0046],[0,.0050],[h*.6,.0046],[h,.0018],[h*.6,-.0004],[0,-.0004],[-h*.6,-.0004],[-h,.0018]].map(([x,z],i)=>new V(x,y+d*Math.sin(i),z)),{...c,wide:.0024,thick:.0040,n:24});
  G.solid(new T.SphereGeometry(1,8,6).scale(.0048,.0044,.0032),new T.Matrix4().setPosition(.004,.150,.0068),{colour:0x4c2c18,weights:w,most:1});
  G.thong([[.004,.149,.0070],[.008,.139,.0080],[.010,.124,.0062],[.009,.113,.0075]].map(q=>new V(...q)),{...c,normal:new V(0,0,1),wide:.0036,thick:.0018,n:10});
  G.thong([[.003,.149,.0070],[-.003,.141,.0084],[-.004,.128,.0066]].map(q=>new V(...q)),{...c,normal:new V(0,0,1),wide:.0036,thick:.0018,n:8});
  // Two loops of flat hide, sewn on at both feet: 16 mm along the staff (y), its middle LOOP off the ground (z). Empty they are pressed flat.
  if(slings)for(const k of [0,1]){
    const W=[[NODES+k,1]],r=.0146,c=[];for(const x of [-.0270,-.0205])c.push(new V(x,0,.0012));c.push(new V(-.0148,0,.0044));for(let a=-28;a<=208;a+=29.5){const w=a*Math.PI/180;c.push(new V(-r*Math.cos(w),0,LOOP+r*Math.sin(w)))}c.push(new V(.0148,0,.0044));for(const x of [.0205,.0270])c.push(new V(x,0,.0012));
    G.thong(c,{wide:.0165,thick:.0026,colour:0x4a2a17,weights:W,normal:new V(0,0,1),n:40,sides:8,levels:3,dust:.08});
    for(const x of [-.0232,.0232])for(const y of [-.0048,0,.0048])G.thong([new V(x-.0014,y,.0024),new V(x,y,.0031),new V(x+.0014,y,.0024)],{wide:.0010,thick:.0009,colour:0x9b7a52,weights:W,n:4,sides:5,levels:1});
  }
  return G.done();
}
/** The dark on the cloth on both sides of it. */
function beside(){
  const P=[],C=[],J=[],W=[],I=[],n=88,rows=[[-.0030,.85],[.0004,.78],[.0062,.32],[.0150,0]];
  for(const s of [-1,1])for(let i=0;i<=n;i++){const y=.16+(LONG-.32)*i/n,dark=ease((i+.0)/7)*ease((n-i)/7),w=hangs(y);rows.forEach(([far,alpha],k)=>{
    P.push(s*(WIDE/2+far),y,.0002);C.push(0,0,0,alpha*dark);for(let q=0;q<4;q++){J.push(w[q]?.[0]??0);W.push(w[q]?.[1]??0)}
    if(i<n&&k<3){const q=P.length/3-1,r=q+4;s>0?I.push(q,q+1,r,q+1,r+1,r):I.push(q,r,q+1,q+1,r,r+1)}})}
  const g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setAttribute('skinIndex',new T.Uint8BufferAttribute(J,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));return g;
}
const _g=new Float64Array(NODES),_p=new Float64Array(3*NODES);
function spline(t,o,k){const a=1-t;o[k]=a*a*a/6;o[k+1]=(3*t*t*t-6*t*t+4)/6;o[k+2]=(3*a*a*a-6*a*a+4)/6;o[k+3]=t*t*t/6}
const _v=new V(),_o=new V(),_e=new V(),_c=new V(),_t=new V(),_f=new V(),_a=new V(),_a2=new V(),_q=new T.Quaternion(),_r=new T.Quaternion(),_s=new T.Quaternion(),_m=new T.Matrix4(),_n=new T.Matrix4(),_one=new V(1,1,1),_h=new Float64Array(700),_b=new Float64Array(700),_w=new Float64Array(700);
