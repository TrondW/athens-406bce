// Captured Persian arms on a rough post, as trophies are drawn on Attic pots
// and on the parapet of Nike: a lopped trunk with a crossbar, dressed like a
// man who is not there. What hung before the Promachos is conjecture. The
// arms follow Herodotos (7.61): sleeved tunics, corselets of scales like those
// of a fish, soft caps, wicker shields, short spears, quivers and a dagger.
// Metres; the front looks along +z.
import {MeshBuilder} from './geom.js';
import {mulberry32} from '../core/rng.js';

const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
// A surface over u and v, smooth, with its outer side to the right of `out`.
function skin(m,at,nu,nv,out,tone=()=>1){
  const e=1e-3,P=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=i/nu,v=j/nv,p=at(u,v),a=at(u+e,v),b=at(u-e,v),c=at(u,v+e),d=at(u,v-e);
    const U=a.map((t,k)=>t-b[k]),V=c.map((t,k)=>t-d[k]);
    let n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];const l=Math.hypot(...n)||1;n=n.map(t=>t/l);
    P.push([p,n]);
  }
  const mid=P[Math.floor(nu/2)*(nv+1)+Math.floor(nv/2)],s=mid[1].reduce((t,q,k)=>t+q*out(mid[0])[k],0)<0?-1:1;
  const id=P.map(([p,n],k)=>m.v(...p,...n.map(t=>t*s),[0,0,tone(Math.floor(k/(nv+1))/nu,k%(nv+1)/nv),0]));
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=id[i*(nv+1)+j],b=id[(i+1)*(nv+1)+j],c=id[(i+1)*(nv+1)+j+1],d=id[i*(nv+1)+j+1];s>0?m.q(a,b,c,d):m.q(a,d,c,b)}
}
const from=(x,y,z)=>p=>[p[0]-x,p[1]-y,p[2]-z];
// A pole through points, each [x,y,z,radius], a little out of round.
function pole(m,pts,sides=9,rough=.06,seed=1){
  const n=pts.length-1,at=(u,v)=>{
    const t=clamp(v)*n,i=Math.min(n-1,Math.floor(t)),f=t-i,A=pts[i],B=pts[i+1],q=A.map((a,k)=>a+(B[k]-a)*f),a=u*TAU;
    const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d),w=d.map(x=>x/l),h=Math.abs(w[1])>.8?[1,0,0]:[0,1,0];
    let s=[w[1]*h[2]-w[2]*h[1],w[2]*h[0]-w[0]*h[2],w[0]*h[1]-w[1]*h[0]];const sl=Math.hypot(...s);s=s.map(x=>x/sl);
    const r2=[w[1]*s[2]-w[2]*s[1],w[2]*s[0]-w[0]*s[2],w[0]*s[1]-w[1]*s[0]],r=q[3]*(1+rough*Math.sin(3*a+seed+v*9)+rough*.6*Math.sin(5*a-v*14+seed));
    return [0,1,2].map(k=>q[k]+r*(Math.cos(a)*s[k]+Math.sin(a)*r2[k]));
  };
  const c=pts[Math.floor(n/2)],e=pts[Math.floor(n/2)+1]??c;
  skin(m,at,sides,Math.max(n*2,2),p=>{const d=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l2=d.reduce((s,x)=>s+x*x,0)||1,t=((p[0]-c[0])*d[0]+(p[1]-c[1])*d[1]+(p[2]-c[2])*d[2])/l2;return [p[0]-c[0]-d[0]*t,p[1]-c[1]-d[1]*t,p[2]-c[2]-d[2]*t]});
  // Closed at the ends.
  for(const [v,q] of [[0,pts[0]],[1,pts[n]]])for(let i=0;i<sides;i++){
    const A=at(i/sides,v),B=at((i+1)/sides,v),C=q.slice(0,3);m.triP(...(v?[A,B,C]:[B,A,C]));m.triP(...(v?[B,A,C]:[A,B,C]));
  }
}

const BAR=2.10;
export function trophy(){
  const wood=new MeshBuilder(),bronze=new MeshBuilder(),wicker=new MeshBuilder(),cloth=new MeshBuilder(),random=mulberry32(479);
  // The trunk, wedged with stones' breadth of its own foot, lopped branches left on.
  pole(wood,[[.02,-.4,0,.115],[-.01,.35,.01,.10],[.025,1.0,-.01,.09],[-.01,1.7,.01,.082],[.01,2.62,0,.066]],11,.05,2);
  pole(wood,[[-.70,BAR-.02,.03,.040],[-.2,BAR+.03,.055,.046],[.25,BAR,.05,.045],[.70,BAR+.04,.02,.037]],8,.07,5);
  pole(wood,[[.06,.62,.02,.036],[.20,.80,.05,.026]],7,.08,3);pole(wood,[[-.06,1.12,-.03,.030],[-.17,1.27,-.09,.02]],7,.08,8);
  // Cord that binds the bar to the trunk.
  for(let i=0;i<4;i++)pole(wicker,[[-.10,BAR-.10+.012*i,.09,.007],[0,BAR,.135,.007],[.10,BAR+.10-.012*i,.09,.007]],5,0,1);

  // The body: broad at the shoulders where it hangs on the bar, falling in to
  // nothing much at the belt. a: 0 front, a quarter turn to the left arm.
  const width=y=>y>1.98?.30-.115*step(1.98,2.21,y)**1.5:.235+.065*step(1.42,1.98,y),deep=y=>y>1.98?.15-.055*step(1.98,2.21,y):.135+.030*Math.sin(clamp((y-1.38)/.6)*Math.PI);
  // Flattened like an empty coat: near a rectangle with round corners.
  const round=(a,y,g=0)=>{const c=Math.cos(a),s=Math.sin(a),k=(Math.abs(s)**2.6+Math.abs(c)**2.6)**(-1/2.6);
    // It creases where the weight pulls from the shoulders to the belt.
    const crease=.012*Math.sin(a*7+y*9+1.4*Math.sin(y*5))*step(2.2,1.9,y)+.010*Math.sin(y*26+3*Math.sin(a*2))*step(1.75,1.45,y);
    return [(width(y)+g+crease)*k*s,y+.02*s*Math.sin(a*2),.012+(deep(y)+g+crease)*k*c]};
  skin(bronze,(u,v)=>round(u*TAU,1.40+.81*v),44,18,from(0,1.8,0),(u,v)=>.55);
  // Scales, rounded below, laid like tiles from the belt upwards.
  const rows=17,H=.80/rows;
  for(let r=0;r<rows;r++){
    const y=1.40+.80*r/rows,n=Math.round((width(y)*2+deep(y)*2)*2/.062);
    for(let i=0;i<n;i++){
      const a=(i+(r%2)*.5)/n*TAU,da=TAU/n*.5,lift=.010+.007*random(),t=.80+.4*random(),top=round(a,Math.min(2.21,y+H*1.25),.004);
      if(random()<.012)continue;// one lost here and there
      const p=(k,h,g)=>round(a+da*k,Math.max(1.375,y+h),g),L=p(-.94,H*.35,lift*.7),R=p(.94,H*.35,lift*.7),B=p(0,-H*.34,lift*1.25),bl=p(-.62,-H*.16,lift*1.1),br=p(.62,-H*.16,lift*1.1);
      const TL=p(-.94,H*1.1,.003),TR=p(.94,H*1.1,.003),x=[0,0,t,0],hub=p(0,H*.35,lift*1.5);
      for(const [q,s] of [[TL,L],[L,bl],[bl,B],[B,br],[br,R],[R,TR]])bronze.triP(hub,q,s,x);
      bronze.triP(hub,TR,TL,x);
    }
  }
  // Neck band and belt.
  skin(bronze,(u,v)=>{const a=u*TAU,r=.105+.012*Math.sin(v*Math.PI);return [r*1.15*Math.sin(a),2.20+.035*v,.012+r*.95*Math.cos(a)]},24,2,from(0,2.2,0));
  skin(cloth,(u,v)=>{const p=round(u*TAU,1.385+.055*v,.020+.006*Math.sin(v*Math.PI));return p},40,2,from(0,1.4,0));

  // The tunic hangs below in deep uneven folds and a hem nobody straightened.
  const fold=(a,t)=>Math.sin(a*9+1.7*Math.sin(a*2+.6))*.55+Math.sin(a*17+t*1.3+2*Math.sin(a*3))*.3+Math.sin(a*4-t)*.35;
  skin(cloth,(u,v)=>{const a=u*TAU,t=1-v,c=Math.cos(a),s=Math.sin(a),k=(Math.abs(s)**2.3+Math.abs(c)**2.3)**(-1/2.3);
    const f=fold(a,t)*(.008+.036*t),w=.225+.075*t+f,d=.125+.055*t+f,hem=.80+.035*Math.sin(a*3+.8)+.02*Math.sin(a*9+1.7*Math.sin(a*2+.6)),y=1.41-(1.41-hem)*t;
    return [w*k*s,y,.012+d*k*c+.02*t]},128,14,from(0,1.1,0));
  // Sleeves: the bar holds them out, then they drop, flat and empty.
  for(const s of [-1,1]){
    const long=s<0?.50:.56;
    skin(cloth,(u,v)=>{
      const a=u*TAU,t=v,out=.24+.40*step(0,.42,t)+.05*step(.42,.62,t)-.03*step(.7,1,t),bend=step(.36,.66,t);
      const x=s*(out+.02*Math.sin(t*9)),y=2.10-.045*t-long*step(.38,1,t)*clamp((t-.38)/.62)**.75,z=.03+.03*Math.sin(t*7+s);
      const r=(.105-.028*t)*(1+.10*Math.sin(a*5+t*11)+.07*Math.sin(a*8-t*19)),flat=.52+.10*Math.sin(t*13);
      // The ring turns from across the bar to level as the cloth falls over it.
      const p=Math.cos(a)*r,q=Math.sin(a)*r*flat;
      return [x+(1-bend)*0+bend*p*.75,y+(1-bend)*p,z+q+(1-bend)*.02];
    },22,20,from(s*.45,2.0,.03));
  }
  // The soft cap with its flaps, drawn over the head of the post. The point
  // has fallen forward.
  skin(cloth,(u,v)=>{const a=u*TAU,c=Math.cos(a),t=v,r=.128*Math.max(0,1-Math.max(0,t)**2.2)**.6+.002,crumple=1+.07*Math.sin(a*5+t*8)+.05*Math.sin(a*3-t*13);
    const lean=.15*step(.45,1,t),y=2.44+.34*t-.12*step(.62,1,t)-(t<.02?.0:0);return [r*crumple*Math.sin(a)+.02*step(.5,1,t),y,.01+r*crumple*c*1.1+lean]},30,14,from(0,2.55,0));
  for(const s of [-1,1])skin(cloth,(u,v)=>{const w=.055*(1-.45*v)*(u*2-1);return [s*(.128+.012*Math.sin(v*5+u*3)-.02*v),2.47-.25*v+.01*Math.sin(u*6),.045+w+.02*Math.sin(v*6)]},5,8,()=>[s,0,0]);
  skin(cloth,(u,v)=>[(u*2-1)*(.095-.02*v),2.47-.22*v,-.125-.02*Math.sin(v*5+u*4)+.02*Math.abs(u*2-1)],6,6,()=>[0,0,-1]);

  // The shield of osiers threaded through hide leans on the trunk, tied to it.
  const place=(x,y,b=0)=>{const lean=.30,bow=.055*(1-(x/.31)**2)+b;const cy=Math.cos(lean),sy=Math.sin(lean),X=x,Y=y*cy+bow*sy,Z=.50-y*sy+bow*cy,t=-.42;return [.30+X*Math.cos(t)+(Z-.2)*Math.sin(t)*.35,Y-.02,.12+Z*Math.cos(t)*.95-X*Math.sin(t)*.6]};
  for(let k=0;k<26;k++){const x=-.305+.0244*k,j=.012*(random()-.5),r=.0105+.002*random();
    pole(wicker,[[...place(x,0+.02*random(),0),r],[...place(x+j,.4,.006*(k%2)),r],[...place(x-j,.8,.006*((k+1)%2)),r*.95],[...place(x,1.12+.03*random(),0),r*.8]],6,.05,k)}
  for(const y of [.08,.27,.48,.69,.90,1.06]){const w=.012;for(const g of [-.012,.017])skin(wicker,(u,v)=>place(-.318+.636*u,y+(v-.5)*.05,g+w*.2*Math.sin(u*TAU*13)),52,1,()=>[.4,0,g>0?.9:-.9],()=>.62)}
  pole(wicker,[[...place(-.05,.93,.03),.008],[.12,1.02,.10,.008],[-.07,1.04,.09,.008]],5,0,2);
  // Two short spears, points up, and the bow case on its strap.
  for(const [x,z,tx,tz] of [[-.44,.24,-.20,.06],[-.50,.12,-.27,-.02]]){
    pole(wood,[[x,-.02,z,.012],[(x+tx)/2,1.0,(z+tz)/2+.004,.0125],[tx,2.02,tz,.010]],7,.03,1);
    pole(bronze,[[tx,2.00,tz,.013],[tx+.004,2.08,tz-.002,.016],[tx+.012,2.12,tz-.004,.026],[tx+.02,2.32,tz-.012,.002]],6,0,1);
  }
  skin(wicker,(u,v)=>{const a=u*TAU,r=1-.35*v,x=.36+.10*v;return [x+.075*r*Math.cos(a),1.72-.62*v,.20-.02*v+.032*Math.sin(a)*r]},14,8,from(.41,1.4,.19),()=>.45);
  pole(wicker,[[.36,1.70,.215,.008],[.20,1.95,.19,.008],[.10,2.17,.11,.008]],5,0,1);
  // The dagger in its sheath, on the right of the belt.
  pole(bronze,[[-.17,1.45,.17,.012],[-.175,1.40,.175,.020],[-.19,1.20,.185,.018],[-.205,1.10,.18,.024]],7,0,1);
  return {wood:wood.geometry(),bronze:bronze.geometry(),wicker:wicker.geometry(),cloth:cloth.geometry()};
}
