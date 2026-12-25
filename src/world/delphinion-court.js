// The level court of the Doric temple south of the Olympieion.
//
// The poros temple (about 450 BC) is attested by its foundations; its dedication to Apollo
// Delphinios is the usual but disputed one (Travlos, Pictorial Dictionary 83; Binder prefers
// Kronos and Rhea). It is the court where killings held to be lawful were tried
// (Demosthenes 23.74; Pausanias 1.28.10). The slope falls three metres across the
// site, so a terrace is needed; its wall, paving, altar and gifts are ours (conjecture).
//
// Own frame of the temple: x across, z to the front (east), y from the stylobate down.
import {kit,kitMaterial} from './sanctuary-surface.js';
import {embers,moulded,slab,swag,tripod} from './sanctuary-kit.js';
import {Mesh} from 'three';
import {coarse} from '../sculpt/wares.js';

export const court=Object.freeze({half:12.2,back:-20.8,front:25.4,deep:-1.5,stair:4.4,gate:20.6,altar:[0,21.2]});
const lime=[.40,.385,.35],marble=[.66,.63,.57],blue=[.055,.12,.27],shade=(c,f)=>c.map(v=>v*f);

/** Height of the paving above the sea: just over the highest soil the court covers. at(u, v): soil in the frame of the temple. */
export function courtLevel(at){
  let top=-Infinity;const {half,back,front}=court;
  for(let i=0;i<=8;i++)for(let j=0;j<=12;j++)top=Math.max(top,at(-half+2*half*i/8,back+(front-back)*j/12));
  return top+.14;
}
/** What nobody walks through: the four sides, [u, v, half width, half depth], open at the stair on the uphill side, where the way comes from. */
export function courtSides(){
  const {half,back,front,stair,gate}=court,m=(front+back)/2,d=(front-back)/2,a=gate-stair/2-.7,b=gate+stair/2+.7;
  return [[0,back+.2,half,.25],[0,front-.2,half,.25],[-half+.2,m,.25,d],[half-.2,(back+a)/2,.25,(a-back)/2],[half-.2,(b+front)/2,.25,(front-b)/2]];
}
// Built with the paving at nought and lowered to `deep` at the end.
/** ground(x, z): height of the soil in the frame of the temple. W, L: the stylobate; steps: its crepidoma. */
export function delphinionCourt({ground:soil,W,L,steps:{count,rise,tread},porch}){
  const ground=(x,z)=>soil(x,z)-court.deep,reach=2*count*tread;
  const {half,back,front,deep,stair,gate,altar}=court,k=kit('delphinion/court'),r=k.rng;
  // Paving: slabs in rows, each row with joints of its own, left out under the temple.
  for(let z=back+.62,row=0;z<front-.5;z+=.98,row++)for(let x=-half+.55-(row%2)*.5;x<half-.5;){
    const w=Math.min(r.range(1.1,1.75),half-.52-x);if(w<.3)break;const c=x+w/2;
    if(!(Math.abs(c)+w/2<(W+reach)/2-.25&&Math.abs(z)<(L+reach)/2-.7))k.box(w-.014,.044,.966,shade(lime,r.range(.86,1.02)),[c,-.022+r.range(-.003,.003),z],[0,0,0]);
    x+=w;
  }
  // The wall that holds the fill, course by course down into the soil, and a low coping.
  const side=(a,b,out)=>{
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,turn=Math.atan2(-dz,dx),at=(s,e)=>[a[0]+dx*s+out[0]*e,a[1]+dz*s+out[1]*e];
    for(let n=0;n<14;n++)for(let s=-(n%2)*.8;s<len;s+=1.7){
      const s0=Math.max(0,s),s1=Math.min(len,s+1.7),w=s1-s0;if(w<.12)continue;
      const [x,z]=at((s0+s1)/2,.02+n*.018),top=-.02-n*.46;
      if(Math.min(ground(...at(s0,.3)),ground(...at(s1,.3)))>top+.1)continue;
      k.box(w-.008,.452,.5,shade(lime,r.range(.80,.96)),[x,top-.23,z],[0,turn,0]);
    }
    for(let s=0;s<len;s+=.98){
      const w=Math.min(.98,len-s),[x,z]=at(s+w/2,-.12);if(out[0]>0&&Math.abs(z-gate)<stair/2+w/2)continue;
      k.box(w-.01,.30,.46,shade(lime,r.range(.92,1.03)),[x,.14,z],[0,turn,0]);
    }
  };
  const e=.22;side([-half+e,back+e],[half-e,back+e],[0,-1]);side([half-e,back+e],[half-e,front-e],[1,0]);side([half-e,front-e],[-half+e,front-e],[0,1]);side([-half+e,front-e],[-half+e,back+e],[-1,0]);
  // The altar before the front, with the ashes of the morning; painted crown.
  const [ax,az]=altar;k.box(4.0,.2,2.3,lime,[ax,.1,az]);
  moulded(k,3.1,1.35,1.02,.2,marble,[ax,az],{paint:blue});
  for(const s of [-1,1])k.box(3.2,.14,.16,marble,[ax,1.29,az+s*.62]);
  embers(k,ax,1.24,az,.42);
  for(const [u,v] of [[-1.5,-.5],[-.5,.5],[.5,1.5]])swag(k,[ax+u,1.08,az+.72],[ax+v,1.08,az+.72]);
  // Gifts and the decrees of the court, along the way to the front.
  for(const [x,z,h] of [[-6.2,20.6,1.5],[-7.6,20.9,1.25],[6.4,20.8,1.4]])slab(k,.62,h,.16,[x,z]);
  for(const x of [-4.6,4.6]){moulded(k,.95,.95,.62,0,marble,[x,23.7]);coarse(()=>tripod(k,x,23.7,1.5,.62),.5)}
  const mesh=new Mesh(k.done().translate(0,deep,0),kitMaterial());mesh.name='delphinion-court';mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
  // One floor for the feet, a hair under the slabs, that carries across the joints; the stair before the
  // front and the stylobate continue it.
  const under=kit('delphinion/bed'),put=(w,h,d,y,z)=>under.box(w,h,d,[.20,.155,.105],[0,y-h/2,z]);
  put(2*half,.12,front-back,deep-.004,(front+back)/2);put(W-.1,.12,L-.1,-.004,0);
  const n=Math.ceil(-deep/porch.riser);for(let i=1;i<n;i++)put(porch.width,.12,porch.tread,deep-deep*i/n-.004,L/2-.2+(n-i+.5)*porch.tread);
  const bed=new Mesh(under.done(),kitMaterial());bed.name='monument:delphinion-court-bed';
  bed.castShadow=bed.userData.castShadow=false;
  Object.assign(bed.userData,{walkable:true,noMerge:true});
  return {mesh,bed};
}
