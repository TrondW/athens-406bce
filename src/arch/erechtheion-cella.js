// The eastern cella of the Erechtheion, temple of Athena Polias: walls, door, windows, floor and ceiling.
//
// Known (Stevens in Paton, The Erechtheum, 1927, pp. 33-47, 146-150; the plan is in erechtheion-plan.js):
// a door between two windows, its lining of bronze or of wood sheathed in bronze; on the lintel of a window two
// consoles, a Lesbian cyma, egg and dart, leaf and tongue, bead and reel; the inner faces in ordinary courses,
// their mouldings left smooth for paint. The accounts of 408/7 (IG I3 476) pay for a wooden ceiling: coffers
// glued and set, bronze flowers in them after wax models, gilded with leaf, and the kymation of the inner
// epistyle painted in encaustic at five obols a foot.
// Ours: the panels and nails of the leaves (after the painted doors of Attic vases), the shutters, the pattern
// of the floor, number and colours of the coffers, and the opening over the lamp.
import {Group,Matrix4,Mesh} from 'three';
import {Ashlar} from './ashlar.js';
import {MeshBuilder,boxC,box,ellipsoid,lathe,surface,tube} from './geom.js';
import {Bands} from './ornament-bands.js';
import {coffer,rosette,steps} from './coffers.js';
import {doorBracket} from './erechtheion-door.js';
import {leafPlan,leaves,wallLines} from './erechtheion-plan.js';
import {standable} from '../world/ground.js';
import {fires} from '../materials/fire-kit.js';
import {lampFlame} from '../core/cella-light.js';
import {templeLamp} from '../core/temple-rope.js';
import {clothMesh,furnishCella,ropeOf} from './erechtheion-image.js';

const openings=({door,windows})=>[{a:-door.half,b:door.half,sill:door.sill,head:door.head},
  ...windows.map(w=>({a:w.x-w.half,b:w.x+w.half,sill:w.sill,head:w.head}))];
// Neighbouring lintels meet on the middle of the pier between them.
const bear=room=>(room.windows[1].x-room.windows[1].half-room.door.half)/2;

/** Outer face of the east wall, laid on an Ashlar. */
export function eastFront(wall,{cella,room}){
  wall.wall(2,1,room.face,-cella.w/2,cella.w/2,wallLines,{openings:openings(room),bear:bear(room),length:1.30});
}

/** The solids inside the walls, as [x0,x1,y0,y1,z0,z1]. They carry the shadows. The map of the sun holds the far
 *  sides of solids, so these keep a hand's breadth behind every face, or the sun would shine in along the corners. */
export function cellaSolids({cella,room,west},H){
  const {half,back,front,face,top}=room,w=cella.w/2,e=.003,m=(half+w)/2,list=[
    [-w,w,0,H,west.front+.02,back-.30],
    [-w,-m,0,H,back-.32,cella.front-.02],[m,w,0,H,back-.32,cella.front-.02],
    [-m-.02,m+.02,top+.006,H,back-.32,front+.3],
    [-m-.02,m+.02,-.5,-.12,back-.32,front+.3]];
  // The east wall between and round its openings.
  const wall=(x0,x1,y0,y1)=>list.push([x0,x1,y0,y1,front+.20,face-.16]);
  let x=-m-.02;
  for(const {a,b,sill,head} of openings(room).sort((p,q)=>p.a-q.a)){
    wall(x,a-e,-.5,H);
    wall(a-e,b+e,-.5,sill-e);
    wall(a-e,b+e,head+e,H);
    x=b+e;
  }
  wall(x,m+.02,-.5,H);
  return list;
}

/** Inner faces of the four walls. */
function innerWalls({room}){
  const w=new Ashlar(),{half,back,front,floor}=room;
  const lines=[floor,...Array.from({length:12},(_,i)=>1.38+(i-2)*.4995)];
  w.wall(2,-1,front,-half,half,lines,{openings:openings(room),bear:bear(room)});
  w.wall(2,1,back,-half,half,lines,{length:1.28});
  for(const s of [-1,1])w.wall(0,-s,s*half,back,front,lines,{length:1.34});
  return w;
}

/** Pavement of the cella, slabs in broken bond. */
function pavement({room:{half,back,front,floor}}){
  const w=new Ashlar(),rows=6,n=7,d=(front-back)/rows,l=2*half/n;
  for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
    const x0=Math.max(-half,-half+(i-(j%2)/2)*l),x1=Math.min(half,-half+(i+1-(j%2)/2)*l);
    if(x1-x0>.05)w.block(1,1,[x0,floor-.02,back+j*d],[x1,floor,back+(j+1)*d],{flat:true});
  }
  return w;
}

/** Mouldings on a face: each course [kind, height, projection of its foot, shape, depth], over a block of marble. */
function crown(b,m,x,y,face,half,courses){
  for(const [kind,h,out,shape,depth=0] of courses){
    const w=2*(half+out),z=face+out/2;
    if(kind)b.around(kind,x,y,z,w,out,h,{shape,depth,sides:'nwe'});
    boxC(m,x,y+h/2,face+(out-(kind?.003:0))/2-.01,w-(kind?.006:0),h,out-(kind?.003:0)+.02,kind?0:.005);
    y+=h;
  }
  return y;
}

/** Linings, crowns and sills of the door and the windows. */
function frames({room},view){
  const b=new Bands({view}),marble=new MeshBuilder(),bronze=new MeshBuilder(),{front,face,door,windows}=room;
  // The door: a lining of bronze as deep as the wall, in three fasciae outside and one within.
  const clear=door.half-door.lining,top=door.head-door.lining+.01,sill=door.sill;
  for(const s of [-1,1])box(bronze,[s>0?clear:-door.half,sill,front-.006],[s>0?door.half:-clear,top,face+.014],.003);
  box(bronze,[-door.half,top,front-.006],[door.half,door.head,face+.014],.003);
  const trim=(m,cx,foot,half,head,z,out,list)=>{
    for(const [from,to,lift] of list){
      const z0=Math.min(z,z+out*lift),z1=Math.max(z,z+out*lift);
      for(const s of [-1,1])box(m,[cx+(s>0?half+from:-half-to),foot,z0],[cx+(s>0?half+to:-half-from),head+from,z1],.0025);
      box(m,[cx-half-to,head+from,z0],[cx+half+to,head+to,z1],.0025);
    }
  };
  trim(bronze,0,sill,clear,top,face-.01,1,[[0,.086,.034],[.086,.178,.046],[.178,.262,.060]]);
  trim(bronze,0,sill-.087,clear,top,front+.01,-1,[[0,.10,.022],[.10,.19,.034]]);
  b.within(new Matrix4().makeTranslation(0,sill,0),()=>{
    b.frame('bead',clear,top-sill,face+.024,.080,.014,{shape:'pearl',depth:.007});
    b.frame('bead',clear,top-sill,face+.036,.172,.014,{shape:'pearl',depth:.007});
    b.frame('kyma',clear,top-sill,face+.048,.262,.034,{shape:'cyma',depth:.014});
  });
  // Gilt flowers on the middle fascia, set like those of the north door.
  if(!b.coarse){
    const flower=(x,y)=>rosette(b,{at:[x,y,face+.0365],t:[1,0,0],up:[0,1,0],out:[0,0,1],r:.030,depth:.011,petals:8,round:true,nu:2,nv:b.light?2:4});
    const n=13;for(const s of [-1,1])for(let i=0;i<n;i++)flower(s*(clear+.132),sill+.22+i*(top-sill-.36)/(n-1));
    for(let i=-3;i<=3;i++)flower(i*.33,top+.132);
  }
  crown(b,marble,0,top+.296,face,clear+.262,[['',.030,.045],['bead',.028,.050,'torus',.012],['egg',.082,.054,'ovolo',.034],
    ['kyma',.092,.100,'cyma',.040],['',.052,.165]]);
  // The sill, as deep as the wall, and flush with the pavement of the porch in front.
  box(marble,[-clear-.29,.001,face-.03],[clear+.29,sill-.003,face+.105],.006);
  for(const w of windows){
    const c=w.half-w.jamb,{x}=w;
    for(const s of [-1,1])box(marble,[x+(s>0?c:-w.half),w.ledge-.002,front-.005],[x+(s>0?w.half:-c),w.head+.002,face+.012],.003);
    marble.quadP([x-c,w.head,front],[x+c,w.head,front],[x+c,w.head,face],[x-c,w.head,face]);
    box(marble,[x-w.half-.045,w.sill+.002,front-.028],[x+w.half+.045,w.ledge,face+.058],.006);
    trim(marble,x,w.ledge,c,w.head,face,1,[[0,.060,.020],[.060,.118,.032]]);
    b.within(new Matrix4().makeTranslation(x,w.ledge,0),()=>{
      b.frame('bead',c,w.head-w.ledge,face+.010,.118,.016,{shape:'pearl',depth:.010});
      b.frame('kyma',c,w.head-w.ledge,face+.008,.134,.046,{shape:'cyma',depth:.030});
    });
    const y=w.head+.236;
    for(const s of [-1,1]){
      marble.push().translate(x+s*(w.half-.045),y,face).scale(.83,.50,.50);
      doorBracket(marble,0,0,0,b.coarse||b.light?0:.45);
      marble.pop();
    }
    crown(b,marble,x,y,face,w.half+.02,[['bead',.022,.052,'torus',.010],['kyma',.058,.056,'cyma',.030],['egg',.062,.090,'ovolo',.030],
      ['leaf',.044,.124,'beak',.016],['',.036,.200]]);
  }
  return {b,marble,bronze};
}

/** One leaf, hinged at x = 0, its outer side towards +z. */
function leaf(wood,metal,view){
  const {width:w,height:h,thick:t}=leafPlan,stile=.165,rails=[[0,.27],[1.46,1.68],[3.02,3.20],[h-.21,h]];
  boxC(wood,w/2,h/2,0,w-.02,h-.02,.040,0);
  for(const x of [stile/2,w-stile/2])boxC(wood,x,h/2,0,stile,h,t,.005);
  for(const [a,b] of rails)boxC(wood,w/2,(a+b)/2,0,w-2*stile+.004,b-a,t-.008,.004);
  const z=t/2;
  // A gilt string round every panel, on both sides.
  for(let i=1;i<rails.length;i++){
    const y0=rails[i-1][1],y1=rails[i][0],x0=stile,x1=w-stile,r=.008;
    for(const s of [-1,1])for(const [cx,cy,sx,sy] of [[(x0+x1)/2,y0+r,x1-x0,2*r],[(x0+x1)/2,y1-r,x1-x0,2*r],[x0+r,(y0+y1)/2,2*r,y1-y0],[x1-r,(y0+y1)/2,2*r,y1-y0]])
      boxC(metal,cx,cy,s*.026,sx,sy,.014,.004);
  }
  const fine=view==='near',nail=(x,y,r=.029)=>{
    metal.push().translate(x,y,z-.001).rotateX(Math.PI/2);
    if(fine)lathe(metal,[[r*1.12,0,.5,0],[r*1.05,.006,.6,.3,true],[r*.98,.007,.4,0],[r*.76,r*.44],[r*.42,r*.68],[.0005,r*.76]],11);
    else lathe(metal,[[r*1.08,0],[r*.72,r*.50],[.0005,r*.76]],6);
    metal.pop();
  };
  const n=28;
  if(view!=='far'){
    for(let i=0;i<n;i++)for(const x of [stile/2,w-stile/2])nail(x,.075+i*(h-.15)/(n-1));
    for(const [a,b] of rails)for(let i=0;i<6;i++)nail(stile+.075+i*(w-2*stile-.15)/5,(a+b)/2);
  }
  // Bronze over the meeting edge, plates of the two pivots, and a ring in a round plate.
  boxC(metal,w-.004,h/2,0,.012,h-.004,t+.006,.002);
  for(const y of [.05,h-.05])boxC(metal,.10,y,0,.20,.09,t+.008,.003);
  metal.push().translate(w-stile/2-.004,1.235,z);
  metal.push().rotateX(Math.PI/2);lathe(metal,[[.074,0,.5,0],[.075,.005,.2,.5],[.066,.010,.5,0],[.052,.010,.4,0],[.040,.024],[.020,.034],[.0005,.036]],fine?28:12);metal.pop();
  tube(metal,(u,p)=>{const a=2*Math.PI*u;p[0]=.060*Math.sin(a);p[1]=.010-.060*(1-Math.cos(a));p[2]=.040-.012*(1-Math.cos(a))/2;},.0075,fine?32:14,fine?8:5);
  boxC(metal,0,.012,.034,.026,.026,.024,.005);
  metal.pop();
}
function door(plan,view){
  const wood=new MeshBuilder(),metal=new MeshBuilder();
  for(const {x,y,z,turn,hand} of leaves(plan)){
    for(const m of [wood,metal])m.push().translate(x,y,z).rotateY(turn).scale(hand,1,1);
    leaf(wood,metal,view);
    for(const m of [wood,metal])m.pop();
  }
  return {wood,metal};
}

/** Shutters laid back against the inner wall on both sides of each window. */
function shutters({room:{front,windows}},wood,metal){
  for(const w of windows)for(const s of [-1,1]){
    const c=w.half-w.jamb,h=w.head-w.ledge+.03,l=c+.012;
    for(const m of [wood,metal])m.push().translate(w.x+s*(c+.012),w.ledge-.015,front-.012).scale(s,1,-1);
    for(let i=0;i<3;i++)boxC(wood,(i+.5)*l/3,h/2,.018,l/3-.003,h,.026,.003);
    for(const y of [.24,h/2,h-.24]){
      boxC(wood,l/2,y,.044,l-.03,.105,.028,.004);
      for(const x of [.09,l/2,l-.09]){metal.push().translate(x,y,.058);ellipsoid(metal,.011,.011,.008,8,4);metal.pop();}
    }
    for(const y of [.24,h-.24]){boxC(metal,-.012,y,.040,.085,.040,.007,.002);metal.push().translate(-.010,y,.034);boxC(metal,0,0,0,.020,.075,.020,.006);metal.pop();}
    for(const m of [wood,metal])m.pop();
  }
}

/** The bays of the ceiling: edges of the beams, and the cells of the coffers between them. */
export function ceilingPlan({room:{half,back,front}}){
  const beams=4,wide=.34,bay=(2*half-beams*wide)/(beams+1),rows=9,d=(front-back)/rows,at=[],cells=[];
  for(let i=0;i<beams;i++)at.push(-half+(i+1)*bay+(i+.5)*wide);
  for(let i=0;i<=beams;i++)for(let k=0;k<2;k++)for(let j=0;j<rows;j++)
    cells.push({x:-half+i*(bay+wide)+(k+.5)*bay/2,z:back+(j+.5)*d,w:bay/2,d,bay:i,k,row:j});
  // The coffer over the lamp stands open for its smoke.
  const vent=cells.find(c=>c.bay===3&&c.k===1&&c.row===1);
  return {at,wide,bay,cells,vent};
}

/** Ceiling of timber: four beams with their painted eggs, a lattice of battens, and coffers with gilt bronze flowers. */
function ceiling(plan,view){
  const {room:{half,back,front,beam,top}}=plan,{at,wide,bay,cells,vent}=ceilingPlan(plan);
  const b=new Bands({view}),wood=new MeshBuilder(),soot=new MeshBuilder(),y=top-.17,mid=(back+front)/2,long=front-back;
  // The painted kymation on the wall: beads, Lesbian leaves, eggs.
  const sides=[[0,back,0,2*half],[0,front,Math.PI,2*half],[-half,mid,Math.PI/2,long],[half,mid,-Math.PI/2,long]];
  const foot=wallLines.at(-1);
  for(const [x,z,yaw,l] of sides){
    const o={start:-1,end:-1},c=Math.cos(yaw),s=Math.sin(yaw),run=(kind,yy,h,out,q)=>b.run(kind,x+s*out,yy,z+c*out,yaw,l-2*out,h,{...o,...q});
    run('bead',foot,.030,.002,{shape:'torus',depth:.010});
    run('kyma',foot+.030,.095,.002,{shape:'cyma',depth:.030,ao:[.95,.88]});
    run('egg',foot+.125,.0995,.032,{shape:'ovolo',depth:.040,ao:[.92,.86]});
  }
  for(const x of at){
    box(wood,[x-wide/2,beam,back],[x+wide/2,y+.02,front],.006);
    for(const s of [-1,1])b.run('eggblue',x+s*wide/2,y-.056,mid,s*Math.PI/2,long,.056,{shape:'egg',depth:.026,ao:[.80,.88]});
  }
  // The under face of the lattice, open where the coffers rise.
  const open=.56,strip=(x0,x1,z0,z1)=>wood.quadP([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[.2,0,0,0]);
  for(let i=0;i<=at.length;i++){
    const x0=-half+i*(bay+wide),row=cells.filter(c=>c.bay===i&&c.k===0),e=(bay/2-open)/2;
    for(const [a,q] of [[0,e],[e+open,3*e+open],[3*e+2*open,bay]])strip(x0+a,x0+q,back,front);
    let z=back;
    for(const {z:c} of [...row,{z:front+open/2}]){
      for(const k of [0,1])strip(x0+e+k*(open+2*e),x0+e+open+k*(open+2*e),z,Math.min(front,c-open/2));
      z=c+open/2;
    }
  }
  for(const c of cells){
    if(c===vent){
      const a=open/2,h=.165,p=[[-a,-a],[a,-a],[a,a],[-a,a]].map(([u,v])=>[c.x+u,c.z+v]);
      for(let k=0;k<4;k++){const [q,r]=[p[k],p[(k+1)%4]];soot.quadP([q[0],y,q[1]],[r[0],y,r[1]],[r[0],y+h,r[1]],[q[0],y+h,q[1]],[.8,0,0,0]);}
      soot.quadP(...p.map(([u,v])=>[u,y+h,v]),[1,0,0,0]);
      continue;
    }
    // Those beside it have caught what the palm let go.
    const clean=Math.min(.9,.30+.33*Math.hypot(c.x-vent.x,c.z-vent.z));
    coffer(b,c.x,y,c.z,[c.w,c.d],[open,open],{list:steps.cella,lid:'flower',tone:'ochre',rim:false,turn:0,shade:[clean,clean]});
  }
  return {b,wood,soot};
}

const made=(builder,material,part,cast=true)=>{
  const mesh=new Mesh(builder.geometry(),material);
  mesh.name='erechtheion:'+part;mesh.castShadow=cast;mesh.receiveShadow=true;
  if(!cast)mesh.userData.castShadow=false;
  return mesh;
};

/**
 * The room and what stands in it (erechtheion-image.js). levels(at,[form,from],...) gives the near and far views;
 * materials: marble, laid (with its own joints), wood, bronze, gold, olive for the old image, and dark for soot.
 */
export function easternCella(plan,{marble,laid,wood,bronze,gold,olive=wood,soot},levels){
  const g=new Group(),{room}=plan;
  g.name='erechtheion:eastern-cella';
  g.add(made(innerWalls(plan),laid,'cella-inner-walls',false));
  const floor=standable(made(pavement(plan),laid,'cella-floor',false),7);
  floor.userData.noMerge=true;
  // The top of the sill, a tread by itself.
  const {door:{half,lining,sill},front,face}=room,tread=new MeshBuilder(),c=half-lining+.29;
  tread.quadP([-c,sill,face+.105],[c,sill,face+.105],[c,sill,face],[-c,sill,face]);
  // Thirty thousand sandals a year have worn it hollow. The dip is ours.
  surface(tread,(u,v,q)=>{const x=-half+2*half*u;q[0]=x;q[1]=sill-.013*Math.exp(-(((x-.08)/.42)**2))*Math.sin(Math.PI*v)**.6;q[2]=face+(front-face)*v},24,8,{aux:(u,v)=>[.25*Math.exp(-(((u-.5)/.2)**2)),.6*Math.exp(-(((u-.5)/.17)**2)),0,0]});
  const step=standable(made(tread,marble,'cella-sill',false),7);
  step.userData.noMerge=true;
  g.add(floor,step);
  // The lamp of Athena burnt day and night on one filling a year. Paus. 1.26.6.
  const flame=fires([['wick',{height:.045}]],'erechtheion:lamp-of-athena');flame.position.set(lampFlame[0],lampFlame[1]-.022,lampFlame[2]);flame.userData.noMerge=true;
  templeLamp.mesh=flame;templeLamp.show();g.add(flame);
  const dress=view=>{
    const q=new Group(),f=frames(plan,view),d=door(plan,view),c=ceiling(plan,view);
    q.name='erechtheion:cella-'+view;
    if(view!=='far')shutters(plan,d.wood,d.metal);
    // Furniture goes into the meshes of the room; only the old wood, the gold and the robe are drawn by themselves.
    const own=furnishCella(plan,view,{marble:f.marble,wood:d.wood,metal:d.metal,bands:f.b,soot:c.soot}),robe=clothMesh(own.cloth);
    robe.name='erechtheion:robe-of-polias';robe.castShadow=view==='near';robe.receiveShadow=true;robe.userData.noMerge=true;
    q.add(robe,made(own.dark,olive,'old-image',view==='near'));if(gold&&!own.gold.empty)q.add(made(own.gold,gold,'cella-gold',view==='near'));
    f.b.p.length&&q.add(f.b.mesh('erechtheion-cella-frames'));
    q.add(made(f.marble,marble,'cella-linings'),made(f.bronze,bronze,'cella-door-lining'),made(d.wood,wood,'cella-leaves'),
      made(d.metal,bronze,'cella-fittings'),c.b.mesh('erechtheion-cella-ceiling'),made(c.wood,wood,'cella-beams',false),made(c.soot,soot,'cella-vent',false));
    return q;
  };
  g.add(ropeOf(plan));
  g.add(levels([0,3,room.front],[dress('near'),0],[dress('mid'),13],[dress('far'),34]));
  return g;
}
