// The ground on which the Erechtheion stands: high on the south and the east, some three metres lower on the
// north and the west. Every face between the two levels is a wall that holds one of them up.
//
// Known. The steps of the east porch and of the south side; a small paved court east of the north porch, with twelve
// marble steps down from the high ground and more steps on the north, against the wall of the Acropolis (M. B.
// Hollinshead, AJA 119, 2015, 177-190); the plan of G. P. Stevens (Hesperia 5, 1936, fig. 66).
// Ours: going and rise of those steps, the number on the north side, the pattern of the paving, and how the terrace of
// the old temple ends in the west.
import {Group,Mesh} from 'three';
import {MeshBuilder,box} from './geom.js';
import {Ashlar} from './ashlar.js';

const carved=(builder,material,part,walkable=false,vary)=>{
  const mesh=new Mesh(builder.geometry(vary),material);
  mesh.name='erechtheion:'+part;
  mesh.castShadow=mesh.receiveShadow=true;
  if(walkable)Object.assign(mesh.userData,{walkable:true,walkableMaxLift:7,noMerge:true});
  return mesh;
};

/** Heights from a to b in courses near `h` high. */
export const courses=(a,b,h)=>{const n=Math.max(1,Math.round((b-a)/h));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)};

/** Slabs in broken bond over a rectangle, their top at y. */
export function flags(w,[x0,x1,z0,z1],y,{row=1.1,length=1.45,along='z',rough=false}={}){
  const [a0,a1,b0,b1]=along==='z'?[x0,x1,z0,z1]:[z0,z1,x0,x1],rows=Math.max(1,Math.round((a1-a0)/row)),d=(a1-a0)/rows;
  const n=Math.max(1,Math.round((b1-b0)/length)),l=(b1-b0)/n;
  for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
    const p=Math.max(b0,b0+(i-(j%2)/2)*l),q=Math.min(b1,b0+(i+1-(j%2)/2)*l);
    if(q-p<.05)continue;
    const a=a0+j*d,b=a+d;
    w.block(1,1,along==='z'?[a,y-.10,p]:[p,y-.10,a],along==='z'?[b,y,q]:[q,y,b],{flat:true,rough});
  }
}

/** A free-standing wall along z (axis 0) or x (axis 2) with jointed faces, solid between them, and a coping.
 *  from, to: its ends; at: its middle; y0, y1: foot and top of the coping. ends: which ends show their stone. */
export function precinctWall(w,axis,at,from,to,y0,y1,{thick=.48,coping=.20,out=.09,rise=.42,ends=[true,true],foot=0}={}){
  const h=thick/2,top=y1-coping,lines=courses(y0,top,rise),put=(d,y,s)=>axis===0?[d,y,s]:[s,y,d];
  for(const s of [-1,1])w.wall(axis,s,at+s*h,from,to,lines,{length:1.22,rough:true});
  const block=(m,d0,d1,a,b,p,q,r=0)=>{const u=put(at+d0,p,a),v=put(at+d1,q,b);box(m,u,v,r);};
  w.plain(m=>{
    block(m,-h+.02,h-.02,from+.004,to-.004,y0,top);
    if(foot)block(m,-h-.05,h+.05,from-(ends[0]?.05:0),to+(ends[1]?.05:0),y0,y0+foot,.006);
    const n=Math.max(1,Math.round((to-from)/1.3)),l=(to-from)/n;
    for(let i=0;i<n;i++)block(m,-h-out,h+out,from+i*l-(i||!ends[0]?0:out)+.002,from+(i+1)*l+(i===n-1&&ends[1]?out:0)-.002,top,y1-.05,.008);
    // A low ridge that sheds the rain.
    const a=from-(ends[0]?out:0),b=to+(ends[1]?out:0),e=h+out;
    m.quadP(...(axis===0?[put(at+e,y1-.05,b),put(at+e,y1-.05,a),put(at,y1,a),put(at,y1,b)]:[put(at+e,y1-.05,a),put(at+e,y1-.05,b),put(at,y1,b),put(at,y1,a)]));
    m.quadP(...(axis===0?[put(at-e,y1-.05,a),put(at-e,y1-.05,b),put(at,y1,b),put(at,y1,a)]:[put(at-e,y1-.05,b),put(at-e,y1-.05,a),put(at,y1,a),put(at,y1,b)]));
    for(const [k,show] of ends.entries())if(show){
      const s=k?b:a,p=[put(at-e,y1-.05,s),put(at+e,y1-.05,s),put(at,y1,s)],turn=(k===1)===(axis===0);
      const id=(turn?p:[p[1],p[0],p[2]]).map(q=>m.v(...q,...put(0,0,k?1:-1)));
      m.t(...id);
    }
  });
  // The ends of the wall in the same courses.
  for(const [k,show] of ends.entries())if(show)
    w.wall(2-axis,k?1:-1,k?to:from,at-h,at+h,lines,{length:thick,rough:true});
}

/** The high ground with its steps. paving, rough: marble and limestone with vertexColors for jointed stones. */
export function highTerrace({cella,north,west:room,yard,court},{poros,marble,paving,rough}){
  const g=new Group(),core=new MeshBuilder(),steps=new MeshBuilder(),side=cella.w/2,back=cella.back;
  const top=yard.top,under=top-.14,east=15,out=court.terrace,edge=11.42;
  // What fills the terrace. It stops round the western rooms, which lie on the lower level.
  const e=.02;   // behind the edges of the flags
  box(core,[-edge+e,-10,back],[-side+.02,under,east-e]);
  box(core,[-side+.02,-10,room.front+.02],[side-.02,under,east-e]);
  box(core,[side-.02,-10,yard.head+.02],[yard.terrace-e,under,east-e]);
  box(core,[out+e,-10,court.gate-.2+e],[-court.half+.2,under,back+.01]);
  box(core,[out+e,-10,back],[-edge+.03,under,-3.5-e]);
  // Four steps, seen on the south and the east, and on the north as far as the corner of the porch.
  for(let i=0;i<4;i++){
    const x=5.95+i*.34,z=10.45+i*.34,y=-i*.19;
    for(const [o,y0,y1] of [[-.03,y-.19,y-.052],[.03,y-.052,y]]){
      box(steps,[-x-o,y0,back+.24],[-side+.01,y1,z+o],.004);
      box(steps,[-side+.01,y0,room.front+.02],[side-.01,y1,z+o],.004);
      box(steps,[side-.01,y0,yard.head],[x+o,y1,z+o],.004);
    }
  }
  // The steps of the south side end against a block that also closes the wall of the precinct.
  box(steps,[-7.16,under-.6,back-.24],[-side+.02,court.southTop-.12,back+.24],.008);
  box(steps,[-7.22,court.southTop-.12,back-.30],[-side+.02,court.southTop,back+.30],.010);
  // Marble in front of the steps, limestone over the ground of the old temple.
  const near=new Ashlar(),far=new Ashlar();
  flags(near,[-edge,-6.9,back+.24,east],top);
  flags(near,[-6.9,6.9,11.4,east],top,{along:'x'});
  flags(near,[6.9,yard.terrace,yard.head+.5,east],top);
  flags(far,[out,-court.half-.2,court.gate-.2,back+.24],top,{row:1.24,length:1.9,rough:true});
  flags(far,[out,-edge,back+.24,-3.5],top,{row:1.24,length:1.9,rough:true});
  for(const [w,x0,x1,z0,z1] of [[near,-edge,yard.terrace,back+.24,east],[far,out,-edge,back+.24,-3.5]])w.plain(m=>{
    m.quadP([x0,under-.3,z1],[x1,under-.3,z1],[x1,top,z1],[x0,top,z1]);
    m.quadP([x0,under-.3,z0],[x0,under-.3,z1],[x0,top,z1],[x0,top,z0]);
  });
  const pave=(w,mat,part,vary)=>{const m=carved(w,mat,part,true,vary);m.castShadow=false;m.userData.castShadow=false;return m;};
  g.add(carved(core,poros,'retaining-embankment'),carved(steps,marble,'upper-steps',true),
    pave(near,paving,'terrace-paving',.15),pave(far,rough,'old-temple-terrace',.26));
  return g;
}

/** The paved court on the north side: its stair, the steps against the wall of the Acropolis, and the pavement. */
export function northCourt({north,cella,yard:y},{marble,paving,poros}){
  const g=new Group(),steps=new MeshBuilder(),floor=new Ashlar(),core=new MeshBuilder(),wall=cella.w/2+.02;
  const west=north.end-.30,end=-1.2,deep=y.deep;
  const tread=(x0,x1,z0,z1,top)=>{
    box(steps,[x0,y.floor-.3,z0],[x1,top,z1],.006);
  };
  for(let i=1;i<y.count;i++)tread(wall,deep,y.foot+(i-1)*y.going,y.head+.02,y.floor+i*y.rise);
  // The topmost riser is the edge of the terrace.
  box(steps,[wall,y.floor-.3,y.head],[y.terrace,y.top,y.head+.5],.006);
  for(let i=1;i<=3;i++)tread(y.bank+(i-1)*y.tread,deep+.6,end+(i-1)*y.tread,y.foot+.05,y.floor+i*y.rise);
  box(core,[wall-.01,-10,west+.02],[deep+1.6,y.floor-.08,y.foot+.2]);
  flags(floor,[wall-.01,deep+1.6,west,y.foot+.05],y.floor,{row:1.02,length:1.5});
  floor.plain(m=>m.quadP([wall,y.floor-.3,west],[wall,y.floor,west],[deep+1.6,y.floor,west],[deep+1.6,y.floor-.3,west]));
  const paved=carved(floor,paving,'north-court-paving',true,.15);
  g.add(carved(core,poros,'north-court-bed'),carved(steps,marble,'north-stairs',true),paved);
  return g;
}

/** Outer face of the north wall from the low courts to the crown: one bond from end to end. */
export function northFace({cella,north,yard},door){
  const w=new Ashlar(),face=cella.w/2+.033,f=north.floor,lines=[...courses(f,yard.top,.49),-.38,...Array.from({length:13},(_,i)=>i*.547)];
  w.wall(0,1,face,cella.back,cella.front,lines,{length:1.29,openings:[{a:north.z-door.half,b:north.z+door.half,sill:f,head:f+door.h}]});
  w.wall(0,1,face+.05,north.end-.55,yard.head,courses(yard.floor-.02,f,.43),{length:1.29});
  w.plain(m=>box(m,[face-.02,f-.05,north.end-.02],[face+.05,f,yard.head],.004));
  return w;
}
