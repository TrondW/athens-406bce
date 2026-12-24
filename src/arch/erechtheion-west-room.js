// The rooms behind the west front, three metres below the temple of Athena.
//
// Known. The great door to the north porch, the low plain door to the precinct of Pandrosos, a third at the head of a
// stair in the south-west corner that led up to the porch of the maidens, and a partition with two inner rooms
// behind it (Paton and Stevens, The Erechtheum, 1927; Pausanias 1.26.5 calls the building double).
// Pausanias saw the salt sea of Erechtheus in a well inside the building (1.26.5; Herodotos 8.55), and the accounts call
// a part of it after the mouth of a cistern (prostomiaion, IG I3 474). A great snake was said to live in the sanctuary;
// a honey cake was put out for it every month (Herodotos 8.41).
// Ours: the turn and the steps of the stair, the partition as one plain wall, the doors, pavement and ceiling, the
// round mouth of the well and its place, the hole at the foot of the wall, and the plate before it. The inner rooms and
// the porch stay shut.
import {Group,Mesh} from 'three';
import {MeshBuilder,box,boxC,disk,lathe,tube} from './geom.js';
import {Ashlar} from './ashlar.js';
import {courses,flags} from './erechtheion-terrace.js';

/** A wall between two faces, cut by openings {a,b,sill,head}, as boxes [x0,x1,y0,y1,z0,z1]. */
function pieces(axis,lo,hi,from,to,y0,y1,openings=[]){
  const list=[],put=(a,b,p,q)=>{if(b-a>1e-4&&q-p>1e-4)list.push(axis===0?[lo,hi,p,q,a,b]:[a,b,p,q,lo,hi])};
  let s=from;
  for(const {a,b,sill,head} of [...openings].sort((p,q)=>p.a-q.a)){put(s,a,y0,y1);put(a,b,y0,sill);put(a,b,head,y1);s=b;}
  put(s,to,y0,y1);return list;
}

/** Openings of the room: north door, west door, door of the maidens, along v, u and v. */
export function westOpenings({north:n,west:r},door){
  return {north:{a:n.z-door.half,b:n.z+door.half,sill:r.floor,head:r.floor+door.h},
    west:{a:r.door.x-r.door.half,b:r.door.x+r.door.half,sill:r.floor,head:r.floor+r.door.h},
    maidens:{a:r.maidens.z-r.maidens.half,b:r.maidens.z+r.maidens.half,sill:r.stair.sill,head:r.stair.sill+r.maidens.h}};
}

/** The solids of its four walls and of its ceiling, which carry the shadows. H: height of the outer walls. */
export function westSolids(plan,door,H){
  const {cella,west:r}=plan,w=cella.w/2,o=westOpenings(plan,door),f=r.floor,e=.01,q=.04;   // q: behind the laid faces
  const under=p=>[{...p,sill:p.sill-.08}];   // and well below the flags of a doorway
  return [...pieces(0,r.half+q,w-e,cella.back+.02,r.front+.3,f-.8,H,under(o.north)),
    ...pieces(0,-w+e,-r.half-q,cella.back+.02,r.front+.3,f-.8,H,under(o.maidens)),
    ...pieces(2,cella.back-r.ledge+q,r.back-q,-w-.2,r.half+q,f-.8,.90,under(o.west)),
    [-w,w,f-.8,H,r.front+q,r.front+.4],[-w,w,r.ceiling,H,r.back-.04,r.front+.3]];
}

/** Treads of the stair, [x0,x1,z0,z1,top], from the foot to the sill of the maidens' door. */
export function stairTreads({west:r}){
  const s=r.stair,list=[],z1=r.back+s.wide,x1=-r.half+s.wide+.2;
  for(let i=1;i<s.first;i++)list.push([s.foot-i*s.going,s.foot-(i-1)*s.going,r.back,z1,r.floor+i*s.rise]);
  const corner=s.foot-(s.first-1)*s.going;
  list.push([-r.half,corner,r.back,z1,r.floor+s.first*s.rise]);
  for(let i=1;i<=s.second;i++)list.push([-r.half,x1,z1+(i-1)*s.tread,z1+i*s.tread,r.floor+(s.first+i)*s.rise]);
  list.push([-r.half,x1,z1+s.second*s.tread,r.front,s.sill]);
  return list;
}

/** The hole of the snake in the partition: middle, half width, height. */
export const snakeHole=[3.80,.11,.20];
/** The jars of oil: u of each, and how far before the partition. */
export const oilJars={at:[-2.02,-2.44,-2.90],off:.26};
/** Middle of the well: u, and v from the partition. */
export const basinAt=[.62,-.86];
export function westRoom(plan,door,{laid,marble,wood,bronze,water,clay}){
  const g=new Group(),{west:r,north:n,cella}=plan,f=r.floor,o=westOpenings(plan,door),w=new Ashlar(),floor=new Ashlar();
  g.name='erechtheion:western-room';
  const high=courses(f,r.ceiling,.51),to=high.at(-1);
  w.wall(0,-1,r.half,r.back,r.front,high,{openings:[o.north],length:1.42});
  w.wall(0,1,-r.half,r.back,r.front,high,{openings:[o.maidens],length:1.42});
  w.wall(2,1,r.back,-r.half,r.half,courses(f,2.97,.51),{openings:[o.west],length:1.5});
  w.wall(2,-1,r.front,-r.half,r.half,high,{length:1.5});
  // Linings of the two low doors, and the sides of the great one.
  const trim=new MeshBuilder(),timber=new MeshBuilder(),metal=new MeshBuilder();
  const lining=(axis,lo,hi,{a,b,sill,head},t=.05)=>{
    const put=(p,q,y0,y1)=>axis===0?box(trim,[lo,y0,p],[hi,y1,q],.004):box(trim,[p,y0,lo],[q,y1,hi],.004);
    put(a-.004,a+t,sill,head-t);put(b-t,b+.004,sill,head-t);put(a-.004,b+.004,head-t,head+.004);
  };
  lining(0,r.half-.012,cella.w/2+.03,o.north,.02);
  // Outside of it stands the frame of the west front (erechtheion.js), as wide and in the same plane.
  lining(2,cella.back-r.ledge+.1,r.back+.012,o.west);
  lining(0,-cella.w/2+.1,-r.half+.012,o.maidens);
  // A plain door of boards. at: hinge, turn, hand; the leaf lies along +x from its hinge.
  const leaf=(x,y,z,turn,wide,h)=>{
    for(const m of [timber,metal])m.push().translate(x,y,z).rotateY(turn);
    const k=Math.max(3,Math.round(wide/.2));
    for(let i=0;i<k;i++)boxC(timber,(i+.5)*wide/k,h/2,0,wide/k-.004,h,.05,.004);
    for(const q of [.24,h/2,h-.24])for(const s of [-1,1]){
      boxC(timber,wide/2,q,s*.036,wide-.06,.12,.026,.004);
      for(let i=0;i<k;i++)boxC(metal,(i+.5)*wide/k,q,s*.052,.026,.026,.012,.004);
    }
    for(const m of [timber,metal])m.pop();
  };
  const d=o.west,m=o.maidens,half=(d.b-d.a)/2-.05;
  leaf(d.a+.05,f+.012,r.back+.03,-1.62,half-.004,r.door.h-.07);
  leaf(d.b-.05,f+.012,r.back+.03,Math.PI+1.62,half-.004,r.door.h-.07);
  leaf(-r.half-.12,m.sill+.012,m.b-.05,Math.PI/2,m.b-m.a-.10,r.maidens.h-.07);
  // The inner rooms: two shut doors in the partition.
  for(const x of [-1.15,2.4]){
    for(const s of [-1,1])box(trim,[x+(s>0?.60:-.78),f,r.front-.06],[x+(s>0?.78:-.60),f+2.52,r.front+.02],.005);
    box(trim,[x-.84,f+2.52,r.front-.075],[x+.84,f+2.74,r.front+.02],.006);
    leaf(x-.60,f+.012,r.front-.012,0,1.20,2.50);
  }
  // Pavement, and the stair in its corner with a low parapet along the open side.
  flags(floor,[-r.half,r.half,r.back,r.front],f,{row:.86,length:1.12,along:'x'});
  flags(floor,[d.a,d.b,cella.back-.1,r.back],f+.005,{length:1.2});   // from the threshold inwards
  flags(floor,[r.half,cella.w/2+.05,o.north.a,o.north.b],f+.005,{length:1.2});
  const stair=new MeshBuilder(),treads=stairTreads(plan);
  // Each block runs on a little under the next.
  for(const [i,[x0,x1,z0,z1,y]] of treads.entries())box(stair,[Math.max(-r.half,x0-(i<r.stair.first-1?.008:0)),f-.02,z0],[x1,y,Math.min(r.front,z1+(i<r.stair.first-1?0:.008))],.004);
  // The mouth of the well: one block, its rim scored by the ropes, salt on it, and dark water a hand's breadth down.
  const pool=new MeshBuilder();
  for(const m of [trim,pool])m.push().translate(basinAt[0],f,r.front+basinAt[1]);
  lathe(trim,[[.60,0,1,0,true],[.60,.07,.2,.5,true],[.565,.09,.6,0],[.535,.14],[.525,.44],[.545,.50],[.590,.525,0,.4],[.600,.60,0,.6],[.580,.625,0,.9],[.470,.625,0,.9],[.445,.605,0,.6],[.440,.40,.5,0],[.436,.13,.9,0]],40);
  for(let i=0;i<5;i++){const a=.5+i*1.21;trim.push().rotateY(a).translate(0,.617,.52);boxC(trim,0,.004,0,.030,.006,.135,.002,[.9,0,0,0]);trim.pop()}
  disk(pool,.442,.42,40,true);
  for(const m of [trim,pool])m.pop();
  // Where the snake lives: a hole low in the wall, and before it a plate with the cake of the month.
  const plate=new MeshBuilder(),[hx,hw,hh]=snakeHole,z=r.front;
  boxC(trim,hx,f+hh+.05,z-.018,2*hw+.24,.10,.05,.006);for(const s of [-1,1])boxC(trim,hx+s*(hw+.06),f+hh/2,z-.018,.12,hh,.05,.006);
  pool.quadP([hx+hw,f,z-.006],[hx-hw,f,z-.006],[hx-hw,f+hh,z-.006],[hx+hw,f+hh,z-.006]);
  plate.push().translate(hx-.03,f,z-.34);
  trim.push().translate(hx-.03,f,z-.34);lathe(trim,[[.060,0,.6,0],[.075,.008],[.125,.026,0,.5,true],[.120,.027],[.080,.014],[.0005,.012]],26);trim.pop();
  lathe(plate,[[.066,.016],[.072,.024],[.066,.043],[.030,.047],[.022,.058],[.0005,.062]],22);
  plate.pop();
  // Oil for the lamp upstairs, in three jars with wooden lids, beside the door of the partition.
  for(const [i,u] of oilJars.at.entries()){plate.push().translate(u,f,r.front-oilJars.off).rotateY(i*2.1);
    lathe(plate,[[.075,0],[.085,.015],[.082,.03],[.118,.10],[.150,.17],[.167,.23],[.172,.29],[.167,.35],[.150,.40],[.120,.437],[.085,.465],[.070,.50],[.074,.535],[.094,.550,0,.5,true],[.090,.562],[.070,.563],[.0005,.566]],22);
    for(const s of [-1,1])tube(plate,(t,q)=>{q[0]=s*(.076+.085*Math.sin(t*Math.PI)**.8);q[1]=.525-.125*t;q[2]=0;if(t>.8)q[0]=s*(.150-.01*(1-t))},.012,10,6);
    plate.pop()}
  // Ceiling of beams and boards.
  const y=r.ceiling-.02;
  timber.quadP([-r.half,y,r.back],[r.half,y,r.back],[r.half,y,r.front],[-r.half,y,r.front]);
  for(let i=0;i<6;i++){const x=-r.half+(i+.5)*2*r.half/6;box(timber,[x-.14,y-.30,r.back],[x+.14,y+.01,r.front],.008);}
  for(let i=0;i<8;i++){const z=r.back+(i+.5)*(r.front-r.back)/8;box(timber,[-r.half,y-.07,z-.045],[r.half,y+.01,z+.045],.004);}
  const add=(b,mat,part,walk)=>{
    const q=new Mesh(b.geometry(),mat);q.name='erechtheion:'+part;q.receiveShadow=true;q.castShadow=false;q.userData.castShadow=false;
    if(walk)Object.assign(q.userData,{walkable:true,walkableMaxLift:7,noMerge:true});g.add(q);
  };
  add(w,laid,'west-recess');add(floor,laid,'west-floor',true);add(stair,marble,'west-stair',true);
  add(trim,marble,'west-linings');add(timber,wood,'west-timber');add(metal,bronze,'west-nails');
  add(pool,water,'west-sea');add(plate,clay,'west-cake');
  return g;
}
