// The way between two places as a line along the streets, for the map. It is
// not asked of every wall and barrow, as the wayfinder does for somebody who
// walks it (that takes long over a whole city), only of the streets, the city
// walls with their gates, the slopes and the sea. So it is there at once.
import {THEMISTOCLEAN_WALL_RING as ring,HISTORIC_GATES,LONG_WALLS,ANCIENT_ROADS,roadTrace} from '../../city/athens_master_plan.js';
import {districtStreets} from '../../city/district-streets.js';
import {residentialPaths} from '../../city/residential-paths.js';
import {stillWalked} from '../../city/residential-reserves.js';
import {PORT_CIRCUIT,portTown} from '../../geo/port-town.js';
import {PORT_FEATURES,PORT_STREETS} from '../../geo/port-layout.js';
import {heightAt,SEA_LEVEL} from '../../world/athens_heightfield.js';
import {cityside} from '../../city/gate-leaves.js';
/** How fast he goes when he knows where he is going, metres in a second. */
export const PACE=2.4;
const C=8,HALF=4096,OFF=2.3,key=(i,j)=>(i+HALF)*8192+j+HALF,cell=v=>Math.round(v/C);
const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
let made=null;
function* stamp(lines,put,step=4){let n=0;for(const pts of lines)for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/step));for(let k=0;k<=m;k++){put(a+(c-a)*k/m,b+(d-b)*k/m);if(++n%400===0)yield}}}
/** The net of streets, laid once, a little at a time. */
export function* lay(){
  if(made)return made;const street=new Map(),wall=new Set(),main=new Set(),road=(x,z)=>{const k=key(cell(x),cell(z)),o=street.get(k),d=Math.hypot(x-cell(x)*C,z-cell(z)*C);if(!o||d<o[2])street.set(k,[x,z,d])};
  yield* stamp(residentialPaths.filter(stillWalked).map(p=>p.pts),road);yield* stamp(districtStreets.map(p=>p.pts),road);
  yield* stamp(portTown().streets.map(t=>t.line??[t.from,t.to]),road);
  const open=(x,z)=>{road(x,z);main.add(key(cell(x),cell(z)))};
  yield* stamp([...ANCIENT_ROADS.map(roadTrace),...PORT_STREETS.map(p=>p.pts)],open);
  const shut=(x,z)=>wall.add(key(cell(x),cell(z)));
  yield* stamp([[...ring,ring[0]],...Object.values(LONG_WALLS),...PORT_CIRCUIT.map(w=>w.pts)],shut,2);
  // A road goes through a wall where there is a gate, and there only.
  for(const k of main)wall.delete(k);
  const gates=[...Object.values(HISTORIC_GATES).map(g=>ring[g.idx]),...PORT_FEATURES.filter(f=>f.kind==='gate').map(f=>f.pts[0])];
  for(const [x,z] of gates)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)wall.delete(key(cell(x)+i,cell(z)+j));
  return made={street,wall};
}
class Heap{
  k=[];v=[];get size(){return this.k.length}
  push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
  pop(){const K=this.k,V=this.v,out=V[0],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return out}
}
/** A line with fewer points: whatever lies within `by` metres of the straight is left out. */
export function thin(pts,by=1.6){
  const keep=new Uint8Array(pts.length),work=[[0,pts.length-1]];keep[0]=keep[pts.length-1]=1;
  while(work.length){const [a,b]=work.pop();let far=by,at=-1;const [x,z]=pts[a],dx=pts[b][0]-x,dz=pts[b][1]-z,l=Math.hypot(dx,dz)||1;
    for(let i=a+1;i<b;i++){const d=Math.abs((pts[i][0]-x)*dz-(pts[i][1]-z)*dx)/l;if(d>far){far=d;at=i}}if(at>0){keep[at]=1;work.push([a,at],[at,b])}}
  return pts.filter((_,i)=>keep[i]);
}
export const long=pts=>{let n=0;for(let i=1;i<pts.length;i++)n+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return n};
/** A generator: small steps, and at the end [[x,z] …] from here to there. Where no street leads, the straight line. */
export function* way(from,to){
  const net=yield* lay(),seen=new Map(),heap=new Heap(),a=[cell(from[0]),cell(from[1])],b=[cell(to[0]),cell(to[1])],goal=key(...b);
  const node=(i,j)=>{const k=key(i,j);let n=seen.get(k);if(!n){const s=net.street.get(k),x=s?s[0]:i*C,z=s?s[1]:j*C,y=heightAt(x,z);n={i,j,k,x,z,y,s:!!s,g:Infinity,from:null,done:false,shut:net.wall.has(k)||!s&&y<SEA_LEVEL+.1};seen.set(k,n)}return n};
  const h=n=>Math.hypot(n.x-to[0],n.z-to[1])*1.04,first=node(...a);first.g=0;first.shut=false;heap.push(0,first);node(...b).shut=false;let last=null,work=0;
  while(heap.size){
    const n=heap.pop();if(n.done)continue;n.done=true;if(n.k===goal){last=n;break}if(++work>260000)break;
    for(const [u,v] of around){
      const m=node(n.i+u,n.j+v);if(m.done||m.shut)continue;if(u&&v&&(node(n.i+u,n.j).shut||node(n.i,n.j+v).shut))continue;
      const d=Math.hypot(m.x-n.x,m.z-n.z)||.1,both=n.s&&m.s,rise=Math.abs(m.y-n.y)/d;if(!both&&rise>.6)continue;
      const g=n.g+d*(both?1:OFF+rise*4);if(g<m.g){m.g=g;m.from=n;heap.push(g+h(m),m)}
    }
    if(work%120===0)yield;
  }
  if(!last?.from)return [[...from],[...to]];
  const pts=[];for(let n=last;n;n=n.from)pts.push([n.x,n.z]);pts.reverse();pts[0]=[...from];pts[pts.length-1]=[...to];return thin(pts);
}
/** The same at once, for the tests. */
export function wayNow(from,to){const g=way(from,to);for(;;){const r=g.next();if(r.done)return r.value}}
/** Somebody who goes along a line: where he is after a share u of it. */
export class Along{
  constructor(pts){this.pts=pts;this.at=[0];for(let i=1;i<pts.length;i++)this.at.push(this.at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));this.length=this.at.at(-1);this.p={x:0,z:0,i:0,dx:1,dz:0}}
  to(u){const d=Math.max(0,Math.min(1,u))*this.length,P=this.pts,A=this.at;let i=1;while(i<A.length-1&&A[i]<d)i++;const l=A[i]-A[i-1]||1,t=Math.min(1,(d-A[i-1])/l),o=this.p;
    o.i=i;o.x=P[i-1][0]+(P[i][0]-P[i-1][0])*t;o.z=P[i-1][1]+(P[i][1]-P[i-1][1])*t;o.dx=(P[i][0]-P[i-1][0])/l;o.dz=(P[i][1]-P[i-1][1])/l;return o}
  /** The shares of the way at which he goes through the city wall. */
  crossings(side=cityside){const out=[],n=Math.max(2,Math.ceil(this.length/6));let was=null;for(let k=0;k<=n;k++){const p=this.to(k/n),s=side(p.x,p.z);if(was!==null&&s!==was)out.push({u:k/n,x:p.x,z:p.z,inward:s});was=s}return out}
}
