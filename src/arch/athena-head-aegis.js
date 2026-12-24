// The aegis as a short collar of overlapping gold scales edged with snakes, the
// long locks that fall forward on it, earrings and necklace. Varvakeion
// statuette (Athens NM 129); gem of Aspasios (Rome); gold medallions from Kul
// Oba (Hermitage). Conjectural: number and cut of the scales and snakes.
import {CatmullRomCurve3,Vector3} from 'three';
import {ellipsoid,surface,tube} from './geom.js';

const {PI,sin,cos,abs,sqrt,exp,min,max,pow,atan2,hypot,floor}=Math,deg=PI/180;
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// How far the dressed body reaches in every direction from a point inside the
// breast. The collar is laid on this, so it fits whatever drapery lies below.
const C=[.20,7.22,.22],NA=144,NE=80,LO=-62*deg,HI=74*deg;
export function chest(body){
  const p=body.attributes.position,f=body.attributes.finish,ix=body.index.array,far=new Float32Array(NA*NE);
  const put=(x,y,z)=>{
    const dx=x-C[0],dy=y-C[1],dz=z-C[2],r=hypot(dx,dy,dz);if(r>1.35)return;
    const e=floor((Math.asin(dy/r)-LO)/(HI-LO)*NE);if(e<0||e>=NE)return;
    const a=(floor((atan2(dx,dz)/(2*PI)+1)*NA)%NA+NA)%NA,k=e*NA+a;if(r>far[k])far[k]=r;
  };
  const A=new Vector3(),B=new Vector3(),D=new Vector3();
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],d=ix[i+2],y=p.getY(a);
    if(y<6.0||y>8.15||abs(p.getX(a)-C[0])>1.35||f.getX(a)>.5)continue;
    A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);D.fromBufferAttribute(p,d);
    const n=min(12,Math.ceil(max(A.distanceTo(B),A.distanceTo(D),B.distanceTo(D))/.022));
    for(let s=0;s<=n;s++)for(let t=0;s+t<=n;t++){const u=s/n,v=t/n,w=1-u-v;put(A.x*w+B.x*u+D.x*v,A.y*w+B.y*u+D.y*v,A.z*w+B.z*u+D.z*v)}
  }
  // Fill what no fold reaches, then let the leather lie from ridge to ridge.
  let g=far;const at=(q,a,e)=>q[min(NE-1,max(0,e))*NA+(a+NA)%NA];
  for(let k=0;k<60;k++){const h=g.slice();let open=0;for(let e=0;e<NE;e++)for(let a=0;a<NA;a++)if(!g[e*NA+a]){let s=0,n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const w=at(g,a+i,e+j);if(w){s+=w;n++}}if(n)h[e*NA+a]=s/n;else open=1}g=h;if(!open)break}
  const blur=(q,k)=>{for(;k--;){const h=new Float32Array(q.length);for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){let s=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)s+=at(q,a+i,e+j)*(2-abs(i))*(2-abs(j));h[e*NA+a]=s/16}q=h}return q};
  let top=blur(g,5);
  for(let k=0;k<6;k++)top=blur(top.map((v,i)=>max(v,g[i])),2);
  // The cloak makes one shoulder higher than the other. The collar evens that out.
  const own=top;top=blur(own.map((v,i)=>{const e=floor(i/NA),a=i%NA;return max(v,.55*v+.45*own[e*NA+NA-1-a])}),2);
  return (a,e)=>{
    const x=((a/(2*PI)+2)*NA-.5)%NA,y=min(NE-1.001,max(0,(e-LO)/(HI-LO)*NE-.5)),i=floor(x),j=floor(y),u=x-i,v=y-j;
    return (at(top,i,j)*(1-u)+at(top,i+1,j)*u)*(1-v)+(at(top,i,j+1)*(1-u)+at(top,i+1,j+1)*u)*v;
  };
}
const NECK=59*deg;
const low=a=>{const c=cos(a);return (21-63*pow(max(0,c),1.15)-40*max(0,-c))*deg};
// The throat is a true ring round the neck, whatever the dress does below it.
const RING=[.165,7.70,.235,.335,.350];
// A place on the collar: round the neck, from the throat (0) to the hem (1), and so far off the cloth.
function lie(field,a,s,out){
  const e=NECK+(low(a)-NECK)*s,r=field(a,e);
  out[0]=C[0]+sin(a)*cos(e)*r;out[1]=C[1]+sin(e)*r;out[2]=C[2]+cos(a)*cos(e)*r;
  const w=1-ease(-.05,.42,s);if(w>0){const g=.42*max(0,s),x=RING[0]+sin(a)*(RING[3]+g),y=RING[1]-(s<0?1.1*s:.40*s)-.045*cos(a),z=RING[2]+cos(a)*(RING[4]+g);out[0]+=(x-out[0])*w;out[1]+=(y-out[1])*w;out[2]+=(z-out[2])*w}
  return out;
}
// The lie of the collar and the way out of it, taken once on a fine net.
const GA=240,GS=58,S0=-.10,S1=1.35;
export function collar(field){
  const net=new Float32Array(GA*(GS+1)*6),q=[0,0,0],da=2*PI/GA,ds=(S1-S0)/GS,put=(i,j)=>6*(j*GA+(i+GA)%GA);
  for(let j=0;j<=GS;j++)for(let i=0;i<GA;i++){lie(field,i*da,S0+j*ds,q);net.set(q,put(i,j))}
  for(let j=0;j<=GS;j++)for(let i=0;i<GA;i++){
    const l=put(i-1,j),r=put(i+1,j),t=put(i,max(0,j-1)),b=put(i,min(GS,j+1)),o=put(i,j),a=i*da;
    const ax=net[r]-net[l],ay=net[r+1]-net[l+1],az=net[r+2]-net[l+2],bx=net[b]-net[t],by=net[b+1]-net[t+1],bz=net[b+2]-net[t+2];
    const x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax,h=(hypot(x,y,z)||1)*(x*sin(a)+y*.6+z*cos(a)<0?-1:1);net[o+3]=x/h;net[o+4]=y/h;net[o+5]=z/h;
  }
  return net;
}
export function onCollar(net,a,s,off,out){
  const x=((a/(2*PI)+3)%1)*GA,y=min(GS-1e-4,max(0,(s-S0)/(S1-S0)*GS)),i=floor(x),j=floor(y),u=x-i,v=y-j,n=(i+1)%GA;
  const A=6*(j*GA+i%GA),B=6*(j*GA+n),D=A+6*GA,E=B+6*GA,wa=(1-u)*(1-v),wb=u*(1-v),wd=(1-u)*v,we=u*v;
  for(let k=0;k<3;k++)out[k]=net[A+k]*wa+net[B+k]*wb+net[D+k]*wd+net[E+k]*we+off*(net[A+3+k]*wa+net[B+3+k]*wb+net[D+3+k]*wd+net[E+3+k]*we);
  return out;
}
export function addAegis(mb,field,seat=null){
  const mid=seat&&onCollar(field,seat.a,seat.s,.04,[0,0,0]),c=[0,0,0];
  const on=(a,s,off,out)=>onCollar(field,a,s,off,out);
  surface(mb,(u,v,out)=>on((u-.5)*2*PI,v*1.015-.01,.022,out),120,14,{closedU:true,flip:true,aux:()=>[.42,0,0,0]});
  const rows=10,n=56,w=2*PI/n;
  for(let r=rows-1;r>=0;r--)for(let k=0;k<n;k++){
    const a=(k+(r%2)*.5)*w-PI,root=(r-.32)/rows,len=1.42/rows,turn=(((k*7+r*13)%11)/11-.5)*.05;
    // None under the Medusa: her setting lies on the leather.
    if(mid){on(a,root+len*.62,.04,c);if(hypot(c[0]-mid[0],c[1]-mid[1],c[2]-mid[2])<.172)continue}
    surface(mb,(u,v,out)=>{
      const q=u*2-1,t=v,b=t<.42?.86+.14*sin(t/.42*PI/2):sqrt(max(0,1-pow((t-.42)/.58,2.1)));
      const lift=.026+.030*t-.010*q*q*b+.0085*exp(-((q/.13)**2))*sin(PI*min(1,t*1.02))+.0045*ease(.72,.92,max(abs(q)*(.55+.45*t),t));
      on(a+(q*b*.535+turn*t)*w,root+len*t,lift,out);
    },4,5,{flip:true,aux:(u,v)=>{const q=abs(u*2-1);return [min(.98,.34+.62*ease(.18,.70,v)-.10*q*q),0,0,0]}});
  }
  // Hem and throat: a twisted cord.
  for(const [s,r] of [[1,.026],[.0,.022]])tube(mb,(t,out)=>on((t-.5)*2*PI,s,.034,out),t=>r*(.86+.22*abs(sin(t*PI*96))),288,6,{aux:t=>[.62+.34*abs(sin(t*PI*96)),0,0,0]});
  // The snakes come out from under the hem and curl back on it, the left side as the right.
  const m=30,hook=new CatmullRomCurve3([[0,-.075],[0,-.005],[.020,.052],[.066,.078],[.106,.050],[.100,.004],[.118,-.040]].map(q=>new Vector3(q[0],q[1],0))),h=new Vector3();
  for(let k=0;k<m;k++){
    const a0=(k+.5)*2*PI/m-PI,dir=a0<0?-1:1,big=.92+.16*abs(sin(abs(a0)*5.3)),e=.02;
    const p=on(a0,1,.03,[0,0,0]),q=on(a0+e,1,.03,[0,0,0]),r=on(a0,1+e,.03,[0,0,0]),la=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/e,ls=hypot(r[0]-p[0],r[1]-p[1],r[2]-p[2])/e;
    snake(mb,field,(t,o)=>{hook.getPoint(t,h);const s=1+h.y*big/ls;o[0]=a0+dir*(h.x-.055)*big/la;o[1]=s;o[2]=.016+.040*(1-ease(.99,1.05,s))+.016*ease(.7,1,t)},.0155*big);
  }
}
// A snake that lies on the collar: way(t) gives the angle, the share of the depth and
// how high the ground is there. The body touches it; the head is a flat wedge with eyes.
export function snake(mb,field,way,r){
  const w=[0,0,0],T=new Vector3(),N=new Vector3(),S=new Vector3(),P=new Vector3(),Q=new Vector3();
  const line=(t,out)=>{way(t,w);return onCollar(field,w[0],w[1],w[2]+r*.8,out)};
  tube(mb,line,t=>r*(.42+.58*ease(0,.30,t))*(1-.22*ease(.80,1,t)),26,7,{aux:t=>[.48+.44*ease(0,.35,t),0,0,0]});
  way(1,w);P.fromArray(onCollar(field,w[0],w[1],w[2]+r*.8,[0,0,0]));Q.fromArray(onCollar(field,w[0],w[1],w[2]+r*.8+.1,[0,0,0]));N.subVectors(Q,P).normalize();
  T.copy(P).sub(Q.fromArray(line(.95,[0,0,0]))).normalize();S.crossVectors(T,N).normalize();N.crossVectors(S,T);
  const L=r*4.4,wide=t=>r*(t<.38?.78+.86*ease(0,.38,t):1.64-1.02*ease(.38,1,t))*sqrt(max(0,1-pow(max(0,(t-.82)/.18),2)));
  surface(mb,(u,v,out)=>{const a=u*2*PI,t=-.04+1.04*v,b=wide(max(0,t)),c=cos(a),s=sin(a),hi=b*(s>0?.62:.44)*(1-.18*t);for(let k=0;k<3;k++)out[k]=P.getComponent(k)+T.getComponent(k)*L*t+S.getComponent(k)*c*b+N.getComponent(k)*(s*hi+r*.10)},12,12,{closedU:true,flip:true,aux:(u,v)=>[.70+.25*max(0,sin(u*2*PI)),0,0,0]});
  for(const k of [-1,1]){mb.push().translate(P.x+T.x*L*.50+S.x*k*r*.98+N.x*r*.62,P.y+T.y*L*.50+S.y*k*r*.98+N.y*r*.62,P.z+T.z*L*.50+S.z*k*r*.98+N.z*r*.62);ellipsoid(mb,r*.24,r*.24,r*.24,6,4,[.97,0,0,0]);mb.pop()}
}

// A long lock, turned on itself like a rope of two strands.
function lock(mb,points,width,turns,phase,out3){
  const c=new CatmullRomCurve3(points),p=new Vector3(),q=new Vector3(),T=new Vector3(),S=new Vector3(),N=new Vector3();
  surface(mb,(u,v,o)=>{
    c.getPoint(v,p);c.getPoint(min(1,v+.01),q);c.getPoint(max(0,v-.01),T);T.subVectors(q,T).normalize();
    N.copy(out3).addScaledVector(T,-out3.dot(T)).normalize();S.crossVectors(T,N);
    const a=u*2*PI,b=a-(v*turns*2*PI+phase),two=abs(cos(b)),strand=.060*cos(a*9-v*turns*4*PI),taper=(.35+.65*ease(0,.07,v))*(1-.80*pow(ease(.70,1,v),1.4));
    const r=width*taper*(.62+.44*pow(two,.75)+strand*two),curl=width*.34*sin(v*turns*2*PI+phase)*ease(.10,.4,v);
    for(let k=0;k<3;k++)o[k]=p.getComponent(k)+S.getComponent(k)*(cos(a)*r+curl)+N.getComponent(k)*sin(a)*r;
  },18,84,{closedU:true,flip:true,aux:(u,v)=>{const b=u*2*PI-(v*turns*2*PI+phase);return [.42+.52*pow(abs(cos(b)),.8),0,0,0]}});
}
export function addLocks(mb,field,headFrame){
  const root=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(headFrame),on=(a,s,off)=>new Vector3(...onCollar(field,a,s,off,[0,0,0]));
  for(const k of [-1,1])for(const [a0,a1,end,x,z,w,turns,ph] of [[43,31,.84,.375,-.60,.052,6,.3],[63,50,.86,.40,-.70,.046,5.5,1.7]]){
    const pts=[root(k*(x-.08),-.20,z),root(k*x,-.46,z+.02),root(k*(x-.002),-.60,z+.05).lerp(on(k*a0*deg,.26,.15),.22),...Array.from({length:9},(_,i)=>{const t=i/8;return on(k*(a0+(a1-a0)*t+2.2*sin(t*7+x*20))*deg,.26+(end-.26)*t,.150-.030*t*t)})];
    lock(mb,pts,w,turns,ph*k,new Vector3(k*sin(50*deg),.12,cos(50*deg)).normalize());
  }
}
const petal=(mb,r,h)=>surface(mb,(u,v,out)=>{const a=u*2*PI,s=1-v,p=abs(cos(a*4)),R=r*s*(s>.45?.80+.20*pow(p,.6):.9);out[0]=sin(a)*R;out[1]=cos(a)*R;out[2]=h*(.55+.45*cos(s*PI*2.2)*(s>.45?.6+.4*p:1))*(s>.985?0:1)},40,8,{closedU:true,flip:true,aux:(u,v)=>[.62+.34*pow(abs(cos(u*8*PI)),.6),0,0,0]});
// Aspasios: a disc in the lobe and a long pendant on it; round the neck a cord of drops.
export function addJewels(mb,headFrame,ears,neck){
  mb.push().apply(headFrame);
  for(const k of [-1,1]){
    mb.push().translate(...ears[k]).rotateY(k*50*deg);
    petal(mb,.066,.020);
    mb.push().translate(0,-.150,.006);surface(mb,(u,v,out)=>{const a=u*2*PI,y=.105-v*.225,r=v<.12?.010+.05*v:.016+.026*sin(PI*pow((v-.12)/.88,1.6))*1.0;out[0]=sin(a)*r*(v>.99?.1:1);out[1]=y;out[2]=cos(a)*r*(v>.99?.1:1)},16,22,{closedU:true,flip:true,aux:(u,v)=>[.80+.16*sin(v*30)**2,0,0,0]});mb.pop();
    for(const s of [-1,1]){tube(mb,(t,out)=>{out[0]=s*.042;out[1]=-.030-.105*t;out[2]=.010},t=>.0042+.0035*abs(sin(t*PI*7)),42,5,{aux:()=>[.9,0,0,0]});mb.push().translate(s*.042,-.150,.010);ellipsoid(mb,.0125,.020,.0125,8,6,[.94,0,0,0]);mb.pop()}
    mb.pop();
  }
  mb.pop();
  // The necklace lies where the neck meets the collar.
  if(neck){const n=44;for(let i=0;i<n;i++){const a=(i/n-.5)*2*PI,p=neck(a,0,[0,0,0]);mb.push().translate(...p).rotateY(a);ellipsoid(mb,.023,.021,.017,8,6,[.92,0,0,0]);
    if(cos(a)>-.15){mb.translate(0,-.050,.010);surface(mb,(u,v,out)=>{const b=u*2*PI,r=.0165*sin(PI*pow(v,.62))+.0015;out[0]=sin(b)*r;out[1]=.034-.080*v;out[2]=cos(b)*r},9,9,{closedU:true,flip:true,aux:()=>[.90,0,0,0]})}mb.pop()}}
}
