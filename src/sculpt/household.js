// The things people live with, for an eye half a metre away: kitchen, table,
// store and workroom. Each maker returns one Thing: metres, foot at y = 0,
// front towards +z. All of them share one material (materials/household-ware.js),
// so a furnished room is one mesh and one draw.
//
// Forms: B. Sparkes and L. Talcott, Black and Plain Pottery, Agora XII (1970):
// chytra, lopas and lid, brazier, bell oven, grill, mortar, strainer, amphora
// stand; M. Lang, Graffiti and Dipinti, Agora XXI (1976) and M. Lawall on the
// painted and scratched marks of wine jars; S. Rotroff, Agora XXXIII (2006) for
// how cooking pots blacken; D. M. Robinson, Olynthus VIII and X (1938, 1941):
// hopper mill, saddle quern, loomweights, bronze fittings of chests; G. M. A.
// Richter, Furniture (1966): folding stool, three-legged table; red-figure
// kitchen and women's scenes for basket, wool and spindle. Cited from general
// knowledge. Single sizes, colours, wear and contents are conjectural.
import {BufferAttribute,BufferGeometry,Color,Matrix4,Vector3} from 'three';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';
import {coarse,outline,lamp as lampForm,lampstand as standForm,klismos as chairForm,pawLeg,turnedLeg} from './wares.js';
import {STUFF} from '../materials/household-ware.js';

const tau=2*Math.PI,{sin,cos,abs,min,max,sqrt,PI,hypot}=Math;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mixed=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const hues=new Map(),hue=h=>{if(Array.isArray(h))return h;let c=hues.get(h);if(!c)hues.set(h,c=new Color(h).toArray());return c};
export const blend=(a,b,t)=>{a=hue(a);b=hue(b);return [0,1,2].map(i=>mixed(a[i],b[i],t))};
export function dice(seed){let a=seed*0x9e3779b9>>>0;return ()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const wave=(x,y,z)=>(sin(x*1.7+sin(y*2.3+1.1)*1.3)+sin(y*1.9+sin(z*2.1+.4)*1.2)+sin(z*1.6+sin(x*2.6+2.)*1.4))/3;

// Colours of Attic clays and what goes with them.
const C={kitchen:0x9a5a3a,plain:0xcf9a6c,red:0xbd6a40,buff:0xdcb98a,black:0x231b16,wood:0x9a7048,old:0x745236,pale:0xb98f5e,olivewood:0xa67a48,lava:0x55524f,marble:0xe6e0d3,
  bronze:0xa87a40,iron:0x4a4541,rush:0xb8985a,rushDark:0x8c6c36,linen:0xe6dcc4,string:0xb99a68,barley:0xcfae6c,flour:0xf0e6d0,crust:0xb98446,bone:0xe2d6b8,red2:0x8e2f22};

// The thinning runs in WebAssembly, ready a moment after the page asks for it. No
// await here: it would change the order in which the modules of the city run.
let thrifty=false;
export const thinning=MeshoptSimplifier.supported?MeshoptSimplifier.ready.then(()=>thrifty=true,()=>false):Promise.resolve(false);
export const canThin=()=>thrifty;
export class Thing{
  constructor(){this.p=[];this.n=[];this.o=[];this.t=[];this.l=[];this.i=[];this.m=new Matrix4();this.stack=[];this.grain=new Vector3();this.seed=0;this.parts=[]}
  // One run of corners and triangles that share nothing with the rest, and how
  // far its surface may be moved when it is thinned (0: not at all).
  part(corner,index,give){const e=this.m.elements;this.parts.push([corner,this.p.length/3,index,this.i.length,give*hypot(e[0],e[1],e[2])]);return this}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){
    this.stack.push(this.m.clone());const e=new Matrix4().makeRotationY(ry);if(rx)e.multiply(new Matrix4().makeRotationX(rx));if(rz)e.multiply(new Matrix4().makeRotationZ(rz));if(s!==1)e.scale(new Vector3(s,s,s));
    e.setPosition(x,y,z);this.m.multiply(e);return this}
  pop(){this.m=this.stack.pop();return this}
  next(){this.seed++;return [((this.seed*.618)%1)*3.1,((this.seed*.755)%1)*2.7,((this.seed*.569)%1)*2.9]}
  point(P,N,own,tint,stuff,soot=0,meal=0,wet=0){
    const e=this.m.elements,s=hypot(e[0],e[1],e[2]);
    this.p.push(e[0]*P[0]+e[4]*P[1]+e[8]*P[2]+e[12],e[1]*P[0]+e[5]*P[1]+e[9]*P[2]+e[13],e[2]*P[0]+e[6]*P[1]+e[10]*P[2]+e[14]);
    this.n.push((e[0]*N[0]+e[4]*N[1]+e[8]*N[2])/s,(e[1]*N[0]+e[5]*N[1]+e[9]*N[2])/s,(e[2]*N[0]+e[6]*N[1]+e[10]*N[2])/s);
    this.o.push(...own);this.t.push(tint[0],tint[1],tint[2]);this.l.push(stuff,soot,meal,wet);return this.p.length/3-1}
  // A sheet of nu by nv cells, f(u,v,i,j) giving points. Rows that repeat make
  // a crease. `around` closes it in u. dress(P,u,v,N) says colour and marks.
  sheet(nu,nv,f,{around=true,kind='clay',tint=C.red,dress,own,flip=false,scale=1,give=1}={}){
    const w=nu+1,h=nv+1,P=new Array(w*h),N=Array.from({length:w*h},()=>[0,0,0]),off=this.next(),stuff=STUFF[kind],base=hue(tint);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)P[j*w+i]=around&&i===nu?P[j*w]:f(i/nu,j/nv,i,j);
    const faces=[];
    const face=(a,b,c)=>{const A=P[a],B=P[b],D=P[c],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];
      let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;if(x*x+y*y+z*z<1e-19)return;if(flip){x=-x;y=-y;z=-z}for(const k of [a,b,c]){N[k][0]+=x;N[k][1]+=y;N[k][2]+=z}faces.push(flip?[a,c,b]:[a,b,c])};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;face(a,c,b);face(b,c,d)}
    if(around)for(let j=0;j<h;j++){const a=N[j*w],b=N[j*w+nu];for(let k=0;k<3;k++)a[k]=b[k]=a[k]+b[k];
      // A pole: every vertex of the row is the same point.
      const q=P[j*w],r=P[j*w+(nu>>1)];if(hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])<1e-7){const s=[0,0,0];for(let i=0;i<nu;i++)for(let k=0;k<3;k++)s[k]+=N[j*w+i][k];for(let i=0;i<w;i++)N[j*w+i]=s}}
    const first=this.p.length/3,run=this.i.length;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,q=P[k],m=N[k],l=hypot(...m)||1,n=[m[0]/l,m[1]/l,m[2]/l],d=dress?.(q,i/nu,j/nv,n)??{};
      const o=own?own(q,i/nu,j/nv):[q[0]*scale+off[0],q[1]*scale+off[1],q[2]*scale+off[2]];
      this.point(q,n,o,d.tint?hue(d.tint):base,d.kind?STUFF[d.kind]:stuff,d.soot??0,d.meal??0,d.wet??0)}
    for(const [a,b,c] of faces)this.i.push(first+a,first+b,first+c);return this.part(first,run,give)}
  // Thrown on the wheel by hand: wall inside and out, never quite round.
  turn(outer,{inner,sides,least=0,step=3,wobble=.006,lean=0,squash=1,lip=0,tilt=0,shape,...rest}={}){
    const rows=[],s=this.seed*1.7+outer.length;let mouth=1;
    const R=max(...outer.map(q=>q[0]));sides=max(least,sidesFor(R));
    const add=(list,k=1)=>{for(const run of outline(list,step+1))for(const q of thinned(run,k*max(.0004,min(.0012,R*.042))))rows.push(q)};
    add(outer);const out=rows.length;if(inner){add([outer.at(-1).slice(0,2),...inner],1.8)}
    const arc=[0];for(let j=1;j<rows.length;j++)arc.push(arc[j-1]+hypot(rows[j][0]-rows[j-1][0],rows[j][1]-rows[j-1][1]));mouth=arc[out-1]/arc.at(-1);
    const top=max(...rows.map(r=>r[1])),dress=rest.dress;
    const chips=Array.from({length:lip},(_,i)=>[(i*2.39+s)%tau,.045+.05*((i*.37+s)%1)]);
    return this.sheet(sides,rows.length-1,(u,_,i,j)=>{
      const [r0,y0]=rows[j],a=u*tau;let k=1+wobble*(sin(2*a+s)+.6*sin(3*a+2*s+y0*9)+.5*sin(5*a+s*3+y0*31)),y=y0+tilt*r0*sin(a+s);
      for(const [c,wide] of chips){const d=abs(((a-c+3*PI)%tau)-PI);if(d<wide+.09&&y0>top-.012)y-=.0035*(1-d/(wide+.09))}
      const P=[sin(a)*r0*k+lean*y,y,cos(a)*r0*k*squash];return shape?shape(P,a,y0/top,r0):P;
    },{give:max(.0007,R*(R<.06?.030:.022)),...rest,flip:true,dress:(P,u,_,n)=>{const a=u*tau,inside=n[0]*sin(a)+n[2]*cos(a)<-.05&&!!inner||P.inside;let d=dress?.(P,a,P[1]/top,inside,n)??{};
      if(P[1]>top-.007)for(const [c,wide] of chips)if(abs(((a-c+3*PI)%tau)-PI)<wide)d={...d,tint:rest.bare??C.red,kind:'clay'};return d}})}
  // A pulled, carved or twisted length.
  rod(points,radius,{sides,n=points.length*4,flat=1,cap=true,straight=false,fine=false,...rest}={}){
    const r=typeof radius==='function'?radius:()=>radius,big=max(r(0),r(.5),r(1));
    let line=points.length===2||straight?lerped(points,n):rounded(points,n);const bend=fine?.8:1;
    // Thin the path together with its swellings.
    line=thinned(line.map((q,i)=>[...q,r(i/(line.length-1))]),bend*max(.0004,min(.0014,big*.17))).map(q=>q.slice(0,3));sides=max(fine?6:4,min(14,Math.round(sidesFor(big)*.8)));
    const m=line.length,T=[],U=[];
    for(let i=0;i<m;i++){const a=line[max(0,i-1)],b=line[min(m-1,i+1)],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d)||1;T.push(d.map(v=>v/l))}
    let u=abs(T[0][1])>.8?[1,0,0]:[0,1,0];
    for(let i=0;i<m;i++){const t=T[i],k=u[0]*t[0]+u[1]*t[1]+u[2]*t[2];u=[u[0]-k*t[0],u[1]-k*t[1],u[2]-k*t[2]];const l=hypot(...u)||1;u=u.map(v=>v/l);U.push(u)}
    const arc=[0];for(let i=1;i<m;i++)arc.push(arc[i-1]+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1],line[i][2]-line[i-1][2]));
    const off=this.next(),e=cap?(big>.006?2:1):0,rows=m+2*e;
    return this.sheet(sides,rows-1,(q,_,i,j)=>{const k=clamp(j-e,0,m-1),c=line[k],t=T[k],a=U[k],b=[t[1]*a[2]-t[2]*a[1],t[2]*a[0]-t[0]*a[2],t[0]*a[1]-t[1]*a[0]],R=e&&(j<1||j>rows-2)?0:r(arc[k]/arc.at(-1)),x=cos(q*tau)*R*flat,y=sin(q*tau)*R;
      return [c[0]+a[0]*x+b[0]*y,c[1]+a[1]*x+b[1]*y,c[2]+a[2]*x+b[2]*y]},
    {give:fine?max(.0004,big*.09):max(.0012,big*.30),flip:true,...rest,own:rest.own??((P,q,v)=>{const j=Math.round(v*(rows-1)),k=clamp(j-e,0,m-1),R=e&&(j<1||j>rows-2)?0:r(arc[k]/arc.at(-1));return [cos(q*tau)*R+off[0],arc[k]+off[1],sin(q*tau)*R+off[2]]})})}
  // A sawn or hewn piece: flat faces that keep their own light right up to the
  // arris, and a narrow chamfer over which it turns. Forty-four triangles, and
  // never thinned: a board that loses its arris reads as a pole.
  // grain: the axis its fibres run along.
  block(x,y,z,w,h,d,{edge=.006,div=1,rough=0,grain='x',kind='wood',tint=C.wood,dress}={}){
    const H=[w/2,h/2,d/2],b=edge?min(edge,H[0]*.9,H[1]*.9,H[2]*.9):0,off=this.next(),base=hue(tint),first=this.p.length/3,run=this.i.length,long=max(...H);
    const cuts=H.map(q=>{const k=max(1,Math.round(div*q/long));return Array.from({length:k+1},(_,i)=>-q+b+(2*q-2*b)*i/k)}),at=[],L=[];
    for(let ax=0;ax<3;ax++)for(const s of [0,1]){
      const u=(ax+1)%3,v=(ax+2)%3,A=cuts[u],B=cuts[v],n=[0,0,0];n[ax]=s*2-1;const id=at[ax*2+s]=(i,j)=>o+j*A.length+i,o=this.p.length/3;
      for(const bv of B)for(const au of A){const P=[0,0,0];P[ax]=n[ax]*H[ax];P[u]=au;P[v]=bv;
        if(rough)P[ax]+=n[ax]*rough*wave(P[0]*23+off[0]*9,P[1]*27+off[1]*9,P[2]*25+off[2]*9);
        const g=grain==='x'?[P[1],P[0],P[2]]:grain==='z'?[P[0],P[2],P[1]]:P,D=dress?.(P,n,H)??{};
        this.point([P[0]+x,P[1]+y,P[2]+z],n,[g[0]+off[0],g[1]+off[1],g[2]+off[2]],D.tint?hue(D.tint):base,STUFF[D.kind??kind],D.soot??0,D.meal??0,D.wet??0);L.push(P)}
      const quad=(a,b,c,d)=>s?this.i.push(a,b,c,a,c,d):this.i.push(a,c,b,a,d,c);
      for(let j=0;j+1<B.length;j++)for(let i=0;i+1<A.length;i++)quad(id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1));
    }
    if(!b)return this.part(first,run,0);
    // The chamfers: along each edge, then one triangle at each corner.
    const out=(...k)=>{for(let q=2;q<k.length;q++){const A=L[k[0]-first],B=L[k[q-1]-first],D=L[k[q]-first],e=B.map((v,i)=>v-A[i]),f=D.map((v,i)=>v-A[i]);
      const o=(e[1]*f[2]-e[2]*f[1])*(A[0]/H[0])+(e[2]*f[0]-e[0]*f[2])*(A[1]/H[1])+(e[0]*f[1]-e[1]*f[0])*(A[2]/H[2]);o>0?this.i.push(k[0],k[q-1],k[q]):this.i.push(k[0],k[q],k[q-1])}};
    const spot=(ax,s,c)=>{const u=(ax+1)%3,v=(ax+2)%3;return at[ax*2+s](c[u],c[v])};
    for(let c=0;c<3;c++){const a=(c+1)%3,q=(c+2)%3;for(const s of [0,1])for(const r of [0,1])for(let i=0;i+1<cuts[c].length;i++){const e=[0,0,0];e[a]=s*(cuts[a].length-1);e[q]=r*(cuts[q].length-1);
      const f=[...e];e[c]=i;f[c]=i+1;out(spot(a,s,e),spot(a,s,f),spot(q,r,f),spot(q,r,e))}}
    for(const s of [0,1])for(const r of [0,1])for(const o of [0,1]){const c=[s*(cuts[0].length-1),r*(cuts[1].length-1),o*(cuts[2].length-1)];out(spot(0,s,c),spot(1,r,c),spot(2,o,c))}
    return this.part(first,run,0)}
  // Take in a form made by sculpt/wares.js.
  take(geometry,{kind='wood',tint=C.wood,dress,grain}={}){
    const from=this.p.length/3,run=this.i.length,p=geometry.attributes.position,n=geometry.attributes.normal,off=this.next(),x=geometry.index,seen=new Map(),base=hue(tint),k=x?x.count:p.count;
    for(let q=0;q<k;q++){const i=x?x.getX(q):q,P=[p.getX(i),p.getY(i),p.getZ(i)],N=[n.getX(i),n.getY(i),n.getZ(i)],key=[...P.map(v=>Math.round(v*2e4)),...N.map(v=>Math.round(v*12))].join();
      let at=seen.get(key);if(at===undefined){const D=dress?.(P,N)??{},g=grain==='x'?[P[1],P[0],P[2]]:P;at=this.point(P,N,[g[0]+off[0],g[1]+off[1],g[2]+off[2]],D.tint?hue(D.tint):base,STUFF[D.kind??kind],D.soot??0,D.meal??0,D.wet??0);seen.set(key,at)}this.i.push(at)}
    return this.part(from,run,.0036)}
  // Another finished Thing, set down here.
  set(thing,x=0,y=0,z=0,turn=0,s=1,rx=0,rz=0){
    this.push(x,y,z,turn,rx,rz,s);const e=this.m.elements,k=hypot(e[0],e[1],e[2]),first=this.p.length/3,run=this.i.length,{p,n}=thing;
    for(const [a,b,c,d,g] of thing.parts)this.parts.push([first+a,first+b,run+c,run+d,g*k]);
    for(let i=0;i<p.length;i+=3){const a=p[i],b=p[i+1],c=p[i+2],u=n[i],v=n[i+1],w=n[i+2];
      this.p.push(e[0]*a+e[4]*b+e[8]*c+e[12],e[1]*a+e[5]*b+e[9]*c+e[13],e[2]*a+e[6]*b+e[10]*c+e[14]);this.n.push((e[0]*u+e[4]*v+e[8]*w)/k,(e[1]*u+e[5]*v+e[9]*w)/k,(e[2]*u+e[6]*v+e[10]*w)/k)}
    for(const [to,from] of [[this.o,thing.o],[this.t,thing.t],[this.l,thing.l]])for(let i=0;i<from.length;i++)to.push(from[i]);
    for(let i=0;i<thing.i.length;i++)this.i.push(first+thing.i[i]);this.pop();return this}
  get triangles(){return this.i.length/3}
  // Leave out every corner whose loss moves the surface by less than `slack`
  // metres, or by less than the piece itself can bear, and does not turn its
  // light. Sawn timber and painted marks are left alone.
  spare(slack=.0012,turned=.004){
    if(!thrifty||this.i.length<300)return this;
    const old={p:this.p,n:this.n,o:this.o,t:this.t,l:this.l,i:this.i},parts=this.parts;this.p=[];this.n=[];this.o=[];this.t=[];this.l=[];this.i=[];this.parts=[];
    for(const [v0,v1,i0,i1,give] of parts){const n=v1-v0,first=this.p.length/3,run=this.i.length;let cut=old.i.slice(i0,i1);for(let q=0;q<cut.length;q++)cut[q]-=v0;
      if(give>0&&cut.length>=84){
        const a=new Float32Array(n*7);for(let k=0;k<n;k++){const i=v0+k;a[7*k]=old.n[3*i];a[7*k+1]=old.n[3*i+1];a[7*k+2]=old.n[3*i+2];a[7*k+3]=old.t[3*i+1];a[7*k+4]=old.l[4*i+1];a[7*k+5]=old.l[4*i+2];a[7*k+6]=old.l[4*i+3]}
        [cut]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(cut),new Float32Array(old.p.slice(3*v0,3*v1)),3,a,7,[turned,turned,turned,turned*2,turned*2,turned*2,turned*2],null,0,min(slack,give*2.6*max(1,slack/.0034)**2),['ErrorAbsolute']);
      }
      const to=new Int32Array(n).fill(-1);
      for(const c of cut){if(to[c]<0){const k=v0+c;to[c]=this.p.length/3;for(let q=0;q<3;q++){this.p.push(old.p[3*k+q]);this.n.push(old.n[3*k+q]);this.o.push(old.o[3*k+q]);this.t.push(old.t[3*k+q])}for(let q=0;q<4;q++)this.l.push(old.l[4*k+q])}this.i.push(to[c])}
      this.part(first,run,0);this.parts.at(-1)[4]=give}
    return this}
  geometry(){
    const g=new BufferGeometry(),count=this.p.length/3,n=new Int8Array(count*4),t=new Uint8Array(count*4),l=new Uint8Array(count*4);
    for(let i=0;i<count;i++){for(let k=0;k<3;k++){n[4*i+k]=Math.round(clamp(this.n[3*i+k],-1,1)*127);t[4*i+k]=Math.round(sqrt(clamp(this.t[3*i+k]))*255)}t[4*i+3]=255;l[4*i]=this.l[4*i];for(let k=1;k<4;k++)l[4*i+k]=Math.round(clamp(this.l[4*i+k])*255)}
    g.setAttribute('position',new BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new BufferAttribute(n,4,true));
    g.setAttribute('own',new BufferAttribute(new Float32Array(this.o),3));g.setAttribute('tint',new BufferAttribute(t,4,true));g.setAttribute('lot',new BufferAttribute(l,4,true));
    g.setIndex(new BufferAttribute(count>65535?new Uint32Array(this.i):new Uint16Array(this.i),1));return g}
}
// Only as many corners as the eye can find: a chord may leave the true curve by
// a millimetre on a large pot, less on a small one.
const SLACK=.0012,sidesFor=r=>max(6,min(44,Math.ceil(PI/Math.acos(1-min(.6,min(SLACK*(r<.03?.8:1),max(r<.02?.0009:.0006,r*.014))/max(r,.0008))))));
function thinned(line,slack){const keep=new Uint8Array(line.length);keep[0]=keep[line.length-1]=1;
  const go=(a,b)=>{let far=0,at=0;const A=line[a],D=line[b].map((v,i)=>v-A[i]),L=D.reduce((s,v)=>s+v*v,0)||1e-12;for(let i=a+1;i<b;i++){const P=line[i].map((v,q)=>v-A[q]),t=clamp(P.reduce((s,v,q)=>s+v*D[q],0)/L),d=Math.sqrt(P.reduce((s,v,q)=>s+(v-t*D[q])**2,0));if(d>far){far=d;at=i}}if(far>slack){keep[at]=1;go(a,at);go(at,b)}};
  if(line.length>2)go(0,line.length-1);return line.filter((_,i)=>keep[i])}
const lerped=(p,n)=>{if(p.length===2){const k=max(1,min(n,6));return Array.from({length:k+1},(_,i)=>p[0].map((v,q)=>mixed(v,p[1][q],i/k)))}return p};
function rounded(p,n){const out=[],m=p.length-1;for(let i=0;i<=n;i++){const t=min(i/n*m,m-1e-6),k=t|0,f=t-k,a=p[max(0,k-1)],b=p[k],c=p[k+1],d=p[min(m,k+2)];
  out.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*b[q]-a[q]-3*c[q]+d[q])*f*f*f)))}return out}

// ---------------------------------------------------------------- clay

// A handle pulled from a lump and pressed on: swelling where it joins.
const handle=(t,pts,r,o={})=>t.rod(pts,q=>r*(1+.75*abs(2*q-1)**6),{sides:8,n:14,fine:true,flat:.62,kind:'clay',tint:C.red,...o});
const flame=(h,front=0,reach=1)=>(P,a,y)=>clamp((1.14-y*1.05)*reach+.20*cos(a-front)+.10*sin(3*a+1));
// Round-bottomed cooking pot. Its underside is black for good; above, the
// fire has climbed higher on the side that faced it.
export function chytra({h=.21,fill,lid=false,used=1}={}){
  const t=new Thing(),r=h*.56,s=flame(h,.6,used);
  t.turn([[0,0],[r*.40,h*.015],[r*.80,h*.14],[r,h*.42],[r*.93,h*.63],[r*.70,h*.79],[r*.66,h*.84],[r*.74,h*.93],[r*.86,h,1],[r*.83,h*1.012,1]],
    {inner:[[r*.70,h*.93],[r*.60,h*.84],[r*.66,h*.78],[r*.88,h*.60],[r*.90,h*.42],[r*.6,h*.14],[0,h*.07]],sides:44,step:3,wobble:.008,lip:3,tint:C.kitchen,bare:0xa8633f,
      dress:(P,a,y,inside)=>({tint:inside?blend(C.kitchen,0x3b2418,.7):blend(C.kitchen,0xb06c46,smooth(.5,1,y)),soot:inside?.30*(1-y):s(P,a,y)})});
  for(const e of [-1,1])handle(t,[[e*r*.80,h*.965,0],[e*r*1.12,h*.99,0],[e*r*1.27,h*.86,0],[e*r*1.18,h*.70,0],[e*r*.93,h*.62,0]],h*.052,{tint:C.kitchen,dress:P=>({soot:s(P,P[0]>0?PI/2:-PI/2,P[1]/h)*.9})});
  if(fill)t.turn([[r*.68,h*.785],[r*.3,h*.803],[0,h*.80]],{sides:26,kind:'skin',tint:fill,wobble:0,step:3,scale:1}); // stew, level and glossy
  if(lid)t.set(cookLid(r*.82),0,h*.985,0,.4);
  return t}
export function cookLid(r=.11){const t=new Thing();
  return t.turn([[r*.97,0],[r*1.02,r*.05,1],[r*.95,r*.10],[r*.55,r*.27],[r*.20,r*.34,1],[r*.17,r*.42],[r*.25,r*.52],[r*.20,r*.60],[0,r*.62]],{sides:36,step:3,tint:C.kitchen,wobble:.007,dress:(P,a,y)=>({soot:clamp(.62-y*.8+.2*cos(a-1))})})}
// Wide shallow stewing pan with its lid.
export function lopas({r=.13,lid=true,fill}={}){const t=new Thing(),h=r*.62,s=flame(h,2.2,1.25);
  t.turn([[0,0],[r*.55,h*.03],[r*.90,h*.32],[r,h*.70],[r*.96,h*.82,1],[r*1.10,h*.97],[r*1.09,h,1],[r*1.01,h*.985,1]],{inner:[[r*.90,h*.82],[r*.92,h*.70],[r*.80,h*.36],[r*.5,h*.12],[0,h*.10]],sides:44,step:3,lip:2,tint:C.kitchen,dress:(P,a,y,i)=>({soot:i?.35:s(P,a,y)})});
  for(const e of [-1,1])handle(t,[[e*r*.88,h*.80,-r*.28],[e*r*1.22,h*1.16,-r*.18],[e*r*1.22,h*1.16,r*.18],[e*r*.88,h*.80,r*.28]],r*.075,{tint:C.kitchen,dress:()=>({soot:.42})});
  if(fill)t.turn([[r*.91,h*.70],[r*.5,h*.72],[0,h*.72]],{sides:26,kind:'skin',tint:fill,wobble:0});
  if(lid)t.set(cookLid(r*.95),0,h*.90,0,1);return t}
// Charcoal stove: a bowl with three lugs on a tall foot with a stoke-hole.
export function stove({h=.34}={}){const t=new Thing(),r=h*.52;
  t.turn([[r*.90,0],[r*.96,h*.02,1],[r*.94,h*.06],[r*.62,h*.24],[r*.55,h*.38],[r*.72,h*.52],[r*.98,h*.74],[r*1.06,h*.96],[r*1.12,h*.985],[r*1.10,h,1],[r*.98,h*.995,1]],{inner:[[r*.92,h*.86],[r*.80,h*.72],[r*.4,h*.62],[0,h*.61]],sides:44,step:3,lip:4,wobble:.008,tint:0xa9623c,
    dress:(P,a,y,i)=>({soot:i?clamp(.55+.3*sin(a*2)):clamp((y-.52)*.95+.22*sin(a*3+1)),tint:blend(0xa9623c,0xc98a5c,.5+.5*sin(a*2+y*4))})});
  t.set(coals(r*.80),0,h*.70,0);
  for(let k=0;k<3;k++){const a=k*tau/3+.5;t.push(sin(a)*r*.98,h*.99,cos(a)*r*.98,a);t.block(0,.012,-.006,.05,.05,.034,{edge:.012,kind:'clay',tint:0xa9623c,grain:'y',dress:()=>({soot:.72})});t.pop()}
  // Air hole in the foot, dark within.
  t.push(0,h*.17,r*.735,0,-.52);t.turn([[.030,.004],[.034,.0075],[.029,.010,1],[.024,.004],[0,.003]],{sides:18,tint:0x9a5836,shape:P=>[P[0]*1.25,-P[2]*.95,P[1]],dress:P=>({soot:hypot(P[0]/1.25,P[1])<.027?1:.35})});t.pop();
  return t}
export function coals(r=.12,n=34){const t=new Thing(),d=dice(7);
  t.turn([[r,-r*.10],[r*.7,r*.02],[0,r*.10]],{sides:18,kind:'ember',tint:[.35,.35,.35],wobble:.03});
  for(let i=0;i<n;i++){const a=i*2.4,q=r*.86*sqrt((i+.5)/n),s=.012+.012*d();t.push(sin(a)*q,r*.10*(1-(q/r)**2)+s*.35,cos(a)*q,d()*6,d()*2,d()*2);t.sheet(5,3,(u,v)=>{const a=u*tau+.3*v,w=v<.01||v>.99?0:v<.5?1:.84;return [sin(a)*w*s*.62,cos(a)*w*s*.5,(v*2-1)*s*1.2]},{flip:false,kind:'ember',tint:[q<r*.55?.9:.35,.3,.3]});t.pop()}return t}
// Bell of clay heated over coals and set down over the dough.
export function bellOven({h=.25}={}){const t=new Thing(),r=h*.80;
  t.turn([[r*.97,0],[r*1.03,h*.015],[r*1.02,h*.06,1],[r*.97,h*.075],[r*.93,h*.30],[r*.78,h*.62],[r*.46,h*.86],[0,h*.93]],{sides:44,step:3,lip:5,wobble:.009,tint:0xa5633f,dress:(P,a,y)=>({soot:clamp(.86-y*.72+.22*sin(a*2+.7)+.10*sin(a*5)),tint:blend(0x9a5836,0xc08055,y)})});
  handle(t,[[-r*.34,h*.88,0],[-r*.30,h*1.08,0],[0,h*1.17,0],[r*.30,h*1.08,0],[r*.34,h*.88,0]],h*.058,{tint:0xa5633f,dress:()=>({soot:.25})});return t}
// Clay grill on four feet, spits resting in its notches.
export function grill({food='meat'}={}){const t=new Thing(),w=.44,d=.21,y=.105,k={kind:'clay',tint:0x9d5b3a,edge:.007};
  const s=q=>({soot:clamp(q+.18*sin(q*40))});
  for(const x of [-w/2+.03,w/2-.03])for(const z of [-d/2+.02,d/2-.02])t.block(x,y/2-.01,z,.036,y,.036,{...k,grain:'y',dress:P=>({soot:clamp(.42+P[1]*5)})});
  for(const z of [-d/2,d/2])t.block(0,y+.012,z,w,.034,.026,{...k,dress:()=>s(.80)});for(let i=0;i<9;i++)t.block(-w/2+.02+i*(w-.04)/8,y+.008,0,.017,.020,d,{...k,grain:'z',edge:.005,dress:()=>s(.86)});
  t.set(coals(.10,15),-.09,.012,0,.3);t.set(coals(.10,15),.09,.012,0,2);
  for(let i=0;i<4;i++){const x=-.15+i*.095+.01*sin(i*5);t.rod([[x,y+.036,-.30],[x+.004,y+.036,.27]],.0034,{sides:6,n:3,kind:'iron',tint:C.iron});
    t.rod([[x-.003,y+.036,-.30],[x+.010,y+.045,-.325],[x-.004,y+.052,-.335]],.0036,{sides:6,n:5,kind:'iron',tint:C.iron});
    if(food)for(let j=0;j<4;j++){const z=-.085+j*.054;t.push(x,y+.037,z,j*2,j*1.7);t.block(0,0,0,.030,.030,.034,{edge:.013,rough:.003,kind:'crust',tint:j%2?0x6e3420:0x874527,dress:P=>({soot:P[1]<0?.36:.05})});t.pop()}}
  return t}
// Big plain jar of the well: always sweating, dark where water ran down.
export function waterJar({h=.42,wet=1}={}){const t=new Thing(),r=h*.36;
  const run=(a,y)=>{let w=0;for(const [c,e,l] of [[.34,.13,.06],[.95,.07,.50],[-.50,.09,.38],[2.7,.12,.55],[-1.9,.09,.25],[-.20,.05,.62]]){const d=abs(((a-c+3*PI)%tau)-PI);w=max(w,smooth(e,e*.35,d+.045*sin(y*17+c)+.03*sin(y*41+c*3))*smooth(l-.12,l+.10,y))}return w};
  t.turn([[0,0],[r*.46,0,1],[r*.50,h*.01],[r*.49,h*.035],[r*.42,h*.05],[r*.66,h*.18],[r*.94,h*.40],[r,h*.58],[r*.88,h*.72],[r*.52,h*.81],[r*.36,h*.86],[r*.34,h*.93],[r*.46,h*.985],[r*.52,h,1],[r*.49,h*1.012,1]],
    {inner:[[r*.36,h*.97],[r*.28,h*.92],[r*.30,h*.85],[r*.5,h*.78],[r*.82,h*.66],[0,h*.60]],least:44,step:3,lip:3,wobble:.007,tint:C.plain,bare:0xd9a678,
      dress:(P,a,y,i)=>({tint:i?0x7c4e32:blend(C.plain,0xb97a50,.45+.4*sin(a*2+y*3)),wet:i?.9:clamp(max(run(a,y)*.72,y>.955?.8:0,.70*smooth(.12,.0,y))*wet)})});
  for(const e of [-1,1])handle(t,[[e*r*.93,h*.60,-r*.34],[e*r*1.24,h*.66,-r*.20],[e*r*1.24,h*.66,r*.20],[e*r*.93,h*.60,r*.34]],h*.024,{tint:0xc58d60});
  handle(t,[[0,h*.965,-r*.38],[0,h*1.02,-r*.72],[0,h*.92,-r*.98],[0,h*.70,-r*.86]],h*.030,{tint:0xc58d60});return t}
// Store jar with a cloth tied over its lid.
export function storeJar({h=.30,cloth=0xd9ccb0,glaze=false}={}){const t=new Thing(),r=h*.42,R=r*.68;
  t.turn([[0,0],[r*.58,0,1],[r*.61,h*.02],[r*.55,h*.045],[r*.80,h*.22],[r,h*.50],[r*.95,h*.70],[r*.74,h*.83],[r*.60,h*.87],[r*.58,h*.93],[R,h*.97],[R,h,1],[R*.9,h*1.0]],{sides:44,step:3,wobble:.007,lip:0,tint:C.plain,kind:'clay',
    dress:(P,a,y)=>{const band=(y>.52&&y<.57)||(y>.60&&y<.615)||y<.045;return glaze||band?{kind:'glaze',tint:C.black}:{tint:blend(C.plain,C.red,.35+.3*sin(a*2))}}});
  for(const e of [-1,1])handle(t,[[e*r*.90,h*.60,-r*.24],[e*r*1.22,h*.70,-r*.15],[e*r*1.22,h*.70,r*.15],[e*r*.90,h*.60,r*.24]],h*.034,glaze?{kind:'glaze',tint:C.black}:{tint:C.plain});
  // Linen drawn down over lid and rim: gathered under the cord, free below it.
  const n=60;t.sheet(n,9,(u,v)=>{const a=u*tau,g=sin(a*9)+.55*sin(a*14+1),q=v*9;let rr,y;
    if(q<=3){rr=R*1.03*q/3;y=h*1.025+.010*(1-(q/3)**2)+.0015*sin(a*3+q)}else if(q<=5){rr=R*1.05-.0035*(q-3);y=h*1.02-(q-3)*h*.040}else{rr=R*1.015+(q-5)*.0085+.0045*g*(q-5)/2;y=h*.94-(q-5)*h*.036-.007*sin(a*2+1)*(q-5)/4}
    if(q>3&&q<=5)rr+=.0016*g*(q-3);return [sin(a)*rr,y,cos(a)*rr]},{kind:'cloth',tint:cloth,flip:false,own:(P,u,v)=>[u*tau*R*1.2,v*.16+P[1]*.2,0]});
  t.rod(Array.from({length:25},(_,i)=>{const a=i/24*tau;return [sin(a)*(R*1.055),h*.942+.002*sin(a*3),cos(a)*(R*1.055)]}),.0032,{sides:6,n:48,cap:false,kind:'fibre',tint:C.string});
  t.rod([[R*.3,h*.945,R*1.04],[R*.42,h*.91,R*1.16],[R*.36,h*.84,R*1.22]],.0026,{sides:5,n:8,kind:'fibre',tint:C.string});t.rod([[R*.3,h*.945,R*1.04],[R*.16,h*.915,R*1.16],[R*.20,h*.87,R*1.24]],.0026,{sides:5,n:8,kind:'fibre',tint:C.string});return t}
// Wine jar for the road; a merchant's strokes in red on its neck and shoulder.
const strokes={A:[[0,0,.5,1],[1,0,.5,1],[.22,.4,.78,.4]],D:[[0,0,1,0],[0,0,.5,1],[1,0,.5,1]],X:[[0,0,1,1],[0,1,1,0]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],P:[[0,0,0,1],[0,1,.8,1],[.8,1,.8,.4]],I:[[.5,0,.5,1]],K:[[0,0,0,1],[0,.45,.8,1],[0,.5,.8,0]],E:[[0,0,0,1],[0,1,.8,1],[0,.5,.6,.5],[0,0,.8,0]],L:[[0,0,.45,1],[.45,1,.9,0]]};
export function wineJar({h=.66,mark='XA',type=0,plug=true}={}){const t=new Thing(),r=h*(type?.235:.215),tone=type?0xd8b184:0xbe7448;
  const out=type?[[0,0],[r*.16,h*.004],[r*.22,h*.035],[r*.40,h*.10],[r*.85,h*.34],[r,h*.55],[r*.88,h*.67],[r*.48,h*.75],[r*.36,h*.79],[r*.38,h*.90],[r*.44,h*.96],[r*.50,h*.985],[r*.46,h,1],[r*.40,h,1]]
    :[[0,0],[r*.24,0,1],[r*.27,h*.02],[r*.20,h*.055],[r*.55,h*.20],[r*.92,h*.42],[r,h*.58],[r*.86,h*.70],[r*.50,h*.765],[r*.37,h*.80],[r*.335,h*.92],[r*.42,h*.955],[r*.46,h*.985],[r*.42,h,1],[r*.36,h,1]];
  const at=y=>{for(const run of outline(out,3))for(let i=1;i<run.length;i++)if(run[i-1][1]<=y&&run[i][1]>=y){const f=(y-run[i-1][1])/(run[i][1]-run[i-1][1]||1);return mixed(run[i-1][0],run[i][0],f)}return r};
  t.turn(out,{inner:[[r*.33,h*.97],[r*.30,h*.90],[r*.32,h*.80],[0,h*.78]],sides:40,step:3,wobble:.008,lip:3,tint:tone,bare:0xc98a5c,dress:(P,a,y,i)=>({tint:i?0x5c3020:blend(tone,type?0xc39468:0xd09468,.5+.5*sin(a+y*5)),meal:!i&&y<.24?.42*(1-y/.24):0})});
  for(const e of [-1,1])handle(t,[[e*r*.36,h*.935,0],[e*r*.78,h*.955,0],[e*r*.98,h*.88,0],[e*r*.93,h*.73,0],[e*r*.74,h*.715,0]],h*.021,{tint:tone,n:18,flat:.75});
  // Brushed on in red slip, a hand high on the shoulder: flat strokes that
  // start full and run dry (red dipinti, Agora XXI; the letters are conjectural).
  let u=-(mark.length-1)*.21;for(const c of mark){for(const [x0,y0,x1,y1] of strokes[c]??strokes.I){
    const Y=q=>h*.595+q*h*.105,A=q=>u+(q-.5)*.30,dx=(x1-x0)*.30*r,dy=(y1-y0)*h*.105,l=hypot(dx,dy)||1,n=6;
    t.sheet(1,n,(e,f)=>{const g=(e-.5)*(.0125-.0045*f+.0016*sin(f*23+x0*7+y0*3)),y=Y(mixed(y0,y1,f))+g*dx/l,a=A(mixed(x0,x1,f))-g*dy/l/r,R=at(y)+.0021;return [sin(a)*R,y,cos(a)*R]},
      {around:false,flip:false,give:0,kind:'clay',tint:0x5c120b})}u+=.42}
  // Stopper of raw clay pressed home over the bung, with the print of a thumb.
  if(plug)t.turn([[r*.38,h*.985],[r*.405,h*1.006],[r*.37,h*1.030],[r*.24,h*1.043],[0,h*1.045]],{kind:'clay',tint:0xcfb78e,wobble:.035,least:18,step:3,shape:(P,a,y)=>[P[0],P[1]-(P[1]>h*1.01?.011*smooth(r*.24,r*.05,hypot(P[0]-r*.10,(P[2]-r*.08)*.7)):0),P[2]]});
  return t}
export function ringStand(r=.095,h=.07){const t=new Thing();return t.turn([[r*1.12,0],[r*1.2,h*.08],[r*.98,h*.5],[r*1.1,h*.94],[r*1.06,h,1],[r*.96,h*.96]],{inner:[[r*.86,h*.5],[r*1.0,0]],sides:32,tint:C.red,lip:2})}
// Bowls, cups and jugs of the table.
export function bowl({r=.09,h=.05,glaze=false,tint=C.plain,foot=true,sides=36}={}){const t=new Thing(),k=glaze?{kind:'glaze',tint:C.black}:{tint};
  return t.turn([[0,h*.06],...(foot?[[r*.42,h*.05,1],[r*.46,0,1],[r*.52,h*.02],[r*.50,h*.14,1]]:[[r*.45,0,1]]),[r*.80,h*.42],[r*.98,h*.86],[r,h*.97],[r*.97,h,1]],{inner:[[r*.90,h*.90],[r*.72,h*.48],[r*.40,h*.22],[0,h*.20]],sides,step:3,lip:glaze?2:1,bare:C.red,give:r*.013,...k,dress:(P,a,y)=>glaze&&y<.10?{kind:'clay',tint:C.red}:{}})}
export function cup({r=.05}={}){const t=new Thing(),h=r*1.7;t.turn([[0,h*.04],[r*.60,0,1],[r*.70,h*.05],[r*.66,h*.08],[r*.95,h*.40],[r,h*.80],[r*.96,h,1],[r*.92,h,1]],{inner:[[r*.90,h*.8],[r*.84,h*.4],[r*.5,h*.12],[0,h*.10]],sides:32,kind:'glaze',tint:C.black,lip:1,bare:C.red,dress:(P,a,y)=>y<.07?{kind:'clay',tint:C.red}:{}});
  for(const e of [-1,1])handle(t,[[e*r*.90,h*.90,-r*.30],[e*r*1.5,h*.93,-r*.22],[e*r*1.5,h*.93,r*.22],[e*r*.90,h*.90,r*.30]],r*.11,{kind:'glaze',tint:C.black,flat:.9});return t}
export function jug({h=.19,glaze=true}={}){const t=new Thing(),r=h*.38,k=glaze?{kind:'glaze',tint:C.black}:{tint:C.plain};
  t.turn([[0,h*.02],[r*.58,0,1],[r*.66,h*.02],[r*.62,h*.05],[r*.94,h*.26],[r,h*.44],[r*.80,h*.62],[r*.50,h*.74],[r*.46,h*.82],[r*.62,h*.95],[r*.68,h,1],[r*.63,h,1]],{inner:[[r*.52,h*.93],[r*.40,h*.82],[r*.44,h*.74],[r*.74,h*.60],[0,h*.5]],least:26,lip:2,bare:C.red,...k,dress:(P,a,y)=>glaze&&y<.045?{kind:'clay',tint:C.red}:{},
    shape:(P,a,y)=>{const q=smooth(.88,1,y);return [P[0]*(1+q*(.18*cos(3*a)+.08*cos(a))),P[1]+q*.006*cos(a),P[2]*(1+q*(.18*cos(3*a)+.08*cos(a)))]}});
  handle(t,[[0,h*.94,-r*.52],[0,h*1.02,-r*.95],[0,h*.86,-r*1.28],[0,h*.52,-r*.96]],h*.036,k);return t}

// ---------------------------------------------------------------- stone

const lavaWear=(P,N)=>({tint:blend(C.lava,0x6b6661,.5+.5*wave(P[0]*7,P[1]*9,P[2]*8))});
// Hopper mill of the Olynthos type: a slab with cut furrows, an upper stone
// whose trough lets the grain down through a slit, and a bar across it that
// swings to and fro from a pin at its far end.
export function mill(){const t=new Thing(),top=.60,d=dice(3);
  // Bench of thick boards on splayed legs, white with years of meal.
  for(const x of [-.46,.46])for(const z of [-.24,.24]){const s=x<0?-1:1,q=z<0?-1:1;t.push(x+s*.026,.275,z+q*.018,0,-q*.064,s*.091);t.block(0,0,0,.066,.560,.060,{tint:C.old,grain:'y',edge:.006});t.pop()}
  t.block(0,.21,-.27,.96,.055,.035,{tint:C.old});t.block(0,.21,.27,.96,.055,.035,{tint:C.old});for(const x of [-.48,.48])t.block(x,.27,0,.035,.05,.52,{tint:C.old,grain:'z'});
  const meal=(P,cx,cz)=>{const x=(P[0]+cx)/.37,z=(P[2]+cz)/.31;return clamp(1.28-hypot(x,z)*.80)};
  for(let i=0;i<4;i++){const z=-.255+i*.17;t.block(0,top-.024+.002*sin(i*3),z,1.24,.048,.166,{tint:[C.wood,0x8c6440,0xa0774d,0x94693f][i],edge:.005,div:5,dress:(P,N)=>({meal:N[1]>.4?meal(P,0,z):.1})})}
  // Lower stone: furrows cut to a herring-bone show where it stands proud.
  const y0=top+.001,H=.105,dirty=(P,N)=>({...lavaWear(P,N),meal:N[1]>.5?.62:clamp(.34-P[1]*1.2)});
  t.block(0,y0+H/2,0,.60,H,.46,{edge:.012,div:5,rough:.0035,kind:'stone',tint:C.lava,dress:dirty});
  for(const s of [-1,1])for(let i=0;i<11;i++){const z=-.200+i*.040;t.block(s*.266,y0+H+.0012,z,.056,.006,.017,{edge:0,grain:'x',kind:'stone',tint:0x6a6662,dress:()=>({meal:i%3?.30:.46})})}
  // Upper stone, drawn a hand's breadth to one side by the last stroke.
  t.push(.022,y0+H+.004,.006,.02);
  const X=.222,Z=.186,U=.128,q4=(a,hx,hz,e)=>{const c=sin(a),s=cos(a);const k=(abs(c)**e+abs(s)**e)**(-1/e);return [c*k*hx,s*k*hz]};
  const rows=[[X*.985,Z*.985,0,9],[X,Z,.006,9],[X,Z,.006,9],[X*1.003,Z*1.004,U*.5,9],[X*.99,Z*.99,U-.008,9],[X*.975,Z*.972,U,9],[X*.975,Z*.972,U,9],[X*.80,Z*.70,U+.0006,8],[X*.72,Z*.60,U,7],[X*.72,Z*.60,U,7],[X*.66,Z*.52,U-.012,6],[X*.50,Z*.26,U-.062,5],[X*.42,Z*.10,U-.098,4]];
  t.sheet(48,rows.length-1,(u,_,i,j)=>{const [hx,hz,y,e]=rows[j],[x,z]=q4(u*tau,hx,hz,e),w=.0022*wave(x*31,y*40,z*33);return [x*(1+w*4),y+w*.5,z*(1+w*4)]},{kind:'stone',tint:C.lava,flip:true,dress:(P,u,v,n)=>({...lavaWear(P),meal:P[1]<.02?.62:v>.7?.34:n[1]>.6?.26:.02})});
  // Barley in the trough, sunk in the middle where the slit draws it.
  t.sheet(40,5,(u,v)=>{const [x,z]=q4(u*tau,X*.625*v,Z*.47*v,mixed(2,6,v));return [x,U-.020-.022*(1-v)**1.5+.003*wave(x*60,1,z*60),z]},{kind:'grain',tint:C.barley,flip:false});
  // Bar let into notches in the rim, wedged and lashed.
  t.pop();
  const by=y0+H+U+.018;t.rod([[-.86,by+.004,.012],[-.4,by+.002,.008],[.1,by,.006],[.60,by-.002,.0]],q=>.0245-.004*q-.004*smooth(.18,0,q),{sides:12,n:14,kind:'wood',tint:C.olivewood,dress:P=>({tint:P[0]<-.5?0x6f4825:C.olivewood})});
  for(const s of [-1,1]){const x=.022+s*.196;t.block(x,by-.016,.006,.030,.030,.060,{edge:.006,tint:C.old,grain:'z'});for(let k=0;k<3;k++)t.rod(Array.from({length:13},(_,i)=>{const a=i/12*tau;return [x+(k-1)*.0075+.002*sin(a*2),by-.004+cos(a)*.0295,.006+sin(a)*.030]}),  .0036,{sides:5,n:10,cap:false,kind:'fibre',tint:C.string})}
  // Post and iron pin.
  t.block(.575,top+.115,0,.062,.232,.062,{edge:.007,tint:C.old,grain:'y'});t.rod([[.575,top+.20,0],[.575,by+.055,0]],.0075,{sides:8,n:2,kind:'iron',tint:C.iron});t.turn([[.0001,by+.052],[.016,by+.052],[.017,by+.058],[.010,by+.066],[0,by+.067]],{kind:'iron',tint:C.iron,shape:P=>[P[0]+.575,P[1],P[2]]});
  // Meal creeping out from between the stones, swept toward a bowl.
  for(const [x,z,a,b,h] of [[0,.262,.24,.040,.017],[-.335,.02,.050,.15,.020],[-.36,.20,.11,.085,.034],[.10,-.262,.17,.03,.010]])t.sheet(26,6,(u,v)=>{const q=u*tau,w=1-v,r=w*(1+.13*sin(q*3+x*9)+.09*sin(q*7+1)+.05*sin(q*11));return [x+sin(q)*a*r,top+.0008+h*.8*(1-w)**1.4*(1+.35*wave(sin(q)*r*7,x*9,cos(q)*r*7)),z+cos(q)*b*r]},{kind:'wood',tint:0x8c6440,flip:true,dress:(P,u,v)=>({meal:v<.02?0:min(1,.34+v*1.5)})});
  t.push(-.50,top+.004,-.17,.4);t.set(bowl({r:.095,h:.062,tint:C.plain}));t.turn([[.080,.040],[.05,.052],[0,.066]],{sides:24,kind:'crust',tint:0xd9ccb0,dress:()=>({meal:.6})});t.pop();
  // A hand brush of broom twigs.
  t.push(-.505,top+.018,.115,-.7);t.rod([[0,0,-.07],[0,.004,.02]],.010,{sides:8,n:3,kind:'fibre',tint:0x8a6a3a});for(let i=0;i<20;i++){const x=(i%10-4.5)*.0034,y=(i>9?.005:-.004);t.rod([[x*.6,y,.01],[x*1.1,y+.002*sin(i),.06],[x*2.0+.004*sin(i*3),y-.008,.115]],.0013,{sides:4,n:4,kind:'fibre',tint:0xa98a4e,dress:P=>({meal:P[2]>.08?.5:0})})}t.pop();
  return t}
// Saddle quern on the floor: a dished slab and a loaf-shaped rubber.
export function saddle(){const t=new Thing();
  t.sheet(48,11,(u,v)=>{const a=u*tau,q=v*11,c=sin(a),s=cos(a),k=(abs(c)**3.4+abs(s)**3.4)**(-1/3.4),R=q<=5?1-.05*(1-q/5)**2:(11-q)/6,x=c*k*.255*R,z=s*k*.150*R;let y=q<=5?.012+q/5*.075:.087-.020*(1-(R*R));y+=.013*(x/.255)**2+.003*wave(x*19,y*20,z*23);return [x,q<1?0:y,z]},{kind:'stone',tint:C.lava,flip:true,dress:(P,u,v,n)=>({...lavaWear(P),meal:n[1]>.6?clamp(.86-.42*hypot(P[0]/.24,P[2]/.14)):.06})});
  t.push(.035,.102,0,.05,0,.03);t.turn([[0,-.17],[.026,-.166],[.040,-.13],[.045,0],[.040,.13],[.026,.166],[0,.17]],{sides:22,step:3,kind:'stone',tint:0x5e5a56,wobble:.02,shape:P=>[P[0]*1.12,-P[2]*.66,P[1]],dress:(P,a,y,i,n)=>({meal:n[1]<0?.8:.30})});t.pop();return t}
// Marble mortar with lugs and a lip, and a pestle bent like a finger.
export function mortar({r=.145}={}){const t=new Thing(),h=r*.86;
  t.turn([[0,0],[r*.62,0,1],[r*.66,h*.03],[r*.72,h*.20],[r*.92,h*.66],[r,h*.95],[r*.985,h,1],[r*.86,h*1.005,1]],{inner:[[r*.80,h*.86],[r*.68,h*.50],[r*.42,h*.26],[0,h*.21]],least:48,step:3,wobble:.004,lip:3,kind:'stone',tint:C.marble,bare:0xd8d0c0,
    shape:(P,a,y,q)=>{let k=0;for(const c of [PI/2,-PI/2,PI]){const d=abs(((a-c+3*PI)%tau)-PI);k=max(k,smooth(.27,.16,d))}k*=smooth(.50,.72,y)*(q>r*.9?1:0);const l=smooth(.34,.05,abs(((a+3*PI)%tau)-PI))*smooth(.82,1,y);return [P[0]*(1+.16*k),P[1]-.012*l*(q>r*.75?1:0),P[2]*(1+.16*k+.13*l)]},
    dress:(P,a,y,i)=>i?{tint:blend(C.marble,0xb8b48c,y<.6?.55:.15),wet:y<.45?.35:0}:{tint:blend(C.marble,0xcdc3b0,.6*(1-y))}});
  // Garlic, salt and green pounded together.
  t.turn([[r*.50,h*.315],[r*.3,h*.335],[0,h*.35]],{sides:22,kind:'crust',tint:0x9da468,wobble:.05,dress:()=>({wet:.4})});
  t.rod([[-r*.20,h*.40,r*.05],[r*.10,h*.86,0],[r*.62,h*1.30,-r*.05],[r*1.14,h*1.36,-r*.12]],q=>r*(.195-.075*smooth(0,.35,q)-.02*q+.05*smooth(.85,1,q)),{sides:14,n:16,kind:'stone',tint:0xe9e4da});return t}

// ---------------------------------------------------------------- wicker, wood

// Coiled rush basket: each coil a real ridge, the stitches drawn by the material.
export function basket({r=.19,h=.19,flare=1.22,handles=true,sides=32,coil=.0165}={}){const t=new Thing(),n=Math.round(h/coil),base=Math.round(r*.82/coil),wall=.0085;
  const at=q=>{const y=q*h,R=r*mixed(.82,flare,q**.72);return [R,y]},rows=[];
  // Under, up the outside, over the rim, down inside, across the floor.
  for(let k=0;k<n;k++)for(const [f,b] of k<n-5?(k%2?[]:[[.02,.5]]):[[.02,0],[.5,1]]){const [R,y]=at((k+f)/n);rows.push([R+b*.0042,y,k+f])}
  const [R1]=at(1);rows.push([R1+.004,h+.004,n+.02],[R1+.001,h+.011,n+.5],[R1-.009,h+.010,n+.7],[R1-wall-.004,h+.001,n+.98]);
  for(let k=n-1;k>=0;k-=3)for(const [f,b] of [[.5,0]]){const [R,y]=at((k+f)/n);rows.push([R-wall-b*.0032,max(.010,y),2*n+2-k-f+20])}
  for(let k=0;k<base;k+=5)rows.push([(r*.82-wall)*(1-(k+1)/base),.010,60+k+.5]);rows.push([0,.010,90]);
  t.sheet(sides,rows.length-1,(u,_,i,j)=>{const [R,y]=rows[j],a=u*tau,k=1+.012*sin(2*a+r*40)+.006*sin(5*a+y*30);return [sin(a)*R*k,y+.004*sin(a*2+1)*(y/h),cos(a)*R*k]},{flip:true,kind:'basket',tint:C.rush,own:(P,u,v)=>{const q=rows[Math.round(v*(rows.length-1))];return [u*tau*r,q[2],0]},
    dress:(P,u,v)=>{const j=Math.round(v*(rows.length-1)),q=rows[j],inside=q[2]>n+2,dark=inside?mixed(.30,.95,clamp(P[1]/h)):1,band=!inside&&(Math.floor(q[2])===n-3||Math.floor(q[2])===n-5);return {tint:blend(0x2a1c0c,band?0x7d3a22:C.rush,dark)}}});
  if(handles)for(const e of [-1,1]){const x=R1*e;for(const o of [0,1])t.rod([[x*1.0,h*.86,-.052],[x*1.035,h+.022,-.043],[x*1.02,h+.055,0],[x*1.035,h+.022,.043],[x,h*.86,.052]].map((p,i)=>[p[0]+.004*sin(i*2+o*PI),p[1]+.004*cos(i*2+o*PI),p[2]]),.0062,{sides:7,n:18,kind:'fibre',tint:C.rush})}
  return t}
// Panelled chest with bronze: lock plate, corner straps, ring handles, nails.
export function chest({w=.98,h=.50,d=.52}={}){const t=new Thing(),b={tint:0x7c4b2b},f=.065;
  for(const x of [-1,1])for(const z of [-1,1])t.block(x*(w/2-f/2),h/2-.01,z*(d/2-f/2),f,h-.02,f,{tint:0x6a3f24,grain:'y',edge:.005});
  for(const z of [-1,1]){for(const [y,q] of [[.085,.062],[h-.055,.062]])t.block(0,y,z*(d/2-.026),w-2*f,q,.040,{...b,edge:0});t.block(0,h/2+.012,z*(d/2-.026),.06,h-.20,.038,{...b,grain:'y'});for(const s of [-1,1])t.block(s*(w/4-.02),h/2+.012,z*(d/2-.040),w/2-f-.03,h-.18,.014,{tint:0x9a673c,edge:0})}
  for(const x of [-1,1]){for(const [y,q] of [[.085,.062],[h-.055,.062]])t.block(x*(w/2-.026),y,0,.040,q,d-2*f,{...b,grain:'z',edge:0});t.block(x*(w/2-.040),h/2+.012,0,.014,h-.18,d-2*f,{tint:0x9a673c,grain:'z',edge:0})}
  for(let i=0;i<3;i++)t.block(0,h+.006,(i-1)*(d+.05)/3,w+.06,.030,(d+.05)/3-.0025,{tint:[0x85522f,0x774727,0x8a5833][i],edge:.005});for(const x of [-1,1])t.block(x*(w/2-.02),h+.026,0,.055,.014,d+.03,{tint:0x6a3f24,grain:'z',edge:.004});
  const m={kind:'bronze',tint:C.bronze},nail=(x,y,z,ry=0,rx=0)=>{t.push(x,y,z,ry,rx);t.turn([[.0085,-.001],[.0080,.0025],[.0045,.0052],[0,.006]],{...m,sides:9,step:2,wobble:.02,shape:P=>[P[0],-P[2],P[1]]});t.pop()};
  for(const x of [-1,1])for(const y of [.085,h-.055]){t.block(x*(w/2-.058),y,d/2-.002,.118,.030,.0044,{...m,edge:.0018});for(const u of [-.040,.0,.040])nail(x*(w/2-.058)+u,y,d/2)}
  for(const s of [-1,1])for(const u of [-1,1])for(const v of [-1,1])nail(s*(w/4-.02)+u*(w/4-f/2-.045),h/2+.012+v*(h/2-.14),d/2-.033);
  t.push(0,h-.066,d/2-.002);t.turn([[.036,0],[.037,.0022],[.033,.0044,1],[.012,.0050,1],[.0095,.001],[0,.001]],{...m,sides:28,shape:P=>[P[0],-P[2],P[1]],dress:(P,a,y,i)=>P[0]**2+P[1]**2<.0001?{tint:0x120c08}:{}});t.pop();
  for(const x of [-1,1]){t.push(x*(w/2+.003),h*.60,0,x*PI/2);nail(0,.0,0);t.rod(Array.from({length:17},(_,i)=>{const a=i/16*tau;return [sin(a)*.036,-.036+cos(a)*.036,.009+.004*cos(a)]}),.0043,{...m,sides:7,n:24,cap:false});t.pop()}
  return t}
// Folding stool: crossed legs that end in hooves, a sagging leather seat.
export function foldStool({w=.44,h=.42,d=.36}={}){const t=new Thing(),p={kind:'wood',tint:0x7c4c2a};
  for(const z of [-d/2,d/2])for(const s of [-1,1]){t.rod([[s*w*.44,.018,z+s*.013],[s*w*.40,.07,z+s*.013],[0,h*.50,z+s*.013],[-s*w*.44,h-.02,z+s*.013]],q=>.0135+.004*abs(q-.5),{...p,sides:9,n:14});t.block(s*w*.45,.013,z+s*.013,.046,.026,.030,{...p,edge:.009})}
  for(const s of [-1,1]){t.rod([[s*w*.45,h-.012,-d/2-.035],[s*w*.45,h-.012,d/2+.035]],.0155,{...p,sides:10,n:3});for(const z of [-d/2-.036,d/2+.036])t.turn([[0,0],[.018,0,1],[.019,.004],[.012,.010],[0,.011]],{sides:12,kind:'bronze',tint:C.bronze,shape:P=>[s*w*.45+P[0],h-.012-(z>0?1:-1)*P[2],z+(z>0?1:-1)*P[1]]})}
  for(const z of [-d/2,d/2])t.turn([[0,-.028],[.010,-.028,1],[.010,.028,1],[0,.028]],{sides:10,kind:'bronze',tint:C.bronze,shape:P=>[P[0],h*.5-P[2],z+P[1]]});
  const y=(u,z)=>h+.004-.050*(1-(u*u))*(1-.25*(2*z)**2);
  for(const s of [1,-1])t.sheet(12,8,(u,v)=>{const x=(u*2-1),z=v-.5;return [x*w*.462,y(x,z)+s*.0022,z*(d*.94)*(1-.05*(1-x*x))]},{around:false,flip:s>0?false:true,kind:'skin',tint:0x7b4425,dress:P=>({tint:blend(0x7b4425,0x4d2814,clamp(1.2-hypot(P[0]/.15,P[2]/.14)))})});
  return t}
export function chair(){const t=new Thing();for(const [part,g] of coarse(chairForm,.40))t.take(g,part==='wood'?{kind:'wood',tint:0x8c5a32}:{kind:'fibre',tint:0xc6a868});return t}
export function stool4({h=.42}={}){const t=new Thing();for(const x of [-.18,.18])for(const z of [-.15,.15])t.push(x,0,z).take(coarse(()=>turnedLeg(h-.035,.030),.4),{kind:'wood',tint:0x6b4125}).pop();
  for(const z of [-.15,.15])t.block(0,h-.060,z,.33,.040,.024,{tint:0x7c4c2a});for(const x of [-.18,.18])t.block(x,h-.060,0,.024,.040,.28,{tint:0x7c4c2a,grain:'z'});
  t.sheet(8,8,(u,v)=>{const x=(u*2-1)*.205,z=(v*2-1)*.172;return [x,h-.012-.018*(1-(u*2-1)**2)*(1-(v*2-1)**2),z]},{around:false,flip:false,kind:'cloth',tint:0xcdaa6a,own:P=>[P[0]*.15,P[2]*.15,0]});
  for(const s of [-1,1]){t.rod([[-.205,h-.014,s*.170],[.205,h-.014,s*.170]],.012,{kind:'fibre',tint:0xb8975a,sides:8,n:4});t.rod([[s*.203,h-.014,-.170],[s*.203,h-.014,.170]],.012,{kind:'fibre',tint:0xb8975a,sides:8,n:4})}return t}
// Low table of three lion legs: the two at the broad end, one at the narrow.
export function table3({w=.82,d=.46,h=.48}={}){const t=new Thing();
  for(const [x,z,a] of [[-w*.42,-d*.36,-PI/2],[-w*.42,d*.36,-PI/2],[w*.42,0,PI/2]]){t.push(x,0,z,a).take(coarse(()=>pawLeg(h-.028,.036),.42),{kind:'wood',tint:0x6e4124}).pop()}
  t.block(-w*.42,h-.055,0,.040,.050,d*.70,{tint:0x6e4124,grain:'z'});t.block(0,h-.052,0,w*.80,.040,.036,{tint:0x6e4124});
  for(let i=0;i<3;i++){const z=(i-1)*d/3;t.block(0,h-.014,z,w,.028,d/3-.0016,{tint:[0xa87b4e,0x9a6e44,0xae8154][i],edge:.0045,div:3,dress:(P,N)=>N[1]>.8?{tint:blend([0xa87b4e,0x9a6e44,0xae8154][i],0x4e2d18,.35*smooth(.3,.9,wave(P[0]*9,3,(P[2]+z)*11)+.4))}:{}})}
  return t}
export function bench({w=1.2,h=.72,d=.52,shelf=false}={}){const t=new Thing();
  if(shelf)for(const z of [-1,1])t.block(0,.214,z*(d/4-.045),w-.26,.022,d/2-.095,{tint:z<0?0x8a6440:0x7d5836,edge:.0035});
  for(const x of [-1,1])for(const z of [-1,1])t.block(x*(w/2-.09),h/2-.02,z*(d/2-.07),.066,h-.045,.066,{tint:C.old,grain:'y'});
  for(const z of [-1,1]){t.block(0,h-.085,z*(d/2-.07),w-.2,.075,.034,{tint:C.old});}for(const x of [-1,1]){t.block(x*(w/2-.09),h-.085,0,.034,.075,d-.18,{tint:C.old,grain:'z'});t.block(x*(w/2-.09),.18,0,.036,.05,d-.18,{tint:C.old,grain:'z'})}t.block(0,.18,0,w-.2,.05,.036,{tint:C.old});
  for(let i=0;i<4;i++){const z=(i-1.5)*d/4;t.block(.006*sin(i*7),h-.022+.0012*sin(i*3),z,w+.012*sin(i*5),.044,d/4-.0022,{tint:[0xa27b52,0xae8559,0x96704a,0xa67d50][i],edge:.0045,div:4,dress:(P,N)=>N[1]>.8?{tint:blend([0xa27b52,0xae8559,0x96704a,0xa67d50][i],0x4a2c18,.5*smooth(.35,.95,wave(P[0]*7+i,2,(P[2]+z)*9)+.45)),wet:0}:{}})}
  return t}

// ---------------------------------------------------------------- metal

const bronze={kind:'bronze',tint:C.bronze};
// Hung by the hook of its handle: the bowl below, y = 0 at the hook.
export function ladle({l=.36,r=.034,holes=false}={}){const t=new Thing();
  t.rod([[0,-.006,-.012],[0,.010,-.004],[0,.004,.010],[0,-.03,.006],[0,-l*.5,.003],[0,-l,.0]],q=>.0040+.0026*smooth(.3,1,q),{...bronze,sides:8,n:20,flat:1.5});
  t.push(0,-l-r*.55,r*.72,0,.12);t.turn([[0,-r*.72],[r*.55,-r*.60],[r*.92,-r*.20],[r,r*.16],[r*1.05,r*.18,1]],{inner:[[r*.93,r*.12],[r*.84,-r*.18],[r*.5,-r*.52],[0,-r*.64]],...bronze,sides:28,step:3,wobble:.01});
  if(holes)for(let k=0;k<3;k++)for(let i=0;i<k*6+1;i++){const a=i/(k*6||1)*tau,q=k*r*.24;t.turn([[.0019,0],[0,.0003]],{sides:6,kind:'glaze',tint:0x080604,shape:P=>[P[0]+sin(a)*q,-r*.72+r*.35*(q/r)**2-.0006-P[1],-P[2]+cos(a)*q]})}t.pop();return t}
export function strainer({r=.075}={}){const t=new Thing();
  t.push(0,0,0);t.turn([[0,-r*.55],[r*.55,-r*.46],[r*.90,-r*.12],[r*1.0,0,1],[r*1.20,r*.03],[r*1.20,r*.06,1]],{inner:[[r*.98,r*.03],[r*.86,-r*.10],[r*.5,-r*.42],[0,-r*.50]],...bronze,sides:36,step:3,wobble:.006});
  for(let k=0;k<4;k++)for(let i=0;i<(k*6||1);i++){const a=i/(k*6||1)*tau+k*.3,q=k*r*.17;t.turn([[.0022,0],[0,.0002]],{sides:6,kind:'glaze',tint:0x080604,shape:P=>[P[0]+sin(a)*q,-r*.50+r*.30*(q/r)**2+.0012+P[1],P[2]+cos(a)*q]})}
  t.rod([[r*1.1,r*.04,0],[r*2.0,r*.07,0],[r*2.9,r*.05,0],[r*3.2,-r*.05,0],[r*3.05,-r*.16,0]],q=>.0095-.004*q,{...bronze,sides:8,n:16,flat:.38});t.pop();return t}
export function knife({l=.30}={}){const t=new Thing(),b=l*.62,h=.040;
  // Blade: thick along the back, drawn out to nothing at the edge.
  t.sheet(20,10,(u,v)=>{const x=b*v,top=h*.52-.010*v*v*v*0,belly=-h*.48*sqrt(max(0,1-Math.max(0,(v-.55)/.45)**2)),q=u*tau,s=cos(q),e=(s+1)/2,y=mixed(belly*(v>.999?-1.08:1),top-.012*smooth(.6,1,v),e),thick=.0021*e**.7;return [x,y,sin(q)>=0?thick*min(1,abs(sin(q))*3):-thick*min(1,abs(sin(q))*3)]},{kind:'iron',tint:0x6d6863,flip:true,dress:P=>({tint:P[1]<-.008?0xa9a49c:0x5c5752})});
  t.rod([[.004,.006,0],[-l*.12,.004,0],[-l*.30,-.002,0],[-l*.38,-.010,0]],q=>.0115+.0025*smooth(.6,1,q),{sides:10,n:12,flat:1,kind:'wood',tint:0x6c4427});for(const x of [-.03,-.075])for(const s of [-1,1])t.turn([[.0032,0],[0,.0013]],{sides:7,...bronze,shape:P=>[x+P[0],.004-s*P[2],s*(.0112+P[1])]});return t}
export function pan({r=.115}={}){const t=new Thing(); // Hung flat to the wall, mouth forward, by its loop.
  t.push(0,-r*1.35,0,0,PI/2);t.turn([[0,0],[r*.80,r*.02],[r*.95,r*.10],[r,r*.34],[r*1.03,r*.36,1]],{inner:[[r*.93,r*.32],[r*.88,r*.13],[r*.7,r*.07],[0,r*.06]],sides:40,step:3,tint:C.kitchen,lip:2,dress:(P,a,y,i)=>({soot:i?.40+.25*sin(a*2):.95})});t.pop();
  t.rod([[0,-r*.42,r*.30],[0,-r*.15,r*.24],[0,r*.10,r*.12],[0,r*.14,r*.05]],q=>.012-.003*q,{sides:8,n:10,flat:.6,kind:'clay',tint:C.kitchen,dress:()=>({soot:.4})});return t}

// ---------------------------------------------------------------- floor and line

// Rushes laid side by side and sewn across, with a bound edge, worn hollow
// where people sit.
export function rushMat({w=1.35,d=.86}={}){const t=new Thing(),n=12,m=9;
  return t.sheet(n,m,(u,v,i,j)=>{const edge=i%n===0||j%m===0,x=(clamp((i-1)/(n-2))-.5)*w,z=(clamp((j-1)/(m-2))-.5)*d;return [x+(i===0?-.003:i===n?.003:0),edge?0:.008+.0025*sin(x*7+1)*sin(z*9),z+(j===0?-.003:j===m?.003:0)+.006*sin(x*3)]},
    {around:false,flip:false,kind:'basket',tint:0xb79a5c,own:P=>[P[0],P[2]/.0165+40,0],dress:P=>({tint:abs(P[0])>w/2-.075||abs(P[2])>d/2-.045?0x7d3a22:blend(0xb79a5c,0x94763f,.6*smooth(.45,.1,hypot(P[0]/w,P[2]/d)))}),give:.0012})}
// Linen thrown over a line to dry: two hanging falls, gathered folds between.
export function washing({w=.52,l=.62,tint=C.linen,band,seed=1}={}){const t=new Thing(),fold=(x,q)=>(.010+.016*q)*sin(x*21+seed)+.007*q*sin(x*47+seed*3);
  for(const s of [1,-1])t.sheet(18,12,(u,v)=>{const x=(u-.5)*w*(1-.05*sin(v*PI)),q=v*2-1,f=clamp((abs(q)-.04)/.96),side=q<0?1:-1,L=side>0?l:l*.80;return [x+.012*f*sin(seed+f*3),-L*f-.010*x*side+.006*sin(x*9+seed)*f,side*(.006+.030*f**.6)+fold(x,f)+s*.0012]},
    {around:false,flip:s>0,kind:'cloth',tint,own:(P,u,v)=>[u*w,v*l*1.8,0],dress:(P,u,v)=>{const e=min(v,1-v);return {tint:band&&((e>.05&&e<.085)||(e>.10&&e<.112))?band:tint,wet:smooth(.10,0,e)*.38}},give:.002});
  return t}

// ---------------------------------------------------------------- food

const dent=(P,k,s)=>{const w=1+k*wave(P[0]*s,P[1]*s,P[2]*s);return [P[0]*w,P[1]*w,P[2]*w]};
// Round loaf cut across before baking, so that it breaks in quarters or eighths.
export function loaf({r=.095,cuts=4}={}){const t=new Thing(),h=r*.62;
  return t.turn([[0,0],[r*.80,h*.02],[r*.97,h*.22],[r,h*.42],[r*.90,h*.70],[r*.60,h*.93],[r*.30,h*1.0],[0,h*1.01]],{least:cuts===4?40:56,step:4,wobble:.014,kind:'crust',tint:C.crust,
    shape:(P,a,y,q)=>{const e=abs(sin(a*cuts/2)),w=hypot(P[0],P[2])/r,g=y>.42?(1-smooth(0,.30,e*w*1.6))*smooth(.42,.75,y):0,k=1-.05*g;return [P[0]*k,P[1]-h*.30*g*(.4+.6*w)+.0022*wave(P[0]*60,3,P[2]*60),P[2]*k]},
    dress:(P,a,y,i,n)=>{const e=abs(sin(a*cuts/2)),w=hypot(P[0],P[2])/r,g=(1-smooth(0,.26,e*w*1.6))*smooth(.30,.6,P[1]/h);return {tint:blend(P[1]<h*.12?0x7a4a22:C.crust,0xe2bf86,g*.85),meal:n[1]>.35?.30-.2*g:.05}}})}
// Ring loaf, plaited of two strands and strewn with sesame.
export function ringLoaf({r=.085}={}){const t=new Thing(),q=.021;for(const o of [0,PI])t.rod(Array.from({length:49},(_,i)=>{const a=i/48*tau,w=a*7+o;return [sin(a)*(r+cos(w)*q*.62),q*1.05+sin(w)*q*.62,cos(a)*(r+cos(w)*q*.62)]}),q*.94,{n:72,cap:false,straight:false,kind:'crust',tint:0xb77f3e,dress:P=>({tint:blend(0xd9ae70,0xa76a2e,smooth(.01,.045,P[1]))})});
  const d=dice(5);for(let i=0;i<14;i++){const a=d()*tau,b=(d()-.5)*1.7;t.push(sin(a)*(r+sin(b)*q*1.35),q*1.05+cos(b)*q*1.32,cos(a)*(r+sin(b)*q*1.35),d()*6);t.turn([[0,-.0022],[.0011,0],[0,.0026]],{sides:5,step:1,kind:'cloth',tint:0xead9ae,shape:P=>[P[0],-P[2]*.6,P[1]]});t.pop()}return t}
// Barley cake, kneaded and pressed by hand, not baked: finger dents all round.
export function barleyCake({r=.055}={}){const t=new Thing();return t.turn([[0,0],[r*.90,.001],[r,r*.16],[r*.93,r*.32],[r*.5,r*.37],[0,r*.34]],{least:28,step:3,wobble:.03,kind:'crust',tint:0x9a7c50,shape:(P,a,y)=>{const f=smooth(.3,.9,y)*max(0,sin(a*8))*.0035*smooth(r*.5,r,hypot(P[0],P[2]));return [P[0],P[1]-f,P[2]]},dress:()=>({meal:.24})})}
// Fresh cheese that kept the print of its rush mould.
export function cheese({r=.062,cut=true}={}){const t=new Thing(),h=r*.82;
  t.turn([[0,0],[r*.93,0],[r*.98,h*.08],[r*1.02,h*.5],[r*.98,h*.92],[r*.92,h],[0,h*.985]],{least:34,step:4,wobble:.01,kind:'dough',tint:0xefe4c6,shape:(P,a,y)=>{const k=y>.05&&y<.95?.0011*sin(y*52)+.0008*sin(a*44+(y*26|0)*PI):0,R=hypot(P[0],P[2])||1;if(cut&&abs(a-.7)<.36&&R>.004)return [P[0]*.05,P[1],P[2]*.05];return [P[0]*(1+k/R),P[1],P[2]*(1+k/R)]},dress:(P,a)=>({tint:blend(0xefe4c6,0xd8c48f,.35+.35*wave(P[0]*40,P[1]*40,P[2]*40))})});return t}
// One of many: a form made in white takes a tone of its own and lies down on its
// base or its side. The fruit of plants/table-fruit.js is laid the same way.
export function laid(t,form,tones,x,y,z,rnd,{lie=0,s=1,tone}={}){const c=hue(tone??tones[rnd()*tones.length|0]),k=.86+.28*rnd(),first=t.t.length;t.set(form,x,y,z,rnd()*tau,s*(.92+.16*rnd()),lie?lie*(.9+.25*rnd()):(rnd()-.5)*.5,0);for(let i=first;i<t.t.length;i+=3)for(let q=0;q<3;q++)t.t[i+q]*=c[q]*k}
let egg;
const eggTones=[0xe9dcc4,0xdcbf9b,0xf0e8d8,0xd2ab84];
export function eggs(n=7){egg??=new Thing().turn([[0,-1.18],[.55,-1.02],[.94,-.45],[1,.05],[.82,.68],[.45,1.14],[0,1.32]].map(([a,b])=>[a*.0205,b*.0205]),{step:4,give:.0006,kind:'dough',tint:0xffffff,wobble:0,scale:5});
  const t=basket({r:.105,h:.070,flare:1.18,handles:false,sides:26,coil:.0135}),d=dice(41);
  // A twist of hay to bed them.
  for(let i=0;i<14;i++){const a=d()*tau,q=.085*sqrt(d()),b=a+1.2+d();t.rod([[sin(a)*q,.018+.02*d(),cos(a)*q],[sin(a+.5)*q*.8,.036+.012*d(),cos(a+.5)*q*.8],[sin(b)*.095,.030+.02*d(),cos(b)*.095]],.0011,{sides:4,n:4,cap:false,kind:'fibre',tint:0xbda25a})}
  for(let i=0;i<n;i++){const a=i*tau/(n-1),q=i<n-1?.053:0;laid(t,egg,eggTones,sin(a)*q,i<n-1?.052:.070,cos(a)*q,d,{lie:1.35+.3*d()})}return t}
// Split and dried in the sun, strung through the gills.
export function driedFish(n=4){const t=new Thing(),d=dice(81);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.062,l=.17+.04*d();t.push(x,0,.02,.35*(d()-.5),0,.10*(d()-.5));
  t.sheet(10,10,(u,v)=>{const a=u*tau,w=v<.80?.026*sin(clamp(v/.80+.08)*PI)**.72+.004:.004+.030*smooth(.80,1,v),k=v<.80?.30:.05;return [sin(a)*w*(v>.95?1-.3*(1-abs(sin(a)))*0:1),-l*v+(v>.98?.012*(1-abs(sin(a))):0),cos(a)*w*k+.016*sin(v*PI)]},{kind:'skin',tint:0x8f7a5a,flip:false,dress:(P,u,v)=>({tint:blend(0x5c5448,0xb79a68,.5+.5*cos(u*tau))})});
  t.rod([[0,.028,0],[0,.0,0],[0,-.012,0]],.0012,{sides:4,n:3,kind:'fibre',tint:C.string});t.pop()}t.rod([[-.13,.028,.02],[0,.022,.022],[.13,.028,.02]],.0024,{sides:5,n:8,kind:'fibre',tint:C.string});return t}
export function sponge({r=.05}={}){const t=new Thing();return t.turn([[0,0],[.7,.02],[1,.35],[.92,.75],[.5,1.02],[0,1.05]].map(([a,b])=>[a*r,b*r]),{sides:30,step:4,kind:'crust',tint:0xc79a4c,wobble:.05,shape:P=>dent(P,.10,55),dress:()=>({})})}

// ---------------------------------------------------------------- fire

// Fixed hearth of set stones and clay kerb, swept each morning, with a clay
// stand for the pot and a second pot keeping warm in the ash.
export function hearth(){const t=new Thing(),d=dice(91),R=.40;
  for(let i=0;i<13;i++){const a=i*tau/13+.1*d(),w=.17+.03*d();t.push(sin(a)*R,.044,cos(a)*R,a,0,(d()-.5)*.05);t.block(0,0,.012*(d()-.5),w*1.07,.085+.035*d(),.115+.02*d(),{edge:.012,rough:.007,kind:'stone',tint:[0xa59680,0x8e8475,0xb2a084,0x978a7c][i%4],dress:(P,N)=>({soot:clamp(.30-N[2]*.55+(N[1]>.5?.10-P[2]*4:0))})});t.pop()}
  t.turn([[R*.98,.004],[R*.90,.030],[R*.55,.046],[0,.052]],{sides:36,step:4,kind:'cloth',tint:0x8d857b,wobble:.03,shape:P=>[P[0],P[1]+.006*wave(P[0]*17,1,P[2]*17),P[2]],dress:P=>({soot:clamp(.52-hypot(P[0],P[2])*1.1)})});
  t.set(coals(.19,42),0,.052,0);
  for(let i=0;i<5;i++){const a=i*1.27+.4;t.rod([[sin(a)*.10,.085,cos(a)*.10],[sin(a+.1)*.27,.080,cos(a+.1)*.27],[sin(a+.15)*.43,.115,cos(a+.15)*.43]],q=>.017+.006*q,{sides:9,n:6,kind:'wood',tint:0x6b4c33,dress:P=>{const q=hypot(P[0],P[2]);return {soot:clamp(1.55-q*3.6),tint:q<.2?0x2a211b:0x6b4c33}}})}
  for(let k=0;k<3;k++){const a=k*tau/3+.25;t.push(sin(a)*.125,0,cos(a)*.125,a);t.rod([[0,.03,.012],[0,.13,.010],[0,.215,-.010],[0,.232,-.034]],q=>.026-.006*q,{sides:12,n:10,flat:.8,kind:'clay',tint:0x9d5b3a,dress:P=>({soot:clamp(.95-P[1]*1.2)})});t.pop()}
  t.set(chytra({h:.25,fill:0x8a6a38}),0,.222,0,.5);t.set(chytra({h:.155,lid:true,used:.8}),-.275,.040,.10,2);return t}
// Split billets, bark side out, stacked criss-cross at the ends.
export function firewood({w=.95,rows=3}={}){const t=new Thing(),d=dice(101),q=.098;
  for(let y=0;y<rows;y++)for(let i=0,k=Math.floor((w-.03)/q);i<k-y%2;i++){const x=-w/2+.06+i*q+.05*(y%2),r=.041+.010*d(),z=(d()-.5)*.05,k=[0x8d6845,0x9b7550,0x7a5a3c,0xa58058][d()*4|0],e=d()*6,half=d()<.55,L=.20+.02*d();
    t.push(x,.046+y*.077,z,(d()-.5)*.05,0,e);t.rod([[0,0,-L],[.004*sin(e),.004*cos(e),0],[0,0,L]],r,{n:4,kind:'wood',tint:k,flat:half?.80:1,dress:(P,q,v,N)=>abs(N[2])>.7?{tint:blend(k,0xcfa97c,.65)}:cos(q*tau)>.25?{tint:0x57463a}:{}});t.pop()}
  return t}
// Flat shovel for loaves, stood against the wall.
export function peel(){const t=new Thing();t.push(0,.01,.10,0,-.115);t.block(0,1.32,0,.21,.30,.016,{edge:.006,tint:0xa9804f,grain:'y',div:3,dress:P=>({soot:clamp((P[1]-.10)*4),meal:.18})});t.rod([[0,0,0],[0,.6,0],[0,1.2,0]],.0145,{sides:9,n:5,kind:'wood',tint:0x9a6f41});return t.pop()}
export function broom(){const t=new Thing(),d=dice(111);t.rod([[0,.34,0],[.004,.9,0],[0,1.42,0]],.0125,{sides:9,n:6,kind:'wood',tint:C.pale});for(let i=0;i<18;i++){const a=i*2.4,q=.010+.013*sqrt(i/18),e=.05+.055*sqrt(i/18);t.rod([[sin(a)*q,.44,cos(a)*q],[sin(a)*q*1.2,.26,cos(a)*q*.9],[sin(a)*e*1.3,.0+.02*d(),cos(a)*e*.6]],.0024,{sides:4,n:3,kind:'fibre',tint:d()<.5?0x9c7b40:0x7f6233})}for(const y of [.30,.345,.39])t.rod(Array.from({length:13},(_,i)=>{const a=i/12*tau;return [sin(a)*.027,y+.003*sin(a),cos(a)*.024]}),.0035,{sides:5,n:9,cap:false,kind:'fibre',tint:C.string});return t}

// ---------------------------------------------------------------- light, wool, play

export function lampLit({r=.040}={}){const t=new Thing();t.take(coarse(()=>lampForm(r),.5),{kind:'glaze',tint:C.black,dress:P=>P[2]>r*1.45?{soot:.9}:P[1]<r*.06?{kind:'clay',tint:C.red}:{}});t.turn([[0,r*.60],[r*.34,r*.60],[r*.42,r*.585]],{sides:16,kind:'skin',tint:0x5c4a12,dress:()=>({wet:1})});t.rod([[0,r*.50,r*1.35],[0,r*.66,r*1.62],[0,r*.86,r*1.74]],.0028,{sides:6,n:6,kind:'fibre',tint:0xcabb98,dress:P=>({soot:P[2]>r*1.6?1:0})});return t}
export function lampOnStand({h=1.05}={}){const t=new Thing();t.take(coarse(()=>standForm(h),.45),{kind:'bronze',tint:C.bronze});return t.set(lampLit({r:.044}),0,h+.002,0,PI/2)}
export function spindle(){const t=new Thing();t.push(0,.022,0,.4,0,PI/2-.06);t.rod([[0,-.12,0],[0,0,0],[0,.13,0]],q=>.0032+.0012*sin(q*PI),{sides:7,n:6,kind:'wood',tint:0x9b6c3e});t.turn([[.003,-.088],[.018,-.088,1],[.020,-.080],[.012,-.064],[.0035,-.062]],{sides:20,tint:0x6e4a35});t.turn([[.0035,-.055],[.014,-.030],[.018,.0],[.012,.035],[.0035,.060]],{sides:18,step:4,kind:'fibre',tint:0xe4d8bd,shape:(P,a,y)=>{const k=1+.05*sin(P[1]*900+a*2);return [P[0]*k,P[1],P[2]*k]},scale:.6});return t.pop()}
export function wool(){const t=basket({r:.150,h:.20,flare:1.42}),d=dice(121),k=[0xe6dcc6,0xdccfb2,0xe6dcc6,0x8e3a2a,0xd9b25c,0xe6dcc6,0x54667c];for(let i=0;i<7;i++){const a=i*tau/6,q=i<6?.115:0,y=i<6?.20:.255;t.push(sin(a)*q,y,cos(a)*q,d()*6,d(),d());t.turn([[0,-.052],[.040,-.034],[.054,0],[.040,.034],[0,.052]],{least:14,step:4,give:.003,kind:'fibre',tint:k[i],scale:.5,shape:(P,b,y)=>{const w=1+.045*sin(P[1]*260+b*3)+.03*sin(b*7+P[1]*120);return [P[0]*w,P[1],P[2]*w]}});t.pop()}return t}
export function weights(n=12){const t=new Thing(),d=dice(131);const one=new Thing();one.block(0,.036,0,.044,.072,.044,{edge:.006,kind:'clay',tint:0xffffff,grain:'y',div:2});for(let i=0;i<one.p.length;i+=3){const k=1-.45*clamp(one.p[i+1]/.072);one.p[i]*=k;one.p[i+2]*=k}for(const s of [-1,1])one.turn([[.0038,0],[.002,-.0008],[0,-.001]],{sides:9,kind:'glaze',tint:0x120c08,shape:P=>[P[0],.058-s*P[2],s*(.0145+P[1]*.5)]});
  for(let i=0;i<n;i++){const c=hue([0xb7744c,0xc98d62,0x94593a,0xa9683f][d()*4|0]),g=t.t.length,lie=d()<.45;t.set(one,(i%4-1.5)*.085+(d()-.5)*.04,lie?.021:0,((i/4|0)-1)*.09+(d()-.5)*.04,d()*6,1,lie?PI/2-.17:0);for(let q=g;q<t.t.length;q+=3)for(let j=0;j<3;j++)t.t[q+j]*=c[j]}return t}
// Folding tablet of two leaves with sunk wax, a line or two scratched in it.
export function tablet(){const t=new Thing();for(const s of [-1,1]){t.push(s*.074,.006,0,0,0,s*.10);t.block(0,0,0,.140,.010,.20,{edge:.0025,tint:0x7a4b2a,grain:'z'});t.block(0,.0046,0,.112,.0022,.170,{edge:.0008,kind:'skin',tint:s<0?0x2b1c17:0x5b1f17});for(let i=0;i<6;i++){const z=-.066+i*.022;for(let j=0;j<7;j++){if((i*7+j*3)%11===0)continue;const x=-.045+j*.0145;t.rod([[x,.0060,z+.004*sin(i+j*2)],[x+.005,.0060,z-.004],[x+.009,.0060,z+.004*cos(j*3+i)]],.0005,{sides:4,n:3,kind:'cloth',tint:0xbfa27e})}}t.pop()}for(const z of [-.05,.05])t.rod(Array.from({length:9},(_,i)=>{const a=i/8*tau;return [sin(a)*.006,.012+cos(a)*.006,z]}),.0014,{sides:4,n:10,cap:false,kind:'fibre',tint:0x8f2f22});t.rod([[.02,.021,.085],[.13,.027,.04]],q=>.0034-.0022*smooth(.7,1,q),{sides:7,n:6,...bronze});return t}
export function toys({horse=true}={}){const t=new Thing(),d=dice(141),k={kind:'clay',tint:0xc78a5e};
  if(horse){
  // Horse on wheels, clay with painted stripes, a hole in the muzzle for the string.
  t.rod([[-.070,.088,0],[-.045,.096,0],[.0,.090,0],[.045,.096,0],[.062,.094,0]],q=>.0235-.004*sin(q*PI),{sides:14,n:12,...k,dress:P=>abs(((P[0]*60)%1+1)%1-.5)<.16?{tint:0x7a2c20}:{}});t.rod([[.048,.098,0],[.075,.135,0],[.082,.158,0]],q=>.0185-.005*q,{sides:12,n:8,flat:.7,...k});t.rod([[.074,.166,0],[.098,.152,0],[.120,.134,0]],q=>.0125-.003*q,{sides:10,n:7,...k});t.rod([[.050,.128,0],[.062,.160,0],[.074,.178,0]],.0055,{sides:6,n:6,flat:.4,...k,tint:0x3a2018});for(const z of [-.007,.007])t.rod([[.074,.168,z],[.071,.184,z*1.3]],q=>.0042*(1-.7*q),{sides:6,n:3,...k});
  t.rod([[-.070,.095,0],[-.092,.080,0],[-.096,.050,0]],q=>.007-.003*q,{sides:7,n:6,...k,tint:0x3a2018});for(const x of [-.052,.048])for(const z of [-.014,.014])t.rod([[x,.085,z],[x*1.04,.055,z*1.15],[x*1.06,.028,z*1.2]],q=>.0115-.002*q,{sides:9,n:6,...k});
  for(const x of [-.055,.051]){t.rod([[x,.026,-.043],[x,.026,.043]],.0032,{sides:6,n:2,kind:'wood',tint:C.pale});for(const s of [-1,1])t.turn([[0,-.006],[.022,-.006],[.026,-.004],[.026,.004],[.022,.006],[0,.006]],{sides:24,step:1,...k,wobble:.01,shape:P=>[x+P[0],.026-P[2],s*.033+P[1]],dress:P=>{const q=hypot(P[0]-x,P[1]-.026);return q>.015&&q<.021?{tint:0x7a2c20}:{}}})}
  t.rod([[.119,.134,0],[.17,.05,.03],[.22,.003,.06],[.30,.003,.03],[.34,.003,.10]],.0011,{sides:4,n:14,kind:'fibre',tint:C.string});
  }
  // Knucklebones, thrown.
  for(let i=0;i<5;i++){t.push(.08+.13*d(),.007,.13+.10*d(),d()*6);t.rod([[-.011,0,0],[-.004,.0005,0],[.004,.0005,0],[.011,0,0]],q=>.0052+.0024*cos((q-.5)*tau*1)**2*1.1,{sides:9,n:9,kind:'crust',tint:C.bone,flat:.85});t.pop()}
  // Clay rattle in the shape of a pig, slip-striped.
  t.push(-.17,0,.12,.7);t.sheet(20,14,(u,v)=>{const a=u*tau,w=.034*sin(clamp(v*.93+.04)*PI)**.6;return [-.055+v*.115,.040+cos(a)*w*.92,sin(a)*w]},{...k,tint:0xb9774c,flip:false,dress:(P,u,v)=>(v*7%1)<.22?{tint:0x3a2018}:{}});for(const x of [-.028,.028])for(const z of [-.014,.014])t.rod([[x,.018,z],[x,0,z*1.2]],.0075,{sides:7,n:2,...k,tint:0xb9774c});t.rod([[.052,.042,0],[.072,.036,0]],.012,{sides:10,n:3,...k,tint:0xb9774c});for(const z of [-.014,.014])t.rod([[.036,.066,z],[.044,.084,z*1.4]],q=>.0085*(1-.8*q),{sides:6,n:3,flat:.4,...k,tint:0xb9774c});t.pop();return t}
