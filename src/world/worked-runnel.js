// A water channel cut in long blocks of poros, laid end to end with tight joints:
// a trough in one piece from the spring to the tank it fills. Open cut channels of
// this kind are common in Greek sanctuaries and fountain houses; this one at the
// Lyceum, its line, its measures and its tank are conjecture.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';

const stone=[.445,.385,.285],depth=.088;                       // the water stands this far below the lip
export const channelHalf=.35;
// Across the block from the outer foot over the lip to the bed: [x, below the top, part].
const half=[[-.35,.62,'foot'],[-.35,.06,'side'],[-.335,.012,'lip'],[-.318,0,'top'],[-.182,0,'top'],[-.168,.010,'lip'],[-.150,.115,'wet'],[-.112,.158,'bed'],[0,.166,'bed']];
const profile=[...half,...half.slice(0,-1).reverse().map(([x,y,p])=>[-x,y,p])];
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};

/** The joints of the channel: plan position, direction across and height of the top.
 *  The top never rises on the way down, and lies just clear of the ground beside it. */
export function channelJoints({point,ground,line,length=1.32,start,end,covered=()=>false}){
  const curve=new T.CatmullRomCurve3(line.map(([u,v])=>new T.Vector3(u,0,v)),false,'centripetal');curve.arcLengthDivisions=600;
  const total=curve.getLength(),n=Math.round(total/length),at=curve.getSpacedPoints(n).map(p=>{const [x,z]=point(p.x,p.z);return {u:p.x,v:p.z,x,z}});
  at.forEach((p,i)=>{const a=at[Math.max(0,i-1)],b=at[Math.min(n,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);p.dx=(b.x-a.x)/l;p.dz=(b.z-a.z)/l;p.nx=-p.dz;p.nz=p.dx;p.cover=covered(p.u,p.v);
    p.floor=Math.min(...[-.4,0,.4].map(s=>ground(p.x+p.nx*s,p.z+p.nz*s)));p.y=Math.max(...[-.4,0,.4].map(s=>ground(p.x+p.nx*s,p.z+p.nz*s)))+(p.cover?-.055:.125)});
  if(end!==undefined)at[n].y=end;
  for(let i=n-1;i>=0;i--)at[i].y=Math.max(at[i].y,at[i+1].y+.004);
  if(start!==undefined)for(let i=0;i<4;i++)at[i].y=Math.max(at[i].y,start+(at[4].y-start)*smooth(i/4));
  return at;
}
const mix=(a,b,t)=>a+(b-a)*t;
/** The blocks as one mesh. Two neighbours share the edge of their joint, so no gap can open. */
function blocks(at,rng){
  const pos=[],col=[],tri=(a,b,c)=>{for(const q of [a,b,c]){pos.push(...q.p);col.push(...q.c)}};
  const ring=(a,b,t,{shrink=0,tone,lift=0,seed=0,joint=false})=>{
    const x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),y=mix(a.y,b.y,t),nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t);
    return profile.map(([s,d,part],k)=>{
      const worn=joint?0:.006*Math.sin(seed+k*2.3)*Math.sin(seed*1.7+t*9+k),in_=part==='foot'||part==='side'||part==='lip'?-Math.sign(s)*shrink:0;
      const w=s+in_+(part==='lip'?worn:0),h=y-d-(part==='foot'?0:shrink)+(part==='top'||part==='lip'?lift+worn*.8:0);
      // Dark at the foot from the soil, a green-black line where the water stands.
      const mottle=1+.07*Math.sin(x*5.3+k)*Math.sin(z*6.1+seed),base=tone*mottle*(joint?.42:1),v=part==='foot'?.5:part==='side'?.86:part==='wet'?.46:part==='bed'?.38:part==='lip'&&Math.abs(s)<.2?.82:1;
      const c=stone.map((q,j)=>q*base*v*(part==='wet'||part==='bed'?[.86,1.04,.86][j]:1));
      return {p:[x+nx*w,h,z+nz*w],c};
    });
  };
  for(let i=1;i<at.length;i++){
    const a=at[i-1],b=at[i],L=Math.hypot(b.x-a.x,b.z-a.z),tone=rng.range(.86,1.12),lift=rng.range(-.004,.005),seed=rng.range(0,20),e=.011/L;
    const rows=[[0,true],[e,false],[.34,false],[.67,false],[1-e,false],[1,true]].map(([t,joint])=>ring(a,b,t,{shrink:joint?.010:0,tone:joint?1:tone*(1+.04*Math.sin(seed+t*7)),lift:joint?0:lift,seed:joint?0:seed,joint}));
    for(let r=1;r<rows.length;r++)for(let k=1;k<profile.length;k++){const [p,q,m,n]=[rows[r-1][k-1],rows[r-1][k],rows[r][k-1],rows[r][k]];tri(p,q,m);tri(q,n,m)}
  }
  // The two ends are cut square.
  const faces=T.ShapeUtils.triangulateShape(profile.map(([x,y])=>new T.Vector2(x,-y)),[]);
  for(const [i,out] of [[0,-1],[at.length-1,1]]){const p=at[i],r=ring(p,p,0,{tone:.96,seed:3});
    for(const f of faces){const t=f.map(j=>r[j]),[a,b,c]=t.map(q=>q.p),nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if((nx*p.dx+nz*p.dz)*out<0)t.reverse();tri(...t)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
/** A dressed block with eased edges, turned with the channel. */
function slab(w,h,d,tone){
  const s=new T.Shape(),r=.014,a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.lineTo(a,-b+r);s.lineTo(a,b-r);s.lineTo(a-r,b);s.lineTo(-a+r,b);s.lineTo(-a,b-r);s.lineTo(-a,-b+r);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:h-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:1,curveSegments:1}).rotateX(-Math.PI/2).translate(0,r,0);g.deleteAttribute('uv');g.deleteAttribute('normal');
  const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=tone*(.72+.28*Math.min(1,p.getY(i)/h));c.push(...stone.map(q=>q*k))}
  const out=g.index?g.toNonIndexed():g;out.setAttribute('color',new T.Float32BufferAttribute(c,3));out.computeVertexNormals();return out;
}
/** A cover between two stations of the channel, its ends in line with the joints. */
function coverSlab(a,b,w,h,tone){
  const pos=[],col=[],r=.012,q=(p,s,y,inset)=>[p.x+p.nx*s*(w-inset),p.y+y,p.z+p.nz*s*(w-inset)],tone_=y=>stone.map(c=>c*tone*(y>h-.03?1:.62));
  const ring=(y,inset)=>[q(a,-1,y,inset),q(b,-1,y,inset),q(b,1,y,inset),q(a,1,y,inset)],lo=ring(.001,0),mid=ring(h-r,0),top=ring(h,r);
  const face=(A,B,C,D,y)=>{for(const p of [A,B,C,A,C,D]){pos.push(...p);col.push(...tone_(y))}};
  face(top[0],top[1],top[2],top[3],h);for(let i=0;i<4;i++){const j=(i+1)%4;face(mid[i],mid[j],top[j],top[i],h);face(lo[i],lo[j],mid[j],mid[i],0)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  if(g.attributes.normal.getY(0)<0){for(let i=0;i<pos.length;i+=9)for(let k=0;k<3;k++){[pos[i+k],pos[i+3+k]]=[pos[i+3+k],pos[i+k]];[col[i+k],col[i+3+k]]=[col[i+3+k],col[i+k]]}
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()}
  return g;
}
/** Channel, covers where a path goes over it, and the tank it runs into. */
export function workedRunnel({name,point,ground,line,start,covered,tank}){
  const group=new T.Group(),rng=new RNG(name);group.name=name;
  const floor=ground(...point(tank.u,tank.v)),rim=floor+tank.h,at=channelJoints({point,ground,line,start,end:rim+.115,covered}),last=at.at(-1),parts=[blocks(at,rng)];
  // Flat slabs, butted and cut to the bend, wherever feet cross.
  const covers=[],station=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t)});
  for(let i=1;i<at.length;i++)if(at[i-1].cover||at[i].cover){const L=Math.hypot(at[i].x-at[i-1].x,at[i].z-at[i-1].z),e=.004/L;
    for(let j=0;j<2;j++)covers.push(coverSlab(station(at[i-1],at[i],j/2+e),station(at[i-1],at[i],(j+1)/2-e),rng.range(.45,.49),.115+rng.range(0,.006),rng.range(.88,1.08)))}
  // The tank: four slabs set on edge in the ground under a projecting rim, with paving round it, square to the place.
  const [ox,oz]=point(tank.u,tank.v),[ax,az]=point(tank.u+1,tank.v),turn=Math.atan2(-(az-oz),ax-ox),W=tank.w,D=tank.d,put=(g,x,y,z)=>{g.translate(x,y,z);parts.push(g)},first=parts.length;
  for(const s of [-1,1]){for(let i=0;i<4;i++){const w=(W+1)/4;put(slab(w-.008,.16,.46+rng.range(-.03,.03),rng.range(.80,.98)),-(W+1)/2+w*(i+.5),-.11,s*(D/2+.27))}
    for(let i=0;i<2;i++)put(slab(.46,.16,D/2-.008,rng.range(.80,.98)),s*(W/2+.27),-.11,(i-.5)*D/2)}
  for(const s of [-1,1]){put(slab(W,tank.h+.33,.15,rng.range(.94,1.06)),0,-.40,s*(D/2-.075));put(slab(.15,tank.h+.33,D-.30,rng.range(.92,1.04)),s*(W/2-.075),-.40,0);
    put(slab(W+.08,.075,.21,rng.range(1.0,1.1)),0,tank.h-.075,s*(D/2-.065));put(slab(.21,.075,D-.34,rng.range(1.0,1.1)),s*(W/2-.065),tank.h-.075,0)}
  put(slab(W-.24,.07,D-.24,.74),0,-.045,0); // its floor, just clear of the soil
  for(let i=first;i<parts.length;i++)parts[i].rotateY(turn).translate(ox,floor,oz);
  const poros=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});poros.name='worked-runnel-stone';declareFinish(poros,{kind:'stone',tinted:true});
  const stones=new T.Mesh(mergeGeometries(parts),poros);parts.forEach(g=>g.dispose());stones.name=name+':channel';
  // The trodden earth of the path is drawn pulled forward, so the covers are too.
  const over=[];if(covers.length){const m=poros.clone();m.name='worked-runnel-cover';m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-16;declareFinish(m,{kind:'stone',tinted:true});
    const mesh=new T.Mesh(mergeGeometries(covers),m);covers.forEach(g=>g.dispose());mesh.name=name+':covers';over.push(mesh)}
  // Water: a ribbon in the channel, a thin sheet over the end and the still face in the tank.
  const pos=[],nor=[],ix=[],quad=(rows)=>{const base=pos.length/3;rows.forEach((r,i)=>{for(const p of r){pos.push(...p);nor.push(0,1,0)}if(i){const k=base+2*i;ix.push(k-2,k-1,k,k,k-1,k+1)}})};
  const w=.156,across=(x,y,z,h=w)=>[-h,h].map(s=>[x+last.nx*s,y,z+last.nz*s]);
  quad(at.map(p=>[-w,w].map(s=>[p.x+p.nx*s,p.y-depth,p.z+p.nz*s])));
  const level=rim-.085,drop=last.y-depth-level;
  quad([...Array(7)].map((_,i)=>{const t=i/6,run=.17*Math.sqrt(t);return across(last.x+last.dx*run,last.y-depth-drop*t,last.z+last.dz*run,w*(1-.18*t))}));
  const c=Math.cos(turn),s=Math.sin(turn),corner=(x,z)=>[ox+x*c+z*s,level,oz-x*s+z*c],a=W/2-.13,b=D/2-.13;quad([[corner(-a,b),corner(a,b)],[corner(-a,-b),corner(a,-b)]]);
  const g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  const wet=new T.MeshStandardMaterial({color:0x1d2a22,roughness:.24,envMapIntensity:.55,side:T.DoubleSide});wet.name='runnel-water';declareFinish(wet,{kind:'plain',water:'trough'});
  const water=new T.Mesh(g,wet);water.name=name+':water';
  for(const m of [stones,...over,water]){declareRole(m,{mirrored:false});m.receiveShadow=true;m.castShadow=m.userData.castShadow=m!==water;m.userData.streetDetailMaxDist=150;group.add(m)}
  return {group,joints:at,water:wet,tank:{cx:ox,cz:oz,halfW:W/2+.05,halfD:D/2+.05,rotY:turn,minY:floor-1,maxY:rim}};
}
