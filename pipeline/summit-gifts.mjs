// Bakes the dedications of the Acropolis summit into src/data/summit-gifts.bin.
//   node pipeline/summit-gifts.mjs [picture.png]
// The figures are made from scans of ancient sculpture (SMK casts, public
// domain) and the project's own animals, posed, dressed and joined here. No
// figure copies the lost work it stands for: Pausanias gives the subject, the
// maker and sometimes the metal, seldom the pose. See src/world/summit-gifts.js.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier as simplifier} from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
await simplifier.ready;

const root=new URL('../external_assets/',import.meta.url).pathname;
const {sin,cos,PI,hypot,min,max,abs,atan2,sqrt,round}=Math;
const clamp=v=>min(1,max(0,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

// ---- Meshes are {p:[x,y,z…], i:[…]} with shared corners. ----
function weld(p,i){
  const at=new Map(),q=[],j=[];
  const id=k=>{const x=p[3*k],y=p[3*k+1],z=p[3*k+2],key=round(x*4e3)+','+round(y*4e3)+','+round(z*4e3);let n=at.get(key);if(n===undefined){at.set(key,n=q.length/3);q.push(x,y,z)}return n};
  for(let k=0;k<i.length;k+=3){const a=id(i[k]),b=id(i[k+1]),c=id(i[k+2]);if(a!==b&&b!==c&&c!==a)j.push(a,b,c)}
  return {p:q,i:j};
}
const files=new Map();
function read(f){
  if(files.has(f))return files.get(f);
  const b=readFileSync(root+f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),o=28+n,p=[],ix=[];
  const acc=k=>{const a=j.accessors[k],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],c={SCALAR:1,VEC3:3}[a.type],s=v.byteStride??T.BYTES_PER_ELEMENT*c,r=new T(a.count*c);
    for(let e=0;e<a.count;e++){const q=b.byteOffset+o+(v.byteOffset??0)+(a.byteOffset??0)+e*s;r.set(new T(b.buffer.slice(q,q+c*T.BYTES_PER_ELEMENT)),e*c)}return r};
  for(const m of j.meshes)for(const q of m.primitives){const base=p.length/3;for(const v of acc(q.attributes.POSITION))p.push(v);for(const v of acc(q.indices))ix.push(v+base)}
  const g=weld(p,ix);files.set(f,g);return g;
}
const copy=g=>({p:[...g.p],i:[...g.i]});
const map=(g,f)=>{const p=[];for(let k=0;k<g.p.length;k+=3)p.push(...f(g.p[k],g.p[k+1],g.p[k+2]));return {p,i:[...g.i]}};
const flip=g=>{for(let k=0;k<g.i.length;k+=3)[g.i[k],g.i[k+1]]=[g.i[k+1],g.i[k]];return g};
const mirror=g=>flip(map(g,(x,y,z)=>[-x,y,z]));
const join=(...a)=>{const p=[],i=[];for(const g of a.flat()){const b=p.length/3;for(const v of g.p)p.push(v);for(const v of g.i)i.push(v+b)}return {p,i}};
const keep=(g,f)=>{const i=[];for(let k=0;k<g.i.length;k+=3)if([0,1,2].every(e=>{const v=3*g.i[k+e];return f(g.p[v],g.p[v+1],g.p[v+2])}))i.push(g.i[k],g.i[k+1],g.i[k+2]);return weld(g.p,i)};
const rot=(v,axis,a)=>{const [x,y,z]=v,[u,t,w]=axis,c=cos(a),s=sin(a),d=(x*u+y*t+z*w)*(1-c);return [x*c+(t*z-w*y)*s+u*d,y*c+(w*x-u*z)*s+t*d,z*c+(u*y-t*x)*s+w*d]};
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
// Turn part of a figure about a joint. The weight blends flesh and cloth.
const bend=(g,at,axis,angle,weight)=>map(g,(x,y,z)=>{const w=weight(x,y,z);if(w<=0)return [x,y,z];const q=rot([x-at[0],y-at[1],z-at[2]],axis,angle*w);return [q[0]+at[0],q[1]+at[1],q[2]+at[2]]});
const place=(g,{at=[0,0,0],yaw=0,s=1,pitch=0,roll=0}={})=>map(g,(x,y,z)=>{let q=[x*s,y*s,z*s];if(pitch)q=rot(q,X,pitch);if(roll)q=rot(q,Z,roll);if(yaw)q=rot(q,Y,yaw);return [q[0]+at[0],q[1]+at[1],q[2]+at[2]]});
function relax(g,rounds,amount=.5,where=()=>true){
  const near=Array.from({length:g.p.length/3},()=>new Set());for(let k=0;k<g.i.length;k+=3)for(let e=0;e<3;e++){near[g.i[k+e]].add(g.i[k+(e+1)%3]);near[g.i[k+(e+1)%3]].add(g.i[k+e])}
  let p=[...g.p];for(let r=0;r<rounds;r++){const q=[...p];near.forEach((s,v)=>{if(!s.size||!where(p[3*v],p[3*v+1],p[3*v+2]))return;for(let c=0;c<3;c++){let t=0;for(const n of s)t+=p[3*n+c];q[3*v+c]+=(t/s.size-p[3*v+c])*amount}});p=q}
  return {p,i:g.i};
}

const outward=g=>{let v=0;for(let k=0;k<g.i.length;k+=3){const [a,b,c]=[0,1,2].map(e=>3*g.i[k+e]),p=g.p;v+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])-p[a+1]*(p[b]*p[c+2]-p[b+2]*p[c])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c])}return v<0?flip(g):g};
const curve=(pts,n)=>Array.from({length:n+1},(_,k)=>{const t=k/n*(pts.length-1),i=min(pts.length-2,Math.floor(t)),u=t-i,q=e=>pts[min(pts.length-1,max(0,i+e))];return pts[0].map((_,c)=>.5*(2*q(0)[c]+(q(1)[c]-q(-1)[c])*u+(2*q(-1)[c]-5*q(0)[c]+4*q(1)[c]-q(2)[c])*u*u+(3*q(0)[c]-q(-1)[c]-3*q(1)[c]+q(2)[c])*u*u*u))});

// ---- Plain shapes ----
function lathe(profile,n=20){
  const p=[],i=[];for(const [r,y] of profile)for(let k=0;k<n;k++)p.push(r*sin(2*PI*k/n),y,r*cos(2*PI*k/n));
  for(let j=0;j<profile.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=a+n,d=b+n;i.push(a,b,c,b,d,c)}
  return outward(weld(p,i));
}
function tube(points,radius,n=7){
  const p=[],i=[],r=typeof radius==='number'?points.map(()=>radius):radius;
  points.forEach((q,k)=>{const a=points[max(0,k-1)],b=points[min(points.length-1,k+1)];let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=hypot(...t);t=t.map(v=>v/l);
    const up=abs(t[1])>.9?X:Y;let u=[up[1]*t[2]-up[2]*t[1],up[2]*t[0]-up[0]*t[2],up[0]*t[1]-up[1]*t[0]];const m=hypot(...u);u=u.map(v=>v/m);const w=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];
    for(let e=0;e<n;e++){const c=cos(2*PI*e/n)*r[k],s=sin(2*PI*e/n)*r[k];p.push(q[0]+u[0]*c+w[0]*s,q[1]+u[1]*c+w[1]*s,q[2]+u[2]*c+w[2]*s)}});
  for(let k=0;k<points.length-1;k++)for(let e=0;e<n;e++){const a=k*n+e,b=k*n+(e+1)%n;i.push(a,b,a+n,b,b+n,a+n)}
  for(const [k,s] of [[0,1],[points.length-1,0]]){const c=p.length/3;p.push(...points[k]);for(let e=0;e<n;e++){const a=k*n+e,b=k*n+(e+1)%n;s?i.push(c,b,a):i.push(c,a,b)}}
  return {p,i};
}
function box(w,h,d){const p=[],i=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])p.push(x*w/2,y*h/2,z*d/2);
  for(const [a,b,c,e] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])i.push(a,b,c,a,c,e);return {p,i}}
const disc=(r,deep,n=28)=>lathe([[0,0],[r*.5,-deep*.22],[r*.86,-deep*.75],[r*.90,-deep*.9],[r,-deep],[r*.985,-deep-.014],[r*.86,-deep*.75-.014],[r*.5,-deep*.22-.014],[0,-.014]],n);

// ---- Cloth: a loft round the body, with folds. ----
const hull=pts=>{pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=q=>{const h=[];for(const c of q){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(c[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(c[0]-h.at(-2)[0])<=0)h.pop();h.push(c)}h.pop();return h};return [...half(pts),...half([...pts].reverse())]};
function reach(h,cx,cz,a){const dx=sin(a),dz=cos(a);let best=0;for(let k=0;k<h.length;k++){const [x,z]=h[k],[u,w]=h[(k+1)%h.length],ex=u-x,ez=w-z,D=dx*ez-dz*ex;if(abs(D)<1e-9)continue;const t=((x-cx)*ez-(z-cz)*ex)/D,s=((x-cx)*dz-(z-cz)*dx)/D;if(t>0&&s>=-1e-6&&s<=1+1e-6)best=max(best,t)}return best}
function chiton(g,{top,belt,hem,flare=.10,x0=-.34,x1=.24,seed=1,sway=0}){
  const n=112,rows=[],add=(y,o,fold)=>rows.push([y,o,fold]);
  for(let y=top;y>belt+.02;y-=.04)add(y,.013+.010*smooth(top,belt,y),.006+.008*smooth(top,belt,y));
  add(belt+.035,.034,.016);add(belt+.012,.022,.010);add(belt,.008,.004);add(belt-.02,.030,.012);add(belt-.055,.044,.018);add(belt-.085,.036,.018);
  for(let k=1;k<=8;k++){const t=k/8,y=belt-.085+(hem-belt+.085)*t;add(y,.034+flare*t*t*.55+.02*t,.016+.026*t)}
  const p=[],i=[];let last;
  const mids=rows.map(([y])=>{const q=[];for(let k=0;k<g.p.length;k+=3)if(abs(g.p[k+1]-y)<.035&&g.p[k]>x0&&g.p[k]<x1)q.push([g.p[k],g.p[k+2]]);const h=hull(q),xs=h.map(v=>v[0]),zs=h.map(v=>v[1]);return {h,c:[(min(...xs)+max(...xs))/2,(min(...zs)+max(...zs))/2]}});
  rows.forEach(([y,o,fold],r)=>{const {h}=mids[r];let c=[0,0],w=0;for(let e=-2;e<=2;e++){const m=mids[min(rows.length-1,max(0,r+e))];c[0]+=m.c[0];c[1]+=m.c[1];w++}c=c.map(v=>v/w);
    const raw=[];for(let k=0;k<n;k++)raw.push(reach(h,c[0],c[1],2*PI*k/n));
    let R=raw.map((_,k)=>{let s=0,t=0;for(let e=-3;e<=3;e++){const m=4-abs(e);s+=m*raw[(k+e+n)%n];t+=m}return max(raw[k],s/t)});
    if(last&&y<belt-.05)R=R.map((v,k)=>max(v,last[k]*.965));last=R;
    R.forEach((v,k)=>{const a=2*PI*k/n,ph=seed*2.1,t=smooth(belt,hem,y),f=.55*sin(17*a+ph+1.3*sin(3*a+seed))+.45*sin(29*a+2*ph+1.7*sin(2*a));
      const rr=v+o+fold*(f-.2)+.03*t*sin(2*a+ph);p.push(c[0]+sin(a)*rr+sway*t*t,y+.018*t*t*sin(5*a+ph),c[1]+cos(a)*rr)})});
  // Turn the hem under, so that nobody sees through it.
  const m=rows.length;for(let k=0;k<n;k++){const e=3*((m-1)*n+k),c=mids[m-1].c;p.push(c[0]+sway+(p[e]-c[0]-sway)*.86,p[e+1]+.05,c[1]+(p[e+2]-c[1])*.86)}
  for(let r=0;r<m;r++)for(let k=0;k<n;k++){const a=r*n+k,b=r*n+(k+1)%n;i.push(a,a+n,b,b,a+n,b+n)}
  const strap=side=>{const x=side;return tube([[x,top-.03,.215],[x+.005,top+.06,.205],[x,1.62,.165],[x,1.675,.085],[x,1.64,.0],[x,1.55,-.085],[x,top-.02,-.115]],.017,8)};
  return join({p,i},strap(-.19),strap(.06));
}

// ---- The figures ----
const zeus=()=>keep(read('scans/zeus_artemision.glb'),()=>true);
const armR=(x,y)=>smooth(-.24,-.40,x)*smooth(1.30,1.42,y)*max(smooth(1.76,1.70,y),smooth(-.36,-.46,x)),foreR=(x,y)=>smooth(-.70,-.84,x)*smooth(1.30,1.42,y);
const armL=(x,y)=>smooth(.12,.27,x)*smooth(1.40,1.50,y)*max(smooth(1.76,1.70,y),smooth(.26,.36,x)),foreL=(x,y)=>smooth(.52,.66,x)*smooth(1.30,1.42,y);
const head=(x,y)=>smooth(1.68,1.76,y)*smooth(-.32,-.24,x)*smooth(.24,.16,x);
const shR=[-.27,1.585,.07],shL=[.14,1.60,.14],elR=[-.77,1.65,.11],elL=[.59,1.63,.12],neck=[-.07,1.70,.07];
// A grown man in a short belted tunic, from the striding bronze god. Angles are
// [about x, about y, about z] at each joint. Arms first, so that weights read
// the figure as it was scanned.
function hero({seed=1,right=[],foreright=[],left=[],foreleft=[],turn=0,nod=0,lean=0,helmet,young,flare,sway=0}={}){
  let g=zeus();const cloth=chiton(g,{top:1.45,belt:1.13,hem:.76,seed,flare,sway});
  if(helmet)g=join(keep(g,(x,y,z)=>!(y>1.74&&x>-.25&&x<.16||y>1.62&&x>-.10&&x<.16&&z>.145)),place(helm(),{at:[-.06,1.725,.085],yaw:PI/2-.35}));
  if(young)g=join(keep(g,(x,y,z)=>!(y>1.71&&x>-.25&&x<.16||y>1.62&&x>-.10&&x<.16&&z>.145)),place(youth(),{at:[-.065,1.69,.085],yaw:PI/2-.35}));
  if(young||helmet)g=join(g,tube([[-.085,1.585,.045],[-.07,1.66,.055],[-.065,1.75,.08]],[.085,.062,.062],12));
  const hands={right:[-1.02,1.94,.13],left:[1.02,1.585,.12]};
  const act=(at,angles,w,bones)=>{[X,Y,Z].forEach((axis,k)=>{const a=angles[k]??0;if(!a)return;g=bend(g,at,axis,a,w);for(const b of bones)hands[b]=rot(hands[b].map((v,c)=>v-at[c]),axis,a).map((v,c)=>v+at[c])})};
  act(elR,foreright,foreR,['right']);act(elL,foreleft,foreL,['left']);
  // Upper arms are chosen from the figure at rest, before any of them moved.
  const rest=zeus(),same=!helmet&&!young;
  const swing=(at,angles,w,bone)=>{[X,Y,Z].forEach((axis,k)=>{const a=angles[k]??0;if(!a)return;
    g={i:g.i,p:g.p.map((v,q)=>v)};const p=g.p;for(let q=0;q<p.length;q+=3){const s=same?w(rest.p[q],rest.p[q+1]):w(p[q],p[q+1]);if(s<=0)continue;const r=rot([p[q]-at[0],p[q+1]-at[1],p[q+2]-at[2]],axis,a*s);p[q]=r[0]+at[0];p[q+1]=r[1]+at[1];p[q+2]=r[2]+at[2]}
    hands[bone]=rot(hands[bone].map((v,c)=>v-at[c]),axis,a).map((v,c)=>v+at[c])})};
  swing(shR,right,armR,'right');swing(shL,left,armL,'left');
  if(turn)g=bend(g,neck,Y,turn,head);if(nod)g=bend(g,neck,Z,nod,head);
  g=join(g,cloth);
  if(lean){const w=(x,y)=>smooth(.92,1.30,y),at=[-.06,1.02,.05];g=bend(g,at,Z,lean,w);for(const k in hands)hands[k]=rot(hands[k].map((v,c)=>v-at[c]),Z,lean).map((v,c)=>v+at[c])}
  return {g,hands};
}
// A bearded head under a Corinthian helmet pushed back, neck at the origin.
const helm=()=>place(map(keep(read('scans/hermes_head.glb'),(x,y)=>y>.47),(x,y,z)=>[x,y-.62,z+.04]),{s:.262});
// A beardless head, neck at the origin.
const youth=()=>map(keep(read('scans/citizens/hero_demosthenes.glb'),(x,y,z)=>y>1.485&&abs(x+.017)<.125),(x,y,z)=>[(x+.017)*1.16,(y-1.495)*1.16,(z+.115)*1.16]);
const elder=()=>read('scans/sophocles_theatre.glb');
const animal=n=>read('pbr/models/animals/'+n+'.glb');
const spear=(a,b,r=.013)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d),at=t=>a.map((v,k)=>v+d[k]*t/l);return tube([a,at(l-.27),at(l-.26),at(l-.20),at(l-.07),b],[r,r*.9,.020,.031,.018,.002],6)};
const sword=(at,dir)=>{const l=hypot(...dir),q=t=>at.map((v,k)=>v+dir[k]*t/l);return join(tube([q(-.09),q(.05)],.017,7),tube([q(.04),q(.07)],.046,8),map(tube([q(.06),q(.30),q(.56),q(.68)],[.026,.032,.026,.003],8),(x,y,z)=>[x,y,z]))};
const shield=(at,yaw,r=.44)=>place(disc(r,.10),{at,pitch:PI/2,yaw});
const curl=(at,side,s=1)=>tube(Array.from({length:15},(_,k)=>{const a=k/14*5.4,r=(.085+.012*k/14)*s*(1-.45*k/14);return [at[0]+side*(.03+.085*k/14)*s,at[1]+cos(a)*r,at[2]-sin(a)*r]}),Array.from({length:15},(_,k)=>.030*s*(1-.82*k/14)),7);

const A={bronze:0,dark:1,marble:2,rock:3,gold:4,coat:5};
const works={
  // The four-horse chariot from the tenth of the Boiotian and Chalkidian
  // ransom, renewed after 446 (Hdt. 5.77; IG I3 501).
  quadriga(){
    const parts=[],h=animal('horse_standing');
    for(const [k,x] of [-1.02,-.36,.36,1.02].entries()){
      let g=bend(h,[0,1.05,.42],X,[-.10,.10,.02,-.16][k],(a,b,c)=>smooth(.30,.62,c)*smooth(.8,1.05,b));
      g=bend(g,[0,1.1,.4],Y,[-.28,.07,-.07,.28][k],(a,b,c)=>smooth(.42,.7,c)*smooth(.95,1.15,b));
      parts.push([A.bronze,place(g,{at:[x,0,1.0+[.10,0,.03,.12][k]]}),k===1||k===2?4200:4600]);
      parts.push([A.dark,place(tube([[-.115,1.16,.40],[-.17,1.0,.43],[0,.86,.52],[.17,1.0,.43],[.115,1.16,.40],[0,1.285,.33],[-.115,1.16,.40]],.016,6),{at:[x,0,1.0]})]);
    }
    const car=[];
    for(const s of [-1,1]){const w=[],at=[s*.74,.40,-.62];w.push(tube(Array.from({length:25},(_,k)=>[at[0],at[1]+.38*cos(k/24*2*PI),at[2]+.38*sin(k/24*2*PI)]),.026,7));for(let k=0;k<4;k++)w.push(tube([[at[0],at[1],at[2]],[at[0],at[1]+.37*cos(k*PI/2+.4),at[2]+.37*sin(k*PI/2+.4)]],.019,6));w.push(tube([[at[0]-.09,.40,-.62],[at[0]+.09,.40,-.62]],[.055,.045],9));car.push(...w)}
    car.push(tube([[-.78,.40,-.62],[.78,.40,-.62]],.027,7),place(box(1.02,.05,.78),{at:[0,.49,-.60]}));
    // Breastwork, with a rail that dips to the open back.
    const rail=Array.from({length:17},(_,k)=>{const a=(k/16-.5)*PI*1.18;return [.50*sin(a),1.24-.42*smooth(.55,1,abs(k/8-1)),-.62+.40*cos(a)]});
    car.push(tube(rail,.022,7));const wall={p:[],i:[]};for(const [x,y,z] of rail)wall.p.push(x,.50,z,x*.985,y,z*.99);for(let k=0;k<16;k++){const a=2*k;wall.i.push(a,a+1,a+2,a+1,a+3,a+2)}car.push(wall);
    car.push(tube([[0,.46,-.2],[0,.50,.5],[0,.86,1.15],[0,1.10,1.42]],.030,7),tube([[-.66,1.18,1.40],[-.36,1.27,1.40],[0,1.13,1.42],[.36,1.27,1.40],[.66,1.18,1.40]],.026,7));
    parts.push([A.bronze,join(car),2600]);
    for(const [k,x] of [-1.02,-.36,.36,1.02].entries())for(const s of [-1,1])parts.push([A.dark,tube([[x+s*.055,1.30,1.70],[x*.8+s*.07,1.30,1.25],[x*.35,1.32,.3],[(k-1.5)*.11+s*.03,1.24,-.20]],.007,4)]);
    return parts;
  },
  // Bronze by Strongylion, given by Chairedemos about 420 to 414: Greeks look
  // out of it (Paus. 1.23.8; the base survives, IG I3 895).
  horse(){
    let g=animal('horse_standing');g=bend(g,[0,1.05,.42],X,-.10,(a,b,c)=>smooth(.30,.62,c)*smooth(.8,1.05,b));
    const s=2.65,parts=[[A.bronze,place(g,{s}),7000]],bands=[];
    // Seams of the timbers it represents.
    for(const z of [-.46,-.26,-.06,.14,.32]){const q=[];for(let k=0;k<g.p.length;k+=3)if(abs(g.p[k+2]-z)<.05&&g.p[k+1]>.72&&g.p[k+1]<1.3)q.push([g.p[k],g.p[k+1]]);const h=hull(q),c=[0,1.0];bands.push(tube(Array.from({length:33},(_,k)=>{const a=k/32*2*PI,r=reach(h,c[0],c[1],a)+.003;return [r*sin(a)*s,(c[1]+r*cos(a))*s,z*s]}),.022,6))}
    parts.push([A.dark,join(bands)]);
    // A trap door in either flank, let down on its hinge.
    for(const side of [-1,1]){parts.push([A.dark,place(box(.05,.50,1.10),{at:[side*.50,2.60,-.12]})]);parts.push([A.bronze,place(box(.04,.58,1.12),{at:[side*.70,2.12,-.12],roll:side*.42})]);
      const looks=side<0?[[-.36,.1,0],[.16,-.2,1]]:[[-.36,-.15,1],[.14,.2,0]];
      for(const [z,turn,cap] of looks){const top=cap?helm():place(keep(zeus(),(x,y)=>y>1.66&&x>-.26&&x<.16),{at:[.05,-1.70,-.05]});
        parts.push([A.bronze,place(top,{at:[side*.63,2.53,z-.1],yaw:cap?(side>0?PI/2+turn:-PI/2+turn):(side>0?.3+turn:PI+.3+turn),s:cap?1.02:1.04}),900]);
        parts.push([A.dark,tube([[side*.50,2.39,z+.05],[side*.73,2.42,z+.08]],[.10,.045],8)]);}
      parts.push([A.dark,spear([side*.52,2.35,.22],[side*1.0,3.35,.40],.014)]);}
    return parts;
  },
  // "Theseus' fight with the Bull of Minos" (Paus. 1.24.1).
  minotaur(){
    const t=hero({seed:1,young:true,left:[0,.12,-.16],foreleft:[0,.1,.10],foreright:[0,0,-.25]});
    let m=hero({seed:4,right:[0,.2,1.15],foreright:[.2,0,.9],left:[0,.25,-.62],foreleft:[0,0,.75],lean:.10});
    let ox=keep(animal('ox_draft'),(x,y,z)=>z>.46&&y>.98);ox=place(ox,{at:[0,-1.16,-.56],s:1});
    let g=keep(m.g,(x,y,z)=>!(y>1.74&&x>-.30&&x<.16&&z>-.06));g=join(g,tube([[-.11,1.60,.03],[-.09,1.72,.05],[-.05,1.83,.075],[-.02,1.87,.09]],[.13,.125,.10,.05],14),place(ox,{at:[-.02,1.79,.09],yaw:PI/2-.30,s:.74}));
    g=place(mirror(g),{at:[1.42,0,.06],roll:-.09,yaw:.10});
    const p=g.attributes?.position?.array??g.p;let low=9;for(let i=1;i<p.length;i+=3)low=Math.min(low,p[i]);g=place(g,{at:[0,-low,0]});
    return [[A.bronze,t.g,5200],[A.bronze,g,5200],[A.dark,sword(t.hands.right,[.75,-.35,.05])]];
  },
  // Athena strikes Marsyas for picking up the flutes she threw down, by Myron
  // about 450 (Paus. 1.24.1; Pliny NH 34.57).
  marsyas(){
    const m=hero({seed:7,left:[.3,.45,-.95],foreleft:[0,.5,.5],nod:-.22,lean:.13,right:[0,-.1,-.05],flare:.05});
    const ears=[-1,1].map(s=>tube([[-.07+.0*s,1.885,.085+s*.085],[-.10,1.95,.085+s*.135],[-.125,1.99,.085+s*.13]],[.024,.022,.004],6)),tail=tube([[-.10,1.10,-.09],[-.24,1.02,-.24],[-.30,.82,-.30],[-.27,.60,-.31]],[.022,.05,.055,.012],8);
    const lean=g=>bend(g,[-.06,1.02,.05],Z,.13,(x,y)=>smooth(.92,1.30,y));
    const a=place(read('scans/athena_armed.glb'),{at:[-1.05,0,.12],yaw:PI/2-.55,s:.92});
    const flutes=[[-.06,0],[.10,.09]].map(([z,r],k)=>place(tube([[-.22,.018,0],[.22,.018,0]],.013,7),{at:[-.36,0,.22+z],yaw:.5+r*5+k*.3}));
    return [[A.bronze,place(mirror(join(m.g,lean(join(ears)),tail)),{at:[.72,0,0],yaw:.15}),5800],[A.bronze,a,5000],[A.dark,join(flutes)]];
  },
  // The bull of Marathon, which Theseus led to the goddess (Paus. 1.27.10).
  bull(){
    const t=hero({seed:3,young:true,left:[0,-.12,-.30],foreleft:[0,-.1,.12],right:[0,.25,1.02],foreright:[0,0,-.75],lean:-.05});
    const ox=place(bend(animal('ox_draft'),[0,1.1,.35],X,.26,(a,b,c)=>smooth(.25,.60,c)*smooth(.7,.95,b)),{at:[1.55,0,-.36],yaw:-PI/2+.10,s:.98});
    return [[A.bronze,t.g,5200],[A.bronze,ox,5200],[A.dark,tube([t.hands.right.map((v,k)=>v+[-.25,.16,0][k]),t.hands.right.map((v,k)=>v+[.55,-.42,.1][k])],[.034,.018],8)]];
  },
  // Theseus lifts the rock at Troizen and finds his father's sandals and
  // sword. All bronze but the rock (Paus. 1.27.8).
  rock(){
    const t=hero({seed:5,young:true,lean:-.62,left:[0,0,-.62],foreleft:[0,0,.35],right:[0,.25,1.95],foreright:[0,0,.75],nod:.2});
    const n=25,R=[1.05,.42,.62],s=lathe(Array.from({length:n},(_,k)=>[sin(k/(n-1)*PI)+1e-4,-cos(k/(n-1)*PI)]),40);
    const stone=map(s,(x,y,z)=>{const j=1+.13*sin(5.1*x+2.3*z)+.10*sin(4.3*z-3.1*y+1)+.07*sin(9*x*y+4)+.022*sin(17*x+5*y)*sin(13*z-8*y)+.012*sin(31*y+19*x)*sin(27*z);const q=v=>Math.sign(v)*abs(v)**.72;return [q(x)*R[0]*j*.92,q(y)*R[1]*j,q(z)*R[2]*j]});
    const sandals=[0,1].map(k=>place(map(lathe([[0,0],[1,0],[1,.3],[0,.3]],14),(x,y,z)=>[x*.055,y*.06,z*.14]),{at:[.72,.0,.03+.16*k],yaw:.3*k}));
    return [[A.bronze,t.g,6200],[A.rock,place(stone,{at:[1.30,.52,.10],roll:.46}),1200],[A.bronze,join(sandals)],[A.dark,sword([.52,.03,-.20],[.8,0,.25])]];
  },
  // Phrixos, carried to Kolchis by the ram, gives it to a god (Paus. 1.24.2).
  phrixos(){
    const t=hero({seed:6,young:true,left:[.1,-.25,-.55],foreleft:[0,-.2,.2],right:[0,.55,1.12],foreright:[0,.35,-1.0],nod:.12});
    let ram=relax(animal('sheep_alert'),6,.5,(x,y,z)=>y<.62&&z<.2);ram=place(ram,{s:1.22});ram=join(ram,curl([.06,.845,.325],1,1.15),curl([-.06,.845,.325],-1,1.15));
    return [[A.bronze,t.g,5200],[A.bronze,place(ram,{at:[1.02,0,-.12],yaw:-PI/2+.35}),4200],[A.dark,sword(t.hands.right,[.45,-.55,.1])]];
  },
  // "Prokne, already resolved about the boy, and Itys", given by Alkamenes
  // (Paus. 1.24.3). A marble woman with a child pressed to her knees was dug
  // up here (Acropolis Museum 1358).
  prokne(){
    let g=keep(read('scans/caryatid.glb'),(x,y)=>y<1.865);g=join(g,place(lathe([[.001,.13],[.05,.125],[.10,.10],[.135,.05],[.142,0],[.13,-.04]],24),{at:[-.017,1.855,-.028]}),place(lathe([[.001,.07],[.05,.06],[.075,0],[.05,-.06],[.001,-.07]],14),{at:[-.017,1.90,-.165],s:.95}));
    const boy=place(read('scans/citizens/citizen_demosthenes.glb'),{at:[.40,.055,.12],yaw:-.95,s:.59});
    return [[A.marble,g,6000],[A.marble,boy,3000]];
  },
  // Perikles by Kresilas: helmet pushed back (Paus. 1.25.1; Pliny NH 34.74).
  perikles(){const body=keep(elder(),(x,y,z)=>!(y>1.70&&x<.06));
    return [[A.bronze,join(body,place(helm(),{at:[-.075,1.675,-.02],yaw:-.35,s:1.04})),6000],[A.dark,spear([.42,.05,.17],[.36,2.45,.05])]]},
  // "Anakreon of Teos, like a man singing over his wine" (Paus. 1.25.1).
  anakreon(){let g=mirror(elder());g=bend(g,[.08,1.70,-.05],X,-.30,(x,y)=>smooth(1.66,1.76,y)*smooth(-.14,-.05,x));g=bend(g,[.08,1.70,-.05],Z,.18,(x,y)=>smooth(1.66,1.76,y)*smooth(-.14,-.05,x));
    // A barbitos: a tortoise shell, two long arms and a crossbar.
    const lyre=join(outward(map(lathe([[0,0],[.10,.012],[.135,.05],[.10,.095],[0,.11]],16),(x,y,z)=>[x,z*1.12,y])),tube([[-.09,.07,.04],[-.17,.24,.04],[-.19,.42,.04],[-.13,.60,.05],[-.10,.66,.05]],[.017,.017,.015,.013,.012],7),tube([[.09,.07,.04],[.17,.24,.04],[.19,.42,.04],[.13,.60,.05],[.10,.66,.05]],[.017,.017,.015,.013,.012],7),tube([[-.17,.61,.05],[.17,.61,.05]],.012,7),...Array.from({length:7},(_,k)=>tube([[(k-3)*.018,-.06,.115],[(k-3)*.026,.61,.055]],.0028,3)));
    return [[A.bronze,g,6000],[A.dark,place(lyre,{at:[-.27,1.18,.20],yaw:-.25,roll:.22})]]},
  // Diitrephes struck by arrows; his son Hermolykos gave it, Kresilas made it
  // (Paus. 1.23.3; IG I3 883).
  diitrephes(){const g=place(read('scans/citizens/citizen_hoplite.glb'),{s:.95}),arrow=(a,d)=>{const q=t=>a.map((v,k)=>v+d[k]*t);return join(tube([q(0),q(.62)],.0065,5),...[0,1,2].map(k=>{const u=k*PI/3;return tube([q(.52),q(.61)],[.016,.013],3)}))};
    return [[A.bronze,g,8500],[A.dark,join(arrow([.10,1.32,.14],[.25,.32,.9]),arrow([-.09,1.10,.16],[-.30,.22,.9]),arrow([.05,.92,.12],[.12,.40,.85]))]]},
  // Two warriors face to face by the Erechtheion, whom people call Erechtheus
  // and Eumolpos (Paus. 1.27.4).
  fighters(){const one=seed=>{const t=hero({seed,helmet:true,left:[0,.15,-.12],foreleft:[0,-.75,.25],foreright:[0,0,-.18],flare:.12}),h=t.hands.right;
      return [t.g,join(spear([h[0]-.85,h[1]+.12,h[2]],[h[0]+1.35,h[1]-.16,h[2]]),shield([.86,1.50,.40],PI/2-.55))]};
    const [a,sa]=one(2),[b,sb]=one(8);const other=g=>place(g,{at:[2.9,0,.55],yaw:PI});
    return [[A.bronze,a,5600],[A.dark,sa,900],[A.bronze,other(b),5600],[A.dark,other(sb),900]]},
  // The bull given by the council of the Areopagos (Paus. 1.24.2).
  ox(){return [[A.bronze,bend(animal('ox_draft'),[0,1.1,.35],Y,.30,(a,b,c)=>smooth(.30,.66,c)*smooth(.7,.95,b)),6500]]},
  // A living ox, for the precinct of Zeus Polieus (Paus. 1.24.4).
  zeusOx(){return [[A.coat,bend(animal('ox_draft'),[0,1.1,.35],X,.55,(a,b,c)=>smooth(.25,.60,c)*smooth(.7,.95,b)),5200]]},
  // Apollo, bronze, whom they call Parnopios, said to be by Pheidias: he
  // promised to drive the locusts away (Paus. 1.24.8).
  apollo(){const t=hero({seed:9,young:true,right:[0,.35,1.20],foreright:[0,.5,-.6],left:[0,-.3,-.30],foreleft:[0,-.1,.1],flare:.04}),h=t.hands.left;
    const bow=tube(curve([[0,-.64,.02],[0,-.55,-.045],[0,-.28,.045],[0,0,.03],[0,.28,.045],[0,.55,-.045],[0,.64,.02]],30),Array.from({length:31},(_,k)=>.017-.010*abs(k/15-1)**3),7);
    return [[A.bronze,t.g,5600],[A.dark,place(bow,{at:h,yaw:PI/2-.3})]]},
};

// ---- Finish: fewer triangles, smooth normals, shade in the folds. ----
function slim(g,target,error=.012){
  g=weld(g.p,g.i);if(!target||g.i.length/3<=target)return g;
  const [i]=simplifier.simplify(new Uint32Array(g.i),new Float32Array(g.p),3,Math.floor(target)*3,error,[]);
  return weld(g.p,[...i]);
}
function shade(p,i,crease=.60){
  const F=[],near=Array.from({length:p.length/3},()=>[]);
  for(let k=0;k<i.length;k+=3){const [a,b,c]=[3*i[k],3*i[k+1],3*i[k+2]],u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;F.push([n,n.map(q=>q/l)]);for(let e=0;e<3;e++)near[i[k+e]].push(k/3)}
  const N=[];for(let k=0;k<i.length;k++){const me=F[k/3|0][1],s=[0,0,0];for(const f of near[i[k]]){const [w,u]=F[f];if(u[0]*me[0]+u[1]*me[1]+u[2]*me[2]>crease)for(let c=0;c<3;c++)s[c]+=w[c]}const l=hypot(...s)||1;N.push(s.map(v=>v/l))}
  return N;
}
// Share of the sky a point sees, from rays against a coarse copy.
const rays=Array.from({length:40},(_,k)=>{const y=1-(k+.5)/40*1.25,r=sqrt(max(0,1-y*y)),a=k*2.39996;return [r*cos(a),y,r*sin(a)]});
function occluder(g){
  const T=[];for(let k=0;k<g.i.length;k+=3){const v=[0,1,2].map(e=>g.p.slice(3*g.i[k+e],3*g.i[k+e]+3));T.push({a:v[0],u:v[1].map((q,c)=>q-v[0][c]),v:v[2].map((q,c)=>q-v[0][c]),c:[0,1,2].map(c=>(v[0][c]+v[1][c]+v[2][c])/3)})}
  for(const t of T)t.r=max(...[[0,0,0],t.u,t.v].map(q=>hypot(...q.map((w,c)=>w+t.a[c]-t.c[c]))));
  const size=.35,cells=new Map();for(const t of T){const lo=t.c.map(v=>Math.floor((v-t.r)/size)),hi=t.c.map(v=>Math.floor((v+t.r)/size));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const q=x+','+y+','+z;(cells.get(q)??cells.set(q,[]).get(q)).push(t)}}
  const hit=(o,d,t)=>{const {u,v,a}=t,px=d[1]*v[2]-d[2]*v[1],py=d[2]*v[0]-d[0]*v[2],pz=d[0]*v[1]-d[1]*v[0],det=u[0]*px+u[1]*py+u[2]*pz;if(abs(det)<1e-10)return false;const s=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],b=(s[0]*px+s[1]*py+s[2]*pz)/det;if(b<0||b>1)return false;const qx=s[1]*u[2]-s[2]*u[1],qy=s[2]*u[0]-s[0]*u[2],qz=s[0]*u[1]-s[1]*u[0],c=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(c<0||b+c>1)return false;const l=(v[0]*qx+v[1]*qy+v[2]*qz)/det;return l>.012&&l<1.1};
  return (p,n)=>{const o=p.map((v,c)=>v+n[c]*.012);let open=0,all=0;for(const d of rays){const w=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(w<=.05)continue;all+=w;if(d[1]<0&&o[1]<-d[1]*1.1){open+=.45*w;continue}
    let block=false;const seen=new Set();for(let l=.02;l<1.1&&!block;l+=size*.45){const key=d.map((v,c)=>Math.floor((o[c]+v*l)/size)).join(',');if(seen.has(key))continue;seen.add(key);for(const t of cells.get(key)??[])if(hit(o,d,t)){block=true;break}}if(!block)open+=w}return all?open/all:1};
}
const head8=[],chunks=[],pictures=[];let at=0;
for(const [name,make] of Object.entries(works)){
  if(process.argv[3]&&!process.argv[3].split(',').includes(name))continue;
  let parts=make();
  // The middle of the feet stands over the middle of the base.
  const f=[1e9,-1e9,1e9,-1e9];for(const [,g] of parts)for(let k=0;k<g.p.length;k+=3)if(g.p[k+1]<.2){f[0]=min(f[0],g.p[k]);f[1]=max(f[1],g.p[k]);f[2]=min(f[2],g.p[k+2]);f[3]=max(f[3],g.p[k+2])}
  parts=parts.map(([a,g,t])=>[a,place(g,{at:[-(f[0]+f[1])/2,0,-(f[2]+f[3])/2]}),t]);
  const seen=occluder(join(parts.map(([,g,t])=>slim(g,t?t*.35:0,.05)))),entry={name,feet:[f[1]-f[0],f[3]-f[2]].map(v=>+v.toFixed(2))};
  for(const level of ['near','far']){
    const P=[],N=[],O=[],K=[];
    for(const [stuff,g0,target] of parts){
      const g=slim(g0,level==='near'?target:max(60,(target??g0.i.length/3)*.13),level==='near'?.012:.12);const n=shade(g.p,g.i,level==='near'?.55:.2),cache=new Map();
      g.i.forEach((v,k)=>{const q=g.p.slice(3*v,3*v+3),m=n[k],key=v+':'+m.map(t=>round(t*4)).join();P.push(...q);N.push(...m);let o=cache.get(key);if(o===undefined)cache.set(key,o=seen(q,m));O.push(o);K.push(stuff)});
    }
    const lo=[0,1,2].map(c=>{let v=1e9;for(let k=c;k<P.length;k+=3)v=min(v,P[k]);return v}),hi=[0,1,2].map(c=>{let v=-1e9;for(let k=c;k<P.length;k+=3)v=max(v,P[k]);return v}),span=max(...hi.map((v,c)=>v-lo[c]));
    // Corners are shared where position, normal, shade and stuff agree.
    const table=new Map(),V=[],I=[];for(let k=0;k<O.length;k++){const r=[0,1,2].map(c=>round((P[3*k+c]-lo[c])/span*65535)).concat([0,1,2].map(c=>round(N[3*k+c]*127)),round(O[k]*255),K[k]),key=r.join();let e=table.get(key);if(e===undefined){table.set(key,e=V.length);V.push(r)}I.push(e)}
    const n=V.length;if(n>65535)throw Error(name);const buf=Buffer.alloc(n*12+I.length*2+(I.length&1)*2);V.forEach((r,k)=>{for(let c=0;c<3;c++)buf.writeUInt16LE(r[c],k*6+c*2);for(let c=0;c<3;c++)buf.writeInt8(r[3+c],n*6+k*4+c);buf.writeUInt8(r[6],n*6+k*4+3);buf.writeUInt8(r[7],n*10+k)});I.forEach((v,k)=>buf.writeUInt16LE(v,n*12+k*2));
    entry[level]={at,n,m:I.length,lo:lo.map(v=>+v.toFixed(4)),span:+span.toFixed(5)};chunks.push(buf);at+=buf.length;
    if(level==='near'){entry.size=hi.map((v,c)=>+(v-lo[c]).toFixed(2));pictures.push([name,P,K,O])}else pictures.push([name+' far',P,K,O]);
  }
  head8.push(entry);console.log(name,entry.near.m/3,entry.far.m/3,entry.size.join(' x '),'feet',entry.feet.join(' x '),'from',entry.near.lo.join(' '));
}
const json=Buffer.from(JSON.stringify(head8)),pad=Buffer.alloc((4-(json.length+4)%4)%4,32),size=Buffer.alloc(4);size.writeUInt32LE(json.length+pad.length);
const out=Buffer.concat([size,json,pad,...chunks]);if(!process.argv[3])writeFileSync(new URL('../src/data/summit-gifts.bin',import.meta.url),out);
console.log((out.length/1024).toFixed(0)+' KB');
if(process.argv[2]){
  const {sheet}=await import('./figure-sheet.mjs'),tone=[[.62,.44,.24],[.40,.27,.15],[1,.97,.9],[.65,.62,.58],[.9,.7,.2],[.55,.4,.28]];
  sheet(process.argv[2],pictures.filter(([n])=>!n.endsWith('far')).flatMap(([n,P,K,O])=>(process.argv[3]?[0,1.1,3.14,4.4]:[.45]).map(a=>[P,a,{col:t=>tone[K[3*t]].map(v=>v*(.35+.75*O[3*t]))}])),4,process.argv[3]?480:420);
}
