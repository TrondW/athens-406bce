// Painted plaster on the inner walls of houses, from the floor to the roof.
//
// Two ways in, one mesh for each house, one material for all of them:
//   wallPaint(name,faces)            faces measured by the caller (grand-plots.js roomFaces);
//   paintHouse(name,walls,floor,room) walls by their middle lines: this module finds the
//                                    rooms on both sides, the corners and the doors.
// Which colours a room has: city/wall-schemes.js, with the evidence. How they lie
// on the wall: materials/wall-paint.js. Coordinates are those of the house.
import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {paintedWall} from '../materials/wall-paint.js';
import pictures from '../data/wall-pictures.js';
import {hung,layout,rowOf,schemeFor,seedOf,sideOf} from './wall-schemes.js';

const OUT=.006,REVEAL=.035,NONE=[-9,-9];
class Coat{
  at=[];norm=[];wall=[];rim=[];run=[];pic=[];figures=false;
  // Corners from the lower left round to the upper left, as seen from the room.
  quad(points,n,marks,rim,run,pic){
    if(pic)this.figures=true;
    for(const i of [0,1,2,0,2,3]){this.pic.push(...(pic?pic[i]:NONE));this.at.push(...points[i]);this.norm.push(...n);this.wall.push(...marks[i]);this.rim.push(...rim);this.run.push(run)}
  }
  mesh(name){
    if(!this.at.length)return null;
    const g=new BufferGeometry();
    for(const [key,list,size] of [['position',this.at,3],['normal',this.norm,3],['wall',this.wall,4],['rim',this.rim,4],['run',this.run,1],['pic',this.pic,2]])g.setAttribute(key,new Float32BufferAttribute(list,size));
    ensureStoneUV(g);
    const mesh=new Mesh(g,paintedWall());mesh.name=name+':fittings:paint';
    mesh.castShadow=mesh.userData.castShadow=false;mesh.receiveShadow=true;
    Object.assign(mesh.userData,{streetDetailMaxDist:48,noMerge:true,figures:this.figures});
    return mesh;
  }
}
// face: {a,b: ends of the wall face on the floor plan, left to right as seen from
// the room; n: [x,z] into the room; foot,high: its lowest line and its height;
// openings: [[middle from a,width,sill,head,depth of the painted jamb?],...]; scheme: a name of wall-schemes.js,
// or room, rank and colour to have one chosen}.
export function wallPaint(name,faces,{out=OUT,house=name,without}={}){
  const coat=new Coat(),used=new Set(),chosen=new Map();
  faces.forEach((f,index)=>{
    const L=Math.hypot(f.b[0]-f.a[0],f.b[1]-f.a[1]);if(L<.03||!(f.high>.05||f.gable))return;
    let scheme=f.scheme;
    if(!scheme){if(!chosen.has(f.room))chosen.set(f.room,schemeFor({house,room:f.room,rank:f.rank,colour:f.colour,without,used}));scheme=chosen.get(f.room)}
    const row=rowOf(scheme),dx=(f.b[0]-f.a[0])/L,dz=(f.b[1]-f.a[1])/L,H=f.high,[nx,nz]=f.n,seed=(seedOf(house+f.room+index)%4093)/4093;
    const at=(s,y,o)=>[f.a[0]+dx*s+nx*o,(f.foot??0)+y,f.a[1]+dz*s+nz*o],mark=(s,y)=>[s,y,H,row];
    if(H>.05){
      const holes=(f.openings??[]).map(([s,w,lo=0,hi=2.1,deep=REVEAL])=>[Math.max(0,s-w/2),Math.min(L,s+w/2),lo,Math.min(hi,H),deep]).filter(q=>q[1]>q[0]).sort((p,q)=>p[0]-q[0]);
      // Figures of our own in one band of this wall, a stretch of the sheet at a time.
      const band=layout(scheme,H).find(b=>b.kind==='figures'),strips=band?(hung[house]?.[f.room]?.[sideOf(f.n)]??[]).flatMap(([k,from])=>(pictures[k]??[]).map(([p,q,...uv])=>[from+p,Math.min(L,from+q),(q-p)/(Math.min(L,from+q)-from-p),...uv])):[];
      const cuts=[...new Set([0,L,...holes.flatMap(q=>[q[0],q[1]]),...strips.flatMap(q=>[q[0],q[1]])])].sort((p,q)=>p-q),door=s=>holes.some(q=>q[2]<.3&&(Math.abs(q[0]-s)<.001||Math.abs(q[1]-s)<.001));
      const foot=-.03;
      for(let i=0;i+1<cuts.length;i++){
        const [p,q]=[cuts[i],cuts[i+1]];if(q-p<.004)continue;
        const hole=holes.find(h=>h[0]<(p+q)/2&&h[1]>(p+q)/2),rim=[p,q,hole?0:(door(p)?1:0)+(door(q)?2:0),seed];
        const strip=strips.find(h=>h[0]<(p+q)/2&&h[1]>(p+q)/2),uv=strip&&((s,y)=>[strip[3]+(s-strip[0])/(strip[1]-strip[0])/strip[2]*(strip[4]-strip[3]),strip[6]+(y-band.from)/(band.to-band.from)*(strip[5]-strip[6])]);
        for(const [y0,y1] of hole?[[foot,hole[2]],[hole[3],H]]:[[foot,H]]){
          if(y1-y0<.004||hole&&hole[2]<.3&&y0<0)continue;   // a door has its sill
          const [e,w]=[!hole&&door(p)?p-out:p,!hole&&door(q)?q+out:q];   // the coat is as thick round the corner
          coat.quad([at(e,y0,out),at(w,y0,out),at(w,y1,out),at(e,y1,out)],[nx,0,nz],[mark(p,y0),mark(q,y0),mark(q,y1),mark(p,y1)],rim,L,uv&&[uv(p,y0),uv(q,y0),uv(q,y1),uv(p,y1)]);
        }
        // The coat turns into the doorway and closes on top.
        if(!hole)for(const [s,way] of [[p,-1],[q,1]]){
          const h=holes.find(h=>Math.abs(h[0]-s)<.001||Math.abs(h[1]-s)<.001);if(!h)continue;
          const deep=-h[4],m=(y,o)=>mark(s+way*(out-o),y),u=[h[2]<.3?foot:h[2],Math.min(H,h[3])];
          coat.quad((way<0?[[u[0],deep],[u[0],out],[u[1],out],[u[1],deep]]:[[u[0],out],[u[0],deep],[u[1],deep],[u[1],out]]).map(([y,o])=>at(s+way*out,y,o)),[dx*way,0,dz*way],(way<0?[[u[0],deep],[u[0],out],[u[1],out],[u[1],deep]]:[[u[0],out],[u[0],deep],[u[1],deep],[u[1],out]]).map(([y,o])=>m(y,o)),[p,q,0,seed],L);
        }
        if(!f.under)coat.quad([at(p,H,out),at(q,H,out),at(q,H,-REVEAL),at(p,H,-REVEAL)],[0,1,0],[mark(p,H),mark(q,H),mark(q,H),mark(p,H)],rim,L);
      }
      for(const h of holes)if(h[3]<H-.01)coat.quad([at(h[0],h[3],-h[4]),at(h[1],h[3],-h[4]),at(h[1],h[3],out),at(h[0],h[3],out)],[0,-1,0],[mark(h[0],h[3]),mark(h[1],h[3]),mark(h[1],h[3]),mark(h[0],h[3])],[h[0],h[1],0,seed],L);
    }
    // Under a pitched roof a plain field fills the gable: corners as [along, up].
    if(f.gable){
      const row=rowOf('gable'),m=([s,y])=>[s,y,H,row],p=f.gable;
      for(let i=1;i+1<p.length;i++){const q=[p[0],p[i],p[i+1],p[i+1]];coat.quad(q.map(([s,y])=>at(s,y,out)),[nx,0,nz],q.map(m),[0,L,0,seed],L)}
    }
  });
  return coat.mesh(name);
}

// walls: {a,b: ends of the middle line, half: half the thickness, top: height of its
// upper edge, openings: [[distance from a,width,head?],...] with head as a height,
// sides: [1,-1] or one of them}. floor(u,v): height of the floor. room(u,v): null, or
// {id,rank,colour,scheme?} of the room at that point. gables: faces as above.
export function paintHouse(name,walls,floor,room,{house=name,gables=[],without}={}){
  return wallPaint(name,[...wallFaces(walls,floor,room),...gables.map(g=>({room:'gable',scheme:'gable',high:0,...g}))],{house,without});
}
// A rank for each room from what stands in it (CONJECTURE, as the furniture is): two
// couches or more make a room for guests, one couch, a loom or a chest a room people
// live in; a hearth smokes, and what is left is a store. list: goods as for furnish().
export function ranksFrom(list,roomAt){
  const n=new Map();
  for(const [kind,u,v] of list){const i=roomAt(u,v);if(i<0)continue;const q=n.get(i)??n.set(i,{beds:0,fire:0,home:0}).get(i);if(kind==='kline')q.beds++;if(kind==='hearth')q.fire++;if(['loom','chest','table','cushions','lyre'].includes(kind))q.home++}
  return i=>{const q=n.get(i);return !q?{rank:1}:q.beds>1?{rank:3}:q.fire&&!q.beds?{rank:1,colour:'smoke'}:q.beds||q.home?{rank:2}:{rank:1}};
}
export function wallFaces(walls,floor,room){
  const faces=[],line=w=>{const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return {...w,L,dx:(w.b[0]-w.a[0])/L,dz:(w.b[1]-w.a[1])/L}},lines=walls.filter(w=>w.a[0]!==w.b[0]||w.a[1]!==w.b[1]).map(line);
  for(const w of lines)for(const side of w.sides??[1,-1]){
    const {a,L,dx,dz,half}=w,n=[-dz*side,dx*side],P=(s,o)=>[a[0]+dx*s+n[0]*o,a[1]+dz*s+n[1]*o];
    // Where other walls stand against this face.
    const blocked=[];
    for(const q of lines){
      if(q===w)continue;const cross=q.dx*dz-q.dz*dx;if(Math.abs(cross)<.25)continue;
      const ox=q.a[0]-a[0],oz=q.a[1]-a[1],along=(x,z)=>x*dx+z*dz,off=(x,z)=>x*n[0]+z*n[1];
      const o0=off(ox,oz),slope=off(q.dx,q.dz),t=(half+.05-o0)/slope;
      if(t<-q.half-.02||t>q.L+q.half+.02)continue;
      // It must stand out into the room, not only end in this wall.
      if(Math.max(o0,o0+slope*q.L)<half+.12)continue;
      const s=along(ox+q.dx*t,oz+q.dz*t),wide=q.half/Math.abs(slope)-.004;blocked.push([s-wide,s+wide]);
    }
    let free=[[-half,L+half]];
    for(const [p,q] of blocked)free=free.flatMap(([u,v])=>q<=u||p>=v?[[u,v]]:[[u,p],[q,v]].filter(([x,y])=>y-x>.05));
    const key=s=>room(...P(s,half+.15))?.id;
    for(const [u,v] of free){
      // One room may open into the next without a wall between them.
      const count=Math.max(2,Math.ceil((v-u)/.12)),marks=[u];
      for(let i=1,last=key(u+.02);i<=count;i++){
        const s=i===count?v-.02:u+(v-u)*i/count,k=key(s);if(k===last)continue;
        let p=Math.max(u+.02,u+(v-u)*(i-1)/count),q=s;for(let j=0;j<12;j++){const m=(p+q)/2;if(key(m)===last)p=m;else q=m}
        marks.push((p+q)/2);last=k;
      }
      marks.push(v);
      for(let i=0;i+1<marks.length;i++){
        const [s0,s1]=[marks[i],marks[i+1]],mid=(s0+s1)/2,what=s1-s0>.05&&room(...P(mid,half+.15));if(!what)continue;
        const levels=[.1,.3,.5,.7,.9].map(t=>floor(...P(s0+(s1-s0)*t,half+.16))).filter(Number.isFinite).sort((p,q)=>p-q);if(!levels.length)continue;
        const foot=levels[levels.length>>1],length=s1-s0,top=typeof w.top==='function'?w.top(...P(mid,0)):w.top;
        const holes=(w.openings??[]).filter(([s,k])=>s+k/2>s0+.02&&s-k/2<s1-.02).map(([s,k,head=foot+2.11])=>[s-s0,k,0,head-foot]);
        // Left and right as seen from the room.
        const flip=dx*n[1]-dz*n[0]<0,[p,q]=[P(s0,half),P(s1,half)];
        faces.push({room:what.id,rank:what.rank,colour:what.colour,scheme:what.scheme,a:flip?q:p,b:flip?p:q,n,foot,high:top-foot,openings:flip?holes.map(([s,...o])=>[length-s,...o]):holes});
      }
    }
  }
  return faces;
}
