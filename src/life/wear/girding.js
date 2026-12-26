// A tunic with a belt that is worth looking at is pulled up through it: the blouse comes up behind the belt, falls forward over its
// upper edge and hides a third of it at most, so that the leather, or the pattern, and the knot are seen when he walks towards
// somebody. While he chooses one at the stall he lifts it off altogether. It is the same cloth and the same net (game/hero-cloth-solver.js, wearing): only the lowest folds of the blouse
// rest higher, before him and at his sides; behind they hang as before.
//   gird(part,make)          the tunic of a cloth part is worn like this from the start; make: the belt (catalogue.js), or null
//   raise(part,on,sec)       lifted off the belt altogether, and let down again; tickGirding(dt) moves it
const smooth=(v,a,b)=>{const t=v<=a?0:v>=b?1:(v-a)/(b-a);return t*t*(3-2*t)};
/** The rope of the sack stays where a rope belongs. */
export const shows=make=>!!make&&make.kind!=='cord';
/** Where the lowest fold hangs while he holds it up: metres over the middle of the belt. The cloth between FROM and TO makes room for it (metres in the drape). */
const LOW={lifted:.106},FROM=1.000,TO=1.235;
/** Worn: the first two rows of threads over the belt, metres over its middle and out from it. The one goes over the upper edge, the other is the lowest fold; drawn, the wool lies a finger higher than its threads there. WAVY: how much of its own rise and fall a fold keeps. */
const EDGE=[.031,.019],FOLD=[-.002,.042],FULL=.45,WAVY=.40;

/**
 * What his hands have hold of cannot hang down from them. On him each thread may lie so far from its place (stray; 13 cm in the wide
 * sack): what is lifted has no more room than there is in a closed hand, all of it before him, less and less at his sides. What is
 * pulled up over the belt is held by the belt, and has a little more.
 */
const GRIP=.016,HELD=.032;

/** Where the points of the blouse lie then: [point, dx, dy, dz in the drape, and where the skin was bound]. */
export function lifted(g,low){
  const out=[],belt=beltRow(g),k=(TO+.03-low)/(TO-FROM),done=new Set();
  for(const s of [0,1])for(const [i,row] of rows(g,s)){
    if(row<=belt||done.has(i))continue;done.add(i);const x=g.rest[3*i],y=g.rest[3*i+1],z=g.rest[3*i+2],on=1-smooth(Math.abs(Math.atan2(x,z)),.9,1.9);if(y>=TO||!on)continue;
    // From the belt it goes up and out in one curve, and only then hangs over.
    const first=row===belt+1,want=first?Math.min(low+.012,1.17):low+Math.max(0,y-FROM)*k*(1-.12*smooth(y,1.1,TO)),up=want+(y-want)*smooth(y,1.17,TO),r=Math.hypot(x,z)||1,far=(first?-.004:.010)*on,d=[x/r*far,Math.max(0,up-y)*on,z/r*far];
    out.push([i,...d,...turnedBack(g,i,d)]);
  }
  return out;
}
/** The same for a blouse that falls over the belt: from its lowest fold every column goes up to the chest in one line. */
export function fallen(g){
  const out=[],belt=beltRow(g),done=new Set(),columns=new Map(),mean=new Map();
  for(const s of [0,1])for(const [i,row,c] of rows(g,s)){if(row<belt)continue;const k=s*1000+c;(columns.get(k)??columns.set(k,[]).get(k))[row-belt]=i}
  const at=(i,c)=>g.rest[3*i+c],wide=i=>Math.hypot(at(i,0),at(i,2))||1,round=i=>Math.abs(Math.atan2(at(i,0),at(i,2)));
  for(const l of columns.values())if(l[0]!==undefined&&l[2]!==undefined&&round(l[0])<1.2){const m=mean.get(2)??mean.set(2,[0,0]).get(2);m[0]+=at(l[2],1)-at(l[0],1);m[1]++}
  const usual=mean.has(2)?mean.get(2)[0]/mean.get(2)[1]:0;
  for(const l of columns.values()){
    const o=l[0];if(o===undefined||l[2]===undefined)continue;let top=3;while(l[top]!==undefined&&(at(l[top],1)<TO||top<5))top++;if(l[top]===undefined)top--;if(top<5)continue;
    const y0=at(o,1),r0=wide(o),full=(k,want)=>want+Math.max(-.004,FULL*(wide(l[k])-r0-want)),end=[at(l[top],1)-y0,wide(l[top])-r0],fold=full(2,FOLD[1]);
    // A full fold is heavy and sags: it begins higher.
    const low=FOLD[0]+Math.max(0,Math.min(.018,WAVY*(at(l[2],1)-y0-usual)))+.40*Math.max(0,fold-FOLD[1]);
    for(let k=1;k<top;k++){
      const i=l[k];if(i===undefined||done.has(i))continue;done.add(i);const x=at(i,0),z=at(i,2),on=1-smooth(round(i),.9,1.9);if(!on)continue;
      const t=(k-2)/(top-2),up=k===1?EDGE[0]:low+(end[0]-low)*t,far=k===1?EDGE[1]:k===2?fold:full(k,fold+(end[1]-fold)*t),r=wide(i),q=(r0+far-r)*on,d=[x/r*q,(y0+up-at(i,1))*on,z/r*q];
      out.push([i,...d,...turnedBack(g,i,d)]);
    }
  }
  return out;
}
/** [point, row, column] of a sheet. */
function* rows(g,s){const S=g.sheets[s],C=S.cols+2,cell=cells(g);for(let r=0;r<S.rows+2;r++)for(let c=0;c<C;c++){const i=cell.get((S.row+r)*g.wide+(S.col??0)+c);if(i!==undefined)yield [i,r,c]}}
const known=new WeakMap(),cells=g=>{let m=known.get(g);if(!m){m=new Map();for(let i=0;i<g.direct.length;i+=2)m.set(g.direct[i],g.direct[i+1]);known.set(g,m)}return m};
/** The row that the belt holds: nothing of it moves. */
function beltRow(g){const hits=new Map();for(const [i,r] of rows(g,0))if(g.stray[i]===0&&g.rest[3*i+1]<1.2)hits.set(r,(hits.get(r)??0)+1);return [...hits].sort((a,b)=>b[1]-a[1])[0]?.[0]??0}
/** How high the belt lies. */
function height(g){const b=beltRow(g);let y=0,n=0;for(const [i,r] of rows(g,0))if(r===b&&g.stray[i]===0){y+=g.rest[3*i+1];n++}return n?y/n:1.066}
/** A way in the drape, as it was before his joints had turned: where the skin was bound. */
function turnedBack(g,i,[x,y,z]){
  const m=new Float64Array(12);for(let c=4*i;c<4*i+4;c++){const w=g.weights[c];if(w){const s=g.stance[g.joints[c]];for(let k=0;k<12;k++)m[k]+=w*s[k]}}
  const [a,b,c,,d,e,f,,h,j,k]=m,A=e*k-f*j,B=f*h-d*k,C=d*j-e*h,D=1/(a*A+b*B+c*C);
  return [D*(A*x+(c*j-b*k)*y+(b*f-c*e)*z),D*(B*x+(a*k-c*h)*y+(c*d-a*f)*z),D*(C*x+(b*h-a*j)*y+(a*e-b*d)*z)];
}
const places=new WeakMap(),lifts=g=>{let m=places.get(g);if(!m){const y=height(g);places.set(g,m={worn:fallen(g),up:lifted(g,y+LOW.lifted)})}return m};
/** One tunic with its blouse in his hands. worn, up: how far it is on the one and the other, 0 to 1. The solver's own tables are written, no new ones. */
class Girt{
  constructor(solver){
    const s=this.s=solver,g=s.g,w=this.w=s.wearing,L=this.L=lifts(g);this.bind=w.bind.slice();this.rest=Float64Array.from(w.rest);this.length=w.link.slice();w.rest=Float64Array.from(w.rest);
    const mine=new Set([...L.worn,...L.up].map(l=>l[0]));this.links=[];w.own.forEach((i,q)=>{if(mine.has(g.link[2*i])||mine.has(g.link[2*i+1]))this.links.push([q,3*g.link[2*i],3*g.link[2*i+1]])});this.worn=this.up=0;this.go=null;
    this.room=L.up.map(([i])=>[i,w.stray[i],1-smooth(Math.abs(Math.atan2(g.rest[3*i],g.rest[3*i+2])),.75,1.7)]).filter(([,r,k])=>k&&r>GRIP&&r<100);
  }
  lay(worn,up){
    this.worn=worn;this.up=up;const {s,w,bind,rest,length,L}=this,B=w.bind,R=w.rest;for(const l of [L.worn,L.up])for(const [i] of l)for(let c=0;c<3;c++){B[4*i+c]=bind[4*i+c];R[3*i+c]=rest[3*i+c]}
    for(const [l,k] of [[L.worn,worn*(1-up)],[L.up,up]])if(k)for(const [i,x,y,z,a,b,c] of l){R[3*i]+=x*k;R[3*i+1]+=y*k;R[3*i+2]+=z*k;B[4*i]+=a*k;B[4*i+1]+=b*k;B[4*i+2]+=c*k}
    const far=(r,a,b)=>Math.hypot(r[a]-r[b],r[a+1]-r[b+1],r[a+2]-r[b+2]);for(const [q,a,b] of this.links){const k=far(R,a,b)/(far(rest,a,b)||1);w.link[4*q+1]=length[4*q+1]*k*k}
    for(const [i,r,k] of this.room){const h=r+(Math.min(r,HELD)-r)*k*worn;w.strayAt[i]=h+(GRIP-h)*k*up}
    s.asleep=false;s.quiet=0;
  }
}
const girtOf=t=>t.girt??=new Girt(t.solver);
/** What the strap of the bag is laid over (game/hero-gear.js) goes up with it. */
function over(surface,g){
  const L=lifts(g).worn,P=surface?.points;if(!P)return;const at=new Map(L.map(l=>[l[0],l])),near=[];for(let i=0;i<g.controls;i++)if(g.rest[3*i+1]>1.06&&g.rest[3*i+1]<1.36)near.push(i);
  for(let v=0;v<P.length;v+=3){if(P[v+1]<.94||P[v+1]>1.32||P[v+2]<-.06)continue;let best=.0064,who=-1;for(const i of near){const x=g.bind[3*i]-P[v],y=g.bind[3*i+1]-P[v+1],z=g.bind[3*i+2]-P[v+2],d=x*x+y*y+z*z;if(d<best){best=d;who=i}}const l=at.get(who);if(l)for(let c=0;c<3;c++)P[v+c]+=l[4+c]}
}
export function gird(part,make){
  const t=part?.tunic;
  if(!t?.solver?.wearing?.link||!shows(make))return part;girtOf(t).lay(1,0);over(part.surface,t.g);return part;
}
const going=new Set();
/** He lifts it to look, for as long as he likes, and lets it down again. */
export function raise(part,on,sec=.55){const t=part?.tunic;if(!t?.solver?.wearing?.link)return false;const q=girtOf(t);q.go=[on?1:0,1/Math.max(.01,sec)];going.add(q);return true}
/** The seconds of the game (hold.js, tick). */
export function tickGirding(dt){for(const q of going){const [to,v]=q.go,d=to-q.up,l=Math.min(Math.abs(d),dt*v);q.lay(q.worn,q.up+Math.sign(d)*l);if(l>=Math.abs(d)-1e-6){q.lay(q.worn,to);going.delete(q)}}}
