// What a visitor sees overhead in the three porches of the Erechtheion: the
// inner epistyle with its crowning moulding, marble beams and sunk coffers.
//
// Known: the crowning moulding of the inner epistyle of the maidens' porch is
// 6.3 cm high (British Museum, Smith 1892, no. 412), so the epistyle showed
// inside and the ceiling lay above it. Its roof stones were 13 by 5 feet
// (IG I3 474). In the north porch two coffers were left out side by side in the
// second row from the east, next to the wall, and a casing ran up from there
// through the roof (M. L. D'Ooge, The Acropolis of Athens, 1908): the open sky
// over the mark of Poseidon's trident in the rock (Pausanias 1.26.5).
// Ours: the depth of the beams and the number and size of the coffers.
import {MeshBuilder,box,sweep} from './geom.js';
import {beam,coffer,field,lining,steps} from './coffers.js';
import {maidenHeight} from './erechtheion-plan.js';

// Heights over the bearing of the epistyle, and how far its inner face stands from the axis of the columns.
export const northCeiling=Object.freeze({epistyle:.6175,crown:.7325,beam:.74,coffers:1.13,inner:.39,out:[.39,.447,.505]});
export const eastCeiling=Object.freeze({crown:.60,coffers:1.10,inner:[.276,.288,.30],lining:.33,wall:.025});
export const maidenCeiling=Object.freeze({crown:.566,coffers:.63,inner:.25,out:.28});

/** Clear space of a porch in the building's metres, inner = distance of its faces from the column axes. */
export function northRoom(n,inner){
  const front=n.wall+5.81-inner,half=4.695-inner;
  return {x0:n.wall,x1:front,z0:n.z-half,z1:n.z+half};
}
export function eastRoom({cella,east},inner){
  const x=east.at(-1)[0]-inner;
  return {x0:-x,x1:x,z0:cella.front+eastCeiling.wall,z1:east[0][1]-inner};
}
export function maidenRoom({south:s,cella},inner){
  return {x0:s.x-1.67+inner,x1:-cella.w/2,z0:s.z-2.43+inner,z1:s.z+2.43-inner};
}

/** A block w by d round (x,z) with the room taken out, as up to four boxes [x0,x1,z0,z1]. */
export function round({x0,x1,z0,z1},r){
  const parts=[];
  if(r.z0>z0)parts.push([x0,x1,z0,r.z0]);
  if(r.z1<z1)parts.push([x0,x1,r.z1,z1]);
  if(r.x0>x0)parts.push([x0,r.x0,Math.max(z0,r.z0),Math.min(z1,r.z1)]);
  if(r.x1<x1)parts.push([r.x1,x1,Math.max(z0,r.z0),Math.min(z1,r.z1)]);
  return parts.filter(([a,b,c,d])=>b-a>1e-6&&d-c>1e-6);
}

/** Epistyle of the north porch in three fasciae, inside and out, jointed over the columns. */
export function northEpistyle(n){
  const m=new MeshBuilder(),y=n.floor+n.height,xf=n.wall+5.81,half=4.695,{out,epistyle}=northCeiling;
  [0,.205,.41].forEach((lo,i)=>{
    const hi=[.205,.41,epistyle][i],o=out[i],q=.366+.012*i,cuts=[-half-o,-1.545,1.545,half+o];
    for(let k=1;k<4;k++)box(m,[xf-q,y+lo,n.z+cuts[k-1]],[xf+o,y+hi,n.z+cuts[k]],.0025);
    for(const s of [-1,1])for(const [a,b] of [[n.wall-.03,xf-3.067],[xf-3.067,xf-q]])
      box(m,[a,y+lo,n.z+(s<0?-half-o:half-q)],[b,y+hi,n.z+(s<0?-half+q:half+o)],.0025);
  });
  return m.geometry();
}

/** Where the porch stands out past the west front its entablature turns the corner and runs back
 *  over the return wall. e: distance of a course from the axes, as on the other three sides. */
export const northBack=n=>e=>n.wall+.025-e;

/** Antae of the north porch: the end of the return wall, and its answer to the east flank on the cella. */
export function northAntae({north:n}){
  const z=n.z+4.695,end=n.z-n.d/2;
  // The first runs up to the frame of the passage into the Pandroseion.
  return [{x0:n.wall-.672,x1:n.wall+.05,z0:end-.045,z1:n.passage-n.portal/2-.222,sides:'swe'},
    {x0:n.wall,x1:n.wall+.078,z0:z-.40,z1:z+.40,sides:'nse'}];
}

/** Stone of the back and of the antae. Ours, by analogy with the flanks: {marble, frieze}. */
export function northReturn(plan){
  const {north:n,cella}=plan,marble=new MeshBuilder(),frieze=new MeshBuilder();
  const beam=n.floor+n.height,{out,epistyle}=northCeiling,back=northBack(n);
  const course=(m,e,lo,hi,to=n.wall)=>
    box(m,[back(e),beam+lo,n.z-4.695-e],[to,beam+hi,cella.back+.02],.0025);
  [0,.205,.41].forEach((lo,i)=>course(marble,out[i],lo,[.205,.41,epistyle][i],n.wall-.03));
  course(marble,.565,epistyle,.7325);
  course(frieze,.505,.73,1.30);
  course(marble,.625,1.2975,1.4025);
  course(marble,.785,1.40,1.68);
  // Base of torus, hollow and torus, as high as those of the columns.
  const foot=[[0,0,.5,0,true]],torus=(x,y,r,n,from=-1)=>{for(let i=0;i<=n;i++){const a=(from+(1-from)*i/n)*Math.PI/2;foot.push([x+r*Math.cos(a),y+r*Math.sin(a),i?0:.5,0]);}};
  torus(.056,.051,.051,6);
  foot.push([.052,.105,.4,.3,true],[.052,.117,.2,.3,true]);
  for(let i=1;i<=5;i++)foot.push([.052-.024*i/5-.026*Math.sin(Math.PI*(i/5)**.86),.117+.069*i/5,.6*Math.sin(Math.PI*i/5),0]);
  foot.push([.028,.196,.3,.3,true]);
  torus(.022,.230,.034,5);
  foot.push([0,.268,.5,0,true]);
  for(const {x0,x1,z0,z1,sides} of northAntae(plan)){
    box(marble,[x0,n.floor,z0],[x1,beam-.004,z1],.003);
    box(marble,[x0-(sides.includes('w')?.05:0),beam-.20,z0-.05],[x1+.05,beam-.002,sides.includes('n')?z1+.05:z1],.004);
    sweep(marble,foot,sides.includes('w')?[[x0,z1],[x0,z0],[x1,z0],[x1,z1]]:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],n.floor);
  }
  return {marble:marble.geometry(),frieze:frieze.geometry()};
}

/** Epistyle of the maidens' porch, resting on the capitals. */
export function maidenEpistyle({south:s,cella}){
  const m=new MeshBuilder(),{out,inner,crown}=maidenCeiling;
  const x0=-1.67-out,wall=-cella.w/2-s.x,z=2.43+.32,xi=-1.67+inner,zi=2.43-inner;
  // The lowest fascia shows on both faces. Joints over the maidens.
  const cuts=[-z,-.81,.81,z];
  for(let k=1;k<4;k++)box(m,[x0,0,cuts[k-1]],[xi+.012,.19,cuts[k]],.0025);
  for(const q of [-1,1])for(const [a,b] of [[xi+.012,.11],[.11,wall]])
    box(m,[a,0,q<0?-z:zi-.012],[b,.19,q<0?-zi+.012:z],.0025);
  // Two more on the inside, up to the crowning moulding.
  for(const [lo,hi,e] of [[.19,.375,0],[.375,crown+.002,-.012]]){
    box(m,[xi-.12,lo,-zi+e],[xi-e,hi,zi-e],.002);
    for(const q of [-1,1])box(m,[xi-.12,lo,q<0?-zi-.1:zi+e],[wall,hi,q<0?-zi-e:zi+.1],.002);
  }
  return m.geometry();
}

/** North porch: four beams from the wall to the front, five rows of five coffers. */
export function northPorchCeiling(b,plan,open=false){
  const n=plan.north,y=n.floor+n.height,c=northCeiling,r=northRoom(n,c.inner),width=.60;
  const crown=(kind,h,hh,depth)=>{
    const o={shape:'egg',depth,start:-1,end:-1};
    b.run(kind,(r.x0+r.x1)/2,y+h,r.z0,0,r.x1-r.x0,hh,{...o,start:0});
    b.run(kind,(r.x0+r.x1)/2,y+h,r.z1,Math.PI,r.x1-r.x0,hh,{...o,end:0});
    b.run(kind,r.x1,y+h,(r.z0+r.z1)/2,-Math.PI/2,r.z1-r.z0,hh,o);
  };
  crown('bead',c.epistyle-.02,.024,.010);
  crown('egg',c.epistyle+.004,.062,.034);
  crown('kyma',c.epistyle+.066,c.crown-c.epistyle-.066,.024);
  const q={...r,x1:r.x1+.04,z0:r.z0-.04,z1:r.z1+.04};
  // The face behind the beams, with its crowning eggs.
  lining(b,{...q,y0:y+c.crown,y1:y+c.coffers,crown:.06,kind:'eggblue',ao:[.92,.78]});
  const wall=n.wall+.545,span=[wall,wall+5*.965];
  const rows=[0,1,2,3,4].map(j=>[Math.max(q.z0,n.z+(j-2.5)*1.878+(j?width/2:0)),Math.min(q.z1,n.z+(j-1.5)*1.878-(j<4?width/2:0))]);
  for(let j=1;j<5;j++)beam(b,'x',(q.x0+q.x1)/2,n.z+(j-2.5)*1.878,q.x1-q.x0,width,y+c.beam,y+c.coffers);
  for(const [j,[z0,z1]] of rows.entries()){
    const left=open&&j===3;
    field(b,{x0:span[0],x1:span[1],z0,z1,y:y+c.coffers,nx:5,nz:1,opening:[.80,.88],list:steps.north,lid:'flower',skip:i=>left&&i<2});
    // Plain margins of the end blocks.
    for(const [a,e] of [[q.x0,span[0]],[span[1],q.x1]])if(e-a>.002)
      b.flat('marble',[[a,y+c.coffers,z0],[e,y+c.coffers,z0],[e,y+c.coffers,z1],[a,y+c.coffers,z1]],.84);
    if(left)coffer(b,(span[0]+span[0]+2*.965)/2,y+c.coffers,(z0+z1)/2,[2*.965,z1-z0],[1.85,1.10],{list:[],lid:'open'});
  }
}

/** East porch: a beam over each inner column, two by three coffers in each bay. */
export function eastPorchCeiling(b,plan,H){
  const c=eastCeiling,r=eastRoom(plan,c.inner[2]),q=eastRoom(plan,c.lining),width=.46;
  const crown=(kind,h,hh,depth,room)=>{
    const o={shape:'egg',depth,start:-1,end:-1};
    b.run(kind,room.x0,H+h,(room.z0+room.z1)/2,Math.PI/2,room.z1-room.z0,hh,{...o,start:-1,end:0});
    b.run(kind,room.x1,H+h,(room.z0+room.z1)/2,-Math.PI/2,room.z1-room.z0,hh,{...o,start:0,end:-1});
    b.run(kind,0,H+h,room.z1,Math.PI,room.x1-room.x0,hh,o);
  };
  crown('bead',.515,.022,.010,r);crown('egg',.537,c.crown-.537,.030,r);
  lining(b,{...q,y0:H+c.crown-.004,y1:H+c.coffers,crown:.055,kind:'eggblue',ao:[.92,.78]});
  const axes=plan.east.map(([x])=>x),cuts=[q.x0,...axes.slice(1,-1),q.x1];
  for(const x of axes.slice(1,-1))beam(b,'z',x,(q.z0+q.z1)/2,q.z1-q.z0,width,H+c.crown,H+c.coffers);
  for(let i=1;i<cuts.length;i++)
    field(b,{x0:cuts[i-1]+(i>1?width/2:0),x1:cuts[i]-(i<cuts.length-1?width/2:0),z0:q.z0,z1:q.z1,
      y:H+c.coffers,nx:2,nz:3,opening:[.64,.70],list:steps.east,lid:'flower'});
}

/** Maidens' porch: four roof slabs side by side, their under sides sunk in coffers, with no beams. */
export function maidenPorchCeiling(b,plan){
  const c=maidenCeiling,r=maidenRoom(plan,c.inner-.012),y=plan.south.top+maidenHeight+plan.south.capital;
  const o={shape:'egg',depth:.028,start:-1,end:-1},x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,h=c.coffers-c.crown;
  for(const [kind,yy,hh,depth] of [['bead',c.crown-.018,.020,.009],['egg',c.crown+.002,h-.002,.028]]){
    const p={...o,depth};
    b.run(kind,x,y+yy,r.z0,0,r.x1-r.x0,hh,{...p,end:0});b.run(kind,x,y+yy,r.z1,Math.PI,r.x1-r.x0,hh,{...p,start:0});
    b.run(kind,r.x0,y+yy,z,Math.PI/2,r.z1-r.z0,hh,p);
    b.run(kind,r.x1,y+yy,z,-Math.PI/2,r.z1-r.z0,hh,{...p,start:0,end:0});
  }
  field(b,{...r,y:y+c.coffers,nx:5,nz:6,opening:[.60,.56],list:steps.maidens,lid:'flower'});
}
