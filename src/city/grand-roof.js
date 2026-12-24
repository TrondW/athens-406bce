// Tiled roofs of the larger houses: ranges round a court, hipped at the street
// corners, with valleys at the corners of the court, and hipped blocks that
// stand higher. All planes have one pitch, so every ridge and valley closes by
// itself. Laconian or Corinthian tiles, edge tiles towards the street and a
// gutter with spouts round the court are CONJECTURE for these houses; the forms
// are those of fifth-century Attic roofs.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {boxC,tube} from '../arch/geom.js';

// Half planes f(x,z)=a*x+b*z+c, kept where f>=0.
const cut=(poly,[a,b,c])=>{
  const out=[],f=([x,z])=>a*x+b*z+c;
  poly.forEach((p,i)=>{
    const q=poly[(i+1)%poly.length],u=f(p),v=f(q);
    if(u>=0)out.push(p);
    if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  });
  return out;
};
const less=(p,q)=>p.map((v,i)=>v-q[i]),size=poly=>Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
// Distances inward from the four sides of a rectangle, and outward from a court.
const inward=([l,t,r,b])=>[[1,0,-l],[-1,0,r],[0,1,-t],[0,-1,b]];
const outward=([l,t,r,b])=>[[-1,0,l],[1,0,-r],[0,-1,t],[0,1,-b]];

// {rect, court?, holes?, y, pitch} -> planes: {poly:[[x,z]…], d (distance function), n (uphill), inner}
export function roofPlanes({rect,court,holes=[]}){
  const O=inward(rect),I=court?outward(court):[],whole=[[rect[0],rect[1]],[rect[2],rect[1]],[rect[2],rect[3]],[rect[0],rect[3]]],out=[];
  const add=(d,inner,tests)=>{
    let list=[tests.reduce(cut,whole)];
    for(const [l,t,r,b] of holes)list=list.flatMap(p=>{
      const parts=[];let rest=p;
      for(const h of [[-1,0,l],[1,0,-r],[0,-1,t],[0,1,-b]]){parts.push(cut(rest,h));rest=cut(rest,h.map(v=>-v))}
      return parts;
    });
    for(const poly of list)if(poly.length>2&&size(poly)>.01)out.push({poly,d,n:[d[0],d[1]],inner});
  };
  O.forEach((d,i)=>{
    const own=O.filter((_,j)=>j!==i).map(o=>less(o,d));
    if(!I.length)add(d,false,own);
    else I.forEach((m,k)=>add(d,false,[...own,...I.filter((_,j)=>j!==k).map(o=>less(m,o)),less(m,d)]));
  });
  I.forEach((d,i)=>add(d,true,[d,...I.filter((_,j)=>j!==i).map(o=>less(d,o)),...O.map(o=>less(o,d))]));
  return out;
}
export const roofHeight=(d,y,pitch)=>([x,z])=>y+pitch*(d[0]*x+d[1]*z+d[2]);

// The closed tile bed as one mesh, with its underside, and the bare edge of the eaves.
export function roofBed(roofs){
  const at=[],uv=[],index=[],normal=[];
  const quad=(q,t,n)=>{const k=at.length/3;q.forEach((p,i)=>{at.push(...p);uv.push(...t[i]);normal.push(...n)});for(let i=2;i<q.length;i++)index.push(k,k+i-1,k+i)};
  for(const r of roofs)for(const {poly,d,n} of roofPlanes(r)){
    const h=roofHeight(d,r.y,r.pitch),l=Math.hypot(1,r.pitch),up=[-n[0]*r.pitch/l,1/l,-n[1]*r.pitch/l];
    // Counterclockwise seen from above.
    const area=poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0),ring=area>0?[...poly].reverse():poly;
    const chart=([x,z])=>[Math.abs(n[0])>.5?z:x,(d[0]*x+d[1]*z+d[2])*l];
    quad(ring.map(p=>[p[0],h(p),p[1]]),ring.map(chart),up);
    const under=[...ring].reverse();
    quad(under.map(p=>[p[0],h(p)-.09,p[1]]),under.map(chart),up.map(v=>-v));
    ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length],low=v=>Math.abs(d[0]*v[0]+d[1]*v[1]+d[2])<1e-6;
      if(low(p)&&low(q)&&Math.hypot(p[0]-q[0],p[1]-q[1])>.01)quad([[p[0],h(p)-.09,p[1]],[q[0],h(q)-.09,q[1]],[q[0],h(q),q[1]],[p[0],h(p),p[1]]],[[0,0],[1,0],[1,.1],[0,.1]],[-n[0],0,-n[1]]);
    });
  }
  const g=new BufferGeometry();
  for(const [k,v,s] of [['position',at,3],['normal',normal,3],['uv',uv,2]])g.setAttribute(k,new Float32BufferAttribute(v,s));
  g.setIndex(index);return g;
}
const tone=v=>[v,0,0,0];
// Rounded cover tiles over the seams of the pans, laid from the eaves up.
export function* coverTiles(m,roofs,random){
  const PITCH=.47,LONG=.60;
  for(const r of roofs)for(const {poly,d,n} of roofPlanes(r)){
    const h=roofHeight(d,r.y,r.pitch),across=Math.abs(n[0])>.5?1:0;
    const range=poly.map(p=>p[across]),lo=Math.min(...range),hi=Math.max(...range);
    for(let k=Math.ceil(lo/PITCH);k*PITCH<=hi;k++){
      const s=k*PITCH+.004,ends=[];
      poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=p[across]-s,b=q[across]-s;if(a*b<0){const t=a/(a-b),x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;ends.push(d[0]*x+d[1]*z+d[2])}});
      if(ends.length<2)continue;
      const u0=Math.min(...ends),u1=Math.max(...ends),place=u=>across?[(u-d[2])*d[0],s]:[s,(u-d[2])*d[1]];
      for(let i=Math.floor(u0/LONG);i*LONG<u1;i++){
        const a=Math.max(u0,i*LONG-(i?.035:0)),b=Math.min(u1,(i+1)*LONG);if(b-a<.05)continue;
        const shade=.80+.30*random(),wide=.082+.008*random();
        const ring=(u,big,lift)=>{const p=place(u),y=h(p);return [0,1,2,3].map(j=>{const t=j*Math.PI/3,o=-Math.cos(t)*wide*big,e=Math.sin(t)*wide*.92*big+lift;return across?[p[0],y+e,p[1]+o]:[p[0]+o,y+e,p[1]]})};
        const A=ring(a,1.12,.022),B=ring(b,.95,.002),out=[0,1,0];
        for(let j=0;j<3;j++){
          const c=-Math.cos((j+.5)*Math.PI/3);out[across?2:0]=c*1.2;out[1]=Math.sin((j+.5)*Math.PI/3);out[across?0:2]=0;
          const q=[A[j],B[j],B[j+1],A[j+1]],e1=q[1].map((v,w)=>v-q[0][w]),e2=q[3].map((v,w)=>v-q[0][w]);
          const cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
          m.quadP(...(cr[0]*out[0]+cr[1]*out[1]+cr[2]*out[2]>0?q:[q[3],q[2],q[1],q[0]]),tone(shade*(j===1?1:.86)));
        }
      }
      if(k%12===0)yield;
    }
    yield;
  }
}
// Ridge and hip caps, wherever two planes meet and both fall away.
export function ridgeCaps(m,roofs,random){
  for(const r of roofs){
    const planes=roofPlanes(r),top=p=>Math.max(-Infinity,...planes.filter(({poly})=>inside(poly,p)).map(({d})=>roofHeight(d,r.y,r.pitch)(p))),done=new Set();
    for(const {poly,d} of planes)poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<.12)return;
      const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2],key=mid.map(v=>v.toFixed(2)).join();if(done.has(key))return;
      const s=[-(q[1]-p[1])/L*.05,(q[0]-p[0])/L*.05],h=roofHeight(d,r.y,r.pitch)(mid),a=top([mid[0]+s[0],mid[1]+s[1]]),b=top([mid[0]-s[0],mid[1]-s[1]]);
      if(!(a<h-.004&&b<h-.004&&a>-1e9&&b>-1e9))return;
      done.add(key);
      const f=roofHeight(d,r.y,r.pitch),count=Math.max(1,Math.round(L/.55)),yaw=Math.atan2(-(q[1]-p[1]),q[0]-p[0]),rise=f(q)-f(p);
      m.push().translate(p[0],f(p)+.045,p[1]).rotateY(yaw).rotateZ(Math.atan2(rise,L));
      const step=Math.hypot(L,rise)/count;
      for(let k=0;k<count;k++)boxC(m,(k+.5)*step,.012*(k%2),0,step+.02,.13,.24,.045,tone(.86+.2*random()));
      m.pop();
    });
  }
}
function inside(poly,[x,z]){let s=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],c=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(c)<1e-7)continue;if(s&&Math.sign(c)!==s)return false;s=Math.sign(c)}return true}

// Edge tiles with a painted palmette along the street, and the gutter of the
// court with its spouts. `paint` takes tinted triangles.
export function eaves(clay,paint,{rect,court,y,holes=[]},tint){
  const free=(x,z)=>!holes.some(([l,t,r,b])=>x>l&&x<r&&z>t&&z<b);
  const [l,t,r,b]=rect;
  for(const [x0,z0,x1,z1,nx,nz] of [[l,b,r,b,0,1],[r,b,r,t,1,0],[r,t,l,t,0,-1],[l,t,l,b,-1,0]]){
    const L=Math.hypot(x1-x0,z1-z0),n=Math.floor(L/.47);
    for(let i=0;i<=n;i++){
      const s=(L-n*.47)/2+i*.47,x=x0+(x1-x0)*s/L,z=z0+(z1-z0)*s/L;if(!free(x,z))continue;
      paint.push().translate(x+nx*.012,y-.02,z+nz*.012).rotateY(Math.atan2(nx,nz));
      // A pointed shield: seven rays on a dark ground.
      const rim=[[-.085,0],[-.092,.10],[-.06,.18],[0,.225],[.06,.18],[.092,.10],[.085,0]];
      for(let k=0;k+1<rim.length;k++){const [a,c]=[rim[k],rim[k+1]];
        paint.triP([0,.03,.014],[c[0],c[1],.004],[a[0],a[1],.004],tint.ground);
        paint.triP([0,.03,-.03],[a[0],a[1],-.03],[c[0],c[1],-.03],tint.clay);
        paint.quadP([a[0],a[1],.004],[c[0],c[1],.004],[c[0],c[1],-.03],[a[0],a[1],-.03],tint.clay)}
      for(let k=0;k<7;k++){const w=(k-3)*.42,q=(k===3?.17:.145-.012*Math.abs(k-3)),X=Math.sin(w),Y=Math.cos(w);
        paint.triP([-Y*.006,.035+X*.006,.018],[Y*.006,.035-X*.006,.018],[X*q+0,.035+Y*q,.011],k%2?tint.pale:tint.red)}
      paint.pop();
    }
  }
  if(!court)return [];
  const [cl,ct,cr,cb]=court,spouts=[];
  for(const [x0,z0,x1,z1,nx,nz] of [[cl,ct,cr,ct,0,1],[cl,cb,cr,cb,0,-1],[cl,ct,cl,cb,1,0],[cr,ct,cr,cb,-1,0]]){
    const L=Math.hypot(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2;
    clay.push().translate(mx,y,mz).rotateY(Math.atan2(nx,nz));
    boxC(clay,0,.035,.035,L+.14,.17,.05,.008,tone(1.02));boxC(clay,0,.128,.045,L+.17,.03,.075,.006,tone(1.1));
    clay.pop();
    paint.push().translate(mx,y,mz).rotateY(Math.atan2(nx,nz));
    // A running key in dark paint on the pale face.
    const w=.15,n=Math.floor(L/w);
    paint.quadP([-L/2,-.03,.0605],[L/2,-.03,.0605],[L/2,.10,.0605],[-L/2,.10,.0605],tint.pale);
    for(let i=0;i<n;i++)for(const [a,c,e,f] of [[0,0,.13,.012],[0,0,.014,.085],[0,.073,.10,.085],[.086,.030,.10,.085],[.045,.030,.10,.042]]){
      const s=-L/2+(L-n*w)/2+i*w;paint.quadP([s+a,-.012+c,.0615],[s+e,-.012+c,.0615],[s+e,-.012+f,.0615],[s+a,-.012+f,.0615],i%9===4?tint.red:tint.ground)}
    paint.pop();
    const count=Math.round(L/2.4);
    for(let i=0;i<count;i++){const s=(i+.5)/count,x=x0+(x1-x0)*s+nx*.05,z=z0+(z1-z0)*s+nz*.05;spouts.push([x,z]);
      tube(clay,(q,o)=>{o[0]=x+nx*.26*q;o[1]=y+.02-.045*q*q;o[2]=z+nz*.26*q},.045,4,10);
      boxC(clay,x+nx*.02,y+.02,z+nz*.02,.15,.15,.09,.03,tone(.95));
    }
  }
  return spouts;
}
