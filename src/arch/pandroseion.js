// The precinct of Pandrosos and the grave of Kekrops, west of the Erechtheion.
//
// Known. The court lay on the level of the north porch and one entered it from there and by the low west door; its
// south wall ran west from the south-west corner of the temple, as high as the parapet of the maidens' porch (G. W.
// Elderkin, Problems in Periclean Buildings, 1912). In it were the olive and under it the altar of Zeus Herkeios
// (Philochoros, FGrH 328 F 67), and a temple of Pandrosos (Pausanias 1.27.2). The Kekropion lay under the south end
// of the west front, where the wall bridges it with one great block; the accounts name the porch "by the Kekropion".
// A small stoa for the precinct was recognised from scattered blocks by M. Korres.
// Ours: length and gate of the court, place and form of the stoa and of the altar, and the Kekropion as a small
// enclosure with a low mound. A pillar of its own, which Korres proposes, is left out.
import {Group,Mesh} from 'three';
import {MeshBuilder,box,boxC,ellipsoid} from './geom.js';
import {Ashlar} from './ashlar.js';
import {columnGeometry} from './orders.js';
import {precinctWall} from './erechtheion-terrace.js';

const add=(g,b,mat,part,walk)=>{
  const m=new Mesh(b.geometry?.(.2)??b,mat);m.name='Pandroseion:'+part;m.castShadow=m.receiveShadow=true;
  if(walk)Object.assign(m.userData,{walkable:true,walkableMaxLift:7,noMerge:true});
  g.add(m);return m;
};

/** Heights are those of the building, not of the court. */
export function pandroseionWalls({court:c,north:n,cella},stone){
  const w=new Ashlar(),f=c.floor,deep=f-1.1,back=n.z-n.d/2;
  // South: from the block at the corner of the temple to the corner of the terrace, then south along its edge.
  precinctWall(w,0,-c.half,c.gate+.24,cella.back-.24,deep,c.southTop,{ends:[false,false]});
  precinctWall(w,2,c.gate,c.terrace-.35,-c.half-.06,deep,c.southTop,{ends:[true,true],thick:.52});
  // North: up to the return wall of the north porch, against its steps.
  precinctWall(w,0,c.half,c.gate-.26,back-.52,deep,f+2.03,{ends:[true,false],coping:.18,out:.10});
  w.plain(m=>{
    // The bond of that wall with the anta of the porch.
    box(m,[n.wall-.62,deep,back-.54],[c.half+.25,f+1.85,back+.02],.004);
    box(m,[n.wall-.72,f+1.85,back-.64],[c.half+.35,f+2.04,back+.02],.008);
  });
  return add(new Group(),w,stone,'walls');
}

/** Stoa, altar and Kekropion. */
export function pandroseionFurniture(plan,{marble,stone,tile,wood,earth}){
  const g=new Group(),{court:c}=plan,f=c.floor,{stoa:s,altar:a,kekropion:k}=c;
  g.name='Pandroseion:buildings';
  // Stoa: one step, three columns between two short walls, a roof that leans on the south wall.
  const step=new MeshBuilder(),walls=new Ashlar(),beam=new MeshBuilder(),roof=new MeshBuilder(),timber=new MeshBuilder();
  const y=f+s.step,top=y+s.height,t=.38,over=.36;
  box(step,[s.x0,f-.05,s.z0],[s.x1,y,s.z1],.006);
  const slope=(s.back-s.eave)/(s.front-s.x0),at=x=>f+s.back-slope*(x-s.x0);
  for(const z of [s.z0,s.z1-t]){
    const lines=[y,y+.62,y+1.04,y+1.46,y+1.88,top];
    for(const [q,side] of [[z,-1],[z+t,1]])walls.wall(2,side,q,s.x0,s.front+.19,lines,{length:1.15});
    walls.wall(0,1,s.front+.19,z,z+t,lines,{length:t});
    // The gable part above, cut to the slope.
    walls.plain(m=>{
      box(m,[s.x0,y,z+.02],[s.front+.17,top,z+t-.02]);
      const x0=s.x0,x1=s.front+.19,h0=at(x0)-.02,h1=at(x1)-.02;
      m.quadP([x0,top,z+t],[x1,top,z+t],[x1,h1,z+t],[x0,h0,z+t]);
      m.quadP([x1,top,z],[x0,top,z],[x0,h0,z],[x1,h1,z]);
      m.quadP([x1,top,z+t],[x1,top,z],[x1,h1,z],[x1,h1,z+t]);
    });
  }
  const span=s.z1-s.z0-2*t,{geometry}=columnGeometry({order:'doric',height:s.height,diameter:.36,detail:.35});
  for(let i=1;i<=s.columns;i++){
    const col=add(g,geometry,marble,'stoa-column');
    col.position.set(s.front,y,s.z0+t+span*i/(s.columns+1));
  }
  box(beam,[s.front-.17,top,s.z0],[s.front+.17,at(s.front+.17)-.03,s.z1],.006);
  box(beam,[s.front-.21,at(s.front+.21)-.12,s.z0-.02],[s.front+.21,at(s.front+.21)-.03,s.z1+.02],.006);
  // A bench along the back wall.
  box(beam,[s.x0,y,s.z0+t],[s.x0+.10,y+.40,s.z1-t]);
  box(beam,[s.x0,y+.40,s.z0+t],[s.x0+.44,y+.47,s.z1-t],.008);
  for(let i=0;i<4;i++){const z=s.z0+t+.3+i*(span-.6)/3;box(beam,[s.x0+.06,y,z-.07],[s.x0+.36,y+.41,z+.07],.005);}
  // Boards, rafters and tiles.
  const x1=s.front+over,z0=s.z0-.0,z1=s.z1+.16,panel=(m,a0,a1,b0,b1,lo,hi)=>{
    const p=(x,h,z)=>[x,at(x)+h,z];
    m.quadP(p(a0,hi,b1),p(a1,hi,b1),p(a1,hi,b0),p(a0,hi,b0));
    m.quadP(p(a0,lo,b0),p(a1,lo,b0),p(a1,lo,b1),p(a0,lo,b1));
    m.quadP(p(a1,lo,b1),p(a1,lo,b0),p(a1,hi,b0),p(a1,hi,b1));
    m.quadP(p(a0,lo,b1),p(a1,lo,b1),p(a1,hi,b1),p(a0,hi,b1));
    m.quadP(p(a1,lo,b0),p(a0,lo,b0),p(a0,hi,b0),p(a1,hi,b0));
  };
  panel(timber,s.x0,x1-.04,z0+.02,z1-.04,-.03,.02);
  for(let z=s.z0+t+.3;z<s.z1-t;z+=.62)panel(timber,s.x0,x1-.08,z-.05,z+.05,-.16,-.02);
  panel(roof,s.x0,x1,z0,z1,.02,.06);
  const n=Math.round((z1-z0)/.46);
  for(let i=0;i<=n;i++){const z=z0+.06+(z1-z0-.12)*i/n;panel(roof,s.x0,x1+.015,z-.075,z+.075,.05,.115);}
  for(let i=1;i<6;i++){const x=s.x0+(x1-s.x0)*i/6;panel(roof,x-.02,x,z0,z1,.05,.075);}
  // Altar of Zeus of the enclosure, with a place for the fire.
  const altar=new MeshBuilder(),{x,z,w,d,h}=a;
  boxC(altar,x,f+.09,z,w+.44,.18,d+.44,.008);
  boxC(altar,x,f+.18+.06,z,w+.12,.12,d+.12,.012);
  boxC(altar,x,f+.30+(h-.48)/2,z,w,h-.48,d,.006);
  boxC(altar,x,f+h-.13,z,w+.10,.10,d+.10,.012);
  boxC(altar,x,f+h-.05,z,w+.18,.07,d+.18,.008);
  for(const q of [-1,1])boxC(altar,x+q*(w/2-.03),f+h+.03,z,.13,.10,d+.10,.03);
  // Kekropion: its walls lean on the south wall and on the foot of the west front.
  const kw=new Ashlar(),b=k.x1-k.thick/2;
  precinctWall(kw,0,b,k.z0,k.z1+.02,f-.05,f+k.h,{thick:k.thick,coping:.14,out:.05,rise:.35,ends:[true,false]});
  precinctWall(kw,2,k.z0+k.thick/2,-c.half+.2,k.door[0],f-.05,f+k.h,{thick:k.thick,coping:.14,out:.05,rise:.35,ends:[false,true]});
  const mound=new MeshBuilder(),mx=-4.25,mz=k.z1-1.15;
  mound.push().translate(mx,f-.05,mz);ellipsoid(mound,.92,.55,1.0,26,12);mound.pop();
  const stele=new MeshBuilder();
  boxC(stele,mx,f+.10,k.z0+1.72,.78,.20,.44,.008);
  boxC(stele,mx,f+.24,k.z0+1.72,.62,.08,.34,.008);
  add(g,step,marble,'stoa-step',true);add(g,walls,stone,'stoa-walls');add(g,beam,marble,'stoa-beam');
  add(g,timber,wood,'stoa-timber');add(g,roof,tile,'stoa-tiles');add(g,altar,marble,'altar-of-zeus-herkeios');
  add(g,kw,stone,'kekropion-walls');add(g,mound,earth,'kekropion-mound');add(g,stele,marble,'kekropion-table');
  return g;
}

/** Everything of the precinct that stops a walker: boxes [name,x,z,w,d,top] over the floor of the court. */
export function pandroseionBarriers({court:c,north:n,cella}){
  const {stoa:s,altar:a,kekropion:k}=c,back=n.z-n.d/2,list=[],south=c.southTop-c.floor;
  const put=(name,x0,x1,z0,z1,top)=>list.push(['pandroseion:'+name,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top]);
  put('wall',-c.half-.25,-c.half+.25,c.gate-.25,cella.back,south);
  put('wall',c.terrace-.35,-c.half+.25,c.gate-.25,c.gate+.25,south);
  put('wall',c.half-.25,c.half+.25,c.gate-.2,back,2);
  put('wall',n.wall-.62,c.half+.25,back-.52,back,2);
  for(const z of [s.z0,s.z1-.38])put('stoa',s.x0,s.front+.2,z,z+.38,3);
  put('stoa',s.x0,s.x0+.44,s.z0,s.z1,.68);
  put('altar',a.x-a.w/2-.1,a.x+a.w/2+.1,a.z-a.d/2-.1,a.z+a.d/2+.1,a.h);
  put('kekropion',k.x1-k.thick,k.x1,k.z0,k.z1,k.h);
  put('kekropion',-c.half,k.door[0],k.z0,k.z0+k.thick,k.h);
  put('kekropion',-5.1,-3.4,k.z1-2.1,k.z1-.2,.5);
  put('kekropion',-4.64,-3.86,k.z0+1.5,k.z0+1.94,.3);
  return list;
}
export const stoaColumns=({court:{stoa:s}})=>Array.from({length:s.columns},(_,i)=>[s.front,s.z0+.38+(s.z1-s.z0-.76)*(i+1)/(s.columns+1)]);
