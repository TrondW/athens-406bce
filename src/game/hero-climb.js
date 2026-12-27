// Over a wall higher than his chest, up on a terrace or a rock: what he can
// reach, where that leads, and the way his weight, hands and feet take.
//
// Times and the order of the limbs were read off by eye from two clips on
// youtube.com/@endlessreference and keyed anew on his own skeleton. "Mid-Height
// Step Up": the hands go out during the last step, the first foot is up half a
// second after them, hands flat on the edge and the back level while the other
// foot follows, and only then does she stand up. "Forward Jump": knees give for
// a quarter of a second after the feet are down, arms ahead, back upright.
import {clamp,mix,smooth,wrap,foldOf} from './hero-gait.js';
import {wallAhead} from './hero-walls.js';
import {pulls,sacred,guarded,private_,whose} from './hero-ledges.js';

export const LOW=1.06,TALL=2.15,DROP=2.4; // m: what a vault still does, how high he reaches, how far he lets himself fall
const MAN=1.6;

/** Values over time through given points: no corners, no swinging over; between two equal points nothing moves. */
export class Keys{
  /** rows: [time, value, value ...]. from, to: speeds at the ends, zero without them. row.v: the speeds there, where they are known. */
  constructor(rows,from=null,to=null){
    const n=rows.length,m=rows[0].length-1;this.n=n;this.m=m;this.t=new Float64Array(n);this.x=new Float64Array(n*m);this.d=new Float64Array(n*m);this.out=new Float64Array(m);this.i=0;
    rows.forEach((r,i)=>{this.t[i]=r[0];for(let j=0;j<m;j++)this.x[i*m+j]=r[j+1]});
    const {t,x,d}=this,s=(i,j)=>(x[(i+1)*m+j]-x[i*m+j])/(t[i+1]-t[i]);
    for(let j=0;j<m;j++){
      for(let i=1;i<n-1;i++){const a=s(i-1,j),b=s(i,j);if(a*b<=0)continue;const h0=t[i]-t[i-1],h1=t[i+1]-t[i],w1=2*h1+h0,w2=h1+2*h0;d[i*m+j]=(w1+w2)/(w1/a+w2/b)}
      if(from)d[j]=from[j]??0;if(to)d[(n-1)*m+j]=to[j]??0;for(let i=0;i<n;i++)if(rows[i].v)d[i*m+j]=rows[i].v[j]??d[i*m+j];
    }
  }
  get time(){return this.t[this.n-1]}
  /** The values at time u; the array is used again. */
  at(u,out=this.out){
    const {t,x,d,n,m}=this;let i=this.i;if(u<t[i])i=0;while(i<n-2&&u>t[i+1])i++;this.i=i;
    const h=t[i+1]-t[i],p=clamp((u-t[i])/h),q=p*p,r=q*p,a=2*r-3*q+1,b=r-2*q+p,c=3*q-2*r,e=r-q;
    for(let j=0;j<m;j++)out[j]=a*x[i*m+j]+b*h*d[i*m+j]+c*x[(i+1)*m+j]+e*h*d[(i+1)*m+j];return out;
  }
}

const within=(c,x,z,pad=0)=>{
  const dx=x-c.cx,dz=z-c.cz;if(c.kind==='cyl')return dx*dx+dz*dz<=(c.radius+pad)**2;
  return Math.abs(dx*c.cosR-dz*c.sinR)<=c.halfW+pad&&Math.abs(dx*c.sinR+dz*c.cosR)<=c.halfD+pad;
};
const FOLK=/^(person|horse|animal)/;

// Rocks and trees he may climb. Slopes and trees are not climbed anywhere else.
const marks=[];
/**
 * A place where he may go up although it is no wall. kind 'rock': the ground
 * itself rises within `radius` of it, any way round. kind 'tree': x,z the middle
 * of the trunk, `radius` from there to the bark he climbs, yaw the way he faces
 * going up. He stands in the fork at height `top` until he wants down again.
 */
export function addHold({x,z,yaw=0,top,base,kind='rock',radius=1.2}){const h={x,z,yaw,top,base,kind,radius};marks.push(h);return ()=>{const i=marks.indexOf(h);if(i>=0)marks.splice(i,1)}}
export const holds=()=>marks;
/** The fork he would reach from here. */
function fork(p,y,yaw,speed,ahead){
  for(const h of marks){
    if(h.kind!=='tree'||Math.abs(wrap(h.yaw-yaw))>.9)continue;
    const dx=p.x-h.x,dz=p.z-h.z,fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),b=dx*fx+dz*fz+h.radius,high=h.top-y;if(Math.abs(dx*fz-dz*fx)>.5||b>.05||b<-(.98+.13*Math.min(speed,3.4)+ahead)||high<.9||high>TALL)continue;
    return {kind:'tree',edge:{x:h.x-fx*h.radius,y:h.top,z:h.z-fz*h.radius},yaw:h.yaw,top:h.top,high,depth:.5,who:null,tag:'tree',x0:p.x,z0:p.z,b:.20,y:h.top};
  }
  return null;
}
const marked=(x,z,kind)=>marks.find(h=>h.kind===kind&&Math.hypot(h.x-x,h.z-z)<h.radius);

/**
 * Where can he pull himself up? Seen from the walker w, on the way `yaw`, at
 * `speed`. null: there is nothing. {barred, tag}: there is, and he leaves it
 * alone. ahead: so much further off than he can reach from here. Otherwise kind 'up' or 'over', the edge his hands take, the way he
 * faces, and where he stands afterwards.
 * low: from which height on; below LOW it is for ledges hero.js has already found fit to be stepped on (stepHold).
 */
export function findHold(w,world,yaw,speed=0,ahead=0,low=LOW){
  const p=w.worldPos,y=w._feetY,sx=Math.sin(yaw),sz=Math.cos(yaw),reach=.98+.13*Math.min(speed,3.4)+ahead,pad=3.4;if(!world)return null;
  const tree=fork(p,y,yaw,speed,ahead);if(tree)return tree;
  const list=world._collect(p.x-pad,p.x+pad,p.z-pad,p.z+pad).filter(c=>!FOLK.test(c.tag??'')&&!c.isPassable?.());
  let who=null;
  // The top of whatever stands there on the ground, one thing upon another.
  const top=(x,z)=>{let t=w._groundYAt(x,z);who=null;for(let again=true,n=0;again&&n<4;n++){again=false;for(const c of list)if(c.maxY>t+1e-4&&c.minY<Math.max(y+.6,t+.3)&&within(c,x,z)){t=c.maxY;who=c;again=true}}return t};
  let d0=0;for(let d=.14;d<=reach;d+=.04)if(top(p.x+sx*d,p.z+sz*d)-y>low-.02){d0=d;break}
  if(!d0)return null;
  let t=top(p.x+sx*(d0+.05),p.z+sz*(d0+.05));const c=who,high=t-y;
  if(high<=low||high>(low<LOW?LOW+.02:TALL+.004))return null;
  if(c?sacred(c)||guarded(c):false)return {barred:true,why:'rule',tag:c.tag,holy:whose(c)};
  if(low===LOW&&(c?!pulls(c):!marked(p.x,p.z,'rock')&&!w.hero?.swim?.on))return null; // from the water any quay will do
  // He faces it squarely, whatever way he came.
  let nx=-sx,nz=-sz;
  if(c){const f=wallAhead({_collect:()=>[c]},p.x,p.z,y,sx,sz,d0+.3,.02);if(f){nx=f.nx;nz=f.nz}}
  else{const g=(a,b)=>w._groundYAt(p.x+sx*d0+a,p.z+sz*d0+b),gx=g(.3,0)-g(-.3,0),gz=g(0,.3)-g(0,-.3),l=Math.hypot(gx,gz);if(l>.2){nx=-gx/l;nz=-gz/l}}
  const face=Math.atan2(-nx,-nz);if(Math.abs(wrap(face-yaw))>.95)return null;
  const fx=-nx,fz=-nz,lx=Math.cos(face),lz=-Math.sin(face);
  // The edge, to the centimetre, and a place along it where both hands find hold.
  let ex=0,ez=0,ok=false;
  for(const s of [0,.12,-.12,.24,-.24,.36,-.36]){
    ex=p.x+sx*(d0+.05)+lx*s;ez=p.z+sz*(d0+.05)+lz*s;if(Math.abs(top(ex,ez)-t)>.12)continue;
    let a=0;while(a<.7&&top(ex-fx*(a+.02),ez-fz*(a+.02))-y>low-.02)a+=.02;ex-=fx*a;ez-=fz*a;
    ok=true;for(const h of [-.24,.24])if(Math.abs(top(ex+fx*.07+lx*h,ez+fz*.07+lz*h)-t)>.10)ok=false;if(ok)break;
  }
  if(!ok)return null;
  t=top(ex+fx*.05,ez+fz*.05);
  const free=(b,feet,r,h)=>!world.resolveCapsule(ex+fx*b,ez+fz*b,feet,r,h).hitCount,r=w.playerRadius*.8;
  // How deep is it, and what comes behind?
  let depth=0;while(depth<1.5){const g=top(ex+fx*(depth+.03),ez+fz*(depth+.03));if(g<t-.25)break;if(g>t+.24){if(depth<.62)return null;break}depth+=.05}
  // Room for him on this side, and nothing over his head.
  if(!free(-.36,t+.02,.20,1.0))return null;
  const base={edge:{x:ex,y:t,z:ez},yaw:face,top:t,high:t-y,depth,who:c,tag:c?.tag??'rock',x0:p.x,z0:p.z};
  if(depth>=.56){const b=Math.min(.40,depth-.16);return free(b,t+.02,r,MAN)?{...base,kind:'up',b,y:top(ex+fx*b,ez+fz*b)}:null}
  if(!free(depth/2,t+.03,.16,1.0))return null;
  // Ground behind that is about as high as the wall: he stands up at its edge, as on a terrace.
  {const g=top(ex+fx*(depth+.25),ez+fz*(depth+.25));
    if(g>t-.42){if(g>t+.24)return null;const b=clamp(depth-.06,.20,.40),y=top(ex+fx*b,ez+fz*b);return Math.abs(y-t)<.24&&free(b,Math.max(y,g)+.02,r,MAN)?{...base,kind:'up',b,y}:null}}
  let deep=false,trap=false;
  for(const more of [.92,.74,.58,.46]){
    const b=depth+more,x=ex+fx*b,z=ez+fz*b,g=top(x,z);
    if(g>t-.42)continue;
    if(t-g>DROP){deep=true;continue}
    // Room where he comes down, and on the way there.
    if(!free(b,g+.02,r,MAN)||!free(b,g+.5,r,Math.max(.6,t-g+.6))||!free(depth+.44,Math.max(g,t-1.1)+.02,r*.8,1.2))continue;
    if(!leads(w,world,x,z,g)&&(t-g>TALL-.03||!escapes(w,world,x,z,g))){trap=true;continue}
    return {...base,kind:'over',b,y:g,fall:t-g,yard:private_(c)&&yard(w,world,x,z,g,p.x,p.z,y)};
  }
  return {barred:true,why:trap?'trap':deep?'deep':'full',tag:base.tag};
}

/**
 * A block or a low wall up to his chest that he means to stand on: `l` is what hero.js has found. Up it one foot
 * after the other, the hands on the edge if it is above his knees, and not with both feet at once like a frog.
 */
export function stepHold(w,world,l,speed=0){
  if(!l||l.barred||l.over||l.kind)return l;
  // As far off as findLedge in hero.js sees it: at a sprint that is farther than his hands reach, and he flew up with both feet drawn to his hips.
  const h=findHold(w,world,l.yaw,speed,Math.max(.12,.16*speed-.13*Math.min(speed,3.4)-.32),.34);
  return h&&!h.barred&&h.kind==='up'&&Math.abs(h.top-l.top)<.06?{...h,low:true}:l;
}

const STEP=.5;
/** The places he can walk to from (x,z) without going more than `far` metres: how many, how far from the start, and their middle. */
export function around(w,world,x,z,y,far=9){
  const seen=new Map(),line=[[x,z,y,0]];seen.set('0,0',1);let away=0,mx=0,mz=0,n=0;
  for(let i=0;i<line.length;i++){
    const [ax,az,ay,d]=line[i];away=Math.max(away,Math.hypot(ax-x,az-z));mx+=ax;mz+=az;n++;if(d>=far)continue;
    for(const [a,b] of [[STEP,0],[-STEP,0],[0,STEP],[0,-STEP]]){
      const u=ax+a,v=az+b,k=Math.round((u-x)/STEP)+','+Math.round((v-z)/STEP);if(seen.has(k))continue;seen.set(k,1);
      const g=w._groundYAt(u,v);if(g-ay>.5||ay-g>1.2||world.resolveCapsule(u,v,g+.02,.30,MAN).hitCount)continue;
      line.push([u,v,g,d+STEP]);
    }
  }
  return {n,away,x:mx/n,z:mz/n};
}
/** Is there a way back over a wall he can climb? Then a small yard is no trap. */
function escapes(w,world,x,z,y){
  const a=around(w,world,x,z,y,4);if(a.n<3)return false;
  for(const c of world._collect(x-4,x+4,z-4,z+4)){const h=c.maxY-y;if(h>.3&&h<=TALL-.03&&c.minY<y+.6&&!FOLK.test(c.tag??'')&&pulls(c)&&!sacred(c)&&!guarded(c))return true}return false;
}
/** Can he walk away from there? */
const leads=(w,world,x,z,y)=>around(w,world,x,z,y,11).away>7.5;
/** Somebody's yard is the side with less room to walk. A name for it that stays the same whichever wall he comes over, or null. */
function yard(w,world,x,z,y,x0,z0,y0){
  const a=around(w,world,x,z,y,8),b=around(w,world,x0,z0,y0,8);if(a.n>=.8*b.n||a.n>=330)return null;
  let k=known.find(k=>Math.hypot(k.x-a.x,k.z-a.z)<3.5);if(!k)known.push(k={x:a.x,z:a.z,name:'yard '+Math.round(a.x)+' '+Math.round(a.z)});return k.name;
}
const known=[];

// ---- the way up ----
const KNEE=.80; // m: up to here one long step does it, without a hand
/** One foot up, the weight over it, and the other leg drawn after. As wayUp. */
function stepUp(l,s){
  const h=l.high,e=clamp((h-.34)/.36),S=s.S,bE=l.b,near=s.feet[0].b>s.feet[1].b?0:1,push=s.feet[0].swing?0:s.feet[1].swing?1:1-near,g=push===0?1:-1; // the foot that stands further back pushes
  const v=Math.max(0,s.speed[1]),lead=clamp((-s.hip[1]-.62-.10*v)/2.2,0,.2),q=mix(1,.80,smooth(v,.8,3.2))*mix(.92,1.06,e),b0=s.hip[1],T=t=>t*q+lead;
  const up=l.y-l.edge.y+h,k=[T(.13),T(.34),T(.52),T(.74),T(1.02)],fp=s.feet[push],fw=s.feet[1-push],P=[[0,fp.a,fp.b,fp.y,fp.p??0]],W=[[0,fw.a,fw.b,Math.max(0,fw.y),fw.p??0]];
  const hips=[[0,...s.hip],[k[0],s.hip[0]*.5-g*.01,mix(b0,-.40,.55),S-.030-.015*e],[k[1],-g*.035,-.26,S-.005+.045*e],[k[2],-g*.050,-.05,mix(S,h+S*.66,.72)],[k[3],-g*.045,mix(.16,bE,.35),h+S*.87],[k[4],0,bE,up+S]];
  const turn=[[0,s.yaw,0,0],[k[0],s.yaw*.3,.10,.06],[k[1],0,.20+.10*e,.13],[k[2],0,.38+.14*e,.20+.06*e],[k[3],0,.20,.12],[k[4],0,0,0]];
  const pb=clamp(fp.b,-.62,-.34),pa=mix(fp.a,g*.10,.5);
  if(fp.swing||Math.abs(fp.b-pb)>.07)P.push([.09+lead*.5,mix(fp.a,pa,.55),mix(fp.b,pb,.55),Math.max(.055,fp.y),-.1],[T(.17)+lead*.3,pa,pb,0,0]);else P[0][3]=0;
  const a=P.at(-1)[1],b=P.at(-1)[2];if(P.length===1)P.push([T(.17),a,b,0,.1]);
  P.push([k[1],a,b,0,.42],[k[2]-.03*q,a,b,0,.98],[k[2]+.08*q,mix(a,g*.12,.5),mix(b,-.22,.5),.10+h*.30,1.05],[k[3]-.05*q,g*.115,-.11,h+.075,.62],[k[3]+.09*q,g*.11,mix(.10,bE,.6),h+.055,.05],[k[3]+.19*q,g*.11,Math.min(.36,bE+.03),up,0],[k[4],g*.11,Math.min(.36,bE+.03),up,0]);
  W.push([Math.max(.05,T(.09)-lead*.8),fw.a,fw.b,0,Math.max(fw.p??0,.5)],[T(.24),-g*.13,-.27,h*.72+.02,.55],[T(.33),-g*.125,-.03,h+.050,-.12],[T(.41),-g*.12,.17,h,0],[k[3]+.06*q,-g*.12,.17,h,0],[k[4],-g*.12,.17,h,smooth(bE,.16,.42)*.62]);
  const hands=[1,-1].map(x=>({x,on:98,rise:1,off:99,P:new Keys([[0,x*.2,0,h],[1,x*.2,0,h]])}));
  return {time:k[4],lead,push,g,step:true,limbs:1e9,hips:new Keys(hips,s.speed,[0,0,0]),turn:new Keys(turn,[s.spin??0,0,0]),feet:(push===0?[P,W]:[W,P]).map(f=>new Keys(f)),hands,fall:null,quit:k[1]};
}
const HANG=.945; // from the hips to hands that hold fast, m
/**
 * The movement as keys, in the frame of the wall: a to his left, b into the
 * wall from its face, y above the ground he starts from. Points of the feet are
 * the balls of the feet, p how far the toes point down.
 */
export function wayUp(l,s){
  if(l.low&&l.high<KNEE)return stepUp(l,s);
  // s: {hip:[a,b,y], speed:[a,b,y], S: hips above the ground standing, feet:[{a,b,y,swing}], yaw: his own against the wall's}
  const h=l.high,e=clamp((h-LOW)/(TALL-LOW)),over=l.kind==='over',tree=l.kind==='tree',S=s.S,step=h<1.10,D=l.depth,L=(a,b)=>mix(a,b,e);
  // The foot that comes down next, or stands nearer, pushes off; the other one goes up first.
  const near=s.feet[0].b>s.feet[1].b?0:1,push=s.feet[0].swing?0:s.feet[1].swing?1:near,g=push===0?1:-1; // g: the side of the pushing foot, +1 left
  const T=[0,L(.14,.15),L(.31,.33),L(.38,.43),L(.52,.68),L(.64,.88),L(.76,1.05),L(.88,1.22),L(1.00,1.40),L(1.16,1.60)],
    lead=clamp((-s.hip[1]-.72-.10*Math.max(0,s.speed[1]))/2.4,0,.16),k=T.map((t,i)=>i?t+lead:t); // a step more if he stands further off
  const y1=mix(S+.10,Math.max(S+.08,h-HANG),smooth(h,1.45,1.8)),b0=s.hip[1],end=(over?h+S:l.y-l.edge.y+h+S*(tree?.95:1)),bE=l.b;
  const hips=[[0,...s.hip],[k[1],s.hip[0]*.5,mix(b0,-.36,.72),S-L(.09,.07)],[k[2],0,-.32,y1],[k[3],0,-.32,mix(y1+.11,y1-.012,e)],[k[4],0,-.27,step?Math.max(h-L(.02,.44),y1+.08):h-L(.02,.44)],[k[5],0,-.16,step?Math.max(h+L(.22,-.03),y1+.15):h+L(.22,-.03)]];
  const turn=[[0,s.yaw,0,0],[k[1],s.yaw*.25,.16,.14],[k[2],0,L(.18,-.05),L(.12,-.05)],[k[3],0,L(.30,-.02),L(.2,.0)],[k[4],0,L(.5,.18),L(.3,.24)],[k[5],0,L(.62,.50),L(.36,.36)]]; // own turn, bow of the hips, bow of the back
  const F=[[],[]],P=F[push],W=F[1-push],fp=s.feet[push],fw=s.feet[1-push],A=.10;
  // Pushing foot: one last step if he stands too far off, then down until his weight is in his arms.
  P.push([0,fp.a,fp.b,fp.y,fp.p??0]);const stepB=clamp(fp.b,-.50,-.26);
  if(fp.swing||Math.abs(fp.b-stepB)>.07){P.push([.10+lead*.5,mix(fp.a,g*A,.55),mix(fp.b,stepB,.55),Math.max(.06,fp.y),-.1],[.19+lead*.9,g*A,stepB,.0,0])}else P[0]=[0,fp.a,fp.b,0,0];
  const pa=P.at(-1)[1],pb=P.at(-1)[2];if(P.length===1)P.push([.16+lead,pa,pb,0,0]);
  P.push([k[2]-L(.05,.12),pa,pb,0,.85]);
  const tw=Math.min(L(.12,.13)+lead,Math.max(.05,(.44-s.hip[1]+fw.b)/2.6)); // it stays down no longer than the leg is long
  W.push([0,fw.a,fw.b,Math.max(0,fw.y),fw.p??0],[tw,fw.a,fw.b,0,Math.max(fw.p??0,.35+2*lead)]);
  if(step){ // the first foot goes straight up beside his hands, once the hips are up: before that it had to pass them, and the knee was thrown round
    W.push([L(.28,.30)+lead,-g*.15,-.30,h*.55,.5],[k[4]+.06,-g*.15,-.02,h+.07,-.05],[k[4]+.14,-g*.14,.20,h,0]);
    P.push([k[3]+.02,pa,mix(pb,-.32,.4),.17,1.0],[k[4]+.10,g*.10,-.34,h*.5,1.0]);
  }else{ // up the wall with the balls of his feet
    const w1=Math.max(.26,y1-.55),w2=mix(w1+.30,h-.88,.75);
    W.push([k[2]-.08,-g*.15,-.20,w1*.62,-.2],[k[2]+.03,-g*.14,0,w1,-1.0],[k[4]-.15,-g*.14,0,w1,-.45],[k[4]+.04,-g*.17,-.24,h-.80,.5]);
    P.push([k[3],g*.12,-.17,w2*.62,.4],[k[3]+.10,g*.12,0,w2,-1.0],[k[5]-.11,g*.12,0,w2,-.45],[k[5]+.05,g*.12,-.24,h-.60,.8]);
  }
  let hands,time,fall=null;
  const on=[L(.24,.315)+lead,L(.27,.345)+lead],hold=(x,b=.045)=>[x,b,h+.035];
  if(!over){
    if(!step)W.push([k[6]-.06,-g*.24,-.08,h+.10,.2],[k[6]+.05,-g*.15,.20,h,0]);
    W.push([k[8]-.05,-g*.15,.20,h,0],[k[9],-g*.15,.20,h,smooth(bE,.16,.42)*.62]); // the heel comes up as he goes on over it
    // The other knee rests on the edge for a moment, then that foot comes up beside the first.
    const up=l.y-l.edge.y+h;
    P.push([k[6]+.03,g*.12,-.36,h-.10,1.15],[k[7]+.02,g*.12,-.34,h-.08,1.15],[k[8]+.02,g*.12,-.02,h+.12,.35],[k[9]-.02,g*.11,Math.min(.34,bE+.02),h,0],[k[9],g*.11,Math.min(.34,bE+.02),h,0]);
    hips.push([k[6],g*-.02,-.02,h+L(.40,.32)],[k[7],-g*.03,.09,h+L(.50,.47)],[k[8],-g*.01,mix(.18,bE,.4),h+S*.79],[k[9],0,bE,end]);
    turn.push([k[6],0,.84,.46],[k[7],0,.68,.36],[k[8],0,.20,.12],[k[9],0,tree?.08:0,0]);
    if(Math.abs(up-h)>.02)for(const f of F)for(const r of f)if(r[0]>=k[8]&&r[3]>=h-.01&&r[3]<h+.02)r[3]+=up-h;
    // First they hold the edge; once his chest is over it they are set down flat further in, one after the other.
    if(tree)hands=[1,-1].map((x,i)=>{const s=k[7]-(x===g?.13:.02);return {x,on:on[i],rise:L(.20,.27),off:99,P:new Keys([[0,...hold(x*.21)],[s,...hold(x*.21)],[s+.13,x*.40,.02,h+.62],[s+.27,x*.42,.27,h+1.10],[k[9],x*.42,.27,h+1.10]])}}); // from the fork to the limbs beside him
    else hands=[1,-1].map((x,i)=>{const s=k[5]+(x===g?-.03:.05),in_=Math.min(.34,D-.05);return {x,on:on[i],rise:L(.20,.27),off:k[7]-(x===g?.19:.12),P:new Keys([[0,...hold(x*.21)],[s,...hold(x*.21)],[s+.05,x*.23,mix(.045,in_,.45),h+.09],[s+.11,...hold(x*.235,in_)],[k[9],...hold(x*.235,in_)]])}});
    time=k[9];
  }else{
    // Astride for a moment, then the other leg over, a push of the near hand, and down.
    // From the moment he lets go to the ground he falls as things fall; his knees take the speed out again.
    const q=L(.80,1),t=[k[5],k[5]+.17*q,k[5]+.31*q,k[5]+.48*q,k[5]+.66*q],m=D/2,gy=l.y-l.edge.y+h,TOUCH=.86*S,G=9.8,out=Math.min(D+.42,bE-.10),y4=Math.max(h-.08,gy+TOUCH+.03),v4=-clamp((h+.13-y4)/(t[4]-t[3])*1.15,.25,1.6),v5=-Math.sqrt(v4*v4+2*G*(y4-gy-TOUCH)),t5=t[4]+(v4-v5)/G,dip=clamp(.065*-v5,.07,.33),t6=t5+2*dip/-v5,vb=(bE-.05-out)/(t5-t[4]+.7*(t6-t5));
    const vz=clamp(vb,0,2.2),b5=out+vz*(t5-t[4]),b6=b5+vz*.65*(t6-t5),row=(r,...v)=>{r.v=v;return r},fold=foldOf((S-TOUCH+dip)/s.k);
    hips.push([t[1],0,m-.05,h+.21],[t[2],0,m+.01,h+.145],[t[3],0,mix(m,out,.38),Math.max(h+.13,y4+.02)],row([t[4],0,out,y4],0,vz,v4),row([t5,0,b5,gy+TOUCH],0,vz,v5),row([t6,0,b6,gy+TOUCH-dip],0,vz*.3,0));
    turn.push([t[1],g*.75,.34,.34],[t[2],g*1.0,.14,.30],[t[3],g*.5,.10,.24],[t[4],0,.04,.10],[t5,0,.10,.08],[t6,0,.45*fold,.75*fold]);
    if(step)W.pop();
    W.push([t[0]+.03,-g*.42,-.10,h+.16,.3],[t[1]+.02,-g*.34,D+.10,h+.20,.3],[t[2]+.02,-g*.16,D+.17,h-.42,.45],[t[3],-g*.12,D+.22,h-.58,.5],[t[4],-g*.12,out+.08,y4-.68,.55],[t5,-g*.13,b6+.15,gy,.42],[Math.max(t5+.05,t6-.02),-g*.13,b6+.15,gy,0],[t6+.02,-g*.13,b6+.15,gy,0]);
    P.push([t[1]+.02,g*.10,-.20,h-.50,.6],[t[2]+.02,g*.16,-.16,h-.30,.6],[t[2]+.11*q,g*.34,m-.06,h+.20,.4],[t[3]+.04*q,g*.24,D+.24,h-.16,.4],[t[4]+.03,g*.14,out+.12,y4-.62,.5],[t5+.012,g*.13,b6+.07,gy,.42],[Math.max(t5+.06,t6-.01),g*.13,b6+.07,gy,0],[t6+.02,g*.13,b6+.07,gy,0]);
    // The hand behind him bears him until he lets go; the other one makes way for the second leg.
    hands=[1,-1].map((x,i)=>{const behind=x!==g,to=behind?-g*.15:g*.27,c=clamp(m+(behind?.17:0),.05,D-.04);return {x,on:on[i],rise:L(.20,.27),off:behind?t[4]-.13:t[2]+.03,P:new Keys([[0,...hold(x*.21)],[t[0]+(behind?.05:-.01),...hold(x*.21)],[t[0]+(behind?.10:.035),mix(x*.21,to,.5),mix(.045,c,.5),h+.08],[t[0]+(behind?.15:.08),...hold(to,c)],[t6,...hold(to,c)]])}});
    time=t6;fall={at:t[4],touch:t5,dip,speed:[0,vz*.3,0],back:.13*fold*s.k,drop:y4-gy-TOUCH};
  }
  const v=fall?.speed??[0,0,0];
  // The short dip after both palms land is where the body can rest
  // without freezing the upward push. Low steps and trees keep their timing.
  const catchAt=!tree&&h>=1.35?k[3]:null;
  return {time,lead,push,g,catchAt,step,limbs:tree?k[7]-.05:1e9,hips:new Keys(hips,s.speed,v),turn:new Keys(turn,[s.spin??0,0,0]),feet:F.map(f=>new Keys(f)),hands,fall,quit:k[4]};
}
