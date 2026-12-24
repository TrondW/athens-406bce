// Owl cloths, pennants and shields at the gates. Where they hang and what is
// attested about them: data/gate-hangings.js. All wool here is cut from the one
// picture of the owl hangings, so a better owl there is a better owl here.
import {BufferGeometry,Float32BufferAttribute,MathUtils} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit} from './sanctuary-surface.js';
import {SHEET as S} from '../data/gate-hangings.js';
import {owlDevices} from '../data/textiles/owl-devices.js';
import {RNG} from '../core/rng.js';

const pine=[.40,.285,.165],oak=[.25,.165,.10],rope=[.40,.31,.18],bronze=[.30,.19,.07],crimson=[.33,.065,.038],white=[.68,.64,.55],blue=[.055,.12,.27];
const {smoothstep}=MathUtils;

// A cloth built of pieces of the picture. Each piece is [x0,x1,y0,y1] in mm of
// the design and t0..t1 of the length; `at(s,t)` puts it in space.
function wool(){
  const p=[],n=[],uv=[],sw=[],wear=[],fly=[],idx=[],still=[0,0,0,0];
  const v=(q,m,x,y,design,sway,w,f=still)=>{fly.push(...f);p.push(...q);n.push(...m);uv.push((x/S.w+design)*.5,1-y/S.h);sw.push(sway);wear.push(...w);return p.length/3-1};
  function sheet(at,piece,[t0,t1],design,{nu,nv,sway,age,thin,seed,s0=0,s1=1,stream}){
    const e=.002,first=p.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const a=i/nu,b=j/nv,s=s0+(s1-s0)*a,t=t0+(t1-t0)*b,q=at(s,t),g=at(s+e,t),h=at(s,t+e),f=at(s-e,t),k=at(s,t-e);
      const A=[g[0]-f[0],g[1]-f[1],g[2]-f[2]],B=[k[0]-h[0],k[1]-h[1],k[2]-h[2]],m=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],l=Math.hypot(...m)||1;
      v(q,m.map(o=>o/l),piece[0]+(piece[1]-piece[0])*a,piece[2]+(piece[3]-piece[2])*b,design,sway(s,t),[age,thin,t,seed],stream?.(s,t));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=first+j*(nu+1)+i,d=q+nu+1;idx.push(q,d,q+1,q+1,d,d+1)}
  }
  function done(){
    const g=new BufferGeometry();
    for(const [name,a,k] of [['position',p,3],['normal',n,3],['uv',uv,2],['sway',sw,1],['wear',wear,4],['fly',fly,4]])g.setAttribute(name,new Float32BufferAttribute(a,k));
    g.setIndex(idx);return g;
  }
  return {sheet,v,idx,done};
}

const TALL=S.tall.reduce((n,[a,b])=>n+b-a,0);
export const tallHeight=w=>w*TALL/S.w;
const ringsOf=w=>Math.round(w/.27);
// Heavy tapestry on a tower front, hung by rings from a pole. It drops between
// the rings, folds under its own weight and hardly stirs at the weighted hem.
function tapestry(k,c,[X,Y,Z],age,seed,fine){
  const {w}=c,h=tallHeight(w),rng=new RNG('gate cloth/'+seed),a=rng.range(0,6),b=rng.range(0,6),rings=ringsOf(w),skew=rng.range(-.03,.03);
  const at=(s,t)=>{
    const tie=Math.abs(Math.sin(s*Math.PI*(rings-1))),drop=.060*tie*(1-t)**10,pull=1-.030*Math.sin(Math.PI*Math.min(1,t*1.1));
    const near=.030*Math.cos(s*2*Math.PI*(rings-1))*(1-t)**3,f=Math.sin(s*17+a+.9*Math.sin(t*2.4+b))+.5*Math.sin(s*31+b-t*1.6);
    const roll=.05*smoothstep(Math.abs(2*s-1),.88,1)*Math.sin(t*3+a);
    // Seen from outside the owl must not be mirrored: the front looks to -z.
    return [X-(s-.5)*w*pull-skew*t*t,Y-t*h-drop,Z-(.02+near+.042*(.35+.65*t)*f+roll+.05*t)];
  };
  const o={sway:(s,t)=>.9*t**1.4*(1-.55*smoothstep(t,.93,1)),age,thin:.12,seed:rng.random()};let t=0;
  for(const [y0,y1] of S.tall){const t1=t+(y1-y0)/TALL;k.sheet(at,[2,S.w-2,y0,y1],[t,t1],c.cloth,{...o,nu:fine?46:10,nv:fine?Math.round(46*(t1-t)):Math.round(9*(t1-t))+1});t=t1}
  if(!fine)return at;
  // Loom weights of fired clay, sewn along the hem to hold it down.
  const [cx,,cy]=S.crimson,n=Math.round(w/.19);
  for(let i=0;i<n;i++){
    const s=(i+.5)/n,[x,y,z]=at(s,1),m=o.sway(s,1),q=[.012,.030],l=.085,y0=y+.012,put=(d,e,r,yy)=>k.v([x+d*r,yy,z+e*r],[d,.2,e],cx+i*40,cy+15,0,m,[.9,0,1,.3]);
    const top=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([d,e])=>put(d,e,q[0],y0)),low=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([d,e])=>put(d,e,q[1],y0-l));
    for(let j=0;j<4;j++){const e=(j+1)%4;k.idx.push(top[j],top[e],low[j],low[j],top[e],low[e])}k.idx.push(low[0],low[1],low[2],low[0],low[2],low[3]);
  }
  return at;
}
// Pole, rings, slings and stays of that cloth.
function rigging(k,c,at,[X,Y,Z],seed,eave,fine){
  const {w}=c,L=w/2+.32,wall=c.front,py=Y+.075;
  k.rod([X-L,py,-Z],[X+L,py+.015,-Z],.048,pine,fine?11:6,.040);
  // Two pegs of oak driven into the wall carry the slings.
  for(const e of [-1,1]){
    const x=X+e*(w/2-.18);k.box(.13,.15,.62,oak,[x,eave,-wall-.13]);
    k.cord([[x-.03,eave+.02,-wall-.40],[x-.02,(eave+py)/2,-Z-.05],[x,py-.055,-Z],[x+.02,(eave+py)/2,-Z+.05],[x+.03,eave+.02,-wall-.40]],.014,rope,fine?18:6,fine?6:3);
  }
  if(!fine)return;
  for(const e of [-1,1]){const x=X+e*(w/2-.18);
    for(let i=0;i<4;i++)k.cord([[x-.06,eave+.075,-wall-.375+i*.026],[x,eave+.10,-wall-.375+i*.026],[x+.07,eave+.07,-wall-.375+i*.026],[x+.07,eave-.09,-wall-.375+i*.026],[x-.07,eave-.09,-wall-.375+i*.026],[x-.06,eave+.075,-wall-.375+i*.026]],.012,rope,12,5);
    k.ball(.062,oak,[X+e*L,py+.008,-Z],[1.1,1,1],[],2)}
  const n=ringsOf(w);
  for(let i=0;i<n;i++){const [x]=at(i/(n-1),0),pts=[];for(let j=0;j<=10;j++){const a=j/10*Math.PI*2;pts.push([x+.008*Math.sin(a),py-.022+.072*Math.cos(a),-Z+.072*Math.sin(a)])}k.cord(pts,.0085,bronze,9,4)}
  // Stays from the lower corners to pegs beside the hem keep it from slapping.
  for(const e of [0,1]){const [x,y,z]=at(e,.93),s=e?-1:1;k.cord([[x,y,z],[x+s*.18,y-.13,(z-wall)/2-.04],[x+s*.42,y-.12,-wall-.03]],.009,rope,8,5);k.rod([x+s*.42,y-.12,-wall+.1],[x+s*.43,y-.10,-wall-.12],.022,oak,7)}
}

export const PENNANT={hoist:1.15,l:5.75};
// The Etesian wind of high summer blows from the north-north-east.
export const WIND=[-.42,.91];
const windIn=yaw=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [WIND[0]*c-WIND[1]*s,WIND[0]*s+WIND[1]*c]};
// A long pennant streaming from the pole, five times as long as wide: the owl
// upright at the hoist, a net of flowers, and a crimson tail cut in two. Waves
// run down it (the `fly` attribute in materials/wool.js).
function pennant(k,design,[X,Y,Z],yaw,age,seed,fine){
  const {hoist:H,l:L}=PENNANT,[dx,dz]=windIn(yaw),rng=new RNG('pennant/'+seed),phase=rng.range(0,6);
  const net=[162,1092,1978,2585],high=t=>H*(1-.52*t),owl=H*(S.owl[1]-S.owl[0])/(S.owl[3]-S.owl[2]),each=H*.80*(net[1]-net[0])/(net[3]-net[2]);
  // q runs up the hoist, t along the fly. The free end sinks and hangs lower.
  const at=(q,t)=>{const l=L*t*(1-.035*t);return [X+dx*(l+.07),Y-H*.5+(q-.5)*high(t)-1.05*t*t,Z+dz*(l+.07)]};
  // The owl reads the right way round for someone outside the gate.
  const flip=dx>0,o={sway:()=>0,age,thin:1,seed:rng.random(),stream:(q,t)=>[-dz,dx,L*t+phase,.34*Math.min(1,t*1.15)**.85]};
  const part=(x0,x1,y0,y1,t0,t1,n,map=(q,t)=>[q,t])=>{
    // sheet() counts its first parameter across the picture, its second down.
    const [a,b]=flip?[x1,x0]:[x0,x1],nq=fine?8:2,nt=fine?n:Math.max(2,n>>1);
    k.sheet((s,t)=>at(...map(1-t,t0+(t1-t0)*s)),[a,b,y0,y1],[0,1],design,{...o,sway:()=>0,stream:(s,t)=>o.stream(1-t,t0+(t1-t0)*s),nu:nt,nv:nq});
  };
  let t=0;const add=(x0,x1,y0,y1,l,n)=>{part(x0,x1,y0,y1,t,t+l/L,n);t+=l/L};
  add(...S.crimson,.09,1);add(...S.owl,owl,8);add(...S.cream,.045,1);add(...net,each,10);add(...S.cream,.045,1);add(...net,each*.92,10);add(...S.cream,.045,1);
  const t0=t;for(const e of [0,1])part(...S.crimson,t0,1,12,(q,t)=>{const c=(t-t0)/(1-t0);return [e?.5+.40*c+q*(.5-.40*c):q*(.5-.40*c),t]});
}
function staff(k,[X,Y,Z],foot,yaw,fine){
  const top=Y+.36,[dx,dz]=windIn(yaw),H=PENNANT.hoist;k.rod([X,foot,Z],[X,top,Z],.062,pine,fine?11:6,.036);
  if(!fine)return;
  k.turn([[.036,0],[.055,.02],[.03,.05],[.045,.09],[.06,.14],[.035,.20],[0,.25]],bronze,[X,top-.02,Z],[],14);
  // The hoist is laced to the pole with loops of rope.
  for(let i=0;i<5;i++){const y=Y-.04-i*(H-.08)/4,c=[];for(let j=0;j<=8;j++){const a=j/8*Math.PI*2;c.push([X+dx*(.025+.060*Math.cos(a))-dz*.052*Math.sin(a),y+.012*Math.cos(a),Z+dz*(.025+.060*Math.cos(a))+dx*.052*Math.sin(a)])}k.cord(c,.009,rope,9,4)}
  k.cord([[X-dx*.05,top-.06,Z-dz*.05],[X-dx*.11,(top+foot)/2+.4,Z-dz*.11],[X-dx*.06,foot+1.1,Z-dz*.06]],.009,rope,12,4);
}

// Round shields hung under the eaves: the owl painted, or a plain letter A.
function shield(paint,k,[x,y,z],n,seed,fine){
  const R=.445,tilt=.10,z0=z-.03,dome=r=>.085*(1-(r/R)**2.4),lay=r=>[z0-dome(r)];
  const seg=fine?22:12,prof=[[R,0],[R*.985,.022],[R*.90,.030],[R*.88,.022]].map(([r,h])=>[r,h+.0]);
  k.turn([...prof,[R*.86,dome(R*.86)],...(n%3===2?[[R*.6,dome(R*.6)],[R*.3,dome(R*.3)],[.001,dome(0)]]:[])],bronze,[x,y,z0],[-Math.PI/2+tilt,0,0],seg);
  if(n%3===2){
    // Legs and bar of the letter, a finger thick over the bowl.
    k.as('paint',()=>{const f=(u,v)=>[x+u,y+v,lay(Math.hypot(u,v))[0]-.012+v*tilt];
      for(const e of [-1,1])k.rod(f(e*.17,-.23),f(0,.25),.026,crimson,6);k.rod(f(-.115,-.04),f(.115,-.04),.022,crimson,6)});
  }else{
    const [u0,v0,du,dv]=owlDevices.shield.at,q=R*.875,rows=fine?6:2,ids=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=seg;j++){const r=q*i/rows,a=j/seg*Math.PI*2,u=r*Math.cos(a),v=r*Math.sin(a);
      ids.push(paint.v([x-u,y+v,z0-dome(r)-.006+v*tilt],[-u*1.1,v*1.1,-1],(u0+du*(.5+.485*u/q))*2*S.w,(1-v0-dv*(.5+.485*v/q))*S.h,0,0,[.45,0,.3,seed]))}
    for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const a=ids[i*(seg+1)+j],b=ids[i*(seg+1)+j+1],c=ids[(i+1)*(seg+1)+j],d=ids[(i+1)*(seg+1)+j+1];paint.idx.push(a,c,b,b,c,d)}
  }
  if(fine)k.cord([[x-.04,y+R+.17,z+.05],[x-.05,y+R-.04,z0+.03],[x+.05,y+R-.04,z0+.03],[x+.04,y+R+.17,z+.05]],.009,rope,8,4);
}

// One gate in its own frame, the outside towards -z: `cloth` and `paint` are one
// geometry each, `stuff` (timber, rope, bronze) one to a tower. The work stops
// at every yield, so that a walk goes on while a gate is being dressed.
export function* gateDress(g,fine=true,rig=true){
  const cloth=wool(),paint=wool(),stuff=[];
  for(const [n,t] of g.towers.entries()){
    const k=kit('gate dress/'+g.id+n),c=g.cloths.find(c=>c.k===n);
    if(c){
      const z=c.front+.34,at=tapestry(cloth,c,[c.u,c.rod-.075,-z],g.age,g.id+c.k,fine);yield;
      if(rig){rigging(k,c,at,[c.u,c.rod-.075,z],g.id+c.k,c.rod+.48,fine);yield}
    }
    if(g.major||c){
      const z=t.back?-t.back:t.crown?0:-t.front+1.35,foot=t.top+(t.crown||.1)-.25,Y=t.top+t.crown+(t.crown?4.6:6.4);
      if(rig)staff(k,[t.u,Y,z],foot,g.yaw,fine);pennant(cloth,n%2,[t.u,Y,z],g.yaw,g.age*.35,g.id+n,fine);yield;
    }
    const count=g.major?4:3,step=t.w/(count+.25);
    if(rig)for(let i=0;i<count;i++){shield(paint,k,[t.u+(i-(count-1)/2)*step,t.top-1.42,-t.front-(g.harbour?.02:.03)],i+n+(count===3?1:0),(i*.37+n*.21)%1,fine);yield}
    if(rig){stuff.push(k.done());yield}
  }
  return {cloth:cloth.done(),paint:rig?paint.done():null,stuff};
}
export function* towerPennant(design,seed,yaw,fine=true){
  const cloth=wool(),k=kit('tower pennant/'+seed),at=[0,6.9,-1.9];
  staff(k,at,-.05,yaw,fine);yield;pennant(cloth,design,at,yaw,.25,seed,fine);
  return {cloth:cloth.done(),stuff:[k.done()]};
}
export const allOf=work=>{let r;do r=work.next();while(!r.done);return r.value};
// The peg, pole and rings behind a cloth at eye level on a wall.
export function wallRod(seed,w,back=.2){
  const k=kit('wall rod/'+seed);k.rod([-w/2-.22,0,0],[w/2+.22,.01,0],.028,pine,9,.024);
  for(const e of [-1,1]){k.box(.075,.085,back+.22,oak,[e*(w/2+.10),-.07,-back/2+.03]);for(let i=0;i<3;i++)k.cord([[e*(w/2+.06)+i*.022,-.12,.03],[e*(w/2+.06)+i*.022,.045,.02],[e*(w/2+.06)+i*.022,.01,-.05],[e*(w/2+.06)+i*.022,-.12,.03]],.008,rope,9,4)}
  return k.done();
}
