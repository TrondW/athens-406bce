// The Attic helmet of the Athena Parthenos, in head metres: origin between the
// eyes, +z out of the face, +x her left. Pausanias 1.24.5: a sphinx in the
// middle, griffins in relief on either side. The three crests, the winged
// horses under the outer two, the raised cheek pieces and the row of foreparts
// on the brow follow the Varvakeion statuette (Athens NM 129), the gem of
// Aspasios (Rome) and the gold medallions from Kul Oba (Hermitage).
// Conjectural: all measures, the tendrils, the tufts of the crests.
import {CatmullRomCurve3,Vector3} from 'three';
import {MeshBuilder,ellipsoid,surface,tube} from './geom.js';
import {addPegasos,addSphinx} from './athena-regalia.js';

const {PI,sin,cos,abs,sqrt,exp,min,max,pow,sign}=Math;
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const deg=PI/180;

// The skull of the helmet. Below its widest course the back follows the nape
// and turns out again to a neck guard.
const E=.235,TOP=.965,ZC=-.565,RX=.560,RZ=.675;
const rimHeight=a=>{const q=abs(a)/deg;return .345-.215*sin(min(q,90)*deg)**2-.46*ease(124,166,q)};
function shell(a,y,out,off=0){
  let r;
  if(y>=E)r=sqrt(max(0,1-pow((y-E)/(TOP-E),2.15)));
  else{const s=(E-y)/.56;r=1-.30*s*s+.20*ease(.62,1.05,s)}
  out[0]=sin(a)*(RX*r+off);out[1]=y;out[2]=ZC+cos(a)*(RZ*r+off);
  return out;
}
// Position and outward direction on the dome at an angle round it and a share of its height.
function onDome(a,v,off=0){
  const lo=rimHeight(a),y=lo+(TOP-lo)*sin(v*PI/2),p=shell(a,y,[0,0,0]),e=.004;
  const q=shell(a,min(TOP-.0005,y+e),[0,0,0]),l=shell(a+e,y,[0,0,0]);
  const n=new Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).cross(new Vector3(l[0]-p[0],l[1]-p[1],l[2]-p[2])).normalize();
  const c=new Vector3(p[0],p[1]-E,p[2]-ZC);if(n.dot(c)<0)n.negate();
  return {p:new Vector3(...p).addScaledVector(n,off),n};
}

function spiral(mb,at,ux,uy,n,r0,turns,rad,dir=1,start=0){
  // A volute laid on the metal: fat at its root, thin at its eye.
  tube(mb,(t,out)=>{
    const a=start+dir*turns*2*PI*t,r=r0*pow(1-t,.86)+.004;
    for(let k=0;k<3;k++)out[k]=at.getComponent(k)+ux.getComponent(k)*cos(a)*r+uy.getComponent(k)*sin(a)*r+n.getComponent(k)*(.004+.012*t);
  },t=>rad*(1-.62*t),Math.round(20*turns),5,{aux:t=>[.95-.14*t,0,0,0]});
}

function dome(mb){
  surface(mb,(u,v,out)=>{
    const a=(u-.5)*2*PI,lo=rimHeight(a);
    shell(a,lo+(TOP-lo)*sin(v*PI/2),out);
  },72,26,{closedU:true,aux:(u,v)=>[.70+.28*ease(0,.22,v),0,0,0]});
  // The lining, so that the rim has a depth and no light comes through.
  surface(mb,(u,v,out)=>{
    const a=(u-.5)*2*PI,lo=rimHeight(a);
    shell(a,lo+.002+(.30)*v,out,-.022-.05*v);
  },60,5,{closedU:true,flip:true,aux:()=>[.30,0,0,0]});
  // Rolled edge, and a fine beaded line above it.
  for(const [lift,r,bead] of [[0,.0165,0],[.052,.0068,1]])tube(mb,(t,out)=>{
    const a=(t-.5)*2*PI;shell(a,rimHeight(a)+lift,out,.006);
  },bead?t=>r*(.72+.5*abs(sin(t*PI*92))):r,bead?276:120,5,{aux:()=>[.93,0,0,0]});
}

// The brow plate: a low pediment that stands a finger's breadth before the skull and runs out in volutes over the ears.
const SPAN=76*deg;
const plateHeight=a=>{const q=abs(a)/SPAN;return .075+.150*pow(max(0,1-q),.62)*(1-.10*sin(PI*q))};
function browPoint(a,h,off,out){
  const y=rimHeight(a)-.012+h;shell(a,min(y,TOP-.2),out,0);
  // It leans forward from the skull as it rises.
  const lean=.030+.20*h+off;out[0]+=sin(a)*lean;out[2]+=cos(a)*lean;return out;
}
function brow(mb){
  // One skin round the plate: front up, over the edge, back down.
  surface(mb,(u,v,out)=>{
    const a=(v-.5)*2*SPAN,H=plateHeight(a),w=u*2,front=w<1,s=front?w:2-w;
    const rim=.013*exp(-(((s-.93)/.055)**2))+.010*exp(-(((s-.06)/.06)**2));
    // Tongues in relief, as on the mouldings of the temple itself.
    const n=34,ph=((v*n)%1)-.5,arch=max(0,1-(ph/.42)**2),tongue=.011*ease(.10,.22,s)*ease(.12+.66*sqrt(arch),.02+.66*sqrt(arch),s)*ease(0,.25,arch);
    browPoint(a,H*s,front?rim+tongue:-.020,out);
  },22,238,{closedU:true,flip:true,aux:(u,v)=>{
    const w=u*2,s=w<1?w:2-w,ph=((v*34)%1)-.5,arch=max(0,1-(ph/.42)**2);
    const t=ease(.10,.22,s)*ease(.12+.66*sqrt(arch),.02+.66*sqrt(arch),s);
    return [w<1?.52+.42*max(t,ease(.84,.93,s),1-ease(.05,.12,s)):.36,0,0,0];
  }});
  for(const k of [-1,1]){
    const a=k*(SPAN+.03),{p,n}=onDome(a,.075,.052),up=new Vector3(0,1,0).addScaledVector(n,-n.y).normalize(),side=new Vector3().crossVectors(up,n);
    spiral(mb,p,side,up,n,.098,2.2,.021,k,PI/2);
    mb.push().translate(p.x+n.x*.016,p.y+n.y*.016,p.z+n.z*.016);ellipsoid(mb,.020,.020,.020,12,8,[.97,0,0,0]);mb.pop();
  }
}

// Half a horse springing from the brow: neck, head, ears and two bent forelegs.
function forepart(mb){
  const line=new CatmullRomCurve3([[0,-.012,-.035],[0,.022,.012],[0,.070,.036],[0,.122,.030],[0,.150,.050],[0,.138,.086],[0,.118,.112]].map(p=>new Vector3(...p))),q=new Vector3();
  const w=[.036,.040,.031,.023,.0235,.0165,.0115];
  tube(mb,(t,out)=>line.getPoint(t,q).toArray(out),t=>{const x=t*6,i=min(5,Math.floor(x)),f=x-i;return (w[i]*(1-f)+w[i+1]*f)*(t>.97?.55:1)},16,8,{aux:t=>[.70+.26*t,0,0,0]});
  tube(mb,(t,out)=>{line.getPoint(.24+.40*t,q);out[0]=0;out[1]=q.y+.016*sin(PI*t)+.006;out[2]=q.z-.024*sin(PI*min(1,t*1.15))},t=>.011*sin(PI*min(.97,max(.04,t)))*(1+.25*sin(t*40)),16,5,{aux:t=>[.62+.3*sin(t*40)**2,0,0,0]});
  for(const s of [-1,1]){
    tube(mb,(t,out)=>{out[0]=s*(.011+.004*t);out[1]=.158+.028*t;out[2]=.040+.004*t},t=>.0068*(1-.88*t),4,5,{aux:()=>[.95,0,0,0]});
    const leg=new CatmullRomCurve3([[s*.022,.026,.020],[s*.026,.040,.066],[s*.025,.030,.094],[s*.024,-.004,.086],[s*.024,-.018,.078]].map(p=>new Vector3(...p)));
    tube(mb,(t,out)=>leg.getPoint(t,q).toArray(out),t=>.0155-.0085*t+.004*pow(t,8),12,6,{aux:()=>[.84,0,0,0]});
  }
}
function foreparts(mb){
  const n=9;for(let i=0;i<n;i++){
    const a=(i-(n-1)/2)*13.2*deg,p=browPoint(a,plateHeight(a)*.93,-.004,[0,0,0]);
    mb.push().translate(...p).rotateY(a).rotateX(.10).scale(.98-.012*abs(i-4)**1.5);forepart(mb);mb.pop();
  }
}

// Cheek pieces hinged over the temples and thrown up.
function cheekPieces(mb){
  for(const k of [-1,1]){
    const foot=onDome(k*83*deg,.10,.075),up=new Vector3(k*.40,.905,-.06).normalize(),fore=new Vector3(k*.13,.02,1).normalize(),out3=new Vector3().crossVectors(fore,up).normalize().multiplyScalar(k<0?1:-1);
    if(out3.x*k<0)out3.negate();
    const L=.53,wide=t=>.118+.052*sin(PI*pow(t,.8))-.022*exp(-(((t-.36)/.10)**2)),end=t=>sqrt(max(0,1-pow(max(0,(t-.60)/.40),2.3)));
    const bend=(t,s)=>.050*sin(PI*t*.9)-.055*s*s;       // hollow like the cheek it covers
    const point=(t,s,lift,o)=>{const w=wide(t)*end(t),x=s*w+.050*t*t;o[0]=foot.p.x+up.x*L*t+fore.x*x+out3.x*(bend(t,s)+lift);o[1]=foot.p.y+up.y*L*t+fore.y*x+out3.y*(bend(t,s)+lift);o[2]=foot.p.z+up.z*L*t+fore.z*x+out3.z*(bend(t,s)+lift);return o};
    surface(mb,(u,v,out)=>{const a=u*2*PI,s=sin(a),c=cos(a),edge=exp(-(((abs(s)-.93)/.07)**2))+exp(-(((v-.045)/.02)**2));point(v*.999,s,sign(c)*(.011*sqrt(abs(c)))+(c>0?.009*edge:0),out)},32,28,{closedU:true,flip:k>0,aux:(u,v)=>{const s=abs(sin(u*2*PI));return [.62+.33*max(ease(.80,.93,s),.35),0,0,0]}});
    const c=new Vector3(...point(.42,0,.012,[0,0,0])),d=new Vector3(...point(.70,.08,.012,[0,0,0]));
    spiral(mb,c,fore,up,out3,.078,1.7,.0125,1,-PI/2);spiral(mb,d,fore,up,out3,.050,1.4,.0095,-1,PI/2);
    tube(mb,(t,out)=>{point(.09+.30*t,.25*sin(t*3),.016,out)},t=>.010+.004*t,12,6,{aux:()=>[.93,0,0,0]});
    // Hinge with three knuckles.
    tube(mb,(t,out)=>{for(let j=0;j<3;j++)out[j]=foot.p.getComponent(j)+fore.getComponent(j)*(t-.5)*.25-out3.getComponent(j)*.012},t=>.019+.0045*(abs(sin(t*PI*3))>.3?1:0),30,8,{aux:()=>[.88,0,0,0]});
  }
}

// Griffins stood on the sides in relief. Here a tendril fills the field behind the cheek pieces, under the horses.
function tendrils(mb){
  for(const k of [-1,1])for(const [ang,v,r,dir] of [[116,.40,.115,1],[142,.40,.095,-1],[162,.46,.075,1]]){
    const {p,n}=onDome(k*ang*deg,v,.004),up=new Vector3(0,1,0).addScaledVector(n,-n.y).normalize(),side=new Vector3().crossVectors(up,n);
    spiral(mb,p,side,up,n,r,1.9,.0135,dir*k,-PI/2);
  }
}

// A crest: horsehair set in a gilt rail. Each hair leaves the rail, stands up and
// falls back a little; no two strands go equally deep or reach equally far. A solid
// holder of beaten gold carries the rail and rests on the skull along `seat`.
const grain=i=>{const x=sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x)};
function crest(mb,rail,tips,seat,thick,tufts=62){
  const curve=q=>new CatmullRomCurve3(q.map(([z,y])=>new Vector3(0,y,z))),R=curve(rail),Q=curve(tips),B=curve(seat);
  const p=new Vector3(),q=new Vector3(),e=new Vector3(),f=new Vector3();
  const strand=v=>{const i=Math.floor(v*tufts),x=v*tufts-i,t=abs(x-.5)*2;return [t,grain(i),grain(i+97)]};
  // The ends close in a round, or one looks into the hollow of the mesh.
  const close=v=>{const x=max(0,1-min(v,1-v)/.055);return sqrt(max(0,1-x*x))};
  surface(mb,(u,v,out)=>{
    R.getPoint(v,p);Q.getPoint(v,q);R.getPoint(min(1,v+.02),e);R.getPoint(max(0,v-.02),f);e.sub(f).normalize();
    const a=u*2*PI,s=.5-.5*cos(a),side=sin(a)>=0?1:-1,[t,d,g]=strand(v);
    const len=1-(.012+.050*g)*ease(.5,1,s)-.030*pow(t,3)*ease(.4,1,s),h=s*len;
    const bow=.16*s*(1-s)*q.distanceTo(p);
    const y=p.y+(q.y-p.y)*h-e.y*bow,z=p.z+(q.z-p.z)*h-e.z*bow;
    const fine=.5+.5*cos(v*2*PI*tufts*2+1.3*s+5*d),full=(.42+.58*ease(0,.60,s))*pow(max(0,1-pow(s,5)),.5);
    out[0]=side*thick*close(v)*full*(1-(.05+.17*d)*pow(t,2)*ease(.05,.35,s)-.05*fine*ease(.05,.3,s))*(s<.002?0:1);
    out[1]=y;out[2]=z;
  },18,tufts*6,{closedU:true,flip:true,aux:(u,v)=>{
    const s=.5-.5*cos(u*2*PI),[t,d]=strand(v),fine=.5+.5*cos(v*2*PI*tufts*2+1.3*s+5*d);
    return [min(.96,.42+.42*ease(0,.75,s)+.09*fine-(.10+.28*d)*pow(t,2)*ease(.05,.3,s)),.0,0,0];
  }});
  // The holder, and on it the rail: a flat band with a fine tooth and a round edge.
  const half=thick*.34;
  surface(mb,(u,v,out)=>{
    const a=u*2*PI,s=.5-.5*cos(a),side=sin(a)>=0?1:-1;R.getPoint(v,p);B.getPoint(v,q);
    const edge=exp(-(((s-.90)/.045)**2))+exp(-(((s-.70)/.030)**2));
    out[0]=side*(half*(.80+.75*pow(1-s,2))+.006*edge)*close(v)*(s<.001||s>.999?0:1);out[1]=q.y+(p.y-q.y)*(s*1.04);out[2]=q.z+(p.z-q.z)*(s*1.04);
  },28,72,{closedU:true,flip:true,aux:(u,v)=>{const s=.5-.5*cos(u*2*PI),tooth=s>.72&&s<.88?.5+.5*cos(v*PI*2*46):1;return [.50+.36*ease(0,.5,s)*(.45+.55*tooth),0,0,0]}});
}

export function addHelmet(mb){
  dome(mb);brow(mb);foreparts(mb);cheekPieces(mb);tendrils(mb);
  // The sphinx sits upright on the crown; the middle crest rises behind her head.
  mb.push().translate(0,TOP-.055,-.50);
  surface(mb,(u,v,out)=>{const a=u*2*PI,r=v<.8?1:(1-v)/.2,y=.075*min(1,v/.72);out[0]=sin(a)*.135*r*(1+.10*(v<.72?1-v/.72:0));out[1]=y;out[2]=cos(a)*.30*r},36,10,{closedU:true,aux:()=>[.82,0,0,0]});
  mb.translate(0,.070,0);addSphinx(mb,0,0,0,1.28);mb.pop();
  crest(mb,[[-.44,1.30],[-.50,1.50],[-.68,1.62],[-.93,1.55],[-1.16,1.27],[-1.30,.88],[-1.33,.52]],[[-.16,1.86],[-.16,2.16],[-.50,2.503],[-1.10,2.36],[-1.62,1.78],[-1.80,.92],[-1.66,.02]],
    [[-.50,.94],[-.58,.95],[-.72,.93],[-.89,.86],[-1.04,.72],[-1.13,.54],[-1.17,.36]],.165);
  for(const k of [-1,1]){
    mb.push().translate(k*.315,.735,-.50).rotateZ(-k*.34).rotateY(k*.10);
    addPegasos(mb,1.12,k);
    crest(mb,[[-.02,.36],[-.07,.50],[-.22,.60],[-.44,.55],[-.64,.32],[-.77,-.01],[-.80,-.30]],[[.22,.80],[.22,1.06],[-.08,1.33],[-.58,1.24],[-1.02,.72],[-1.17,-.02],[-1.04,-.72]],
      [[-.13,.10],[-.18,.12],[-.28,.10],[-.41,.02],[-.53,-.12],[-.61,-.27],[-.64,-.40]],.138,54);
    mb.pop();
  }
}
export function helmetGeometry(){const mb=new MeshBuilder();addHelmet(mb);return mb.geometry()}
