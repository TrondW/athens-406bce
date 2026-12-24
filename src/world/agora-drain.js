// The Great Drain on the west side of the Agora. The covered line is excavated.
// The mouth is the excavator's reconstruction, which he calls probable, from
// ground not yet cleared in 1940: on it the drain began just east of the Tholos as a shallow unbridged channel whose sides drew in from
// about 2.75 m to 1.00 m over some 30 m. A rock cutting farther south was never
// finished (Agora XIV, p. 194) and is not drawn. North of the mouth it ran under stone
// slabs, their tops flush with the square. (H. A. Thompson, The Tholos of
// Athens and its Predecessors, Hesperia Suppl. 4, 1940, pp. 106-107.) The built
// branch from the south-west is later: early fourth century up the valley
// (Agora XIV, pp. 195-196), about the early second beside the Tholos (Suppl. 4,
// pp. 111-113). Up the valley it replaced a rock-cut channel of before 450.
// Course: traced from Suppl. 4 fig. 62 as far as z = -396, and from the plan of
// the late fifth century in Agora XIV (1972), pl. 5, beyond. Within about 2 m.
// Masonry: a floor and walls of hard grey breccia in polygonal work, cover
// slabs of yellow poros (Agora XIV, p. 194). It was about 1 m deep where covered.
// CONJECTURE: depth of the open mouth, sizes of stones and the summer trickle.
import {polygonSeeds,polygonCell} from '../arch/polygonal.js';
import {BufferAttribute,BufferGeometry} from 'three';
import {MeshBuilder,quadOut,triOut} from '../arch/geom.js';
import {stoneGeometry} from '../arch/civic-stone.js';
import {atticaGround} from './attica-ground.js';
import {mulberry32} from '../core/rng.js';

const line=[[-389.5,-366],[-389.3,-378],[-387.9,-388],[-386.5,-396]];
const stations=line.map((p,i)=>i?Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0);
for(let i=1;i<stations.length;i++)stations[i]+=stations[i-1];
const total=stations.at(-1);
const mouth=2.75,throat=1,wall=.36;
export const drainWidth=s=>mouth+(throat-mouth)*Math.min(1,s/total);
const depth=s=>.1+.9*Math.min(1,s/total);
export const openDrain={pts:line,width:mouth,surfaceWidth:throat,length:total};
// The covered line, to where it leaves the square under the Sacred Way.
export const coveredDrain=[line.at(-1),[-385.3,-405],[-381.4,-427],[-377.9,-447],[-371.4,-486]];

function at(s){
  let i=1;while(i<line.length-1&&s>stations[i])i++;
  const [a,b]=[line[i-1],line[i]],l=stations[i]-stations[i-1],t=(s-stations[i-1])/l;
  return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t};
}
// Cross-sections square to the channel, mitred where it bends.
const cuts=[...new Set([0,...Array.from({length:19},(_,i)=>(i+1)*total/20),...stations.slice(1,-1),total])].sort((a,b)=>a-b);
const sections=cuts.map(s=>{
  const p=at(s),q=at(Math.max(0,s-.8)),r=at(Math.min(total,s+.8)),l=Math.hypot(r.x-q.x,r.z-q.z);
  return {s,...p,side:[-(r.z-q.z)/l,(r.x-q.x)/l]};
});
const across=(c,u)=>[c.x+c.side[0]*u,c.z+c.side[1]*u];

// Convex pieces of ground taken out for the channel and its two walls.
export function drainHoles(){
  const out=[];
  for(let i=1;i<sections.length;i++){
    const [a,b]=[sections[i-1],sections[i]],u=drainWidth(a.s)/2+wall-.03,v=drainWidth(b.s)/2+wall-.03;
    out.push([across(a,-u),across(b,-v),across(b,v),across(a,u)]);
  }
  return out;
}
// Low blocks for the walker, who would otherwise stand on air.
export function drainColliders(){
  const out=[];
  for(let i=1;i<sections.length;i++){
    const [a,b]=[sections[i-1],sections[i]],y=atticaGround((a.x+b.x)/2,(a.z+b.z)/2);
    if(depth(b.s)<.2)continue;
    out.push({cx:(a.x+b.x)/2,cz:(a.z+b.z)/2,halfW:drainWidth(a.s)/2+.02,halfD:Math.hypot(b.x-a.x,b.z-a.z)/2,
      rotY:Math.atan2(b.x-a.x,b.z-a.z),minY:y-1.2,maxY:y+.8,tag:'agora:great-drain'});
  }
  return out;
}

// A cover slab four and a half centuries of feet have not yet reached, but one
// has: hollow in the middle, its arrises broken, and earth drawn over its rim.
// It keeps the tone of its own block, darker where dirt lies in the joints.
function wornSlab(b,corners,lift,thick,tint,random){
  const N=5,M=4,[A,B,C,D]=corners,seed=random()*50,P=[];
  const chip=[0,1,2,3].map(()=>random()<.42?.02+.05*random():.008),tilt=[random()-.5,random()-.5];
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const s=i/N,t=j/M,e=Math.min(s,1-s,t,1-t),q=[0,1].map(k=>(A[k]*(1-s)+B[k]*s)*(1-t)+(D[k]*(1-s)+C[k]*s)*t);
    const c=[0,1].map(k=>(A[k]+B[k]+C[k]+D[k])/4),d=[c[0]-q[0],c[1]-q[1]],l=Math.hypot(...d)||1;
    // Edges wander by a finger; corners are knocked off.
    let pull=e<.01?.004+.020*Math.abs(Math.sin(i*2.7+j*4.1+seed)):0;
    if((i===0||i===N)&&(j===0||j===M))pull=chip[(i?1:0)+(j?2:0)];
    const y=atticaGround(q[0],q[1])+lift+.010*(tilt[0]*(s-.5)+tilt[1]*(t-.5))*2-.009*Math.exp(-((t-.5)**2)*9)+.004*Math.sin(s*7+seed)*Math.sin(t*6+seed*2)-(e<.01?.006+.007*Math.abs(Math.sin(i*1.9+j*3.3+seed)):0);
    P.push({p:[q[0]+d[0]/l*pull,y,q[1]+d[1]/l*pull],a:[e<.01?.22:.10,.15,tint*(e<.01?.93:1),0]});
  }
  const at=(i,j)=>P[i*(M+1)+j];
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],u=q[1].p.map((v,k)=>v-q[0].p[k]),w=q[3].p.map((v,k)=>v-q[0].p[k]);
    const up=u[2]*w[0]-u[0]*w[2]>0,o=up?q:[...q].reverse();
    b.quadP(...o.map(v=>v.p),...o.map(v=>v.a));
  }
  const ring=[];for(let i=0;i<N;i++)ring.push([i,0]);for(let j=0;j<M;j++)ring.push([N,j]);for(let i=N;i>0;i--)ring.push([i,M]);for(let j=M;j>0;j--)ring.push([0,j]);
  const mid=[0,1].map(k=>(A[k]+B[k]+C[k]+D[k])/4);
  for(let i=0;i<ring.length;i++){const p=at(...ring[i]).p,q=at(...ring[(i+1)%ring.length]).p;
    quadOut(b,p,q,[q[0],q[1]-thick,q[2]],[p[0],p[1]-thick,p[2]],[(p[0]+q[0])/2-mid[0],0,(p[2]+q[2])/2-mid[1]],[.5,.3,tint*.5,0]);}
}
// A slab whose top follows the ground at its four corners.
function slab(b,corners,lift,thick,tint){
  const ground=corners.map(([x,z])=>atticaGround(x,z)+lift),n=corners.length;
  const c=[0,1].map(k=>corners.reduce((s,p)=>s+p[k],0)/n),aux=[0,0,tint,0],edge=[.1,.3,tint*.86,0];
  const inset=corners.map(p=>{const dx=c[0]-p[0],dz=c[1]-p[1],l=Math.hypot(dx,dz);return [p[0]+dx/l*.018,p[1]+dz/l*.018]});
  quadOut(b,...inset.map((p,i)=>[p[0],ground[i],p[1]]),[0,1,0],aux);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,out=[(corners[i][0]+corners[j][0])/2-c[0],.0,(corners[i][1]+corners[j][1])/2-c[1]];
    const P=(p,y)=>[p[0],y,p[1]];
    quadOut(b,P(corners[i],ground[i]-.011),P(corners[j],ground[j]-.011),P(inset[j],ground[j]),P(inset[i],ground[i]),[out[0],1,out[2]],edge);
    quadOut(b,P(corners[i],ground[i]-thick),P(corners[j],ground[j]-thick),P(corners[j],ground[j]-.011),P(corners[i],ground[i]-.011),out,edge);
  }
}

// Walls of hard grey breccia, fitted in the polygonal manner: every stone meets
// its neighbours on slanting joints (Agora XIV, p. 194).
function polygonalWall(b,side,random){
  const place=(s,y)=>{
    let i=1;while(i<sections.length-1&&s>sections[i].s)i++;
    const [a,c]=[sections[i-1],sections[i]],t=Math.min(1,Math.max(0,(s-a.s)/(c.s-a.s)));
    const p=across(a,side*drainWidth(a.s)/2),q=across(c,side*drainWidth(c.s)/2);
    const base=r=>atticaGround(r.x,r.z)-depth(r.s)-.03;
    return {q:[p[0]+(q[0]-p[0])*t,base(a)+(base(c)-base(a))*t+y,p[1]+(q[1]-p[1])*t],out:[-side*a.side[0],0,-side*a.side[1]]};
  };
  const top=s=>depth(s)+.04,seeds=polygonSeeds(random,total,4,.52,.31);
  const slope=(top(total)-top(0))/total;
  for(const seed of seeds){
    const poly=polygonCell(seeds,seed,total,[slope,top(0)]);
    if(!poly)continue;
    // Each stone swells a little from its joints, which stay dark behind.
    const area=[0,1].map(k=>poly.reduce((t,p)=>t+p[k],0)/poly.length),swell=.007+.012*random();
    const inner=poly.map(p=>{const dx=area[0]-p[0],dy=area[1]-p[1],l=Math.hypot(dx,dy),f=Math.min(.3,.013/l);return [p[0]+dx*f,p[1]+dy*f]});
    const tint=.8+.3*random(),aux=(p,k=1)=>[.05,0,k*tint*(.78+.22*Math.min(1,p[1]/.3)),0];
    const lift=(p,h)=>{const {q,out}=place(...p);return {q:q.map((v,i)=>v+out[i]*h),out}};
    const face=inner.map(p=>lift(p,swell)),rim=poly.map(p=>lift(p,-.002));
    for(let i=2;i<face.length;i++)triOut(b,face[0].q,face[i-1].q,face[i].q,face[0].out,aux(inner[i]));
    for(let i=0;i<face.length;i++){const j=(i+1)%face.length;quadOut(b,rim[i].q,rim[j].q,face[j].q,face[i].q,face[i].out,aux(inner[i],.82))}
  }
  // The dark of the joints behind.
  for(let i=1;i<sections.length;i++){
    const [a,c]=[sections[i-1].s,sections[i].s],back=(s,y)=>{const {q,out}=place(s,y);return [q[0]-out[0]*.014,q[1],q[2]-out[2]*.014]};
    quadOut(b,back(a,0),back(c,0),back(c,top(c)-.01),back(a,top(a)-.01),place(a,0).out,[.7,0,.42,0]);
  }
}

// The channel is one kind of stone, its cover slabs another.
export function drainMasonry(){
  const b=new MeshBuilder(),random=mulberry32(5270406);
  const floor=(s,g)=>g-depth(s);
  for(let i=1;i<sections.length;i++){
    const [a,c]=[sections[i-1],sections[i]];
    const ga=atticaGround(a.x,a.z),gc=atticaGround(c.x,c.z),ya=floor(a.s,ga),yc=floor(c.s,gc);
    const wa=drainWidth(a.s)/2,wc=drainWidth(c.s)/2;
    // Floor of fitted slabs.
    const joint=.12*(random()-.5),tone=()=>[.05,0,.72+.14*random(),0],P=([x,z],y)=>[x,y,z];
    for(const [u,v] of [[-1,joint],[joint,1]])
      quadOut(b,P(across(a,u*wa),ya),P(across(a,v*wa),ya),P(across(c,v*wc),yc),P(across(c,u*wc),yc),[0,1,0],tone());
    for(const side of [-1,1])slab(b,[across(a,side*wa),across(c,side*wc),across(c,side*(wc+wall)),across(a,side*(wa+wall))],.014,.1,.9+.18*random());
  }
  for(const side of [-1,1])polygonalWall(b,side,random);
  // The dark throat, and the slabs over the covered line.
  const e=sections.at(-1),g=atticaGround(e.x,e.z),w=throat/2,run=1.6;
  const fwd=[e.side[1],-e.side[0]];
  const far={x:e.x+fwd[0]*run,z:e.z+fwd[1]*run,side:e.side},lo=floor(e.s,g);
  // Below the lower of the two ends, or it stands through the slabs.
  const hi=Math.min(g,atticaGround(far.x,far.z))-.12,dark=[.8,0,.3,0],Q=([x,z],y)=>[x,y,z];
  quadOut(b,Q(across(e,-w),lo),Q(across(e,w),lo),Q(across(far,w),lo),Q(across(far,-w),lo),[0,1,0],dark);
  for(const s of [-1,1])quadOut(b,Q(across(e,s*w),lo),Q(across(far,s*w),lo),Q(across(far,s*w),hi),Q(across(e,s*w),hi),[-s*e.side[0],0,-s*e.side[1]],dark);
  quadOut(b,Q(across(far,-w),lo),Q(across(far,w),lo),Q(across(far,w),hi),Q(across(far,-w),hi),[-fwd[0],0,-fwd[1]],[1,0,.1,0]);
  quadOut(b,Q(across(e,-w),hi),Q(across(e,w),hi),Q(across(far,w),hi),Q(across(far,-w),hi),[0,-1,0],dark);
  const cover=new MeshBuilder(),edges=[];
  for(let i=1;i<coveredDrain.length;i++){
    const [p,q]=[coveredDrain[i-1],coveredDrain[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
    let u=0;
    while(u<l-.01){let v=u+.62+.36*random();if(l-v<.5)v=l;
      edges.push({p,q,u,v,l});u=v}
  }
  const normal=(i)=>{const f=(k)=>{const [p,q]=[coveredDrain[k-1],coveredDrain[k]],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [-(q[1]-p[1])/l,(q[0]-p[0])/l]};
    const a=f(Math.max(1,i)),c=f(Math.min(coveredDrain.length-1,i+1)),m=[a[0]+c[0],a[1]+c[1]],n=Math.hypot(...m);return m.map(v=>v/n)};
  // The first slab reaches over both walls of the mouth, and neighbours share
  // the line of their edges.
  let end=Array(2).fill(throat/2+wall);
  for(const {p,q,u,v,l} of edges){
    const i=coveredDrain.indexOf(p),n0=normal(i),n1=normal(i+1),plain=[-(q[1]-p[1])/l,(q[0]-p[0])/l];
    const corner=(t,side,w)=>{const n=t===0?n0:t===l?n1:plain;return [p[0]+(q[0]-p[0])*t/l+side*n[0]*w,p[1]+(q[1]-p[1])*t/l+side*n[1]*w]};
    const next=end.map(w=>Math.min(.84,Math.max(.7,.76+(w-.76)*.5+.06*(random()-.5)))),g=i===0&&u<2?.0008:.004;
    wornSlab(cover,[corner(u===0?0:u+g,-1,end[0]),corner(v===l?l:v-g,-1,next[0]),corner(v===l?l:v-g,1,next[1]),corner(u===0?0:u+g,1,end[1])],.026+.010*random(),.17,.74+.34*random(),random);
    end=next;
  }
  return {channel:stoneGeometry(b),covers:stoneGeometry(cover)};
}

// A shallow trickle down the middle of the floor. The width stays constant.
export function drainWater(){
  const position=[],uv=[],index=[],w=throat/2-.015;
  let last=Infinity;
  for(const [i,c] of sections.entries()){
    const y=Math.min(atticaGround(c.x,c.z)-depth(c.s)+.035,last-.002);last=y;
    for(const s of [-1,1]){const [x,z]=across(c,s*w);position.push(x,y,z)}
    uv.push(0,c.s*.1,1,c.s*.1);
    if(i){const k=2*i;index.push(k-2,k-1,k,k-1,k+1,k)}
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(position),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  g.setIndex(index);g.computeVertexNormals();
  return g;
}
