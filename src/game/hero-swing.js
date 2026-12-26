// The way of one foot through the air over edges: up and down stairs, onto a kerb, over a
// low thing. Worked out when the foot leaves the ground, and again when it is to go somewhere
// else; always from where the foot is and as fast as it is, so it never jumps back.
// Along the ground it goes with the least jerk. Its height is the curve with the least bend
// that clears every edge with toes, ball and heel, and comes no nearer to the hip than a knee
// can fold. Metres of the city; time runs from 0 to 1 over the whole swing.
import {FOOT,clamp,mix,smooth} from './hero-gait.js';

const K=12,N=K-1,HEEL=-FOOT.heel,BALL=FOOT.ball,TIP=FOOT.ball+FOOT.tip+.006,CELL=.02,CLEAR=.03,AHEAD=.18,PUSH=4,TOP=.57;
const POINTS=[HEEL,0,.07,BALL,TIP];
// The bend of a curve through K+1 heights, both ends given: its matrix is always the same, and so is what undoes it.
const INV=(()=>{
  const n=N,D=[];for(let j=0;j<=K;j++){const r=new Float64Array(K+1);r[j]-=2;r[j>0?j-1:1]+=1;r[j<K?j+1:K-1]+=1;D.push(r)}
  const A=Array.from({length:n},(_,i)=>Array.from({length:2*n},(_,j)=>j<n?D.reduce((s,r)=>s+r[i+1]*r[j+1],0):i===j-n?1:0));
  for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];for(let j=0;j<2*n;j++)A[i][j]/=d;for(let r=0;r<n;r++)if(r!==i){const f=A[r][i];if(f)for(let j=0;j<2*n;j++)A[r][j]-=f*A[i][j]}}
  return A.map(r=>Float64Array.from(r.slice(n)));
})();
const free=new Float64Array(N),low=new Float64Array(N),top=new Float64Array(N),b=new Float64Array(N),on=new Int8Array(N),L=Array.from({length:6},()=>new Float64Array(7)),at=[],lam=new Float64Array(6);
/** Heights y[0..K] with the least bend, v0 and v1 the slope at both ends, low and top kept. Returns how much it bends. */
function taut(y,v0,v1){
  const a=2*v0/K,c=2*v1/K,rows=[-2*y[0]-a,y[0],0,0]; // what the ends add to the bend at 0, 1 .. and at the other end
  for(let i=0;i<N;i++){b[i]=0;on[i]=0}
  // Right side: minus the gradient of what is fixed.
  b[0]-=2*rows[0]+(-2)*y[0];b[1]-=y[0];b[N-1]-=(-2)*y[K]+2*(-2*y[K]+c);b[N-2]-=y[K];
  for(let i=0;i<N;i++){let s=0;const r=INV[i];for(let j=0;j<N;j++)s+=r[j]*b[j];free[i]=s;y[i+1]=s}
  at.length=0;
  for(let turn=0;turn<9;turn++){
    let worst=-1,by=2e-3,which=0;
    for(let i=0;i<N;i++){if(on[i])continue;const u=low[i]-y[i+1],o=y[i+1]-top[i];if(u>by){by=u;worst=i;which=1}else if(o>by){by=o;worst=i;which=-1}}
    if(worst<0||at.length===6)break;
    on[worst]=which;at.push(worst);
    for(let again=0;again<4;again++){
      const m=at.length;for(let r=0;r<m;r++){for(let q=0;q<m;q++)L[r][q]=INV[at[r]][at[q]];L[r][m]=(on[at[r]]>0?low:top)[at[r]]-free[at[r]]}
      for(let i=0;i<m;i++){let p=i;for(let r=i+1;r<m;r++)if(Math.abs(L[r][i])>Math.abs(L[p][i]))p=r;if(p!==i){const t=L[i];L[i]=L[p];L[p]=t}const d=L[i][i]||1e-12;for(let q=i;q<=m;q++)L[i][q]/=d;for(let r=0;r<m;r++)if(r!==i){const f=L[r][i];if(f)for(let q=i;q<=m;q++)L[r][q]-=f*L[i][q]}}
      let bad=-1;for(let r=0;r<m;r++){lam[r]=L[r][m];if(lam[r]*on[at[r]]<-1e-12&&(bad<0||Math.abs(lam[r])>Math.abs(lam[bad])))bad=r}
      if(bad<0||m===1)break;on[at[bad]]=0;at.splice(bad,1);
    }
    for(let i=0;i<N;i++){let s=free[i];for(let r=0;r<at.length;r++)s+=INV[i][at[r]]*lam[r];y[i+1]=s}
  }
  let E=0;for(let j=0;j<=K;j++){const p=j>0?y[j-1]:y[1]-a,n=j<K?y[j+1]:y[K-1]+c,d=p-2*y[j]+n;E+=d*d}
  return E*K*K*K;
}
const quint=(p,v,a,q,s)=>{const D=q-p,s3=s*s*s;return p+v*s+.5*a*s*s+s3*((10*D-6*v-1.5*a)+s*((-15*D+8*v+1.5*a)+s*(6*D-3*v-.5*a)))};
const quintV=(p,v,a,q,s)=>{const D=q-p,s2=s*s;return v+a*s+s2*(3*(10*D-6*v-1.5*a)+s*(4*(-15*D+8*v+1.5*a)+s*5*(6*D-3*v-.5*a)))};

const E0=.05,soft=q=>(q+Math.sqrt(q*q+4*E0*E0))/2; // a wall that gives

export class Swing{
  constructor(){this.y=new Float64Array(K+1);this.try=new Float64Array(K+1);this.prof=[];this.on=false;this.p={x:0,y:0,z:0};this.v={x:0,y:0,z:0};this.to={x:0,y:0,z:0};this.from={x:0,y:0,z:0};this.v0={x:0,y:0,z:0};this.u=this.u0=0;this.a=0}
  /** Pitch of the foot at time s of the rest of its way: from what it is to flat, and to how it lands. */
  pitch(s){const u=mix(this.u0,1,s),a=mix(this.a0,this.aim,smooth(s,0,this.up?.42:.50));return mix(this.tuck<0?a+this.tuck*smooth(s,0,.16)*(1-smooth(s,.16,.46)):a,this.lands,smooth(u,.62,.96))}
  /** A foot is not left farther behind the hip than the leg is long: from there on it goes with him. How far that brings it on, at time s of the rest; h: how far it is on its own way by then. */
  _lead(s,d){if(!(this.hv>0))return 0;const q=d-this.h0-this.hv*s+this.leash,o=this.h0+this.hv*s+this.front-d; // nor stretched farther before it than where it lands
    return (soft(q)-q-this.lead0*(1-smooth(s,0,.25)))*(1-smooth(s,.62,.95))-(soft(o)-o)*smooth(s,0,.3)*(1-smooth(s,.80,1))}
  /**
   * p, v: where the foot is and how fast, by the whole swing (v per 1 of time); u: the time now; to: the place it comes down; a: its pitch now, aim: in the air, lands: when it comes down.
   * yaw: its heading. ground(x,z). hip(s,out): where the hip will be at time s of the rest, or null. k: his size. reach, fold: the longest and the shortest leg.
   */
  start({p,v,acc=null,u,to,a,aim,lands,yaw,ground,hip,k,reach,fold,tuck=0,leaves=true,thigh=false}){
    const w=1-u,{from,v0,prof}=this;
    from.x=p.x;from.y=p.y;from.z=p.z;v0.x=v.x*w;v0.y=v.y*w;v0.z=v.z*w;this.to.x=to.x;this.to.y=to.y;this.to.z=to.z;this.u0=u;this.a0=a;this.aim=aim;this.lands=lands;this.on=true;this.up=to.y>p.y;
    const dx=to.x-p.x,dz=to.z-p.z,D=Math.hypot(dx,dz),sx=D>.05?dx/D:Math.sin(yaw),sz=D>.05?dz/D:Math.cos(yaw),way=sx*Math.sin(yaw)+sz*Math.cos(yaw),turn=way<-.35?way:Math.max(.35,way); // going backwards his toes come last
    // The ground along the way, once: under the left edge of the sole and the right one by turns.
    const back=-.30*k,n=Math.ceil((D+(.30+.26)*k)/CELL)+1;for(let i=0;i<n;i++){const d=back+i*CELL,o=i&1?.034*k:-.034*k;prof[i]=ground(p.x+sx*d+sz*o,p.z+sz*d-sx*o)}
    const seen=(d,wide)=>{const i=(d-back)/CELL;let h=-1e9;for(let j=Math.max(0,Math.floor(i-wide));j<=Math.min(n-1,Math.ceil(i+wide));j++)if(prof[j]>h)h=prof[j];return h};
    const most=Math.max(p.y,to.y)+.32*k,speed=Math.hypot(v0.x,v0.z);
    let best=1e18;const H=this._h??={x:0,y:0,z:0};this.sx=sx;this.sz=sz;leaves&&=u<.08;this.tuck=leaves?Math.min(0,tuck-a):0;
    // Where the hip is, along his way, and how fast; and what the foot has of its own speed then.
    this.hv=0;if(hip){hip(0,H);this.h0=(H.x-p.x)*sx+(H.z-p.z)*sz;hip(1,H);this.hv=(H.x-p.x)*sx+(H.z-p.z)*sz-this.h0;this.leash=Math.max(.70*k,this.h0+.01);this.front=Math.max(D-this.h0-this.hv+.08*k,.34*k);
      if(this.hv>0){const q=this.leash-this.h0,S=(1+q/Math.sqrt(q*q+4*E0*E0))/2,c=v0.x*sx+v0.z*sz,own=Math.max(0,(c-(1-S)*this.hv)/S);this.lead0=soft(q)-q;if(S<.98){v0.x+=sx*(own-c);v0.z+=sz*(own-c)}if(leaves)v0.y=Math.max(v0.y,.6*(1-S)*this.hv)}}
    // Too fast for so short a way he slows it down, or it would go past its place and come back.
    {const l=Math.hypot(v0.x,v0.z),b=l>1e-6&&D>.01?(v0.x*sx+v0.z*sz)/l:1,on=l*Math.max(b,0);this.ax=this.az=0;if(acc){this.ax=acc.x*w*w;this.az=acc.z*w*w}else if(thigh){const a=(leaves?PUSH:10)*D;this.ax=a*sx;this.az=a*sz}if(on>2.2*D){const g=-Math.min(9*l,l*l/(2*Math.max(D,.02)))*smooth(on/Math.max(D,.02),2.2,3.4)/Math.max(l,1e-6);this.ax=g*v0.x;this.az=g*v0.z}}
    // Up he lifts the foot first and then brings it forward; down he brings it forward first and then lets it down. How much so is tried out.
    const early=leaves&&speed<.6*D?[0,.08,.16,.24,.32]:[0],late=to.y<p.y-.05?[0,.10,.20,.30]:[0,.08];
    for(const A of early)for(const B of late){
      const Y=this.try;Y[0]=p.y;Y[K]=to.y;
      for(let j=1;j<K;j++){
        const s=j/K,h=clamp((s-A)/(1-A-B)),x0=quint(p.x,A?0:v0.x*(1-B),A?0:this.ax*(1-B)**2,to.x,h),z0=quint(p.z,A?0:v0.z*(1-B),A?0:this.az*(1-B)**2,to.z,h),d0=(x0-p.x)*sx+(z0-p.z)*sz,on=this._lead(s,d0),d=d0+on,x=x0+sx*on,z=z0+sz*on,a=this.pitch(s),up=Math.max(0,-a),su=Math.sin(up),cu=Math.cos(up),toes=Math.sin(Math.max(0,a)),edge=Math.min(1,5*s,5*(1-s));
        let need=-1e9;for(const q of POINTS){const on=q<BALL?BALL-(BALL-q)*cu:q,lift=(q<BALL?(BALL-q)*su:0)+(q-HEEL)*toes,g=seen(d+on*k*turn,.5+.6*edge);if(g<=most&&g-lift*k>need)need=g-lift*k}
        low[j-1]=Math.max(need+CLEAR*k*edge,leaves&&s<(late.length>2?.3:.5)?p.y+Math.min((late.length>2?.03:.07)*k,.4*d):-1e9);top[j-1]=1e9;
        if(hip){hip(s,H);const r=Math.hypot(x-H.x,z-H.z),e=(.10+(up>0?.6*BALL*su:0))*k;if(thigh){const q=((x-H.x)*sx+(z-H.z)*sz)/k+AHEAD;top[j-1]=Math.max(low[j-1],H.y-(q<0?.30:Math.min(TOP,.30+1.1*q))*k-e)}else if(r<fold)top[j-1]=Math.max(low[j-1],H.y-Math.sqrt(fold*fold-r*r)-e);if(s>.12&&s<.9&&r<reach*.94)low[j-1]=Math.max(low[j-1],Math.min(H.y-Math.sqrt((reach*.985)**2-r*r)-e,Math.max(p.y,to.y)+.05))}
      }
      // No higher than he must.
      {let most=Math.max(p.y,to.y);for(let j=0;j<N;j++)if(low[j]>most)most=low[j];most+=.05*k;for(let j=0;j<N;j++)if(top[j]>most)top[j]=Math.max(most,low[j])}
      const E=taut(Y,v0.y,-.10*Math.abs(to.y-p.y)-.02),run=17.1*D*D/(1-A-B)**3,cost=E+run*.5;
      if(cost<best){best=cost;this.A=A;this.B=B;this.y.set(Y)}
    }
    this.vy1=-.10*Math.abs(to.y-p.y)-.02;return this;
  }
  /** Where the foot is at time u of the swing: p, v (per 1 of time) and a. */
  at(u){
    const {from,to,v0,A,B,y,p,v}=this,w=Math.max(1e-6,1-this.u0),s=clamp((u-this.u0)/w),c=1-A-B,h=clamp((s-A)/c),vx=A?0:v0.x*c,vz=A?0:v0.z*c,ax=A?0:this.ax*c*c,az=A?0:this.az*c*c;
    p.x=quint(from.x,vx,ax,to.x,h);p.z=quint(from.z,vz,az,to.z,h);v.x=quintV(from.x,vx,ax,to.x,h)/c/w;v.z=quintV(from.z,vz,az,to.z,h)/c/w;
    if(this.hv>0){const {sx,sz}=this,d=(p.x-from.x)*sx+(p.z-from.z)*sz,by=.01,on=this._lead(s,d),rate=(this._lead(s+by,d+(v.x*sx+v.z*sz)*w*by)-on)/by/w;p.x+=sx*on;p.z+=sz*on;v.x+=sx*rate;v.z+=sz*rate}
    const i=Math.min(K-1,Math.floor(s*K)),f=s*K-i,m=j=>j===0?v0.y/K:j===K?this.vy1/K:(y[j+1]-y[j-1])/2,m0=m(i),m1=m(i+1),D=y[i+1]-y[i];
    p.y=y[i]+f*(m0+f*((3*D-2*m0-m1)+f*(m0+m1-2*D)));v.y=(m0+f*(2*(3*D-2*m0-m1)+f*3*(m0+m1-2*D)))*K/w;
    this.u=u;this.a=this.pitch(s);return p;
  }
}
