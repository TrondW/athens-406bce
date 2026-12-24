// The rock of the Areopagus above its slopes: one outcrop of grey limestone in
// ledges and fissures, a stair hewn up its south-east side, levelled beds, the
// altar of Athena Areia and the two unwrought stones.
//
// Evidence. A stair hewn in the rock leads up the south-east side, and beds and
// cuttings cover the crown; none of them is dated by itself, and that they were
// there in 406 is an assumption. The altar "which Orestes set up on his acquittal"
// and the stones on which accused and accuser stand, "the stone of Outrage" and
// "the stone of Ruthlessness", are described by a later witness (Pausanias
// 1.28.5, second century AD); Euripides already has two "steps" there in 413 or
// so (IT 961-963). The council tried murder in the open air (Antiphon 5.11,
// Ath. Pol. 57.4). Their places on the rock, sizes and shapes are conjectural.
//
// The relief of the site (4 m survey) shows a smooth hill, so the outcrop is
// modelled on top of it. Origin at the middle of the crown; x east, z south.
import {BufferAttribute,BufferGeometry,IcosahedronGeometry} from 'three';
import {kit} from './sanctuary-surface.js';

export const rockAt=[-306,-100];
const grey=[.425,.395,.345],pale=[.47,.435,.375],poros=[.50,.42,.30],red=[.33,.065,.038],ash=[.30,.285,.265],dark=[.17,.150,.125];
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const HALF=[14.5,11];

// The stair: from its foot towards the middle of the crown.
export const stair={foot:[10.6,7.4],dir:[-.819,-.574],n:15,run:.33,half:.86,top:2.42};
const alongStair=(x,z)=>{const {foot:[a,b],dir:[c,d]}=stair;return [(x-a)*c+(z-b)*d,(x-a)*-d+(z-b)*c]};
/** Levelled beds: middle, half sizes, height above the datum. */
export const beds=[{x:-1.2,z:-3.4,w:2.6,d:1.9,y:2.62},{x:1.6,z:1.4,w:3.4,d:2.2,y:2.44},{x:-6.6,z:1.6,w:1.7,d:1.3,y:2.12},{x:5.6,z:-4.6,w:1.5,d:1.1,y:2.02}];
export const altarAt=[-1.2,-3.6],stones=[[-.35,1.2,.25],[3.55,1.25,-.35]];

// Height of the rock over the ground around it, before stair and beds.
function mass(x,z){
  const a=Math.atan2(z/HALF[1],x/HALF[0]),q=Math.hypot(x/HALF[0],z/HALF[1])/(.90+.10*Math.sin(3*a+.7)+.055*Math.sin(7*a+2)+.06*(noise(x*.5+7,z*.5)-.5));
  // Scarps to the south and east; to the north-west the rock runs out in low shelves.
  const gentle=step(-.1,.75,-(x*.8+z*.6)/Math.hypot(x,z||.01)),from=.82-.50*gentle,h=2.55*(1-step(from,1,q));
  // Beds of the limestone, tilted a little, each breaking off in its own line.
  const tilt=.035*x-.02*z,layer=.62,s=(h+tilt+.45*noise(x*.33+3,z*.33))/layer,i=Math.floor(s),f=s-i,shelf=(i+step(.70,.93,f))*layer-tilt-.45*noise(x*.33+3,z*.33);
  let y=.30*h+.70*Math.min(h+.22,shelf);
  // Fissures in two sets, wider where the rain has worked them.
  for(const [c,n,space,k] of [[.88,.47,3.1,1],[-.42,.91,4.3,2]]){
    const t=(x*c+z*n+.9*noise(x*.4+k,z*.4)+.25*noise(x*1.7,z*1.7+k))/space,g=Math.abs(t-Math.round(t))*space,wide=.10+.16*noise(Math.round(t)*3.1+k,k)+.10*noise(x*.6,z*.6+k*5);
    y-=.42*(1-step(wide*.35,wide,g))*step(.25,1.2,h);
  }
  return y+(noise(x*2.3,z*2.3)-.5)*.16*step(0,.6,h)+(noise(x*5.1,z*5.1+9)-.5)*.06-.16*step(.94,1.05,q);
}
/** Height of the rock above the datum, for a ground that lies `g` above it. */
export function rockHeight(x,z,g,foot=-.4){
  let y=g+mass(x,z);
  for(const b of beds){const e=Math.max(Math.abs(x-b.x)-b.w,Math.abs(z-b.z)-b.d);if(e<.32)y+=(b.y-y)*(1-step(0,.32,e))}
  const [s,t]=alongStair(x,z);
  // The way of the stair is hewn out below its treads and stays open at the top.
  // It lies in a cutting: rock stands to both sides, a hand to a knee high.
  const L=stair.n*stair.run,q=Math.abs(t);
  if(q<stair.half+2.1&&s>-.6&&s<L+2.4){
    const line=foot+(stair.top-foot)*Math.min(1,Math.max(0,s/L)),wall=line+.12+.34*noise(s*1.1+(t>0?9:0),t*.7)*step(.2,1.6,s);
    if(s>.1&&s<L+.3)y+=(Math.max(y,wall)-y)*(1-step(stair.half+.7,stair.half+2.1,q))*step(.1,.9,s);
    y+=(Math.min(y,line-.14)-y)*(1-step(stair.half+.02,stair.half+.16,q));
    if(s>L)y+=(stair.top-y)*(1-step(stair.half,stair.half+.5,q))*(1-step(L+1.9,L+2.4,s));
  }
  return y;
}
// A stone as the hill gave it: broad and low, split on one side, a worn top.
function unwrought(i){
  const g=new IcosahedronGeometry(1,3),q=g.attributes.position;
  for(let n=0;n<q.count;n++){
    let x=q.getX(n),y=q.getY(n),z=q.getZ(n);const r=1+.34*(noise(x*1.6+5+i*7,z*1.6+y*1.3+4)-.5)+.12*(noise(x*4+y*3+9,z*4+i)-.5);x*=r;y*=r;z*=r;
    // Faces where it broke along its bed.
    for(const [a,b,c,d] of [[0,1,0,.62],[.93,.2,-.3,.72+.1*i],[-.6,.1,.79,.78],[-.75,.3,-.58,.82-.1*i]]){const over=x*a+y*b+z*c-d;if(over>0){x-=a*over*.93;y-=b*over*.93;z-=c*over*.93}}
    q.setXYZ(n,x*.68,Math.max(0,y+.35)*.62,z*.56);
  }
  g.computeVertexNormals();return g;
}
/** One mesh in the shared stone of the small sanctuaries. `ground(x,z)` in metres of the world. */
export function areopagusRock(ground){
  const [X,Z]=rockAt,y0=ground(X,Z),k=kit('areopagus/rock'),cell=.25,foot=ground(X+stair.foot[0],Z+stair.foot[1])-y0+.02,rise=(stair.top-foot)/stair.n,nx=Math.round(2*(HALF[0]+1)/cell),nz=Math.round(2*(HALF[1]+1)/cell);
  const at=(i,j)=>[(i/nx-.5)*2*(HALF[0]+1),(j/nz-.5)*2*(HALF[1]+1)],high=new Float32Array((nx+1)*(nz+1)),soil=new Float32Array(high.length),pos=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const [x,z]=at(i,j),n=j*(nx+1)+i;soil[n]=ground(X+x,Z+z)-y0;high[n]=rockHeight(x,z,soil[n],foot)}
  const p=(i,j)=>{const [x,z]=at(i,j);
    // Break the raster: every corner stands a little off its line.
    return [x+(hash(i,j)-.5)*.11,high[j*(nx+1)+i],z+(hash(j+99,i)-.5)*.11]};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const n=j*(nx+1)+i,out=q=>high[q]<soil[q]-.09;if(out(n)&&out(n+1)&&out(n+nx+1)&&out(n+nx+2))continue;
    const a=p(i,j),b=p(i+1,j),c=p(i,j+1),d=p(i+1,j+1);
    // Split along the crease, so that edges of ledges run sharp.
    if(Math.abs(a[1]-d[1])<Math.abs(b[1]-c[1]))pos.push(...a,...c,...d,...a,...d,...b);else pos.push(...a,...c,...b,...b,...c,...d);
  }
  const g=new BufferGeometry(),P=new Float32Array(pos);g.setAttribute('position',new BufferAttribute(P,3));g.computeVertexNormals();
  k.as('rock',()=>k.add(g,grey,[],[],1,.02));
  const [fx,fz]=stair.foot,[c,s]=stair.dir,turn=Math.atan2(-s,c);
  k.as('rock',()=>{
    for(let i=0;i<stair.n;i++){const u=(i+.5)*stair.run,w=k.rng.range(-.03,.03);k.box(stair.run+.05,.5,2*stair.half+.06,pale,[fx+c*u,foot+rise*(i+1)-.25+k.rng.range(-.008,.008),fz+s*u],[k.rng.range(-.008,.008),turn+w*.3,-.012])}
    // Two unwrought stones: broad, low, hollowed by those who have stood on them.
    for(const [i,[x,z,a]] of stones.entries())k.add(unwrought(i),i?[.37,.35,.32]:[.45,.40,.33],[x,beds[1].y-.06,z],[0,a,0],1,.03);
    // Slots for slabs that were set up on the rock.
    for(const [x,z,a] of [[-6.9,1.2,0],[-6.2,1.3,.1],[5.4,-4.9,.3],[6.1,-4.4,.3],[-1.0,-1.9,0]]){const y=beds.find(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)?.y??2.4;k.box(.46,.012,.13,dark,[x,y+.002,z],[0,a,0])}
  });
  const [ax,az]=altarAt,y=beds[0].y;
  // The altar: three plain blocks on a step, a red line under the crown, ash on it.
  k.as('poros',()=>{k.box(2.05,.20,1.35,poros,[ax,y+.09,az]);for(let i=0;i<2;i++)for(const e of [-1,1])k.box(.80,.40,.86,poros,[ax+e*.402+(i?.0:.06),y+.39+.402*i,az]);k.box(1.78,.13,1.02,poros,[ax,y+1.055,az]);for(const e of [-1,1])k.rod([ax+e*.80,y+1.17,az-.50],[ax+e*.80,y+1.17,az+.50],.07,poros,12)});
  k.as('paint',()=>k.box(1.645,.045,.90,red,[ax,y+.955,az]));
  k.as('ash',()=>{k.ball(.40,ash,[ax,y+1.10,az],[1.35,.18,.8],[],2);for(let i=0;i<9;i++)k.rod([ax-.4+.09*i,y+1.17,az-.12],[ax-.3+.075*i,y+1.18,az+.16],.018,[.024,.021,.019],5)});
  return {geometry:k.done(),y:y0,top:y0+3.2};
}
/** What stops a walker on the crown; the rock itself is walked on. [x, z, half width, half depth, foot, height] over the datum. */
export const rockSolids=[[altarAt[0],altarAt[1],1.05,.7,beds[0].y,1.25],...stones.map(([x,z])=>[x,z,.55,.45,beds[1].y,.55])];
