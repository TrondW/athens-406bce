// One of the larger houses of Melite, built from the plan in grand-plots.js.
// CONJECTURE as a whole; what it leans on stands in the comments there.
//
// Three things are kept apart. The shell (outer walls, roofs, street door) is
// always there. The inside (inner walls, court, rooms) is built when the walker
// comes near, and each room is drawn only while one of its doors can be seen
// from where he stands, so that a street passer-by pays for the open door and
// for nothing else. From above the court is open and the rooms are roofed.
import {BufferAttribute,DoubleSide,MeshBasicMaterial,MultiplyBlending,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,BufferGeometry,Float32BufferAttribute} from 'three';
import {MeshBuilder,boxC,box,lathe,quadOut} from '../arch/geom.js';
import {columnGeometry} from '../arch/orders.js';
import {wallPaint} from './room-paint.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {mortarFloorMaterial} from '../materials/mortar.js';
import {mulberry32} from '../core/rng.js';
import {paint,paintedMesh,vessel} from './household-objects.js';
import {furnishing,fittingSize} from './home-fittings.js';
import {pictureGoods} from './picture-rooms.js';
import {WovenGoods} from '../arch/woven-goods.js';
import {C,P,tone,made,ashes} from './grand-pieces.js';
import {garland} from '../plants/garlands.js';
import {placeStatue} from '../sculpt/gallery.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {stoneHerms,hermShaft} from '../arch/stone-herm.js';
import {loadDoorwayHerm} from '../streaming/doorway-herm.js';
import {roofBed,coverTiles,ridgeCaps,eaves} from './grand-roof.js';
import {standingPlots,wallRuns,roomFaces,grandRoom,grandPoint,grandLocal,grandLevel} from './grand-plots.js';
import {goodsOf} from './grand-goods.js';

const NEAR=70,FREE=150,TILES=60;
// One material of each kind for all of these houses.
const mats={};
const material=(name,kind,o={})=>mats[name]??=declareFinish(new MeshStandardMaterial({name:'grand-'+name,vertexColors:true,roughness:.9,...o}),kind);
const surface={
  // Rough clay and limewash for plain rooms; for the rest and for the street front a
  // coat worked smooth. (The finish of pottery is the same plate in low relief.)
  wall:()=>material('wall',{kind:'plaster'}),rough:()=>material('rough',{kind:'plaster'},{roughness:.88}),
  paint:()=>material('paint',{kind:'pottery'},{roughness:.70}),front:()=>material('front',{kind:'pottery'},{roughness:.86}),
  stone:()=>material('stone',{kind:'stone',walling:true},{color:C.poros}),paving:()=>material('paving',{kind:'stone'},{color:0xc3b496}),
  wood:()=>material('wood',{kind:'wood'},{roughness:.7}),bronze:()=>material('bronze',{kind:'bronze'},{roughness:.42,metalness:.75}),
  tile:()=>material('tile',{kind:'roof'},{color:0xb87a58}),bed:()=>mats.bed??=declareFinish(new MeshStandardMaterial({name:'grand-bed',color:0xab6c4c,roughness:.9}),{kind:'roof'}),
  column:()=>material('column',{kind:'marble'},{roughness:.6}),pottery:()=>material('pottery',{kind:'pottery'},{color:C.clay}),
};
// Builders whose first channel is a shade: stone with worn edges, tiles.
function toned(m,name,mat){
  const g=m.geometry(),{aux}=g.attributes,c=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++){const k=(aux.getX(i)||1)*(1+.05*Math.min(1,aux.getY(i)));c.fill(k,3*i,3*i+3)}
  g.setAttribute('color',new BufferAttribute(c,3));g.deleteAttribute('aux');ensureStoneUV(g);
  return dressed(new Mesh(g,mat),name);
}
const dressed=(mesh,name)=>{mesh.name=name;mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;return mesh};
const tinted=(m,name,mat)=>dressed(paintedMesh(m,name,mat),name);
const flat=mesh=>{mesh.castShadow=mesh.userData.castShadow=false;return mesh};

const between=(v,a,b)=>v>=Math.min(a,b)-.02&&v<=Math.max(a,b)+.02;
// How high a wall is carried at a point of its middle line.
function crown(p,run,x,z){
  for(const {rect:[l,t,r,b],top} of p.raised??[]){
    const edge=(between(x,l,r)&&(Math.abs(z-t)<.02||Math.abs(z-b)<.02))||(between(z,t,b)&&(Math.abs(x-l)<.02||Math.abs(x-r)<.02));
    if(edge)return top;
  }
  return p.eave+(run.outer?.09:0);
}
// Solid pieces of a wall: [s0,s1,y0,y1]. Openings leave the rest.
function pieces(p,run,low,crownAt){
  const cuts=[0,run.L];
  for(const {rect} of [...p.raised??[]])for(const e of [[rect[0],rect[1]],[rect[2],rect[3]]]){const s=Math.abs(run.dx)>.5?(e[0]-run.a[0])*run.dx:(e[1]-run.a[1])*run.dz;if(s>.05&&s<run.L-.05)cuts.push(s)}
  const holes=[...run.doors.map(d=>({s:d.s,w:d.w,lo:-9,hi:d.h})),...run.windows.map(w=>({s:w.s,w:w.w,lo:w.sill,hi:w.sill+w.h}))];
  for(const h of holes)cuts.push(h.s-h.w/2,h.s+h.w/2);
  cuts.sort((a,b)=>a-b);
  const out=[];
  for(let i=0;i+1<cuts.length;i++){
    let [a,b]=[cuts[i],cuts[i+1]];if(b-a<.004)continue;
    const m=(a+b)/2,x=run.a[0]+run.dx*m,z=run.a[1]+run.dz*m,top=crownAt(x,z),h=holes.find(h=>Math.abs(h.s-m)<h.w/2);
    const end=run.T/2-.002;if(i===0)a-=end;if(i===cuts.length-2)b+=end;
    if(!h)out.push([a,b,low,top]);
    else{if(h.lo>low)out.push([a,b,low,h.lo]);if(top>h.hi)out.push([a,b,h.hi,top])}
  }
  return out;
}
const frame=(ms,run,fn)=>{for(const m of ms)m.push().translate(run.a[0],0,run.a[1]).rotateY(Math.atan2(-run.dz,run.dx));fn();for(const m of ms)m.pop()};

// Dressed blocks of poros at the foot of the outer walls, in level courses that
// go down the slope as far as the ground asks.
function footing(p,run,m,grade,random,L=run.L){
  const H=.46,out=.045,inner=grandRoom(p,run.a[0]+run.dx*L/2-run.dz*.6,run.a[1]+run.dz*L/2+run.dx*.6)?1:-1;
  for(let j=0;j<6;j++){
    const y1=.92-j*H;let s=-run.T/2-(j%2?.55:0);
    while(s<L+run.T/2){
      const long=1.02+.34*random(),a=Math.max(s,-run.T/2-out),b=Math.min(L+run.T/2+out,s+long);s+=long;
      if(b-a<.06)continue;
      const x=run.a[0]+run.dx*(a+b)/2,z=run.a[1]+run.dz*(a+b)/2;
      if(j&&grade(x+run.dz*inner*.6,z-run.dx*inner*.6)>y1+.04)continue;
      const parts=[[a,b]];
      for(const d of run.doors)for(const q of parts.splice(0)){const l=d.s-d.w/2-.13,r=d.s+d.w/2+.13;if(q[1]<=l||q[0]>=r||y1<=.01){parts.push(q);continue}if(q[0]<l)parts.push([q[0],l]);if(q[1]>r)parts.push([r,q[1]])}
      for(const [u,v] of parts)if(v-u>.05)boxC(m,(u+v)/2,y1-H/2,-inner*(run.T/4+out/2),v-u-.005,H-.005,run.T/2+out,.011,tone(.90+.17*random()));
    }
  }
}

// A leaf of boards with ledges, or of framed panels, hung at x=0 and reaching to +x.
function leaf(wood,metal,w,h,{studs=false,k=1}={}){
  const T=studs?.075:.045,n=Math.max(3,Math.round(w/.17)),step=w/n;
  for(let i=0;i<n;i++)boxC(wood,(i+.5)*step,h/2,0,step-.004,h-.01,T,0,P.wood.map(v=>v*k*(.84+.24*((i*7+3)%5)/5)));
  for(const y of studs?[.24,h*.44,h-.26]:[.30,h-.34]){
    boxC(wood,w/2,y,-T/2-.018,w-.03,.13,.036,0,P.dark);
    if(studs)boxC(wood,w/2,y,T/2+.014,w-.03,.13,.028,0,P.dark);
    const c=studs?5:2;
    for(let i=0;i<c;i++){metal.push().translate(w*(i+.5)/c,y,T/2+(studs?.028:0)).rotateX(Math.PI/2);
      lathe(metal,studs?[[.032,0],[.031,.007],[.022,.017],[.0001,.022]]:[[.014,0],[.011,.008],[.0001,.010]],studs?12:7,{});metal.pop()}
  }
  if(studs){
    // A bronze plate with its ring, and pivots shod with bronze.
    metal.push().translate(w-.17,1.12,T/2).rotateX(Math.PI/2);lathe(metal,[[.075,0],[.073,.010],[.05,.015],[.02,.032],[.0001,.036]],20,{});metal.pop();
    metal.push().translate(w-.17,1.06,T/2+.030);for(let i=0;i<18;i++){const a=i*Math.PI/9;boxC(metal,Math.sin(a)*.062,Math.cos(a)*.062-.0,0,.024,.013,.013,0,null)}metal.pop();
    for(const y of [.05,h-.05])boxC(metal,.03,y,0,.075,.10,T+.02,.004);
  }
}
function doorFrame(wood,run,d,sill){
  const T=run.T+.05,k=P.dark;
  for(const s of [-1,1])boxC(wood,d.s+s*(d.w/2-.05),(sill+d.h)/2,0,.10,d.h-sill,T,0,k);
  boxC(wood,d.s,d.h-.055,0,d.w,.11,T,0,k);boxC(wood,d.s,d.h+.035,0,d.w+.26,.08,T+.03,0,P.wood);
}

// Doors and what hangs in them. `mine` receives moving leaves by themselves.
function hangDoors(p,wood,metal,stone,goods,mine,shell){
  for(const run of wallRuns(p))for(const d of run.doors){
    const outside=run.outer;if(outside!==shell)continue;
    frame([wood,metal,stone],run,()=>{
      if(d.make==='columns'){boxC(stone,d.s,-.10,0,d.w,.2,run.T+.10,.012,tone(1.04));return}
      boxC(stone,d.s,p.sill-.13,0,d.w+(outside?.24:0),.26,run.T+(outside?.12:.05),.010,tone(1.08));
      if(outside){
        // Jambs and lintel of dressed poros, and one long step.
        for(const s of [-1,1])boxC(stone,d.s+s*(d.w/2+.065),d.h/2,0,.15,d.h+.02,run.T+.12,.012,tone(1.02));
        boxC(stone,d.s,d.h+.15,0,d.w+.52,.30,run.T+.13,.014,tone(1.06));boxC(stone,d.s,d.h+.335,0,d.w+.66,.075,run.T+.25,.012,tone(1.1));
        const side=grandRoom(p,run.a[0]+run.dx*d.s+run.dz*.8,run.a[1]+run.dz*d.s-run.dx*.8)?-1:1;
        boxC(stone,d.s,-.26,side*(run.T/2+.26),d.w+.8,.32,.52,.014,tone(1.0));
      }else if(d.make!=='open')doorFrame(wood,run,d,p.sill);
      if(d.make==='open'){for(const s of [-1,1])boxC(wood,d.s+s*(d.w/2-.02),d.h/2,0,.04,d.h,run.T+.04,0,P.dark);boxC(wood,d.s,d.h-.02,0,d.w,.04,run.T+.04,0,P.dark)}
    });
    if(!['street','leaf','double','shut'].includes(d.make))continue;
    // Which side of the wall is the room it opens into.
    const x=run.a[0]+run.dx*d.s,z=run.a[1]+run.dz*d.s,n=[-run.dz,run.dx],room=d.into??'way';
    const side=grandRoom(p,x+n[0]*.6,z+n[1]*.6)===room?1:-1,clear=d.w-(outside?0:.20),one=d.make==='leaf'||d.make==='shut',wide=one?clear:clear/2;
    for(const s of one?[-1]:[-1,1]){
      // The leaf hangs on the inner face and stands folded back past square.
      const px=x+run.dx*s*clear/2+n[0]*side*(run.T/2+(outside?.055:.03)),pz=z+run.dz*s*clear/2+n[1]*side*(run.T/2+(outside?.055:.03));
      const shut=Math.atan2(run.dz*s,-run.dx*s),open=Math.atan2(-n[1]*side,n[0]*side),swing=((open-shut+3*Math.PI)%(2*Math.PI))-Math.PI,turn=shut+swing*(d.make==='shut'?0:outside?1:1.06);
      const a=outside?new MeshBuilder():wood,b=outside?new MeshBuilder():metal;
      if(!outside)for(const m of [a,b])m.push().translate(px,p.sill+.01,pz).rotateY(turn);
      for(const m of [a,b])if(outside&&s*side<0)m.push().scale(1,1,-1);
      leaf(a,b,wide-.01,d.h-p.sill-.13+(outside?.11:0),{studs:outside,k:outside?.82:1});
      if(outside&&s*side<0)for(const m of [a,b])m.pop();
      if(!outside)for(const m of [a,b])m.pop();
      else{
        const g=new Group();g.name=p.id+':street leaf';g.position.set(px,p.sill+.01,pz);g.rotation.y=turn;
        // The porter may slam it: rotation.y runs from `open` to `shut`.
        g.userData.hinge={open:turn,shut};declareRole(g,{front:'opening'});
        g.add(tinted(a,p.id+':leaf boards',surface.wood()),toned(b,p.id+':leaf bronze',bronzeTone()));
        mine.add(g);
      }
    }
  }
}
const bronzeTone=()=>material('fittings',{kind:'bronze'},{color:C.bronze,roughness:.42,metalness:.75});

function windowFrames(wood,run,w,{shutters=false}={}){
  const y=w.sill+w.h/2,out=1;
  for(const s of [-1,1])boxC(wood,w.s+s*(w.w/2-.03),y,0,.06,w.h,run.T-.10,0,P.dark);
  for(const s of [-1,1])boxC(wood,w.s,y+s*(w.h/2-.03),0,w.w,.06,run.T-.10,0,P.dark);
  if(!shutters){
    const n=Math.round(w.w/.14);
    for(let i=1;i<n;i++)boxC(wood,w.s-w.w/2+w.w*i/n,y,0,.028,w.h,.028,0,P.dark);
    boxC(wood,w.s,y,0,w.w,.026,.022,0,P.dark);return;
  }
  // Closed within the frame behind; a pair of leaves stands half open before it.
  boxC(wood,w.s,y,-.05,w.w-.08,w.h-.08,.03,0,P.black);
  for(const s of [-1,1]){
    wood.push().translate(w.s+s*w.w/2,w.sill+.02,out*(run.T/2+.02)).rotateY(s>0?-.5:Math.PI+.5);
    const L=w.w/2-.01,h=w.h-.04;
    for(let i=0;i<3;i++)boxC(wood,L*(i+.5)/3,h/2,0,L/3-.005,h,.026,0,P.blue.map(v=>v*(.9+.12*i)));
    for(const v of [.16,h-.16])for(const z of [-.02,.02])boxC(wood,L/2,v,z,L-.02,.07,.018,0,P.dark);
    wood.pop();
  }
}

const upperRuns=p=>{
  const [l,t,r,b]=p.upper.rect,list=[[l,b,r,b,.36],[r,b,r,t,.5],[r,t,l,t,.5],[l,t,l,b,.36]];
  return list.map(([x,z,u,v,T])=>{const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L;
    return {a:[x,z],L,dx,dz,T,outer:T>.4,doors:[],windows:p.upper.windows.filter(([wx,wz])=>Math.abs((wx-x)*dz-(wz-z)*dx)<.02).map(([wx,wz,w,sill,h])=>({s:(wx-x)*dx+(wz-z)*dz,w,sill,h}))}});
};
const roofsOf=p=>{
  const a=p.w/2+.65,b=p.d/2+.65,list=[];
  const block=(rect,y)=>({rect:[rect[0]<=-p.w/2?-a:rect[0]-.6,rect[1]<=-p.d/2?-b:rect[1]-.6,rect[2]>=p.w/2?a:rect[2]+.6,rect[3]>=p.d/2?b:rect[3]+.6],y,pitch:p.pitch});
  const hole=rect=>[rect[0]<=-p.w/2?-99:rect[0]-.17,rect[1]<=-p.d/2?-99:rect[1]-.17,rect[2]>=p.w/2?99:rect[2]+.17,rect[3]>=p.d/2?99:rect[3]+.17];
  const [l,t,r,bt]=p.rooms.court.rect,tall=[...p.raised??[],...p.upper?[p.upper]:[]];
  list.push({rect:[-a,-b,a,b],court:[l+.45,t+.45,r-.45,bt-.62],holes:tall.map(q=>hole(q.rect)),y:p.eave,pitch:p.pitch});
  for(const q of tall)list.push(block(q.rect,q.eave));
  return list;
};

// The strip between the wall and the kerb: flags on the slope of the street, and
// under the drip of the eaves a channel cut in long blocks.
export const kerbLine=(p,x)=>p.kerb[0]+p.kerb[1]*x;
function apron(p,m,grade){
  if(!p.kerb)return;
  const z0=p.d/2+.24,random=mulberry32(40417),y=(x,z)=>grade(x,z);
  const slab=(q,lift,k,skirt=.16)=>{
    const top=q.map(([x,z])=>[x,y(x,z)+lift,z]);m.quadP(top[0],top[3],top[2],top[1],tone(k));
    top.forEach((a,i)=>{const b=top[(i+1)%4];m.quadP(a,b,[b[0],b[1]-skirt,b[2]],[a[0],a[1]-skirt,a[2]],tone(k*.9))});
  };
  const strip=(from,to,lift,long,k)=>{
    for(let x=-p.w/2-.25;x<p.w/2+.25;){
      const l=long*(.8+.45*random()),b=Math.min(p.w/2+.25,x+l),g=.006,lim=v=>Math.min(to,kerbLine(p,v)-.02),e0=lim(x),e1=lim(b);
      if(Math.max(e0,e1)>from+.06)slab([[x+g,from+g],[b-g,from+g],[b-g,Math.max(from+.02,e1)-g],[x+g,Math.max(from+.02,e0)-g]],lift,k*(.90+.2*random()));
      x=b;
    }
  };
  strip(z0,z0+.56,.045,1.05,1.0);
  strip(z0+.56,z0+.64,.05,1.3,1.08);strip(z0+.64,z0+.80,-.01,1.3,.72);strip(z0+.80,z0+.88,.05,1.3,1.08);
  for(let k=0,z=z0+.88;k<4;k++,z+=.66)strip(z,z+.66,.04,1.0,1.0);
}
function buildShell(p,grade){
  const g=new Group(),random=mulberry32(77031),wall=new MeshBuilder(),stone=new MeshBuilder(),wood=new MeshBuilder(),metal=new MeshBuilder();
  const runs=wallRuns(p),low=-.34;
  const put=(run,list)=>frame([wall],run,()=>{for(const [a,b,y0,y1] of list)boxC(wall,(a+b)/2,(y0+y1)/2,0,b-a,y1-y0,run.T,0,P.cream)});
  for(const run of runs){
    if(run.outer){
      put(run,pieces(p,run,low,(x,z)=>crown(p,run,x,z)));
      frame([stone],run,()=>footing(p,run,stone,grade,random));
      frame([wood],run,()=>{for(const w of run.windows)windowFrames(wood,run,w)});
    }else{
      // Only what rises over the lower roofs.
      const list=pieces(p,run,p.eave,(x,z)=>crown(p,run,x,z)).filter(q=>q[3]-Math.max(q[2],p.eave)>.05).map(([a,b,y0,y1])=>[a,b,Math.max(y0,p.eave-.01),y1]);put(run,list);
    }
  }
  if(p.upper)for(const run of upperRuns(p)){
    put(run,pieces({raised:[]},run,p.eave-.02,()=>p.upper.top));
    frame([wood],run,()=>{for(const w of run.windows){wood.push().translate(2*w.s,0,0).rotateY(Math.PI);windowFrames(wood,run,w,{shutters:true});wood.pop()}});
  }
  const front=goodsOf[p.id].front??[];apron(p,stone,grade);
  hangDoors(p,wood,metal,stone,null,g,true);
  g.add(tinted(wall,p.id+':outer walls',surface.front()),toned(stone,p.id+':footing',surface.stone()),tinted(wood,p.id+':outer wood',surface.wood()));
  if(!metal.empty)g.add(toned(metal,p.id+':outer bronze',bronzeTone()));
  const roofs=roofsOf(p),bed=new Mesh(roofBed(roofs),surface.bed());
  dressed(bed,p.id+':roof');declareRole(bed,{part:'roof'});g.add(bed);
  for(const [kind,x,z,turn,o] of front)special(p,'front '+kind,[[kind,x,z,turn,{...o,lift:(o?.lift??0)+(o?.lift?0:grade(x,z))}]],g);
  return g;
}

function* buildTiles(p){
  const clay=new MeshBuilder(),colour=new MeshBuilder(),random=mulberry32(77119),roofs=roofsOf(p),made=[];
  yield* coverTiles(clay,roofs,random);
  for(const r of roofs)ridgeCaps(clay,[r],random);yield;
  const tint={ground:P.black,pale:P.line,red:P.red,clay:P.clay};
  for(const r of roofs)eaves(clay,colour,r,tint);
  made.push(flat(toned(clay,p.id+':cover tiles',surface.tile())),flat(tinted(colour,p.id+':edge tiles',surface.paint())));
  return made;
}

// ---- Rooms ---------------------------------------------------------------
// The rectangles that make up a room which goes round others.
function parts(r){
  if(!r.less)return [r.rect];
  const cut=k=>[...new Set([r.rect[k],r.rect[k+2],...r.less.flatMap(q=>[q[k],q[k+2]])])].filter(v=>v>=r.rect[k]&&v<=r.rect[k+2]).sort((a,b)=>a-b),xs=cut(0),zs=cut(1),out=[];
  for(let j=0;j+1<zs.length;j++)for(let i=0;i+1<xs.length;i++){
    const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(r.less.some(([l,t,a,b])=>x>l&&x<a&&z>t&&z<b))continue;
    const last=out.at(-1);if(last&&last[1]===zs[j]&&last[2]===xs[i])last[2]=xs[i+1];else out.push([xs[i],zs[j],xs[i+1],zs[j+1]]);
  }
  return out;
}

// The painted coat on the walls of one room; which colours it has: wall-schemes.js.
function paintRoom(p,name){
  return wallPaint(p.id+':'+name,roomFaces(p).filter(f=>f.room===name).map(f=>({...f,high:f.high-f.foot,openings:f.openings.map(([s,w,lo,hi])=>[s,w,lo-f.foot,hi-f.foot,w>3?p.inner/2:undefined])})),{house:p.id});
}

const lime=paint(0xcaa283),clayTone=paint(0xb98c67),sealed=paint(0x9a5f47);
function floorOf(p,name,random){
  const r=p.rooms[name],y=r.open?p.court:0,out=[];
  if(r.floor==='pebbles')return out;
  if(r.floor==='flags'||r.floor==='paving'){
    const m=new MeshBuilder();
    for(const [l,t,a,b] of parts(r))for(let z=t+.02,j=0;z<b-.02;j++){
      const deep=r.open?.92:.58,left=b-.02-z,d=left<deep*1.4?left:deep*(.92+.16*random());
      for(let x=l+.02;x<a-.02;){const w0=(r.open?.95:.62)*(.8+.5*random()),rest=a-.02-x,w=rest<w0*1.35?rest:w0;
        boxC(m,x+w/2,y-.05,z+d/2,w-.007,.10,d-.007,.007,tone(.88+.20*random()));x+=w}
      z+=d;
    }
    // Dark earth in the joints.
    const under=new MeshBuilder();for(const [l,t,a,b] of parts(r))under.quadP([l,y-.012,t],[l,y-.012,b],[a,y-.012,b],[a,y-.012,t],tone(.38));
    out.push(toned(m,p.id+':'+name+':paving',surface.paving()),flat(toned(under,p.id+':'+name+':joints',surface.paving())));
    return out;
  }
  const at=[],norm=[],rgb=[],coat=[],c=r.floor==='lime'?lime:r.floor==='sealed'?sealed:clayTone,k=r.floor==='lime'?1:r.floor==='sealed'?2:0;
  const put=(q,n)=>{for(const i of [0,1,2,0,2,3]){at.push(...q[i]);norm.push(...n);rgb.push(...c);coat.push(k,k===2?.35:0)}};
  for(const [l,t,a,b] of parts(r))put([[l,y,t],[l,y,b],[a,y,b],[a,y,t]],[0,1,0]);
  // The mortar turns up a little at the foot of every wall.
  if(k)for(const f of roomFaces(p).filter(f=>f.room===name)){
    let from=0;const dx=(f.b[0]-f.a[0])/f.length,dz=(f.b[1]-f.a[1])/f.length,q=(s,o,h)=>[f.a[0]+dx*s+f.n[0]*o,y+h,f.a[1]+dz*s+f.n[1]*o],i=Math.SQRT1_2;
    for(const [s,w] of [...f.openings.filter(o=>o[2]<=0),[f.length+.5,1]]){if(s-w/2-from>.05)put([q(from,.008,.045),q(from,.055,.001),q(s-w/2,.055,.001),q(s-w/2,.008,.045)],[f.n[0]*i,i,f.n[1]*i]);from=s+w/2}
  }
  const g=new BufferGeometry();
  for(const [n,v,s] of [['position',at,3],['normal',norm,3],['color',rgb,3],['coat',coat,2]])g.setAttribute(n,new Float32BufferAttribute(v,s));
  ensureStoneUV(g);out.push(flat(dressed(new Mesh(g,mortarFloorMaterial()),p.id+':'+name+':floor')));
  return out;
}
// Beams and boards; in the best rooms the panels between are painted.
function ceiling(p,name,m){
  const r=p.rooms[name];if(r.open)return;
  const y=r.high,best=r.rank>=4;
  for(const [l,t,a,b] of parts(r)){
    const alongX=(a-l)<(b-t),span=alongX?a-l:b-t,run=alongX?b-t:a-l,u0=alongX?t:l;
    const put=(x0,z0,x1,z1,h0,h1,c)=>{
      const q=r.well;if(!q||x1<=q[0]||x0>=q[2]||z1<=q[1]||z0>=q[3])return box(m,[x0,h0,z0],[x1,h1,z1],0,c,{top:false});
      if(z0<q[1])put(x0,z0,x1,q[1],h0,h1,c);if(z1>q[3])put(x0,q[3],x1,z1,h0,h1,c);
      const e=Math.max(z0,q[1]),f=Math.min(z1,q[3]);if(x0<q[0])put(x0,e,q[0],f,h0,h1,c);if(x1>q[2])put(q[2],e,x1,f,h0,h1,c);
    };
    const slab=(s0,s1,h0,h1,c,off0=0,off1=span)=>alongX?put(l+off0,u0+s0,l+off1,u0+s1,h0,h1,c):put(u0+s0,t+off0,u0+s1,t+off1,h0,h1,c);
    const boards=Math.max(1,Math.round(run/.27));
    if(!best)for(let i=0;i<boards;i++)slab(run*i/boards,run*(i+1)/boards-.004,y,y+.03,P.wood.map(v=>v*(.78+.28*((i*5+2)%7)/7)));
    slab(0,run,y+.03,y+.05,P.black);
    const n=Math.max(1,Math.round(run/(best?1.06:.78))),w=best?.17:.13,h=best?.20:.16;
    for(let i=1;i<n;i++){const s=run*i/n;slab(s-w/2,s+w/2,y-h,y,best?P.deep:P.beam);if(best)for(const e of [-1,1])slab(s+e*w/2-.004,s+e*w/2+.004,y-.055,y-.025,P.line)}
    if(best){
      const k=Math.max(1,Math.round(span/1.06));
      for(let j=1;j<k;j++){const o=span*j/k;slab(0,run,y-h*.8,y,P.deep,o-w/2,o+w/2)}
      for(let i=0;i<n;i++)for(let j=0;j<k;j++){
        const s=run*(i+.5)/n,o=span*(j+.5)/k,hs=run/n/2-w/2,ho=span/k/2-w/2;
        slab(s-hs,s+hs,y-.002,y+.02,P.ochre,o-ho,o+ho);slab(s-hs+.07,s+hs-.07,y-.012,y,P.line,o-ho+.07,o+ho-.07);slab(s-hs+.09,s+hs-.09,y-.018,y,P.blue,o-ho+.09,o+ho-.09);
        // A gilt star of eight rays, painted.
        const cx=alongX?l+o:u0+s,cz=alongX?u0+s:t+o,R=Math.min(hs,ho)*.55;
        for(let q=0;q<8;q++){const e=q*Math.PI/4,f=e+Math.PI/2;m.triP([cx+Math.cos(e)*R,y-.0195,cz+Math.sin(e)*R],[cx+Math.cos(f)*R*.16,y-.0195,cz+Math.sin(f)*R*.16],[cx-Math.cos(f)*R*.16,y-.0195,cz-Math.sin(f)*R*.16],P.ochre)}
      }
    }
    // A plate along the walls carries the ends of the beams.
    for(const o of [0,span-.10])slab(0,run,y-.10,y,P.dark,o,o+.28*(o?0:0)+.10);
  }
  // A stair goes up through a boarded well into the dark of the upper storey.
  if(r.well){
    const [l,t,a,b]=r.well,h=5.6;
    for(const q of [[l-.04,t,l,b],[a,t,a+.04,b],[l-.04,t-.04,a+.04,t],[l-.04,b,a+.04,b+.04]]){box(m,[q[0],y-.16,q[1]],[q[2],3.62,q[3]],0,P.wood);box(m,[q[0],3.62,q[1]],[q[2],h,q[3]],0,P.black)}
    box(m,[l,h,t],[a,h+.04,b],0,P.black);
  }
}

function special(p,name,list,group,level=0){
  if(!list?.length)return;
  const k={wood:new MeshBuilder(),metal:new MeshBuilder(),clay:new MeshBuilder(),stone:new MeshBuilder(),paint:new MeshBuilder(),goods:new WovenGoods()},{wood:w,goods}=k,all=[w,k.metal,k.clay,k.stone,k.paint];
  for(const [kind,x,z,turn=0,o={}] of list){
    if(kind==='curtain'){goods.m.makeRotationY(turn).setPosition(x,0,z);goods.hanging(o.cloth??'cover-plain',{y:o.top,z:0,w:o.w,h:o.top-.05,ties:o.ties??9,deep:o.deep??.05,seed:o.seed??3,sway:.5,fringe:false});
      w.push().translate(x,0,z).rotateY(turn);boxC(w,0,o.top+.028,.03,o.rod??o.w+.1,.03,.03,0,P.bronze);w.pop();continue}
    if(kind==='soot'){group.add(soot(p.id+':'+name,x,z,turn,o));continue}
    for(const m of all)m.push().translate(x,level+(o.lift??0),z).rotateY(turn);
    goods.m.makeRotationY(turn).setPosition(x,level+(o.lift??0),z);made[kind](k,o);for(const m of all)m.pop();
  }
  const id=p.id+':'+name;
  if(!w.empty)group.add(tinted(w,id+':joinery',surface.wood()));
  if(!k.clay.empty)group.add(tinted(k.clay,id+':clay',material('tub',{kind:'pottery'})));
  if(!k.paint.empty)group.add(tinted(k.paint,id+':small things',material('small',{kind:'pigment'})));
  if(!k.stone.empty)group.add(toned(k.stone,id+':stone',surface.stone()));
  if(!k.metal.empty)group.add(toned(k.metal,id+':bronze',bronzeTone()));
  if(!goods.empty)group.add(goods.mesh(id+':hangings'));
}
// Smoke of years above a hearth or an oven: it darkens whatever wall is there.
let smoke;
function soot(id,x,z,turn,{wide=1.5,from=.5,high=3.2}={}){
  smoke??=declareFinish(Object.assign(new MeshBasicMaterial({name:'grand-soot',vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false}),{blending:MultiplyBlending,premultipliedAlpha:true}),{kind:'smoke'});
  smoke.userData.keepShader=true;
  const N=14,M=10,at=[],rgb=[],index=[];
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
    const u=i/N*2-1,v=j/M,half=wide/2*(.45+.75*v),edge=Math.max(0,1-Math.abs(u)**1.6),wave=.86+.14*Math.sin(u*7+v*9)*Math.sin(v*13+u*3),k=1-.80*edge*Math.min(1,v*3.4)*(.55+.45*v)*wave;
    at.push(u*half,from+(high-from)*v,.013);rgb.push(k**.92,k,k*(.98+.02*k));
  }
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;index.push(a,a+1,a+N+2,a,a+N+2,a+N+1)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3));g.setAttribute('color',new Float32BufferAttribute(rgb,3));g.setIndex(index);g.computeVertexNormals();
  const o=flat(new Mesh(g,smoke));o.receiveShadow=false;o.name=id+':soot';o.position.set(x,0,z);o.rotation.y=turn;o.renderOrder=2;return o;
}

// Columns, beams, well, altar and green of the court.
function* buildCourt(p,grade,group,walks,exedra){
  const m=new Matrix4(),at=[],H=p.column.height,goods=goodsOf[p.id];
  for(const {from,to,n,close} of p.rows)for(let i=0;i<=n-(close?0:1);i++)at.push([from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n]);
  const spots=[...new Map(at.map(q=>[q.map(v=>v.toFixed(2)).join(),q])).values()],pillars=spots.filter(([x,z])=>grandRoom(p,x,z+.3)&&Math.abs(z-p.rooms.court.rect[3])<.02&&x>p.rooms.court.rect[0]+.1),free=spots.filter(q=>!pillars.includes(q));
  const shape=columnGeometry({order:'doric',height:H,diameter:p.column.diameter,detail:.04}).geometry.clone();
  const count=shape.attributes.position.count,rgb=new Float32Array(count*3),Y=shape.attributes.position;
  // Stuccoed white; the neck red, the edge of the capital blue-black.
  for(let i=0;i<count;i++){const y=Y.getY(i),k=y>H-.165&&y<H-.128?P.red:P.white;rgb.set(k,3*i)}
  shape.setAttribute('color',new BufferAttribute(rgb,3));shape.deleteAttribute('aux');ensureStoneUV(shape);
  const columns=new InstancedMesh(shape,surface.column(),free.length);
  free.forEach(([x,z],i)=>columns.setMatrixAt(i,m.makeTranslation(x,0,z)));columns.computeBoundingSphere();
  walks.add(dressed(columns,p.id+':columns'));
  yield;
  const wood=new MeshBuilder(),stone=new MeshBuilder(),colour=new MeshBuilder(),pot=new MeshBuilder();
  for(const {from,to} of p.rows){
    const L=Math.hypot(to[0]-from[0],to[1]-from[1]),yaw=Math.atan2(-(to[1]-from[1]),to[0]-from[0]),cx=(from[0]+to[0])/2,cz=(from[1]+to[1])/2;
    for(const q of [wood,stone,colour])q.push().translate(cx,0,cz).rotateY(yaw);
    // Beam, a painted band with a line on each side, short posts and the plate.
    boxC(wood,0,H+.15,0,L+.30,.30,.30,0,P.wood);
    for(const s of [-1,1]){
      boxC(colour,0,H+.255,s*.153,L+.312,.07,.010,0,P.red);boxC(colour,0,H+.05,s*.152,L+.308,.016,.008,0,P.line);
      boxC(colour,0,H+.52,s*.11,L+.24,.44,.02,0,s*(1)>0?P.cream:P.cream);
    }
    boxC(wood,0,p.eave+.02,0,L+.2,.07,.24,0,P.dark);
    // The edge of the walk: long blocks, one step above the court.
    const n=Math.round(L/1.2);for(let i=0;i<n;i++)boxC(stone,-L/2+(i+.5)*L/n,-.11,0,L/n-.005,.224,.46,.012,tone(.95+.1*((i*3)%4)/4));
    for(const s of [-1,1])boxC(stone,s*L/2,-.112,0,.46,.222,.46,.012,tone(1));
    for(const q of [wood,stone,colour])q.pop();
  }
  for(const [x,z] of pillars)boxC(colour,x,H/2,z-.02,.30,H,.34,0,P.white);
  // Two Ionic columns before the exedra.
  const d=p.doors.find(d=>d.make==='columns');
  if(d){
    const g=columnGeometry({order:'ionic',height:d.h-.02,diameter:.34,detail:.04}).geometry.clone(),c=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<c.length;i+=3)c.set(P.white,i);g.setAttribute('color',new BufferAttribute(c,3));g.deleteAttribute('aux');ensureStoneUV(g);
    const pair=new InstancedMesh(g,surface.column(),d.columns.length),r=new Matrix4().makeRotationY(Math.PI/2);
    d.columns.forEach((s,i)=>pair.setMatrixAt(i,new Matrix4().makeTranslation(d.at[0],0,d.at[1]+s).multiply(r)));pair.computeBoundingSphere();walks.add(dressed(pair,p.id+':exedra columns'));
    boxC(wood,d.at[0],d.h+.10,d.at[1],.40,.22,d.w+.02,0,P.wood);for(const s of [-1,1])boxC(colour,d.at[0]+s*.203,d.h+.15,d.at[1],.008,.09,d.w,0,P.blue);
  }
  yield;
  // Altar of Zeus Herkeios, dressed and painted.
  const [ax,az]=p.altar,y=p.court;stone.push().translate(ax,y,az);
  for(const [h,w,t] of [[.07,.98,.14],[.18,.86,.08],[.54,.72,.64],[.90,.84,.08],[.97,.92,.07]])boxC(stone,0,h,0,w,t,w*.80,.012,tone(1.12));
  for(const s of [-1,1]){stone.push().translate(s*.36,1.055,0).rotateX(Math.PI/2);lathe(stone,[[.0001,-.37],[.075,-.37],[.075,.37],[.0001,.37]],36,{});stone.pop()}
  stone.pop();
  colour.push().translate(ax,y,az);for(const s of [-1,1]){boxC(colour,0,.80,s*.290,.70,.05,.006,0,P.red);boxC(colour,0,.29,s*.290,.70,.03,.006,0,P.blue)}
  for(const s of [-1,1]){colour.push().rotateY(s>0?0:Math.PI);garland(colour,[-.31,.75,.292],[.31,.75,.292],{sag:.17,leaves:52,seed:3+s});colour.pop()}
  boxC(colour,0,1.008,0,.54,.012,.50,0,paint(0x4d463f));ashes(colour,1.015,.50,.46);colour.pop();
  // Well head: a marble drum grooved by ropes, posts, roller, bucket.
  const [wx,wz,r]=p.well;stone.push().translate(wx,y,wz);
  boxC(stone,0,.03,0,1.5,.10,1.5,.014,tone(1.05));
  lathe(stone,[[r+.06,.08,0,0,true],[r+.07,.14],[r+.02,.18],[r-.01,.40],[r+.01,.62],[r+.05,.67],[r+.05,.74,0,0,true],[r-.10,.75,0,0,true],[r-.12,.30],[r-.12,.09]],36,{});stone.pop();
  colour.push().translate(wx,y+.20,wz);for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,q=t=>[Math.sin(t)*(r-.10),0,Math.cos(t)*(r-.10)];colour.triP([0,0,0],q(a),q(b),[.012,.018,.018])}colour.pop();
  wood.push().translate(wx,y,wz);for(const s of [-1,1])boxC(wood,s*.66,1.05,0,.10,2.02,.10,0,P.dark);boxC(wood,0,2.02,0,1.54,.11,.12,0,P.wood);
  wood.push().translate(.62,1.80,0).rotateZ(Math.PI/2);vessel(wood,[[.05,0,C.wood],[.05,.51,C.wood],[.085,.53,C.dark],[.085,.67,C.dark],[.05,.69,C.wood],[.05,1.20,C.wood],[.002,1.20,C.wood]],12);wood.pop();
  boxC(wood,.05,1.32,.09,.014,.98,.014,0,P.line);wood.pop();
  pot.push().translate(wx+.05,y+.75,wz+.30);lathe(pot,[[.0001,0],[.075,0],[.12,.10],[.125,.20],[.10,.25],[.115,.27],[.10,.27],[.09,.22],[.0001,.05]],18,{});pot.pop();
  yield;
  // Tubs of earth with shrubs, and jars with herbs and roses.
  const plants=goods.plants;
  // Vines over poles.
  for(const {x,z,yaw=0,wide=1,deep=1,high=1,seed=0} of plants.arbors??[]){
    const rod=(a,b,k)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d);wood.push().translate(...a).rotateY(Math.atan2(d[0],d[2])).rotateX(Math.acos(d[1]/l));vessel(wood,[[k,0,C.pale],[k*.9,l/2,C.wood],[k*.8,l,C.pale]],7);wood.pop()};
    wood.push().translate(x,y,z).rotateY(yaw);const X=1.42*wide,Z=1.02*deep,h=2.24*high;
    for(const a of [-X,X])for(const b of [-Z,Z])rod([a,0,b],[a*.985,h,b],.045);
    for(const b of [-Z,Z])rod([-X-.15,h,b],[X+.15,h+.02,b],.038);for(let i=0;i<6;i++)rod([-X+i*X*.4,h+.06,-Z-.2],[-X+i*X*.4,h+.05,Z+.2],.021);wood.pop();
    const o=dressed(new Mesh(climberShape('vine','arbor',seed).near,mats['leaf-vine']??=climberMaterial('vine')),p.id+':arbour');
    o.position.set(x,y,z);o.rotation.y=yaw;o.scale.set(wide,high,deep);group.add(o);
  }
  for(const {x,z,r:R=.30,h=.46} of plants.tubs){pot.push().translate(x,y,z);
    lathe(pot,[[.0001,0],[R*.66,0,0,0,true],[R*.74,h*.10],[R*.98,h*.80],[R*1.10,h*.86],[R*1.12,h*.97],[R*1.04,h,0,0,true],[R*.92,h,0,0,true],[R*.88,h*.86]],28,{});pot.pop();
    colour.push().translate(x,y+h*.87,z);for(let i=0;i<16;i++){const a=i*Math.PI/8,b=a+Math.PI/8;colour.triP([0,.02,0],[Math.sin(a)*R*.9,0,Math.cos(a)*R*.9],[Math.sin(b)*R*.9,0,Math.cos(b)*R*.9],paint(0x4d3626))}colour.pop()}
  for(const {kind,shape,x,z,yaw=0,s=1,high=s,lift=0,seed=0} of plants.grown){
    const o=dressed(new Mesh(climberShape(kind,shape,seed).near,mats['leaf-'+kind]??=climberMaterial(kind)),p.id+':'+kind);
    o.position.set(x,y+lift,z);o.rotation.y=yaw;o.scale.set(s,high,s);group.add(o);yield;
  }
  walks.add(tinted(wood,p.id+':court wood',surface.wood()),tinted(colour,p.id+':court paint',surface.paint()),toned(stone,p.id+':court stone',surface.stone()));
  if(!pot.empty)group.add(toned(pot,p.id+':tubs',surface.pottery()));
}

// Lines of sight on the plan. A room is drawn when some door of it can be seen.
export function sightPlan(p){
  const solid=[];
  for(const run of wallRuns(p)){
    let from=-run.T/2;const half=run.T/2,put=(a,b)=>{if(b-a<.02)return;const x0=run.a[0]+run.dx*a,z0=run.a[1]+run.dz*a,x1=run.a[0]+run.dx*b,z1=run.a[1]+run.dz*b;
      solid.push([Math.min(x0,x1)-Math.abs(run.dz)*half,Math.min(z0,z1)-Math.abs(run.dx)*half,Math.max(x0,x1)+Math.abs(run.dz)*half,Math.max(z0,z1)+Math.abs(run.dx)*half])};
    for(const d of run.doors)if(d.make!=='shut'){put(from,d.s-d.w/2);from=d.s+d.w/2}
    put(from,run.L+run.T/2);
  }
  const doors=p.doors.filter(d=>d.make!=='shut').map(d=>{const run=wallRuns(p).find(r=>r.doors.some(q=>q.at===d.at)),n=[-run.dz,run.dx],side=s=>grandRoom(p,d.at[0]+n[0]*s*.6,d.at[1]+n[1]*s*.6);
    return {rooms:[side(1),side(-1)],points:Array.from({length:9},(_,i)=>{const s=(i/8-.5)*(d.w-.06);return [d.at[0]+run.dx*s,d.at[1]+run.dz*s]})}});
  return {solid,doors};
}
export function clearLine(solid,x,z,u,v){
  const dx=u-x,dz=v-z;
  for(const [l,t,r,b] of solid){
    let a=0,c=1;
    for(const [o,d,lo,hi] of [[x,dx,l,r],[z,dz,t,b]]){
      if(Math.abs(d)<1e-9){if(o<=lo||o>=hi){a=2;break}continue}
      let m=(lo-o)/d,n=(hi-o)/d;if(m>n)[m,n]=[n,m];if(m>a)a=m;if(n<c)c=n;if(a>=c)break;
    }
    if(a<c-1e-6&&a<1)return false;
  }
  return true;
}
// Names of the rooms to draw for an eye at local x,y,z.
export function roomsSeen(p,plan,x,y,z){
  const seen=new Set();
  if(y>p.eave+.4){seen.add('court');seen.add('walks');return seen}
  const own=grandRoom(p,x,z);if(own)seen.add(own);
  if(own==='court'||own==='walks'){seen.add('court');seen.add('walks')}
  for(const {rooms,points} of plan.doors)if(rooms.some(r=>r&&!seen.has(r))&&points.some(q=>Math.hypot(q[0]-x,q[1]-z)<.3||clearLine(plan.solid,x,z,...q)))for(const r of rooms)if(r)seen.add(r);
  if(seen.has('court')||seen.has('walks')){seen.add('court');seen.add('walks')}
  return seen;
}

function* buildInside(p,grade){
  const root=new Group(),rooms={},random=mulberry32(77227),goods=goodsOf[p.id];root.name=p.id+':inside';
  for(const name of Object.keys(p.rooms)){const g=rooms[name]=new Group();g.name=p.id+':'+name;g.visible=false;root.add(g)}
  // The bodies of the inner walls: they hold back the light whichever rooms show.
  const wall=new MeshBuilder(),wood=new MeshBuilder(),metal=new MeshBuilder(),stone=new MeshBuilder(),core=rooms.core=new Group();core.name=p.id+':inner walls';root.add(core);
  for(const run of wallRuns(p))if(!run.outer)frame([wall],run,()=>{for(const [a,b,y0,y1] of pieces(p,run,-.24,()=>p.eave))boxC(wall,(a+b)/2,(y0+y1)/2,0,b-a,y1-y0,run.T,0,P.cream)});
  hangDoors(p,wood,metal,stone,null,core,false);
  core.add(tinted(wall,p.id+':inner walls',surface.wall()),tinted(wood,p.id+':doors',surface.wood()),toned(metal,p.id+':door bronze',bronzeTone()),toned(stone,p.id+':sills',surface.stone()));
  yield;
  yield* buildCourt(p,grade,rooms.court,rooms.walks,rooms.exedra);yield;
  for(const name of Object.keys(p.rooms)){
    const g=rooms[name],top=new MeshBuilder(),coat=paintRoom(p,name);if(coat)g.add(coat);
    ceiling(p,name,top);if(!top.empty)g.add(flat(tinted(top,p.id+':'+name+':ceiling',surface.wood())));
    for(const m of floorOf(p,name,random))g.add(m);
    yield;
    const own=goods.rooms[name],y=p.rooms[name].open?p.court:0;
    if(own){
      if(own.items||own.pots||p.rooms[name].floor==='pebbles')g.add(yield* furnishing(p.id+':'+name,own.items??[],()=>y,9100+name.length*31+name.charCodeAt(0),own.pots??[]));yield;
      special(p,name,own.special,g,y);yield;
    }
  }
  root.userData.rooms=rooms;return root;
}

function herm(p,grade,group){
  if(!goodsOf[p.id].herm)return;
  const {x,z,yaw}=goodsOf[p.id].herm,type=stoneHerms.roadside,y=grade(x,z)-.04,g=new Group(),mat=material('herm',{kind:'marble'},{color:0xdacbb2,vertexColors:false,roughness:.7});
  g.name=p.id+':herm';g.position.set(x,y,z);g.rotation.y=yaw;g.scale.setScalar(.94);group.add(g);
  g.add(dressed(new Mesh(hermShaft(type),mat),p.id+':herm shaft'));
  if(typeof window!=='undefined')loadDoorwayHerm().then(s=>{const o=dressed(new Mesh(s.geometry,s.material),p.id+':herm head');o.position.y=type.seat;o.scale.setScalar(type.faceScale);g.add(o)}).catch(()=>{});
}

export function buildGrandHouse(p,ground){
  const group=new Group(),level=grandLevel(p,ground),grade=(x,z)=>ground(...grandPoint(p,x,z))-level;
  group.name=p.id;group.position.set(p.at[0],level,p.at[1]);group.rotation.y=p.yaw;
  declareRole(group,{front:'own'});
  Object.assign(group.userData,{conjectural:true,archaeology:{id:p.id,placement:'conjectural',plan:p.name}});
  const shell=buildShell(p,grade);shell.name=p.id+':shell';group.add(shell);herm(p,grade,shell);
  // The bronze of the court comes from the city's gallery of casts.
  const b=goodsOf[p.id].bronze,statue=b&&placeStatue({figure:b.figure,finish:'bronze',x:b.x,y:p.court+b.lift,z:b.z,ry:b.yaw??0,scale:b.scale,size:1.4,parent:group});
  return {group,shell,p,statue,plan:sightPlan(p),grade,tiles:null,inside:null};
}
const release=o=>o.traverse(m=>{if(m.isMesh&&!m.userData.shared)m.geometry.dispose()});

// Where the lamps of a house burn, room by room, in the world. A wall lamp
// lights only its own side of the wall.
export function houseLamps(p,level){
  const out=[];
  for(const [room,{items=[]}] of Object.entries(goodsOf[p.id].rooms))for(const [kind,u,v,turn=0] of items){
    const wall=kind==='walllamp';if(!wall&&kind!=='lampstand')continue;
    const s=Math.sin(turn),c=Math.cos(turn),reach=wall?.18:.075,[x,z]=grandPoint(p,u+(wall?s:c)*reach,v+(wall?c:-s)*reach),yaw=turn+p.yaw;
    out.push({room,x,z,y:level+(room==='court'?p.court:0)+(wall?1.64:1.06),power:wall?.95:.8,...wall?{nx:Math.sin(yaw),nz:Math.cos(yaw)}:{}});
  }
  return out;
}

// All of them, and the source that builds and frees their insides.
export function buildGrandHouses(ground,{stream=false}={}){
  const root=new Group();root.name='Melite: larger houses';
  const houses=standingPlots.map(p=>buildGrandHouse(p,ground));for(const h of houses)root.add(h.group);
  const whole=function*(h){const g=yield* buildInside(h.p,h.grade);g.traverse(m=>{if(m.isMesh)Object.assign(m.userData,{selfStreamed:true,noMerge:true})});h.group.add(g);h.inside=g;h.last=null};
  const tiles=function*(h){const list=yield* buildTiles(h.p),g=new Group();g.name=h.p.id+':tiles';for(const m of list){Object.assign(m.userData,{selfStreamed:true,noMerge:true});g.add(m)}h.group.add(g);h.tiles=g};
  if(!stream){for(const h of houses)for(const make of [whole,tiles])for(const _ of make(h));return root}
  root.userData.stream={
    houses,reach:1,
    scan(x,z,want){
      for(const h of houses){
        const d=Math.hypot(x-h.p.at[0],z-h.p.at[1])-Math.hypot(h.p.w,h.p.d)/2;
        for(const [key,make] of [['inside',whole],['tiles',tiles]]){
          if(h[key]){if(d>FREE*this.reach){h.group.remove(h[key]);release(h[key]);h[key]=null}}
          else if(d<NEAR*this.reach)want(h.p.id+':'+key,d,()=>make(h));
        }
      }
    },
    // The lamps a visitor in one of these houses stands among, and how far in
    // he is (0 on the threshold, 1 past the door). Null in the street.
    lamps(x,z){
      for(const h of houses){
        const [u,v]=grandLocal(h.p,x,z),inside=Math.min(h.p.w/2-Math.abs(u),h.p.d/2-v,v+h.p.d/2);
        if(inside<=0||!h.seen?.size)continue;
        if(h.lit!==h.seen){h.lit=h.seen;h.near=(h.lampsAll??=houseLamps(h.p,h.group.position.y)).filter(l=>h.seen.has(l.room))}
        return {list:h.near,k:Math.min(1,inside/.9)};
      }
      return null;
    },
    show(x,y,z){
      for(const h of houses){
        const [u,v]=grandLocal(h.p,x,z),d=Math.hypot(Math.max(0,Math.abs(u)-h.p.w/2),Math.max(0,Math.abs(v)-h.p.d/2));
        if(h.tiles)h.tiles.visible=d<TILES*this.reach;
        if(h.statue?.mesh)h.statue.mesh.visible=!!h.seen?.has('court');
        if(!h.inside)continue;
        const w=y-h.group.position.y;
        if(h.last&&Math.abs(u-h.last[0])+Math.abs(v-h.last[1])+Math.abs(w-h.last[2])<.04)continue;
        h.last=[u,v,w];
        const seen=d<110*this.reach?roomsSeen(h.p,h.plan,u,w,v):new Set();
        h.seen=seen;
        for(const [name,g] of Object.entries(h.inside.userData.rooms))g.visible=name==='core'?seen.size>0:seen.has(name);
      }
    },
  };
  return root;
}

// What a walker cannot pass, in the world. One entry a house, as for the other sites.
export function grandBases(ground){
  return standingPlots.map(p=>{
    const level=grandLevel(p,ground),parts=[],rotY=p.yaw;
    const put=(x,z,w,d,turn=0,lo=-1.5,hi=p.eave)=>{const [cx,cz]=grandPoint(p,x,z);parts.push({cx,cz,halfW:w/2,halfD:d/2,rotY:rotY+turn,minY:level+lo,maxY:level+hi})};
    for(const [l,t,r,b] of sightPlan(p).solid)put((l+r)/2,(t+b)/2,r-l,b-t);
    for(const run of wallRuns(p))for(const d of run.doors){
      if(!['street','leaf','double'].includes(d.make))continue;
      // An open leaf, standing square to its wall.
      const n=[-run.dz,run.dx],x=d.at[0],z=d.at[1],room=d.into??'way',side=grandRoom(p,x+n[0]*.6,z+n[1]*.6)===room?1:-1,clear=d.w-(run.outer?0:.2),wide=d.make==='leaf'?clear:clear/2;
      for(const s of d.make==='leaf'?[-1]:[-1,1]){const o=run.T/2+.03+wide/2;put(x+run.dx*s*(clear/2+.02)+n[0]*side*o,z+run.dz*s*(clear/2+.02)+n[1]*side*o,Math.abs(n[0])*wide+Math.abs(run.dx)*.07,Math.abs(n[1])*wide+Math.abs(run.dz)*.07,0,-.2,d.h)}
    }
    const seen=new Set();
    for(const {from,to,n} of p.rows)for(let i=0;i<=n;i++){const x=from[0]+(to[0]-from[0])*i/n,z=from[1]+(to[1]-from[1])*i/n,k=x.toFixed(1)+z.toFixed(1);if(!seen.has(k)){seen.add(k);put(x,z,.36,.36,0,-.3)}}
    for(const d of p.doors)for(const s of d.columns??[])put(d.at[0],d.at[1]+s,.40,.40);
    put(p.altar[0],p.altar[1],.98,.78,0,-.3,1.1);put(p.well[0],p.well[1],1.15,1.15,0,-.3,1.0);
    const goods=goodsOf[p.id];
    for(const t of goods.plants.tubs)put(t.x,t.z,2*(t.r??.3),2*(t.r??.3),0,-.3,1);
    const own={throne:[.36,.40],tub:[.56,.38],chair:[.24,.30],sidetable:[.30,.30],oven:[.68,.58,.10],cooktable:[.72,.29],grain:[.66,.33],base:[.42,.42],cage:[.21,.16],mount:[.37,.65,.22],seat:o=>[(o.length??1.7)/2,.22]};
    for(const [name,{items=[],special:more=[]}] of Object.entries(goods.rooms))for(const [kind,x,z,turn=0,o={}] of [...items,...pictureGoods(p.id+':'+name),...more]){
      let size=kind==='bench'?[(o.length??1.8)/2,.21]:own[kind]??fittingSize[kind];if(size?.call)size=size(o);if(!size||o.lift>1.2)continue;
      const back=size[2]??0;put(x+Math.sin(turn)*back,z+Math.cos(turn)*back,2*size[0],2*size[1],turn,-.3,1.2);
    }
    if(goods.herm){const {x,z}=goods.herm;put(x,z,.5,.5,0,-.6,1.9)}
    for(const {x,z,yaw=0,wide=1,deep=1} of goods.plants.arbors??[])for(const a of [-1,1])for(const b of [-1,1]){const u=a*1.42*wide,v=b*1.02*deep;put(x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw),.12,.12,0,-.3,2.3)}
    for(const [kind,x,z,turn=0,o={}] of goods.front??[]){const size=own[kind]?.call?own[kind](o):own[kind];if(size)put(x+Math.sin(turn)*(size[2]??0),z+Math.cos(turn)*(size[2]??0),2*size[0],2*size[1],turn,-1.4,.7)}
    const [cx,cz]=p.at;
    return {id:'grand-'+p.id,cx,cz,halfW:p.w/2+.3,halfD:p.d/2+.3,rotY,minY:level-1.8,maxY:level+(p.upper?.eave??p.eave)+1.6,collisionParts:parts};
  });
}
