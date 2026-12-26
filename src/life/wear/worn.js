// What he has on, felt with the hand: how far the worn cloth stands out from him all round at this moment. No hand of his, and
// no cloth that he holds, goes nearer than that (hold.js).
//   new Outline().feel(body)  → {far(x,y,z), clear(p,room)}; feel(body,true) and ease(k): it goes there bit by bit, or his elbow would jump
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/** The part of the body that hangs on him, or null in a test without cloth. */
export const clothOf=body=>body?.part?.('cloth')??null;
const LOW=.40,STEP=.05,HIGH=24,WAYS=24;
/** How far the worn cloth stands out from the middle of him, by height and side. Felt anew as often as it is asked to. */
export class Outline{
  constructor(){this.t=new Float64Array(HIGH*WAYS);this.to=new Float64Array(HIGH*WAYS);this.known=false;this.quick=1;this.pushed={}}
  feel(body,soft=false){
    const c=clothOf(body),t=this.to;if(!c?.tunic?.solver?.P)return this;t.fill(.10);const put=(x,y,z)=>{const h=(y-LOW)/STEP,j=Math.round(h);if(j<0||j>=HIGH)return;const r=Math.hypot(x,z),a=((Math.atan2(x,z)/(2*Math.PI)+1)*WAYS)%WAYS,i=a|0;for(const w of [i,(i+1)%WAYS]){const k=j*WAYS+w;if(r>t[k])t[k]=r}};
    const S=c.tunic.solver,part=S.wearing.part,P=S.P;for(let i=0;i<S.n;i++)if(part[i]!==1&&part[i]!==2&&!(Math.abs(P[4*i])>.24&&P[4*i+1]>1.1))put(P[4*i],P[4*i+1],P[4*i+2]);
    const m=c.mantle;if(m&&m.gone<1&&m.mesh.layers.mask){const M=m.h.solver;if(m.laid==='girt')for(let i=0;i<M.n;i++)put(M.P[4*i],M.P[4*i+1],M.P[4*i+2])}
    // Between two heights the wider one counts.
    if(!soft||!this.known)this.t.set(t);this.known=true;return this;
  }
  ease(k){const {t,to}=this;for(let i=0;i<t.length;i++)t[i]+=(to[i]-t[i])*k}
  far(x,y,z){const h=clamp((y-LOW)/STEP,0,HIGH-1.001),j=h|0,b=h-j,a=((Math.atan2(x,z)/(2*Math.PI)+1)*WAYS)%WAYS,i=a|0,f=a-i,k=(i+1)%WAYS,t=this.t,at=q=>t[q*WAYS+i]*(1-f)+t[q*WAYS+k]*f;return Math.max(b<.85?at(j):0,b>.15?at(j+1):0)}
  /** Moves p (a vector) straight out from the middle of him until it is so far from the cloth. Returns how far it was moved. */
  clear(p,room=.02){
    if(!this.known||p.y<LOW||p.y>1.44)return 0;const r=Math.hypot(p.x,p.z),want=this.far(p.x,p.y,p.z)+room;if(r>=want)return 0;const k=want/(r||1e-6);if(r<.01){p.z+=want;return want}p.x*=k;p.z*=k;return want-r;
  }
}
