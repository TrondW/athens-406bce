// Steps for the doors of the laid-out streets, fitted to the ground that is
// drawn and walked. A straight flight as wide as the door where there is room.
// Where the lane or yard is narrow, a stone landing as wide as the door and a
// flight along the wall. Two doors of one house side by side share a footway.
// A rear door high over a drop gets a timber gallery with a steep stair; where
// that has no room the lower half of the leaf is boarded up and it is a window.
// How the flights lie, their widths, galleries and boards are conjectural.
import {Group,Mesh,InstancedMesh,Object3D,MeshStandardNodeMaterial,BufferAttribute,BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {declareWare} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';

export const FLIGHTS=[1,2,3,4,6,9,12,16,22],RISE=.185,TREAD=.31,PAD=.36,CHEEK=.18;
const HIGHEST=.206,GALLERY=2.45,CELL=8;
// What stays free across the lane in front of a flight (the owner's measure).
export const LANE=1.4;
// Run of the plank stair to one metre of height.
const STEEP=.62;

// Boxes on the ground, found by place.
export function groundBoxes(){
  // A number for each cell: a text would be put together a million times.
  const cells=new Map(),gone=new Set(),cell=(i,j)=>(i+16384)*32768+j+16384; // below 2^30, which a map finds at once
  const add=(b,own=b)=>{
    if(!(b.halfW>0))return;
    const e={...b,own,c:Math.cos(b.rotY),s:Math.sin(b.rotY)},r=Math.hypot(b.halfW,b.halfD);
    for(let i=Math.floor((b.cx-r)/CELL);i<=Math.floor((b.cx+r)/CELL);i++)for(let j=Math.floor((b.cz-r)/CELL);j<=Math.floor((b.cz+r)/CELL);j++){
      const k=cell(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e);
    }
  };
  // The place is asked first: nearly every box in a cell lies beside the point.
  const hit=(x,z,skip,low=-1e9,high=1e9,pad=0)=>{
    const list=cells.get(cell(Math.floor(x/CELL),Math.floor(z/CELL)));if(!list)return undefined;
    const many=Array.isArray(skip);
    for(let i=0;i<list.length;i++){
      const b=list[i],u=x-b.cx,v=z-b.cz;
      if(!(Math.abs(u*b.c-v*b.s)<=b.halfW+pad&&Math.abs(u*b.s+v*b.c)<=b.halfD+pad))continue;
      if(gone.has(b.own)||b.own===skip||b.owner&&b.owner===skip||many&&skip.includes(b.own)||(b.minY??-1e9)>high||(b.maxY??1e9)<low)continue;
      return b;
    }
  };
  return {add,hit,drop:own=>gone.add(own)};
}

// Does the present flight, or the bare sill, meet the ground within a step?
export function meetsGround(door,stair,ground){
  const {x,z,yaw,sill}=door,dx=Math.sin(yaw),dz=Math.cos(yaw);
  if(!stair)return [.4,.8].every(t=>{const over=sill-ground(x+dx*t,z+dz*t);return over<.215&&over>-.04});
  const {n,p}=stair,s=Math.sin(p.rotY),c=Math.cos(p.rotY),rise=RISE*p.scaleY,foot=(PAD+(n-1)*TREAD)*p.scaleZ;
  const last=p.y-(n-1)*rise,step=last-ground(p.x+s*(foot+.16),p.z+c*(foot+.16));
  return sill-p.y<.23&&rise<.218&&step<.225&&step>-.12;
}

// The room in front of a door before anything solid.
export function freeBefore({x,z,yaw,sill,own},solids,far=6){
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  for(let t=.15;t<far;t+=.15)for(const u of [-.35,0,.35])if(solids.hit(x+dx*t+dz*u,z+dz*t-dx*u,own,sill+.25,sill+1.6))return t;
  return far;
}

/** The flight for one door: {n,side,...} · {gallery} · null where none is needed · undefined where none fits. */
export function fitSteps(door,{ground,solids,flights,doors,room,ways}){
  const {x,z,yaw,sill,width,own}=door,dx=Math.sin(yaw),dz=Math.cos(yaw);
  // u along the wall, v out from it.
  const at=(u,v)=>[x+dz*u+dx*v,z-dx*u+dz*v],g=(u,v)=>ground(...at(u,v));
  const near=Math.min(...[-.4,0,.4].map(u=>g(u,.42)));
  if(!door.shared&&sill-near<=.2&&sill-g(0,.8)<=.215)return null;
  const clear=(u0,u1,v0,v1,top,low)=>{
    for(let i=0,n=Math.ceil((u1-u0)/.28);i<=n;i++)for(let j=0,m=Math.ceil((v1-v0)/.28);j<=m;j++){
      const u=u0+(u1-u0)*i/n,v=v0+(v1-v0)*j/m,px=x+dz*u+dx*v,pz=z-dx*u+dz*v;
      if(solids.hit(px,pz,own,low,top+1.7,.03)||flights.hit(px,pz,door.id)||doors.hit(px,pz,door.id)||ways?.hit(px,pz,door.id)||door.road?.(px,pz))return false;
    }
    return true;
  };
  // Nobody's flight may narrow the lane: free ground beyond it to the next wall or stair.
  const lane=(u0,u1,v)=>{
    if(door.rear&&!door.side)return true;
    for(let u=u0;u<=u1+.01;u+=Math.max(.2,(u1-u0)/Math.ceil((u1-u0)/.45)))for(let t=.1;t<=LANE;t+=.2){
      const p=at(u,v+t),y=ground(...p);
      if(solids.hit(...p,own,y+.35,y+1.7)||flights.hit(...p,door.id))return false;
    }
    return true;
  };
  const found=[];
  const wide=Math.max(1.3,Math.min(2.4,width));
  // Two back doors side by side leave no room for flights of full width: then a narrower one.
  if(!door.shared)for(const broad of door.rear?[wide,1.24]:[wide]){if(found.length)break;for(const n of FLIGHTS){
    for(const scaleZ of n>3?[1,.88]:[1]){
      const foot=(PAD+(n-1)*TREAD)*scaleZ;
      if(n>1&&foot+.1>room)continue;
      const low=Math.min(g(-.4,foot),g(.4,foot),g(0,foot),g(0,foot+.18)),rise=(sill-low)/n;
      if(rise>HIGHEST||rise<.08||!clear(-broad/2-CHEEK,broad/2+CHEEK,.2,foot+.35,sill,low)||!lane(-broad/2,broad/2,foot))continue;
      found.push({n,side:0,rise,scaleZ,lane:[-broad/2,broad/2,foot],width:broad,foot,low,cost:n+(scaleZ<1?.4:0)+(broad<wide?.3:0)});break;
    }
    if(found.length)break;
  }}
  const slim=Math.max(.74,Math.min(door.shared?1.2:1.35,wide,room-.08));
  for(const side of [-1,1])for(const n of FLIGHTS){
    // The landing runs the width of the door. The flight leaves it at the jamb.
    const start=width/2-.34,foot=start+PAD+(n-1)*TREAD,v=slim/2-.1,f=t=>side*t;
    const low=Math.min(g(f(foot),v),g(f(foot+.18),v),g(f(foot),v-.3),g(f(foot),v+.3)),rise=(sill-low)/n;
    if(rise>HIGHEST||rise<.08)continue;
    const a=-width/2-.14,b=foot+.4;
    if(clear(Math.min(f(a),f(b)),Math.max(f(a),f(b)),.2,slim+.08,sill,low)&&lane(Math.min(f(a),f(b)),Math.max(f(a),f(b)),slim+.08))found.push({n,side,rise,scaleZ:1,lane:[Math.min(f(a),f(b)),Math.max(f(a),f(b)),slim+.08],width:slim,start,foot,low,v,cost:n+1.6});
    break;
  }
  const best=found.sort((a,b)=>a.cost-b.cost)[0],drop=sill-near;
  if(door.rear&&(!best||best.n>12)&&drop>GALLERY-.35){
    // A steep stair of planks along the wall, from one end of the gallery to the ground.
    const w=width+.5;let way;
    for(const side of [1,-1]){
      let run=drop*STEEP,low;
      for(let i=0;i<3;i++){low=Math.min(g(side*(w/2+run),.3),g(side*(w/2+run),.7));run=(sill-low)*STEEP}
      const a=side*(w/2),b=side*(w/2+run+.5);
      if(sill-low<6&&sill-low>1.2&&(!way||sill-low<way.fall)&&clear(Math.min(a,b),Math.max(a,b),.2,.85,sill,low+.2))way={side,run,fall:sill-low};
    }
    if(way&&clear(-w/2,w/2,.2,.95,sill,sill-.4))return {gallery:true,width,drop,...way};
    if(!best)return undefined;
  }
  if(!best)return undefined;
  // One low step lies a little under the sill, never over it.
  const y=best.n===1?Math.min(sill,best.low+.2):sill,yaw2=yaw+best.side*Math.PI/2,[X,Z]=best.side?at(best.side*best.start,best.v):[x,z];
  const flight={...best,stair:{x:X,y,z:Z,rotY:yaw2,sideAccess:best.side,scaleX:best.width/1.88,scaleY:(best.n===1?Math.max(.6,best.rise/RISE):best.rise/RISE),scaleZ:best.scaleZ}};
  const s=Math.sin(yaw2),c=Math.cos(yaw2),run=best.side?PAD+(best.n-1)*TREAD:best.foot;
  flight.end={x:X+s*run,z:Z+c*run,rotY:yaw2,width:best.width};
  if(!door.rear){
    const [u0,u1,v]=best.lane,[cx,cz]=at((u0+u1)/2,v+LANE/2);
    flight.way={cx,cz,rotY:yaw,halfW:(u1-u0)/2,halfD:LANE/2};
  }
  flight.base={cx:X+s*run/2,cz:Z+c*run/2,rotY:yaw2,halfW:best.width/2+CHEEK,halfD:run/2};
  if(best.side){
    // The stone landing before the door.
    const u0=-width/2-.14,u1=best.start-.13,mid=best.side*(u0+u1)/2,[px,pz]=at(mid,(slim+.08-.1)/2);
    const under=Math.min(...[u0,u1].flatMap(u=>[.1,slim].map(v=>g(best.side*u,v))));
    if(u1-u0>.2)flight.pad={x:px,z:pz,y:sill-.004,yaw,w:u1-u0,d:slim+.18,h:sill-under+.4,n:best.n,scaleY:flight.stair.scaleY};
  }
  return flight;
}

// Coordinates in metres on every face, as on the steps beside them.
function metreUV(g){
  const {position:p,normal:n}=g.attributes,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),across=az>ax?p.getX(i):p.getZ(i);
    uv[2*i]=ay>.7?p.getX(i):across;uv[2*i+1]=ay>.7?p.getZ(i):p.getY(i);
  }
  g.setAttribute('uv',new BufferAttribute(uv,2));return g;
}
// The landing beside a flight of n steps: x -1.12..1.12 and z -.5..+.5 are
// stretched to its size, y to the riser of that flight. `cheekChart` is the
// stone chart of the flights (buildEntryStairTierGeo), so the courses of the
// landing run on into the cheek beside it. The top is laid in slabs.
export function landingGeometry(n,deep=3){
  const X=1.12,Z=.5,bottom=-n*.185-deep,P=[],N=[],C=[],U=[];
  const quad=(pts,normal,chart)=>{for(const i of [0,1,2,0,2,3]){const p=pts[i];P.push(...p);N.push(...normal);const c=chart(p);C.push(...c);U.push(c[0],p[1])}};
  const over=.012,lip=-.115,slope=.70711;
  // Three sides, unrolled from the left corner at the wall round to the right one.
  const around=([x,,z])=>x<-X+.001&&z<Z?[-X,z-Z,1]:x>X-.001&&z<Z?[X,Z-z,1]:[x,0,1];
  const ring=(y0,y1,o0,o1)=>{
    const q=(x,z,o)=>[x+Math.sign(x)*o,z>0?z+o:z];
    for(const [a,b,m] of [[[-X,-Z],[-X,Z],[-1,0,0]],[[-X,Z],[X,Z],[0,0,1]],[[X,Z],[X,-Z],[1,0,0]]]){
      const A=q(...a,o0),B=q(...b,o0),D=q(...a,o1),E=q(...b,o1);
      const chart=m[0]?p=>[m[0]*X,m[0]>0?Z-p[2]:p[2]-Z,1]:p=>[p[0],0,1],up=o0>o1?slope:0,flat=up?slope:1;
      quad([[A[0],y0,A[1]],[B[0],y0,B[1]],[E[0],y1,E[1]],[D[0],y1,D[1]]],[m[0]*flat,up,m[2]*flat],chart);
    }
  };
  ring(bottom,lip,0,0);ring(lip,-.014,over,over);ring(-.014,0,over,over-.012);
  // The shadow under the slab.
  quad([[-X-over,lip,Z],[X+over,lip,Z],[X+over,lip,Z+over],[-X-over,lip,Z+over]],[0,-1,0],p=>[p[0],0,1]);
  // Two or three slabs with worn arrises. One is a hair lower than the next.
  const cuts=n%2?[-X-over+.012,-.41,.36,X+over-.012]:[-X-over+.012,.13,X+over-.012],z0=-Z,z1=Z+over-.012,tread=p=>[Math.max(0,Z-p[2]),0,-1];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1]+(i>1?.009:0),b=cuts[i]-(i<cuts.length-1?.009:0);
    quad([[a,0,z1],[b,0,z1],[b,0,z0],[a,0,z0]],[0,1,0],tread);
    if(i<cuts.length-1){
      const c=cuts[i];
      quad([[b,0,z1],[c,-.013,z1],[c,-.013,z0],[b,0,z0]],[slope,slope,0],tread);
      quad([[c,-.013,z1],[c+.009,0,z1],[c+.009,0,z0],[c,-.013,z0]],[-slope,slope,0],tread);
    }
  }
  const g=new BufferGeometry();
  for(const [k,a,s] of [['position',P,3],['normal',N,3],['uv',U,2],['cheekChart',C,3]])g.setAttribute(k,new Float32BufferAttribute(a,s));
  return g;
}
/** Stone landings in the finish of the flights; timber galleries and boarded doors, merged by quarter of the city. */
export function buildDoorSteps({pads,galleries,boards=[]},stone,far,finish=m=>m){
  const root=new Group();root.name='Door steps';
  const tiers=new Map(),at=new Object3D();
  for(const p of pads){const k=p.n??Math.max(1,Math.round(p.h/.185));if(!tiers.has(k))tiers.set(k,[]);tiers.get(k).push(p)}
  for(const [n,list] of tiers){
    const mesh=new InstancedMesh(landingGeometry(n),stone,list.length);
    mesh.name='neighborhoods:door-landings:'+n+'step';
    list.forEach((p,i)=>{at.position.set(p.x,p.y,p.z);at.rotation.set(0,p.yaw,0);at.scale.set(p.w/2.24,p.scaleY??1,p.d);at.updateMatrix();mesh.setMatrixAt(i,at.matrix)});
    declareRole(mesh,{cull:'standing'});
    Object.assign(mesh.userData,{walkable:true,walkableNosing:true,streetDetailMaxDist:far});
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(finish(mesh));
  }
  const tiles=new Map(),tile=(x,z)=>{const k=Math.floor(x/210)+','+Math.floor(z/210);if(!tiles.has(k))tiles.set(k,new MeshBuilder());return tiles.get(k)};
  const tone=[0,0,0,0];
  for(const {x,y,z,yaw,width,side,run,fall} of galleries){
    const m=tile(x,z),w=width+.5,d=.92,t=.055;
    m.push().translate(x,y,z).rotateY(yaw);
    for(const u of [-w/2+.12,0,w/2-.12])boxC(m,u,-.13,d/2-.12,.10,.13,d+.22,.008,tone);
    for(let i=0,n=6;i<n;i++)boxC(m,0,-.045,d*(i+.5)/n,w,.038,d/n-.012,0,tone);
    for(const s of [-1,1]){
      const u=s*(w/2-.05);
      boxC(m,u,.45,d-.05,.075,.98,.075,.008,tone);
      // The stair leaves at one end; the other is railed.
      if(s!==side){boxC(m,u,.45,.06,.075,.98,.075,.008,tone);for(const h of [.48,.91])boxC(m,u,h,d/2,t,t,d-.1,0,tone)}
      // A raking strut from the foot on the wall up to the end of the joist.
      const H=.78,D=d-.22,L=Math.hypot(H,D);
      m.push().translate(s*(w/2-.12),-.19-H/2,.02+D/2).rotateX(-Math.atan2(H,D));boxC(m,0,0,0,.08,.08,L,.008,tone);m.pop();
    }
    boxC(m,0,.45,d-.05,.065,.94,.065,0,tone);
    for(const h of [.48,.91])boxC(m,0,h,d-.05,w-.06,t,t,0,tone);
    // The stair: two strings, planks let into them, a rail on the open side.
    const slope=Math.atan2(fall,run),len=Math.hypot(fall,run),sx=side*(w/2+run/2),n=Math.max(5,Math.round(fall/.225));
    for(const v of [.13,.79]){m.push().translate(sx,-fall/2-.05,v).rotateZ(-side*slope);boxC(m,0,0,0,len+.12,.19,.05,.006,tone);m.pop()}
    for(let i=1;i<n;i++)boxC(m,side*(w/2+run*i/n),-fall*i/n,.46,.20,.036,.62,0,tone);
    m.push().translate(sx,-fall/2+.84,.79).rotateZ(-side*slope);boxC(m,0,0,0,len,.055,.055,0,tone);m.pop();
    for(const q of [.5,.97])boxC(m,side*(w/2+run*q),-fall*q+.40,.79,.06,.92,.06,0,tone);
    m.pop();
  }
  // A leaf that leads nowhere: its lower half closed with boards under a sill,
  // so the shuttered upper half is a window.
  for(const {x,y,z,yaw,width} of boards){
    const m=tile(x,z),w=width,h=.98;
    m.push().translate(x,y,z).rotateY(yaw);
    for(let i=0;i<4;i++)boxC(m,0,h*(i+.5)/4,.055+(i%2)*.004,w,h/4-.008,.034,0,tone);
    for(const u of [-w/2+.10,w/2-.10])boxC(m,u,h/2,.088,.085,h-.03,.03,0,tone);
    boxC(m,0,h+.025,.075,w+.14,.05,.17,.008,tone);
    m.pop();
  }
  const timber=declareWare(new MeshStandardNodeMaterial({name:'service-timber',color:0x825639,roughness:.88}),'timber');
  for(const [key,builder] of tiles){
    const mesh=new Mesh(metreUV(builder.geometry()),timber);
    mesh.name='neighborhoods:door-timber:'+key;
    declareRole(mesh,{cull:'standing'});
    mesh.userData.streetDetailMaxDist=far;
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    root.add(mesh);
  }
  return root;
}
