// Vessels, lamps, stands, tripods, shields and furniture legs that a visitor
// sees from a metre away. Every maker returns plain geometry: metres, foot at
// y = 0, front towards +z. The caller gives the material and the place.
//
// Forms: G. M. A. Richter and M. J. Milne, Shapes and Names of Athenian Vases
// (1935); R. H. Howland, Greek Lamps and their Survivals, Agora IV (1958),
// types 21-25; Richter, The Furniture of the Greeks, Etruscans and Romans
// (1966). Phialai with bosses, oinochoai, lampstands and shields are named in
// the treasure lists of the Parthenon and the Opisthodomos (IG I3 292-362).
// Cited from general knowledge; which piece stands where is conjectural.
import {BufferAttribute,BufferGeometry,CatmullRomCurve3,LatheGeometry,Shape,ShapeUtils,Vector2,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau=2*Math.PI;
const V=p=>new Vector3(...p);
const join=parts=>{const g=mergeGeometries(parts.map(p=>{const q=p.index?p.toNonIndexed():p;for(const n of Object.keys(q.attributes))if(n!=='position'&&n!=='normal')q.deleteAttribute(n);return q}));return g};

// Three grades of the same shapes: 1 for an arm's length, .6 for a street, and
// coarse(()=>model()) for what stands farther off.
let grade=1;
export function coarse(make,to=.36){const old=grade;grade=to;try{return make()}finally{grade=old}}
const sidesOf=n=>grade===1?n:Math.max(8,Math.round(n*grade)),stepOf=n=>grade===1?n:grade>.5?Math.min(n,2):1;

// An outline of [radius, height] points as smooth runs. A third value 1 ends
// a run, so that a lip or a foot keeps its crisp edge in the light.
export function outline(points,step=4){
  const runs=[];let run=[points[0]];
  const flush=()=>{
    if(run.length<3)runs.push(run.map(p=>[p[0],p[1]]));
    else{const c=new CatmullRomCurve3(run.map(p=>new Vector3(p[0],p[1],0)),false,'centripetal'),n=(run.length-1)*step,out=[];for(let i=0;i<=n;i++){const q=c.getPoint(i/n);out.push([Math.max(0,q.x),q.y])}runs.push(out)}
  };
  for(const p of points.slice(1)){run.push(p);if(p[2]){flush();run=[p]}}
  if(run.length>1)flush();
  return runs;
}
// Thrown or spun form. `lobes` presses gadroons into it by `depth(r, y)`.
export function spun(points,{sides=40,step=4,lobes=0,depth}={}){
  sides=sidesOf(sides);if(grade<1)lobes=0;
  const seg=lobes?lobes*Math.max(4,Math.round(sides/lobes)):sides;
  return join(outline(points,stepOf(step)).map(line=>{
    const g=new LatheGeometry(line.map(p=>new Vector2(...p)),seg);if(!lobes)return g;
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<1e-5)continue;const k=1+depth(r,p.getY(i))*Math.cos(lobes*Math.atan2(x,z))/r;p.setX(i,x*k);p.setZ(i,z*k)}
    return closed(g,seg,line.length);
  }));
}
// Normals of a reshaped lathe, the same on both sides of its seam.
function closed(g,seg,m){
  g.computeVertexNormals();const n=g.attributes.normal,v=new Vector3();
  for(let j=0;j<m;j++){const a=j,b=seg*m+j;v.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  return g;
}
// A pulled or cast bar: width across the path, thickness, and swelling ends.
export function bar(points,width,{thick=width,n=18,sides=9,ends=.35,taper=0,cap=true}={}){
  n=Math.max(3,Math.round(n*(grade<.5?.3:grade)));sides=Math.max(4,Math.round(sides*(grade<.5?.5:grade)));
  const c=new CatmullRomCurve3(points.map(V),false,'centripetal'),f=c.computeFrenetFrames(n,false),p=[],idx=[];
  for(let i=0;i<=n;i++){
    const t=i/n,q=c.getPointAt(t),s=(1+ends*Math.pow(Math.abs(2*t-1),5))*(1-taper*t);
    for(let j=0;j<sides;j++){const a=j/sides*tau,u=Math.cos(a)*thick*s,v=Math.sin(a)*width*s;p.push(q.x+f.normals[i].x*u+f.binormals[i].x*v,q.y+f.normals[i].y*u+f.binormals[i].y*v,q.z+f.normals[i].z*u+f.binormals[i].z*v)}
  }
  for(let i=0;i<n;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;idx.push(a,b,a+sides,b,b+sides,a+sides)}
  if(cap)for(const [ring,flip] of [[0,1],[n,0]]){const q=c.getPointAt(ring/n),k=p.length/3;p.push(q.x,q.y,q.z);for(let j=0;j<sides;j++){const a=ring*sides+j,b=ring*sides+(j+1)%sides;idx.push(...(flip?[k,b,a]:[k,a,b]))}}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(idx);g.computeVertexNormals();return g;
}

// ---- vessels

// Libation bowl with a boss in the middle and petals beaten round it.
export function phiale(r=.11,{sides=80}={}){
  const h=r*.30;
  return spun([[0,h*.10],[r*.22,h*.04],[r*.40,0],[r*.72,h*.26],[r*.94,h*.80],[r,h,1],[r*.985,h*1.04,1],[r*.92,h*.84],[r*.70,h*.36],[r*.42,h*.13],[r*.27,h*.16,1],[r*.23,h*.46],[r*.12,h*.62],[0,h*.66]],
    {sides,step:2,lobes:20,depth:q=>r*.022*Math.exp(-((((q/r)-.68)/.17)**2))});
}
// Bronze wine jug: trefoil mouth, fluted shoulder, handle ending in a leaf.
export function oinochoe(h=.24,{sides=48}={}){
  const r=h*.33,line=[[0,h*.02],[r*.50,h*.02,1],[r*.60,0,1],[r*.63,h*.02],[r*.52,h*.045],[r*.70,h*.15],[r*.95,h*.34],[r,h*.48],[r*.86,h*.63],[r*.52,h*.75],[r*.40,h*.83],[r*.44,h*.91],[r*.62,h*.985],[r*.66,h,1],[r*.60,h*1.005,1],[r*.40,h*.92],[r*.33,h*.83],[0,h*.80]];
  const n=sidesOf(sides),runs=outline(line,stepOf(3)).map(run=>{
    const g=new LatheGeometry(run.map(p=>new Vector2(...p)),n),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)/h,x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z),t=Math.max(0,Math.min(1,(y-.86)/.13));
      // Three lobes: the front one pours, the handle sits between the others.
      if(t){const k=1+t*t*(.24*Math.cos(3*a)+.12*Math.cos(a));p.setXYZ(i,x*k,p.getY(i)+t*t*h*.03*Math.cos(a),z*k)}
    }
    return closed(g,n,run.length);
  });
  return join([...runs,bar([[0,h*.955,-r*.42],[0,h*1.10,-r*.62],[0,h*1.09,-r*.98],[0,h*.90,-r*1.14],[0,h*.66,-r*1.02],[0,h*.55,-r*.96]],h*.024,{thick:h*.013,n:24,sides:8,ends:.7}),
    leafPlate(h*.05).rotateX(-.25+Math.PI).rotateY(0).translate(0,h*.52,-r*.99)]);
}
// Pointed leaf under a handle, with a raised rib.
function leafPlate(s){
  const p=[],n=10;for(let i=0;i<n;i++)for(const e of [-1,1]){const w=t=>s*.62*Math.sin(Math.PI*Math.min(1,.12+.88*t))**.8,a=i/n,b=(i+1)/n,q=[[0,-s*a*1.7+s*.6,-s*.16],[e*w(a),-s*a*1.7+s*.6,0],[e*w(b),-s*b*1.7+s*.6,0],[0,-s*b*1.7+s*.6,-s*.16]];for(const k of e<0?[0,1,2,0,2,3]:[0,2,1,0,3,2])p.push(...q[k])}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();return g;
}
// The oil jar of the Panathenaic prizes: narrow foot, wide shoulder, short
// neck under a cushion lip, and two strap handles.
export function prizeJar(h=.62,{sides=44}={}){
  const r=h*.315,parts=[spun([[0,h*.03],[r*.36,h*.012,1],[r*.44,0,1],[r*.47,h*.016],[r*.40,h*.034],[r*.30,h*.044,1],[r*.33,h*.075],[r*.62,h*.24],[r*.92,h*.45],[r,h*.61],[r*.90,h*.72],[r*.62,h*.795],[r*.40,h*.825,1],[r*.37,h*.835],[r*.34,h*.88],[r*.37,h*.925,1],[r*.50,h*.945],[r*.56,h*.972],[r*.52,h],[r*.42,h],[r*.30,h*.94],[r*.28,h*.84],[0,h*.80]],{sides,step:3})];
  for(const s of [-1,1])parts.push(bar([[s*r*.36,h*.905,0],[s*r*.60,h*.925,0],[s*r*.80,h*.88,0],[s*r*.76,h*.74,0]],h*.030,{thick:h*.012,n:18,sides:8,ends:.3}));
  return join(parts);
}
// Bronze water jar: two level handles and one upright behind.
export function hydria(h=.42,{sides=56}={}){
  const r=h*.325,line=[[0,h*.025],[r*.40,h*.02,1],[r*.50,0,1],[r*.53,h*.012],[r*.46,h*.04],[r*.34,h*.06],[r*.52,h*.13],[r*.86,h*.34],[r,h*.56],[r*.96,h*.65],[r*.72,h*.725],[r*.43,h*.76],[r*.345,h*.81],[r*.36,h*.92],[r*.50,h*.975],[r*.60,h*.985,1],[r*.60,h,1],[r*.46,h],[r*.31,h*.93],[r*.28,h*.80],[0,h*.78]];
  const body=spun(line,{sides,step:3,lobes:28,depth:(q,y)=>r*.012*Math.exp(-(((y/h-.68)/.055)**2))}),parts=[body];
  for(const s of [-1,1])parts.push(bar([[s*r*.93,h*.575,-r*.42],[s*r*1.18,h*.60,-r*.34],[s*r*1.30,h*.625,0],[s*r*1.18,h*.60,r*.34],[s*r*.93,h*.575,r*.42]],h*.017,{n:20,ends:.8}));
  parts.push(bar([[0,h*.965,-r*.46],[0,h*1.03,-r*.80],[0,h*.95,-r*1.08],[0,h*.80,-r*1.12],[0,h*.66,-r*.95]],h*.026,{thick:h*.013,n:22,ends:.6}));
  return join(parts);
}
// Situla: a deep pail with a swinging handle on two rings.
export function pail(h=.26,{sides=44}={}){
  const r=h*.42;
  return join([spun([[0,h*.02],[r*.52,h*.015,1],[r*.60,0,1],[r*.66,h*.03],[r*.90,h*.36],[r*.98,h*.70],[r*.90,h*.88],[r*.96,h*.96],[r*1.04,h*.985,1],[r*1.04,h,1],[r*.94,h],[r*.84,h*.88],[r*.88,h*.60],[0,h*.10]],{sides,step:3}),
    ...[-1,1].map(s=>bar([[s*r*.97,h*.93,-r*.16],[s*r*1.02,h*1.07,-r*.09],[s*r*1.02,h*1.07,r*.09],[s*r*.97,h*.93,r*.16]],h*.018,{n:12})),
    bar([[-r*1.02,h*1.03,0],[-r*.96,h*1.26,r*.10],[-r*.4,h*1.44,r*.18],[r*.4,h*1.44,r*.18],[r*.96,h*1.26,r*.10],[r*1.02,h*1.03,0]],h*.018,{n:28})]);
}
// Closed-shoulder oil lamp with one nozzle, a wick hole and a strap handle.
export function lamp(r=.042,{sides=36,nozzles=1,handle=true}={}){
  const h=r*.78,parts=[spun([[0,h*.05],[r*.42,h*.05,1],[r*.52,0,1],[r*.60,h*.07],[r*.90,h*.34],[r,h*.62],[r*.90,h*.88],[r*.62,h,1],[r*.52,h*.97,1],[r*.44,h*.80],[r*.60,h*.40],[0,h*.22]],{sides,step:3})];
  for(let i=0;i<nozzles;i++){
    const a=i*tau/nozzles;
    // The spout is a short pipe flattened on top; its mouth is burnt.
    const g=spun([[r*.40,0],[r*.34,r*.45],[r*.30,r*.80],[r*.29,r*.92,1],[r*.17,r*.92,1],[r*.15,r*.55],[0,r*.52]],{sides:18,step:2}).scale(1,1,.80).rotateX(Math.PI/2-.20).translate(0,h*.56,r*.78);
    parts.push(g.rotateY(a));
  }
  if(handle)parts.push(bar([[0,h*.86,-r*.80],[0,h*1.06,-r*1.22],[0,h*.80,-r*1.56],[0,h*.42,-r*1.36],[0,h*.36,-r*.90]],r*.17,{thick:r*.085,n:16,sides:8,ends:.3}));
  return join(parts);
}
// The paw of a lion with four toes; it stands towards +z.
export function paw(s=.06){
  const parts=[spun([[0,0],[s*.40,0,1],[s*.46,s*.10],[s*.42,s*.42],[s*.27,s*.72],[s*.22,s*1.05],[s*.25,s*1.3]],{sides:16,step:3}).scale(1,1,1.05)];
  if(grade>.5)for(let i=0;i<4;i++){
    const a=(i-1.5)*.40,x=Math.sin(a)*s*.42,z=Math.cos(a)*s*.42;
    parts.push(spun([[0,-s*.16],[s*.11,-s*.13],[s*.150,0],[s*.11,s*.15],[0,s*.18]],{sides:10,step:2}).scale(1,1,1.45).rotateY(a).translate(x,s*.165,z));
    parts.push(spun([[s*.045,0],[s*.036,s*.06],[0,s*.11]],{sides:6,step:1}).rotateX(Math.PI*.62).rotateY(a).translate(Math.sin(a)*s*.60,s*.13,Math.cos(a)*s*.60));
  }
  return join(parts);
}
// Tall stand on three paws: fluted stem, leaf collar, and a dish for the lamp.
export function lampstand(h=1.25,{sides=36}={}){
  const s=h*.045,parts=[];
  for(let i=0;i<3;i++){
    const a=i*tau/3,q=paw(s).translate(0,0,h*.135).rotateY(a);parts.push(q);
    parts.push(bar([[0,h*.115,0],[0,h*.112,h*.055],[0,h*.085,h*.115],[0,h*.045,h*.135]],h*.0135,{n:14,sides:10,ends:.1}).rotateY(a));
  }
  parts.push(spun([[0,h*.095],[h*.022,h*.095],[h*.031,h*.115],[h*.022,h*.135],[h*.015,h*.15,1],[h*.0135,h*.16]],{sides:28}));
  const n=10;parts.push(spun([[h*.0132,h*.155],[h*.0105,h*.86]],{sides:60,step:2,lobes:n,depth:()=>h*.0012}));
  parts.push(spun([[h*.010,h*.85],[h*.019,h*.865],[h*.012,h*.88],[h*.012,h*.905],[h*.030,h*.93],[h*.034,h*.945],[h*.016,h*.955],[h*.018,h*.965],[h*.070,h*.985],[h*.078,h,1],[h*.072,h*1.002,1],[h*.060,h*.992],[0,h*.99]],{sides,step:3}));
  return join(parts);
}
// Prize and hearth tripod: paws, straight and arched struts, ring handles.
// `h` is the height to the rim of the bowl.
export function tripod(h=1,{sides=60}={}){
  const R=h*.26,parts=[spun([[0,h*.70],[R*.5,h*.725],[R*.86,h*.80],[R,h*.91],[R*.97,h*.97],[R*1.07,h*.985,1],[R*1.08,h,1],[R*.99,h*1.004],[R*.90,h*.965],[R*.93,h*.90],[R*.80,h*.815],[R*.45,h*.745],[0,h*.722]],{sides,step:3})];
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    parts.push(paw(h*.052).translate(0,0,R*1.13).rotateY(a));
    // Flat legs with a rib down the front.
    parts.push(bar([[0,h*.055,R*1.13],[0,h*.36,R*1.08],[0,h*.70,R*1.045],[0,h*.965,R*1.035]],h*.019,{thick:h*.0085,n:12,sides:10,ends:.15}).rotateY(a));
    parts.push(bar([[0,h*.07,R*1.18],[0,h*.36,R*1.13],[0,h*.93,R*1.085]],h*.0055,{n:12,sides:6}).rotateY(a));
    const b=a+tau/6,m=q=>[Math.sin(q),Math.cos(q)],A=m(a),B=m(a+tau/3),C=m(b),q=(p,r,y)=>[p[0]*r,y,p[1]*r];
    parts.push(bar([q(A,R*1.07,h*.42),q(C,R*.60,h*.60),q(B,R*1.07,h*.42)],h*.0075,{n:20,sides:7}));
    const l=q(A,R*1.10,h*.17),e=q(B,R*1.10,h*.17);parts.push(bar([l,[(l[0]+e[0])/2,h*.172,(l[2]+e[2])/2],e],h*.0075,{n:4,sides:7}));
    // Upright ring over each leg, beaded round the outside.
    const ring=[];for(let j=0;j<=24;j++){const t=j/24*tau;ring.push([Math.sin(t)*h*.066,h*1.068-Math.cos(t)*h*.066,0])}
    const c=bar(ring,h*.0105,{thick:h*.0075,n:36,sides:8,ends:0,cap:false});parts.push(c.translate(0,0,R*1.04).rotateY(a));
    if(grade>.5)for(let j=0;j<16;j++){const t=j/16*tau;if(Math.cos(t)>.88)continue;parts.push(spun([[0,-h*.007],[h*.007,0],[0,h*.007]],{sides:6,step:2}).translate(Math.sin(t)*h*.078,h*1.068-Math.cos(t)*h*.078,R*1.04).rotateY(a))}
  }
  return join(parts);
}

// ---- shields

const dome=(q,R)=>.155*R*Math.sqrt(Math.max(0,1-(q/(R*1.02))**2.6));
// The bowl of the round shield with its flat offset rim, facing +z.
export function shieldBowl(R=.45,{sides=56}={}){
  return spun([[R,-.012*R],[R,.012*R,1],[R*.985,.026*R],[R*.90,.024*R,1],[R*.885,dome(R*.885,R)],...[.8,.68,.54,.4,.26,.13].map(q=>[R*q,dome(R*q,R)]),[0,dome(0,R)]],{sides,step:2}).rotateX(Math.PI/2);
}
// A finished shield as [part, geometry] pairs, each part to be painted alone.
export const aspis=(R=.42,sign='star')=>[['face',shieldBowl(R)],['rim',shieldRim(R)],['sign',device(sign,R)],['back',shieldBack(R)]];
export function shieldBack(R=.45,{sides=48}={}){
  const g=spun([[0,dome(0,R)-.03*R],[R*.5,dome(R*.5,R)-.03*R],[R*.86,dome(R*.86,R)-.03*R],[R*.9,-.012*R,1],[R,-.012*R]],{sides,step:3}).rotateX(Math.PI/2);
  // Arm band and hand cord inside.
  return join([g,bar([[-R*.10,-R*.30,R*.02],[-R*.10,-R*.05,-R*.09],[-R*.10,R*.22,-R*.02]],R*.055,{thick:R*.012,n:14}),bar([[R*.68,-R*.16,R*.02],[R*.62,0,-R*.05],[R*.68,R*.16,R*.02]],R*.016,{n:12})]);
}
// Rope pattern round the rim: crossed low ridges.
export function shieldRim(R=.45,n=52){
  if(grade<1)n=grade>.5?30:8;const q=n*(grade===1?3:2),parts=[];for(const e of [-1,1]){const pts=[];for(let i=0;i<=q;i++){const a=i/q*tau;pts.push([Math.cos(a)*R*(.943+.021*e*Math.sin(a*n/2)),Math.sin(a)*R*(.943+.021*e*Math.sin(a*n/2)),R*(.026+.004*e*Math.cos(a*n/2))])}parts.push(bar(pts,R*.0078,{n:grade===1?q:q*(grade>.5?1.67:3)|0,sides:5,ends:0,cap:false}))}
  return join(parts);
}
const path=(d)=>{const s=new Shape();s.moveTo(...d[0]);for(const q of d.slice(1))q.length===2?s.lineTo(...q):q.length===4?s.quadraticCurveTo(...q):s.bezierCurveTo(...q);return s};
const turned=(shape,a,cx=0,cy=0)=>shape.getPoints(7).map(p=>new Vector2(cx+p.x*Math.cos(a)-p.y*Math.sin(a),cy+p.x*Math.sin(a)+p.y*Math.cos(a)));
// Devices known from vases and grave reliefs, in units of the shield's radius.
export const devices={
  star:()=>[Array.from({length:32},(_,i)=>{const a=i/32*tau,r=i%2?.17:i%4?.46:.66;return new Vector2(Math.cos(a)*r,Math.sin(a)*r)})],
  dolphin:()=>[path([[-.62,.02],[-.50,.10],[-.30,.34,.06,.36],[.12,.52,.24,.50],[.20,.40,.20,.30],[.44,.18,.52,-.10],[.66,-.12,.74,-.24],[.56,-.20,.50,-.24],[.46,-.34,.34,-.40],[.40,-.26,.38,-.14],[.24,.06,.02,.08],[-.04,-.06,-.14,-.10],[-.14,.02,-.16,.07],[-.36,.06,-.62,.02]]).getPoints(8)],
  legs:()=>[0,1,2].map(i=>turned(path([[0,.10],[.16,.16],[.34,.18,.46,.08],[.50,-.06,.44,-.24],[.40,-.34,.46,-.42],[.56,-.44,.57,-.50],[.44,-.52,.32,-.47],[.32,-.34,.32,-.22],[.32,-.10,.24,-.05],[.12,-.06,0,-.10]]),i*tau/3)),
  bull:()=>[path([[0,-.52],[.13,-.52,.16,-.38],[.15,-.20,.23,-.02],[.32,-.02,.42,.06],[.34,.14,.24,.12],[.34,.24,.46,.30],[.56,.40,.50,.58],[.44,.40,.30,.32],[.16,.24,.10,.22],[0,.26,-.10,.22],[-.16,.24,-.30,.32],[-.44,.40,-.50,.58],[-.56,.40,-.46,.30],[-.34,.24,-.24,.12],[-.34,.14,-.42,.06],[-.32,-.02,-.23,-.02],[-.15,-.20,-.16,-.38],[-.13,-.52,0,-.52]]).getPoints(7)],
  moon:()=>[path([[-.10,.60],[.52,.52,.52,0],[.52,-.52,-.10,-.60],[.22,-.36,.22,0],[.22,.36,-.10,.60]]).getPoints(16),...[[-.24,.0]].map(([x,y])=>Array.from({length:16},(_,i)=>{const a=i/16*tau,r=i%2?.06:.17;return new Vector2(x+Math.cos(a)*r,y+Math.sin(a)*r)}))],
};
// A device laid on the curve of the bowl, a few millimetres thick.
export function device(name,R=.45){
  const v=[];
  for(const points of devices[name]()){
    const loop=points.filter((p,i)=>!i||p.distanceTo(points[i-1])>1e-4);if(loop[0].distanceTo(loop.at(-1))<1e-4)loop.pop();
    if(ShapeUtils.isClockWise(loop))loop.reverse();
    const put=(a,b,c,d)=>{const l=[a.distanceTo(b),b.distanceTo(c),c.distanceTo(a)],m=Math.max(...l);
      if(d<6&&m>(grade===1?.13:.4)){const i=l.indexOf(m),q=[a,b,c],s=q[i],t=q[(i+1)%3],o=q[(i+2)%3],h=s.clone().add(t).multiplyScalar(.5);put(s,h,o,d+1);put(h,t,o,d+1);return}
      for(const p of [a,b,c])v.push(p.x*R,p.y*R,dome(p.length()*R,R)+.011*R)};
    for(const [a,b,c] of ShapeUtils.triangulateShape(loop,[]))put(loop[a],loop[b],loop[c],0);
    loop.forEach((a,i)=>{const b=loop[(i+1)%loop.length],q=(p,z)=>[p.x*R,p.y*R,dome(p.length()*R,R)+z*R];const A=q(a,-.004),B=q(b,-.004),C=q(b,.011),D=q(a,.011);v.push(...A,...B,...C,...A,...C,...D)});
  }
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();return g;
}

// Felt-cap helmet in bronze, the common one of these years: a tall cone with a
// turned-out brim and a ridge above it.
export const pilos=(r=.125,{sides=40}={})=>spun([[r*1.16,0],[r*1.20,r*.03],[r*1.15,r*.07],[r*1.03,r*.13],[r*1.03,r*.30,1],[r*1.06,r*.33],[r*1.02,r*.37,1],[r*.98,r*.55],[r*.84,r*1.05],[r*.58,r*1.55],[r*.24,r*1.95],[r*.05,r*2.10],[0,r*2.11]],{sides,step:3});
// Leaf-shaped spearhead on its socket, point up.
export function spearhead(l=.27){
  const p=[],w=[[.30,.028],[.36,.13],[.46,.165],[.62,.13],[.82,.060],[1,0]],q=([y,x])=>[[x*l,y*l,0],[0,y*l,l*(.045-.045*Math.max(0,(y-.5)/.5))],[-x*l,y*l,0],[0,y*l,-l*(.045-.045*Math.max(0,(y-.5)/.5))]];
  for(let i=1;i<w.length;i++){const a=q(w[i-1]),b=q(w[i]);for(let j=0;j<4;j++){const k=(j+1)%4;p.push(...a[j],...a[k],...b[k],...a[j],...b[k],...b[j])}}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();
  return join([g,spun([[l*.052,0],[l*.055,l*.02],[l*.045,l*.05],[l*.038,l*.30],[l*.022,l*.46]],{sides:14,step:1})]);
}
// Put a ware among geometry made by three's own shapes: an index and a uv.
export function fitted(g){
  const n=g.attributes.position.count,p=g.attributes.position,uv=new Float32Array(2*n);for(let i=0;i<n;i++){uv[2*i]=p.getX(i)+p.getZ(i);uv[2*i+1]=p.getY(i)}
  g.setAttribute('uv',new BufferAttribute(uv,2));g.setIndex(Array.from({length:n},(_,i)=>i));return g;
}
// The painted picture of a prize jar goes round the body once: the goddess in front, the contest behind;
// shoulder, neck and handles are black. The picture must repeat sideways (RepeatWrapping).
export function wrapPrizeJar(g,h){
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i+=3){
    const u=[0,1,2].map(k=>Math.atan2(p.getX(i+k),p.getZ(i+k))/(2*Math.PI)+.5),top=Math.max(...u);
    for(let k=0;k<3;k++){const y=p.getY(i+k)/h;uv.setXY(i+k,(top-u[k]>.5?u[k]+1:u[k]),y>.8||Math.hypot(p.getX(i+k),p.getZ(i+k))>h*.32?.95:y)}
  }
  return g;
}

// ---- legs of furniture

// Turned leg of a couch or chair: rings, a bell and a slim waist. The foot
// and top radii keep the bearing of the older, plainer legs.
export const turnedLeg=(h=.37,r=.044,sides=18)=>spun([[0,0],[r*.80,0,1],[r*.92,h*.03],[r*.70,h*.075],[r*.50,h*.11,1],[r*.66,h*.13],[r*.66,h*.155],[r*.46,h*.18,1],[r*.44,h*.30],[r*.52,h*.46],[r*.76,h*.58],[r*.98,h*.66],[r*1.04,h*.70,1],[r*.62,h*.715,1],[r*.60,h*.745,1],[r*.90,h*.765],[r*.90,h*.79],[r*.60,h*.81,1],[r*.66,h*.88],[r*1.0,h*.97],[r,h,1],[0,h]],{sides,step:2});
// Flat leg of the best couches, cut in from both sides with a pair of
// volutes and a palmette above (type B in Richter's order). Faces +z.
export function cutLeg(h=.37,w=.115,d=.05){
  const half=[[.34,0],[.40,.015],[.40,.07],[.30,.10],[.30,.22],[.46,.25],[.50,.31],[.40,.37],[.14,.40],[.10,.45],[.14,.50],[.40,.53],[.50,.59],[.46,.66],[.34,.69],[.34,.80],[.50,.84],[.50,1]];
  const loop=[...half.map(([x,y])=>new Vector2(x*w,y*h)),...half.slice().reverse().map(([x,y])=>new Vector2(-x*w,y*h))],v=[],parts=[];
  for(const [a,b,c] of ShapeUtils.triangulateShape(loop,[]))for(const s of [1,-1])for(const p of s>0?[a,b,c]:[a,c,b])v.push(loop[p].x,loop[p].y,s*d/2);
  loop.forEach((a,i)=>{const b=loop[(i+1)%loop.length],A=[a.x,a.y,d/2],B=[b.x,b.y,d/2],C=[b.x,b.y,-d/2],D=[a.x,a.y,-d/2];v.push(...A,...C,...B,...A,...D,...C)});
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();parts.push(g);
  for(const f of [1,-1]){
    for(const s of [-1,1])for(const [y,e] of [[.31,1],[.59,-1]]){const pts=[];for(let i=0;i<=16;i++){const a=i/16*tau*1.4,r=w*.135*(1-.72*i/16);pts.push([s*(w*.33+Math.cos(a)*r),h*y+e*Math.sin(a)*r,f*(d/2+.0012)])}parts.push(bar(pts,.0034,{n:26,sides:5,ends:0,taper:.45}))}
    for(let i=0;i<5;i++){const a=(i-2)*.52;parts.push(spun([[0,0],[.0052,.010],[.0042,.021],[0,.028]],{sides:7,step:2}).scale(1,h/.37,.5).rotateZ(-a).translate(0,h*.715,f*(d/2+.0006)))}
  }
  return join(parts);
}
// Table leg that ends in a lion's paw, thicker at the haunch.
export const pawLeg=(h=.44,s=.040)=>join([paw(s),bar([[0,s*1.15,-s*.05],[0,h*.42,-s*.12],[0,h*.76,-s*.02],[0,h,0]],s*.36,{thick:s*.42,n:14,sides:12,ends:.5})]);
// Light chair of the vase painters (klismos): legs that curve out to the front
// and the back, a seat of plaited cord, a back board bent round the shoulders.
// Seat at .45 m, back toward -z. Two parts: the wood and the seat.
export function klismos(){
  const wood=[],w=.215,seat=.44;
  for(const s of [-1,1]){
    wood.push(bar([[s*w,seat+.018,.195],[s*w*1.01,.30,.205],[s*w*1.05,.14,.265],[s*w*1.10,.013,.362]],.021,{thick:.027,n:16,sides:10,ends:.25}));
    wood.push(bar([[s*w*1.10,.013,-.372],[s*w*1.05,.14,-.270],[s*w*1.01,.30,-.215],[s*w,seat,-.205],[s*w,.60,-.235],[s*w*.99,.79,-.352]],.021,{thick:.027,n:24,sides:10,ends:.25}));
    wood.push(bar([[s*w,seat-.012,-.20],[s*w,seat-.012,.19]],.020,{n:4,sides:8,ends:0}));
    for(const z of [.196,-.206])for(const y of [seat-.012,seat+.014])wood.push(spun([[0,0],[.0075,.0015],[0,.005]],{sides:8,step:2}).rotateZ(-s*Math.PI/2).translate(s*(w+.0205),y-(y>seat?-.004:.004),z));
  }
  for(const z of [.196,-.206])wood.push(bar([[-w,seat-.012,z],[w,seat-.012,z]],.020,{n:4,sides:8,ends:0}));
  // The board: bent like a shallow bow, a little thicker in the middle, ends rounded.
  const n=grade===1?24:10,m=6,v=[],at=(i,j,f)=>{const u=i/n*2-1,e=Math.sqrt(1-u**8)*.5,y=.80+(j/m*2-1)*.062*(1-.5*(1-e*2)),t=.010+.004*(1-u*u);return [u*.262,y,-.385+.072*u*u-.12*(y-.80)+f*t]};
  const quad=(a,b,c,d)=>v.push(...a,...b,...c,...a,...c,...d);
  for(let i=0;i<n;i++){for(let j=0;j<m;j++){quad(at(i,j,1),at(i+1,j,1),at(i+1,j+1,1),at(i,j+1,1));quad(at(i,j,-1),at(i,j+1,-1),at(i+1,j+1,-1),at(i+1,j,-1))}
    quad(at(i,m,1),at(i+1,m,1),at(i+1,m,-1),at(i,m,-1));quad(at(i,0,-1),at(i+1,0,-1),at(i+1,0,1),at(i,0,1))}
  for(let j=0;j<m;j++){quad(at(n,j,1),at(n,j,-1),at(n,j+1,-1),at(n,j+1,1));quad(at(0,j,-1),at(0,j,1),at(0,j+1,1),at(0,j+1,-1))}
  const board=new BufferGeometry();board.setAttribute('position',new BufferAttribute(new Float32Array(v),3));board.computeVertexNormals();wood.push(board);
  // Cords over and under, sagging where people sit.
  const cords=[],k=grade===1?22:9;
  for(let i=0;i<k;i++)for(const x of [0,1]){const t=((i+.5)/k*2-1),o=(i%2?1:-1)*.002,sag=u=>-.016*(1-t*t)*(1-u*u),r=.19/k*.92,p=u=>x?[u*.20,seat+.004+sag(u)+o*Math.cos(u*9),t*.185-.005]:[t*.20,seat+.004+sag(u)-o*Math.cos(u*9),u*.185-.005];cords.push(bar([-1,-.5,0,.5,1].map(p),grade===1?r:r*.55,{thick:grade===1?r*.42:r*.55,n:grade===1?12:4,sides:5,ends:0,cap:false}))}
  return [['wood',join(wood)],['seat',join(cords)]];
}
