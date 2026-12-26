// A cloth in his hands: folded on them, falling open, hanging from two fists, folded together again.
// Position based dynamics on a coarse net (a thread every four and a half centimetres). The same net is what the loom's own
// shader draws a smooth cloth through (held.js, game/hero-loom.js). No three.js here; metres in the space of his body.
//
//   const s=new Sheet({wide,high,neck,slot,sewn,grip,heavy})     sewn: a front and a back, open at the neck, the arms and below;
//                                  neck: half the width of its opening; slot: how far down from the shoulder the arm goes out
//   s.fold(L,R,out)                all of it folded in his hands: L and R the hands, out the way it lies from there
//   s.half s.rest s.open, s.fall(lead)     its three folds fall open, 0 to 1; lead: how firmly it still follows them
//   s.gather(L,R,k)                folded together again
//   s.step(dt,L,R,solid)           solid(p,i): moves a point out of what is not cloth
//   s.net(out)                     the threads for the shader: s.across by s.along places, four numbers each
const G=9.81,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
/** The packet: so wide to either side of the middle, so far from one length to the next. */
const HALF=.225,THICK=.0165;

export class Sheet{
  constructor({wide,high,neck=.163,slot=.238,sewn=false,grip=sewn?neck+.30*(wide/2-neck):.285,heavy=1,cols=23,rows=25}){
    this.wide=wide;this.high=high;this.sewn=sewn;this.grip=grip;this.neck=neck;this.slot=slot;this.hands=sewn?grip*.87:.218;this.heavy=heavy;this.C=cols;this.R=rows;this.layers=sewn?2:1;const m=this.m=cols*rows,n=this.n=m*this.layers;
    this.p=new Float64Array(3*n);this.q=new Float64Array(3*n);this.v=new Float64Array(3*n);this.t=new Float64Array(3*n);this.hold=new Float64Array(n).fill(1);this.fixed=new Int8Array(n);this.far=new Float64Array(n);this.off=new Float64Array(3*n);
    this.s=new Float64Array(n);this.y=new Float64Array(n);this.dx=wide/(cols-1);this.dy=high/(rows-1);this.time=0;this.out=[0,-.12,.99];this.open=this.half=this.rest=0;this.lead=0;
    for(let l=0;l<this.layers;l++)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=l*m+j*cols+i,s=(i/(cols-1)-.5)*wide,y=j*this.dy,far=Math.abs(s),side=Math.sign(s),d=Math.abs(far-grip);this.s[k]=s;this.y[k]=y;this.far[k]=Math.hypot(far-grip,y)*1.015+.004;
      // What a fist has gathered.
      if(d<.052&&y<.05){this.fixed[k]=side;this.off[3*k]=(s-side*grip)*.42;this.off[3*k+1]=.016-y*.9;this.off[3*k+2]=(i%2?.010:-.006)-(l?.010:0)}
    }
    this.threads();this.o=new Float64Array(3*n);this.across=cols+2;this.along=(rows+2)*this.layers;
  }
  /** Which points hold each other, how far apart, how firmly; 1: only against being pushed together (what makes a fold broad). */
  threads(){
    const {C,R,m,dx,dy}=this,a=[],b=[],len=[],firm=[],push=[],tie=(i,j,l,f,p=0)=>{a.push(i);b.push(j);len.push(l);firm.push(f);push.push(p)},D=Math.hypot(dx,dy);
    for(let l=0;l<this.layers;l++){const at=(i,j)=>l*m+j*C+i;
      for(let j=0;j<R;j++)for(let i=0;i<C;i++){
        if(i+1<C)tie(at(i,j),at(i+1,j),dx,1);if(j+1<R)tie(at(i,j),at(i,j+1),dy,1);
        if(i+1<C&&j+1<R){tie(at(i,j),at(i+1,j+1),D,.22);tie(at(i+1,j),at(i,j+1),D,.22)}
        if(i+2<C)tie(at(i,j),at(i+2,j),dx*1.7,.30*this.heavy,1);if(j+2<R)tie(at(i,j),at(i,j+2),dy*1.97,.8,1);
        if(j+4<R)tie(at(i,j),at(i,j+4),dy*3.86,.5,1);
      }}
    this.a=Uint16Array.from(a);this.b=Uint16Array.from(b);this.len=Float64Array.from(len);this.firm=Float64Array.from(firm);this.push=Uint8Array.from(push);
    // Sewn on the shoulders beside the neck, and at the sides from below the arms.
    const sew=[];if(this.sewn){for(let i=0;i<C;i++)if(Math.abs(this.s[i])>this.neck)sew.push(i,m+i);for(let j=0;j<R;j++)if(this.y[j*C]>this.slot)sew.push(j*C,m+j*C,j*C+C-1,m+j*C+C-1)}this.sew=Uint16Array.from(sew);
  }

  // ---- folded ----
  /**
   * Where point k lies in the packet, from the middle between his hands: along the hands, away from them, upwards. The sides are
   * laid in, then it is halved, and halved again. half, rest: how far the last and the first of these folds have fallen open, 0 to 1.
   */
  packet(k,to){
    const {half,rest,open}=this,H=this.high,Q=H/4,y=this.y[k],s=this.s[k],far=Math.abs(s),side=Math.sign(s),over=Math.max(0,far-HALF),low=y>H/2,T=THICK;let along,up,f1=0;
    if(half<1){const c=low?H-y:y,e=low?T:0;if(c<Q){along=c;up=e}else{const f=f1=Math.PI*(1-half),x=c-Q,n=Math.cos(f),m=Math.sin(f);along=Q+x*n-e*m+T*1.2*m*Math.min(1,x/.03);up=x*m+e*n+3*T*(1-half)*Math.min(1,x/.035)}}
    else if(low){const f=f1=Math.PI*(1-rest),x=y-H/2;along=H/2+x*Math.cos(f);up=x*Math.sin(f)+T*(1-rest)*Math.min(1,x/.035)}else{along=y;up=0}
    // The other side of it: beneath, wherever that has got to.
    if(this.sewn&&k>=this.m){const w=half<1&&low?-.0075:.0075;along+=w*Math.sin(f1);up-=w*Math.cos(f1)}
    const a=Math.PI*(1-open);to[0]=side*(Math.min(far,HALF)+over*Math.cos(a));to[1]=along;to[2]=up+(over?Math.min(1,over/.04)*T*(side>0?.42:.26)*(1-open)+Math.sin(a)*over*.8:0);
  }
  /**
   * How it hangs from two fists that are nearer to each other than the cloth between them is wide: a few broad folds run down from
   * each fist, the edge between them sags, and what is outside of the hands falls in steps beside them. As packet().
   */
  hang(k,to){
    if(this.sewn)return this.garment(k,to);
    const g=this.grip,s=this.s[k],y=this.y[k],far=Math.abs(s),side=Math.sign(s),v=y/this.high,behind=this.sewn&&k>=this.m,in_=Math.min(far,g),out=Math.max(0,far-g),m=in_/g;
    // The two sides are never alike.
    const odd=side>0?.35:-.25,wave=Math.PI*2*((far-g)/(.175+.05*v)+odd*v*v),deep=(.012+.030*ease(v*2.2))*(out?1.15:.62+.38*m),sag=(1-m*m)*.055*(1-.45*v);
    to[0]=side*(in_*(.80+.07*v)+out*(.44+.10*v))+Math.sin(wave)*.014*side*v;to[1]=y*(1-.02*v)+sag+out*(.74-.16*v);
    to[2]=deep*Math.cos(wave)+.016*Math.sin(s*7+y*3)*v-out*.12+.02*v;
  }
  /**
   * A tunic held up by the seams of its shoulders, as it was sewn: between his fists the neck, its front edge hanging lower than the
   * back, so that one sees into it; outside of them the shoulders go on and fall as sleeves; below the arms the width of it lies
   * in a few deep folds. As packet().
   */
  garment(k,to){
    const {neck:N,grip:g,hands:H}=this,half=this.wide/2,s=this.s[k],y=this.y[k],a=Math.abs(s),side=Math.sign(s),v=y/this.high,behind=k>=this.m;let x,d,lip=0;
    if(a<=N){const u=a/N,c=Math.pow(1-u*u,.8);x=u*(H-(g-N)*.94);d=.010+(behind?.030:.118)*c;lip=(behind?-.030:.016)*c}else if(a<=g){x=H-(g-a)*.94;d=.010*(g-a)/(g-N)}else{x=H+(a-g)*.82;d=(a-g)*.57}
    // The two sides are never alike, and what is behind goes with what is before.
    const e=ease(y/.44),down=1-.62*ease(y/.62),in_=a*.655*(1+.07*v),odd=side>0?.9:.2,wave=Math.cos(Math.PI*2*(s/.205+.10*Math.sin(5*s+1.3)+.10*odd*v)),deep=(.006+.027*ease(y/.34))*(.80+.20*Math.sin(9*s+2));
    to[0]=side*(x+(in_-x)*e)+.010*side*v*Math.sin(7*y);to[1]=y*.992+d*down;
    to[2]=deep*wave*(behind?.45:1)-.085*(a/half)**2*(.4+.6*e)+lip*(1-ease(y/.20))-(behind?.030+.026*ease(y/.12)+.010*v:0)+.02*v;
  }
  /** Everything in the packet: for as long as nothing has been let go. */
  fold(L,R,out){this.out=out;const {p,q,v,n}=this;this.aim(L,R);for(let k=0;k<n;k++){this.hold[k]=1}p.set(this.t);q.set(p);v.fill(0)}
  /** The packet as it lies in his hands now. give: 0 to 1, how much it sags between them and falls over in front: wool is no board. */
  aim(L,R){
    const {t,n,out,give=0}=this,mx=(L[0]+R[0])/2,my=(L[1]+R[1])/2,mz=(L[2]+R[2])/2;let ax=L[0]-R[0],ay=L[1]-R[1],az=L[2]-R[2];const w=Math.hypot(ax,ay,az)||1;ax/=w;ay/=w;az/=w;
    // up = out × along
    const ux=out[1]*az-out[2]*ay,uy=out[2]*ax-out[0]*az,uz=out[0]*ay-out[1]*ax,to=T3,wide=Math.min(1.14,w/(2*.218)),hung=Math.max(.8,Math.min(1.3,w/(2*this.hands)));
    for(let k=0;k<n;k++){this.packet(k,to);const o=this.open;if(o>0){this.hang(k,TH);const e=o*o*(3-2*o);TH[0]*=hung/wide;for(let c=0;c<3;c++)to[c]+=(TH[c]-to[c])*e}const x=to[0]*wide,a=to[1]-.022,u=to[2];let sag=0;if(give>0){const c=2*x/w,f=Math.max(0,a-.07);sag=give*(.050*Math.max(-.4,1-c*c)+1.15*f*f+.0045*Math.sin(17*x+1.3)*Math.sin(23*a+.6)*Math.min(1,f*20))}
      t[3*k]=mx+ax*x+out[0]*a+ux*u;t[3*k+1]=my+ay*x+out[1]*a+uy*u-sag;t[3*k+2]=mz+az*x+out[2]*a+uz*u}
  }
  /** From here on it falls open: drawn to where the folds let it go (aim, half, rest, open), less and less firmly. */
  fall(lead){if(!this.lead&&lead)this.hold.fill(0);this.lead=lead}
  /** Folded together again, over the time in which k goes from 0 to 1. */
  gather(L,R,k){this.open=this.half=this.rest=1-ease(k*1.25);this.aim(L,R);this.back=k}

  // ---- time ----
  step(dt,L,R,solid=null){
    // Never less than a two hundred and fortieth: what is put right in a shorter time than that would be a blow.
    this.due=(this.due??0)+dt;if(!(this.due>1/300))return;dt=this.due;this.due=0;const n=Math.max(1,Math.min(8,Math.round(dt*240))),h=dt/n,l0=this.l0??=[...L],r0=this.r0??=[...R];
    for(let k=1;k<=n;k++){const u=k/n;for(let c=0;c<3;c++){L3[c]=l0[c]+(L[c]-l0[c])*u;R3[c]=r0[c]+(R[c]-r0[c])*u}this.sub(h,L3,R3,k%2||k===n?solid:null)}
    for(let c=0;c<3;c++){l0[c]=L[c];r0[c]=R[c]}
  }
  sub(h,L,R,solid){
    const {p,q,v,t,n,fixed,hold,off,lead,back=0}=this,air=Math.exp(-1.15*h),fall=G*h;this.time+=h;const T=this.time,gather=back>0?1-Math.exp(-(4+60*back)*h):lead>0?1-Math.exp(-lead*h):0;
    // The wind of a street between houses: it hardly moves the wool.
    const wx=.16*Math.sin(T*.9)+.10*Math.sin(T*2.3+1),wz=.20*Math.sin(T*1.13+.6);
    for(let k=0;k<n;k++){
      const a=3*k;q[a]=p[a];q[a+1]=p[a+1];q[a+2]=p[a+2];
      if(hold[k]>=1){p[a]=t[a];p[a+1]=t[a+1];p[a+2]=t[a+2];continue}
      const y=this.y[k];v[a]=v[a]*air+wx*y*h;v[a+1]=v[a+1]*air-fall;v[a+2]=v[a+2]*air+wz*y*h;p[a]+=v[a]*h;p[a+1]+=v[a+1]*h;p[a+2]+=v[a+2]*h;
    }
    const pins=()=>{for(let k=0;k<n;k++){const f=fixed[k];if(!f||hold[k]>=1)continue;const H=f>0?L:R,a=3*k;p[a]=H[0]+off[a];p[a+1]=H[1]+off[a+1];p[a+2]=H[2]+off[a+2]}};
    pins();
    const {a,b,len,firm,push,far}=this,S=this.still??=new Uint8Array(n);for(let k=0;k<n;k++)S[k]=fixed[k]||hold[k]>=1?1:0;
    for(let e=0;e<a.length;e++){
      const i=a[e],j=b[e],si=S[i],sj=S[j];if(si&&sj)continue;const I=3*i,J=3*j,x=p[J]-p[I],y=p[J+1]-p[I+1],z=p[J+2]-p[I+2],d2=x*x+y*y+z*z,l=len[e];if(push[e]&&d2>=l*l)continue;
      const d=Math.sqrt(d2)||1e-6,w=(d-l)/d*firm[e]/(si||sj?1:2);if(!si){p[I]+=x*w;p[I+1]+=y*w;p[I+2]+=z*w}if(!sj){p[J]-=x*w;p[J+1]-=y*w;p[J+2]-=z*w}
    }
    // Nothing hangs farther from his fist than there is cloth between.
    if(!back)for(let k=0;k<n;k++){if(S[k])continue;const H=this.s[k]>0?L:R,I=3*k,x=p[I]-H[0],y=p[I+1]-H[1],z=p[I+2]-H[2],d=Math.sqrt(x*x+y*y+z*z),l=far[k];if(d>l){const w=l/d;p[I]=H[0]+x*w;p[I+1]=H[1]+y*w;p[I+2]=H[2]+z*w}}
    // Firm at the shoulders, where the seams hold it, and freer towards the hem: there it swings.
    if(gather)for(let k=0;k<n;k++){const I=3*k,g=back>0||this.open<1?gather:gather*(1-.80*ease(this.y[k]/this.high));p[I]+=(t[I]-p[I])*g;p[I+1]+=(t[I+1]-p[I+1])*g;p[I+2]+=(t[I+2]-p[I+2])*g}
    // The back stays behind the front, a finger's breadth.
    if(this.sewn){const m=this.m;for(let k=0;k<m;k++){const I=3*k,J=3*(k+m),d=p[I+2]-p[J+2]-.022;if(d<0&&!S[k]&&!S[k+m]){p[I+2]-=d*.5;p[J+2]+=d*.5}}}
    const {sew}=this;for(let e=0;e<sew.length;e+=2){const I=3*sew[e],J=3*sew[e+1];if(S[sew[e]]||S[sew[e+1]])continue;for(let c=0;c<3;c++){const w=(p[I+c]+p[J+c])/2;p[I+c]=w;p[J+c]=w}}
    if(solid)for(let k=0;k<n;k++)if(!S[k])solid(p,3*k,k>=this.m);
    const s=1/h,top=9;for(let k=0;k<n;k++){const I=3*k;let x=(p[I]-q[I])*s,y=(p[I+1]-q[I+1])*s,z=(p[I+2]-q[I+2])*s;const d=Math.hypot(x,y,z);if(d>top){const w=top/d;x*=w;y*=w;z*=w}v[I]=x;v[I+1]=y;v[I+2]=z}
  }

  // ---- drawn ----
  /** As it is drawn: without the small steps from thread to thread that are the net's and not the cloth's. */
  even(){const {p,o,C,R,m}=this,w=3*C;o.set(p);for(let l=0;l<this.layers;l++)for(let j=1;j<R-1;j++){const a=3*(l*m+j*C);for(let i=a;i<a+w;i++)o[i]=.5*p[i]+.25*(p[i-w]+p[i+w])}}
  /** The threads as the loom's shader wants them: from the hem up, a row and a column more on every side, where the cloth goes on as it came. */
  net(out){
    const {o,C,R,m,across:w}=this;this.even();
    for(let l=0;l<this.layers;l++){const at=l*(R+2);
      for(let j=0;j<R;j++){const r=at+R-j;for(let i=0;i<C;i++){const a=3*(l*m+j*C+i),b=4*(r*w+i+1);out[b]=o[a];out[b+1]=o[a+1];out[b+2]=o[a+2];out[b+3]=0}
        const e=4*(r*w);for(let c=0;c<3;c++){out[e+c]=2*out[e+4+c]-out[e+8+c];const f=e+4*(C+1);out[f+c]=2*out[f-4+c]-out[f-8+c]}out[e+3]=out[e+4*(C+1)+3]=0}
      for(let i=0;i<w;i++)for(const [r,a,b] of [[at,at+1,at+2],[at+R+1,at+R,at+R-1]])for(let c=0;c<4;c++)out[4*(r*w+i)+c]=2*out[4*(a*w+i)+c]-out[4*(b*w+i)+c]}
    return out;
  }
  /** For tests: the longest thread against what it should be, and how far front to back it goes. */
  get strain(){let s=0;for(let e=0;e<this.a.length;e++){if(this.firm[e]<1)continue;const I=3*this.a[e],J=3*this.b[e],p=this.p;s=Math.max(s,Math.hypot(p[I]-p[J],p[I+1]-p[J+1],p[I+2]-p[J+2])/this.len[e])}return s}
  get depth(){let a=9,b=-9;for(let k=0;k<this.n;k++){const z=this.p[3*k+2];a=Math.min(a,z);b=Math.max(b,z)}return b-a}
}
const T3=[0,0,0],TH=[0,0,0],L3=[0,0,0],R3=[0,0,0];
export {ease};
