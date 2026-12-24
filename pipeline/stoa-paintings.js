// The four pictures of the Stoa Poikile, painted by code and saved as WebP.
//   node pipeline/stoa-paintings.mjs
//
// The paintings are lost. Pausanias 1.15.1-3 gives subjects, order and the
// main figures. The manner follows what is said and copied of Polygnotos and
// his circle about 460 BCE: contour drawing with flat washes in few colours,
// names beside the figures, and people set at different heights on rolling
// ground. Four colours carry everything, white, yellow, red and black (Cicero,
// Brutus 70; Pliny, NH 35.50): the sea is black thinned over white, the leaves
// are yellow and black. There is no modelled light, which came a generation
// later with Apollodoros (Pliny, NH 35.60). A wash gathers along its contour,
// and thinned lines mark muscle and bone, as on white-ground oil flasks.
// Every pose, costume and grouping is our own invention.
import {atticStroke} from '../src/arch/attic-lettering.js';
export const boards={
  oinoe:{w:6.4,h:2.6},amazons:{w:7.4,h:2.6},troy:{w:7.4,h:2.6},marathon:{w:9.4,h:2.6},
};
const C={line:'#43271a',white:'#eadfc6',cream:'#d9c49a',ochre:'#bd8a3e',gold:'#c99a45',red:'#96412c',deep:'#6d2a20',
  black:'#2c2420',brown:'#7a4f30',skin:'#b5764a',pale:'#ead9bd',grey:'#8d8475',blue:'#565c5b',green:'#6b6440',rose:'#b87a60',thin:'rgba(96,48,26,.62)'};
export {C};
let g,U,seed=1;
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const rad=a=>a*Math.PI/180;
const at=(p,a,l)=>[p[0]+Math.sin(rad(a))*l,p[1]+Math.cos(rad(a))*l]; // 0 hangs down, positive is forward
const mid=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function ink(w=.045,c=C.line){g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap='round'}
// A line from a brush held aslant: heavy one way, thin the other.
function nib(draw,w,c){
  ink(w*.62,c);g.beginPath();draw();g.stroke();
  g.save();g.translate(w*.30,w*.20);g.beginPath();draw();g.stroke();g.restore();
}
// Colour laid wet pools towards its edge and dries thinner inside.
function pool(draw,w){
  g.save();g.beginPath();draw();g.clip();
  for(const [k,a] of [[7,.055],[4.2,.07],[2.2,.10]]){ink(w*k,'rgba(74,34,18,'+a+')');g.beginPath();draw();g.stroke()}
  g.restore();
}
function shape(draw,fill,w=.045,c){
  if(fill){g.beginPath();draw();g.fillStyle=fill;g.fill();if(w>.02)pool(draw,w)}
  if(w)nib(draw,w,c);
}
const M=(p)=>g.moveTo(p[0],p[1]),L=(p)=>g.lineTo(p[0],p[1]);
const B=(a,b,c)=>g.bezierCurveTo(a[0],a[1],b[0],b[1],c[0],c[1]);
function line(pts,w,c){shape(()=>{M(pts[0]);for(let i=1;i<pts.length-1;i++){const m=mid(pts[i],pts[i+1]);g.quadraticCurveTo(pts[i][0],pts[i][1],...(i===pts.length-2?pts[i+1]:m))}if(pts.length===2)L(pts[1])},null,w,c)}
// A muscle: widths at both joints and at the fullest part, more on one side.
function limb(a,b,w0,w1,w2,fill,{t=.32,back=.65,front=.35,outline=.042}={}){
  const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1,n=[-d[1]/l,d[0]/l];
  const off=(k,w)=>{const m=mid(a,b,k);return [m[0]+n[0]*w,m[1]+n[1]*w]};
  const fore=()=>{M(off(0,w0));B(off(t*.6,w0+(w1-w0)*2*front),off(t*1.7,w0+(w1-w0)*2*front),off(1,w2))};
  const aft=()=>{L(off(1,-w2));B(off(t*1.7,-w0-(w1-w0)*2*back),off(t*.6,-w0-(w1-w0)*2*back),off(0,-w0))};
  const all=()=>{fore();aft()};
  g.beginPath();all();g.fillStyle=fill;g.fill();
  // Close the joint, so that thigh and shin or arm and forearm are one form.
  for(const [q,w] of [[a,w0],[b,w2]]){g.beginPath();g.arc(q[0],q[1],w*.93,0,7);g.fill()}
  if(outline){pool(all,outline);nib(fore,outline);nib(()=>{M(off(1,-w2));B(off(t*1.7,-w0-(w1-w0)*2*back),off(t*.6,-w0-(w1-w0)*2*back),off(0,-w0))},outline);
    // The long muscle, in thinned paint.
    if(fill===C.skin||fill===C.pale){nib(()=>{M(off(.10,w0*.42));B(off(.3,w1*.05),off(.5,-w1*.25),off(.74,-w2*.35))},.024,C.thin);nib(()=>{M(off(.62,w2*.75));B(off(.74,w2*.5),off(.84,w2*.35),off(.94,w2*.45))},.018,C.thin)}}
}
function hand(p,a,skin,open){
  const q=at(p,a,.22);shape(()=>{g.ellipse(...mid(p,q,.6),.15,.11,rad(90-a),0,7)},skin,.035);
  if(!open)for(const k of [.02,.07,.12])nib(()=>{M(at(at(p,a,.15+k),a+90,.07));L(at(at(p,a,.17+k),a-90,.05))},.016,C.thin);
  if(open)for(const k of [-16,-4,8,20]){line([at(p,a,.2),at(at(p,a,.2),a+k,.24)],.075,C.line);line([at(p,a,.2),at(at(p,a,.2),a+k,.22)],.045,skin)}
}
function foot(p,a,skin,boot){
  g.save();g.translate(...p);g.rotate(rad(-a));
  shape(()=>{M([-.17,-.12]);B([-.26,.12],[-.22,.24],[-.12,.25]);L([.62,.25]);B([.7,.18],[.5,.08],[.32,.02]);B([.2,-.04],[.15,-.1],[.13,-.16])},boot??skin,.04);
  if(!boot){line([[-.13,.02],[.17,.0]],.035);line([[.12,.0],[.3,.24]],.03);line([[-.2,.25],[.62,.26]],.05,C.deep)}
  g.restore();
}
function head(p,o,skin){
  g.save();g.translate(...p);g.rotate(rad(o.nod??0));g.scale(1,-1);
  const hair=o.hair??C.deep;
  if(o.long)shape(()=>{M([.1,.95]);B([-.6,1.05],[-.62,.3],[-.5,-.35]);B([-.35,-.5],[-.2,-.4],[-.1,-.1])},hair,.035);
  shape(()=>{M([-.2,-.32]);B([-.2,.05],[-.46,.2],[-.44,.55]);B([-.42,.9],[-.1,1.02],[.12,.95]);B([.3,.88],[.35,.74],[.36,.64]);
    L([.475,.41]);B([.47,.36],[.42,.36],[.385,.35]);L([.42,.29]);L([.375,.245]);L([.405,.19]);B([.36,.15],[.4,.1],[.36,.04]);B([.28,-.03],[.16,.0],[.1,.02]);B([.12,-.1],[.13,-.2],[.17,-.32])},skin,.036);
  if(o.beard)shape(()=>{M([-.03,.4]);B([.08,.3],[.2,.33],[.36,.33]);L([.42,.27]);L([.36,.235]);B([.46,.1],[.46,-.14],[.34,-.24]);B([.12,-.14],[-.02,.05],[-.03,.4])},o.beard===true?hair:o.beard,.032);
  // the eye is drawn long, in profile
  shape(()=>{M([.12,.545]);B([.2,.61],[.27,.6],[.325,.555]);B([.26,.51],[.18,.51],[.12,.545])},C.white,.022);
  shape(()=>g.arc(.255,.556,.036,0,7),C.black,0);line([[.1,.665],[.22,.715],[.35,.67]],.032);
  line([[.38,.245],[.29,.24]],.026);nib(()=>{M([.40,.375]);B([.35,.40],[.33,.37],[.35,.345])},.018,C.line);nib(()=>{M([.13,.5]);B([.2,.465],[.27,.475],[.32,.51])},.014,C.thin);
  if(!o.beard)nib(()=>{M([.1,.28]);B([.12,.18],[.18,.1],[.26,.08])},.014,C.thin);
  if(o.beard)for(let i=0;i<6;i++)nib(()=>{M([.06+.055*i,.24-.02*i]);B([.1+.055*i,.1-.02*i],[.12+.05*i,.0],[.13+.045*i,-.12-.01*i])},.013,C.black);
  if(!o.helmet&&!o.cap){
    shape(()=>{M([.33,.76]);B([.24,.66],[.05,.72],[.02,.5]);B([-.04,.36],[-.14,.4],[-.17,.18]);B([-.5,.1],[-.54,.45],[-.46,.66]);B([-.4,1.0],[-.02,1.08],[.16,.99]);B([.28,.94],[.34,.86],[.33,.76])},hair,.034);
    for(let i=0;i<5;i++)line([[.24-.1*i,.93-.02*i],[.0-.09*i,.8-.05*i],[-.05-.08*i,.58-.07*i]],.02,C.black);
    if(o.fillet)line([[.34,.73],[-.05,.76],[-.47,.62]],.07,o.fillet);
    if(o.bun)shape(()=>g.ellipse(-.52,.42,.19,.16,.4,0,7),hair,.03);
    if(o.veil)shape(()=>{M([.25,.98]);B([-.1,1.18],[-.62,1.0],[-.6,.4]);B([-.62,.0],[-.7,-.4],[-.75,-.9]);L([-.05,-.9]);B([-.1,-.2],[-.12,.3],[.02,.62]);B([.08,.8],[.2,.85],[.25,.98])},o.veil,.04);
    if(o.wreath)for(let i=0;i<7;i++){g.save();g.translate(.32-.13*i,.78+.05*Math.sin(i*1.1));g.rotate(.8-.3*i);shape(()=>g.ellipse(0,.03,.1,.04,0,0,7),C.green,.015);g.restore()}
  }
  if(o.cap==='phrygian'||o.cap==='persian'){
    const f=o.capColor??C.ochre;
    shape(()=>{M([.36,.7]);B([.1,.72],[-.02,.55],[-.02,.3]);L([.06,-.08]);L([-.16,-.12]);L([-.3,-.34]);L([-.5,-.2]);B([-.56,.3],[-.56,.7],[-.4,.95]);B([-.2,1.3],[.2,1.42],[.42,1.18]);B([.36,1.02],[.34,.88],[.36,.7])},f,.038);
    line([[.35,.74],[0,.76],[-.12,.3]],.05,C.red);for(let i=0;i<4;i++)shape(()=>g.arc(-.32+.13*i,.92+.06*i,.028,0,7),C.red,0);
  }
  if(o.cap==='pilos')shape(()=>{M([.38,.68]);L([-.5,.58]);B([-.44,1.0],[-.14,1.42],[.02,1.42]);B([.2,1.3],[.34,.95],[.38,.68])},o.capColor??C.brown,.038);
  if(o.helmet){
    const f=o.helmet,crest=o.crest??C.red;
    // horsehair crest on a low stilt
    shape(()=>{M([.42,1.04]);B([.36,1.52],[-.35,1.62],[-.72,1.12]);B([-.9,.8],[-.92,.2],[-.82,-.28]);B([-.72,.0],[-.68,.4],[-.5,.72]);B([-.3,1.12],[.1,1.2],[.42,1.04])},crest,.035);
    g.save();g.beginPath();M([.42,1.04]);B([.36,1.52],[-.35,1.62],[-.72,1.12]);B([-.9,.8],[-.92,.2],[-.82,-.28]);B([-.72,.0],[-.68,.4],[-.5,.72]);B([-.3,1.12],[.1,1.2],[.42,1.04]);g.clip();
    for(let i=0;i<13;i++){const a=i/12,b=2.55-2.75*(1-a)+.0,r=1.0;const c=[-.12,.55];
      const u=[c[0]+.62*Math.cos(.35+2.6*a),c[1]+.62*Math.sin(.35+2.6*a)*.9],v=[c[0]+.95*Math.cos(.3+2.65*a),c[1]+.93*Math.sin(.3+2.65*a)];line([u,v],.018,C.black)}g.restore();
    line([[.4,1.05],[-.05,1.16],[-.45,.82],[-.62,.4]],.05,C.white);
    shape(()=>{M([.38,.72]);B([.36,1.0],[.05,1.1],[-.16,1.04]);B([-.5,.98],[-.56,.6],[-.5,.3]);L([-.6,.06]);L([-.24,.1]);L([-.13,.42]);L([.02,.42]);B([.02,.2],[.1,.08],[.2,.1]);B([.27,.24],[.18,.42],[.12,.56]);L([.16,.7]);L([.38,.72])},f,.038);
    line([[.36,.73],[.0,.76],[-.44,.66]],.028);line([[-.2,.9],[-.05,.85],[-.02,.95]],.025);
  }
  g.restore();
}
function hem(pts,n,depth,fill,w=.04){ // zigzag lower edge between two points
  const [a,b]=pts,out=[];for(let i=0;i<=n;i++){const m=mid(a,b,i/n);out.push([m[0],m[1]+(i%2?depth:0)])}return out;
}
function shield(p,r,o){
  g.save();g.translate(...p);g.rotate(rad(o.tilt??8));g.scale(o.turn??.82,1);
  shape(()=>g.arc(0,0,r,0,7),o.rim??C.gold,.05);shape(()=>g.arc(0,0,r*.84,0,7),o.field??C.black,.035);
  const e=o.emblem,f=o.ink??C.white,k=r;
  if(e==='lambda')shape(()=>{M([-.45*k,.52*k]);L([-.07*k,-.58*k]);L([.12*k,-.58*k]);L([.5*k,.52*k]);L([.27*k,.52*k]);L([.02*k,-.22*k]);L([-.24*k,.52*k]);g.closePath()},f,0);
  if(e==='star')shape(()=>{for(let i=0;i<16;i++){const a=i*Math.PI/8,q=(i%2?.2:.68)*k;g[i?'lineTo':'moveTo'](q*Math.sin(a),-q*Math.cos(a))}g.closePath()},f,0);
  if(e==='triskeles'){for(let i=0;i<3;i++){g.save();g.rotate(i*2.094);line([[0,0],[.02*k,-.36*k],[.3*k,-.4*k],[.34*k,-.66*k]],.15*k,f);line([[.34*k,-.66*k],[.5*k,-.62*k]],.1*k,f);g.restore()}}
  if(e==='gorgon'){shape(()=>g.arc(0,.03*k,.42*k,0,7),f,.03);for(let i=0;i<11;i++){g.save();g.rotate(-2+.4*i);line([[0,-.42*k],[.08*k,-.54*k],[-.03*k,-.7*k]],.055*k,f);g.restore()}
    for(const s of [-1,1])shape(()=>g.arc(s*.16*k,-.06*k,.075*k,0,7),C.black,0);shape(()=>{g.ellipse(0,.2*k,.22*k,.1*k,0,0,7)},C.red,.02);line([[0,-.1*k],[0,.08*k]],.04*k,C.black)}
  if(e==='serpent')line([[-.5*k,.4*k],[-.1*k,.58*k],[.1*k,.1*k],[-.3*k,-.12*k],[-.02*k,-.6*k],[.42*k,-.38*k]],.12*k,f);
  if(e==='owl'){shape(()=>{M([-.28*k,-.5*k]);B([-.5*k,.1*k],[-.2*k,.5*k],[.0,.6*k]);B([.34*k,.4*k],[.4*k,-.1*k],[.28*k,-.5*k]);g.quadraticCurveTo(0,-.36*k,-.28*k,-.5*k)},f,.03);for(const s of [-1,1]){shape(()=>g.arc(s*.14*k,-.22*k,.11*k,0,7),C.white,.025);shape(()=>g.arc(s*.14*k,-.22*k,.05*k,0,7),C.black,0)}}
  if(e==='bull'){shape(()=>{M([-.2*k,-.2*k]);L([-.1*k,.42*k]);L([.1*k,.42*k]);L([.2*k,-.2*k]);g.closePath()},f,.02);line([[-.18*k,-.18*k],[-.52*k,-.22*k],[-.42*k,-.56*k]],.08*k,f);line([[.18*k,-.18*k],[.52*k,-.22*k],[.42*k,-.56*k]],.08*k,f)}
  if(e==='inside'){line([[-.7*k,-.15*k],[0,-.02*k],[.7*k,-.15*k]],.17*k,C.gold);line([[.45*k,-.5*k],[.62*k,0],[.45*k,.5*k]],.04*k,C.red)}
  g.restore();
}
function pelta(p,r,o){g.save();g.translate(...p);g.rotate(rad(o.tilt??-20));shape(()=>{g.arc(0,0,r,.12,Math.PI-.12);g.quadraticCurveTo(-r*.55,-r*.55,-r*.42,-r*.02);g.quadraticCurveTo(0,r*.25,r*.42,-r*.02);g.quadraticCurveTo(r*.55,-r*.55,r*.99,r*.12)},o.field??C.ochre,.05);
  for(let i=0;i<5;i++)shape(()=>g.arc(-.5*r+.25*r*i,.42*r+.1*r*Math.sin(i*2),.05*r,0,7),C.red,0);g.restore()}
function weapon(p,a,kind){
  const up=(l)=>at(p,a,l);
  if(kind==='spear'){line([up(-2.6),up(3.4)],.075,C.line);line([up(-2.6),up(3.4)],.04,C.ochre);const t=up(3.4),q=up(4.0);shape(()=>{M(t);L(at(up(3.6),a+90,.12));L(q);L(at(up(3.6),a-90,.12));g.closePath()},C.grey,.03);line([up(-2.6),up(-2.95)],.06,C.grey)}
  if(kind==='sword'){line([up(-.1),up(.22)],.12,C.brown);line([at(up(.22),a+90,.16),at(up(.22),a-90,.16)],.08,C.line);shape(()=>{M(at(up(.24),a+90,.06));B(at(up(.7),a+90,.05),at(up(1.1),a+90,.15),up(1.6));B(at(up(1.1),a-90,.15),at(up(.7),a-90,.05),at(up(.24),a-90,.06))},C.grey,.03)}
  if(kind==='axe'){line([up(-.8),up(1.7)],.09,C.brown);const q=up(1.5);g.save();g.translate(...q);g.rotate(rad(180-a));shape(()=>{M([0,-.12]);L([.45,-.3]);g.quadraticCurveTo(.6,0,.45,.3);L([0,.12]);L([-.38,.05]);L([-.38,-.05]);g.closePath()},C.grey,.03);g.restore()}
  if(kind==='bow'){g.save();g.translate(...p);g.rotate(rad(90-a));shape(()=>{M([-.1,-1.3]);B([.5,-1.0],[.35,-.4],[0,0]);B([.35,.4],[.5,1.0],[-.1,1.3])},null,.09,C.brown);line([[-.1,-1.3],[-.75,0],[-.1,1.3]],.02);g.restore()}
  if(kind==='staff'){line([up(-2.1),up(3.6)],.1,C.line);line([up(-2.1),up(3.6)],.065,C.brown)}
  if(kind==='plough'){line([up(-1),up(1.4)],.16,C.brown);line([up(1.4),at(up(1.4),a-55,.95)],.2,C.brown);const e=at(up(1.4),a-55,.95);shape(()=>{M(at(e,a+35,.16));L(at(e,a-55,.5));L(at(e,a-145,.16));g.closePath()},C.grey,.03)}
  if(kind==='club'){limb(up(-.2),up(1.9),.08,.2,.2,C.brown,{t:.6,back:.5,front:.5});for(let i=0;i<5;i++)shape(()=>g.arc(...up(.7+.25*i),.05,0,7),C.line,0)}
}
const flow=(p,q,n,sag,c=C.line,w=.028)=>{for(let i=1;i<n;i++){const a=mid(p[0],p[1],i/n),b=mid(q[0],q[1],i/n);line([a,[mid(a,b)[0]+sag*(i%2?1:-.6),mid(a,b)[1]],b],w,c)}};
function pattern(a,b,w,c){for(let i=0;i<6;i++){const m=mid(a,b,.08+i*.15),d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),n=[-d[1]/l*w,d[0]/l*w],e=mid(a,b,.15+i*.15);line([[m[0]+n[0],m[1]+n[1]],e,[m[0]-n[0],m[1]-n[1]]],.035,c)}}

// A person seven and a half heads tall. x,y is the ground under the lowest foot.
export function person(o){
  // A shield hangs on the left arm, so its face shows on men facing left.
  if((o.f??1)<0&&o.guard==='far'&&!o.pelta)o={...o,guard:'near',arm:o.arm2,arm2:o.arm,hold:o.hold2,hold2:o.hold,aim:o.aim2,aim2:o.aim,open:o.open2,open2:o.open};
  const f=o.f??1,s=(o.s??.15)*U,east=o.dress==='persian'||o.dress==='amazon';
  const woman=['peplos','amazon'].includes(o.dress),skin=o.skin??(woman?C.pale:C.skin),cloth=o.cloth??C.white,trim=o.trim??C.red;
  const lean=o.lean??3,[T1,S1]=o.near??[8,-4],[T2,S2]=o.far??[-10,-14];
  const [a1,b1]=o.arm??[10,30],[a2,b2]=o.arm2??[-10,10];
  g.save();g.translate(o.x*U,o.y*U);g.scale(f*s,s);if(o.roll)g.rotate(rad(o.roll));
  const hip=[0,0],h1=[-.1,.05],h2=[.12,.02],k1=at(h1,T1,1.85),n1=at(k1,S1,1.75),k2=at(h2,T2,1.85),n2=at(k2,S2,1.75);
  const low=o.sit??Math.max(n1[1],n2[1])+.25;g.translate(0,-low);
  const neck=at(hip,180-lean,2.25),chest=mid(hip,neck,.62),s1=[neck[0]-.42,neck[1]+.3],s2=[neck[0]+.4,neck[1]+.3];
  const e1=at(s1,a1,1.32),w1=at(e1,b1,1.12),e2=at(s2,a2,1.32),w2=at(e2,b2,1.12);
  const long=o.dress==='peplos'||o.dress==='himation';
  if(o.cloak&&!long)shape(()=>{M([s2[0],s2[1]-.1]);B([neck[0]-.6,neck[1]],[-1.2-(o.fly??0)*.5,chest[1]],[-1.1-(o.fly??0),.9-(o.fly??0)*.7]);L([-.55-(o.fly??0)*.8,1.15-(o.fly??0)*.6]);L([-.3-(o.fly??0)*.4,.8]);B([-.2,.2],[.1,-.8],[s2[0],s2[1]-.1])},o.cloak,.04);
  if(o.hold2)weapon(at(w2,b2,.18),o.aim2??90,o.hold2);
  if(o.guard==='far'&&!o.pelta)shield(mid(e2,w2,.45),o.r??1.12,{...o.shield,emblem:'inside',field:o.shield?.back??C.brown});
  const sleeve=east?cloth:null;
  limb(s2,e2,.24,.26,.17,sleeve??skin);limb(e2,w2,.17,.2,.1,sleeve??skin,{t:.25});if(sleeve){pattern(s2,e2,.17,trim);pattern(e2,w2,.13,trim)}hand(w2,b2,skin,o.open2);
  const leg=(h,k,n,S)=>{const t=east?(o.leg??C.cream):skin;limb(h,k,.36,.38,.21,t,{t:.3,back:.45,front:.55});limb(k,n,.2,.25,.11,t,{t:.3,back:.8,front:.2});
    if(east){pattern(h,k,.26,trim);pattern(k,n,.17,trim)}
    if(!east&&!long)for(const e of [-1,1])nib(()=>{M([k[0]+.03+e*.13,k[1]-.12]);B([k[0]+.03+e*.17,k[1]],[k[0]+.03+e*.13,k[1]+.12],[k[0]+.03+e*.04,k[1]+.15])},.024,C.thin);
    if(o.greaves){limb(at(k,S,-.05),mid(k,n,.93),.21,.25,.13,C.gold,{t:.3,back:.75,front:.25});line([at(k,S,.1),mid(k,n,.6)],.025)}
    if(!long||o.showFeet!==false)foot(n,S,skin,east?C.brown:o.boot)};
  leg(h2,k2,n2,S2);leg(h1,k1,n1,S1);
  // trunk
  const waist=mid(hip,neck,.18);
  shape(()=>{M([neck[0]-.16,neck[1]+.1]);B([s1[0]-.05,s1[1]-.25],[s1[0]-.3,s1[1]],[s1[0]-.12,s1[1]+.4]);B([chest[0]-.62,chest[1]+.4],[waist[0]-.42,waist[1]-.1],[h1[0]-.36,h1[1]+.05]);L([h2[0]+.36,h2[1]+.05]);B([waist[0]+.4,waist[1]-.1],[chest[0]+.68,chest[1]+.3],[s2[0]+.1,s2[1]+.35]);B([s2[0]+.22,s2[1]-.05],[s2[0],s2[1]-.26],[neck[0]+.16,neck[1]+.1])},cloth,.045);
  if(!long){ // short pleated skirt follows both thighs
    const d=o.skirt??1.2,back=Math.min(T1,T2),fore=Math.max(T1,T2),lo=[at([h1[0]-.36,h1[1]],back*.85-9,d),at([h2[0]+.36,h2[1]],fore*.85+7,d)];
    const z=hem(lo,9,.13);shape(()=>{M([h1[0]-.36,h1[1]-.05]);L(z[0]);z.slice(1).forEach(L);L([h2[0]+.36,h2[1]-.05])},cloth,.042);
    flow([[h1[0]-.33,h1[1]],[h2[0]+.33,h2[1]]],lo,9,.03);const hz=hem([mid(lo[0],[h1[0]-.36,h1[1]],.1),mid(lo[1],[h2[0]+.36,h2[1]],.1)],9,.11);line(hz,.06,trim);
    if(o.cuirass){ // linen corslet with shoulder flaps and pteryges
      shape(()=>{M([s1[0]+.0,s1[1]-.18]);B([chest[0]-.62,chest[1]+.3],[waist[0]-.46,waist[1]],[h1[0]-.38,h1[1]-.02]);L([h2[0]+.38,h2[1]-.02]);B([waist[0]+.44,waist[1]],[chest[0]+.68,chest[1]+.2],[s2[0]+.02,s2[1]-.18]);B([neck[0]+.1,neck[1]+.42],[neck[0]-.1,neck[1]+.42],[s1[0],s1[1]-.18])},o.cuirass,.045);
      for(let i=0;i<7;i++){const a=mid([h1[0]-.36,h1[1]],[h2[0]+.36,h2[1]],(i+.5)/7),w=.058;shape(()=>{M([a[0]-w,a[1]-.02]);L([a[0]-w*1.1,a[1]+.55]);L([a[0]+w*1.1,a[1]+.55]);L([a[0]+w,a[1]-.02])},o.cuirass,.03);line([[a[0]-w,a[1]+.47],[a[0]+w,a[1]+.47]],.05,trim)}
      line([[h1[0]-.37,h1[1]-.06],[h2[0]+.37,h2[1]-.06]],.09,trim);line([[waist[0]-.42,waist[1]-.08],[waist[0]+.42,waist[1]-.08]],.05,trim);
      for(const k of [s1,s2]){const c=[mid(k,chest,.62)[0],chest[1]+.05];line([[k[0],k[1]-.16],c],.2,C.line);line([[k[0],k[1]-.16],c],.15,o.cuirass)}
      shape(()=>{for(let i=0;i<16;i++){const a=i*Math.PI/8,q=i%2?.07:.17;g[i?'lineTo':'moveTo'](chest[0]+q*Math.sin(a),chest[1]+.1+q*Math.cos(a))}g.closePath()},trim,0);
    }else{flow([[s1[0],s1[1]],[s2[0],s2[1]]],[[waist[0]-.36,waist[1]],[waist[0]+.36,waist[1]]],6,.05);line([[waist[0]-.42,waist[1]],[waist[0]+.42,waist[1]]],.08,trim);if(east)for(let i=0;i<12;i++)shape(()=>g.arc(chest[0]-.45+.18*(i%6),chest[1]-.1+.42*(i>5?1:0)+.05*(i%2),.045,0,7),trim,0)}
  }else{
    const x0=Math.min(n1[0],n2[0],k1[0]-.1)-.32,x1=Math.max(n1[0],n2[0],k2[0]+.0)+.3,kn=k1[0]>k2[0]?k1:k2,yy=Math.max(n1[1],n2[1])+(.02);
    const z=hem([[x0,yy],[x1,yy]],10,.1);
    const inside=(path,draw)=>{g.save();g.beginPath();path();g.clip();draw();g.restore()};
    const fall=()=>{M([h1[0]-.38,h1[1]-.1]);B([Math.min(k1[0],k2[0])-.45,k1[1]],[x0,yy-.8],z[0]);z.slice(1).forEach(L);B([x1+.02,yy-.6],[kn[0]+.4,kn[1]+.3],[kn[0]+.24,kn[1]-.12]);B([kn[0]-.1,kn[1]-.42],[h2[0]+.5,h2[1]-.2],[h2[0]+.36,h2[1]-.1])};shape(fall,o.skirtColor??cloth,.045);inside(fall,()=>{
    flow([[h1[0]-.3,h1[1]],[h2[0]+.3,h2[1]]],[[x0+.05,yy-.05],[x1-.05,yy-.05]],10,.1);line(hem([[x0+.03,yy-.16],[x1-.03,yy-.16]],10,.1),.06,trim)});
    if(o.dress==='peplos'){const a=[waist[0]-.52,waist[1]+.42],b=[waist[0]+.55,waist[1]+.36],zz=hem([a,b],7,.12);shape(()=>{M([s1[0]-.08,s1[1]-.12]);B([chest[0]-.7,chest[1]+.4],[a[0],waist[1]],a);zz.slice(1).forEach(L);B([b[0],waist[1]],[chest[0]+.72,chest[1]+.3],[s2[0]+.05,s2[1]-.12]);g.quadraticCurveTo(neck[0],neck[1]+.45,s1[0]-.08,s1[1]-.12)},cloth,.042);flow([s1,s2],[a,b],8,.05);line(hem([[a[0],a[1]-.1],[b[0],b[1]-.1]],7,.11),.05,trim);line([[waist[0]-.45,waist[1]],[waist[0]+.46,waist[1]-.03]],.08,o.belt??trim)}
    else{const wrap=o.wrap??C.red,wound=()=>{M([s1[0]-.1,s1[1]-.2]);B([s1[0]-.4,chest[1]],[h1[0]-.6,h1[1]],[x0+.02,yy-1.1]);B([0,yy-.7],[kn[0],kn[1]+.5],[kn[0]+.3,kn[1]+.15]);B([kn[0]+.35,kn[1]-.4],[h2[0]+.55,h2[1]],[h2[0]+.42,h2[1]-.35]);B([chest[0]+.4,chest[1]+.6],[chest[0]-.05,chest[1]],[s1[0]+.22,s1[1]-.28])};shape(wound,wrap,.045);inside(wound,()=>{
      for(let i=0;i<7;i++)line([[s1[0]-.02+.05*i,s1[1]+.1+.22*i],[waist[0]-.35+.1*i,waist[1]+.2+.16*i],[h2[0]+.3,h2[1]-.2+.3*i]],.028)});line([[s1[0]+.2,s1[1]-.2],[chest[0]+.1,chest[1]+.2],[h2[0]+.4,h2[1]-.3]],.06,trim)}
  }
  head([neck[0]+.06,neck[1]-.2],o,skin);
  if(o.hold)weapon(at(w1,b1,.18),o.aim??90,o.hold);
  if(o.guard==='far'&&o.pelta)pelta(mid(e2,w2,.7),.95,o.pelta);
  limb(s1,e1,.25,.29,.17,sleeve??skin);limb(e1,w1,.17,.21,.1,sleeve??skin,{t:.25});if(sleeve){pattern(s1,e1,.18,trim);pattern(e1,w1,.13,trim)}
  hand(w1,b1,skin,o.open);
  if(o.cuirass||o.dress==='chiton'){const m=mid(s1,e1,.3);shape(()=>{M([s1[0]-.24,s1[1]-.12]);L([m[0]-.3,m[1]+.12]);L([m[0]+.3,m[1]+.06]);L([s1[0]+.24,s1[1]-.16])},cloth,.035);line([[m[0]-.28,m[1]+.05],[m[0]+.28,m[1]]],.04,trim)}
  if(o.guard==='near')shield(mid(e1,w1,.45),o.r??1.12,o.shield??{});
  if(o.stuck)for(const [dx,dy,a] of o.stuck){const p=[chest[0]+dx,chest[1]+dy],q=at(p,a,2.4);line([p,q],.07,C.line);line([p,q],.035,C.ochre)}
  g.restore();
  if(o.name)label(o.name,o.x+(o.nx??0),o.y-(o.ny??1.36),o.ns);
}
// Names in the letters of Attica, one brush stroke after another.
export function label(t,x,y,size=.058){
  const h=size*.80*U,gap=h*1.16,rough=seed;
  const write=(w,c)=>{[...t].forEach((q,i)=>{
    const strokes=q!==' '&&atticStroke(q);if(!strokes)return;
    const wob=k=>Math.sin(i*7.3+k*2.1+t.length)*h*.035,u=x*U+(i-(t.length-1)/2)*gap,v=y*U-h*.36;
    for(const path of strokes.split(' ')){
      const draw=()=>{for(let k=0;k<path.length;k+=2){const a=u+(Number(path[k])-5)/8*h+wob(k),b=v-(Number(path[k+1])-5)/8*h+wob(k+3);k?g.lineTo(a,b):g.moveTo(a,b)}};
      if(c)nib(draw,w,c);else{ink(w,'rgba(222,205,170,.80)');g.beginPath();draw();g.stroke()}
    }
  })};
  g.save();write(h*.42);write(h*.155,C.deep);g.restore();seed=rough;
}
// Horse about 1.5 m at the withers against a 1.7 m rider.
export function horse(o){
  const s=(o.s??.15)*U,f=o.f??1,col=o.color??C.cream,dark=o.mane??C.deep;
  g.save();g.translate(o.x*U,o.y*U);g.scale(f*s,s);g.rotate(rad(-(o.rear??0)));g.translate(0,-4.1);
  const legs=o.legs??[[60,-40],[25,-70],[-30,-62],[-52,-30]];
  const leg=(p,[a,b],hind,shade)=>{const k=at(p,a,1.75),n=at(k,b,1.55),h=at(n,b+(hind?28:-22),.42);
    limb(p,k,hind?.62:.42,hind?.6:.42,.19,shade,{t:.2,back:.5,front:.5});limb(k,n,.18,.19,.12,shade,{t:.2,back:.5,front:.5});limb(n,h,.13,.15,.17,shade,{t:.4});
    const q=at(h,b,.02);shape(()=>{M([q[0]-.16,q[1]-.08]);L([q[0]-.2,q[1]+.16]);L([q[0]+.28,q[1]+.16]);L([q[0]+.12,q[1]-.12]);g.closePath()},C.black,.03)};
  const far=o.shade??C.ochre;
  leg([1.5,-.1],legs[1],false,far);leg([-1.6,-.1],legs[3],true,far);
  shape(()=>{M([-2.15,-1.1]);B([-3.0,-1.35],[-3.2,-.3],[-2.95,.9]);B([-2.8,1.5],[-3.2,1.8],[-3.3,2.0]);B([-2.5,1.8],[-2.3,.4],[-2.1,-.6])},dark,.04);
  for(let i=0;i<5;i++)line([[-2.3-.08*i,-1.0],[-2.75-.07*i,-.2],[-2.6-.08*i,1.1]],.02,C.black);
  shape(()=>{M([-2.1,-1.15]);B([-1.3,-1.55],[-.7,-1.05],[.2,-1.12]);B([.8,-1.2],[1.1,-1.3],[1.35,-1.7]);
    B([1.55,-2.4],[1.8,-3.0],[2.3,-3.45]);L([2.32,-3.75]);L([2.5,-3.5]);B([2.75,-3.5],[2.9,-3.35],[3.0,-3.1]);L([3.65,-2.3]);B([3.75,-2.1],[3.6,-1.95],[3.42,-1.98]);L([3.2,-2.05]);B([3.0,-2.35],[2.7,-2.45],[2.55,-2.4]);
    B([2.35,-1.7],[2.35,-1.0],[2.15,-.5]);B([2.0,.2],[1.5,.55],[.9,.5]);B([.2,.55],[-.6,.55],[-1.1,.25]);B([-1.9,.75],[-2.6,-.1],[-2.1,-1.15])},col,.05);
  shape(()=>{M([2.35,-3.7]);B([1.9,-3.6],[1.2,-2.8],[.95,-1.45]);B([1.25,-1.5],[1.4,-1.7],[1.5,-1.9]);B([1.7,-2.6],[2.0,-3.1],[2.45,-3.4])},dark,.035);
  for(let i=0;i<9;i++)line([[1.15+.13*i,-1.55-.22*i],[1.4+.12*i,-1.75-.2*i]],.022,C.black);
  shape(()=>g.arc(2.88,-2.98,.075,0,7),C.black,0);line([[2.7,-3.08],[2.9,-3.12],[3.0,-3.02]],.03);shape(()=>g.arc(3.56,-2.16,.045,0,7),C.black,0);line([[3.42,-2.0],[3.28,-2.12]],.03);
  line([[2.62,-2.5],[2.72,-2.95],[2.55,-3.4]],.03);line([[2.1,-.6],[1.7,-.9],[1.5,-1.5]],.03);line([[-1.1,.25],[-1.25,-.2],[-1.0,-.6]],.03);
  line([[2.72,-3.3],[3.05,-2.35]],.05,C.red);line([[3.35,-2.62],[3.1,-2.3],[2.62,-2.62]],.05,C.red);line([[3.25,-2.2],[2.2,-1.75],[1.0,-1.9]],.04,C.red);
  leg([1.35,-.05],legs[0],false,col);leg([-1.45,-.05],legs[2],true,col);
  g.restore();
}
export function rider(o){
  const h=o.horse,k=h.s??.15,a=rad(h.rear??0);
  h.y-=2.3*Math.sin(a)*k; // rear on the hind hooves
  horse(h);
  const up=5.05+(o.lift??0);
  person({near:[58,-14],far:[60,-6],...o,x:h.x-(h.f??1)*(up*Math.sin(a)+.25)*k,y:h.y-up*Math.cos(a)*k,f:h.f??1,s:k*.97,sit:0});
}

// ---------- ground, plants, buildings
export function hill(pts,wash,edge=C.brown){
  g.save();g.scale(U,U);shape(()=>{M(pts[0]);for(let i=1;i<pts.length;i++){const m=mid(pts[i-1],pts[i]);g.quadraticCurveTo(pts[i-1][0],pts[i-1][1],m[0],m[1])}L(pts.at(-1));L([pts.at(-1)[0],2.7]);L([pts[0][0],2.7]);g.closePath()},wash,0);
  shape(()=>{M(pts[0]);for(let i=1;i<pts.length;i++){const m=mid(pts[i-1],pts[i]);g.quadraticCurveTo(pts[i-1][0],pts[i-1][1],m[0],m[1])}L(pts.at(-1))},null,.011,edge);
  for(let i=1;i<pts.length-1;i++)for(let k=0;k<3;k++){const x=pts[i][0]+(rnd()-.5)*.5,y=pts[i][1]+.07+rnd()*.16,w=.03+rnd()*.05;shape(()=>{M([x-w,y]);B([x-w*.7,y-w*.9],[x+w*.6,y-w],[x+w,y])},rnd()>.5?C.cream:null,.006,C.brown);for(let q=0;q<3;q++)line([[x+w+.02*q,y],[x+w+.022*q+.01,y-.03-rnd()*.03]],.005,C.green)}
  g.restore();
}
export function tree(x,y,h,kind='olive'){
  g.save();g.translate(x*U,y*U);g.scale(U,U);
  line([[0,0],[.03*h,-.25*h],[-.02*h,-.5*h],[.02*h,-.72*h]],.055*h,C.brown);line([[0,-.4*h],[.12*h,-.58*h],[.2*h,-.7*h]],.03*h,C.brown);line([[0,-.45*h],[-.13*h,-.6*h],[-.2*h,-.74*h]],.028*h,C.brown);
  for(let i=0;i<120;i++){const a=rnd()*6.283,r=Math.sqrt(rnd()),px=.33*h*r*Math.cos(a),py=-.78*h+.22*h*r*Math.sin(a);g.save();g.translate(px,py);g.rotate(rnd()*3.14);shape(()=>g.ellipse(0,0,.034*h,.011*h,0,0,7),[C.green,'#5b6040','#858259'][i%3],.0025);g.restore()}
  g.restore();
}
export function reeds(x,y,n,h){g.save();g.scale(U,U);for(let i=0;i<n;i++){const a=x+(rnd()-.5)*n*.028,t=h*(.6+.5*rnd()),d=(rnd()-.4)*.12;line([[a,y+rnd()*.05],[a+d*.3,y-t*.6],[a+d,y-t]],.008,i%3?C.green:C.brown);if(i%2)shape(()=>g.ellipse(a+d,y-t,.012,.045,d,0,7),C.brown,.004);else line([[a+d*.2,y-t*.4],[a+d*.2+.07,y-t*.62]],.008,C.green)}g.restore()}
export function water(pts,c=C.blue){g.save();g.scale(U,U);shape(()=>{M(pts[0]);pts.slice(1).forEach(L);g.closePath()},c,0);g.save();g.beginPath();M(pts[0]);pts.slice(1).forEach(L);g.clip();const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys);
  for(let j=0;j<9;j++)for(let x=x0;x<x1;x+=.17){const q=x+(j%2)*.085,y=y0+.03+j*.1;line([[q,y],[q+.045,y-.02],[q+.09,y],[q+.11,y+.008]],.006,C.white)}g.restore();g.restore()}
export function ship(x,y,k,f=1){ // stern to the shore
  g.save();g.translate(x*U,y*U);g.scale(f*k*U,k*U);
  for(let i=0;i<11;i++)line([[.62+.15*i,-.1],[.5+.15*i,.2]],.016,C.brown);
  shape(()=>{M([0,-.95]);B([-.13,-.7],[.02,-.35],[.24,-.22]);L([2.35,-.24]);B([2.42,-.3],[2.44,-.42],[2.42,-.52]);L([2.52,-.5]);L([2.56,-.2]);L([2.86,-.02]);L([2.4,.06]);L([.45,.09]);B([.02,.02],[-.2,-.35],[0,-.95])},C.deep,.016);
  shape(()=>{M([.2,-.13]);L([2.45,-.15]);L([2.42,-.05]);L([.36,-.03])},C.ochre,.008);
  for(let i=0;i<4;i++)line([[-.02,-.72-.03*i],[-.0+.03*i,-1.0],[.14+.03*i,-1.12+.03*i]],.022,C.gold);
  shape(()=>g.ellipse(2.52,-.13,.07,.035,0,0,7),C.white,.008);shape(()=>g.arc(2.53,-.13,.02,0,7),C.black,0);
  line([[1.35,-.22],[1.35,-1.35]],.03,C.brown);line([[.7,-1.22],[2.0,-1.3]],.024,C.brown);shape(()=>{M([.72,-1.2]);L([1.98,-1.28]);B([1.85,-1.18],[1.6,-1.12],[1.35,-1.16]);B([1.1,-1.08],[.85,-1.12],[.72,-1.2])},C.white,.01);
  line([[1.35,-1.35],[.2,-.3]],.007);line([[1.35,-1.35],[2.4,-.35]],.007);
  g.restore();
}
export function walls(x,y,w,h,{broken=false,gate=false}={}){
  g.save();g.translate(x*U,y*U);g.scale(U,U);const n=Math.round(w/.3);let top=[[0,0]];
  for(let i=0;i<n;i++){const a=i*w/n,b=(i+.5)*w/n,c=(i+1)*w/n,d=broken?h*(.45+.55*Math.abs(Math.sin(i*2.1+1))):h;top.push([a,-d],[b,-d],[b,-d+.09],[c,-d+.09])}
  top.push([w,0]);shape(()=>{M(top[0]);top.slice(1).forEach(L);g.closePath()},C.cream,.012);
  g.save();g.beginPath();M(top[0]);top.slice(1).forEach(L);g.clip();for(let j=1;j<h/.09;j++){line([[0,-j*.09],[w,-j*.09]],.005,C.brown);for(let i=0;i<w/.18+1;i++)line([[i*.18+(j%2)*.09,-j*.09],[i*.18+(j%2)*.09,-j*.09+.09]],.005,C.brown)}g.restore();
  if(gate)shape(()=>{M([w*.42,0]);L([w*.44,-h*.55]);L([w*.58,-h*.55]);L([w*.6,0])},C.black,.01);
  g.restore();
}
export function within([x,y,w,h],fn){g.save();g.beginPath();g.rect(x*U,y*U,w*U,h*U);g.clip();fn();g.restore()}
export function raw(fn){g.save();g.scale(U,U);fn(g,{shape,line,limb,M,L,B});g.restore()}

// ---------- the board: joined planks, white ground, border, fifty years of smoke
export function begin(ctx,name,px){
  g=ctx;const b=boards[name];U=px;seed=name.length*7919+name.charCodeAt(1);
  g.fillStyle=C.white;g.fillRect(0,0,b.w*U,b.h*U);
  const s=g.createLinearGradient(0,0,0,b.h*U);s.addColorStop(0,'rgba(190,160,105,.34)');s.addColorStop(.6,'rgba(220,196,150,.12)');g.fillStyle=s;g.fillRect(0,0,b.w*U,b.h*U);
}
export function finish(name){
  const {w,h}=boards[name];g.save();g.scale(U,U);
  const bw=.15;g.fillStyle=C.deep;g.fillRect(0,0,w,bw);g.fillRect(0,h-bw,w,bw);g.fillRect(0,0,.06,h);g.fillRect(w-.06,0,.06,h);
  for(const y of [bw/2,h-bw/2]){const n=Math.round(w/.2);for(let i=0;i<n;i++){const x=(i+.5)*w/n,d=y<1?1:-1;shape(()=>{g.ellipse(x,y+.008*d,.034,.05,0,0,7)},C.cream,.006);shape(()=>g.ellipse(x,y+.008*d,.013,.034,0,0,7),C.red,0);line([[x-w/n/2,y+.05*d],[x,y-.062*d],[x+w/n/2,y+.05*d]],.009,C.gold)}
    line([[0,y+(y<1?.071:-.071)],[w,y+(y<1?.071:-.071)]],.01,C.gold)}
  // hairline joints between planks, rubbed paint and lamp smoke
  for(let j=1;j<6;j++){const y=j*h/6+.01*Math.sin(j*9);line([[0,y],[w*.5,y+.003],[w,y]],.0045,'rgba(52,32,20,.5)')}
  for(let i=0;i<w*260;i++){const x=rnd()*w,y=rnd()*h,l=.02+rnd()*.13;g.strokeStyle=rnd()>.55?'rgba(246,235,208,.12)':'rgba(70,45,26,.075)';g.lineWidth=.0025+rnd()*.004;g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y+(rnd()-.5)*.004);g.stroke()}
  for(let i=0;i<w*13;i++){const x=rnd()*w,y=rnd()*h,r=.008+rnd()*.022;g.fillStyle='rgba(232,219,190,.5)';g.beginPath();for(let k=0;k<7;k++)g.lineTo(x+r*(1+rnd())*Math.cos(k*.9),y+r*(.3+rnd()*.7)*Math.sin(k*.9));g.fill()}
  hold(w,h);
  const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(58,38,22,.26)');v.addColorStop(.35,'rgba(90,60,34,.05)');v.addColorStop(1,'rgba(90,60,34,.1)');g.fillStyle=v;g.fillRect(0,0,w,h);
  g.restore();
}

// A smooth random field, one value per lattice point.
const lattice=(x,y,k)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295-.5};
function field(x,y,k){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
  return (lattice(i,j,k)*(1-u)+lattice(i+1,j,k)*u)*(1-v)+(lattice(i,j+1,k)*(1-u)+lattice(i+1,j+1,k)*u)*v}
// No ruler touched these boards. Bend every contour a few millimetres, and
// let the ground show through where the brush ran dry along the grain.
function hold(w,h){
  const W=Math.round(w*U),H=Math.round(h*U),from=g.getImageData(0,0,W,H),to=g.createImageData(W,H),a=from.data,b=to.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const m=x/U,n=y/U;
    const sx=x+U*(.011*field(m*4,n*4,1)+.0042*field(m*19,n*19,2)),sy=y+U*(.011*field(m*4,n*4,3)+.0042*field(m*19,n*19,4));
    const x0=Math.min(W-2,Math.max(0,Math.floor(sx))),y0=Math.min(H-2,Math.max(0,Math.floor(sy))),p=Math.min(1,Math.max(0,sx-x0)),q=Math.min(1,Math.max(0,sy-y0)),o=4*(x+y*W),e=4*(x0+y0*W);
    const grain=field(m*9,n*130,5)+.6*field(m*30,n*300,6),cloud=field(m*7,n*7,7)+.5*field(m*22,n*22,8),dry=Math.max(0,grain+.55*cloud-.42);
    const tone=1+.10*cloud+.075*grain;
    for(let k=0;k<3;k++){
      const c=(a[e+k]*(1-p)+a[e+4+k]*p)*(1-q)+(a[e+4*W+k]*(1-p)+a[e+4*W+4+k]*p)*q;
      b[o+k]=(c+([226,208,172][k]-c)*Math.min(.5,dry*1.5))*tone;
    }
    b[o+3]=255;
  }
  g.putImageData(to,0,0);
}
