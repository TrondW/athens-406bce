// A garment as it comes from the loom (pipeline/cloth: hero_drape.py hangs it, hero_fit.py takes it apart): a coarse net
// that hero-cloth-solver.js moves, and a fine cloth of thirty thousand points that hangs on the net.
//
//   garment(name) → promise of the numbers            assets/dress/hero-NAME.bin
//   new Cloth(garment)                                 geometry, the picture of the net, the texts for the shader
//     .geometry   four copies, coarser each time, in one set of points: detail(0|1|2), the last for his shadow
//     .write(net)     the net of this picture (ClothSolver.picture()) goes to the graphics card
//     .points(out?)   where the fine points are now, reckoned here: for tests and tools, never in play
//     .graft(vertices)  more points (a belt) that ride on the same net
//
// The net are control points of a cubic B-spline surface along the threads. The vertex shader works that surface out for
// each fine point, with its two directions, and puts the point where it lies beside the surface: so every fold of the
// real drape rides on the moving net, turns with it, and standing still the cloth is the drape to the millimetre.
import * as T from 'three';
import {at as addressOf} from '../core/address.js';
import {columns} from './hero-cloth-solver.js';
const files=new Map();
export function garment(name){
  let p=files.get(name);if(!p)files.set(name,p=read(name).catch(e=>{files.delete(name);throw e}));return p;
}
async function read(name){
  const r=await fetch(addressOf(`/assets/dress/hero-${name}.bin`));if(!r.ok)throw Error(`No cloth ${name}: ${r.status}`);return unpack(await r.arrayBuffer());
}
const KINDS={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array};
export function unpack(buffer){
  const n=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),g={...head};delete g.arrays;
  // way.name: the same cloth worn another way (hero-mantle.js).
  for(const [k,[at,size,type]] of Object.entries(head.arrays)){const a=new KINDS[type](buffer,4+n+at,size),d=k.indexOf('.');if(d<0)g[k]=a;else g.ways[k.slice(0,d)][k.slice(d+1)]=a}
  return finish(g);
}
function finish(g){
  g.rest=g.net;g.controls=g.count;const ways=Object.values(g.ways??{});for(const w of ways)w.rest=w.net;g.used=[...new Set([g,...ways].flatMap(q=>[...q.joints].filter((_,i)=>q.weights[i]>0)))];
  // Neighbours along the threads, for the air: left, right, down, up; itself where the cloth ends.
  const cell=new Map();for(let i=0;i<g.direct.length;i+=2)cell.set(g.direct[i],g.direct[i+1]);
  g.around=new Uint16Array(4*g.controls);const seen=new Uint8Array(g.controls),w=g.wide;
  for(const s of g.sheets)for(let r=0;r<s.rows;r++)for(let c=0;c<s.cols;c++){
    const at=(s.row+r+1)*w+c+1,i=cell.get(at);if(seen[i])continue;seen[i]=1;[at-1,at+1,at-w,at+w].forEach((q,k)=>g.around[4*i+k]=cell.get(q)??i);
  }
  // Where the joints stand now since rest, four columns each, into the memory of the solver. pose: hero-pose.js; g.root: him,
  // for the joints between joints that only his skin has.
  let from=null,fill=null;g.matrices=(pose,out)=>{if(from!==pose){from=pose;fill=columns(g.bones,g.used,pose,g.root)}return fill(out)};
  const m9=new Float64Array(12);
  g.limb=(l,pose)=>{const b=l.joint??=pose.list[pose.at[l.name]];since(b,m9);l.set(m9,b.P.x,b.P.y,b.P.z,b.P0.x,b.P0.y,b.P0.z)};
  return g;
}
// Turning since rest, Q·Q0⁻¹, by rows.
function since(b,out){
  const a=b.Q,c=b.Q0,cx=-c.x,cy=-c.y,cz=-c.z,cw=c.w,x=a.w*cx+a.x*cw+a.y*cz-a.z*cy,y=a.w*cy-a.x*cz+a.y*cw+a.z*cx,z=a.w*cz+a.x*cy-a.y*cx+a.z*cw,w=a.w*cw-a.x*cx-a.y*cy-a.z*cz;
  const xx=2*x*x,yy=2*y*y,zz=2*z*z,xy=2*x*y,xz=2*x*z,yz=2*y*z,wx=2*w*x,wy=2*w*y,wz=2*w*z;
  out[0]=1-yy-zz;out[1]=xy-wz;out[2]=xz+wy;out[3]=xy+wz;out[4]=1-xx-zz;out[5]=yz-wx;out[6]=xz-wy;out[7]=yz+wx;out[8]=1-xx-yy;
}

/** Triangles of the woven sheets: every k-th thread, the stops always kept. */
function sheetIndex(g,k){
  const [R,C]=g.grid,pick=(n,stops)=>[...new Set([...Array.from({length:Math.ceil((n-1)/k)},(_,i)=>i*k),n-1,...stops])].sort((a,b)=>a-b),rs=pick(R,g.stops[0]),cs=pick(C,g.stops[1]),out=[];
  g.sheets.forEach((s,q)=>{const o=q*R*C;for(let i=1;i<rs.length;i++)for(let j=1;j<cs.length;j++){
    const a=rs[i-1]*C+cs[j-1]+o,b=rs[i-1]*C+cs[j]+o,c=rs[i]*C+cs[j-1]+o,d=rs[i]*C+cs[j]+o,turn=(i+j)&1;
    // The diagonals change about, so that no slant of theirs shows.
    if(turn)s.flip?out.push(a,c,b,b,c,d):out.push(a,b,c,b,d,c);else s.flip?out.push(a,d,b,a,c,d):out.push(a,b,d,a,d,c);
  }});return out;
}

// Under another cloth the folds lie flatter, by so much.
const FLAT='.78';
export const NET=/* glsl */`
  uniform highp sampler2D uNet;uniform float uScale,uLoom;
  attribute vec4 aThread,aDetail;
  #ifdef HERO_WAYS
    // Two ways of wearing it, and how far he is from the one to the other.
    attribute vec4 aDetailB,aNormalB;uniform float uTurn;
    #define NET_DETAIL mix(aDetailB.xyz,aDetail.xyz,uTurn)
    #define NET_NORMAL mix(aNormalB.xyz,normal,uTurn)
  #else
    #define NET_DETAIL aDetail.xyz
    #define NET_NORMAL normal
  #endif
  varying vec2 vLoom;varying vec4 vLie; // vLie: open sky outside, inside, 1 on the back sheet, 1 in the hem
  varying vec3 vWarp;varying float vHid; // 2: under another cloth on all sides
  vec3 netAt,netU,netV,netN,netB;float netUnder,netOver; // how far another cloth lies over this place, or this one over others
  void net(){
    vec2 k=aThread.xy/512.;ivec2 i=ivec2(floor(k));vec2 t=k-vec2(i),a=1.-t,t2=t*t,a2=a*a;
    vec4 bx=vec4(a2.x*a.x,3.*t2.x*t.x-6.*t2.x+4.,3.*a2.x*a.x-6.*a2.x+4.,t2.x*t.x)/6.,by=vec4(a2.y*a.y,3.*t2.y*t.y-6.*t2.y+4.,3.*a2.y*a.y-6.*a2.y+4.,t2.y*t.y)/6.;
    vec4 dx=vec4(-a2.x,3.*t2.x-4.*t.x,4.*a.x-3.*a2.x,t2.x)*.5,dy=vec4(-a2.y,3.*t2.y-4.*t.y,4.*a.y-3.*a2.y,t2.y)*.5;
    vec4 P=vec4(0.);vec3 U=vec3(0.),V=vec3(0.);
    for(int r=0;r<4;r++){
      vec4 p0=texelFetch(uNet,i+ivec2(0,r),0),p1=texelFetch(uNet,i+ivec2(1,r),0),p2=texelFetch(uNet,i+ivec2(2,r),0),p3=texelFetch(uNet,i+ivec2(3,r),0);
      vec4 p=p0*bx.x+p1*bx.y+p2*bx.z+p3*bx.w;P+=p*by[r];V+=p.xyz*dy[r];U+=(p0.xyz*dx.x+p1.xyz*dx.y+p2.xyz*dx.z+p3.xyz*dx.w)*by[r];
    }
    float w=aDetail.w,side=mod(w,2.);
    netU=normalize(U);netN=normalize(cross(U,V))*(1.-2.*side);netB=cross(normalize(cross(U,V)),netU);
    vHid=P.w;netUnder=clamp(P.w,0.,1.);netOver=clamp(-P.w,0.,1.);vec3 d=NET_DETAIL*uScale*(1.-${FLAT}*min(1.,2.*netUnder));netAt=P.xyz+netU*d.x+netB*d.y+netN*d.z;
    vLoom=aThread.zw/uLoom;float rest=floor(w/4.);vLie=vec4(mod(rest,128.)/127.,floor(rest/128.)/63.,side,mod(floor(w/2.),2.));
    #ifdef HERO_WAYS
      float o_=floor(aDetailB.w/4.);vLie.xy=mix(vec2(mod(o_,128.)/127.,floor(o_/128.)/63.),vLie.xy,uTurn);
    #endif
  }`;

export class Cloth{
  constructor(g){
    this.g=g;const n=this.count=g.at.length/4;
    this.net=new Float32Array(4*g.wide*g.high);this.picture=new T.DataTexture(this.net,g.wide,g.high,T.RGBAFormat,T.FloatType);this.picture.minFilter=this.picture.magFilter=T.NearestFilter;this.picture.generateMipmaps=false;
    this.uniforms={uNet:{value:this.picture},uScale:{value:g.scale/32767},uLoom:{value:g.loom??32000},uHands:{value:[new T.Vector4(0,-9,0,0),new T.Vector4(0,-9,0,0)]}};this.hang(g.rest);
    const G=this.geometry=new T.BufferGeometry();G.setAttribute('aThread',new T.BufferAttribute(g.at,4));G.setAttribute('aDetail',new T.BufferAttribute(g.detail,4));G.setAttribute('normal',new T.BufferAttribute(g.normal,4,true));
    this.ways=null;if(g.ways&&Object.keys(g.ways).length){this.uniforms.uTurn={value:1};this.ways=new Map([['',g],...Object.entries(g.ways)].map(([k,w])=>[k,[k?new T.BufferAttribute(w.detail,4):G.attributes.aDetail,k?new T.BufferAttribute(w.normal,4,true):G.attributes.normal]]));this.wear('','')}
    G.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),1.5);G.boundingBox=new T.Box3(new T.Vector3(-1.1,-.1,-1.1),new T.Vector3(1.1,1.75,1.1));
  }
  /** The heavier half, a step at a time. */
  async finish(breath=async()=>{}){
    const g=this.g,rim=g.rim;this.rims=[rim,rim,null];this.index=[];
    for(const k of [1,2,4,3]){const list=sheetIndex(g,k);this.index.push(new Uint32Array(list.length+(k<3?rim.length:0)));this.index.at(-1).set(list);if(k<3)this.index.at(-1).set(rim,list.length);await breath()}
    const n=this.count,p=new Float32Array(3*n);for(let a=0;a<n;a+=8000){this.points(p,a,Math.min(n,a+8000));await breath()}
    this.geometry.setAttribute('position',new T.BufferAttribute(p,3));this.lay();return this;
  }
  /** What throws his shadow is a simpler cloth of every third thread, without its edges: the same points, another part of the index. */
  simple(mesh){
    let was=null;mesh.onBeforeShadow=(r,o,c,s,g,m,group)=>{if(group?.materialIndex!==0||this.level>1)return;const [start,count]=this.ranges[3];was=[group,group.start,group.count];group.start=start;group.count=count};
    mesh.onAfterShadow=()=>{if(was){was[0].start=was[1];was[0].count=was[2];was=null}};
  }
  /** One index of four copies one after the other, each followed by the belt; detail() only moves the draw range. */
  lay(extra=null){
    const more=extra??[],parts=this.index.map(i=>i.length),total=parts.reduce((a,b)=>a+b+more.length,0),all=new Uint32Array(total);let at=0;this.ranges=[];
    this.index.forEach(i=>{all.set(i,at);all.set(more,at+i.length);this.ranges.push([at,i.length,more.length]);at+=i.length+more.length});
    this.geometry.setIndex(new T.BufferAttribute(all,1));this.detail(0);
  }
  /** More points on the same net, drawn with the second material: {at, detail, normal, ix} as numbers. */
  graft(v){
    const G=this.geometry,base=this.count,join=(name,list,K,norm)=>{const old=G.attributes[name],a=new K(old.array.length+list.length);a.set(old.array);a.set(list,old.array.length);G.setAttribute(name,new T.BufferAttribute(a,old.itemSize,norm))};
    join('aThread',v.at,Uint16Array,false);join('aDetail',v.detail,Int16Array,false);join('normal',v.normal,Int8Array,true);
    const n=G.attributes.aThread.count,p=new Float32Array(3*n);p.set(G.attributes.position.array);this.points(p,base,n);G.setAttribute('position',new T.BufferAttribute(p,3));this.lay(v.ix.map(i=>i+base));
  }
  detail(n){
    const [at,cloth,belt]=this.ranges[Math.min(2,n)],G=this.geometry;this.level=n;
    if(G.groups.length!==2){G.clearGroups();G.addGroup(at,cloth,0);G.addGroup(at+cloth,belt,1)}else{Object.assign(G.groups[0],{start:at,count:cloth});Object.assign(G.groups[1],{start:at+cloth,count:belt})}
  }
  write(net){this.net.set(net);this.picture.needsUpdate=true}
  /** The same from places alone, three numbers a control: as it hangs in the drape. */
  hang(at){
    const {direct,ghost}=this.g,p=this.net;for(let q=0;q<direct.length;q+=2)for(let k=0;k<3;k++)p[4*direct[q]+k]=at[3*direct[q+1]+k];
    for(let q=0;q<ghost.length;q+=3)for(let k=0;k<3;k++)p[4*ghost[q]+k]=2*p[4*ghost[q+1]+k]-p[4*ghost[q+2]+k];this.picture.needsUpdate=true;
  }
  /** Worn as `to`, coming from `from`: names of g.ways, '' the first. turned(k) says how far. */
  wear(to,from){
    const G=this.geometry,[d,n]=this.ways.get(to),[e,m]=this.ways.get(from);G.setAttribute('aDetail',d);G.setAttribute('normal',n);G.setAttribute('aDetailB',e);G.setAttribute('aNormalB',m);this.uniforms.uTurn.value=to===from?1:0;
  }
  turned(k){this.uniforms.uTurn.value=k}
  /** The surface at (s, t of the picture): place, then the two slopes, as the shader reckons them. */
  surface(s,t,out){
    const i=Math.floor(s),j=Math.floor(t),fx=s-i,fy=t-j,p=this.net,w=this.g.wide;let under=0;weigh(fx,BX,DX);weigh(fy,BY,DY);out.fill(0,0,9);
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){const o=4*((j+r)*w+i+c),b=BX[c]*BY[r],u=DX[c]*BY[r],v=BX[c]*DY[r];if(b===0&&u===0&&v===0)continue;under+=b*p[o+3];for(let k=0;k<3;k++){out[k]+=b*p[o+k];out[3+k]+=u*p[o+k];out[6+k]+=v*p[o+k]}}
    this.flat=1-FLAT*Math.max(0,Math.min(1,2*under));return out;
  }
  /** T, B, N of the shader from surface(). */
  frame(s,side,f){
    const [ux,uy,uz,vx,vy,vz]=[s[3],s[4],s[5],s[6],s[7],s[8]],l=1/(Math.hypot(ux,uy,uz)||1);let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const m=1/(Math.hypot(nx,ny,nz)||1);nx*=m;ny*=m;nz*=m;
    f[0]=ux*l;f[1]=uy*l;f[2]=uz*l;f[3]=ny*f[2]-nz*f[1];f[4]=nz*f[0]-nx*f[2];f[5]=nx*f[1]-ny*f[0];const k=side?-1:1;f[6]=nx*k;f[7]=ny*k;f[8]=nz*k;return f;
  }
  // What the fine points are away from the net, between two ways as well.
  leftOver(){
    const a=this.geometry.attributes.aDetail.array,k=this.uniforms.uTurn?.value??1;if(k>=1)return a;const b=this.geometry.attributes.aDetailB.array;if(this.mid?.k===k&&this.mid.b===b)return this.mid.d;
    const d=this.mid?.d??new Float32Array(a.length);for(let i=0;i<a.length;i++)d[i]=(i&3)===3?a[i]:b[i]+(a[i]-b[i])*k;this.mid={d,k,b};return d;
  }
  points(out=this.out??=new Float32Array(3*this.geometry.attributes.aThread.count),from=0,to=this.geometry.attributes.aThread.count){
    const at=this.geometry.attributes.aThread.array,de=this.leftOver(),s=new Float64Array(9),f=new Float64Array(9),scale=this.uniforms.uScale.value;
    for(let i=from;i<to;i++){
      this.surface(at[4*i]/512,at[4*i+1]/512,s);this.frame(s,de[4*i+3]&1,f);const m=scale*this.flat,a=de[4*i]*m,b=de[4*i+1]*m,c=de[4*i+2]*m;
      for(let k=0;k<3;k++)out[3*i+k]=s[k]+a*f[k]+b*f[3+k]+c*f[6+k];
    }
    return out;
  }
  point(i,v){const o=this.one??=new Float32Array(3),at=this.geometry.attributes.aThread.array,de=this.leftOver(),s=this.s9??=new Float64Array(9),f=this.f9??=new Float64Array(9);
    this.surface(at[4*i]/512,at[4*i+1]/512,s);const k=this.uniforms.uScale.value*this.flat;this.frame(s,de[4*i+3]&1,f);for(let q=0;q<3;q++)o[q]=s[q]+de[4*i]*k*f[q]+de[4*i+1]*k*f[3+q]+de[4*i+2]*k*f[6+q];return v.set(o[0],o[1],o[2])}
}
const BX=new Float64Array(4),BY=new Float64Array(4),DX=new Float64Array(4),DY=new Float64Array(4);
function weigh(t,b,d){const a=1-t;b[0]=a*a*a/6;b[1]=(3*t*t*t-6*t*t+4)/6;b[2]=(3*a*a*a-6*a*a+4)/6;b[3]=t*t*t/6;d[0]=-a*a/2;d[1]=(3*t*t-4*t)/2;d[2]=(4*a-3*a*a)/2;d[3]=t*t/2}
