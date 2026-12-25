// What was painted in the sunk field of a gravestone that has no carved picture. Most Attic stones of the late fifth
// century were painted and many only painted: the vessel of the unmarried dead, a lekythos on the steps of a tomb with
// sashes and a wreath, a palmette on its tendrils, the shield of a soldier, a woman's mirror and wool basket. The
// objects are those of white-ground lekythoi and stelai of the time; which grave bears which is ours.
import {BufferAttribute,BufferGeometry,Color,ShapeUtils,Vector2} from 'three';

// Mineral colours, a little chalky after some years of weather.
const ink=hex=>new Color(hex).toArray(),C={white:ink(0xe6dcc6),dark:ink(0x2b2723),red:ink(0x9a3f2b),ochre:ink(0xc08a3c),green:ink(0x57704a),blue:ink(0x3f6184),rose:ink(0xc07a66),bronze:ink(0xa9772f)};
/** Grounds of the field: blue, dark red, ochre buff, grey green, bare stone. */
export const grounds=[0x44617c,0x7d3a2c,0xb0895a,0x5c6d5a,0xd9cfbb];

// A supple line through a few points, as a brush draws it.
const supple=(p,k=4)=>p.length<4?p:p.slice(1).flatMap((b,i)=>{const a=p[i],o=p[Math.max(0,i-1)],d=p[Math.min(p.length-1,i+2)];
  return Array.from({length:k},(_,j)=>{const t=(j+(i?1:0))/(i?k:k-1);return [0,1].map(n=>.5*(2*a[n]+(b[n]-o[n])*t+(2*o[n]-5*a[n]+4*b[n]-d[n])*t*t+(3*a[n]-o[n]-3*b[n]+d[n])*t**3))})});
// Everything lies in the field: x -.38 to .38, y 0 to 1.56, each stroke a hair before the one under it.
function sheet(){
  const pos=[],col=[];let z=0;
  const fill=(points,c)=>{
    z+=.0004;const p=points.map(([x,y])=>new Vector2(x,y));if(ShapeUtils.isClockWise(p))p.reverse();
    for(const t of ShapeUtils.triangulateShape(p,[]))for(const i of t){pos.push(p[i].x,p[i].y,z);col.push(...c)}
  };
  // A stroke of the brush along a line, thinner at its ends when `taper`.
  const line=(points,w,c,taper=0,hard=points.length>10)=>{
    if(!hard)points=supple(points);
    const n=points.length,a=[],b=[];
    points.forEach(([x,y],i)=>{
      const [p,q]=[points[Math.max(0,i-1)],points[Math.min(n-1,i+1)]],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,t=i/(n-1),k=w/2*(1-taper*Math.abs(2*t-1)**2);
      a.push([x-dy/l*k,y+dx/l*k]);b.unshift([x+dy/l*k,y-dx/l*k]);
    });
    z+=.0004;const m=[...a,...b],e=m.length;for(let i=0;i<n-1;i++)for(const k of [e-1-i,e-2-i,i,i,e-2-i,i+1]){pos.push(...m[k],z);col.push(...c)}
  };
  const disc=(x,y,r,c,ry=r)=>fill(Array.from({length:28},(_,i)=>[x+r*Math.cos(i/14*Math.PI),y+ry*Math.sin(i/14*Math.PI)]),c);
  const arc=(x,y,r,a,b,n=20,ry=r)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [x+r*Math.cos(t),y+ry*Math.sin(t)]});
  // A body turned on the wheel, from its half profile.
  const vessel=(x,y,k,half,c)=>{half=[half[0],...supple(half.slice(1,-1),3),half.at(-1)];return fill([...half.map(([r,h])=>[x+r*k,y+h*k]),...half.slice().reverse().map(([r,h])=>[x-r*k,y+h*k])],c)};
  const leaf=(x,y,a,l,w,c)=>{const s=Math.sin(a),d=Math.cos(a),q=(u,v)=>[x+d*u-s*v,y+s*u+d*v];fill([[0,0],[.3,.42],[.62,.40],[1,0],[.62,-.40],[.3,-.42]].map(([u,v])=>q(u*l,v*w)),c)};
  // A sash hung over a nail, its ends swaying a little.
  const sash=(x,y,l,c,e)=>{for(const s of [-1,1]){const p=Array.from({length:11},(_,i)=>{const t=i/10;return [x+s*(.012+.030*t)+.010*Math.sin(t*7+s),y-l*t*(s<0?1:.86)]});line(p,.034,c);line(p,.008,e);const [u,v]=p[10];for(const k of [-1,0,1])line([[u+k*.012,v],[u+k*.016,v-.045]],.004,c)}disc(x,y,.016,c)};
  const wreath=(x,y,r)=>{for(const s of [-1,1])for(let i=0;i<11;i++){const t=-Math.PI/2+s*(.18+i*.262),a=t+s*Math.PI/2;for(const k of [-1,1])leaf(x+r*Math.cos(t),y+r*Math.sin(t),a+k*.55,.062,.026,i%3?C.green:C.ochre)}line(arc(x,y,r,-Math.PI/2+.12,Math.PI*1.5-.12,36),.007,C.dark)};
  return {fill,line,disc,arc,vessel,leaf,sash,wreath,done(){
    const g=new BufferGeometry(),n=pos.length/3,normal=new Float32Array(pos.length),uv=new Float32Array(2*n);
    for(let i=0;i<n;i++){normal[3*i+2]=1;uv[2*i]=pos[3*i]+.5;uv[2*i+1]=pos[3*i+1]}
    g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new BufferAttribute(normal,3));
    g.setAttribute('uv',new BufferAttribute(uv,2));g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));return g;
  }};
}
const lekythos=[[.13,0],[.13,.03],[.05,.05],[.12,.12],[.17,.30],[.18,.52],[.17,.60],[.06,.68],[.045,.86],[.09,.90],[.10,.98]],
  loutrophoros=[[.12,0],[.12,.04],[.05,.10],[.12,.30],[.17,.50],[.17,.60],[.10,.70],[.055,.78],[.05,1.08],[.13,1.16],[.14,1.19]];
const drawings=[
  s=>{ // The tall vessel for the wedding bath, set on the grave of one who died unmarried.
    s.vessel(0,.10,1.02,loutrophoros,C.white);
    for(const e of [-1,1])s.line([[e*.06,1.17],[e*.17,1.14],[e*.19,.98],[e*.17,.84],[e*.13,.76]],.022,C.white);
    for(const [y,w] of [[.71,.345],[.735,.33],[.40,.24]])s.line([[-w/2,y],[w/2,y]],.011,C.red);
    for(let i=0;i<9;i++)s.line([[-.125+i*.031,.43],[-.145+i*.036,.56]],.006,C.dark,.8);
    for(let i=0;i<7;i++)s.leaf(-.105+i*.035,.62,Math.PI/2,.07,.026,C.dark);
    s.sash(-.29,1.44,.60,C.red,C.white);s.sash(.29,1.44,.54,C.ochre,C.dark);
  },
  s=>{ // A lekythos on the steps of a tomb.
    s.fill([[-.34,.02],[.34,.02],[.34,.11],[-.34,.11]],C.white);s.fill([[-.25,.115],[.25,.115],[.25,.20],[-.25,.20]],C.white);
    s.vessel(0,.205,.74,lekythos,C.white);s.line([[.045,.82],[.12,.80],[.125,.70],[.105,.63]],.016,C.white);
    s.vessel(0,.205+.60*.74,.74,[[.17,0],[.06,.08],[.045,.26],[.09,.30],[.10,.38]],C.dark);
    for(const y of [.60,.62,.34])s.line([[-.128,y],[.128,y]],.007,C.dark);
    s.line([[-.03,.38],[-.035,.46],[-.02,.55]],.016,C.red,.4);s.line([[.045,.37],[.035,.47],[.05,.555]],.016,C.blue,.4);
    s.wreath(0,1.24,.155);s.sash(-.28,1.36,.62,C.rose,C.white);s.sash(.28,1.36,.66,C.red,C.ochre);
  },
  s=>{ // Palmette over two tendrils.
    for(const e of [-1,1]){
      s.line([[e*.02,.10],[e*.10,.30],[e*.25,.46],[e*.27,.66],[e*.17,.76],[e*.085,.70],[e*.10,.61],[e*.16,.63]],.022,C.ochre);
      s.leaf(e*.13,.34,e>0?-.25:Math.PI+.25,.16,.05,C.green);
    }
    for(let i=-4;i<=4;i++)s.leaf(.035*i/4,.80,Math.PI/2-i*.29,.50-.035*Math.abs(i)*1.6,.085,i&1?C.red:C.white);
    s.disc(0,.80,.062,C.ochre);s.disc(0,.80,.030,C.dark);
    for(let i=0;i<8;i++){const x=-.34+i*.089;s.line([[x,.035],[x,.085],[x+.06,.085],[x+.06,.052],[x+.032,.052]],.010,C.white,0,true)}
  },
  s=>{ // Shield, spear and cap of a soldier.
    s.line([[.27,.04],[.24,1.42]],.017,C.bronze);s.leaf(.2405,1.40,Math.PI/2+.02,.13,.045,C.white);
    s.disc(-.045,.62,.285,C.bronze);s.disc(-.045,.62,.245,C.red);
    for(let i=0;i<12;i++)s.leaf(-.045,.62,i*Math.PI/6,.19,.055,i&1?C.white:C.ochre);s.disc(-.045,.62,.045,C.dark);
    s.fill([...s.arc(-.06,1.13,.135,0,Math.PI,16,.20),[-.215,1.10],[.095,1.10]],C.white);s.line([[-.215,1.115],[.095,1.115]],.012,C.dark);
    s.sash(-.31,1.45,.40,C.ochre,C.red);
  },
  s=>{ // Mirror and wool basket.
    s.vessel(0,.06,1,[[.10,0],[.10,.02],[.13,.18],[.20,.36],[.21,.38]],C.ochre);
    for(let i=0;i<4;i++)s.line([[-.115-.018*i,.13+.075*i],[-.05,.16+.075*i],[.05,.13+.075*i],[.115+.018*i,.16+.075*i]],.009,C.dark);
    for(const [x,c] of [[-.11,C.white],[0,C.rose],[.10,C.white]])s.disc(x,.455,.062,c,.045);
    s.line([[.02,.62],[.02,.86]],.024,C.bronze);s.disc(.02,1.02,.155,C.bronze);s.disc(.02,1.02,.128,C.white);
    s.sash(-.28,1.40,.56,C.red,C.white);s.sash(.30,1.40,.50,C.blue,C.white);
  },
];
export const paintings=drawings.length;
const cache=new Map();
/** The painting in the field as flat strokes with vertex colours, 1.56 m high, its foot at the origin, facing +z. */
export function gravePainting(kind){
  if(!cache.has(kind)){const s=sheet();drawings[kind](s);cache.set(kind,s.done())}
  return cache.get(kind);
}
