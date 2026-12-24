// The Tholos, the round dining hall of the fifty presiding councillors, with
// its kitchen and walled yard, as it stood before the fire at the end of the
// fifth century.
// H. A. Thompson, The Tholos of Athens and its Predecessors, Hesperia
// Suppl. 4 (1940). Page notes: docs/coordination/COUNCIL-EVIDENCE-20261222.md.
// Attested: circle, wall and poros courses (pp. 45-50, 73); no step outside
// (p. 50); east door (p. 55); six unfluted poros columns in two arcs (pp. 45-46);
// clay floor falling east (p. 59); white stucco over a red band (p. 54); steep
// roof of triangular and diamond tiles, painted eaves, red-figured palmette
// antefixes (pp. 65-70); detached kitchen, door north, floor 0.60 m lower
// (pp. 73-77); yard walls (pp. 85-87); square base (p. 93).
// Plan positions are traced from fig. 62 at 1:400, good to about 0.2 m.
// CONJECTURE: heights, high windows, door leaves, capitals, roof timbers, the
// tile scheme above the second row, finial, furniture and height of the yard.
// Frame: +z runs out through the east door, +x to the north, y = 0 at the floor.
import {tholosFittings} from './office-fittings.js';
import {BufferAttribute,BufferGeometry,Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,lathe,quadOut,triOut} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {ensureStoneUV} from './temple-distance.js';
import {bowl,diningTable,pitcher} from './greek-dining.js';
import {mulberry32} from '../core/rng.js';

const tau=2*Math.PI;
export const hall={
  outer:9.16,inner:8.45,wallTop:4.2,socle:1.72,course:.44,
  door:{a:0,half:1.28,h:3.02},
  // CONJECTURE: the only sure trace of a north door is later than the fire
  // (Thompson, p. 57), and he puts it just west of the axis. This one is east of
  // it, to serve the kitchen.
  north:{a:1.42,half:.5,h:2.1},
  windows:[.62,1.98,2.62,3.66,4.3,5.66].map(a=>({a,half:.5,y0:2.72,y1:3.62})),
  columns:[[4.36,-3.24],[.14,-4.76],[-4.07,-3.22],[4.33,3.02],[.09,4.5],[-4.1,3.03]],
  eaves:9.72,eavesY:4.47,pitch:Math.tan(29*Math.PI/180),
};
export const kitchen={x:[9.80,13.94],z:[-.20,4.82],wall:.45,floor:-.60,top:2.05,door:{z:2.28,w:1.05,h:1.95}};
// The north wall is the disputed one. Thompson ties its move of 5 m to the newer
// council house (p. 87), yet also to the second kitchen (p. 78). It is drawn moved.
export const yardWalls=[
  [[6.13,-6.65],[6.29,-8.56],[11.61,-9.2],[15.29,-1.04],[14.48,13.64]],
  [[14.39,15.8],[14.2,19.43]],
  [[16.61,18.79],[11.1,21.04],[8.85,21.73],[-.58,24.82]],
  [[-2.96,25.76],[-16.33,2.69],[-8.84,-5.84],[-7.84,-4.78]],
];
export const yardBase={x:-6.65,z:16.16,w:1.17};
const yardCourse=.44,wallWidth=.48,turnIn=(a)=>((a%tau)+tau)%tau;
const roofY=r=>hall.eavesY+(hall.eaves-r)*hall.pitch;
export const roofHeight=roofY;

// Benches for fifty: seventeen, three to a bench, clear of both doors.
export const benches=(()=>{
  const out=[],from=.36,to=tau-.36,gap=.17;
  const spans=[[from,hall.north.a-gap],[hall.north.a+gap,to]],len=.283;
  for(const [a,b] of spans){const n=Math.floor((b-a)/len+.001);for(let i=0;i<n;i++)out.push(a+(i+.5)*(b-a)/n)}
  return out.slice(0,17);
})();
export const tables=benches.filter((_,i)=>i%2===0).map(a=>({a,r:6.86}));

// Boxes and cylinders a walker cannot enter, in the frame of the hall.
export function hallColliders(){
  const out=[],n=60,mid=(hall.outer+hall.inner)/2,thick=(hall.outer-hall.inner)/2;
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n;
    if(Math.min(a,tau-a)<hall.door.half/mid+.5*tau/n)continue;
    out.push({tag:'monument:tholos',x:mid*Math.sin(a),z:mid*Math.cos(a),w:mid*tau/n/2+.02,d:thick,yaw:a,y0:-1,y1:9});
  }
  for(const s of [-1,1])out.push({tag:'monument:tholos',x:s*(1.15+.22),z:mid,w:.22,d:.42,yaw:0,y0:-1,y1:9});
  for(const [x,z] of hall.columns)out.push({tag:'monument:tholos-column',x,z,radius:.31,y0:-1,y1:7});
  for(const a of benches)out.push({tag:'monument:tholos-bench',x:8.1*Math.sin(a),z:8.1*Math.cos(a),w:1.05,d:.2,yaw:a,y0:-1,y1:.6});
  for(const {a,r} of tables)out.push({tag:'monument:tholos-table',x:r*Math.sin(a),z:r*Math.cos(a),radius:.3,y0:-1,y1:.7});
  for(const f of tholosFittings)out.push({tag:'monument:tholos-'+f.kind,x:f.x,z:f.z,w:f.w/2,d:f.d/2,yaw:0,y0:-1,y1:1});
  for(const w of kitchenWalls())out.push({tag:'monument:tholos-kitchen',x:w.x,z:w.z,w:w.w/2,d:w.d/2,yaw:0,y0:-1.5,y1:3.2});
  out.push({tag:'monument:tholos-kitchen',x:kitchen.x[0]+.95,z:kitchen.z[0]+1.02,w:.45,d:.52,yaw:0,y0:-1.5,y1:.2});
  for(const line of yardWalls)for(let i=1;i<line.length;i++){
    const [p,q]=[line[i-1],line[i]],len=Math.hypot(q[0]-p[0],q[1]-p[1]);
    out.push({tag:'monument:tholos-yard',x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,w:len/2+wallWidth/2,d:wallWidth/2,
      yaw:-Math.atan2(q[1]-p[1],q[0]-p[0]),y0:-2.5,y1:2.6});
  }
  const b=yardBase;out.push({tag:'monument:tholos-yard',x:b.x,z:b.z,w:b.w/2,d:b.w/2,yaw:0,y0:-1.5,y1:.6});
  return out;
}
function kitchenWalls(){
  const {x:[x0,x1],z:[z0,z1],wall:t,door}=kitchen,cz=(z0+z1)/2,cx=(x0+x1)/2,a=door.z-door.w/2,b=door.z+door.w/2;
  return [{x:x0+t/2,z:cz,w:t,d:z1-z0},{x:cx,z:z0+t/2,w:x1-x0-2*t,d:t},{x:cx,z:z1-t/2,w:x1-x0-2*t,d:t},
    {x:x1-t/2,z:(z0+a)/2,w:t,d:a-z0},{x:x1-t/2,z:(b+z1)/2,w:t,d:z1-b}];
}

const pt=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
// A stretch of curved wall between two heights, with its ends and top.
function arcWall(b,a0,a1,y0,y1,{r0=hall.inner,r1=hall.outer,inside=true,outside=true,ends=true,tint=1}={}){
  const n=Math.max(1,Math.ceil((a1-a0)/(tau/96))),aux=[0,0,tint,0];
  const face=(r,out)=>{
    const base=b.count;
    for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,s=out?1:-1;
      for(const y of [y0,y1])b.v(...pt(a,r,y),s*Math.sin(a),0,s*Math.cos(a),aux)}
    for(let i=0;i<n;i++){const k=base+2*i;out?b.q(k,k+2,k+3,k+1):b.q(k,k+1,k+3,k+2)}
  };
  if(outside)face(r1,true);
  if(inside)face(r0,false);
  for(let i=0;i<n;i++){const u=a0+(a1-a0)*i/n,v=a0+(a1-a0)*(i+1)/n;
    b.quadP(pt(u,r1,y1),pt(v,r1,y1),pt(v,r0,y1),pt(u,r0,y1),aux);
    quadOut(b,pt(u,r1,y0),pt(v,r1,y0),pt(v,r0,y0),pt(u,r0,y0),[0,-1,0],aux)}
  if(ends)for(const [a,s] of [[a0,-1],[a1,1]])
    quadOut(b,pt(a,r0,y0),pt(a,r1,y0),pt(a,r1,y1),pt(a,r0,y1),[s*Math.cos(a),0,-s*Math.sin(a)],aux);
}
// Arcs left once the openings are taken out.
function between(openings,mid=8.8){
  const cuts=openings.map(o=>[o.a-o.half/mid,o.a+o.half/mid]).sort((p,q)=>p[0]-q[0]),out=[];
  if(!cuts.length)return [[0,tau]];
  for(let i=0;i<cuts.length;i++)out.push([cuts[i][1],i+1<cuts.length?cuts[i+1][0]:cuts[0][0]+tau]);
  return out;
}
// One dressed block: a face set off by fine sunk joints on all four sides.
function block(b,a0,a1,y0,y1,tint){
  const R=hall.outer,j=.007,d=.011,e=j/R,aux=[0,0,tint,0],edge=[.1,.35,tint*.86,0];
  const am=(a0+a1)/2,cuts=[a0+e,am,a1-e];
  for(let i=0;i<2;i++){const u=cuts[i],v=cuts[i+1];
    b.q(...[[u,y0+j],[v,y0+j],[v,y1-j],[u,y1-j]].map(([a,y])=>b.v(...pt(a,R,y),Math.sin(a),0,Math.cos(a),aux)));
    quadOut(b,pt(u,R,y1-j),pt(v,R,y1-j),pt(v,R-d,y1),pt(u,R-d,y1),[Math.sin(am),1,Math.cos(am)],edge);
    quadOut(b,pt(u,R,y0+j),pt(v,R,y0+j),pt(v,R-d,y0),pt(u,R-d,y0),[Math.sin(am),-1,Math.cos(am)],edge)}
  for(const [a,ae,s] of [[a0,a0+e,-1],[a1,a1-e,1]])
    quadOut(b,pt(ae,R,y0+j),pt(a,R-d,y0),pt(a,R-d,y1),pt(ae,R,y1-j),[Math.sin(am)+s*Math.cos(am),0,Math.cos(am)-s*Math.sin(am)],edge);
}

// Boards painted in the kiln colours of the eaves tiles (pp. 67-68).
function painted(quads,name,material){
  const p=[],n=[],u=[],index=[];
  for(const {pos,nor,uv} of quads){
    const k=p.length/3;
    pos.forEach((v,i)=>{p.push(...v);n.push(...nor);u.push(...uv[i])});
    for(let i=1;i<pos.length-1;i++)index.push(k,k+i,k+i+1);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
  g.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(u),2));
  g.setIndex(index);
  const m=new Mesh(g,material);m.name=name;m.castShadow=false;m.receiveShadow=true;
  return m;
}
export const eavesTiles=95;
const outline=[[-.5,0],[.5,0],[.5,.34],[.44,.58],[.3,.8],[.13,.95],[0,1],[-.13,.95],[-.3,.8],[-.44,.58],[-.5,.34]];
function eaves(){
  const strip=[],fans=[],R=hall.eaves,y=hall.eavesY,h=.135,w=.25,tall=.31,lean=.12;
  for(let i=0;i<eavesTiles*2;i++){
    const a=i*tau/eavesTiles/2,b=(i+1)*tau/eavesTiles/2,m=(a+b)/2;
    strip.push({pos:[pt(a,R,y-h),pt(b,R,y-h),pt(b,R,y+.012),pt(a,R,y+.012)],nor:[Math.sin(m),0,Math.cos(m)],
      uv:[[i/2,0],[(i+1)/2,0],[(i+1)/2,1],[i/2,1]]});
  }
  for(let i=0;i<eavesTiles;i++){
    const a=(i+.5)*tau/eavesTiles,s=Math.sin(a),c=Math.cos(a);
    fans.push({pos:outline.map(([u,v])=>{const r=R-.012-lean*tall*v*.4;return [r*s+u*w*c,y+.008+v*tall,r*c-u*w*s]}),
      nor:[s,.05,c],uv:outline.map(([u,v])=>[u+.5,v])});
  }
  return {strip,fans,w,tall,lean};
}

function tiles(b,random){
  const cosine=Math.cos(Math.atan(hall.pitch)),along=s=>hall.eaves-s*cosine;
  // A point on the roof: angle, distance up the slope, height off the bed.
  const at=(a,s,lift)=>{const r=along(s)+lift*hall.pitch*cosine;return pt(a,Math.max(.02,r),roofY(along(s))+lift*cosine)};
  const strip=(s0,s1,n,tone)=>{ // plain rain tiles, lipped over the row below
    for(let i=0;i<n;i++){const u=i*tau/n,v=(i+1)*tau/n,m=(u+v)/2,t=[0,0,tone*(.95+.1*random()),0],up=[Math.sin(m)*.5,1,Math.cos(m)*.5];
      quadOut(b,at(u,s0,.03),at(v,s0,.03),at(v,s1,.004),at(u,s1,.004),up,t);
      quadOut(b,at(u,s0,.03),at(v,s0,.03),at(v,s0,-.02),at(u,s0,-.02),[Math.sin(m),-.2,Math.cos(m)],[.35,0,tone*.8,0])}
  };
  const raised=(low,left,right,top,m,tone)=>{
    const h=.056,f=.022,aux=[0,.15,tone,0],up=[Math.sin(m)*.5,1,Math.cos(m)*.5];
    const P=(p,l)=>at(p[0],p[1],l);
    triOut(b,P(low,h),P(right,h),P(left,h),up,aux);
    if(top)triOut(b,P(left,h),P(right,h),P(top,f),up,aux);
    const side=[[low,right,1],[left,low,-1]];
    for(const [p,q,s] of side)quadOut(b,P(p,h),P(q,h),P(q,.012),P(p,.012),
      [Math.sin(m)*.6+s*Math.cos(m),.1,Math.cos(m)*.6-s*Math.sin(m)],[.3,.1,tone*.82,0]);
  };
  const first=.66;
  strip(0,first,eavesTiles,1);
  for(let i=0;i<eavesTiles;i++){const a=(i+.5)*tau/eavesTiles,h=.47*tau/eavesTiles;
    raised([a,.02],[a-h,first],[a+h,first],null,a,.9+.2*random())}
  const rows=8,len=1.25,rings=[];
  for(let k=0;k<rows;k++){
    const s0=first+k*len,s1=s0+len,r=along((s0+s1)/2),n=Math.max(6,Math.round(tau*r/.65)),shift=k%2*.5;
    rings.push(n);
    strip(s0,s1,Math.max(24,n),.97);
    for(let i=0;i<n;i++){const a=(i+shift)*tau/n,h=.485*tau/n,mid=(s0+s1)/2;
      raised([a,s0+.015],[a-h,mid],[a+h,mid],[a,s1-.015],a,.88+.24*random())}
  }
  return rings;
}

// Beams over the six columns, posts and rafters, boards beneath the tiles.
function timbers(boards,cedar){
  const top=6.28,order=[...hall.columns].sort((p,q)=>Math.atan2(...p)-Math.atan2(...q)),depth=.36;
  const beam=(b,p,q,y,w,h)=>{const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);
    b.push().translate((p[0]+q[0])/2,y,(p[1]+q[1])/2).rotateY(Math.atan2(dx,dz));boxC(b,0,0,0,w,h,len+.2,.008);b.pop()};
  order.forEach((p,i)=>beam(cedar,p,order[(i+1)%6],top+depth/2,.3,depth));
  const low=r=>roofY(r)-.29,slope=Math.atan(hall.pitch),n=30;
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n,r0=8.98,r1=.34,rm=(r0+r1)/2,len=(r0-r1)/Math.cos(slope);
    cedar.push().rotateY(a).translate(0,low(rm)+.1,rm).rotateX(slope);boxC(cedar,0,0,0,.13,.2,len,.006);cedar.pop();
    // Where this rafter passes over the beams.
    for(let k=0;k<6;k++){const [px,pz]=order[k],[qx,qz]=order[(k+1)%6],s=Math.sin(a),c=Math.cos(a);
      const ex=qx-px,ez=qz-pz,det=s*ez-c*ex;if(Math.abs(det)<1e-6)continue;
      const r=(px*ez-pz*ex)/det,t=(px*c-pz*s)/det;if(r<=0||t<0||t>1)continue;
      const y0=top+depth-.01,y1=low(r)+.03;if(y1-y0>.02)boxC(cedar,r*s,(y0+y1)/2,r*c,.15,y1-y0,.15,.005)}
  }
  for(const r of [7.4,6,4.6,3.2,1.8])for(let i=0;i<n;i++)
    beam(boards,[r*Math.sin((i-.5)*tau/n),r*Math.cos((i-.5)*tau/n)],[r*Math.sin((i+.5)*tau/n),r*Math.cos((i+.5)*tau/n)],low(r)+.22,.09,.07);
  lathe(boards,[[.05,roofY(.05)-.035],[hall.outer+.1,roofY(hall.outer+.1)-.035]],96); // soffit of the boards
  cedar.push().translate(0,low(.3)-.24,0);lathe(cedar,[[.03,-.02],[.22,0],[.3,.1],[.3,.5],[.2,.62]],20);cedar.pop();
  for(let i=0;i<48;i++){const a=(i+.5)*tau/48,r=hall.inner+.2;
    boards.push().translate(r*Math.sin(a),hall.wallTop+.05,r*Math.cos(a)).rotateY(a);boxC(boards,0,0,0,r*tau/48+.03,.12,.36,.004);boards.pop()}
}

function yard(poros,plaster,clay,grade){
  for(const line of yardWalls)for(let i=1;i<line.length;i++){
    const [p,q]=[line[i-1],line[i]],len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(len/3.6));
    const yaw=-Math.atan2(q[1]-p[1],q[0]-p[0]);
    // Level courses. The top drops by one whole course where the ground falls.
    const at=t=>grade(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t),runs=[];
    for(let k=0;k<n;k++){
      const hi=Math.ceil((Math.max(at(k/n),at((k+.5)/n),at((k+1)/n))-.1)/yardCourse)*yardCourse,last=runs.at(-1);
      if(last&&last.hi===hi)last.to=(k+1)/n;else runs.push({from:k/n,to:(k+1)/n,hi});
    }
    for(const [k,{from,to,hi}] of runs.entries()){
      const f=(from+to)/2,x=p[0]+(q[0]-p[0])*f,z=p[1]+(q[1]-p[1])*f,w=len*(to-from);
      const lo=hi-Math.ceil((hi-Math.min(...Array.from({length:9},(_,i)=>at(from+(to-from)*i/8)))+.6)/yardCourse)*yardCourse;
      const first=k===0?wallWidth/2:0,end=k===runs.length-1?wallWidth/2:0,shift=(end-first)/2,wide=w+first+end;
      for(const b of [poros,plaster,clay])b.push().translate(x,0,z).rotateY(yaw);
      boxC(poros,shift,(lo+hi+2*yardCourse)/2,0,wide,hi+2*yardCourse-lo,wallWidth,first&&end?.01:0);
      boxC(plaster,shift,hi+2*yardCourse+.44,0,wide+(first&&end?.012:0),.88,wallWidth-.05,0);
      // Two slopes of tile shed the rain from the brick.
      const y=hi+2*yardCourse+.86,o=wallWidth/2+.06,t=[0,0,.95,0];
      const a=shift-wide/2-(first?.02:0),e=shift+wide/2+(end?.02:0);
      for(const s of [-1,1]){
        quadOut(clay,[a,y,s*o],[e,y,s*o],[e,y+.16,0],[a,y+.16,0],[0,1,s],t);
        quadOut(clay,[a,y,s*o],[e,y,s*o],[e,y-.045,s*o],[a,y-.045,s*o],[0,0,s],t);
        const u=s<0?a:e;
        triOut(clay,[u,y,-o],[u,y,o],[u,y+.16,0],[s,0,0],t);
        quadOut(clay,[u,y-.045,-o],[u,y-.045,o],[u,y,o],[u,y,-o],[s,0,0],t);
      }
      quadOut(clay,[a,y-.045,-o],[e,y-.045,-o],[e,y-.045,o],[a,y-.045,o],[0,-1,0],t);
      for(let u=a+.12;u<e;u+=.31)boxC(clay,u,y+.165,0,.012,.02,.1,0);
      for(const b of [poros,plaster,clay])b.pop();
    }
  }
  const {x,z,w}=yardBase,y=grade(x,z);
  boxC(poros,x,y-.1,z,w+.16,.36,w+.16,.012);boxC(poros,x,y+.28,z,w,.4,w,.014);
}

function furnishHall(m,floor,random){
  const {boards,clay,slip,linen}=m;
  benches.forEach((a,i)=>{
    const r=8.1,x=r*Math.sin(a),z=r*Math.cos(a),y=floor(x,z);
    boards.push().translate(x,y,z).rotateY(a);
    boxC(boards,0,.44,0,2.08,.055,.36,.007);
    for(const s of [-.82,.82]){boxC(boards,s,.205,0,.07,.42,.3,.006);boxC(boards,s,.39,0,.09,.05,.34,.004)}
    boxC(boards,0,.2,0,1.6,.06,.04,.004);
    boards.pop();
    // A third of them slept here (Ath. Pol. 44): bedding rolled on the west benches.
    if(Math.cos(a)<-.35){
      const u=.55*(i%2?1:-1),h=.16;
      linen.push().translate(x,y+.468+h,z).rotateY(a).translate(u,0,.02).rotateY(.08*Math.sin(i*4)).rotateZ(Math.PI/2);
      const shade=[.62,.95,.72,1.05][i%4];
      lathe(linen,[[.01,-.29],[.07,-.292],[.1,-.27],[.115,-.285],[.15,-.27],[h,-.2],[h*.93,-.13],[h*.99,0],[h*.93,.12],[h,.2],[.15,.27],[.115,.285],[.1,.27],[.01,.29]],18,{streak:shade});
      linen.pop();
    }
  });
  tables.forEach(({a,r},i)=>{
    const x=r*Math.sin(a),z=r*Math.cos(a),y=floor(x,z);
    diningTable({boards,clay,slip},{x,z,angle:a+.05*Math.sin(i*3),height:.46},i%2===0,y);
    if(i%3===1)bowl({clay,slip},x+.2*Math.cos(a),y+.46,z-.2*Math.sin(a),.7+.1*random());
  });
}

export function buildHall(group,ground,mats){
  const random=mulberry32(4650406);
  const b=Object.fromEntries(['poros','stucco','plaster','red','clay','boards','cedar','slip','linen','floor','cooking'].map(k=>[k,new MeshBuilder()]));
  const grade=(x,z)=>ground(x,z);
  const {door,north,windows,socle,course,wallTop}=hall;
  // Buried footing, then four courses of dressed poros.
  arcWall(b.poros,0,tau,-1.7,-.04,{ends:false,tint:.86});
  const doors=[door,north],n=47,step=tau/n;
  for(const [a0,a1] of between(doors)){
    arcWall(b.poros,a0,a1,-.04,socle,{r1:hall.outer-.0115,inside:false,tint:.8});
    for(let k=0;k<4;k++){
      const y=-.04+k*course;let u=a0;
      while(u<a1-1e-6){
        let v=(Math.floor(u/step-(k%2)/2+1e-6)+1+(k%2)/2)*step;
        if(a1-v<.035)v=a1;if(v-u<.03&&v<a1)v+=step;
        block(b.poros,u,Math.min(v,a1),y,y+course,.9+.18*random());u=Math.min(v,a1);
      }
    }
  }
  // Sun-dried brick under plaster, with high lights.
  const layers=[socle,north.h,2.72,door.h,3.62,wallTop];
  for(let i=1;i<layers.length;i++){
    const y0=layers[i-1],y1=layers[i],open=[...doors.filter(d=>d.h>=y1-1e-6),...windows.filter(w=>w.y0<=y0+1e-6&&w.y1>=y1-1e-6)];
    for(const [p,q] of between(open))arcWall(b.plaster,p,q,y0,y1,{r1:hall.outer-.012,inside:false,ends:open.length>0});
  }
  // White stucco inside over the red band.
  const inner=[-.05,.12,...layers.slice(1)];
  for(let i=1;i<inner.length;i++){
    const y0=inner[i-1],y1=inner[i],open=[...doors.filter(d=>d.h>=y1-1e-6),...windows.filter(w=>w.y0<=y0+1e-6&&w.y1>=y1-1e-6)];
    for(const [p,q] of between(open))arcWall(i===1?b.red:b.stucco,p,q,y0,y1,{r0:hall.inner-(i===1?.004:0),r1:hall.inner+.08,outside:false,ends:false});
  }
  for(const w of windows){
    for(const m of [b.boards,b.cedar])m.push().rotateY(w.a).translate(0,0,hall.outer-.3);
    for(const [y,h] of [[w.y0+.04,.08],[w.y1-.05,.1]])boxC(b.cedar,0,y,0,1.06,h,.5,.005);
    for(const s of [-1,1])boxC(b.cedar,s*.49,(w.y0+w.y1)/2,0,.07,w.y1-w.y0,.44,.005);
    for(let i=-2;i<=2;i++)boxC(b.boards,i*.17,(w.y0+w.y1)/2,.05,.045,w.y1-w.y0-.14,.045,.004);
    boxC(b.boards,0,(w.y0+w.y1)/2,.05,.92,.04,.03,.003);
    for(const m of [b.boards,b.cedar])m.pop();
  }
  // Closed service door on the kitchen side.
  for(const m of [b.boards,b.cedar,b.poros])m.push().rotateY(north.a).translate(0,0,hall.outer-.2);
  boxC(b.poros,0,-.03,.02,1.05,.1,.52,.008);
  for(let i=0;i<5;i++)boxC(b.boards,(i-2)*.176,1,-.06,.172,1.96,.05,.004);
  for(const y of [.4,1.6])boxC(b.cedar,0,y,-.02,.86,.1,.035,.004);
  for(const s of [-1,1])boxC(b.cedar,s*.47,1.03,0,.09,2.06,.4,.005);
  boxC(b.cedar,0,north.h-.05,0,1.12,.12,.44,.005);
  for(const m of [b.boards,b.cedar,b.poros])m.pop();
  boxC(b.cedar,0,door.h+.06,hall.outer-.33,3.1,.2,.76,.008);

  // A plain cornice carries the eaves tiles.
  lathe(b.poros,[[hall.outer-.02,wallTop-.02],[hall.outer+.05,wallTop,0,0,true],[hall.outer+.05,wallTop+.05],[hall.outer+.2,wallTop+.1],[hall.eaves-.07,wallTop+.13,0,0,true],[hall.eaves-.07,hall.eavesY-.02]],96,{aux:[0,0,1,0],streak:1});
  lathe(b.clay,[[hall.eaves,hall.eavesY-.135],[hall.eaves-.075,hall.eavesY-.13]],eavesTiles,{streak:.5});
  // Columns: poros, no flutes, no stucco (p. 58). Lower diameter 0.60 m.
  const floorAt=(x,z)=>-.004-.0067*z+.006*Math.sin(x*1.3+z*.7)*Math.sin(z*1.1);
  for(const [x,z] of hall.columns){
    b.poros.push().translate(x,0,z);
    lathe(b.poros,[[.3,-.3],[.3,.02],[.297,1.6],[.283,3.4],[.262,5.2],[.252,5.86,0,0,true],[.262,5.88],[.262,5.92],[.27,5.94],[.35,6.05,0,.3,true],[.35,6.07]],28,{streak:1});
    boxC(b.poros,0,6.17,0,.74,.2,.74,.008,[0,0,1,0]);
    b.poros.pop();
  }
  // Brick beam-filling between wall head and boards, plastered inside.
  for(let i=0,k=96;i<k;i++){
    const u=i*tau/k,v=(i+1)*tau/k,m=(u+v)/2,R=hall.outer+.06,yi=roofY(hall.inner)-.045,yo=roofY(R)-.045,tone=[0,0,1,0];
    quadOut(b.stucco,pt(u,hall.inner,wallTop-.01),pt(v,hall.inner,wallTop-.01),pt(v,hall.inner,yi),pt(u,hall.inner,yi),[-Math.sin(m),0,-Math.cos(m)],tone);
    quadOut(b.plaster,pt(u,hall.inner,yi),pt(v,hall.inner,yi),pt(v,R,yo),pt(u,R,yo),[Math.sin(m),1,Math.cos(m)],tone);
  }
  timbers(b.boards,b.cedar);
  const rings=tiles(b.clay,random);
  const top=roofY(.42);
  b.clay.push().translate(0,top,0);
  lathe(b.clay,[[.52,-.1],[.54,-.02],[.5,.03],[.3,.09],[.2,.17],[.17,.26],[.22,.34],[.3,.44],[.31,.55],[.24,.67],[.12,.77],[.07,.86],[.08,.93],[.05,1.02],[.002,1.08]],28,{streak:.95});
  b.clay.pop();

  // Trodden clay, a little lower at the door.
  const nr=16,na=72,base=b.floor.count;
  for(let i=0;i<=nr;i++)for(let k=0;k<=na;k++){const r=i/nr*(hall.inner+.06),a=k*tau/na,x=r*Math.sin(a),z=r*Math.cos(a);
    b.floor.v(x,floorAt(x,z),z,0,1,0)}
  for(let i=0;i<nr;i++)for(let k=0;k<na;k++){const p=base+i*(na+1)+k;b.floor.q(p,p+na+1,p+na+2,p+1)}
  // The kitchen: footing, brick walls, earth floor and a raised hearth.
  const K=kitchen;
  for(const w of kitchenWalls()){
    boxC(b.cooking,w.x,(K.floor-1+K.floor+.8)/2,w.z,w.w,1.8,w.d,.008);
    boxC(b.plaster,w.x,(K.floor+.8+K.top)/2,w.z,w.w-.02,K.top-K.floor-.8,w.d-.02,0);
  }
  boxC(b.plaster,K.x[1]-K.wall/2,(K.floor+K.door.h+.1+K.top)/2,K.door.z,K.wall-.02,K.top-K.floor-K.door.h-.1,K.door.w,0);
  boxC(b.cedar,K.x[1]-K.wall/2,K.floor+K.door.h+.05,K.door.z,K.wall+.04,.12,K.door.w+.4,.006);
  for(const s of [-1,1])boxC(b.cedar,K.x[1]-.1,K.floor+K.door.h/2,K.door.z+s*(K.door.w/2-.04),.1,K.door.h,.08,.005);
  boxC(b.cooking,K.x[1]-K.wall/2,K.floor-.02,K.door.z,K.wall+.1,.1,K.door.w,.01);
  b.floor.quadP([K.x[0]+.4,K.floor+.012,K.z[1]-.4],[K.x[1]-.4,K.floor+.012,K.z[1]-.4],[K.x[1]-.4,K.floor+.012,K.z[0]+.4],[K.x[0]+.4,K.floor+.012,K.z[0]+.4]);
  boxC(b.cooking,K.x[0]+.95,K.floor+.2,K.z[0]+1.02,.9,.4,1.04,.012);
  yard(b.cooking,b.plaster,b.clay,grade);
  furnishHall(b,floorAt,random);

  const soft=new Set(['linen']);
  for(const [name,builder] of Object.entries(b)){
    if(builder.empty)continue;
    const geometry=['poros','cooking','clay','boards','cedar','linen'].includes(name)?stoneGeometry(builder):builder.geometry();
    ensureStoneUV(geometry);
    const mesh=new Mesh(geometry,mats[name]);
    mesh.name='Tholos:'+name;
    mesh.castShadow=!['floor','red','stucco'].includes(name);mesh.receiveShadow=true;
    mesh.userData.noMerge=true;
    if(name==='floor')mesh.userData.walkable=true;
    if(soft.has(name)||name==='slip')mesh.userData.streetDetailMaxDist=60;
    group.add(mesh);
  }
  const e=eaves();
  group.add(painted(e.strip,'Tholos:eaves-braid',mats.braid),painted(e.fans,'Tholos:antefixes',mats.palmette));
  group.userData.rings=rings;
  return group;
}
