// Streets first, then blocks, then lots, then houses. This replaces the
// scattered plots one quarter at a time. The named roads, gates and
// monuments are fixed. Everything here is laid out between them.
//
// Side streets, block sizes and lots are reconstruction, fitted to published
// ranges in docs/coordination/CITYPLAN79-evidence.md. No plan of these
// particular streets survives. Pure geometry: no terrain and no rendering.
import {grandBoxes} from './grand-plots.js';
import {RNG} from '../core/rng.js';
import {baked} from '../core/baked.js';
import {quarterPlans,quarterPoint} from './agora-layout.js';
import {attested,fixed,keptHouses,outlines,relief} from './quarter-outlines.js';
import {lostSites} from './lost-sites.js';
import {ANCIENT_ROADS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING} from './athens_master_plan.js';
import {gateCarts} from './gate-parking.js';

const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function area(p){
  let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}
  return s/2;
}
export function contains(p,at){
  const x=at[0],z=at[1];let odd=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const b=p[i][1],d=p[j][1];
    if((b>z)!==(d>z)){const a=p[i][0];if(x<(p[j][0]-a)*(z-b)/(d-b)+a)odd=!odd}
  }
  return odd;
}
export function edgeDistance(p,at){
  const x=at[0],z=at[1];let best=Infinity,p0=Infinity,q0=0;
  for(let i=0;i<p.length;i++){
    const s=p[i],e=p[i+1===p.length?0:i+1];
    const a=s[0],b=s[1],u=e[0]-a,v=e[1]-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),m=x-a-t*u,n=z-b-t*v,d=m*m+n*n;
    if(d<best){best=d;p0=m;q0=n}
  }
  return Math.hypot(p0,q0);
}

// Split any simple polygon by the line through o along d. Returns the pieces
// and the chords where the cut ran through the inside.
export function split(poly,o,d){
  const side=p=>(p[0]-o[0])*-d[1]+(p[1]-o[1])*d[0],pts=[],hits=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];let s=side(a);const e=side(b);
    pts.push(a);
    if(s*e<0){
      const t=s/(s-e),p=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
      hits.push({at:(p[0]-o[0])*d[0]+(p[1]-o[1])*d[1],i:pts.length});pts.push(p);
    }
  }
  if(hits.length<2||hits.length%2)return null;
  hits.sort((a,b)=>a.at-b.at);
  const link=new Map(),chords=[];
  for(let i=0;i<hits.length;i+=2){
    link.set(hits[i].i,hits[i+1].i);link.set(hits[i+1].i,hits[i].i);
    chords.push([pts[hits[i].i],pts[hits[i+1].i]]);
  }
  // Walk each piece. At a cut, step across the chord.
  const pieces=[],used=new Set();
  for(let start=0;start<pts.length;start++){
    if(used.has(start)||link.has(start))continue;
    const piece=[];let i=start,guard=0;
    do{
      piece.push(pts[i]);used.add(i);
      if(link.has(i)){i=link.get(i);piece.push(pts[i])}
      i=(i+1)%pts.length;
    }while(i!==start&&guard++<400);
    pieces.push(piece);
  }
  return {pieces,chords};
}

// Move every side inwards. Good for the convex and mildly bent shapes here.
export function inset(poly,r){
  const ccw=area(poly)>0?1:-1,n=poly.length,lines=[];
  for(let i=0;i<n;i++){
    const a=poly[i],b=poly[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.05)continue;
    const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],m=typeof r==='function'?r(a,b):r;
    lines.push({p:[a[0]-u[1]*m*ccw,a[1]+u[0]*m*ccw],u});
  }
  const out=[];
  for(let i=0;i<lines.length;i++){
    const a=lines[(i+lines.length-1)%lines.length],b=lines[i],k=a.u[0]*b.u[1]-a.u[1]*b.u[0];
    if(Math.abs(k)<.03){out.push(b.p);continue}
    const t=((b.p[0]-a.p[0])*b.u[1]-(b.p[1]-a.p[1])*b.u[0])/k;
    out.push([a.p[0]+t*a.u[0],a.p[1]+t*a.u[1]]);
  }
  return area(out)*ccw>0?out:null;
}

// The narrowest enclosing rectangle gives a block its grain.
export function grain(poly){
  let best=null;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<2)continue;
    const u=[(b[0]-a[0])/l,(b[1]-a[1])/l];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const [x,z] of poly){
      const s=x*u[0]+z*u[1],t=-x*u[1]+z*u[0];
      x0=Math.min(x0,s);x1=Math.max(x1,s);y0=Math.min(y0,t);y1=Math.max(y1,t);
    }
    const w=x1-x0,h=y1-y0;
    if(!best||w*h<best.size)best={size:w*h,u:w>=h?u:[-u[1],u[0]],long:Math.max(w,h),short:Math.min(w,h),
      centre:[(x0+x1)/2*u[0]-(y0+y1)/2*u[1],(x0+x1)/2*u[1]+(y0+y1)/2*u[0]]};
  }
  return best;
}

// The ground a street covers, as a box. `trim` leaves off that much each side.
export const carriageway=({pts:[[a,b],[c,d]],width},trim=0)=>
  ({x:(a+c)/2,z:(b+d)/2,yaw:-Math.atan2(d-b,c-a),w:Math.hypot(c-a,d-b)/2,d:width/2-trim});
// Older houses that keep their place. No new street may run into one.
const standing=fixed.filter(([x,z,,w,d])=>w>3&&d>3&&keptHouses.some(k=>Math.hypot(k[0]-x,k[1]-z)<3.5))
  .map(([x,z,yaw,w,d])=>({x,z,yaw,w,d})).concat(quarterPlans.map(planBox));
// A street may in the end graze an older house. It never crosses a sanctuary.
const grounds=lostSites.filter(s=>s.at).map(s=>({x:s.at[0],z:s.at[1],yaw:s.at[2],w:s.w+(s.level?4.5:.6),d:s.d+(s.level?4.5:.6)}));
const crosses=(pts,width)=>grounds.some(g=>overlap(carriageway({pts,width}),g));
const clear=(pts,width)=>!standing.some(h=>overlap(carriageway({pts,width}),h));

// Natural height, and the steepness of a block from corner to corner.
function natural(x,z){
  const {x0,z0,step,columns:n,dm}=relief,u=Math.max(0,Math.min(n-1.001,(x-x0)/step)),v=Math.max(0,Math.min(dm.length/n-1.001,(z-z0)/step)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i;
  return ((dm[k]*(1-a)+dm[k+1]*a)*(1-b)+(dm[k+n]*(1-a)+dm[k+n+1]*a)*b)/10;
}
export function slope(poly){
  let most=0;
  for(const p of poly)for(const q of poly){const l=Math.hypot(p[0]-q[0],p[1]-q[1]);if(l>9)most=Math.max(most,Math.abs(natural(...p)-natural(...q))/l)}
  return most;
}

// Cut a quarter into blocks. The first cuts are through streets, later ones
// lanes, and the last a passage. Each cut runs only as far as the street it
// meets, so most junctions are T-shaped and no line of sight runs forever.
function subdivide(quarter,rng){
  const streets=[],blocks=[],{depth=33,length=64}=quarter;
  let todo=[{poly:quarter.polygon,level:0}];
  // Streets with a reason to be where they are come before the rest.
  for(const {at,dir,width,name} of quarter.cuts??[]){
    todo=todo.flatMap(({poly})=>{
      const cut=split(poly,at,dir);
      if(!cut)return [{poly,level:1}];
      for(const pts of cut.chords)streets.push({pts,width,name,level:0});
      return cut.pieces.map(poly=>({poly,level:1}));
    });
  }
  while(todo.length){
    const {poly,level}=todo.pop(),g=grain(poly);
    // Block sizes wander. Athens grew street by street.
    const far=length*(1+rng.range(-.22,.3)),deepest=depth*(1+rng.range(-.1,.3));
    const across=g.long>far*1.28;
    if(!across&&g.short<=deepest*1.42){blocks.push(poly);continue}
    // Cut across a long piece, or lengthwise through a deep one.
    const deep=g.short/depth>g.long/length,span=deep?g.short:g.long,unit=deep?depth:length;
    const parts=Math.max(2,Math.round(span/unit)),pick=Math.floor(parts/2)/parts;
    const n=deep?[-g.u[1],g.u[0]]:g.u,base=deep?g.u:[-g.u[1],g.u[0]];
    let cut=null;
    // A bent outline can defeat one line. Try others before giving up.
    const width=level<1&&quarter.polygon.length&&g.long>240?4.8:level<2?4.4:level<4?3.6:deep?3.4:2.6;
    for(let t=0;t<40&&!cut;t++){
      const off=(pick-.5)*span+rng.range(-.13,.13)*unit*(1.6+Math.min(t,14)*.5);
      const turn=rng.range(-.095,.095)*(1.9+Math.min(t,14)*.35),c=Math.cos(turn),s=Math.sin(turn);
      const d=[base[0]*c-base[1]*s,base[0]*s+base[1]*c];
      cut=split(poly,[g.centre[0]+n[0]*off,g.centre[1]+n[1]*off],d);
      if(cut?.pieces.some(p=>Math.abs(area(p))<(t<9||t>20&&t<30?260:90)))cut=null;
      if(cut&&cut.chords.some(pts=>crosses(pts,width)||t<34&&!clear(pts,width)))cut=null;
    }
    if(!cut){blocks.push(poly);continue}
    for(const pts of cut.chords)streets.push({pts,width,level});
    for(const p of cut.pieces)todo.push({poly:p,level:level+1});
  }
  return {streets,blocks};
}

// Two rectangles {x,z,yaw,w,d} (half sizes) overlap by more than `slack`.
export function overlap(a,b,slack=.03){
  const dx=b.x-a.x,dz=b.z-a.z;
  // Asked half a million times while the plan is laid out, so without objects.
  if(dx*dx+dz*dz>(Math.sqrt(a.w*a.w+a.d*a.d)+Math.sqrt(b.w*b.w+b.d*b.d))**2)return false;
  const ca=Math.cos(a.yaw),sa=Math.sin(a.yaw),cb=Math.cos(b.yaw),sb=Math.sin(b.yaw);
  for(let k=0;k<4;k++){
    const yaw=(k<2?a:b).yaw+(k&1?Math.PI/2:0),u=Math.cos(yaw),v=-Math.sin(yaw);
    if(Math.abs(dx*u+dz*v)>a.w*Math.abs(u*ca-v*sa)+a.d*Math.abs(u*sa+v*ca)+(b.w*Math.abs(u*cb-v*sb)+b.d*Math.abs(u*sb+v*cb))-slack)return false;
  }
  return true;
}
export function corners({x,z,yaw,w,d}){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
}

// House plans by width and depth in metres, matching the existing models.
// `shop` plans open to the street and go where people pass.
export const plans=[
  {arch:0,W:10.6,L:11.4},{arch:1,W:10.2,L:12.2},{arch:2,W:9.6,L:10.8,shop:1},{arch:3,W:16,L:17,large:1},
  {arch:4,W:10.2,L:11.6},{arch:5,W:9.2,L:10.4},{arch:6,W:16.3,L:10.8,shop:1},{arch:7,W:7.4,L:10.2,shop:1},
  {arch:9,W:15.6,L:16.4,large:1},{arch:13,W:8.6,L:9.4,shop:1},{arch:14,W:12.6,L:12.4,shop:1},
  {arch:15,W:11.2,L:11.6},{arch:16,W:9.6,L:10.4},{arch:17,W:11,L:11.6},
];

function shuffled(list,rng){
  const out=[...list];
  for(let i=out.length-1;i>0;i--){const j=rng.int(0,i);[out[i],out[j]]=[out[j],out[i]]}
  return out;
}

// Line each side of a block with houses. Every one stands on the street,
// square to it, and shares its side walls with the next.
function build(block,streetOf,rng,taken){
  const lots=[],ccw=area(block)>0?1:-1,g=grain(block);
  const sides=block.map((a,i)=>{
    const b=block[(i+1)%block.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return {a,b,l,u:[(b[0]-a[0])/l,(b[1]-a[1])/l],street:streetOf(a,b)};
  }).filter(s=>s.l>7).sort((p,q)=>q.l-p.l);
  for(const {a,l,u,street} of sides){
    const n=[-u[1]*ccw,u[0]*ccw],yaw=Math.atan2(-n[0],-n[1]),busy=street.width>=4.2;
    for(let at=0;at<l-6.6;){
      // Large courtyard houses stand on the quieter lanes.
      const room=l-at,big=!busy&&g.short>30&&rng.random()<.13;
      const pool=plans.filter(p=>p.large?big:!big&&(!p.shop||(busy?rng.random()<.8:rng.random()<.18))&&(p.shop||!busy||rng.random()<.45));
      let done=false;
      for(const p of [...shuffled(pool,rng),plans[7],plans[9],plans[5]]){
        let sx=rng.range(.90,1.10);
        const left=room-p.W*sx;
        if(left<0)sx=room/p.W;
        else if(left<6.6)sx=Math.min(1.16,room/p.W);
        const sz=Math.min(rng.range(.90,1.08),(g.short/2-.5)/p.L*(p.large?1.7:1));
        if(sx<.84||sz<.8)continue;
        const w=p.W*sx/2,d=p.L*sz/2,set=rng.random()<.8?0:rng.range(.05,.28);
        const x=a[0]+u[0]*(at+w)+n[0]*(d+set),z=a[1]+u[1]*(at+w)+n[1]*(d+set);
        const lot={x,z,yaw,w,d,arch:p.arch,sx,sz,street:street.id,busy};
        if(!corners(lot).every(q=>contains(block,q)||edgeDistance(block,q)<.12))continue;
        if(lots.some(o=>overlap(lot,o))||taken(lot))continue;
        lots.push(lot);at+=2*w;done=true;break;
      }
      if(!done)at+=.6;
      // Here and there a garden or a yard meets the street.
      else if(rng.random()<(busy?.05:.13))at+=rng.range(5,11);
    }
  }
  return lots;
}

// Courts and gaps between houses are closed off from the street by a wall.
function frontage(poly,lots){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.6)continue;
    const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],cover=[];
    for(const lot of lots){
      // Any house within reach of this line covers its own shadow on it.
      const on=corners(lot).map(([x,z])=>[(x-a[0])*u[0]+(z-a[1])*u[1],Math.abs((x-a[0])*-u[1]+(z-a[1])*u[0])]).filter(q=>q[1]<.75);
      if(on.length>1)cover.push([Math.min(...on.map(q=>q[0])),Math.max(...on.map(q=>q[0]))]);
    }
    cover.sort((p,q)=>p[0]-q[0]);
    let at=0;
    for(const [s,e] of [...cover,[l,l]]){
      if(s-at>.25)out.push([[a[0]+u[0]*at,a[1]+u[1]*at],[a[0]+u[0]*Math.min(s,l),a[1]+u[1]*Math.min(s,l)]]);
      at=Math.max(at,e);
    }
  }
  return out;
}

// A wall with a gate in it and nothing at either end encloses nothing. Pieces
// that streets and older plots have cut off from every house and every other
// wall are not built, nor short stubs that reach out from a house and stop.
function joined(walls,solids){
  const id=walls.map((_,i)=>i),find=i=>id[i]===i?i:id[i]=find(id[i]),loose=[],sum=new Map();
  const far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const held=([x,z])=>solids.some(o=>{const s=Math.sin(o.yaw??0),c=Math.cos(o.yaw??0);
    return Math.hypot(Math.max(0,Math.abs((x-o.x)*c-(z-o.z)*s)-o.w),Math.max(0,Math.abs((x-o.x)*s+(z-o.z)*c)-o.d))<1.3});
  walls.forEach((w,i)=>w.forEach(p=>{
    let met=false;
    walls.forEach((v,j)=>{if(j!==i&&v.some(q=>far(p,q)<.7)){id[find(i)]=find(j);met=true}});
    if(!met&&!held(p))loose.push(i);
  }));
  walls.forEach((w,i)=>{const r=find(i),g=sum.get(r)??{length:0,free:0};g.length+=far(...w);sum.set(r,g)});
  for(const i of loose)sum.get(find(i)).free++;
  return walls.filter((_,i)=>{const g=sum.get(find(i));return !g.free||g.length>(g.free>1?30:20)});
}

// A tall wall that stops in the open looks cut off. Where a run of yard walls
// has an end more than a lane's width from any other wall or house, a short run
// is only a garden boundary, a low wall one can see over, and of a longer one
// the last piece is. Nothing is moved, so every path and plot stays as it is.
/** Is this piece of a block's walls low? */
export const lowWall=(block,wall)=>!!block.low||!!block.lowWalls?.includes(block.walls.indexOf(wall));
const LANE=3.6,RUN=45;
function lowerLoose(blocks,solids){
  const G=48,pad=LANE+.5,cells=new Map(),none=[],put=(a,c,u,v,near)=>{
    for(let i=Math.floor((a-pad)/G);i<=Math.floor((u+pad)/G);i++)for(let j=Math.floor((c-pad)/G);j<=Math.floor((v+pad)/G);j++){const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(near)}
  };
  for(const b of blocks)for(const w of b.walls??[]){
    const [[a,c],[u,v]]=w,p=u-a,q=v-c,l=p*p+q*q||1;
    put(Math.min(a,u),Math.min(c,v),Math.max(a,u),Math.max(c,v),(x,z,run)=>{if(run.includes(w))return 9;const t=Math.max(0,Math.min(1,((x-a)*p+(z-c)*q)/l));return Math.hypot(a+t*p-x,c+t*q-z)});
  }
  for(const o of solids){
    const r=Math.hypot(o.w,o.d),s=Math.sin(o.yaw??0),c=Math.cos(o.yaw??0);
    put(o.x-r,o.z-r,o.x+r,o.z+r,(x,z)=>Math.hypot(Math.max(0,Math.abs((x-o.x)*c-(z-o.z)*s)-o.w),Math.max(0,Math.abs((x-o.x)*s+(z-o.z)*c)-o.d)));
  }
  const size=([p,q])=>Math.hypot(q[0]-p[0],q[1]-p[1]),meet=(v,p)=>v.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.7);
  for(const b of blocks)if(!b.low&&b.walls?.length){
    const left=new Set(b.walls);
    for(const first of b.walls)if(left.delete(first)){
      const run=[first];
      for(const w of run)for(const v of left)if(w.some(p=>meet(v,p))){left.delete(v);run.push(v)}
      const loose=run.filter(w=>w.some(p=>!run.some(v=>v!==w&&meet(v,p))&&!(cells.get(Math.floor(p[0]/G)+','+Math.floor(p[1]/G))??none).some(near=>near(...p,run)<LANE)));
      if(!loose.length)continue;
      const short=run.reduce((s,w)=>s+size(w),0)<RUN;
      for(const w of short?run:loose)if(short||size(w)<RUN/2)(b.lowWalls??=[]).push(b.walls.indexOf(w));
    }
  }
}

// Stop a yard wall wherever something older stands or a path comes through.
// A yard wall never runs across the front of a larger house: it ends beside it
// and turns in to its corner.
function besideGrand(walls,grand){
  for(const g of grand){
    const s=Math.sin(g.yaw),c=Math.cos(g.yaw),local=([x,z])=>[(x-g.x)*c-(z-g.z)*s,(x-g.x)*s+(z-g.z)*c],world=(u,v)=>[g.x+u*c+v*s,g.z-u*s+v*c];
    walls=walls.flatMap(w=>{
      const [a,b]=w.map(local),k=g.w+.1;
      if(Math.min(a[1],b[1])<g.d-1||Math.min(a[0],b[0])>k||Math.max(a[0],b[0])< -k||Math.abs(b[0]-a[0])<.01)return [w];
      const out=[],at=u=>a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
      for(const e of [-1,1]){
        const far=e*a[0]>e*b[0]?a:b;if(e*far[0]<=k+.3)continue;
        const v=at(e*k);out.push([world(...far),world(e*k,v)]);
        if(v>g.d+.3)out.push([world(e*k,v),world(e*k,g.d-.3)]);
      }
      return out;
    });
  }
  return walls;
}
function open([a,b],near){
  if(!near.length)return [[a,b]];
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/.5)),at=i=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],out=[];
  let from=null;
  for(let i=0;i<=n;i++){
    const [x,z]=at(i),free=!near.some(o=>{
      const c=Math.cos(o.yaw),s=Math.sin(o.yaw),u=x-o.x,v=z-o.z;
      return Math.abs(u*c-v*s)<o.w+.3&&Math.abs(u*s+v*c)<o.d+.3;
    });
    if(free&&from===null)from=i;
    if((!free||i===n)&&from!==null){const to=free?i:i-1;if((to-from)*l/n>.6)out.push([at(from),at(to)]);from=null}
  }
  return out;
}

// Give each open block a purpose. Pack animals wait near the gates. Small
// markets lie on the through roads, away from the Agora and each other. The
// rest are squares with a fountain, and here and there a walled orchard.
const SANCTUARY=[228,433];
function assign(squares){
  const left=new Set(squares.filter(s=>!s.use)),gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const s of squares)s.centre=grain(s.polygon).centre;
  for(const g of HISTORIC_GATES.filter(g=>g.major)){
    const at=THEMISTOCLEAN_WALL_RING[g.idx],s=[...left].filter(s=>grain(s.polygon).short>14).sort((a,b)=>gap(a.centre,at)-gap(b.centre,at))[0];
    if(s&&gap(s.centre,at)<330){s.use='stable';left.delete(s)}
  }
  const near=s=>gap(s.centre,SANCTUARY),holy=squares.filter(s=>s.use==='precinct').sort((a,b)=>near(a)-near(b));
  if(holy.length){
    holy[0].stele=true;
    const court=[...left].filter(s=>grain(s.polygon).short>15).sort((a,b)=>near(a)-near(b))[0];
    if(court){court.use='palaistra';left.delete(court)}
  }
  const road=c=>Math.min(...ANCIENT_ROADS.filter(r=>r.style!=='lane').flatMap(r=>r.pts.slice(1).map((b,i)=>{
    const a=r.pts[i],u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((c[0]-a[0])*u+(c[1]-a[1])*v)/(u*u+v*v)));
    return gap(c,[a[0]+t*u,a[1]+t*v]);
  })));
  const markets=[[-350,-420]];
  for(const s of [...left].sort((a,b)=>road(a.centre)-road(b.centre))){
    if(markets.length>9)break;
    if(markets.some((m,i)=>gap(m,s.centre)<(i?200:240)))continue;
    s.use='market';markets.push(s.centre);left.delete(s);
  }
  // Water and seats on the flattest, trees and beds where it slopes.
  const rest=[...left].sort((a,b)=>slope(a.polygon)-slope(b.polygon)),wells=Math.ceil(rest.length*.6);
  rest.forEach((s,i)=>{s.use=i<wells?'well':(i-wells)%2?'garden':'orchard'});
}
// Turn a house plot into a well house or a shrine wherever the last one is
// too far to walk. The front stays on the street.
// The places the writers name but nobody has found take a street front near
// the spot the sources suggest, and the houses there make way.
function placeSites(lots,blocks){
  const byId=new Map(blocks.map(b=>[b.id,b])),out=lostSites.filter(s=>s.at).map(s=>({...s,x:s.at[0],z:s.at[1],yaw:s.at[2]}));
  for(const s of lostSites.filter(s=>!s.at)){
    const by=s.beside&&out.find(o=>o.id===s.beside),near=s.near??[by.x,by.z];
    let best=null;
    for(const l of lots){
      const away=Math.hypot(l.x-near[0],l.z-near[1]);
      if(l.civic||away>s.reach||best&&away-9>best.cost)continue;
      const block=byId.get(l.block),n=[Math.sin(l.yaw),Math.cos(l.yaw)];
      if(!block||block.open)continue;
      for(let shift=-9;shift<=9;shift+=1.5){
        const back=l.d-s.d,o={x:l.x+n[0]*back+n[1]*shift,z:l.z+n[1]*back-n[0]*shift,yaw:l.yaw,w:s.w,d:s.d};
        const cost=Math.hypot(o.x-near[0],o.z-near[1]);
        if(best&&cost>=best.cost)continue;
        if(!corners(o).every(q=>contains(block.polygon,q)||edgeDistance(block.polygon,q)<.12))continue;
        const room={...o,w:o.w+.7,d:o.d+1.2};
        if(anchors.some(a=>overlap(room,a))||out.some(a=>overlap(room,a)))continue;
        const gone=lots.filter(q=>q.block===l.block&&overlap(q,{...o,w:o.w+.1}));
        if(gone.some(q=>q.civic))continue;
        const total=cost+4*gone.length;
        if(!best||total<best.cost)best={cost:total,gone,o:{...o,street:l.street,busy:l.busy,block:l.block,quarter:l.quarter}};
      }
    }
    if(!best)continue;
    for(const q of best.gone)lots.splice(lots.indexOf(q),1);
    out.push({...s,...best.o});
  }
  return out;
}
function serve(lots,arch,W,L,reach,min){
  const have=lots.filter(l=>l.arch===arch);
  for(const l of [...lots].sort((a,b)=>b.busy-a.busy)){
    if(l.civic||l.w<min[0]||l.d<min[1]||have.some(o=>Math.hypot(o.x-l.x,o.z-l.z)<reach))continue;
    const w=Math.min(l.w,W*.54),d=Math.min(l.d,L*.54),k=l.d-d;
    Object.assign(l,{arch,x:l.x+Math.sin(l.yaw)*k,z:l.z+Math.cos(l.yaw)*k,w,d,sx:2*w/W,sz:2*d/L,civic:true});
    have.push(l);
  }
}

// Excavated buildings keep their places. Houses are fitted round them.
function planBox(p){
  const xs=p.outline.map(v=>v[0]),zs=p.outline.map(v=>v[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
  const [x,z]=quarterPoint(p,(a+b)/2,(c+d)/2);
  return {x,z,yaw:p.rotY,w:(b-a)/2+.45,d:(d-c)/2+.45};
}
export const anchors=quarterPlans.map(planBox).concat(fixed.map(([x,z,yaw,w,d])=>({x,z,yaw,w,d,...!standing.some(s=>s.x===x&&s.z===z)&&{bare:true}})),lostSites.filter(s=>s.at).map(s=>({x:s.at[0],z:s.at[1],yaw:s.at[2],w:s.w+1,d:s.d+1})),attested.flatMap(({pts,width})=>pts.slice(1).map(([u,v],i)=>{
  // The traced outline may cut a corner of a registered street.
  const [x,z]=pts[i],l=Math.hypot(u-x,v-z);
  return {x:(x+u)/2,z:(z+v)/2,yaw:-Math.atan2(v-z,u-x),w:l/2,d:width/2+.12,street:true};
})));

// Quarters between the named roads, the streams and the city wall.
const all=outlines.map(q=>({...q,name:q.id,seed:q.id+'-1'}));

// `?plan=old` shows the scattered houses for comparison.
export const oldPlan=typeof location!=='undefined'?new URLSearchParams(location.search).get('plan')==='old'
  :typeof process!=='undefined'&&process.env.ATHENS_PLAN==='old';
export const quarters=oldPlan?[]:all;

/** The plan as read back from its baked form. */
export const revivePlan=plan=>({...plan,squares:plan.blocks.filter(b=>b.open),quarters});
// What tools/bake-city.mjs worked out from the same sources: this plan, and the
// ground levelled for it (world/city-grading.js).
export const ready=await baked('city');
if(ready)ready.ground.words=ready.words;
let cached=ready&&revivePlan(ready.plan);
export function cityPlan(){
  if(cached)return cached;
  const streets=[],blocks=[],lots=[],squares=[];
  // Known streets first. Their bends become separate straight stretches.
  const known=quarters.length?attested.flatMap(({pts,...r})=>pts.slice(1).map((p,i)=>
    ({...r,level:0,quarter:'attested',id:`${r.id}${i?'.'+(i+1):''}`,pts:[pts[i],p]}))):[];
  streets.push(...known);
  for(const q of quarters){
    const rng=new RNG('city-plan/'+q.seed),cut=subdivide(q,rng);
    const own=cut.streets.map((s,i)=>({...s,id:`${q.id}-${i+1}`,quarter:q.id}));
    streets.push(...own);
    const edge={id:q.id+'-edge',width:5};
    const streetOf=(a,b)=>{
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let best=edge,near=1.5;
      for(const s of known){
        // A quarter that borders a known street fronts onto it.
        const [p,r]=s.pts,l=Math.hypot(r[0]-p[0],r[1]-p[1]),k=Math.abs(cross(p,r,m))/l;
        const t=((m[0]-p[0])*(r[0]-p[0])+(m[1]-p[1])*(r[1]-p[1]))/l;
        if(k<s.width/2+3&&t>-1&&t<l+1)return edge;
      }
      for(const s of own){
        const [p,r]=s.pts,l=Math.hypot(r[0]-p[0],r[1]-p[1]),k=Math.abs(cross(p,r,m))/l;
        const t=((m[0]-p[0])*(r[0]-p[0])+(m[1]-p[1])*(r[1]-p[1]))/l;
        if(k<near&&t>-1&&t<l+1){near=k;best=s}
      }
      return best;
    };
    // About one open block to every sixteen, well apart.
    const greens=new Set();
    // The sanctuary of Kodros, Neleus and Basile (IG I3 84) and the wrestling
    // school of Taureas, said to be opposite it. The spot is known to within a few hundred
    // metres at best; see docs/coordination/AMENITIES80-evidence.md.
    const away=b=>{const c=grain(b).centre;return Math.hypot(c[0]-SANCTUARY[0],c[1]-SANCTUARY[1])};
    for(const b of cut.blocks)if(away(b)<46){greens.add(b);b.purpose='precinct'}
    for(let n=Math.round(Math.abs(area(q.polygon))/24000);n>0;n--){
      let best=null,far=30;
      for(const b of cut.blocks){
        const g=grain(b),size=Math.abs(area(b));
        if(size<600||size>1900||size<g.long*g.short*.7||greens.has(b))continue;
        // Squares go on level ground. Houses take the hillsides.
        if((b.slope??=slope(b))>.10)continue;
        const d=Math.min(edgeDistance(q.polygon,g.centre)*2.5,...[...greens].map(o=>{const c=grain(o).centre;return Math.hypot(c[0]-g.centre[0],c[1]-g.centre[1])}))*(1-3*b.slope);
        if(d>far){far=d;best=b}
      }
      if(best)greens.add(best);
    }
    for(const raw of cut.blocks){
      const poly=inset(raw,(a,b)=>{const s=streetOf(a,b);return s===edge?1.2:s.width/2});
      if(!poly)continue;
      const block={id:`${q.id}-b${blocks.length+1}`,quarter:q.id,polygon:poly,open:greens.has(raw),...raw.purpose&&{use:raw.purpose}};
      blocks.push(block);
      if(block.open){squares.push(block);continue}
      const m=grain(poly),near=anchors.filter(o=>Math.hypot(o.x-m.centre[0],o.z-m.centre[1])<Math.hypot(m.long,m.short)/2+Math.hypot(o.w,o.d)+1);
      const housed=build(poly,(a,b)=>{
        // Look up the street from the uncut edge on the far side of the kerb.
        const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],ccw=area(poly)>0?1:-1,l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const n=[(b[1]-a[1])/l*ccw,-(b[0]-a[0])/l*ccw];
        for(const s of own){
          const [p,r]=s.pts,len=Math.hypot(r[0]-p[0],r[1]-p[1]);
          const c=[m[0]+n[0]*s.width/2,m[1]+n[1]*s.width/2];
          if(Math.abs(cross(p,r,c))/len<.7)return s;
        }
        return edge;
      },rng,lot=>{
        // Eaves, sills and steps reach past the plot, most of all in front.
        const reach={...lot,w:lot.w+.7,d:lot.d+1.6};
        // Nor may a front stand in a side street that opens beside it.
        const f=[-1,0,1].map(t=>[lot.x+Math.sin(lot.yaw)*lot.d+Math.cos(lot.yaw)*lot.w*t,lot.z+Math.cos(lot.yaw)*lot.d-Math.sin(lot.yaw)*lot.w*t]);
        if(own.some(({pts:[a,b],width})=>{
          const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
          return f.some(p=>{const s=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l;return s>0&&s<l&&Math.abs(cross(a,b,p))/l<width/2-.3});
        }))return true;
        return near.some(o=>overlap(reach,o));
      });
      block.near=near;
      for(const lot of housed)lots.push({...lot,block:block.id,quarter:q.id,id:`${q.id}-${lots.length+1}`});
    }
  }
  assign(squares);
  // A fountain house closes the upper end of each square, facing down it.
  for(const sq of squares.filter(s=>s.use==='well'||s.use==='market')){
    const g=grain(sq.polygon),up=g.u[1]<0?g.u:[-g.u[0],-g.u[1]];
    // Older streets, stalls and graves keep their ground here too.
    const fountain=[[up,5.2],[[-up[0],-up[1]],5.2],[up,8],[[-up[0],-up[1]],8]].map(([w,back])=>{
      const r=g.long/2-back;
      return {x:g.centre[0]+w[0]*r,z:g.centre[1]+w[1]*r,yaw:Math.atan2(-w[0],-w[1]),w:4.2,d:4.3};
    }).find(o=>!streets.some(s=>overlap(carriageway(s),{...o,w:o.w+.6,d:o.d+.6}))&&!lots.some(l=>overlap(l,o))&&!anchors.some(a=>overlap(a,{...o,w:4.7,d:4.9})));
    if(!fountain)continue;
    lots.push({...fountain,arch:11,sx:1,sz:1,street:'square',busy:true,civic:true,
      block:sq.id,quarter:sq.quarter,id:sq.id+'-fountain'});
  }
  // Where outlines of two blocks meet at a sharp corner, a plot can reach into
  // the next street. The street comes first.
  const ways=streets.map(s=>carriageway(s,.3));
  for(let i=lots.length-1;i>=0;i--)if(ways.some(w=>Math.hypot(w.x-lots[i].x,w.z-lots[i].z)<w.w+14&&overlap(w,lots[i],.12)))lots.splice(i,1);
  // No house stands alone on the far edge of a quarter, out of reach of a street.
  const lines=streets.concat(ANCIENT_ROADS).flatMap(s=>s.pts.slice(1).map((b,i)=>[s.pts[i],b,s.width/2]));
  const reach=(p)=>{
    let least=Infinity;
    for(const [a,b,half] of lines){
      const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v)));
      const m=p[0]-a[0]-t*u,n=p[1]-a[1]-t*v,d=Math.sqrt(m*m+n*n)-half;
      if(d<least)least=d;
    }
    return least;
  };
  for(let i=lots.length-1;i>=0;i--){const l=lots[i];if(l.street!=='square'&&reach([l.x+Math.sin(l.yaw)*l.d,l.z+Math.cos(l.yaw)*l.d])>34)lots.splice(i,1)}
  const sites=quarters.length?placeSites(lots,blocks):[];
  serve(lots,11,8.4,8.6,135,[3.9,4]);
  serve(lots,10,9.6,10.4,185,[4.4,4.8]);
  // The larger houses take the ground of the small ones that stood there. They
  // go last of all, so that every other house keeps its name and its place.
  const grand=[];
  for(const g of grandBoxes){
    const gone=lots.filter(l=>overlap(l,g,.3));if(!gone.length)continue;
    for(const l of gone)lots.splice(lots.indexOf(l),1);
    grand.push({...g,block:gone[0].block});
  }
  const housed=new Map();
  for(const l of lots.concat(sites.filter(s=>s.block),grand)){if(!housed.has(l.block))housed.set(l.block,[]);housed.get(l.block).push(l)}
  // Wagons wait for the gate against the first houses, not in their yard walls.
  const waiting=HISTORIC_GATES.filter(g=>g.major).flatMap(g=>gateCarts(g.id,...THEMISTOCLEAN_WALL_RING[g.idx]))
    .map(({x,z,rotY})=>({x:x+Math.sin(rotY),z:z+Math.cos(rotY),yaw:rotY,w:1.8,d:3.1}));
  const lanes=streets.map(s=>[carriageway(s),s]);
  const nearWays=([p,q])=>{
    const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,r=Math.hypot(q[0]-p[0],q[1]-p[1])/2+3;
    // `open` keeps .3 m clear, so begin well inside the kerb the wall follows.
    return lanes.filter(([w])=>Math.hypot(w.x-x,w.z-z)<w.w+r).map(([,s])=>carriageway(s,.75));
  };
  for(const {near,...b} of blocks.splice(0)){
    if(!b.open)b.walls=joined(besideGrand(frontage(b.polygon,housed.get(b.id)??[]),grand.filter(g=>g.block===b.id)).flatMap(w=>open(w,[...near,...nearWays(w),...waiting])),[...(housed.get(b.id)??[]),...near.filter(o=>!o.street&&!o.bare)]);
    else if(['orchard','garden','precinct','palaistra'].includes(b.use)){
      // A garden wall with one gate, in the middle of the longest side.
      const walls=frontage(b.polygon,[]),size=([p,q])=>Math.hypot(q[0]-p[0],q[1]-p[1]),long=walls.reduce((p,q)=>size(q)>size(p)?q:p);
      b.low=b.use==='garden';
      b.walls=walls.flatMap(w=>{
        if(w!==long)return [w];
        const [p,q]=w,t=1.1/size(w),at=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
        return [[p,at(.5-t)],[at(.5+t),q]];
      });
    }
    blocks.push(b);
  }
  lowerLoose(blocks,[...lots,...sites,...grand]);
  return cached={streets,blocks,lots,sites,squares:blocks.filter(b=>b.open),quarters};
}

const bounds=quarters.map(({polygon:p})=>[Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[1]))]);
// True inside a replanned quarter, widened by `pad`.
export function inQuarter(x,z,pad=0){
  return quarters.some((q,i)=>{
    const [a,b,c,d]=bounds[i];
    if(x<a-pad||x>b+pad||z<c-pad||z>d+pad)return false;
    return contains(q.polygon,[x,z])||pad>0&&edgeDistance(q.polygon,[x,z])<pad;
  });
}
