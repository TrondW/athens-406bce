// Mane, forelock and tail of a ridden horse, in locks. Xenophon wants them
// washed and grown long: the forelock guards the eyes, and the gods gave a
// horse mane and tail for beauty (On Horsemanship 5.5-8). The Parthenon frieze
// has mostly clipped manes; the scan under these locks has a long one.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {clamp,smooth,mix} from './hero-gait.js';

/** One lock: a bent ribbon along points {p,n}, wide at the root, thin at the tip. */
function lock(out,path,wide,seed,part){
  const n=path.length-1,t=new T.Vector3(),w=new T.Vector3(),s=new T.Vector3(),v=new T.Vector3(),base=out.p.length/3;
  for(let i=0;i<=n;i++){
    const u=i/n,a=path[Math.max(0,i-1)].p,b=path[Math.min(n,i+1)].p;t.fromArray(b).sub(v.fromArray(a)).normalize();w.fromArray(path[i].n);w.addScaledVector(t,-w.dot(t)).normalize();s.crossVectors(t,w);
    const half=wide*.5*(.72+.42*Math.sin(Math.PI*Math.min(1,u*1.15+.08)))*(1-.80*smooth(u,.55,1));
    for(let k=-1;k<=1;k++){
      v.fromArray(path[i].p).addScaledVector(s,k*half).addScaledVector(w,k?-half*.30:half*.12);
      out.p.push(v.x,v.y,v.z);v.copy(w).addScaledVector(s,k*.75).normalize();out.n.push(v.x,v.y,v.z);out.uv.push((k+1)/2,u);out.way.push(t.x,t.y,t.z);out.lock.push(seed,part);
    }
    if(i<n)for(let k=0;k<2;k++){const a=base+i*3+k,b=a+3;out.x.push(a,a+1,b,a+1,b+1,b)}
  }
}
/** neck, skull: how far a ray leaves the body. face(t,a,off): a point on the front of the head. */
export function buildHair({neck,face}){
  const rng=new RNG('korax/hair'),out={p:[],n:[],uv:[],way:[],lock:[],x:[]},N=168,all=[];
  // Every third lock comes first: from afar those will do.
  const keep=(i,...a)=>all.push([i%3,a]);
  // ---- the mane: from the crest over to the near side, a third to the off side
  // over(t,b): on the neck at t along the crest, b radians to the side of its top.
  const O=[1.04,.20],E=[1.36,.47],over=(t,b,off)=>{
    const y=mix(O[0],E[0],t),z=mix(O[1],E[1],t),a=mix(.62,.30,t),d=[Math.sin(b),Math.cos(a)*Math.cos(b),-Math.sin(a)*Math.cos(b)],x=-.030*Math.max(0,t)**2,r=(neck([x,y,z],d)||.12)+off;return {p:[x+d[0]*r,y+d[1]*r,z+d[2]*r],n:d};
  };
  for(let i=0;i<N;i++){
    const t=mix(-.16,1.13,(i+rng.range(.1,.9))/N),side=Math.floor(i/3)%3===1?-1:1,long=mix(.12,.37,smooth(t,-.35,.25))*mix(1,.62,smooth(t,.75,1.1))*rng.range(.72,1.12)*(side<0?.85:1),lift=rng.range(.006,.018)+(i%2)*.006,drift=rng.range(-.03,.03)+.03*(1-smooth(t,-.1,.2))+.05*smooth(t,.35,.85)*(1-.75*smooth(t,.95,1.15)),wave=rng.range(0,6.283),S=8;
    const path=[over(t,-side*.10,-.004),over(t,side*.14,.006),over(t,side*.46,.006+lift*.35)],[cx,cy,cz]=path[2].p;let last=Math.abs(cx);
    for(let k=1;k<=S;k++){
      const u=k/S,y=cy-.006-long*Math.pow(u,1.10),z=cz+drift*u+.007*Math.sin(wave+u*7)*u,x0=mix(-.030*Math.max(0,t)**2,-.012,u);
      // Past the edge of the neck a lock hangs free.
      let r=neck([x0,y,z],[side,0,0]);r=clamp(r||last,last-.012,last+.055);last=r;
      path.push({p:[x0+side*(r+lift*mix(.35,1,smooth(u,0,.4))*(1-.3*u)),y,z],n:[side,.15,0]});
    }
    keep(i,path,rng.range(.020,.034),rng.random(),0);
  }
  // ---- the forelock, between the ears and down the brow
  for(let i=0;i<13;i++){
    const a=(i/12-.5)*1.25+rng.range(-.08,.08),end=rng.range(.24,.40),path=[],top=[-.036-.030*Math.sin(a),1.507,.532];
    path.push({p:[top[0],top[1]-.012,top[2]-.016],n:[0,1,0]},{p:[top[0]-.004*a,top[1]+.012,top[2]+.012],n:[0,.9,.4]});
    for(let k=0;k<6;k++){const f=face(mix(-.16,end,k/5),Math.PI/2+a*mix(.55,1,k/5),.011+.004*Math.sin(i*2.1)+.004*(k===5));path.push(f)}
    keep(i,path,rng.range(.018,.028),rng.random(),0);
  }
  // ---- the tail: from the dock down, spreading, ends uneven
  const C=[[1.005,-.655,.018,.016],[.965,-.715,.032,.026],[.87,-.757,.050,.040],[.70,-.772,.066,.055],[.50,-.777,.070,.056],[.30,-.777,.060,.048],[.12,-.775,.050,.040],[.02,-.772,.045,.036]];
  const at=s=>{const q=clamp(s,0,.9999)*(C.length-1),i=Math.floor(q),f=q-i;return C[i].map((v,k)=>mix(v,C[i+1][k],f))},M=66;
  for(let i=0;i<M;i++){
    const a=i*2.39996,s0=.36*Math.pow(rng.random(),1.5),s1=rng.range(.80,1.0)-.12*(i%5===0),grow=rng.range(1.10,1.30),wave=rng.range(0,6.283),path=[],S=10;
    for(let k=0;k<=S;k++){const u=k/S,[y,z,rx,rz]=at(mix(s0,s1,u)),b=a+.22*Math.sin(wave+u*4),g=grow*mix(.86,1.06,smooth(u,0,.25))*(1-.25*smooth(u,.75,1)*((i*7%5)/5)),n=[Math.cos(b),k?.05:.4,Math.sin(b)];path.push({p:[.004+n[0]*rx*g,y,z+.006+n[2]*rz*g],n})}
    keep(i,path,rng.range(.026,.040),rng.random(),1);
  }
  all.sort((a,b)=>a[0]-b[0]);let few=0;for(const [rank,a] of all){lock(out,...a);if(!rank)few=out.x.length}
  const g=new T.BufferGeometry(),set=(k,l,n)=>g.setAttribute(k,new T.Float32BufferAttribute(l,n));
  set('position',out.p,3);set('normal',out.n,3);set('uv',out.uv,2);set('way',out.way,3);set('lock',out.lock,2);g.setIndex(out.x);
  g.userData.few=few;
  return g;
}
/** The tail's bones by height: 5, 6, 7 from the dock down. */
export const tailShare=y=>{const a=smooth(.90-y,-.05,.16),b=smooth(.62-y,-.05,.16),d=1-smooth(1.02-y,0,.05);return [[0,d],[5,(1-d)*(1-a)],[6,(1-d)*a*(1-b)],[7,(1-d)*a*b]]};
