// The Parthenon above the capitals, inside the colonnade: the architrave over the porch columns, the mouldings
// over the Ionic frieze, the marble beams of both fronts and the coffered slabs.
//
// Measured (W. B. Dinsmoor Jr., Hesperia 43, 1974, pp. 137-146, with fragments of all three kinds of coffers;
// R. Stillwell, Hesperia 38, 1969, pp. 238-240; F. C. Penrose, Athenian Architecture, 1888, p. 17; A. H. Smith,
// Catalogue of Sculpture I, 1892, nos. 357-358): two courses of .875 m lie on the frieze. Over the long sides
// slabs of 1.236 m with two coffers each span from the entablature to the wall without beams; at each front
// seven beams, 1.143 m wide at the top, run parallel to the axis, the middle one on it, and carry smaller
// coffers; those of the porches are smaller still. Openings (.889, .836 and .496 m), steps, ovolos and the
// carved pearl strings of the soffits follow the fragments, as do the painted meander between the strings of
// the large coffers, the eggs, and the lotus and palmette round a star on the lids. A moulding with a painted
// meander crowned the frieze and ran round the inner side of the entablature as well. Below the frieze of
// the fronts the architrave has regulae with guttae, as if triglyphs were to follow.
// Ours: how many coffers lie between two beams, the distance of the beams and their height, the order of the
// mouldings in the crown, the places of the regulae, the ground colours.
import {Group,Mesh} from 'three';
import {Bands} from './ornament-bands.js';
import {MeshBuilder,box,lathe} from './geom.js';
import {friezeSeat} from './parthenon-frieze.js';
import {coffer,pearls,steps} from './coffers.js';

// The breadth of the beams is measured at the top, so the crowning eggs belong to it.
const crownOut=.044,beam={half:1.143/2-crownOut,step:3.25,count:3};
const crownTop=13.235;
// From below: ornament, height, how far its foot stands out, section, depth.
const crown=[['kyma',.085,0,'cyma',.040],['',.190,.046],['leaf',.120,.046,'beak',.056],['',.070,.104]];
const taenia={h:.12,out:.060},regula={w:.80,h:.085,out:.044,guttae:6,drop:.046};

/** Lines of the masonry: faces of the cella block and of the entablature round it, and the heights. */
export function upperPlan(p){
  const {fA,dA,hA}=p.outer,f=friezeSeat(p);
  return {frieze:f,crown:f.top,course:crownTop,lid:p.wallTop,
    cella:{x:p.cw/2,z:p.zPorchF+p.porchBeam/2,back:p.frieze.set},outer:{x:p.ax+fA-dA,z:p.az+fA-dA,foot:p.colH+hA},
    porch:{x:p.cw/2-p.porchBeam,z0:p.z1,z1:p.zPorchF-p.porchBeam/2,foot:p.porchTop,anta:p.z1+p.anta.d,wall:p.cw/2-p.t},
    beams:Array.from({length:2*beam.count+1},(_,i)=>(i-beam.count)*beam.step)};
}

/** A strip along a wall. axis 0: the wall faces ±x and runs along z from a to b, 2: it faces ±z. ma, mb: mitres at both ends. */
function strip(b,kind,axis,sign,face,a,c,y,h,ma,mb,o){
  const mid=(a+c)/2,turn=axis?sign<0:sign>0;
  b.run(kind,axis?mid:face,y,axis?face:mid,axis?(sign>0?0:Math.PI):sign*Math.PI/2,c-a,h,{...o,start:turn?mb:ma,end:turn?ma:mb});
}
/** One plain colour along a wall. */
function paint(b,name,axis,sign,face,a,c,y0,y1,ao=.95){
  const [p,q]=(axis?sign>0:sign<0)?[a,c]:[c,a],at=(v,y)=>axis?[v,y,face]:[face,y,v];
  b.flat(name,[at(p,y0),at(q,y0),at(q,y1),at(p,y1)],ao);
}
/** A course of stone standing out from a wall, bonded into it. */
function bar(m,axis,sign,face,a,c,y0,y1,out,ma,mb,back=.10){
  const lo=a-ma*out,hi=c+mb*out,f0=Math.min(face-sign*back,face+sign*out),f1=Math.max(face-sign*back,face+sign*out);
  if(axis)box(m,[lo,y0,f0],[hi,y1,f1],.004,[.12,.3,.1,0]);else box(m,[f0,y0,lo],[f1,y1,hi],.004,[.12,.3,.1,0]);
}
/** Crown and upper course along one wall. */
function mouldings(m,b,axis,sign,face,a,c,ma,mb,u){
  let y=u.crown;
  for(const [kind,h,out,shape,depth] of crown){
    if(kind){
      strip(b,kind,axis,sign,face+sign*out,a-ma*out,c+mb*out,y,h,ma,mb,{shape,depth,ao:[.94,.90]});
      bar(m,axis,sign,face,a,c,y+.004,y+h-.004,out-.004,ma,mb);
    }else bar(m,axis,sign,face,a,c,y,y+h,out,ma,mb);
    if(!kind&&h>.1)strip(b,'key',axis,sign,face+sign*(out+.003),a-ma*out,c+mb*out,y+.028,h-.056,ma,mb,{ao:[.95,.95]});
    y+=h;
  }
  const egg=.060,out=.022;
  bar(m,axis,sign,face,a,c,u.course,u.lid+.02,out,ma,mb);
  strip(b,'egg',axis,sign,face+sign*(out+.001),a-ma*out,c+mb*out,u.lid-egg,egg,ma,mb,{shape:'egg',depth:.043,ao:[.86,.92]});
}
const lip=.022+.043;

// Opening, steps, and the string of pearls round it: how far from the edge, how wide, length of one pearl with its reels.
export const cofferKinds=Object.freeze({
  flank:{open:.889,list:steps.flank,gap:.042,pearl:.027,pitch:.0505},
  end:{open:.836,list:steps.end,gap:.035,pearl:.022,pitch:.0427},
  porch:{open:.496,list:steps.porch,gap:.022,pearl:.013,pitch:.0212},
});
// Slabs of a long side, each with two coffers, and the painted meander between their strings.
const slabs=53,meander=.153;

/** Fields of coffers of the whole ceiling, [x0,x1] by [z0,z1], nx by nz coffers at distances w and d: the fronts for
 *  dir +1 (the west one is its mirror image) and one long side for s +1. */
export function coffering(p){
  const {cella:c,outer:o,porch:q,beams}=upperPlan(p),edge=beam.half+crownOut,end=o.z-lip,d=2*end/slabs;
  const bays=beams.slice(1).map((x,i)=>[beams[i]+edge,x-edge]),w=(bays[0][1]-bays[0][0])/2,mid=(c.x+o.x)/2;
  // The outermost beams of the porch lie over its side architraves.
  const inner=beams.slice(1,-1),rims=[-q.x+lip-edge,...inner,q.x-lip+edge];
  return {
    end:bays.map(([x0,x1])=>({kind:'end',x0,x1,z0:c.z+lip,z1:end,nx:2,nz:3,w,d:(end-c.z-lip)/3})),
    porch:rims.slice(1).map((x,i)=>({kind:'porch',x0:rims[i]+edge,x1:x-edge,z0:q.z0+lip,z1:q.z1-lip,nx:3,nz:4,
      w:(x-rims[i]-2*edge)/3,d:(q.z1-q.z0-2*lip)/4})),
    flank:{kind:'flank',x0:c.x+lip,x1:o.x-lip,z0:-end,z1:end,nx:2,nz:slabs,w:d,d,mid},
    corner:[beams.at(-1)+edge,c.x+lip,c.z+lip,end],inner,edge,
  };
}
/** Coffers over [x0,x1] by [z0,z1], their middles at xs and zs, and the marble between and round them. */
function field(m,b,kind,y,x0,x1,z0,z1,xs,zs){
  const {open,list,gap,pearl,pitch}=cofferKinds[kind],side=open+2*gap,r=open/2;
  const gaps=(from,to,at)=>[from,...at.flatMap(v=>[v-r,v+r]),to].reduce((all,v,i,e)=>i%2?[...all,[e[i-1],v]]:all,[]);
  const soffit=(a,c,e,f)=>m.quadP([a,y,e],[c,y,e],[c,y,f],[a,y,f],[.13,.3,.1,0]);
  for(const [e,f] of gaps(z0,z1,zs))soffit(x0,x1,e,f);
  for(const [i,x] of xs.entries())for(const [j,z] of zs.entries()){
    coffer(b,x,y,z,[0,0],[open,open],{list,lid:'dome',turn:(5*i+3*j)%16,rim:false});
    if(!b.coarse)pearls(b,x,y-.001,z,side,side,pearl,pitch);
  }
  for(const z of zs)for(const [a,c] of gaps(x0,x1,xs))soffit(a,c,z-r,z+r);
}
const middles=(n,step,mid=0)=>Array.from({length:n},(_,i)=>mid+(i-(n-1)/2)*step);
/** A marble beam with its crowning eggs, from z0 to z1. */
function carry(m,b,x,z0,z1,u){
  box(m,[x-beam.half,u.course,z0],[x+beam.half,u.lid+.02,z1],.006,[.10,.3,.1,0]);
  for(const s of [-1,1])strip(b,'egg',0,s,x+s*(beam.half+.001),z0+.022,z1-.022,u.lid-.060,.060,-1,-1,{shape:'egg',depth:crownOut-.001,ao:[.86,.92]});
}

/** Everything over the porch columns of one front, dir +1 east, -1 west. */
function front(p,dir,view){
  const u=upperPlan(p),m=new MeshBuilder(),b=new Bands({view}),{cella:c,outer:o,porch:q,frieze:f}=u,far=view==='far';
  const z=v=>dir*v,slab=(x0,y0,z0,x1,y1,z1,bevel,aux=[.10,.3,.2,0])=>box(m,[x0,y0,Math.min(z(z0),z(z1))],[x1,y1,Math.max(z(z0),z(z1))],bevel,aux);
  // Architrave: one stone from each column to the next, and one from each corner column back to its anta.
  const at=[-c.x,...p.pxs.slice(1,-1),c.x],bed=f.foot-taenia.h;
  for(let i=1;i<at.length;i++)slab(at[i-1]+(i>1?.0008:0),q.foot,q.z1,at[i]-(i<at.length-1?.0008:0),bed,c.z,.004);
  for(const s of [-1,1])slab(...(s<0?[-c.x,q.foot,q.anta,-q.x]:[q.x,q.foot,q.anta,c.x]),bed,q.z1-.0008,.004);
  // Over it a course cut back behind the frieze, then the crown and the last course under the ceiling.
  for(const [y0,y1,back] of [[bed,f.foot,0],[f.foot,f.top,c.back],[f.top,u.lid,0]]){
    slab(-c.x+back,y0,q.z1,c.x-back,y1,c.z-back,0);
    for(const s of [-1,1])slab(...(s<0?[-c.x+back,y0,q.anta,-q.x]:[q.x,y0,q.anta,c.x-back]),y1,q.z1,0);
  }
  // The antae and the wall behind them carry it on the inside.
  for(const s of [-1,1])slab(...(s<0?[-q.wall-.02,q.foot,q.z0,-q.x]:[q.x,q.foot,q.z0,q.wall+.02]),u.lid,q.anta,0);
  bar(m,2,dir,z(c.z),-c.x,c.x,f.foot-taenia.h,f.foot,taenia.out,1,1);
  paint(b,'red',2,dir,z(c.z+taenia.out+.002),-c.x-taenia.out,c.x+taenia.out,f.foot-taenia.h+.008,f.foot-.008);
  // Regulae over the columns and between them; the last ones move to the corners.
  const last=c.x-regula.w/2,over=[-last,...p.pxs.slice(1,-1),last];
  for(const x of [...over,...over.slice(1).map((v,i)=>(v+over[i])/2)]){
    const y=f.foot-taenia.h-regula.h,face=c.z+regula.out;
    slab(x-regula.w/2,y,c.z-.05,x+regula.w/2,y+regula.h+.002,face,.003);
    paint(b,'blue',2,dir,z(face+.002),x-regula.w/2+.004,x+regula.w/2-.004,y+.004,y+regula.h-.002);
    if(!far)for(let i=0;i<regula.guttae;i++){
      m.push().translate(x+((i+.5)/regula.guttae-.5)*regula.w,y-regula.drop,z(c.z+regula.out/2+.006));
      lathe(m,[[.0005,0,.3,0],[.033,0,.3,.6,true],[.027,regula.drop+.002,.3,0]],8);
      m.pop();
    }
  }
  // Inner side of the entablature: the course behind the triglyphs, and its mouldings.
  slab(-o.x-1.05,o.foot,o.z,o.x+1.05,u.lid+.02,o.z+1.05,0);
  mouldings(m,b,2,dir,z(c.z),-c.x,c.x,1,1,u);
  mouldings(m,b,2,-dir,z(o.z),-o.x,o.x,-1,-1,u);
  // The same round the porch.
  mouldings(m,b,2,dir,z(q.z0),-q.x,q.x,-1,-1,u);
  mouldings(m,b,2,-dir,z(q.z1),-q.x,q.x,-1,-1,u);
  const z0=z(q.z0),z1=z(q.z1),lo=Math.min(z0,z1),hi=Math.max(z0,z1);
  for(const s of [-1,1])mouldings(m,b,0,-s,s*q.x,lo,hi,-1,-1,u);
  // Beams, coffers between them, and behind the coffers the stone that keeps the sun out.
  const plan=coffering(p),sort=(v,w)=>dir>0?[v,w]:[-w,-v];
  for(const x of u.beams)carry(m,b,x,...sort(c.z,o.z),u);
  for(const x of plan.inner)carry(m,b,x,...sort(q.z0,q.z1),u);
  for(const f of [...plan.end,...plan.porch])
    field(m,b,f.kind,u.lid,f.x0,f.x1,...sort(f.z0,f.z1),middles(f.nx,f.w,(f.x0+f.x1)/2),middles(f.nz,f.d,dir*(f.z0+f.z1)/2));
  slab(-q.x,u.lid+.30,q.z0,q.x,u.lid+.42,q.z1,0);
  slab(-c.x,u.lid+.30,c.z,c.x,u.lid+.42,o.z,0);
  return {m,b};
}

/** Half of one long side: s the side, dir the half. */
function flank(p,s,dir,view){
  const u=upperPlan(p),m=new MeshBuilder(),b=new Bands({view}),{cella:c,outer:o,frieze:f}=u;
  const span=(v,fn)=>dir>0?fn(0,v):fn(-v,0),mitre=k=>dir>0?[0,k]:[k,0];
  span(c.z,(a,e)=>{
    const [ma,mb]=mitre(1);
    bar(m,0,s,s*c.x,a,e,f.foot-taenia.h,f.foot,taenia.out,ma,mb);
    paint(b,'red',0,s,s*(c.x+taenia.out+.002),a-ma*taenia.out,e+mb*taenia.out,f.foot-taenia.h+.008,f.foot-.008);
    mouldings(m,b,0,s,s*c.x,a,e,ma,mb,u);
  });
  span(o.z,(a,e)=>{
    const x0=s*o.x,x1=s*(o.x+1.05);
    box(m,[Math.min(x0,x1),o.foot,a],[Math.max(x0,x1),u.lid+.02,e],0,[.1,.3,.2,0]);
    mouldings(m,b,0,-s,s*o.x,a,e,...mitre(-1),u);
    const w0=s*c.x,w1=s*o.x;
    box(m,[Math.min(w0,w1),u.lid+.30,a],[Math.max(w0,w1),u.lid+.42,e],0,[.1,.3,.2,0]);
  });
  // The middle one of the 53 slabs lies across the middle of the temple and belongs to the eastern half.
  const {flank:q,corner:[x0,x1,z0,z1]}=coffering(p),joint=j=>q.z0+j*q.d,from=dir>0?slabs>>1:0,to=dir>0?slabs:slabs>>1;
  const mid=s*q.mid,za=joint(from),zb=joint(to),over=(v,w)=>s>0?[v,w]:[-w,-v];
  field(m,b,'flank',u.lid,...over(q.x0,q.x1),za,zb,middles(2,q.w,mid),Array.from({length:to-from},(_,j)=>joint(from+j+.5)));
  // The meander: one line between the two rows, and one from wall to wall between each pair of coffers.
  const line=(at,t,up,l)=>b.strip('key',at,t,up,[0,-1,0],l,meander,{ao:[.92,.92]}),y=u.lid-.004,l=(q.x1-q.x0-meander)/2;
  line([mid-meander/2,y,(za+zb)/2],[0,0,-1],[1,0,0],zb-za);
  for(let j=Math.max(1,from);j<to;j++)for(const k of [-1,1])line([mid+k*(meander+l)/2,y,joint(j)-meander/2],[1,0,0],[0,0,1],l);
  // Between the outermost beam and the first coffers the stone is plain.
  const [xa,xb]=over(x0,x1),[a,e]=dir>0?[z0,z1]:[-z1,-z0];
  m.quadP([xa,u.lid,a],[xb,u.lid,a],[xb,u.lid,e],[xa,u.lid,e],[.13,.3,.1,0]);
  return {m,b};
}

const made=({m,b},stone,name,view)=>{
  const g=new Group(),mesh=new Mesh(m.geometry(),stone);
  g.name=name+'-'+view;
  mesh.name=name+':stone';mesh.castShadow=mesh.receiveShadow=true;
  g.add(mesh,b.mesh(name));
  return g;
};

/** Six parts, each with a near and a far form. levels(at,[form,from],...) makes a part. */
export function parthenonCeiling(p,stone,levels){
  const g=new Group(),y=p.wallTop-1;
  g.name='Parthenon:upper';
  for(const dir of [-1,1]){
    const name='Parthenon:'+(dir>0?'east':'west')+'-ceiling',views=['mid','far'].map(v=>made(front(p,dir,v),stone,name,v));
    g.add(levels([0,y,dir*(p.zPorchF+.4)],[views[0],0],[views[1],34]));
    for(const s of [-1,1]){
      const side=name+(s>0?'-north':'-south'),f=['mid','far'].map(v=>made(flank(p,s,dir,v),stone,side,v));
      g.add(levels([s*(p.cw/2+1.2),y,dir*p.az/2],[f[0],0],[f[1],38]));
    }
  }
  return g;
}
