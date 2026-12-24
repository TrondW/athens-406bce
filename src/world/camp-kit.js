// Dwellings of the country people between the Long Walls, and what lies
// round them. Four kinds on one ground plan: 4.2 by 4.6 m, door at +z.
//
// The families brought in "even the woodwork of their houses" (Thucydides
// 2.14), settled along the walls (2.17) and lived in stifling huts (2.52).
// Aristophanes has them in casks and crannies for eight years (Knights
// 792-3). After the Spartans held Dekeleia in 413 they came again. No hut
// has been identified by excavation. Shapes, sizes and fittings are
// conjectural. Metres, before the scale of each household.
import {BufferAttribute,BufferGeometry,TorusGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit} from './small-kit.js';
import {sheet,hydria,stool} from './kerameikos-kit.js';
import {vnoise3} from '../sculpt/sdf.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],hemp=[.41,.31,.17],hide=[.205,.098,.044],
  rush=[.30,.245,.11],reed=[.36,.29,.14],straw=[.52,.39,.17],willow=[.27,.175,.078],linen=[.56,.50,.38],red=[.33,.075,.045],blue=[.10,.15,.23],ochre=[.46,.29,.10],mud=[.24,.155,.092],stone=[.36,.33,.28],leaf=[.09,.14,.05];
const W=2.1,L=2.3,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=v=>Math.max(0,Math.min(1,v)),noise=(x,y,s)=>vnoise3(x,y,s);

// Woven cloth with a flat pattern in metres, and its dirt painted in.
export function cloths(seed){
  const parts=[];
  function cloth(nu,nv,f,tone,{flip=false,lift=0}={}){
    const p=[],uv=[],c=[],q=[],n=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(f(i/nu,j/nv));
    const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),mid=nu>>1,us=[0],vs=[0];
    for(let i=1;i<=nu;i++)us.push(us[i-1]+len(p[i],p[i-1]));for(let j=1;j<=nv;j++)vs.push(vs[j-1]+len(p[j*n+mid],p[(j-1)*n+mid]));
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){uv.push(.62*us[i],.62*vs[j]);const [x,y,z]=p[j*n+i],t=tone(i/nu,j/nv,x,y,z);c.push(...t)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i;flip?q.push(a,a+1,a+n,a+1,a+n+1,a+n):q.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p.flat()),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));g.setIndex(q);g.computeVertexNormals();
    if(lift){const a=g.attributes.position,b=g.attributes.normal;for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)+lift*b.getX(i),a.getY(i)+lift*b.getY(i),a.getZ(i)+lift*b.getZ(i))}
    parts.push(g);
  }
  // Sun-bleached above, splashed with mud below, streaked where rain ran.
  const worn=(base,gain=1)=>(u,v,x,y,z)=>{
    const m=clamp((.55-y+.22*noise(x*2.1,z*2.1,seed))/.55),run=.10*noise(u*17+seed,v*1.6,seed+3),blot=.13*noise(x*1.3+seed,y*1.5+z,seed+9),sun=.10*clamp((y-1.5)/1.1);
    return mix(base,mud,.72*m*m).map(q=>q*gain*(.88+run+blot+sun));
  };
  return {cloth,worn,done(){const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g}};
}

const basket=(k,x,z,r,h,fill)=>k.basket(r,h,willow,[x,0,z],fill?{fill,lump:.045}:{});
function jar(k,x,y,z,h,c=clay){const r=h*.27;k.turn([[0,0],[r*.42,0],[r*.5,h*.04],[r*.95,h*.36],[r,h*.55],[r*.62,h*.76],[r*.36,h*.84],[r*.38,h*.95],[r*.5,h],[r*.4,h],[r*.28,h*.86]],c,[x,y,z],[],14);for(const s of [-1,1])k.cord([[x+s*r*.36,y+h*.92,z],[x+s*r*.92,y+h*.88,z],[x+s*r*.86,y+h*.66,z]],h*.022,c,6,4)}
// A big storage jar (pithos) of fired clay on its side, with a family's bedding
// in the mouth. Its colour keeps the ratio of the potter's clay, which is how
// the kit knows what it is made of.
function cask(k,x,z,yaw,c=[.42,.183,.085]){
  const g=(pr,col)=>k.turn(pr,col,[x+Math.sin(yaw)*-.72,.60,z-Math.cos(yaw)*.72],[Math.PI/2,0,-yaw],26);
  g([[0,0],[.16,.01],[.36,.14],[.56,.42],[.62,.72],[.56,1.02],[.43,1.24],[.40,1.30],[.48,1.34],[.49,1.40],[.42,1.41]],c);g([[.42,1.41],[.36,1.28],[.50,1.0],[.55,.72],[.48,.4],[0,.15]],c.map(v=>v*.35));
  for(const b of [.40,.95])g([[.555+(b>.5?.02:0),b],[.60+(b>.5?.01:0),b+.03],[.56+(b>.5?.01:0),b+.06]],c.map(v=>v*1.1));
  for(const s of [-1,1])k.ball(.16,stone,[x+Math.cos(yaw)*s*.5,.06,z+Math.sin(yaw)*s*.5],[1.3,.75,1],[s,0,0],1);
  k.ball(.3,red,[x,.33,z-.05],[1.05,.36,1.35],[0,-yaw,0],2);k.ball(.17,linen,[x+.05,.45,z+.12],[1.3,.5,.8],[0,.4,0],2);
}
function chest(k,x,z,yaw){k.box(.88,.42,.5,wood,[x,.25,z],[0,yaw,0]);k.box(.94,.06,.56,pale,[x,.49,z],[0,yaw,0]);for(const a of [-1,1])for(const b of [-1,1])k.box(.07,.5,.07,bark,[x+Math.cos(yaw)*a*.42+Math.sin(yaw)*b*.22,.25,z-Math.sin(yaw)*a*.42+Math.cos(yaw)*b*.22],[0,yaw,0])}
function bed(k,x,z,c){for(let i=0;i<40;i++){const a=x+k.rng.range(-.42,.42),b=z+k.rng.range(-.85,.85);k.rod([a,.03,b],[a+k.rng.range(-.2,.2),.05,b+k.rng.range(-.2,.2)],.006,i%3?straw:rush,3,.003)}
  sheet(k,8,12,(u,v)=>[x+(u-.5)*.84,.10+.035*Math.sin(u*Math.PI)+.014*Math.sin(v*16+u*5),z+(v-.5)*1.7],c);k.ball(.17,linen,[x,.17,z-.68],[1.35,.5,.75],[],2)}
// Washing over a line between two crooked poles, at x = 3.95.
function washing(k,kinds){
  const x=3.95;for(const z of [-.55,1.85]){k.rod([x,-.08,z],[x+.03,1.86,z+.02],.032,bark,7);k.rod([x+.03,1.80,z],[x+.10,1.98,z+.08],.018,bark,5,.012)}
  const y=z=>1.80-.10*Math.sin(Math.PI*(z+.55)/2.4);k.cord([-.55,.05,.65,1.25,1.85].map(z=>[x+.02,y(z),z]),.007,hemp,16,4);
  let z=-.38;for(const [w,h,c,shape] of kinds){
    const a=z,edge=c.map(v=>v*.55);
    for(const s of [-1,1])sheet(k,10,9,(u,v)=>{const t=shape==='tunic'&&v<.28?1:shape==='tunic'?.78:1,q=a+w/2+(u-.5)*w*t;return [x+.02+s*(.014+.05*v)+.035*Math.sin(u*9+a*4)*v,y(q)+.012-(s>0?h:h*.72)*v-.02*Math.sin(u*7)*v,q]},c);
    for(const e of [.90,.94])sheet(k,10,1,(u,v)=>{const q=a+w/2+(u-.5)*w*(shape==='tunic'?.78:1),b=e+.02*v;return [x+.022+(.014+.05*b)+.035*Math.sin(u*9+a*4)*b,y(q)+.012-h*b-.02*Math.sin(u*7)*b,q]},edge);
    z+=w+.10;
  }
  k.turn([[0,0],[.21,0],[.28,.16],[.29,.2],[.27,.2],[.24,.08],[0,.03]],clay,[x-.45,0,1.35],[],20);k.turn([[0,.13],[.255,.13]],[.17,.19,.18],[x-.45,0,1.35],[],20);k.ball(.1,linen,[x-.40,.16,1.33],[1.4,.5,1],[],2);
}
function toys(k,x,z){
  // Hoop and stick, a cart on a string, knucklebones, a rag doll.
  k.add(new TorusGeometry(.27,.011,5,30),pale,[x,.014,z],[Math.PI/2,0,0]);k.rod([x+.1,.02,z-.3],[x+.42,.02,z+.05],.009,bark,5);
  k.box(.17,.035,.10,wood,[x+.45,.065,z+.25],[0,.4,0]);for(const s of [-1,1])k.turn([[0,.008],[.045,.007],[.045,-.007],[0,-.008]],pale,[x+.45+s*.03,.045,z+.25+s*.068],[Math.PI/2,0,-.4],14);k.cord([[x+.52,.065,z+.21],[x+.68,.012,z+.1],[x+.85,.01,z+.22]],.004,hemp,9,3);
  for(let i=0;i<5;i++)k.ball(.012,linen,[x-.32+.05*i,.012,z+.25+.04*Math.sin(i*4)],[1.4,.8,.8],[0,i*2,0],0);
  k.ball(.032,linen,[x-.4,.035,z-.05],[1,1,.8],[],1);k.rod([x-.38,.028,z-.02],[x-.32,.02,z+.10],.03,red,7,.045);
}
function hearthThings(k,x,z){
  // A clay brazier with its pot, a mortar, a cutting board.
  k.turn([[.165,0],[.15,.03],[.11,.08],[.16,.18],[.185,.26],[.165,.262],[.14,.20],[0,.185]],clay,[x,0,z],[],18);k.turn([[0,.27],[.10,.275],[.15,.34],[.152,.40],[.11,.46],[.125,.49],[.11,.49],[.09,.46],[0,.44]],[.09,.05,.032],[x,0,z],[],18);
  for(let i=0;i<9;i++)k.ball(.028,i%3?soot:[.35,.33,.30],[x+.1*Math.cos(i*2.4),.21,z+.1*Math.sin(i*2.4)],[1,.7,1],[],0);
  k.turn([[0,0],[.11,0],[.17,.10],[.19,.13],[.16,.13],[.10,.05],[0,.04]],stone,[x+.42,0,z+.14],[],18);k.rod([x+.42,.08,z+.14],[x+.55,.32,z+.20],.02,pale,7,.03);
  k.box(.32,.02,.2,pale,[x-.38,.02,z+.18],[0,.3,0]);for(let i=0;i<4;i++)k.ball(.028,[.40,.17,.06],[x-.46+.05*i,.055,z+.18],[1,.85,1],[],2);
}
const coop=(k,x,z)=>{for(let i=0;i<14;i++){const a=i/14*Math.PI*2;k.cord([[x+.34*Math.cos(a),0,z+.34*Math.sin(a)],[x+.30*Math.cos(a),.24,z+.30*Math.sin(a)],[x,.42,z]],.007,willow,7,4)}for(const [r,y] of [[.34,.04],[.32,.16],[.26,.29]])k.add(new TorusGeometry(r,.008,4,22),willow,[x,y,z],[Math.PI/2,0,0]);
  k.ball(.10,[.30,.12,.045],[x,.13,z],[1.35,.9,.9],[],2);k.rod([x+.09,.16,z],[x+.13,.25,z],.034,[.34,.15,.05],7,.024);k.ball(.02,[.42,.03,.02],[x+.14,.28,z],[1.2,.9,.5],[],0);for(let i=0;i<4;i++)k.rod([x-.10,.16,z],[x-.22,.25+.02*i,z-.03+.02*i],.012,[.06,.04,.03],4,.004)};
// Rope from the cloth to a peg. The peg goes to the soil.
const guy=(k,a,b)=>{k.cord([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.05,(a[2]+b[2])/2],[b[0],.08,b[2]]],.0095,hemp,8,4);k.rod([b[0]-.02*Math.sign(b[0]),-.09,b[2]],[b[0]+.035*Math.sign(b[0]),.15,b[2]],.022,pale,6,.017)};

// A two-pole tent of sailcloth, or of goat hair for the darker sort.
function tent(k,c,{base,patch,ridge=2.58,eave=1.02,low=1,seed},plain=false){
  const N=(a,b,c,d)=>plain?[c,d]:[a,b];
  const top=u=>ridge-.05*Math.sin(Math.PI*u)**1.3,pull=u=>Math.abs(Math.cos(u*Math.PI*2));
  // The hem is drawn down and out at three ropes, and hangs in between.
  const edge=(s,u)=>[s*(W+.10*pull(u)-.10),eave*(s<0?low:1)+.13*(1-pull(u))-.04*Math.sin(u*7+seed),(2*u-1)*L];
  const roof=s=>(u,v)=>{const [x,y,z]=edge(s,u),t=v,h=top(u),crease=.022*Math.sin(u*33+4*t+seed)*(1-t)*(.35+pull(u))+.012*noise(u*9,t*7,seed);
    return [x*(1-t),y+(h-y)*t-(.20*Math.sin(Math.PI*t)+.05*Math.sin(Math.PI*t)*Math.sin(u*Math.PI*4+seed))+crease,z*(1+.018*Math.sin(t*9+seed)*Math.abs(2*u-1))]};
  for(const s of [-1,1]){
    c.cloth(...N(26,9,10,4),roof(s),c.worn(base),{flip:s<0});
    // Sewn patches, and a longer blanket thrown over where it leaks.
    if(!plain)for(let i=0;i<3;i++){const u0=.08+.29*i+.05*Math.sin(seed+i*s),v0=.12+.24*((i*2+(s>0?1:0))%3),w=.13+.05*Math.sin(i*5+seed),h=.2;c.cloth(4,4,(u,v)=>roof(s)(u0+w*u+.012*v,v0+h*v),c.worn(patch[(i+(s>0?1:0))%patch.length],.95),{flip:s<0,lift:.012})}
    // The wall is a second cloth pinned to the hem, slack and uneven.
    const wall=(u,v)=>{const [x,y,z]=edge(s,u),f=Math.sin(u*41+seed)*.5+Math.sin(u*23+2*seed)*.5,k=v;return [x+s*(.02+(.05+.055*f)*k-.03*Math.sin(Math.PI*k)),Math.max(0,(y+.05)*(1-k)),z+.03*f*k]};
    c.cloth(...N(44,5,12,2),wall,c.worn(base,.90),{flip:s>0});
    if(!plain)for(const u of [0,.5,1]){const e=edge(s,u);if(u!==.5||s>0)guy(k,e,[s*(W+.72),0,e[2]+(u-.5)*.7])}
    for(const t of [-1,1])k.rod([s*(W-.05),-.08,t*(L-.03)],[s*(W-.04),eave*(s<0?low:1)+.03,t*(L-.03)],.035,bark,7);
  }
  // Rear end, gathered at the pole.
  c.cloth(...N(20,7,6,3),(u,v)=>{const x=(u*2-1)*W,h=(eave+(top(0)-eave)*(1-Math.abs(u*2-1)))*(1-v)+.02,f=Math.sin(u*26+seed);return [x*(1-.02*Math.sin(Math.PI*v)),Math.max(0,h-.02*(v===1)),-L-.02-.05*f*v-.05*Math.sin(Math.PI*v)]},c.worn(base,.86));
  // Two door cloths. One hangs, one is drawn aside and tied.
  const open=seed%2?1:-1;
  for(const s of [-1,1]){
    const tied=s===open;
    c.cloth(...N(9,10,4,4),(u,v)=>{
      const inner=.12+(tied?.95*Math.sin(Math.min(1,v*1.5)*Math.PI/2)-(v>.62?.25*(v-.62):0):.60*v),x=W-.04-(W-.04-inner)*u,h=eave+(top(1)-eave)*(1-x/W),f=Math.sin(u*17+seed)*(tied?1.5:1);
      return [s*x,Math.max(0,h*(1-v)),L+.03+.035*f*(.3+v)+(tied?.05*Math.sin(Math.PI*v):0)];
    },c.worn(base,.93),{flip:s>0});
    if(tied&&!plain){k.rod([s*1.05,.98,L+.12],[s*(W-.05),1.0,L+.02],.012,hemp,5);k.cord([[s*1.06,.98,L+.13],[s*1.02,.86,L+.15],[s*1.06,.74,L+.13]],.009,hemp,6,4)}
  }
  k.rod([0,ridge+.02,-L-.2],[0,ridge-.02,L+.26],.045,bark,8);for(const z of [-L-.06,L+.05])k.rod([z>0?.10:0,-.08,z],[0,ridge+.16,z],.048,bark,8,.036);
  if(!plain)for(const z of [-L-.2,L+.24])guy(k,[0,ridge,z],[.12*Math.sign(z),0,z+Math.sign(z)*1.15]);
}
export const campKinds=['sailcloth','hair','reed','salvage'];
const sail={base:[.60,.52,.385],patch:[[.44,.33,.20],[.36,.15,.10],[.62,.56,.46]],seed:3},
  goat={base:[.215,.16,.115],patch:[[.42,.33,.22],[.13,.10,.08],[.36,.24,.14]],ridge:2.3,eave:.92,low:.9,seed:8};
const dwellings={
  sailcloth(k,c){
    tent(k,c,sail);
    chest(k,2.75,1.75,.12);k.box(.4,.03,.3,linen,[2.7,.535,1.72],[0,.3,0]);jar(k,3.4,0,2.2,.66,buff);jar(k,3.05,0,2.55,.5);basket(k,3.3,1.45,.2,.24,[.33,.125,.045]);
    washing(k,[[.62,.98,[.60,.55,.45],'tunic'],[.5,.8,ochre,'tunic'],[.72,.62,[.36,.13,.09]]]);
    bed(k,-1.2,-.9,blue);bed(k,.9,-1.0,red);hydria(k,-1.4,0,.9,.4,{glazed:false});toys(k,-.4,3.25);
    for(let i=0;i<9;i++)k.rod([-2.95+.1*(i%5),.05+.085*(i/5|0),1.65],[-2.92+.1*(i%5),.05+.085*(i/5|0),2.3],.042,i%2?bark:wood,7);
  },
  hair(k,c){
    tent(k,c,goat);
    cask(k,3.0,2.0,.28);jar(k,2.45,0,2.75,.48,buff);hearthThings(k,1.55,3.3);
    washing(k,[[.8,.85,[.30,.20,.13]],[.42,.6,[.62,.57,.47],'tunic'],[.6,.95,[.20,.24,.28],'tunic']]);bed(k,-1.1,-.8,[.42,.31,.17]);bed(k,.9,-.8,[.22,.10,.08]);
    for(let i=0;i<8;i++)k.rod([-2.98+.11*(i%4),.05+.09*(i/4|0),1.62],[-2.95+.11*(i%4),.05+.09*(i/4|0),2.28],.044,i%2?bark:wood,7);stool(k,-1.3,0,3.05,.5,hide);
  },
  // Bent rods under bundled reeds, roped down, with a blanket for a door.
  reed(k,c){
    const H=2.45,arch=a=>[-Math.cos(a)*(W-.06),Math.sin(a)**.8*H];
    for(const z of [-L+.08,-.8,.75,L-.06])k.cord(Array.from({length:13},(_,i)=>{const [x,y]=arch(i/12*Math.PI);return [x*.96,y*.965-.06*(i%12===0),z]}),.032,bark,28,6);
    for(const s of [-1,1])sheet(k,2,12,(u,v)=>{const [x,y]=arch(v*Math.PI/2);return [s*x*-1*.985,y*.985,(2*u-1)*(L-.04)]},[.13,.10,.05],.12);
    // Four courses each side, thick at the butts, ragged at the tips.
    for(const s of [-1,1])for(let r=0;r<5;r++)for(let i=0;i<44;i++){
      const z=-L-.03+(2*L+.06)*(i+.5+(r%2)*.4)/44.4,a0=.02+.29*r,a1=a0+.44+k.rng.range(-.04,.05),q=k.rng.range(-.02,.03),pt=(a,o)=>{const [x,y]=arch(Math.min(1.60,a));return [-s*x*-1*(1+o),y*(1+o*.8)+(r===0&&a<.05?-.0:0),z+q*(a-a0)]};
      const c0=i%5===0?straw:i%3?reed:rush,m=.72+.34*((i*7+r*3)%5)/4;k.cord([pt(a0,.050),pt((a0+a1)/2,.036),pt(a1,.012)],.033,c0.map(v=>v*m),2,3);
    }
    for(const s of [-1,1])for(const a of [.33,.75,1.2]){const [x,y]=arch(a);k.rod([s*x*-1*1.07,y*1.055,-L-.05],[s*x*-1*1.07,y*1.055,L+.05],.018,pale,5)}
    k.rod([0,H+.10,-L-.12],[0,H+.10,L+.12],.05,bark,7);for(const z of [-1.6,0,1.6]){for(const s of [-1,1]){k.cord([[0,H+.16,z],[s*1.3,H*.86+.10,z],[s*(W+.05),.75,z],[s*(W+.12),.28,z]],.010,hemp,16,4);k.ball(.10,stone,[s*(W+.15),.20,z],[1,.9,1.1],[z,0,0],1)}}
    // Wattle ends under a smear of clay, open where the door is.
    const wall=(z,door)=>{for(let i=0;i<17;i++){const x=(i/16*2-1)*(W-.12),h=Math.sin(Math.acos(-x/(W-.06)))**.8*H*.95;if(door&&Math.abs(x)<.62)continue;k.rod([x,-.05,z],[x,h,z],.017,bark,5)}
      sheet(k,34,12,(u,v)=>{const x=(u*2-1)*(W-.10),h=Math.max(.02,Math.sin(Math.acos(Math.max(-1,Math.min(1,-x/(W-.06)))))**.8*H*.95),lo=door&&Math.abs(x)<.64?1.86:0;return [x,Math.max(0,lo+(Math.max(h,lo+.01)-lo)*(1-v)),z+.018*noise(x*5,v*6,4)+.012*Math.sin(v*40)]},mix(mud,straw,.3),.10)};
    wall(-L+.05,false);wall(L-.10,true);for(const s of [-1,1])k.rod([s*.66,-.08,L-.06],[s*.66,1.92,L-.06],.04,wood,7);k.rod([-.78,1.90,L-.05],[.78,1.90,L-.05],.042,wood,7);
    c.cloth(9,11,(u,v)=>[-.62+.62*u*(1-.25*Math.sin(Math.PI*v)),Math.max(.02,1.86*(1-v)),L-.02+.05*Math.sin(u*14)*(.4+v)],(u,v,x,y,z)=>c.worn(v%.36<.1?[.55,.47,.34]:[.36,.12,.075])(u,v,x,y,z));
    coop(k,2.6,1.95);basket(k,3.25,1.6,.24,.3,straw);jar(k,3.2,0,2.35,.6);washing(k,[[.7,.9,[.55,.36,.14],'tunic'],[.9,.7,[.57,.52,.43]],[.36,.45,red,'tunic']]);hearthThings(k,-1.5,3.15);bed(k,-1.15,-.8,ochre);bed(k,1.0,-.9,blue);
    for(let i=0;i<7;i++)k.rod([-2.95+.12*(i%4),.05+.09*(i/4|0),1.65],[-2.92+.12*(i%4),.05+.09*(i/4|0),2.28],.046,i%2?bark:wood,7);
  },
  // Doors, shutters and beams of a farmhouse, set up again as walls, with
  // a hide roof weighed down by stones and a few saved tiles.
  salvage(k,c){
    const he=1.62,hr=2.30;
    for(const s of [-1,1])for(const z of [-L,0,L])k.rod([s*W,-.08,z],[s*W,he,z],.062,wood,8);for(const z of [-L,L])k.rod([0,-.08,z],[0,hr,z],.06,wood,8);k.rod([0,hr+.03,-L-.3],[0,hr+.03,L+.3],.062,wood,8);for(const s of [-1,1])k.rod([s*W,he+.02,-L-.25],[s*W,he+.02,L+.25],.052,wood,8);
    // House doors with their battens and nail heads, boards, wattle.
    const door=(x,z,yaw,w,h,col)=>{const cs=Math.cos(yaw),sn=Math.sin(yaw),at=(a,b,q)=>[x+a*cs+q*sn,b,z-a*sn+q*cs],n=Math.round(w/.21);for(let i=0;i<n;i++)k.box(w/n-.008,h,.04,col,at(-w/2+w*(i+.5)/n,h/2,0),[0,yaw,0]);for(const y of [.16,.5,.86]){k.box(w-.03,.09,.035,col.map(v=>v*.8),at(0,h*y,.036),[0,yaw,0]);for(let i=0;i<n;i++)k.ball(.014,[.12,.08,.04],at(-w/2+w*(i+.5)/n,h*y,.058),[1,1,.6],[],0)}};
    door(-W-.03,-1.2,-Math.PI/2,1.0,1.55,[.21,.10,.05]);door(-W-.02,-.08,-Math.PI/2+.02,1.12,1.5,[.12,.16,.18]);door(-W-.04,1.25,-Math.PI/2,1.3,1.42,pale);
    door(W+.03,-1.45,Math.PI/2,1.4,1.5,pale);door(W+.02,-.25,Math.PI/2-.02,.95,1.58,[.25,.13,.06]);door(W+.04,1.2,Math.PI/2,1.5,1.36,[.17,.115,.065]);
    door(-1.12,-L-.03,Math.PI,1.6,1.62,[.17,.115,.065]);door(.95,-L-.02,Math.PI,1.9,1.55,pale);
    door(-1.42,L+.03,0,1.25,1.6,[.14,.17,.17]);door(1.5,L+.02,0,1.1,1.56,[.22,.115,.055]);k.rod([-.78,-.08,L+.02],[-.78,1.95,L+.02],.045,wood,7);k.rod([.92,-.08,L+.02],[.92,1.92,L+.02],.045,wood,7);k.rod([-W,1.70,L+.02],[W,1.70,L+.02],.045,wood,7);
    for(let i=0;i<7;i++)for(const s of [-1,1])k.rod([s*(W+.34),he-.09,-L-.1+(2*L+.2)*i/6],[0,hr+.09,-L-.1+(2*L+.2)*i/6],.036,bark,6);
    for(const s of [-1,1]){
      const roof=(u,v)=>{const x=s*(W+.42)*(1-v),rib=Math.abs(Math.sin(u*Math.PI*6));return [x,he-.06+(hr+.17-he+.06)*v+.03-.055*rib*Math.sin(Math.PI*v)+.012*noise(u*11,v*8,s),(2*u-1)*(L+.28)+.06*Math.sin(v*11+s)*(u>.5?1:-1)]};
      c.cloth(26,8,roof,(u,v,x,y,z)=>{const skin=Math.floor(u*4+.3*Math.sin(v*5)),b=[[.30,.18,.10],[.43,.32,.20],[.20,.12,.075],[.50,.42,.30]][(skin+8+(s>0?2:0))%4];return b.map(q=>q*(.8+.35*v+.16*noise(x*2,z*2,5)))},{flip:s<0});
      for(let i=0;i<6;i++){const p=roof(.09+.165*i,.16+.05*(i%2));k.ball(.12,stone,[p[0],p[1]+.055,p[2]],[1.25,.62,.95],[0,i,0],1)}
      for(let i=0;i<5;i++)for(let j=0;j<2;j++){const p=roof(s>0?.62+.075*i:.05+.075*i,.62+.18*j),q=Math.atan2(hr-he+.2,W+.42);k.box(.44,.022,.33,[.44,.175,.075].map(v=>v*(.85+.07*((i+j)%4))),[p[0],p[1]+.05+.012*j,p[2]],[0,0,-s*q]);k.rod([p[0]-s*.21,p[1]+.075-.14*.5,p[2]+.17],[p[0]+s*.21,p[1]+.075+.07,p[2]+.17],.035,[.42,.165,.07],6)}
    }
    // Gables stopped with wattle and rag.
    for(const f of [-1,1]){for(let i=0;i<11;i++){const x=-1.8+.36*i;k.rod([x,1.56,f*L],[x,he+(hr-he)*(1-Math.abs(x)/W)+.05,f*L],.016,bark,5)}for(let i=0;i<4;i++)k.cord([[-W+.25+.5*i,1.72+.13*i,f*(L+.018)],[0,1.74+.13*i,f*(L-.018)],[W-.25-.5*i,1.72+.13*i,f*(L+.018)]],.014,willow,10,5)}
    c.cloth(8,9,(u,v)=>[-.74+.46*u,Math.max(.03,1.68*(1-v)),L+.0+.045*Math.sin(u*15)*(.4+v)],(u,v,x,y,z)=>c.worn(Math.floor(u*6)%2?[.50,.40,.24]:[.15,.17,.20])(u,v,x,y,z));
    chest(k,2.8,2.45,-.1);jar(k,2.65,.52,2.45,.5);coop(k,3.35,1.75);washing(k,[[.9,.95,[.33,.12,.09]],[.55,.9,[.60,.55,.44],'tunic'],[.4,.55,ochre,'tunic']]);bed(k,-1.1,-.9,red);bed(k,1.0,-.9,ochre);toys(k,.5,3.35);
    // A loom frame against the side, its weights hanging.
    for(const z of [-.95,.5])k.rod([-W-.62,0,z],[-W-.18,1.95,z],.035,wood,7);k.rod([-W-.19,1.9,-1.08],[-W-.19,1.9,.63],.036,wood,7);sheet(k,10,6,(u,v)=>[-W-.21-.13*v,1.86-.62*v,-.82+1.18*u],[.42,.17,.10]);for(let i=0;i<22;i++){const z=-.80+1.14*i/21;k.rod([-W-.34,1.24,z],[-W-.50,.36,z],.0025,linen,3);if(i%2)k.turn([[.012,.07],[.035,0],[0,0]],clay,[-W-.50,.28,z],[],8)}
  },
};
// The same four from further off, one mesh each: the outline, the poles and
// the washing, without ropes, patches and household goods.
const washes={sailcloth:[[.62,.98,[.60,.55,.45]],[.5,.8,ochre],[.72,.62,[.36,.13,.09]]],hair:[[.8,.85,[.30,.20,.13]],[.42,.6,[.62,.57,.47]],[.6,.95,[.20,.24,.28]]],
  reed:[[.7,.9,[.55,.36,.14]],[.9,.7,[.57,.52,.43]],[.36,.45,red]],salvage:[[.9,.95,[.33,.12,.09]],[.55,.9,[.60,.55,.44]],[.4,.55,ochre]]};
const distant={
  sailcloth(k,c){tent(k,c,sail,true)},hair(k,c){tent(k,c,goat,true)},
  reed(k,c){
    const H=2.45,arch=a=>[-Math.cos(a)*(W+.04),Math.sin(a)**.8*(H+.06)];
    c.cloth(5,14,(u,v)=>{const [x,y]=arch((1-v)*Math.PI);return [x,y,(2*u-1)*(L+.03)]},(u,v)=>reed.map((q,i)=>(q+(rush[i]-q)*(u*5%2))*(.72+.12*Math.sin(v*58))));
    for(const f of [-1,1])for(const s of [-1,1])c.cloth(4,1,(u,v)=>{const x=s*(f>0?.64+(W-.72)*u:(W-.1)*u),h=Math.sin(Math.acos(Math.max(-1,-x/W)))**.8*H*.95;return [x,h*(1-v),f*(L-.06)]},()=>[.30,.22,.13],{flip:s*f<0});
    c.cloth(1,3,(u,v)=>[-.62+.6*u,1.86*(1-v),L-.02],(u,v)=>v>.3&&v<.7?[.36,.12,.075]:[.5,.42,.3]);
    k.rod([0,H+.10,-L-.12],[0,H+.10,L+.12],.05,bark,4);
  },
  salvage(k,c){
    const tones=[[.21,.10,.05],[.12,.16,.18],pale,[.17,.115,.065]];
    for(const s of [-1,1]){for(let i=0;i<3;i++)k.box(.06,1.55,1.42,tones[(i+(s>0?2:0))%4],[s*(W+.03),.75,-1.5+1.5*i]);k.box(1.15,1.6,.06,tones[s>0?0:1],[s*1.45,.78,L+.02]);k.box(1.9,1.6,.06,tones[s>0?2:3],[s*1.05,.78,-L-.02]);
      c.cloth(8,3,(u,v)=>[s*(W+.42)*(1-v),1.56+.91*v+.03-.03*Math.sin(Math.PI*v),(2*u-1)*(L+.28)],(u,v)=>[[.30,.18,.10],[.43,.32,.20],[.20,.12,.075],[.50,.42,.30]][(Math.floor(u*3.99)+(s>0?2:0))%4].map(q=>q*(.8+.35*v)),{flip:s<0})}
    for(const z of [-L,L])k.rod([0,-.08,z],[0,2.3,z],.06,wood,4);
  },
};
export function campFar(kind){
  const k=kit('camp/far/'+kind),c=cloths(campKinds.indexOf(kind)+2);distant[kind](k,c);
  for(const z of [-.55,1.85])k.rod([3.95,-.08,z],[3.98,1.9,z],.034,bark,4);
  let z=-.38;for(const [w,h,col] of washes[kind]){const a=z;c.cloth(1,1,(u,v)=>[3.98,1.74-h*v,a+w*u],()=>col);z+=w+.1}
  k.box(.88,.52,.5,wood,[2.8,.24,1.95]);k.turn([[.09,0],[.18,.25],[.17,.4],[.06,.55]],clay,[3.35,0,2.3],[],6);
  const a=c.done().toNonIndexed(),b=k.done();b.setAttribute('uv',new BufferAttribute(new Float32Array(2*b.attributes.position.count),2));
  const g=mergeGeometries([a,b]);a.dispose();b.dispose();return g;
}
export function campDwelling(kind){
  const k=kit('camp/'+kind),c=cloths(campKinds.indexOf(kind)+2);dwellings[kind](k,c);
  return {cloth:c.done(),things:k.done()};
}
