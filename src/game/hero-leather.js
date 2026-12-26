// Leather on a body: finds the skin (or whatever lies on it), lays straps on it as a pulled strap lies, and gives them
// thickness, seams and the look of worn hide. Used by hero-sandals.js and hero-gear.js.
//
//   new Shell()                     what lies under the leather, as triangles. add(points, index, kind), cast(o, d, far) → the
//                                   outermost hit {t, tri, u, v, kind} or null. SKIN is skin, LAID what has been laid on it
//   new Chart(points)               a way to say where on a limb: u along an axis inside it, w round it (0 where `up` points)
//   new Leather(shell, weigh)       grows one geometry with three levels of detail; .band(…) .sheet(…) .solid(…) .done()
//   leather(map, {rough, tall})     its material; one shader for hide, bronze, wood and felt (what a piece is stands in its points)
//   contact()      the soft dark that lies beside a thing that lies on another
// All in the space of root at rest, metres.
import {at as addressOf} from '../core/address.js';
import * as T from 'three';
import {picture} from './hero-parts.js';

export const SKIN=1,LAID=2;
const tile=async name=>{const t=await picture(addressOf(`/generated/people/hero-${name}.jpg`));t.wrapS=t.wrapT=T.RepeatWrapping;return t};
/** hide 10 cm, wood 30 cm along and once round, felt 4 cm: slope in red and green, tint in blue. */
export const hide=()=>tile('leather'),wood=()=>tile('wood'),felt=()=>tile('felt');
export const WOOD=1,FELT=2; // strap.y of such points, where hide has half its width
const CELL=.008,key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+(z+512);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),V=T.Vector3;

export class Shell{
  constructor(){this.p=[];this.kind=[];this.ref=[];this.cells=new Map();this.hit={t:0,tri:0,u:0,v:0,kind:0}}
  /** points: flat, index: three for a triangle. take(a,b,c): which triangles, by their corners. */
  add(points,index,kind,take=null){
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];if(take&&!take(a,b,c))continue;
      const n=this.kind.length,lo=[0,0,0],hi=[0,0,0];this.kind.push(kind);this.ref.push(a,b,c);
      for(let k=0;k<3;k++){const x=points[3*a+k],y=points[3*b+k],z=points[3*c+k];lo[k]=Math.floor((Math.min(x,y,z)-.003)/CELL);hi[k]=Math.floor((Math.max(x,y,z)+.003)/CELL);this.p[9*n+k]=x;this.p[9*n+3+k]=y;this.p[9*n+6+k]=z}
      for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const q=key(x,y,z);let l=this.cells.get(q);if(!l)this.cells.set(q,l=[]);l.push(n)}
    }
  }
  /** From the far end inwards, so that the first hit is the outermost. mask: SKIN, LAID or both. */
  cast(o,d,far=.14,mask=3){
    const step=.005,h=this.hit,p=this.p;let last=-1;
    for(let s=far;s>-step;s-=step){
      const q=key(Math.floor((o.x+d.x*(s-step/2))/CELL),Math.floor((o.y+d.y*(s-step/2))/CELL),Math.floor((o.z+d.z*(s-step/2))/CELL));if(q===last)continue;last=q;
      const l=this.cells.get(q);if(!l)continue;let best=-1;
      for(const n of l){
        if(!(this.kind[n]&mask))continue;const i=9*n,ax=p[i],ay=p[i+1],az=p[i+2],ex=p[i+3]-ax,ey=p[i+4]-ay,ez=p[i+5]-az,fx=p[i+6]-ax,fy=p[i+7]-ay,fz=p[i+8]-az;
        const cx=d.y*fz-d.z*fy,cy=d.z*fx-d.x*fz,cz=d.x*fy-d.y*fx,det=ex*cx+ey*cy+ez*cz;if(Math.abs(det)<1e-14)continue;
        const tx=o.x-ax,ty=o.y-ay,tz=o.z-az,u=(tx*cx+ty*cy+tz*cz)/det;if(u<-1e-4||u>1.0001)continue;
        const rx=ty*ez-tz*ey,ry=tz*ex-tx*ez,rz=tx*ey-ty*ex,v=(d.x*rx+d.y*ry+d.z*rz)/det;if(v<-1e-4||u+v>1.0001)continue;
        const t=(fx*rx+fy*ry+fz*rz)/det;if(t>best&&t<far&&t<s+.006){best=t;h.t=t;h.tri=n;h.u=u;h.v=v;h.kind=this.kind[n]}
      }
      if(best>s-step-.004)return h;
    }
    return null;
  }
}

/** stations: [[u, origin Vector3, up Vector3, side?]…] in rising order of u; side: the way w turns to, square to all of them. */
export class Chart{
  constructor(stations,side=new V()){this.s=stations;this.side=side}
  at(u,w,o,d){
    const s=this.s;let i=0;while(i<s.length-2&&u>s[i+1][0])i++;const [a,A,Ua,Sa]=s[i],[b,B,Ub,Sb]=s[i+1],f=Math.min(1.5,Math.max(-.5,(u-a)/(b-a)));
    if(Sa)this.side.copy(Sa).lerp(Sb,Math.min(1,Math.max(0,f))).normalize();
    o.copy(A).lerp(B,f);d.copy(Ua).lerp(Ub,Math.min(1,Math.max(0,f))).normalize().multiplyScalar(Math.cos(w)).addScaledVector(this.side,Math.sin(w));
  }
}

const spline=(P,t)=>{ // through all points, P: [[…]…], t 0..1
  const n=P.length-1,x=Math.min(n-1e-9,Math.max(0,t*n)),i=Math.floor(x),f=x-i,at=k=>P[Math.min(n,Math.max(0,k))],a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f));
};
const LEVELS=3;
export class Leather{
  /** roots: how far the sides of a strap go down below it. weigh(point, hit or null) → [[bone, weight]…]: what the skin under a point follows. */
  constructor(shell,weigh){this.shell=shell;this.weigh=weigh;this.P=[];this.N=[];this.C=[];this.U=[];this.E=[];this.J=[];this.W=[];this.I=Array.from({length:LEVELS},()=>[]);this.n=0;this.c=new T.Color();this.roots=.0004}
  point(p,n,{colour,u=0,v=0,edge=0,half=1,dust=0,shade=1,weights,stitch=0}){
    this.P.push(p.x,p.y,p.z);this.N.push(n.x,n.y,n.z);this.C.push(colour.r,colour.g,colour.b,stitch);this.U.push(u,v);this.E.push(edge,half,dust,shade);
    const l=weights.length>4?weights.slice().sort((a,b)=>b[1]-a[1]):weights,m=Math.min(4,l.length);let s=0;for(let k=0;k<m;k++)s+=l[k][1];s||=1;for(let k=0;k<4;k++){this.J.push(k<m?l[k][0]:0);this.W.push(k<m?l[k][1]/s:0)}
    return this.n++;
  }
  /**
   * A strap. path: [[u,w]…] in the chart, a curve through them; or lay(t) → [u,w]. wide: metres or f(t). thick, colour, dust (0..1 or f(t,p)).
   * rows: points across the top. loose: how far it stands off the skin. closed: a ring. ends: [f] 0..1, round ends.
   * ends: [first, last] how far from the axis its two ends are held; then it is pulled between them, a hull (all of it round one axis).
   * tie(t, weights) → weights: other joints near its ends. taut: false lets it follow every hollow. solid: false: nothing can lie on it.
   */
  band(chart,{steps=[1,2,4],path,lay=t=>spline(path,t),wide,thick=.0016,colour,colour2=null,n=null,rows=3,loose=.0004,closed=false,round=[0,0],dust=0,tie=null,taut=true,stitch=0,u0=0,shade=1,onto=3,crown=.10,solid=true,stiff=.5,lift=null,far=.13,ends=null,on=null,press=null,soft=0,under=null}){
    const {shell}=this,W=typeof wide==='function'?wide:()=>wide,o=new V(),d=new V(),a=new V(),b=new V(),c=new V(),x=new V(),guide=(t,out)=>{const [u,w]=lay(t);chart.at(u,w,o,d);const h=shell.cast(o,d,far,onto);return out.copy(d).multiplyScalar(h?h.t:.03).add(o)};
    // How long it is, and with that how many pieces.
    if(!n&&!on){let l=0;guide(0,a);for(let i=1;i<=24;i++){guide(i/24,b);l+=a.distanceTo(b);a.copy(b)}n=Math.max(6,Math.round(l/.0050/4)*4)}
    n=Math.max(4,Math.round(n/4)*4);const m=closed?n:n+1,R=rows,O=[],D=[],r=new Float64Array(m*R),floor=new Float64Array(m*R),skin=[],e=1e-3,mid=[];
    if(!on)for(let i=0;i<m;i++)mid.push(guide(i/n,new V()));
    // On another strap: on(t, across) says where, as [how far along that one, how far across it from -1 to 1].
    if(on)for(let i=0;i<m;i++)for(let j=0;j<R;j++){const P=new V(),N=new V(),[along,across]=on.at(i/n,R>1?j/(R-1)*2-1:0);on.strap.face(along,across,P,N);O.push(P);D.push(N);floor[i*R+j]=r[i*R+j]=(on.high??.003)+loose+(lift?.(i/n)??0)}
    if(!on)for(let i=0;i<m;i++){
      const t=i/n,[u,w]=lay(t),p0=mid[closed?(i+n-1)%n:Math.max(0,i-1)],p1=mid[closed?(i+1)%n:Math.min(m-1,i+1)];
      // Across it: square to its way and to the skin; how u and w must change for that.
      const tan=c.copy(p1).sub(p0).normalize().clone();chart.at(u,w,o,d);const across=new V().crossVectors(tan,d).normalize(),rad=mid[i].distanceTo(o);
      chart.at(u+e,w,a,b);a.addScaledVector(b,rad).sub(mid[i]).divideScalar(e);const Su=a.clone();chart.at(u,w+e,a,b);a.addScaledVector(b,rad).sub(mid[i]).divideScalar(e);const Sw=a;
      const uu=Su.dot(Su),ww=Sw.dot(Sw),uw=Su.dot(Sw),q=uu*ww-uw*uw||1,ru=across.dot(Su),rw=across.dot(Sw),du=ends?1:(ru*ww-rw*uw)/q,dw=ends?0:(rw*uu-ru*uw)/q; // a pulled strap lies flat round its axis
      let half=W(t)/2;for(const [k,at] of [[0,t],[1,1-t]])if(round[k]){const z=at*n*.0050/round[k];if(z<1)half*=Math.sqrt(Math.max(.02,1-(1-z)**2))}
      for(let j=0;j<R;j++){
        const s=(R>1?j/(R-1)*2-1:0)*half,oo=new V(),dd=new V();chart.at(u+du*s,w+dw*s,oo,dd);O.push(oo);D.push(dd);
        const hit=shell.cast(oo,dd,far,onto);floor[i*R+j]=r[i*R+j]=(hit?hit.t:NaN)+loose+(lift?.(t)??0);
      }
    }
    // Where there is nothing under it, below the skin at the sole, it goes on as it went.
    for(let j=0;j<R;j++){const of=i=>r[i*R+j];for(let i=0;i<m;i++)if(of(i)!==of(i)){let k=1;while(k<m&&!(of(Math.max(0,i-k))===of(Math.max(0,i-k)))&&!(of(Math.min(m-1,i+k))===of(Math.min(m-1,i+k))))k++;const p=of(Math.max(0,i-k)),q=of(Math.min(m-1,i+k));floor[i*R+j]=-(p===p?p:q===q?q:.03)}for(let i=0;i<m;i++)if(floor[i*R+j]<0)r[i*R+j]=floor[i*R+j]=-floor[i*R+j]}
    if(ends){
      const w=[];for(let i=0;i<m;i++)w.push(lay(i/n)[1]);
      for(let j=0;j<R;j++){
        r[j]=ends[0];r[(m-1)*R+j]=ends[1];const flat=Array.from({length:m},(_,i)=>r[i*R+j]);
        for(let i=1;i<m-1;i++)for(let p=0;p<i;p++){const A=Math.abs(w[i]-w[p]);if(A>3)continue;for(let s=m-1;s>i;s--){const B=Math.abs(w[s]-w[i]);if(A+B>3)continue;const d=flat[p]*Math.sin(A)+flat[s]*Math.sin(B);if(d>1e-6)r[i*R+j]=Math.max(r[i*R+j],flat[p]*flat[s]*Math.sin(A+B)/d)}}
        // It does not span a hollow as a cord would: its own weight and the cloth's hold keep it within `press` of what is under it.
        if(press)for(let i=1;i<m-1;i++)r[i*R+j]=Math.min(r[i*R+j],Math.max(floor[i*R+j],0)+press(i/n));
        // Hide does not bend in a corner: it takes the way on which its bend changes least, and never goes under.
        const put=(i,out)=>out.copy(D[i*R+j]).multiplyScalar(r[i*R+j]).add(O[i*R+j]),q=[0,1,2,3,4].map(()=>new V());
        for(let k=0;k<(press?90:30);k++)for(let i=1;i<m-1;i++){
          put(i-1,q[1]);put(i+1,q[3]);if(i>1&&i<m-2){put(i-2,q[0]);put(i+2,q[4]);q[2].copy(q[1]).add(q[3]).multiplyScalar(4).sub(q[0]).sub(q[4]).divideScalar(6)}else q[2].copy(q[1]).add(q[3]).multiplyScalar(.5);
          const z=i*R+j,want=q[2].sub(O[z]).dot(D[z]);r[z]=Math.max(floor[z],r[z]+.7*(want-r[z]));
        }
      }
    }
    // Pulled tight it spans the hollows; across, it is too stiff to bend much.
    if(taut&&!ends&&!on)for(let k=0;k<60;k++){
      let most=0;for(let i=closed?0:1;i<(closed?m:m-1);i++)for(let j=0;j<R;j++){
        const q=i*R+j,p=((i+m-1)%m)*R+j,s=((i+1)%m)*R+j;a.copy(D[p]).multiplyScalar(r[p]).add(O[p]);b.copy(D[s]).multiplyScalar(r[s]).add(O[s]).add(a).multiplyScalar(.5).sub(O[q]);
        const t=b.dot(D[q]);if(t>r[q]){most=Math.max(most,t-r[q]);r[q]=t}
      }
      if(most<2e-5)break;
    }
    // A flat lace gives way to a hollow: it stands no farther off than `press`.
    if(taut&&press&&!ends&&!on)for(let q=0;q<m*R;q++)r[q]=Math.min(r[q],floor[q]+press(Math.floor(q/R)/n));
    // A corner under it it rounds off, as thick leather does.
    if(soft&&!on)for(let k=0;k<soft;k++)for(let i=closed?0:2;i<(closed?m:m-2);i++)for(let j=0;j<R;j++){
      const at_=(n,o)=>{const q=((n+m)%m)*R+j;return o.copy(D[q]).multiplyScalar(r[q]).add(O[q])},q=i*R+j;at_(i-1,a).add(at_(i+1,b)).multiplyScalar(4).sub(at_(i-2,b)).sub(at_(i+2,b)).divideScalar(6).sub(O[q]);r[q]=Math.max(floor[q],r[q]+.6*(a.dot(D[q])-r[q]));
    }
    if(R>2&&stiff&&!on)for(let k=0;k<3;k++)for(let i=0;i<m;i++)for(let j=0;j<R;j++){const q=i*R+j,mean=j===0?2*r[q+1]-r[q+2]:j===R-1?2*r[q-1]-r[q-2]:(r[q-1]+r[q+1])/2;r[q]=Math.max(floor[q],r[q]+(mean-r[q])*stiff)}
    // Where the ground slopes across it, it is no wider for that: its points are set anew on the same line, as far apart as leather is.
    if(ends)for(let i=0;i<m;i++){
      const P=Array.from({length:R},(_,j)=>new V().copy(D[i*R+j]).multiplyScalar(r[i*R+j]).add(O[i*R+j])),l=[0];for(let j=1;j<R;j++)l.push(l[j-1]+P[j].distanceTo(P[j-1]));
      const M=(R-1)/2,mid_=(l[Math.floor(M)]+l[Math.ceil(M)])/2,w=Math.min(l[R-1],W(i/n)),from=clamp(mid_-w/2,0,l[R-1]-w);
      for(let j=0;j<R;j++){const at=from+w*j/(R-1);let k=0;while(k<R-2&&l[k+1]<at)k++;const q=clamp((at-l[k])/(l[k+1]-l[k]||1),0,1);O[i*R+j]=new V().copy(P[k]).lerp(P[k+1],q);r[i*R+j]=0}
    }
    // Each point goes with the skin under it, now that it is known where it lies.
    const deep=new Float64Array(m*R);for(let q=0;q<m*R;q++){const under=shell.cloud?null:shell.cast(O[q],D[q],far,SKIN);x.copy(D[q]).multiplyScalar(r[q]).add(O[q]);deep[q]=this.roots>.001&&under?Math.max(0,r[q]-under.t):0;skin.push(this.weigh(x,under))}
    const at=(i,j,out)=>{const q=i*R+j;return out.copy(D[q]).multiplyScalar(r[q]).add(O[q])};
    // ---- the piece itself: over the edge, across the top, over the other edge ----
    const columns=[[0,-this.roots,-1,1.45],[0,.45*thick,-1,1.1],[0,.86*thick,-.95,.62],...Array.from({length:R},(_,j)=>[j,thick*(1+crown*(1-(R>1?(j/(R-1)*2-1)**2:0))),null,0]),[R-1,.86*thick,.95,-.62],[R-1,.45*thick,1,-1.1],[R-1,-this.roots,1,-1.45]],K=columns.length,first=this.n;
    const up=new V(),out=new V(),pt=new V(),tan=new V(),cc=new T.Color(colour),c2=colour2===null?cc:new T.Color(colour2);let run=u0;
    for(let i=0;i<=n;i++){
      const q=closed?i%n:i,t=i/n,prev=closed?(q+n-1)%n:Math.max(0,q-1),next=closed?(q+1)%n:Math.min(m-1,q+1),half=at(q,0,a).distanceTo(at(q,R-1,b))/2;
      if(i){run+=at(q,R>>1,a).distanceTo(at(closed?(q+n-1)%n:q-1,R>>1,b))}
      for(let k=0;k<K;k++){
        const [j,up_,e_,tilt]=columns[k],high=k===0||k===K-1?up_-deep[q*R+j]:up_,s=R>1?j/(R-1)*2-1:0;at(q,j,pt);tan.copy(at(next,j,a)).sub(at(prev,j,b)).normalize();
        const j0=Math.max(0,j-1),j1=Math.min(R-1,j+1);out.copy(at(q,j1,a)).sub(at(q,j0,b));if(out.lengthSq()<1e-12)out.crossVectors(tan,D[q*R+j]);out.addScaledVector(tan,-out.dot(tan)).normalize();up.crossVectors(out,tan).normalize();if(up.dot(D[q*R+j])<0)up.negate();
        // The outer rows are drawn in a little so that the rounded edge ends where the strap is meant to end.
        const inset=e_===null?(Math.abs(s)>.99?-s*Math.min(.0009,half*.3):0):0,edge=e_??s*.88;
        pt.addScaledVector(up,high).addScaledVector(out,inset);const n_=a.copy(up).multiplyScalar(Math.cos(tilt)).addScaledVector(out,-Math.sin(tilt));
        let w=skin[q*R+j];if(tie)w=tie(t,w,pt)??w;
        this.point(pt,n_.normalize(),{colour:cc.clone().lerp(c2,t),u:run,v:half*edge+(k===0?high:k===K-1?-high:0),edge,half,dust:typeof dust==='function'?dust(t,pt):dust,shade:(e_===null?1:Math.abs(tilt)>1.2?.45:.8)*(typeof shade==='function'?shade(t,pt):shade),weights:w,stitch:stitch*(half>.0055?1:0)});
      }
      if(i<n)for(let L=0;L<LEVELS;L++){
        const step=steps[L];if(i%step)continue;const use=R<4?(L===0?[0,2,...Array.from({length:R},(_,j)=>j+3),K-3,K-1]:[0,3+(R>>1),K-1]):L===0?columns.map((_,k)=>k):L===1?[0,2,...[...Array(R).keys()].filter(j=>j%2===0).map(j=>j+3),K-3,K-1]:[0,3,K-4,K-1];
        for(let k=0;k<use.length-1;k++){const a=first+i*K+use[k],b=first+i*K+use[k+1],c=a+step*K,d=b+step*K;this.I[L].push(a,b,c,b,d,c)}
      }
    }
    // Its flesh side: rough, undyed, and hardly any light comes there.
    if(under!==null){
      const from=this.n,cu=new T.Color(under);for(let i=0;i<=n;i++)for(let j=0;j<R;j++){const k=first+i*K+3+j,q=(closed?i%n:i)*R+j;at(q/R|0,j,pt);up.set(this.N[3*k],this.N[3*k+1],this.N[3*k+2]);pt.addScaledVector(up,.0002);let w=skin[q];if(tie)w=tie(i/n,w,pt)??w;
        this.point(pt,up.negate(),{colour:cu,u:this.U[2*k],v:this.U[2*k+1],edge:0,half:.03,dust:.35,shade:.42,weights:w});if(i<n&&j<R-1)for(let L=0;L<2;L++){const st=[1,2][L];if(i%st)continue;const a=from+i*R+j,b=a+1,c=a+st*R,d=c+1;this.I[L].push(a,c,b,b,c,d)}}
    }
    if(solid){const P=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<R;j++){const k=3*(first+i*K+3+j);P.push(this.P[k],this.P[k+1],this.P[k+2]);if(i<n&&j<R-1){const q=i*R+j;I.push(q,q+1,q+R,q+1,q+R+1,q+R)}}shell.add(P,I,LAID)}
    const last=i=>{const k=3*(first+i*K+3+(R>>1));return {p:new V(this.P[k],this.P[k+1],this.P[k+2]),n:new V(this.N[k],this.N[k+1],this.N[k+2]),weights:skin[(closed?i%n:i)*R+(R>>1)],t:i/n}};
    return {at:t=>last(Math.round(t*n)),face:(t,v,P,N)=>{
      const i=clamp(t*n,0,n-1e-6),j=clamp((v+1)/2*(R-1),0,R-1-1e-6),i0=Math.floor(i),j0=Math.floor(j),q=[at(i0,j0,new V()),at(i0,j0+1,new V()),at((i0+1)%m,j0,new V()),at((i0+1)%m,j0+1,new V())];
      P.copy(q[0]).lerp(q[1],j-j0).lerp(q[2].clone().lerp(q[3],j-j0),i-i0);N.crossVectors(q[2].sub(q[0]),q[1].sub(q[0])).normalize();if(N.dot(D[i0*R+j0])<0)N.negate();
    },length:run,first,count:this.n-first};
  }
  /** A thong or cord in the air: points of a curve, a flat or round section, all of it hanging on `weights` (or f(t)). */
  thong(points,{wide=.0045,thick=.0018,colour,weights,normal=new V(0,0,1),n=16,dust=0,sides=6,shade=1,levels=3,metal=false}){
    const curve=new T.CatmullRomCurve3(points),c=new T.Color(colour),first=this.n,tan=new V(),up=normal.clone(),out=new V(),p=new V(),q=new V(),len=curve.getLength(),of=typeof weights==='function'?weights:()=>weights;
    for(let i=0;i<=n;i++){
      const t=i/n;curve.getPointAt(t,p);curve.getTangentAt(t,tan);up.addScaledVector(tan,-up.dot(tan));if(up.lengthSq()<1e-8)up.set(.3,.8,.5).addScaledVector(tan,-tan.dot(up));up.normalize();out.crossVectors(tan,up);const w=of(t);
      for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a);q.copy(p).addScaledVector(out,x*wide/2).addScaledVector(up,y*thick/2);const N=new V().addScaledVector(out,x*thick).addScaledVector(up,y*wide).normalize();this.point(q,N,{colour:c,u:t*len,v:a*wide*.4,edge:x*.7,half:(metal?-1:1)*wide/2,dust,shade,weights:w})}
      if(i<n)for(let L=0;L<levels;L++){let s=[1,2,4][L];if(i%s)continue;s=Math.min(s,n-i);const e=[1,2,3][L];for(let k=0;k<sides;k+=e){const a=first+i*(sides+1)+k,b=a+Math.min(e,sides-k),c=a+s*(sides+1),d=b+s*(sides+1);this.I[L].push(a,c,b,b,c,d)}}
    }
    return {length:len};
  }
  /** A grid of points that somebody else worked out: grid[i][j]={p,n,…}. levels: which steps in i and j each level takes. */
  sheet(grid,{levels=[[1,1],[2,1],[4,2]],closed=false}={}){
    const m=grid.length,k=grid[0].length,first=this.n;for(const r of grid)for(const q of r)this.point(q.p,q.n,q);
    // Which way round its triangles look is read from the normals it came with.
    let see=0;const e=new V(),f=new V();for(let i=0;i+1<m;i++)for(let j=0;j+1<k;j++){const q=grid[i][j];e.copy(grid[i+1][j].p).sub(q.p);f.copy(grid[i][j+1].p).sub(q.p);see+=e.cross(f).dot(q.n)}const flip=see<0;
    for(let L=0;L<LEVELS;L++){if(!levels[L])continue;const [si,sj]=levels[L];for(let i=0;i+(closed?0:1)<m;i+=si)for(let j=0;j+1<k;j+=sj){const i1=closed?(i+si)%m:Math.min(m-1,i+si),j1=Math.min(k-1,j+sj),a=first+i*k+j,b=first+i*k+j1,c=first+i1*k+j,d=first+i1*k+j1;flip?this.I[L].push(a,b,c,b,d,c):this.I[L].push(a,c,b,b,c,d)}}
    return first;
  }
  /** Any small geometry, put at m, on the levels from `least` to `most`. */
  solid(g,m,{colour,weights,dust=0,shade=1,least=0,most=1,metal=false}){
    const p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,I=g.index?.array??Array.from({length:p.count},(_,i)=>i),first=this.n,c=new T.Color(colour),x=new V(),y=new V(),N=new T.Matrix3().getNormalMatrix(m);
    for(let i=0;i<p.count;i++)this.point(x.fromBufferAttribute(p,i).applyMatrix4(m),y.fromBufferAttribute(q,i).applyMatrix3(N).normalize(),{colour:c,u:(uv?.getX(i)??0)*.03,v:(uv?.getY(i)??0)*.03,edge:0,half:metal?-1:1,dust,shade,weights});
    for(let L=least;L<=most;L++)for(const i of I)this.I[L].push(first+i);
  }
  done(){
    const g=new T.BufferGeometry(),{I,n}=this,all=I.reduce((s,l)=>s+l.length,0),A=n>65535?new Uint32Array(all):new Uint16Array(all);let at=0;g.userData.levels=I.map(l=>{A.set(l,at);const r=[at,l.length];at+=l.length;return r});
    const whole=(from,To,k)=>{const o=new To(from.length);for(let i=0;i<o.length;i++)o[i]=Math.round(from[i]*k);return o};
    g.setIndex(new T.BufferAttribute(A,1));
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.P),3));g.setAttribute('normal',new T.BufferAttribute(whole(this.N,Int8Array,127),3,true));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.U),2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(this.C),4));g.setAttribute('strap',new T.BufferAttribute(new Float32Array(this.E),4));
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(this.J),4));g.setAttribute('skinWeight',new T.BufferAttribute(whole(this.W,Uint16Array,65535),4,true));
    return g;
  }
}
/**
 * hero-skin.js presses his feet in under the last thing with joints that lies between the ground and his shins. What has its
 * own space, with 0 in it, is no shoe: its box is said to reach higher.
 */
export const noShoe=g=>{const box=g.computeBoundingBox;g.computeBoundingBox=function(){box.call(this);this.boundingBox.max.y=Math.max(this.boundingBox.max.y,.5)};return g};
/** Shows level n (0 fine, 1 walk, 2 far) of such a geometry. */
export function level(g,n){const [a,c]=g.userData.levels[n];g.setDrawRange(a,c)}

/**
 * His cloth is drawn 8 mm nearer to the lens than it is, so that no skin comes through it (hero-weave.js). What lies on the
 * cloth has to be drawn nearer by as much and a little more: material.userData.over.value, in metres; 0 for what lies on skin.
 */
export const OVER=.0105;
const NEARER='{vec4 near_=projectionMatrix*(mvPosition+vec4(0.,0.,heroOver,0.));gl_Position.z=near_.z*gl_Position.w/near_.w;}';

/** How many lines high the picture is that is drawn now, for what is thinner than one of them. */
const tallest={value:810};
export const watched=mesh=>{mesh.onBeforeRender=(r,_s,camera)=>{if(camera.isPerspectiveCamera)tallest.value=r.getRenderTarget()?.height??r.domElement.height};return mesh};
/**
 * The stuff itself, one shader for all of it, so that no garment he puts on has to be linked while he walks. The points say:
 * color (its dye; a: 1 a seam runs along both edges), uv in metres (along, across), strap = [−1…1 across, half its width in metres
 * (below 0: bronze; WOOD; FELT), dust (below 0: polished by a hand), how much light reaches it].
 * What is thinner than a line of the picture is drawn as thick as one: laces are laces at ten metres too, and not dots.
 */
export function leather(map,{rough=.60,grain=1,over=0}={}){
  const m=new T.MeshStandardMaterial({color:0xf4ecdc,roughness:rough,metalness:0,normalMap:map});
  m.normalScale.setScalar(1.5*grain);
  m.userData.over={value:over};
  m.onBeforeCompile=s=>{
    s.uniforms.heroTall=tallest;s.uniforms.heroOver=m.userData.over;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 strap;attribute vec4 color;varying vec4 vStrap,vDye;varying vec2 vHide;uniform float heroTall,heroOver;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvStrap=strap;vDye=color;vHide=uv;')
      .replace('#include <project_vertex>',`{float half_=abs(strap.y);half_=abs(half_-1.)<.1?.0125:half_;float line=-(modelViewMatrix*vec4(transformed,1.)).z*2./(projectionMatrix[1][1]*heroTall);
        transformed+=normalize(objectNormal)*step(half_,.013)*clamp(.78*line-half_,0.,.0055);}
      #include <project_vertex>
      ${NEARER}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vStrap,vDye;varying vec2 vHide;vec3 hideAt;float hideRub,hideSeam,hideMetal,hidePlain,hideFelt;')
      .replace('#include <map_fragment>',`
      hideAt=texture2D(normalMap,vHide*10.).xyz;hideMetal=step(vStrap.y,0.);hidePlain=step(.9,vStrap.y);hideFelt=step(1.5,vStrap.y);
      {
        float tint=hideAt.z-.5,half_=abs(vStrap.y),in_=(1.-abs(vStrap.x))*half_,big=(texture2D(normalMap,vHide*2.3+.37).z-.5)*(1.-hidePlain);
        vec3 dye=vDye.rgb*(1.+tint*(1.5+.7*hideFelt)+big*1.3);
        // Rubbed at the edges and where it bends: the dye is gone, the grain shines.
        hideRub=(1.-hideMetal)*(1.-hidePlain)*smoothstep(.0030,.0002,in_)*clamp(.55+3.*big+1.5*tint,0.,1.);
        dye=mix(dye,vDye.rgb*1.35+vec3(.055,.034,.018),hideRub*.75);
        // Bronze that is used: dark in the hollows, bright where hand and skin rub it.
        dye=mix(dye,vDye.rgb*mix(.55,1.75,smoothstep(.25,.95,abs(vStrap.x)+tint)),hideMetal);
        // Two edges sewn with waxed thread: stitches of 3 mm, 2.4 mm from the edge, drawn into the hide.
        float w=max(fwidth(in_),1e-5),run=fract(vHide.x/.0042),line=smoothstep(.0007+w,.0002,abs(in_-.0024)),there=vDye.a*(1.-smoothstep(.0007,.0022,w));
        hideSeam=there*line*smoothstep(.10,.18,run)*smoothstep(.92,.84,run);
        dye*=1.-.38*there*smoothstep(.0016+w,.0004,abs(in_-.0024))*(1.-hideSeam);dye=mix(dye,vDye.rgb*.55+vec3(.095,.062,.032),hideSeam*.8);
        // Dust of the road lies in the grain and in the corners, and the hand wipes it off the edges.
        float lies=clamp(vStrap.z*(1.15-2.2*tint+1.2*big)-.35*hideRub,0.,1.);
        dye=mix(dye,vec3(.27,.20,.13),lies*(1.-.5*hideMetal));
        diffuseColor.rgb*=dye*vStrap.w;hideRub+=max(0.,-vStrap.z)-lies;
      }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor-.16*hideRub-.35*(hideAt.z-.5)+.15*hideSeam,.30,1.),.40-.12*smoothstep(.5,1.,abs(vStrap.x)),hideMetal);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=hideMetal*.85;')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90*=mix(.22*smoothstep(.40,.95,vStrap.w),1.,hideMetal)*(1.-hideFelt);material.specularColor*=mix(.35+.5*clamp(hideRub+.4,0.,1.),1.,hideMetal)*vStrap.w*(1.-hideFelt);')
      .replace('#include <normal_fragment_maps>',`
      {vec3 round_=normal;normal=normalize(tbn*normalize(vec3((hideAt.xy*2.-1.)*normalScale.x*(1.-.7*hideMetal),1.)));
       // Loose hair stands off the felt and catches the light at its rim.
       float rim=1.-abs(dot(normalize(vViewPosition),round_));diffuseColor.rgb*=1.+hideFelt*.65*rim*rim*rim;}`);
  };
  m.customProgramCacheKey=()=>'hero-leather';return m;
}

/** For the picture that the sun takes: a staff is as thick there as a point of that picture, or its shadow would fall through between them. All else keeps its size. */
export const stout=()=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 strap;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat pole=1.-step(.1,abs(strap.y-1.));transformed+=normal*.046*pole;').replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z+=.085*pole*abs(projectionMatrix[2][2]);')};m.customProgramCacheKey=()=>'hero-stout';return m};

/**
 * All of it as one mesh, for nine metres and more: one draw for the picture and one for its shadow in place of eight and four.
 * list: [mesh, group, geometry if another], each with its coarsest level. A thing that does not bend is a bone itself. The points of one group lie
 * together in the index: geometry.userData.groups[name]=[from,count].
 */
export function joined(list){
  const bones=[],inverses=[],known=new Map(),A={position:[],normal:[],uv:[],color:[],strap:[]},J=[],W=[],I=[],groups={},size={position:3,normal:3,uv:2,color:4,strap:4};
  const bone=(b,inverse)=>{const l=known.get(b)??known.set(b,[]).get(b);let e=l.find(e=>e.inverse.equals(inverse));if(!e){l.push(e={inverse,at:bones.length});bones.push(b);inverses.push(inverse)}return e.at},one=new T.Matrix4();
  for(const [m,group,g=m.geometry] of list){
    const [from,count]=(g.userData.levels??[[0,g.index.count]]).at(-1),to=new Map(),G=groups[group]??=[I.length,0],sk=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    if(G[0]+G[1]!==I.length)throw Error('joined: '+group+' lies apart');
    for(let i=from;i<from+count;i++){
      const k=g.index.getX(i);let n=to.get(k);
      if(n===undefined){
        to.set(k,n=J.length/4);for(const a in A)for(let c=0;c<size[a];c++)A[a].push(g.attributes[a].getComponent(k,c));
        if(m.isSkinnedMesh)for(let c=0;c<4;c++){const w=sw.getComponent(k,c),j=sk.getComponent(k,c);J.push(w>0?bone(m.skeleton.bones[j],m.skeleton.boneInverses[j]):0);W.push(w)}else{J.push(bone(m,one),0,0,0);W.push(1,0,0,0)}
      }
      I.push(n);
    }
    G[1]=I.length-G[0];
  }
  if(bones.length>255)throw Error('joined: too many bones');
  const g=new T.BufferGeometry(),whole=(l,To,k)=>To.from(l,x=>Math.round(x*k));g.setIndex(new T.BufferAttribute(new Uint16Array(I),1));
  for(const a in A)g.setAttribute(a,a==='normal'?new T.BufferAttribute(whole(A[a],Int8Array,127),3,true):new T.Float32BufferAttribute(A[a],size[a]));
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(J,4));g.setAttribute('skinWeight',new T.BufferAttribute(whole(W,Uint16Array,65535),4,true));g.userData.groups=groups;
  return {geometry:g,skeleton:new T.Skeleton(bones,inverses.map(m=>m.clone()))};
}

/** The soft dark beside a thing that lies on another. The points carry how dark: color a. Skinned or not, one small shader each. */
// The alpha of the picture stays as it is: gl-own-normal.js keeps the normals of people there.
export function contact(dark=.6,over=0){
  const m=new T.MeshBasicMaterial({color:0x000000,vertexColors:true,transparent:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,opacity:dark,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,toneMapped:false,fog:false});
  m.userData.over={value:over};m.onBeforeCompile=s=>{s.uniforms.heroOver=m.userData.over;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float heroOver;').replace('#include <project_vertex>','#include <project_vertex>\n'+NEARER)};
  m.customProgramCacheKey=()=>'hero-contact';return m;
}
