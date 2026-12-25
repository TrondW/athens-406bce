// Flowering climbers and shrubs for walls, doors and squares. Bougainvillea
// comes from South America and reached Europe in the eighteenth century, so
// the colour here is from plants of the Aegean: dog rose, bindweed, oleander, pomegranate, vine, ivy and caper. That gardens held
// them is likely; how many, and where, is the owner's choice (D20).
// Metres. Climbers hang on a wall in the plane z = 0 and face +z.
import {RNG} from '../core/rng.js';
import {leafUV,plainUV} from '../plants/leaf-chart.js';
import {builder,faceFoliage} from './civic-plants.js';
import {kit} from './small-kit.js';
import {linear,species} from '../plants/species.js';
import {Float32BufferAttribute} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2,bark=[.13,.095,.06];
const look=(id,l,w,much)=>{const {leaf,flower=[],outline}=species[id];return {leaves:leaf.map(linear),leaf:linear(leaf[leaf.length>>1]),l,w,outline,bloom:flower.map(linear),much}};
const scarlet=linear(species.pomegranate.flower);
const kinds={pea:look('pea',.088,.42,.66),rose:look('rose',.078,.5,.5),bindweed:look('bindweed',.075,.62,.42),vine:look('vine',.15,.62,0),ivy:look('ivy',.10,.62,0)};
const grapes=species.vine.grape.map(linear),unripe=linear(species.vine.unripe);
// Five or six points make a folded leaflet. The light catches the higher
// shoulder. Distinct paired leaflets are resolved only on a close walk.
function roofLeaflet(m,p,a,l,w,rise,c,gain,rose){
  const u=Math.cos(a),v=Math.sin(a),roll=.44*Math.cos(a*3.68+p[1]*21);
  const point=(t,s,k)=>{
    const d=l*t,b=w*s,h=d*(rise-.32*t)+b*roll;
    const bend=.64*t-rise;
    return m.vertex(p[0]+u*d-v*b,p[1]+h,p[2]+v*d+u*b,
      [u*bend-v*(s*.38-roll),1,v*bend+u*(s*.38-roll)],c,gain*k);
  };
  const j=point(0,0,.73);
  if(!rose){
    point(.23,-.97,.84);point(.48,1,.94);point(.77,-.94,1.04);
    point(1,0,1.15);
    m.index.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4);
    return;
  }
  point(.31,-.95,.94);point(.35,1,.85);
  point(.72,-1,1.04);point(.74,.78,.98);
  point(1,0,1.15);
  m.index.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4,j+4,j+3,j+5);
}

// Each spray grows from a node, so the near and distant meshes follow
// the same path. The detail switch changes no draws on the plant stream.
function foliage(m,r,p,size,look,a,far,[rise,droop]){
  const {kind,shoot,leaves}=look;
  // Sunlit shoulders and a warmer underside on the outer growth.
  const shade=r.pick(leaves),gain=r.range(.93,1.36);
  const c=[shade[0]*1.39,shade[1]*1.18,shade[2]*1.04];
  const b=a(),hang=r.range(rise,droop);
  const detail=r.random()<(kind==='pea'?.108:.22);
  if(far&&kind==='pea'){
    // Keep the span of each spray. One folded proxy follows the
    // midrib from below, at the same pitch as the four pairs.
    shrubLeaf(m,p,b,size*1.405,size*.352,.95-.73*hang,.39,c,gain,true);
    return;
  }
  if(kind==='vine'||far){
    const scale=!far?1:kind==='rose'?.911:.915;
    sprayLeaf(m,p,b,size*scale,kind,c,gain,hang,shoot,detail,far);
    return;
  }
  const rose=kind==='rose',count=rose?3:4;
  const step=size*(rose?.253:.229),leaf=rose?Math.min(.058,.045+size*.214):Math.min(.078,.070+size*.07);
  const lift=.98-hang*.74;
  for(let i=0;i<count;i++){
    const t=i/(count-1),a=b+.35*Math.sin(b+4*t);
    const q=offset(p,a,step,step*(lift-t*.85));
    trainedStem(m,p,q,rose?.0041:.0055,shoot,true);
    const l=leaf*(.94+.06*Math.sin(t*Math.PI)),w=rose?.69*l:.018;
    const yaw=rose?1.43-.51*t:1.25-.51*t+.21*Math.sin(3.2*i+b);
    for(const side of [-1,1]){
      roofLeaflet(m,q,a+side*yaw,l,w,lift+.27*side-.42*t,c,gain*(.86+.21*t),rose);
    }
    p=q;
  }
  if(rose)roofLeaflet(m,p,b,leaf,leaf*.39,lift-.27,c,gain*1.11,true);
  else if(detail){
    const fork=offset(p,b,.039,.026);
    trainedStem(m,p,fork,.003,shoot,true);
    tendril(m,fork,b,.092,shoot);
    for(const d of [-.68,.72]){
      const elbow=offset(fork,b+d,.035,.027),tip=offset(elbow,b+1.18*d,.024,-.008);
      trainedStem(m,fork,elbow,.0027,shoot,true);
      trainedStem(m,elbow,tip,.002,shoot,true);
    }
  }
}
function flower(m,p,r,c,rng){
  const {kind,bloom,shoot,far,angle}=c;
  const petal=rng.pick(bloom),late=rng.random()<(kind==='pea'?.30:.35);
  const tone=petal.map(v=>Math.min(.82,v*1.12+.027));
  wallFlower(m,p,kind,angle,r,tone,shoot,far,late,rng.random()<.23);
}

// A shoot may run vertically, horizontally or across the trellis.
// Carry its axis in both planes so it also reads from directly below.
function trainedStem(m,p,q,w,c,far){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=Math.hypot(x,z),l=Math.hypot(x,y,z);
  const a=d?z/d:1,b=d?-x/d:0;
  const s=[a,0,b],t=[-b*y/l,-d/l,a*y/l];
  const k=m.vertex(...p,[a,.36,b],c,.82);
  m.vertex(...q,[a,.36,b],c,1.03);
  for(const dir of far?[s]:[s,t]){
    const [u,v,h]=dir,n=[u,.45+v,h];
    const side=m.vertex(p[0]+u*w,p[1]===0?0:p[1]+v*w,p[2]+h*w,n,c,.93);
    m.vertex(q[0]+u*w*.85,q[1]+v*w*.85,q[2]+h*w*.85,n,c,1.12);
    m.index.push(k,side,k+1,k+1,side,side+1);
  }
}

// An axial edge keeps the joints welded. The other edge follows the
// projected branch across the wall. A fixed horizontal ribbon goes
// edge-on when the branch is level, making the leaves float in sunlight.
function wallTwig(m,p,q,w,c,gain){
  const x=q[0]-p[0],y=q[1]-p[1],d=Math.hypot(x,y)||1;
  const u=y/d,v=-x/d;
  const k=m.vertex(...p,[-.35*u,.25-.35*v,1],c,gain*.73);
  m.vertex(...q,[-.35*u,.25-.35*v,1],c,gain*.95);
  m.vertex(p[0]+u*w,p[1]===0?0:p[1]+v*w,p[2]+.28*w,[.52*u,.25+.52*v,1],c,gain);
  m.vertex(q[0]+u*w*.77,q[1]+v*w*.77,q[2]+.19*w,[.52*u,.25+.52*v,1],c,gain*1.14);
  m.index.push(k,k+2,k+1,k+1,k+2,k+3);
}

// Wall plants share the old seed and cane positions. D20 allows a
// watered late flush. The number of racemes, hips and bunches is a guess.
// See PLANTS-OVERNIGHT for Attic photographs and the limits of the analogy.
const peaKeel=linear(species.pea.keel),whiteFold=linear(species.bindweed.fold);
const roseEye=linear(species.rose.eye),roseHips=species.rose.hip.map(linear);

// A tendril starts at the leaf node. Its last turn tightens around the
// same axis instead of describing a hanging ring.
function tendril(m,p,a,size,c){
  const x=Math.cos(a),z=Math.sin(a);
  let prev=p;
  for(let j=1;j<=8;j++){
    const t=j/8,b=t*7.4,d=size*(.18-.11*t),v=size*.88*t;
    const q=[p[0]+x*v-z*d*Math.sin(b),p[1]+v*.42+d*(1-Math.cos(b)),p[2]+z*v+x*d*Math.sin(b)];
    wallTwig(m,prev,q,.0028,c,1.07);
    prev=q;
  }
}

// An upright standard, two darker wings and a light keel, facing out
// from the alternating pedicels of the raceme.
function peaFloret(m,p,a,r,c){
  const x=Math.cos(a),z=Math.sin(a);
  const form=(u,h,v,gain,tone=c)=>{
    const j=r*v;
    return m.vertex(p[0]+x*j-z*r*u,p[1]+h*r,p[2]+z*j+x*r*u,
      [x+.44*z*u,.31-.47*h,z-.44*x*u],tone,gain);
  };
  const root=form(0,0,0,.6);
  const eye=form(0,.54,.28,1.08);
  let last=root;
  for(const [u,v,d,gain] of [[-.71,.45,.18,.96],[-.77,1.04,.02,1.09],[-.34,1.33,-.06,1.18],[.02,1.19,.03,1.02],[.53,1.3,0,1.1],[.84,.95,.08,1.17],[.72,.41,.23,.94]]){
    const next=form(u,v,d,gain);m.index.push(last,next,eye);last=next;
  }
  m.index.push(last,root,eye);
  for(const s of [-1,1]){
    const k=form(s*.36,.21,.43,.84),t=form(s*.41,.38,.91,1);
    const d=form(s*.18,-.24,.83,.73),lip=form(0,-.18,1.32,.89,peaKeel);
    const rim=form(s*.36,.21,1.27,1.06);
    m.index.push(root,k,d,d,k,t,t,rim,d,rim,lip,d,root,d,lip);
  }
}
function peaSpike(m,p,a,size,c,shoot,far){
  const step=size*.394;
  for(let j=0;j<(a<1.71?4:6);j++){
    const q=offset(p,a,j?step*(.24+.25*Math.sin(a*6)):size*.76,j?step*.60:size*.91);
    wallTwig(m,p,q,.0054,shoot,.95);p=q;
    const b=a+(j%2?1:-1)*(.71+.18*j);
    const tip=offset(p,b,.19*size,step*.19);
    wallTwig(m,p,tip,.0037,shoot,1);
    if(far){
      // Preserve the alternating pedicels, the gap above each wing
      // and the orientation of the standards. A single coloured
      // diamond per raceme flared pink in direct light.
      const x=Math.cos(b),z=Math.sin(b),r=size*(0.318-.014*j);
      const petal=(u,h,v,gain,tone=c)=>m.vertex(
        tip[0]+r*(x*v-z*u),tip[1]+r*h,tip[2]+r*(z*v+x*u),
        [x+.44*z*u,.31-.47*h,z-.44*x*u],tone,gain);
      const k=petal(0,0,0,.60);
      petal(-.80,.98,.04,1.08);petal(.06,1.37,-.05,1.13);
      petal(.87,.94,.11,1.11);
      petal(-.37,.33,1.27,.97);
      petal(.36,-.24,1.29,.92,peaKeel);
      m.index.push(k,k+1,k+2,k,k+2,k+3,k,k+4,k+5);
    }else peaFloret(m,tip,b,size*(.256-.014*j),c);
  }
  if(far)return;
  // A bud remains closed above the open wings.
  const bud=offset(p,a,size*.063,.018);
  wallTwig(m,p,bud,.003,shoot,1);
  m.head([bud[0],bud[1]+.011,bud[2]],.0064,.011,c);
}

// Five alternating pleats grow out of one throat. Pale folds stand
// out even on the almost white flowers.
function bindweedCup(m,p,a,r,c,tilt,far){
  const x=Math.cos(a),z=Math.sin(a),d=Math.sin(tilt),h=Math.cos(tilt);
  const root=m.vertex(...p,[x*h,d,z*h],linear(species.bindweed.eye),.91);
  const count=far?5:15;
  for(let j=0;j<count;j++){
    const angle=j*TAU/count+a,fold=j%3===0;
    const u=Math.sin(angle),v=Math.cos(angle),f=fold?.94:1.04;
    const height=far?.8:fold?.96:1.12;
    const forward=r*(height*h-d*v*f);
    const n=[x*(h-.53*v*d)+z*.43*u,d-.46*v*h,z*(h-.53*v*d)-x*.43*u];
    const rim=m.vertex(p[0]+x*forward-z*r*u*f,p[1]+r*(height*d+v*h*f),p[2]+z*forward+x*r*u*f,n,
      fold&&!far?whiteFold:c,fold?.95:1.07);
    if(far){m.index.push(root,rim,root+1+(j+1)%count);continue}
    const r0=r*.33,b=r*.67*h-d*r0*v;
    const throat=m.vertex(p[0]+x*b-z*r0*u,p[1]+r*.67*d+r0*v*h,p[2]+z*b+x*r0*u,n,whiteFold,fold?.94:.83);
    const next=root+1+2*((j+1)%count);
    m.index.push(root,throat,next+1,throat,next+1,next,throat,next,rim);
  }
}

// Two staggered rows around the equator soften the angular edges
// of the old four-sided fruit. The top vertex is the stalk endpoint.
function wallBerry(m,p,a,r,tone){
  const top=m.vertex(...p,[0,1,0],tone,1.13);
  const bottom=m.vertex(p[0],p[1]-2.16*r,p[2],[0,-1,0],tone,.76);
  for(let j=0;j<5;j++){
    for(let k=0;k<2;k++){
      const t=a+(j+k*.5)*TAU/5,u=Math.cos(t),v=Math.sin(t);
      m.vertex(p[0]+u*r*.92,p[1]-r*(.59+.96*k),p[2]+v*r*.92,[u,k?-.48:.48,v],tone,k?.89:1.04);
    }
    const near=bottom+1+j*2,next=bottom+1+(j+1)%5*2;
    m.index.push(top,near,next,near,near+1,next,near+1,next,next+1,bottom,near+1,next+1);
  }
}

// The rachis carries a broad shoulder and tapers toward a single berry.
// A berry's top pole coincides with its own short stalk.
function wallBunch(m,p,a,green,far){
  const stem=linear(species.vine.stalk),hook=offset(p,a,.25,-.075);
  wallTwig(m,p,hook,.009,stem,.84);
  p=offset(hook,a,.052,-.092);
  wallTwig(m,hook,p,.008,stem,.91);
  for(let j=0;j<(far?3:8);j++){
    const q=offset(p,a,.004,j?(far?-.056:-.0214):-.047);
    wallTwig(m,p,q,.006,stem,1);p=q;
    const n=far?1:8-j;
    for(let k=0;k<n;k++){
      const b=k*TAU/n+j*2.41+a,r=far?.039-.007*j:.0102+.0011*Math.sin(b*3.3);
      const top=offset(q,b,far?0:.0044*(n-1),far?0:-.008-.004*Math.cos(2.72*b));
      if(!far)wallTwig(m,q,top,.0036,stem,.89);
      const tone=green?unripe:grapes[(2*k+j)%grapes.length];
      if(far)m.head([top[0],top[1]-r,top[2]],r,r,tone);
      else wallBerry(m,top,b,r,tone);
    }
  }
}

// The low outer petals roll back while the centre stays cupped.
// A second, short whorl appears in only some of the planted varieties.
function wallRose(m,p,a,r,c,double){
  const tilt=1.11-.47*Math.cos(3.21*a),u=Math.cos(a),v=Math.sin(a),sn=Math.sin(tilt),cs=Math.cos(tilt);
  const at=(t,w,h,col,k)=>{
    const x=r*Math.cos(t)*w,y=r*Math.sin(t)*w,z=h*r;
    return m.vertex(p[0]+u*(cs*x+sn*z)-v*y,p[1]+cs*z-sn*x,p[2]+v*(cs*x+sn*z)+u*y,
      [sn*u-u*cs*x/r+.54*v*y/r,cs+.57*sn*x/r,sn*v-v*cs*x/r-.54*u*y/r],col,k);
  };
  const root=at(0,0,0,c,.73);
  for(let j=0;j<5;j++){
    const t=j*TAU/5+a,h=.18+.11*Math.cos(5.23*t),k=1+.07*Math.sin(2*t);
    const hub=at(t,.58,.11,c,1.1),left=at(t-.78,.66,h+.23,c,.91);
    at(t-.54,.92*k,h+.11,c,1.03);
    at(t-.21,1.06*k,h+.06,c,1.12);
    at(t,.97*k,h+.10,c,1.08);
    at(t+.26,1.05*k,h+.16,c,1.15);
    at(t+.53,.95*k,h+.28,c,.99);
    at(t+.76,.71,h+.31,c,.93);
    m.index.push(root,left,hub,root,hub,left+6);
    for(let i=0;i<6;i++)m.index.push(left+i,left+i+1,hub);
    if(double){
      const inner=at(t+.18,.71,h+.51,c,1),rim=at(t+.63,.81,h+.6,c,1.07);
      const close=at(t+1.12,.58,h+.68,c,.93);
      m.index.push(root,inner,rim,root,rim,close);
    }
    const tip=at(t,.17,.32,roseEye,1.06);
    const base=at(t-.69,.29,.16,roseEye,.93);
    at(t+.69,.28,.24,roseEye,1);
    m.index.push(root,base,tip,root,tip,base+1,tip,base,base+1);
  }
}

// Lobes turn towards the light along several separate folds. A
// thin raised rib follows the two centre points on ivy and grape.
// Ivy and vine come out of the chart with their lobes, teeth and veins; the
// sheet they are cut from is folded along the midrib and bent over its length.
const charted=kind=>kind==='ivy'||kind==='vine';
// Its lower edge runs from the petiole down past the two lobes at the foot.
const sheets=[[],[[-.78,.34],[0,.34],[.78,.34]]].map(middle=>[[-.64,-.76],[0,0],[.64,-.76],...middle,[-.78,1.06],[0,1.06],[.78,1.06]]);
function wallBlade(m,p,a,size,outline,hang,c,gain,far,plain=false,kind=''){
  const u=Math.cos(a),v=Math.sin(a),h=Math.cos(hang),d=-Math.sin(hang);
  const roll=.24*Math.sin(a*2.54+p[1]*5),arrow=outline===species.bindweed.arrow;
  const point=(x,t,y,k,chart)=>{
    const height=y+x*roll,side=(x*.88-roll),bend=.42*(t-.23);
    return m.vertex(p[0]+size*(u*h*t-v*x-u*d*height),p[1]+size*(d*t+h*height),p[2]+size*(v*h*t+u*x-v*d*height),
      [u*(-d+h*bend)-v*side,h+d*bend,v*(-d+h*bend)+u*side],c,gain*k,chart);
  };
  if(!far&&charted(kind)){
    const k=sheets[plain?0:1].map(([x,t])=>point(x,t,(t<0?.04:-.15*t*t)-.20*Math.abs(x),.92+.24*t-.10*Math.abs(x),leafUV(x,t)));
    for(let j=0;j+3<k.length;j+=3)for(const s of [0,1])m.index.push(k[j+s],k[j+s+1],k[j+s+4],k[j+s],k[j+s+4],k[j+s+3]);
    return;
  }
  if(far){
    const w=arrow?.47:.86,k=point(0,0,0,.77);
    point(-w,.21,-.05,.91);point(0,1.09,-.11,1.18);point(w,.29,-.1,1.03);
    m.index.push(k,k+1,k+2,k,k+2,k+3);
    return;
  }
  if(plain){
    const k=outline.map(([x,t])=>point(x,t,-.13*t*t-.14*Math.abs(x),.87+.24*t-.19*Math.abs(x)));
    for(let j=2;j<k.length;j++)m.index.push(k[0],k[j-1],k[j]);
    return;
  }
  const hub=point(0,.33,.08,1.15);
  for(const [x,t] of outline)point(x,t,-.13*t*t-.14*Math.abs(x),.87+.24*t-.19*Math.abs(x));
  for(let j=0;j<outline.length;j++)m.index.push(hub,hub+1+j,hub+1+(j+1)%outline.length);
  if(!arrow){
    const b=point(-.031,.34,.11,1.49),tip=hub+1+outline.length/2;
    m.index.push(hub,hub+1,b,hub,b,tip);
  }
}

// No blade grows larger than its species allows (plants/leaf-size.js). Where a
// cane asks for more, its place is filled by a tuft of leaves of natural size,
// the first at the node and the others on short stalks of their own, so the
// outline of the plant and every random draw stay as they were.
export const most={ivy:.083,vine:.1235,bindweed:.078,rose:.060,pea:.077};
function sprayLeaf(m,p,a,size,kind,c,gain,hang,shoot,detail,far){
  const limit=most[kind];
  if(far||size<=limit){tuftLeaf(m,p,a,size,kind,c,gain,hang,shoot,detail,far);return}
  const n=Math.min(kind==='pea'?2:kind==='rose'?4:5,Math.ceil((size/limit)**2*.9)),k=.90+.10*Math.sin(9*a+31*p[1]);
  tuftLeaf(m,p,a,limit*k,kind,c,gain,hang,shoot,detail,far);
  for(let i=1;i<n;i++){
    const b=a+(i%2?1:-1)*(.50+.17*i)+.2*Math.sin(5*a+i),d=(size-limit*.45)*(.42+.58*i/(n-1));
    const q=offset(p,b,d*Math.cos(hang),-d*Math.sin(hang)*.8+.012*i);
    wallTwig(m,p,q,.0032,shoot,.95);
    const turn=b+.5*Math.sin(7*b+i);
    if(kind==='rose'||kind==='pea'){
      const l=limit*(.92-.06*i),lift=1.1-hang*.56,dip=.45+hang*.31;
      for(const s of kind==='rose'?[-1.05,0,1.05]:[-.56,.56])jarBlade(m,q,turn+s,l*(s?.84:.95),l*.30,lift,dip,c,gain*(.9+.07*i),true,true);
    }
    else wallBlade(m,q,turn,limit*(.98-.06*i),smallLeaf[kind],hang+.2*Math.sin(11*b),c,gain*(.88+.07*i),false,true,kind);
  }
}
// The same outlines in five points for the leaves behind the first.
export const smallLeaf={ivy:[0,2,4,8,12,14].map(i=>species.ivy.outline[i]),vine:[[0,0],[-.55,.20],[-.36,.69],[0,1],[.40,.70],[.55,.22]],
  bindweed:[[0,0],[-.42,-.12],[0,1],[.42,-.12]]};
// Leaflets sit on paired petiolules, with a terminal leaflet in the
// rose and a tendril in the pea. Far foliage shares the same nodes.
function tuftLeaf(m,p,a,size,kind,c,gain,hang,shoot,detail,far){
  const rose=kind==='rose';
  if(kind==='ivy'||kind==='vine'||kind==='bindweed'){
    const f=species[kind],outline=f.wallOutline??f.outline??f.arrow;
    if(kind==='ivy'&&detail&&p[1]>2.15){
      // An occasional unlobed shoot above the parapet. The berries
      // belong to a later season.
      jarBlade(m,p,a,size*.94,size*.34,.71,.56,c,gain,false,far);
    }else wallBlade(m,p,a,size,outline,hang,c,gain,far,false,kind);
    if(detail&&!far&&kind==='vine')tendril(m,p,a+1.42,size*.87,shoot);
    return;
  }
  const dip=.45+hang*.31,lift=1.1-hang*.56;
  if(far){
    shrubLeaf(m,p,a,size*1.32,size*(rose?.57:.49),lift,dip,c,gain,true);
    return;
  }
  if(rose){
    const q=offset(p,a,size*.39,size*(lift-dip*.7)*.38);
    wallTwig(m,p,q,.0046,shoot,.93);
    if(detail)for(const s of [-1,1])shrubLeaf(m,p,a+1.19*s,size*.58,size*.21,lift*.88,dip,c,gain*.92,false);
    for(const s of [-1,1])jarBlade(m,q,a+.97*s,size*.74,size*.25,lift*.87,dip,c,gain,false,false);
    jarBlade(m,q,a,size*.89,size*.32,lift,dip*.89,c,gain*1.09,false,false);
  }else{
    for(const s of [-1,1])jarBlade(m,p,a+.56*s,size,size*.316,lift+.09*s,dip,c,gain,true,false);
    if(detail)tendril(m,p,a,size*1.16,shoot);
  }
}

function wallFlower(m,p,kind,a,l,bloom,shoot,far,late,double){
  if(kind==='pea'&&!late){peaSpike(m,p,a,l,bloom,shoot,far);return}
  const rose=kind==='rose';
  const q=offset(p,a,l*.71,l*(.21+.41*Math.sin(a)));
  if(late&&!rose){
    if(!far){
      // Pea pod or still furled bindweed, mounted at the same node.
      const pod=linear(species[kind].pod),pea=kind==='pea';
      wallTwig(m,p,q,.0038,shoot,1);
      if(pea)shrubLeaf(m,q,a,l*.63,l*.091,-.29,.66,pod,1,false);
      else m.head([q[0],q[1]+.012,q[2]],.007,.012,pod);
    }
    return;
  }
  wallTwig(m,p,q,rose?.0048:.0036,shoot,.97);
  if(rose){
    if(late&&far){
      const k=m.vertex(...q,[0,.4,1],roseHips[0],.86);
      m.vertex(...offset(q,0,.014,.024),[0,.5,1],roseHips[1],.97);
      m.vertex(...offset(q,3.14,.014,.024),[0,.5,1],roseHips[1],1.09);
      m.index.push(k,k+1,k+2);
    }else if(late)roseHip(m,q,a,roseHips[Math.abs(Math.round(a*6))%3],.024,far);
    else if(far)jarBloom(m,q,a,1.25-.42*Math.cos(3.2*a),l*.48,bloom,roseEye,5,true);
    else wallRose(m,q,a,l*.46,bloom,double);
  }else bindweedCup(m,q,a,l*.311,bloom,.24+.38*Math.cos(a*3),far);
}

// Start at the measured cane feet. Training and pruning are
// conjectural. Ivy fans low against plaster. A vine rises as a
// twisted stock, then runs on two arms. Roses bend under their own
// weight. The two lighter twiners trail down over the edge.
function wallCane(kind,s,j,side,top,x0,fall,seed){
  const t=j/20,k=Math.min(t/.55,1),u=Math.max(0,(t-.55)/.45);
  const wave=Math.sin(t*17+s),phase=Math.sin(4.1*s+.72*seed);
  const back=.06+.05*Math.sin(k*9+s);
  let x=x0,y=top*k,z=back;
  if(kind==='ivy'){
    x+=side*(.92*k+.14*u)+k*(.085*wave+.09*phase);
    y*=.87+.13*phase;
    y+=.08*Math.sin(Math.PI*u)-Math.min(1.24*fall,top*.39)*u;
    z+=.18*Math.sin(u*1.72);
  }else if(kind==='vine'){
    const shoulder=Math.max(0,(k-.39)/.61);
    x=x0*(1-Math.min(1,2*k))+.026*k*wave+side*(.69*shoulder**1.6+.34*u);
    y+=.075*k*phase+.11*Math.sin(u*5+s)*u-.79*fall*u*u;
    z+=.26*Math.sin(u*2.3);
  }else if(kind==='rose'){
    x+=side*(.66*k**1.52+.43*u)+k*.047*wave;
    y*=.93+.07*phase;
    y+=.18*Math.sin(Math.PI*u)-fall*u*u;
    z+=.37*Math.sin(u*2.24);
  }else{
    const light=kind==='bindweed';
    x+=side*(.82*k*k+.24*u)+k*(.09*wave+.045*Math.sin(j*2.7+s));
    y*=1-(light?.071:.116)*(1+phase);
    // Keep the trailing leaves, including the wider far blade, off the ground.
    const length=Math.min(top*.512,fall*(light?1.37:.91));
    y+=.18*Math.sin(Math.PI*u)-length*u**1.37;
    z+=.32*Math.sin(u*2.05)+k*.029*Math.cos(j*2.7+s);
  }
  return [x,y,z];
}

// A cane runs up the wall, folds over the coping and trails back down.
// Preserve the starts of the nine original canes. Use a subset of the
// old tuft draws to build the same twigs at both distances.
export function climber(kind,seed,{high=2.2,wide=1.9,drop=1.1,far=false}={}){
  const m=builder(),r=new RNG('climber/'+kind+seed);
  const {leaves,l,bloom,much,outline}=kinds[kind],form=species[kind];
  const woody=kind==='rose'||kind==='vine',ivy=kind==='ivy';
  const stem=linear(form.wood??form.stem),shoot=linear(form.shoot??form.leaf[1]);
  const light=linear(form.young??form.leaf.at(-1));
  const stages=20,full=kind==='bindweed'||kind==='rose'||ivy;
  const spread=kind==='pea'?1.13:kind==='bindweed'?1.16:kind==='rose'?1.11:1;
  // Door canes share the same nine starts. Train them up the narrow
  // plaster pier. Across all planted door frames the nearest centre is
  // 1.04 m to the right, 1.58 m to the left in this local orientation.
  // The training method and walking width are conjectural.
  const pier=high===2.75&&wide===1.05;
  const turn=x=>x>.28?.28+(x-.28)/(1+(x-.28)/.19):
    x<-.72?-.72+(x+.72)/(1-(x+.72)/.22):x;
  for(let s=0;s<9;s++){
    const side=(s/4-1)*wide*r.range(.75,1),top=high*r.range(.93,1.06),x0=r.range(-.16,.16),fall=drop*r.range(.35,1);
    const path=[];
    for(let j=0;j<=stages;j++){
      const t=j/stages,p=wallCane(kind,s,j,side,top,x0,fall,seed);
      if(pier&&j){
        const reach=(p[0]-x0)*.73-.21*t;
        p[0]=turn(x0+reach);
      }
      if(j){
        const w=(woody?.026:ivy?.015:.012)*(1-.63*t);
        wallTwig(m,path[j-1],p,w,t<.48?stem:shoot,.91);
      }
      path.push(p);
    }
    if(kind==='vine'&&s%2)wallBunch(m,path[18],1.17+.11*s,seed===0||seed===4,far);

    for(let i=0;i<96;i++){
      const t=.13+.87*r.random()**.62,dx=r.range(-1,1),dy=r.range(-1,1),dz=r.random();
      const size=l*spread*r.range(.83,1.34),tint=r.pick(leaves),a=r.range(-.45,Math.PI+.45);
      const tilt=r.range(.32,1.39),gain=r.range(.84,1.19);
      const bend=r.random(),roll=r.random(),age=r.random();
      if(!outline){r.random();r.random();r.random()}
      let petal;
      if(bloom.length&&t>.3&&r.random()<much){
        petal=r.pick(bloom);
        // Three offsets for the spray and seven draws for each of
        // the former five flower fans. Keep the next cane's seed.
        for(let k=0;k<38;k++)r.random();
      }
      if(full?i%3===2:i%2===1)continue;
      const j=Math.round((ivy?t**1.26:t)*stages),p=path[j];
      const reach=Math.min(1,1.62*t)*(kind==='rose'?.285:.32);
      const q=[p[0]+dx*reach*1.18,p[1]+(.91*dy-.32*(j>15))*reach,Math.max(.026,p[2]+(dz-.13)*reach*1.22)];
      if(pier)q[0]=turn(q[0]);
      const elbow=pointOn(p,q,.47);
      elbow[0]+=.063*(roll-.5);elbow[1]+=.089*(bend-.31);elbow[2]+=.034;
      const young=age>.88&&t>.64;
      if(far){
        const length=size*(kind==='bindweed'?1.55:ivy?1.25:kind==='vine'?1.33:1.38);
        wallTwig(m,p,q,.008,shoot,.91);
        sprayLeaf(m,q,a,length,kind,young?light:tint,gain,tilt,shoot,false,true);
      }else{
        wallTwig(m,p,elbow,woody?.0066:ivy?.0056:.0053,shoot,.91);
        wallTwig(m,elbow,q,woody?.005:ivy?.0044:.0042,shoot,1);
        sprayLeaf(m,elbow,a+1.9,size*.998,kind,tint,gain*.87,tilt*.91,shoot,false,false);
        sprayLeaf(m,q,a,size,kind,young?light:tint,gain,tilt,shoot,i%6===0,false);
        if(kind==='pea'&&i%4===0){
          for(const s of [-1,1])shrubLeaf(m,elbow,a+s*.53,size*.91,size*.26,.44,.89,tint,gain*.95,false);
        }
        if(kind!=='rose')sprayLeaf(m,q,a-1.74,size*.88,kind,tint,gain*.91,tilt+.08,shoot,false,false);
      }
      if(petal){
        const old=age<(kind==='rose'?.37:.23);
        const facing=1.52+dx*1.23;
        const hue=kind==='rose'?pointOn(bloom[seed%3],petal,.29):petal;
        wallFlower(m,q,kind,facing,size,hue,shoot,far,old,seed===1||seed===4);
      }
    }
  }
  const g=m.finish('Climber '+kind,charted(kind));
  // A blade facing the support bends forward at contact. Do not
  // change the original root or the frame in public-places.
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i);
    if(z<0)p.setZ(i,z/(1-z/.022));
    if(pier){
      // Bend just the outermost leaf tips, including the longer
      // distant blades. A hard cut makes a flat edge in silhouette.
      const x=p.getX(i);
      if(x>.53)p.setX(i,.53+(x-.53)/(1+(x-.53)/.11));
      if(x<-1)p.setX(i,-1+(x+1)/(1-(x+1)/.13));
    }
  }
  // The tops of the old city frames are measured above the root. Keep
  // that silhouette on approach and at a distance.
  const target=form.wallTop[seed];
  if(target&&high===(seed%2?2.75:2.2)){
    g.computeBoundingBox();
    g.scale(1,target/g.boundingBox.max.y,1);
  }
  return faceFoliage(g).toNonIndexed();
}
// A shrub has a few long-lived leaders. Short flowering shoots grow at
// different heights, with actual opposite pairs or whorls at their nodes.
// The placement seed controls the same skeleton at both viewing distances.
const pointOn=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const offset=(p,a,d,y)=>[p[0]+Math.cos(a)*d,p[1]+y,p[2]+Math.sin(a)*d];

// Continuous wood below the new shoots. No open cut at the top.
function leader(m,path,tone,far){
  const sides=far?3:5;
  let prior;
  for(const [level,p] of path.entries()){
    const radius=[.031,.023,.014,.004][level];
    let ring;
    for(let j=0;j<sides;j++){
      const angle=j*TAU/sides,u=Math.cos(angle),v=Math.sin(angle);
      const k=m.vertex(p[0]+radius*u,p[1],p[2]+radius*v,[u,.07,v],tone,.64+.11*level+.13*Math.sin(3*angle));
      ring??=k;
    }
    if(prior!==undefined)for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      m.index.push(prior+j,ring+j,prior+k,prior+k,ring+j,ring+k);
    }
    prior=ring;
  }
  for(let j=1;j<sides-1;j++)m.index.push(prior,prior+j+1,prior+j);
}

// Grow all the way from the node. The blade narrows at its foot, twists
// through the shoulder and bends down under its own weight at the tip.
function shrubLeaf(m,p,a,len,w,lift,bend,c,gain,far){
  const u=Math.cos(a),v=Math.sin(a),roll=.28*Math.sin(7*a);
  const point=(t,side,k)=>{
    const d=t*len,across=w*side,up=lift-2*t*bend;
    const twist=roll+.26*side;
    return m.vertex(p[0]+u*d-v*across,p[1]+d*(lift-t*bend)+across*roll,p[2]+v*d+u*across,
      [-u*up+v*twist,1,-v*up-u*twist],c,gain*k);
  };
  const b=point(0,0,.57);
  if(far){
    point(.5,-1.56,.81);point(.52,1.56,1);point(1,0,1.16);
    m.index.push(b,b+2,b+1,b+1,b+2,b+3);
  }else{
    point(.32,-.87,.77);point(.3,.85,.92);
    point(.72,-.8,.96);point(.69,1,1.17);point(1,0,1.15);
    m.index.push(b,b+2,b+1,b+1,b+2,b+3,b+3,b+2,b+4,b+3,b+4,b+5);
  }
}

// The five-lobed corolla faces out of the terminal cluster. The throat
// touches its pedicel, even on the lowest hanging flowers.
function terminalFlower(m,p,a,size,tone,throat,far){
  const u=Math.cos(a),v=Math.sin(a);
  const eye=m.vertex(...p,[.8*u,.6,.8*v],pointOn(tone,throat,.24),.68);
  const n=far?5:15;
  for(let i=0;i<n;i++){
    const notch=!far&&i%3===0,t=TAU*i/n+.3*a+(notch?-.14:0),d=(notch?.54:1)*size;
    const x=d*Math.cos(t),y=d*Math.sin(t),rise=(notch?.24:.47)*size;
    m.vertex(p[0]-v*x+u*(.8*rise-.6*y),p[1]+.8*y+.6*rise,p[2]+u*x+v*(.8*rise-.6*y),
      [u*(.8+.19*Math.sin(t))+.25*v*Math.cos(t),.6-.22*Math.sin(t),v*(.8+.19*Math.sin(t))-.25*u*Math.cos(t)],
      tone,notch?.74:1.12);
    m.index.push(eye,eye+i+1,eye+(i+1)%n+1);
  }
}

// A reddening rind and the persistent pointed calyx on its lower end.
function hangingFruit(m,p,a,radius,skin,blush,crown,far){
  const n=far?5:10,top=m.vertex(...p,[0,1,0],skin,1.05);
  const ring=(i,width,y,ny)=>{
    const b=a+i*TAU/n,u=Math.cos(b),v=Math.sin(b);
    const red=.43+.42*Math.max(0,u)+.13*Math.cos(2*a);
    return m.vertex(p[0]+u*width*radius,p[1]-y*radius,p[2]+v*width*radius,
      [u,ny,v],pointOn(skin,blush,red),1.08-.22*y);
  };
  for(let i=0;i<n;i++)ring(i,.78,.31,.83);
  for(let i=0;i<n;i++)ring(i,1,1,.02);
  for(let i=0;i<n;i++)ring(i,.78,1.72,-.8);
  const base=m.vertex(p[0],p[1]-1.94*radius,p[2],[0,-1,0],skin,.66);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,b=top+1+i,c=top+1+j;
    m.index.push(top,c,b,b,c,b+n,c,c+n,b+n,b+n,c+n,b+2*n,c+n,c+2*n,b+2*n,base,b+2*n,c+2*n);
  }
  if(!far)for(let i=0;i<6;i++){
    const t=a+i*TAU/6;
    for(const [b,w,y] of [[t-.53,.24,1.84],[t+.53,.24,1.84],[t,.34,2.25+.08*Math.sin(3*t)]]){
      m.vertex(p[0]+Math.cos(b)*radius*w,p[1]-radius*y,p[2]+Math.sin(b)*radius*w,
        [Math.cos(b),-.12,Math.sin(b)],crown,.78);
    }
    const k=base+1+i*3;
    m.index.push(k,k+1,k+2);
  }
}

function shrubCrown(kind,seed,keep){
  const starts=[];
  const m=builder(),r=new RNG('shrub/'+kind+seed),tall=kind==='oleander';
  const f=species[kind],leaves=f.leaf.map(linear),wood=linear(f.wood),shoot=linear(f.shoot);
  const bloom=tall?f.flower[seed&1].map(linear):[scarlet],throat=linear(f.throat);
  const count=tall?14:15,sprays=tall?12:15,nodes=tall?5:7,perNode=tall?3:2;
  for(let s=0;s<count;s++){
    const a=s*2.4+r.range(-.19,.19),t=Math.sqrt((s+.3)/count);
    const h=(tall?2.5:2.2)*(1-.33*t*t)*r.range(.89,1.04),d=t*.74;
    const root=offset([0,0,0],a,.087,-.05),turn=r.range(-.33,.33);
    const path=[root,offset(root,a+turn,d*.68,h*.26),
      offset(root,a-turn*.59,d*.97,h*.64),offset(root,a+.05,d*.82,h)];
    leader(m,path,wood,!!keep);
    for(let j=0;j<sprays;j++){
      const last=j===sprays-1,b=a+2.4*j+turn;
      const q=.61+(2.39*j)/(sprays-1),leg=Math.min(2,Math.floor(q));
      const start=last?path[3]:pointOn(path[leg],path[leg+1],q-leg);
      const reach=r.range(.18,.315)*(last?.58:1),lift=r.range(.11,.33);
      const bend=offset(start,b+turn,reach*.56,lift*.68);
      const end=offset(bend,b,reach*.44,lift*.32+r.range(-.06,.075));
      const first=m.index.length,far=keep&&!keep.has(s*sprays+j);
      m.stem(start,bend,.0065,shoot,.73);
      starts.push(m.index[first]);
      m.stem(bend,end,.00475,shoot,.51);
      for(let n=0;n<nodes;n++){
        const u=.16+1.84*n/(nodes-1),place=u<1?pointOn(start,bend,u):pointOn(bend,end,u-1);
        const angle=b+n*Math.PI/perNode+r.range(-.14,.14);
        for(let k=0;k<perNode;k++){
          const dir=angle+k*TAU/perNode,len=tall?r.range(.166,.214):r.range(.083,.113);
          const rise=r.range(.2,1.3),sag=r.range(.33,1.08);
          const pigment=leaves[r.int(0,leaves.length-1)],value=.7+.18*u+r.range(-.09,.13);
          if(!far||n%3===1||n===nodes-1)
            // Broad low pairs are mostly in shade. A second fold is
            // reserved for the exposed tips and the top of the shrub.
            for(const twin of far?[0]:[0,1]){
              // Two leaves of natural length stand where one long one did.
              const l=far?len:len*(tall?.70:.62)*(twin?.93:1),turn=twin?dir+.5*TAU/perNode+.2*Math.sin(9*dir):dir;
              shrubLeaf(m,place,turn,l,l*(tall?.135:.26)*(far?1.64:1),rise,sag,pigment,value,far||twin||n===0||j<3);
            }
        }
      }
      const flowering=tall?(last||j===sprays-3&&s%2===0):last&&s%4===0;
      if(flowering){
        const flowers=tall?r.int(5,8):2;
        for(let i=0;i<flowers;i++){
          const angle=a+i*2.4,tip=offset(end,angle,r.range(.022,.092),r.range(.046,.128));
          const size=r.range(.029,.042),colour=r.pick(bloom);
          if(far&&i%2)continue;
          m.stem(end,tip,.0027,shoot);
          terminalFlower(m,tip,angle,size*(far?1.42:1),colour,throat,far);
        }
      }
      if(!tall&&j===sprays-4+s%3){
        const tip=offset(end,b,.037,-.029),skin=linear(r.pick(f.unripe));
        m.stem(end,tip,.004,shoot,.95);
        hangingFruit(m,tip,b,r.range(.038,.055),skin,linear(r.pick(f.rind)),linear(f.crown),far);
      }
    }
  }
  return {geometry:m.finish('Shrub '+kind),starts};
}

function shrubForm(kind,seed,far){
  const {geometry,starts}=shrubCrown(kind,seed);
  const points=geometry.attributes.position;
  // Match the four original public-square variants, including the root
  // plane and measured envelope. No placement or distance gate changes.
  const [height,radius]=species[kind].envelope[seed&3];
  let max=0,spread=0,top=0,edge=0;
  for(let i=0;i<points.count;i++){
    const y=points.getY(i),d=Math.hypot(points.getX(i),points.getZ(i));
    if(y>max){max=y;top=i}
    if(d>spread){spread=d;edge=i}
  }
  let g=geometry;
  if(far){
    // Retain the whole shoot at each extreme. Use one scale for both
    // forms so even the smallest wood joints stay fixed across a swap.
    const keep=new Set([edge,top].map(i=>starts.findLastIndex(k=>k<=i)));
    g=shrubCrown(kind,seed,keep).geometry;
    geometry.dispose();
    const p=g.attributes.position;
    // The broader leaf shoulders in the reduced mesh can project past
    // the outline. Clip just those points instead of rescaling the wood.
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z);
      if(d>spread)p.setXYZ(i,x*spread/d,p.getY(i),z*spread/d);
      if(p.getY(i)>max)p.setY(i,max);
    }
  }
  g.scale(radius/spread,height/max,radius/spread);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,-.05);
  return faceFoliage(g);
}
export function shrub(kind,seed){
  return shrubForm(kind,seed,false);
}
// Trained leaders and tied lateral shoots are conjectural. The frame,
// three stock positions and span are fixed by the existing street model.
export function arbour(kind,width,far=false){
  const k=kit('arbour/'+kind+width),m=builder(),r=new RNG('arbour/'+kind+width);
  const W=width/2-.12,D=1.5,H=3.05,pole=[.20,.125,.066];
  for(const x of [-W,W]){
    for(const z of [-D,D])k.rod([x,-.9,z],[x*1.0,H,z],.062,pole,7,.05);
    k.rod([x,H,-D-.3],[x,H,D+.3],.052,pole,6);
  }
  for(let i=0;i<7;i++){const z=-D-.15+i*(2*D+.3)/6;k.rod([-W-.22,H+.07,z],[W+.22,H+.09,z],.034,pole,6)}
  const f=species[kind],vine=kind==='vine',pea=kind==='pea';
  const wood=linear(f.wood??f.stem),shoot=linear(f.shoot??f.stem);
  const look={...kinds[kind],kind,shoot,far};
  const len=vine?.204:pea?.151:.131;
  // Two opposite spurs lean out of the trellis. Near the eaves a
  // shoot turns down toward the street, with hips, pods or bunches
  // suspended from its lower side.
  function node(p,a,edge){
    // Keep the low spurs close to the post and on its inward face.
    // This keeps them out of gates in the two walls along a lane.
    const close=p[1]<2.94&&Math.abs(p[0])>W-.12;
    const spread=r.range(.075,.154)*(close?.26:1);
    for(const s of [-1,1]){
      const b=a+(s===1?0:Math.PI)+r.range(-.56,.56);
      const q=offset(p,b,spread*r.range(.74,1.18),r.range(-.135,.08)+(edge&&!close?(vine?.097:pea?.195:.105):0));
      const inward=p[0]>0?Math.PI:0;
      if(close){
        q[0]=p[0]-Math.sign(p[0])*spread;
        q[2]=p[2];
      }
      if(Math.abs(q[2])>1.53)q[2]=Math.sign(q[2])*(1.53+.26*(Math.abs(q[2])-1.53));
      trainedStem(m,p,q,.0065,shoot,true);
      foliage(m,r,q,len*r.range(.78,1.27)*(close?.51:1),look,()=>{
        const point=b+r.range(-.8,.8);
        return close?inward+.29*Math.sin(point):point;
      },far,
        edge?[.48,1.78]:[-.36,.67]);
    }
    const b=a+r.range(-1.7,1.7);
    if(vine){
      if(r.random()<(edge?.009:.045)){
        const green=r.random()<.32;
        if(!close)wallBunch(m,p,b,green,far);
      }
    }else if(r.random()<(edge?.53:.24)){
      // Carry some flowers under the beams. The ends of the
      // canopy turn up above the approach to a sloping street.
      let socket=p;
      if(!edge){
        const reach=Math.max(.14,Math.min(1,(W-Math.abs(p[0])-.224)*1.31));
        const rim=Math.max(.29,Math.min(1,(1.72-Math.abs(p[2]))*1.94));
        const drop=reach*rim*(pea?.512:.44)*Math.min(1,W/1.5)*(.81+.19*Math.sin(3*b+.6));
        const q=offset(p,b,.078,-drop*.58);
        if(Math.abs(p[2])>1.32)q[2]-=Math.sign(p[2])*.09;
        socket=offset(q,b-.35,.063,-drop*.42);
        trainedStem(m,p,q,.007,shoot,far);
        trainedStem(m,q,socket,.006,shoot,far);
      }
      const bearing=close?(p[0]>0?Math.PI:0)+.11*Math.sin(b):b;
      flower(m,socket,r.range(.097,.149)*(close?.61:1),{...look,angle:bearing},r);
    }
  }
  function trail(p,a,side){
    const max=side?8:6;
    const n=r.int(3,max),swing=r.range(-.7,.7);
    // Run the shoots along the timber and turn the two end rows back
    // over the lane. Keep the eaves short above high thresholds.
    const lateral=Math.min(1,Math.max(0,(1.33-Math.abs(p[0]))/.59));
    const turn=p[0]<0?-1:1;
    for(let j=1;j<=n;j++){
      const t=j/n,b=a+swing*Math.sin(4*t);
      const d=.127-.106*t,drop=(side?.018+.005*t:.043+.011*t)*(1-.69*lateral);
      const q=offset(p,b,d*(side?.16:-.86),-drop);
      q[0]+=turn*d*.74*lateral;
      trainedStem(m,p,q,.008,shoot,far);
      node(q,b+1.48,true);
      p=q;
    }
  }
  for(const [x,z] of [[-W,-D],[W,D],[-W,D]]){
    let p=[x,0,z];
    for(let i=1;i<=16;i++){
      const a=i*.55,q=[x-Math.sign(x)*(.063+.007*Math.cos(a)),H*i/16,z+.02*Math.sin(a)];
      // Both planes meet the soil, even on the distant form.
      trainedStem(m,p,q,pea?.013:.025,wood,far&&i>1);
      if(i>=4&&(i>=8||i%2===0))node(q,a,true);
      p=q;
    }
    // The left stocks each carry part of the length. The right one
    // runs all the way back to the fourth post.
    const limit=x>0?7:z<0?4:3;
    for(let i=0;i<limit;i++){
      const row=z<0?i:6-i,t=-D-.15+row*.55;
      const q=[x+r.range(-.05,.05),H+.126,t];
      trainedStem(m,p,q,.021,wood,far);p=q;
      if(i%2===0||r.random()<.58)trail(q,x<0?Math.PI:0,true);
      const count=Math.ceil((W+.15)/.098),wave=r.range(.68,1.32);
      let last=q;
      for(let j=1;j<=count;j++){
        const part=j/count;
        // Outer arms bow back from the two ends of the frame.
        const u=x-(x+Math.sign(x)*.15)*part;
        const arch=(row===0||row===6)?Math.min(1,Math.max(0,(1.11-Math.abs(u))/.72)):0;
        const bend=TAU*part*wave;
        const v=[u,H+.17+.084*arch+.061*Math.cos(bend+row)+r.range(-.014,.014),
          t-.225*arch*Math.sign(t)+.106*Math.sin(bend)+r.range(-.016,.016)];
        trainedStem(m,last,v,.013-.005*part,shoot,far);
        node(v,Math.PI/2-arch*1.11,false);
        if((row===0||row===6)&&j%5===2&&r.random()<.85)
          trail(v,row===0?-Math.PI/2:Math.PI/2,false);
        last=v;
      }
    }
  }
  // Preserve the original tip for each used span, with all post
  // growth and the seven bearing points below the crown fixed.
  const g=m.finish('arbour',vine),pos=g.attributes.position;
  g.computeBoundingBox();
  const top=f.roofTop[width]?.[+far]??3.5,cut=H+.14;
  const scale=(top-cut)/(g.boundingBox.max.y-cut);
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>cut)
    pos.setY(i,cut+(pos.getY(i)-cut)*scale);
  const frame=k.done();
  if(vine)frame.setAttribute('uv',new Float32BufferAttribute(Array.from({length:frame.attributes.position.count},()=>plainUV()).flat(),2));
  return mergeGeometries([frame,faceFoliage(g).toNonIndexed()]);
}
// Keep each jar on the same seeded stream. Each of the old 34 leaf
// stations used one draw, plus four for every other flowering station.
function doorJars(seed){
  const r=new RNG('pots/'+seed);
  return [-.36,.08,.46].map((x,i)=>{
    const w=r.range(.12,.18),h=w*r.range(1.3,1.8),kind=(seed+i*2)%5;
    const draws=Array.from({length:kind===4?34:102},()=>r.random());
    const top=species['door-pots'].tops[seed]?.[i]??h+.31;
    return {kind,index:i,x,w,h,draws,top};
  });
}

// The axis is an edge of both narrow ribbons. A petiole, hip or flower
// starts exactly at its end. All attachments survive flattening for kit.
function stalk(m,p,q,r,c,gain,far=false){
  const u=m.vertex(...p,[0,.4,1],c,gain*.78),v=m.vertex(...q,[0,.4,1],c,gain);
  for(let i=0;i<(far?1:2);i++){
    const a=.54+i*1.65,n=[-Math.sin(a),.27,Math.cos(a)];
    const b=m.vertex(...offset(p,a,r,0),n,c,gain*.95);
    const e=m.vertex(...offset(q,a,r*.77,0),n,c,gain*1.1);
    m.index.push(u,b,v,b,e,v);
  }
}

// Cambered blades. The crease catches light on the half facing the sun.
// Hoary stock has a long narrow base, basil a broad lower blade.
function jarBlade(m,p,a,l,w,rise,dip,c,gain,stock,far){
  const u=Math.cos(a),v=Math.sin(a),roll=.68*Math.sin(a*2.21+p[1]*34);
  function blade(t,s,k){
    const j=Math.sin(Math.PI*t),q=l*t,x=w*s;
    const y=q*(rise-dip*t)+w*((1-Math.abs(s))*j*.31+s*roll);
    const b=2*dip*t-rise,radial=s*.56-roll;
    return m.vertex(p[0]+u*q-v*x,p[1]+y,p[2]+v*q+u*x,
      [u*b-v*radial,1,v*b+u*radial],c,gain*k);
  }
  const base=blade(0,0,.61),tip=blade(1,0,1.08);
  if(far){
    const l=blade(stock?.61:.45,1.18,.92),r=blade(stock?.61:.45,-1.18,1);
    m.index.push(base,l,tip,base,tip,r);
    return;
  }
  const mid=blade(.48,0,1.13);
  for(const s of [-1,1]){
    const lo=blade(stock?.32:.23,s*(stock?.53:.78),.82);
    const hi=blade(stock?.81:.76,s*(stock?.98:.72),.93);
    if(l<.054)m.index.push(lo,hi,mid);
    else{
      const edge=blade(.52,s*(stock?.84:1),.98);
      m.index.push(lo,edge,mid,edge,hi,mid);
    }
    m.index.push(base,lo,mid,hi,tip,mid);
  }
}

// Broad, overlapping rose petals or four narrow petals with a pale
// throat. Each fan shares its base with the stalk. The denser roses
// cup their inner whorl up around the eye.
function jarBloom(m,p,a,tilt,r,c,eye,n,far){
  const u=Math.cos(a),v=Math.sin(a),sn=Math.sin(tilt),cs=Math.cos(tilt);
  const axis=[sn*u,cs,sn*v];
  const point=(t,d,h,tone,gain)=>{
    const s=Math.sin(t)*d*r,j=Math.cos(t)*d*r,k=h*r;
    const radial=[j*cs*u-v*s,-sn*j,j*cs*v+u*s];
    return m.vertex(...p.map((x,i)=>x+radial[i]+axis[i]*k),axis.map((x,i)=>x-.51*radial[i]/r),tone,gain);
  };
  const root=m.vertex(...p,axis,n===4?eye:c,.65);
  const rings=far?[n===4?4:5]:n>16?[8,7,6,5]:n>5?[7,5]:[n];
  for(const [layer,count] of rings.entries()){
    for(let i=0;i<count;i++){
      const t=i*TAU/count+a+layer*.71,b=(n===4?.48:4.46/count);
      const d=(1+.063*Math.sin(i*6.7+a))*(1-layer*.182),h=.18+.24*layer+.072*Math.sin(4*t);
      const left=point(t-b*.7,d*.81,h,c,.92),right=point(t+b*.67,d*.82,h+.07,c,1.04);
      if(far){m.index.push(root,left,right);continue}
      const l=point(t-.36*b,d,h+.13,c,1.1),r=point(t+.41*b,d*.97,h+.15,c,1.07);
      const fold=point(t,d*.42,h*.31,c,.91);
      m.index.push(root,left,fold,left,l,fold,l,r,fold,r,right,fold,right,root,fold);
    }
  }
  if(n!==4&&!far){
    const tip=point(0,0,.28,eye,1.05);
    let last=point(0,.21,.12,eye,.93);
    for(let i=1;i<=6;i++){
      const j=point(i*TAU/6,.21,.12,eye,i%2?.95:1.12);
      m.index.push(root,last,j,tip,last,j);last=j;
    }
  }
}

// A hip developing where a flower has gone. Its dried calyx is darker
// than the rounded fruit. The short stalk and the hip share the base.
function roseHip(m,p,a,c,size,far){
  const stem=linear(species.rose.stem);
  const axis=(t,r)=>m.vertex(p[0]+.004*Math.cos(a)*t,p[1]+t*size,p[2]+.004*Math.sin(a)*t,[0,r,0],c,.83);
  const base=axis(0,-1),tip=axis(1,1),sides=far?4:6;
  for(let i=0;i<sides;i++){
    const u=Math.cos(i*TAU/sides),v=Math.sin(i*TAU/sides);
    const ring=(t,r)=>m.vertex(p[0]+.004*Math.cos(a)*t+size*r*u,p[1]+size*t,p[2]+.004*Math.sin(a)*t+size*r*v,
      [u,t-.41,v],c,.76+t*.44);
    const k=ring(.33,.40),next=k+2*(i===sides-1?1-sides:1);
    ring(.74,.35);
    m.index.push(base,k,next,k,next,k+1,next,next+1,k+1,k+1,next+1,tip);
  }
  const q=offset(p,a,.004,size);
  const t=m.vertex(...offset(q,a+.74,.001,.003),[0,1,0],stem,.75);
  for(let i=0;i<3;i++){
    const b=a+i*2.09;
    const j=m.vertex(...offset(q,b,.004,.002),[0,1,0],stem,.8);
    m.index.push(t,j,tip);
  }
}

function jarGrowth({kind,index,w,h,draws,top},far){
  const m=builder(),rose=kind===0||kind===3,stock=kind===2,blooming=kind===1;
  const plant=rose?species.rose:stock?species.violet:species.basil;
  const stem=linear(plant.stem),leaves=plant.leaf.map(linear),tones=plant.flower.map(linear);
  let cursor=0;
  const sample=()=>draws[cursor++%draws.length];
  const pick=list=>list[Math.floor(sample()*list.length)];
  const count=rose?7:stock?9:10;
  const phase=TAU*sample(),height=top-.88*h;
  for(let i=0;i<count;i++){
    const a=phase+2.4*i+.36*sample(),spread=Math.sqrt(i/count);
    const length=w*(.14+spread*(rose?.84:stock?.77:.88))*(.86+.2*sample());
    const up=height*(.93-.33*spread+.24*sample()-(i%3===2?.15:0));
    const turns=rose?5:stock?8:5,flowering=blooming&&i<3;
    let p=offset([0,-.012,0],a,length*.31,0);
    for(let j=1;j<=turns;j++){
      const t=rose?[0,.18,.4,.62,.86,1][j]:j/turns;
      const q=offset([0,0,0],a+.21*Math.sin(j*1.7+i),length*(.32+t*.79),up*t);
      stalk(m,p,q,(.0041-.0021*t),stem,.84+t*.49,far);
      p=q;
      const b=a+j*(rose?2.72:stock?2.4:Math.PI/2)+.51*sample(),z=(1.23-.32*t)*(.92+.23*sample());
      const tone=pick(leaves),gain=.78+.29*t;
      if(rose&&j<turns){
        // Alternate compound leaves. The lower ones carry five leaflets.
        const primary=offset(q,b,.014*z,.012);
        const distal=offset(primary,b,.026*z,.005+.014*sample());
        stalk(m,q,primary,.0024,stem,1,true);
        stalk(m,primary,distal,.0024,stem,1,true);
        for(const node of j<3?[primary,distal]:[distal]){
          for(const s of [-1,1])jarBlade(m,node,b+s*1.15,.042*z,.016*z,.72,.91,tone,gain,false,far);
        }
        jarBlade(m,distal,b,.049*z,.018*z,.59,.79,tone,gain,false,far);
      }else if(stock){
        const g=1.14-.24*t;
        // The lowest rosette clears the clay lip before arching down.
        const arc=j===1?.27:j===2?.20:0;
        jarBlade(m,p,b,.104*z*g,.015*z*g,.84+t*.45+arc,1.14-.26*t,tone,gain,true,far);
      }else if(!rose){
        const size=(flowering?.054:.063)*z;
        const tilt=.82+.31*sample();
        for(const s of [0,Math.PI])jarBlade(m,p,b+s,size,size*.33,tilt,1.23-.24*t,tone,gain,false,far);
      }
    }

    if(rose){
      if(i===0||i===3||i===5){
        const n=kind===0?5:(index===1||i===3?12:26);
        const color=kind===0?tones[i===0?0:2]:tones[i===3?1:0];
        jarBloom(m,p,a,.34+.8*sample(),.031+.009*sample(),color,linear(plant.eye),n,far);
      }else{
        roseHip(m,p,a,linear(pick(plant.hip)),.017+.007*sample(),far);
      }
    }else if(stock){
      // Mostly bare siliques by August. A little late colour in a
      // tended pot is a D20 conjecture.
      for(let j=0;j<(i<3?5:2);j++){
        const q=offset(p,a,.003,.016);
        stalk(m,p,q,.0033,stem,1,far);p=q;
        const b=a+j*2.4,flower=i<3&&j>0;
        const end=offset(p,b,flower?.021:.015,flower?.011:.041);
        stalk(m,p,end,flower?.0029:.0032,flower?stem:linear(plant.pod),1,far);
        if(flower)jarBloom(m,end,b,.69+sample()*.68,.017,pick(tones),linear(plant.pod),4,far);
      }
    }else if(flowering){
      // Older green cups low on each spike, pale lips above.
      for(let j=0;j<5;j++){
        const q=offset(p,a,.0015,.016);
        stalk(m,p,q,.0029,stem,1.05,far);p=q;
        for(let s=0;s<(far?2:4);s++){
          const b=a+s*Math.PI/2+j*.77;
          const bud=offset(q,b,j===4?.004:.008,.005);
          const flower=j===2||j===3;
          stalk(m,q,bud,.004,linear(plant.calyx),.95,true);
          if(flower){
            const k=m.vertex(...bud,[0,1,0],tones[0],.87);
            const d=offset(bud,b,.007,-.003);
            m.vertex(...offset(d,b-1.57,.0048,.003),[0,1,0],tones[0],1.07);
            m.vertex(...offset(d,b+1.57,.0048,.003),[0,1,0],tones[1],1.04);
            m.index.push(k,k+1,k+2);
          }
        }
      }
    }
  }
  const form=m.finish(rose?'Rose cutting':stock?'Hoary stock':'Basil');
  form.computeBoundingBox();
  form.scale(1,height/form.boundingBox.max.y,1);
  return faceFoliage(form);
}

export function doorPlant(seed,index,far=false){
  return jarGrowth(doorJars(seed)[index],far);
}

export function pots(seed){
  const k=kit('pots/'+seed),clay=[.46,.20,.093],plants=[];
  for(const jar of doorJars(seed)){
    const {x,w,h}=jar;
    k.turn([[0,0],[w*.62,0],[w,h],[w*1.12,h],[w*.9,h*.9],[0,h*.88]],clay,[x,0,0],[],12);
    plants.push(jarGrowth(jar,false).translate(x,h*.88,0).toNonIndexed());
  }
  const jars=k.done(),{position,color}=jars.attributes;
  // The last two triangles of each lathe sector close the
  // vessel. Colour only this cap as moist earth, leaving the clay alone.
  const [centre,rim]=species['door-pots'].soil.map(linear);
  for(let i=0;i<position.count;i+=30)for(let j=i+24;j<i+30;j++){
    const c=(j-i>=26&&j-i<=28)?centre:rim;
    color.setXYZ(j,...c.map(v=>v*(.93+.11*Math.sin(i))));
  }
  return mergeGeometries([jars,...plants]);
}

// `far` gives the lighter model for the end of the street. Even seeds suit a
// yard wall, odd seeds the narrower strip beside a house door.
export function blossomModel(kind,seed,far=false){
  if(kind==='pots')return pots(seed);
  if(kind==='oleander'||kind==='pomegranate')return far?shrubForm(kind,seed,true):shrub(kind,seed);
  if(kind.startsWith('arbour-'))return arbour(kind.slice(7),seed,far);
  return climber(kind,seed,seed%2?{high:2.75,wide:1.05,drop:.75,far}:{high:2.2,wide:2.1,drop:1.15,far});
}
