// The finished floors of houses, from wall to wall.
//
// One FloorWork gathers all floors of a house: smooth lime with a coloured
// line, pebble pavings, and dining rooms with their raised border for the
// couches, a picture in the middle, borders about it, plain pebbles up to the
// foot of the platform and a panel in the doorway. What comes out is one mesh
// of mortar and one mesh for each kind of pebble work.
//
// Evidence for the make-up: Olynthos (Robinson and Graham, Olynthus VIII, 1938):
// raised cement borders, mostly yellow or red, two to six centimetres high,
// pebble mosaics sunk within, sometimes one in the doorway or the anteroom;
// cement floors; cobbled courts. Which room of ours had which: conjectural.
//
// Plan metres, x to the right, z towards the viewer. A room is a polygon of
// the faces of its walls; edge i runs from corner i to corner i+1, clockwise.
import {BufferGeometry,Color,Float32BufferAttribute,Mesh,ShapeUtils,Vector2} from 'three';
import {mortarFloorMaterial} from '../materials/mortar.js';
import {layPieces} from './pebble-floor.js';
import {pebbleBands,pebblePanels,pebbleSizes} from '../data/pebbles/index.js';

export const paints={yellow:0xc4923f,red:0x98402e,cream:0xd2c3a2,dark:0x3a3f45,lime:0xcdb79a,sand:0xc0a583,rose:0xb58a72,foot:0x7c3326};
export const box=(l,n,r,s)=>[[l,n],[r,n],[r,s],[l,s]];
const area=p=>p.reduce((t,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return t+x*v-u*z},0)/2;
export const clockwise=p=>area(p)<0?[...p].reverse():p;
// Along an edge, and into the room.
const edgeOf=(p,i)=>{const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {a,b,l,e,n:[-e[1],e[0]]}};
// Every edge moved inwards by its own depth.
export function inset(p,depth){
  const d=i=>Array.isArray(depth)?depth[i]:depth,k=p.length;
  return p.map((q,i)=>{
    const f=edgeOf(p,(i+k-1)%k),g=edgeOf(p,i),df=d((i+k-1)%k),dg=d(i),c=f.e[0]*g.e[1]-f.e[1]*g.e[0];
    if(Math.abs(c)<.02)return [q[0]+g.n[0]*dg,q[1]+g.n[1]*dg];
    // q + x with x.nf = df and x.ng = dg.
    return [q[0]+(df*g.n[1]-dg*f.n[1])/c,q[1]+(dg*f.n[0]-df*g.n[0])/c];
  });
}
// Keep the side of a line where (x-a).n >= 0.
export function halfPlane(poly,a,n){
  const out=[],s=q=>(q[0]-a[0])*n[0]+(q[1]-a[1])*n[1];
  poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],u=s(p),v=s(q);if(u>=0)out.push(p);if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});
  return out.length>2&&Math.abs(area(out))>1e-6?out:[];
}
const clip=(p,[l,n,r,s])=>halfPlane(halfPlane(halfPlane(halfPlane(p,[l,n],[1,0]),[r,n],[-1,0]),[l,n],[0,1]),[l,s],[0,-1]);
export function inRoom(poly,x,z){let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}
  return hit}

const CELL=.7,tidy=(poly)=>poly.filter((p,i)=>{const q=poly[(i+1)%poly.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-5});
export class FloorWork{
  // y(x,z): the bed. Give a number for a level floor; a function is followed.
  constructor(y=0){this.level=typeof y==='number';this.y=this.level?()=>y:y;this.at=[];this.norm=[];this.rgb=[];this.coat=[];this.band=[];this.stones=new Map();this.sills=[]}
  up(x,z){if(this.level)return [0,1,0];const h=.15,a=(this.y(x+h,z)-this.y(x-h,z))/(2*h),b=(this.y(x,z+h)-this.y(x,z-h))/(2*h);
    if(!Number.isFinite(a+b)||Math.abs(a)+Math.abs(b)>.5)return [0,1,0];const l=Math.hypot(a,1,b);return [-a/l,1/l,-b/l]}
  put(p,n,c,k,w,b){this.at.push(...p);this.norm.push(...n);this.rgb.push(c.r,c.g,c.b);this.coat.push(k,w);this.band.push(...b??[0,0,0])}
  // `bounds`, a list of rectangles, cuts everything that is laid while it is set.
  triangles(poly,each){
    if(this.bounds){const all=this.bounds;this.bounds=null;for(const b of all)this.triangles(clip(clockwise(poly),b),each);this.bounds=all;return}
    poly=tidy(poly);if(poly.length<3)return;
    const lay=q=>{const v=q.map(p=>new Vector2(...p));for(const t of ShapeUtils.triangulateShape(v,[])){
      const [a,b,d]=t.map(i=>v[i]),s=(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x);if(Math.abs(s)<1e-8)continue;if(s>0)t.reverse();for(const i of t)each(v[i].x,v[i].y)}};
    if(this.level)return lay(poly);
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),l=Math.min(...xs),n=Math.min(...zs),nx=Math.ceil((Math.max(...xs)-l)/CELL),nz=Math.ceil((Math.max(...zs)-n)/CELL);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const q=tidy(clip(poly,[l+i*CELL,n+j*CELL,l+(i+1)*CELL,n+(j+1)*CELL]));if(q.length>2)lay(q)}
  }
  // A flat field of mortar or paint. band(x,z) gives the place in a painted border.
  flat(poly,{lift=0,colour=paints.lime,coat=1,rub=0,band}={}){
    const c=new Color(colour);this.triangles(poly,(x,z)=>this.put([x,this.y(x,z)+lift,z],this.up(x,z),c,coat,rub,band?.(x,z)));
  }
  // A moulding drawn along a line of points. profile: [out, up] from the top
  // of its back to its foot; `side` 1 puts it to the inner side of the run.
  run(line,profile,{lift=0,colour=paints.cream,coat=2,rub=.05,closed=false,caps=false}={}){
    if(line.length<2)return;
    let pts=line;
    if(!this.level){pts=[];line.forEach((p,i)=>{pts.push(p);const q=closed?line[(i+1)%line.length]:line[i+1];if(!q)return;const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(l/CELL);for(let k=1;k<n;k++)pts.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n])})}
    const N=pts.length,m=closed?N:N-1,E=Array.from({length:m},(_,i)=>edgeOf(pts,i));
    const mitre=k=>{const a=E[closed?(k+m-1)%m:Math.max(0,k-1)].n,b=E[closed?k%m:Math.min(m-1,k)].n,d=1+a[0]*b[0]+a[1]*b[1];return d<.2?b:[(a[0]+b[0])/d,(a[1]+b[1])/d]};
    const seg=profile.slice(1).map((q,i)=>{const p=profile[i],o=q[0]-p[0],h=q[1]-p[1],l=Math.hypot(o,h)||1;return [-h/l,o/l]});
    // Rounded parts are smooth, arrises stay sharp.
    const nor=(i,j)=>{const a=seg[i],b=seg[j];if(!b||a[0]*b[0]+a[1]*b[1]<.70)return a;const l=Math.hypot(a[0]+b[0],a[1]+b[1]);return [(a[0]+b[0])/l,(a[1]+b[1])/l]};
    const cols=(Array.isArray(colour)?colour:[colour]).map(c=>new Color(c));
    const place=(k,q)=>{const p=pts[k%N],t=mitre(k);return [p[0]+t[0]*q[0],this.y(...p)+lift+q[1],p[1]+t[1]*q[0]]};
    const quad=(A,B,C,D,na,nb,c)=>{
      const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],w=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const f=[0,1,2].map(i=>x(u,v)[i]+x(v,w)[i]),s=f[0]*(na[0]+nb[0])+f[1]*(na[1]+nb[1])+f[2]*(na[2]+nb[2])>=0;
      for(const [p,n] of s?[[A,na],[B,na],[C,nb],[A,na],[C,nb],[D,nb]]:[[A,na],[C,nb],[B,na],[A,na],[D,nb],[C,nb]])this.put(p,n,c,coat,rub);
    };
    for(let k=0;k<m;k++)for(let i=0;i<seg.length;i++){
      const n=E[k].n,to=([o,h])=>[n[0]*o,h,n[1]*o];
      quad(place(k,profile[i]),place(k+1,profile[i]),place(k+1,profile[i+1]),place(k,profile[i+1]),to(nor(i,i-1)),to(nor(i,i+1)),cols[Math.min(i,cols.length-1)]);
    }
    if(caps&&!closed)for(const [k,s] of [[0,-1],[N-1,1]]){const e=E[Math.min(k,m-1)].e,n=[e[0]*s,0,e[1]*s],o=place(k,[profile[0][0],profile.at(-1)[1]]);
      for(let i=0;i<seg.length;i++)quad(o,o,place(k,profile[i]),place(k,profile[i+1]),n,n,cols[Math.min(i,cols.length-1)])}
  }
  // Pebble work. `from` in the file (metres) falls on `at` in the plan; turn: a
  // quarter turn or any angle, clockwise; stretch: plan metres to a metre of the file.
  pebbles(file,poly,{at=[0,0],from=[0,0],turn=0,stretch=[1,1],lift=.006,tile=false}={}){
    let s=this.stones.get(file);if(!s)this.stones.set(file,s={at:[],norm:[],uv:[],dir:[],tile});
    const c=Math.cos(turn),q=Math.sin(turn);
    this.triangles(poly,(x,z)=>{const dx=x-at[0],dz=z-at[1];s.at.push(x,this.y(x,z)+lift,z);s.norm.push(...this.up(x,z));
      s.uv.push((dx*c+dz*q)/stretch[0]+from[0],(dz*c-dx*q)/stretch[1]+from[1]);s.dir.push(c,q)});
  }
  // A whole design of its own size, its middle at `at`.
  picture(file,at,{turn=0,lift}={}){
    const [w,h]=pebbleSizes[file],c=Math.cos(turn),s=Math.sin(turn),p=(u,v)=>[at[0]+u*c-v*s,at[1]+u*s+v*c];
    this.pebbles(file,[p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2)],{at:p(-w/2,-h/2),turn,lift});
  }
  // A border from the sheets round the rectangle [l,n,r,s], growing outwards.
  // Units are stretched a little, so that none is cut. Returns the new rectangle.
  frame([l,n,r,s],band,{lift}={}){
    const [file,v,h,unit,cx,cy]=pebbleBands[band],L=l-h,T=n-h,R=r+h,B=s+h,q=Math.PI/2;
    const sides=[[[l,T],r-l],[[R,n],s-n],[[r,B],r-l],[[L,s],s-n]],corners=[[L,T],[R,T],[R,B],[L,B]];
    for(let k=0;k<4;k++){
      const turn=k*q,c=Math.round(Math.cos(turn)),z=Math.round(Math.sin(turn)),p=(o,a,b)=>[o[0]+a*c-b*z,o[1]+a*z+b*c],[o,len]=sides[k],units=Math.max(1,Math.round(len/unit));
      this.pebbles(file,[p(o,0,0),p(o,len,0),p(o,len,h),p(o,0,h)],{at:o,from:[0,v],turn,stretch:[len/(units*unit),1],lift,tile:true});
      const e=corners[k];this.pebbles(file,[p(e,0,0),p(e,h,0),p(e,h,h),p(e,0,h)],{at:e,from:[cx,cy],turn,lift,tile:true});
    }
    return [L,T,R,B];
  }
  // One door panel, fitted to an opening w wide and d deep. outward: the way
  // from which it is to be read.
  panel(name,at,w,d,outward=[0,1],{lift}={}){
    const [file,x,y,W,H]=pebblePanels[name],turn=Math.atan2(-outward[0],outward[1]),c=Math.cos(turn),s=Math.sin(turn),p=(u,v)=>[at[0]+u*c-v*s,at[1]+u*s+v*c];
    this.pebbles(file,[p(-w/2,-d/2),p(w/2,-d/2),p(w/2,d/2),p(-w/2,d/2)],{at:p(-w/2,-d/2),from:[x,y],turn,stretch:[w/W,d/H],lift});
  }
  // A carpet of repeating motifs. step: size of one motif in the file.
  carpet(file,[l,n,r,s],step,{lift}={}){
    const fit=(len,u)=>len/(Math.max(1,Math.round(len/u))*u);
    this.pebbles(file,box(l,n,r,s),{at:[l,n],stretch:[fit(r-l,step[0]),fit(s-n,step[1])],lift,tile:true});
  }
  // The rest of a polygon round a rectangle, in plain stones. Mortar in the
  // tone of the stones lies under them and shows until they have come.
  field(file,poly,hole,{lift=.006}={}){
    const bed={colour:file==='field-dark'?0x5d564e:file==='cobble'||file==='court'?0x9a917f:0xbfb49b,lift:lift-.004},lay=p=>{if(p.length){this.flat(p,bed);this.pebbles(file,p,{tile:true,lift})}};
    if(!hole)return lay(poly);
    const [l,n,r,s]=hole;this.flat(box(l,n,r,s),{...bed,colour:0x5d564e});
    lay(halfPlane(poly,[l,0],[-1,0]));lay(halfPlane(poly,[r,0],[1,0]));
    const mid=halfPlane(halfPlane(poly,[l,0],[1,0]),[r,0],[-1,0]);
    if(mid.length){lay(halfPlane(mid,[0,n],[0,-1]));lay(halfPlane(mid,[0,s],[0,1]))}
  }
  // Skirting along the walls, broken at the doors.
  skirting(poly,doors,{lift=()=>0,high=.085,colour=paints.foot}={}){
    const N=poly.length,cut=i=>doors.filter(d=>d.edge===i).map(d=>[d.s-d.w/2-.045,d.s+d.w/2+.045]).sort((a,b)=>a[0]-b[0]);
    const profile=[[-.004,high],[.007,high],[.0115,high-.006],[.0115,-.012]];
    for(let i=0;i<N;i++){
      const {a,e,l}=edgeOf(poly,i);let from=-.0115;const P=t=>[a[0]+e[0]*t,a[1]+e[1]*t];
      const spans=[];for(const [u,v] of cut(i)){spans.push([from,u]);from=v}spans.push([from,l+.0115]);
      for(const [u,v] of spans)if(v-u>.05)this.run([P(Math.max(u,0)),P(Math.min(v,l))],profile,{lift:lift(i),colour,rub:.16,caps:true});
    }
  }

  // A plain room: smooth lime, or pebbles, up to the walls, with one or two
  // coloured lines that follow them.
  plain({poly,doors=[],kind='lime',colour=paints.lime,line=paints.red,second,lift=.010,skirt=null,tile='court'}){
    poly=clockwise(poly);const lines=line!==null&&kind==='lime';
    const grown=inset(poly,-.015);
    if(kind==='lime'){
      const ring=(p,q,o)=>p.forEach((a,i)=>{const j=(i+1)%p.length;this.flat([a,p[j],q[j],q[i]],o)});
      if(lines){
        const w=second?[.16,.200,.215,.227]:[.16,.195],ps=w.map(d=>inset(poly,d));
        ring(grown,ps[0],{lift,colour});ring(ps[0],ps[1],{lift,colour:line,coat:2,rub:.30});
        if(second){ring(ps[1],ps[2],{lift,colour});ring(ps[2],ps[3],{lift,colour:second,coat:2,rub:.34})}
        this.flat(ps.at(-1),{lift,colour});
      }else this.flat(grown,{lift,colour});
    }else this.field(tile,grown,null,{lift});
    for(const d of doors){
      if(d.sill===false)continue;
      const {a,e,n}=edgeOf(poly,d.edge),t=d.t,p=(s,o)=>[a[0]+e[0]*s-n[0]*o,a[1]+e[1]*s-n[1]*o],m=p(d.s,t/2);
      // Two rooms share a door: its sill is laid once.
      if(this.sills.some(s=>Math.hypot(s[0]-m[0],s[1]-m[1])<.2))continue;this.sills.push(m);
      const q=[p(d.s-d.w/2,-.004),p(d.s+d.w/2,-.004),p(d.s+d.w/2,t+.004),p(d.s-d.w/2,t+.004)];
      if(d.panel){this.flat(clockwise(q),{lift:lift-.004,colour:paints.sand});this.panel(d.panel,p(d.s,t/2),d.w,t,[-n[0],-n[1]],{lift:lift+.001});this.ends(q,lift+.001)}
      else{this.flat(clockwise(q),{lift:lift+.004,colour:paints.sand});this.ends(q,lift+.004)}
    }
    if(skirt!==null)this.skirting(poly,doors,{lift:()=>lift,colour:skirt});
  }
  // The two open sides of a sill.
  ends(q,lift){for(const [a,b] of [[q[1],q[0]],[q[3],q[2]]])this.run([a,b],[[0,lift],[.003,lift-.002],[.003,-.03]],{colour:paints.sand,coat:1})}

  // A dining room. seats: depth of the platform along each wall, 0 for none;
  // picture: {file,at,turn}; rings: borders round it, from within; plain: the
  // field; edge: painted border on the platform; panel: at each door.
  dining({poly,doors=[],seats=1,high=.05,coat=paints.yellow,edge={pattern:3,ink:1},ringed=paints.cream,picture,carpet,rings=[],plain='field-dark',skirt=paints.foot,sill=true,only}){
    poly=clockwise(poly);const N=poly.length,D=poly.map((_,i)=>Array.isArray(seats)?seats[i]:seats),lift=.006;
    const at=k=>inset(poly,D.map(d=>d?d+k:d-.0)),F=at(0);
    const gaps=i=>doors.filter(d=>d.edge===i).map(d=>[d.s-d.w/2-.08,d.s+d.w/2+.08,d]).sort((a,b)=>a[0]-b[0]);
    // Top of the platform, in stripes along the lip: field, painted border, field.
    const bw=edge?.wide??.085,cuts=[null,-.060-bw,-.060,-.030],lines=cuts.map(k=>k===null?inset(poly,-.015):at(k));
    const chains=[];let chain=null;
    for(let i=0;i<N;i++){
      if(!D[i]){if(chain){chains.push(chain);chain=null}continue}
      const {a,e,n,l}=edgeOf(poly,i),j=(i+1)%N,on=(k,s)=>{const d=cuts[k]===null?-.015:D[i]+cuts[k];return [a[0]+e[0]*s+n[0]*d,a[1]+e[1]*s+n[1]*d]};
      const lip=s=>[a[0]+e[0]*s+n[0]*D[i],a[1]+e[1]*s+n[1]*D[i]],wall=s=>[a[0]+e[0]*s-n[0]*.02,a[1]+e[1]*s-n[1]*.02];
      const G=gaps(i),run=[];let from=null;for(const [u,v] of G){run.push([from,u]);from=v}run.push([from,null]);
      const along=q=>(q[0]-a[0])*e[0]+(q[1]-a[1])*e[1],mid=along(lines[1][i])+ (along(lines[1][j])-along(lines[1][i]))/2,len=(along(lines[1][j])-along(lines[1][i])+along(lines[2][j])-along(lines[2][i]))/2,units=Math.max(1,Math.round(len/bw/(edge?.unit??1)))*(edge?.unit??1);
      for(const [u,v] of run)for(let k=0;k<3;k++){
        const p=(m,s,c)=>s===null?lines[m][c]:on(m,s),q=[p(k,u,i),p(k,v,j),p(k+1,v,j),p(k+1,u,i)];
        const deep=D[i]+cuts[1];
        this.flat(q,k===1&&edge?{lift:high,colour:coat,coat:2,rub:.05,band:(x,z)=>[((x-a[0])*e[0]+(z-a[1])*e[1]-mid)/len*units+units/2+64,((x-a[0])*n[0]+(z-a[1])*n[1]-deep)/bw,edge.pattern+10*(edge.ink??0)]}:{lift:high,colour:coat,coat:2,rub:.05});
      }
      // The lip runs on round the corners and turns into each doorway.
      if(!chain)chain=[F[i]];
      for(const [u,v] of G){chain.push(lip(u),wall(u));chains.push(chain);chain=[wall(v),lip(v)]}
      chain.push(F[j]);
    }
    if(chain){if(chains.length&&D[0]&&D[N-1]){const f=chains[0];chains[0]=[...chain,...f.slice(1)]}else{chain.closed=D.every(Boolean)&&!doors.some(d=>D[d.edge]);chains.push(chain.closed?Object.assign(chain.slice(0,-1),{closed:true}):chain)}}
    const lip=[[-.030,high],[-.030,high+.004],[-.012,high+.004],[-.0035,high],[0,high-.008],[0,high-.020],[.006,high-.024],[.006,-.004]];
    for(const c of chains)this.run(tidyLine(c),lip,{colour:[ringed,ringed,ringed,ringed,ringed,coat],closed:!!c.closed,rub:.06});
    // Stones: picture, borders, plain field, and the ways in through the gaps.
    let hole=null;
    if(picture){const [w,h]=pebbleSizes[picture.file],t=Math.abs(Math.sin(picture.turn??0))>.5,[a,b]=t?[h/2,w/2]:[w/2,h/2],[x,z]=picture.at;this.picture(picture.file,picture.at,{turn:picture.turn,lift});hole=[x-a,z-b,x+a,z+b]}
    if(carpet){this.carpet(carpet.file,carpet.rect,carpet.step,{lift});hole=carpet.rect}
    if(hole)for(const b of rings)hole=this.frame(hole,b,{lift});
    if(only!=='doors')this.field(plain,inset(poly,D.map(d=>d?d-.010:-.010)),hole,{lift});
    for(const d of doors){
      const {a,e,n}=edgeOf(poly,d.edge),p=(s,o)=>[a[0]+e[0]*s+n[0]*o,a[1]+e[1]*s+n[1]*o],deep=D[d.edge]?D[d.edge]-.010:-.010;
      let t=sill&&d.sill!==false?d.t:0;
      if(t){const m=p(d.s,-t/2);if(this.sills.some(s=>Math.hypot(s[0]-m[0],s[1]-m[1])<.2))t=0;else this.sills.push(m)}
      if(D[d.edge]){
        // The way in through the platform; `mat`: a panel lies in it.
        const u=d.s-d.w/2-.08,v=d.s+d.w/2+.08,strip=(o,q)=>this.field(plain,clockwise([p(u,o),p(v,o),p(v,q),p(u,q)]),null,{lift});
        if(d.mat){const wide=v-u,tall=Math.min(deep-.06,wide*.40),o=(deep-tall)/2;strip(-.010,o);strip(o+tall,deep);
          this.flat(clockwise([p(u,o),p(v,o),p(v,o+tall),p(u,o+tall)]),{lift:lift-.004,colour:paints.sand});this.panel(d.mat,p(d.s,o+tall/2),wide,tall,[-n[0],-n[1]],{lift})}
        else strip(-.010,deep);
      }
      if(t){const q=[p(d.s-d.w/2,-.008),p(d.s+d.w/2,-.008),p(d.s+d.w/2,-t-.004),p(d.s-d.w/2,-t-.004)];
        this.flat(clockwise(q),{lift:lift-.004,colour:paints.sand});this.ends(q,lift);
        if(d.panel)this.panel(d.panel,p(d.s,-t/2),d.w,t,[-n[0],-n[1]],{lift});else this.field(plain,clockwise(q),null,{lift})}
    }
    if(skirt!==null)this.skirting(poly,doors,{lift:i=>D[i]?high:lift,colour:skirt});
    return {hole,lips:F};
  }

  // A paved room without couches: passage, porch, anteroom. `edge`: a border
  // along the walls; the rest as in dining().
  paved({poly,doors=[],edge,margin=.05,plain='field-pale',...more}){
    if(!edge)return this.dining({poly,doors,plain,seats:0,...more});
    poly=clockwise(poly);const h=pebbleBands[edge][2],r=q=>[Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))];
    const [l,n,R,s]=r(poly),k=margin+h,inner=[l+k,n+k,R-k,s-k],outer=this.frame(inner,edge,{lift:.006});
    this.field(plain,poly,outer,{lift:.006});
    // The bed of the hole is laid by field(); what lies on it goes in its own rectangle.
    this.dining({poly:box(...inner),seats:0,plain,...more,skirt:null});
    this.dining({poly,doors,plain,seats:0,skirt:more.skirt,only:'doors'});
  }
  // The covered walk about a court: a border along the columns and one along the
  // walls. Where the open court meets a wall there is no walk. `parts`: the
  // rectangles that belong to it, if other rooms cut into it.
  walk({walls,open,parts=[walls],plain='field-pale',edge='wave-pale',inner=edge,margin=.05,lift=.006}){
    const far=2,touch=[0,1,2,3].map(i=>Math.abs(walls[i]-open[i])<.06),out=(r,i)=>r[i]+(touch[i]?(i<2?-far:far):0);
    const W=[0,1,2,3].map(i=>out(walls,i)),O=[0,1,2,3].map(i=>out(open,i)),h=pebbleBands[edge][2]+margin;
    this.bounds=parts;
    const hole=this.frame([O[0]-margin,O[1]-margin,O[2]+margin,O[3]+margin],inner,{lift}),rim=[W[0]+h,W[1]+h,W[2]-h,W[3]-h];
    const outer=this.frame(rim,edge,{lift});
    const strips=(poly,[l,n,r,s])=>{this.field(plain,box(poly[0],poly[1],l,poly[3]),null,{lift});this.field(plain,box(r,poly[1],poly[2],poly[3]),null,{lift});this.field(plain,box(l,poly[1],r,n),null,{lift});this.field(plain,box(l,s,r,poly[3]),null,{lift})};
    strips(rim,hole);strips(W,outer);strips([O[0]-margin,O[1]-margin,O[2]+margin,O[3]+margin],O);
    // Mortar beneath the borders themselves.
    const under=lift-.004,bed={colour:0xbfb49b,lift:under},ring=(a,b)=>{this.flat(box(a[0],a[1],b[0],a[3]),bed);this.flat(box(b[2],a[1],a[2],a[3]),bed);this.flat(box(b[0],a[1],b[2],b[1]),bed);this.flat(box(b[0],b[3],b[2],a[3]),bed)};
    ring(outer,rim);ring(hole,[O[0]-margin,O[1]-margin,O[2]+margin,O[3]+margin]);
    this.bounds=null;
  }

  meshes(name,{wet=0,polish=.8,indoor=0,under}={}){
    const out=[];
    if(this.at.length){
      const g=new BufferGeometry();
      for(const [k,a,n] of [['position',this.at,3],['normal',this.norm,3],['color',this.rgb,3],['coat',this.coat,2],['band',this.band,3]])g.setAttribute(k,new Float32BufferAttribute(a,n));
      const mesh=new Mesh(g,mortarFloorMaterial());
      mesh.name=name+':mortar floors';mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
      Object.assign(mesh.userData,{noMerge:true,walkable:true,walkableMaxLift:1.4,interpretation:'Make-up after Olynthos and Corinth; that this room had it is conjectural.'});
      out.push(mesh);
    }
    for(const [file,s] of this.stones){
      const g=new BufferGeometry();
      for(const [k,a,n] of [['position',s.at,3],['normal',s.norm,3],['pbAt',s.uv,2],['pbDir',s.dir,2]])g.setAttribute(k,new Float32BufferAttribute(a,n));
      out.push(layPieces({file,geometry:g,tile:s.tile,wet,polish,indoor,under,name:`${name}:pebbles:${file}`}));
    }
    return out;
  }
}
const tidyLine=c=>c.filter((p,i)=>!i||Math.hypot(p[0]-c[i-1][0],p[1]-c[i-1][1])>1e-4);

// The doors of a room, from the list of walls that the painters use:
// {a,b,half,openings:[[distance,width]]}.
export function doorsOf(poly,walls,panels=[]){
  poly=clockwise(poly);const out=[];
  for(const {a,b,half=.2,openings=[]} of walls){
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,(b[1]-a[1])/L];
    for(const [s,w] of openings){const m=[a[0]+d[0]*s,a[1]+d[1]*s];
      poly.forEach((_,edge)=>{const g=edgeOf(poly,edge);if(Math.abs(g.e[0]*d[0]+g.e[1]*d[1])<.97)return;
        const x=m[0]-g.a[0],z=m[1]-g.a[1],off=-(x*g.n[0]+z*g.n[1]),at=x*g.e[0]+z*g.e[1];
        if(off>-.05&&off<half+.12&&at>w/2-.05&&at<g.l-w/2+.05)out.push({edge,s:at,w:w,t:2*off});
      });
    }
  }
  out.sort((p,q)=>p.edge-q.edge||p.s-q.s);out.forEach((d,i)=>{if(panels[i])d.panel=panels[i]});
  return out;
}
// The faces of the walls about a point of a rectangular room.
export function roomAt([x,z],walls){
  const hit=[-1e3,-1e3,1e3,1e3];
  for(const {a,b,half=.2} of walls){
    if(Math.abs(a[0]-b[0])<.05){const l=Math.min(a[1],b[1])-.3,h=Math.max(a[1],b[1])+.3;if(z<l||z>h)continue;const q=(a[0]+b[0])/2;if(q<x)hit[0]=Math.max(hit[0],q+half);else hit[2]=Math.min(hit[2],q-half)}
    else if(Math.abs(a[1]-b[1])<.05){const l=Math.min(a[0],b[0])-.3,h=Math.max(a[0],b[0])+.3;if(x<l||x>h)continue;const q=(a[1]+b[1])/2;if(q<z)hit[1]=Math.max(hit[1],q+half);else hit[3]=Math.min(hit[3],q-half)}
  }
  return box(...hit);
}
