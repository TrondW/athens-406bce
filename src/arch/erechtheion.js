// Classical west front, looking from the Pandroseion. Shear, Hesperia,
// p. 414 and Perseus aa_44. The spacing and dimensions of the supports are
// independent of the reconstructed grille pattern. The room behind it is in
// erechtheion-west-room.js.
import {declareRole} from '../core/roles.js';
import { Group, Mesh, InstancedMesh, Matrix4, BufferGeometry, Float32BufferAttribute } from 'three';
import { MeshBuilder, box, boxC, ellipsoid, lathe, tube } from './geom.js';
import {Ashlar} from './ashlar.js';
import { columnGeometry } from './orders.js';
import { mulberry32 } from '../core/rng.js';

import {baseSpread,erechtheionPlan,maidenHeight} from './erechtheion-plan.js';
import {courses,northFace} from './erechtheion-terrace.js';
import {westRoom} from './erechtheion-west-room.js';
import {northCeiling} from './erechtheion-porches.js';
import {openBlock} from './coffers.js';
import {bracket,doorBracket,doorway,markedRock} from './erechtheion-door.js';
export {maidenHeight,erechtheionPlan} from './erechtheion-plan.js';

export const westOrder = Object.freeze({
  height:5.61, diameter:.62, pitch:1.97, engaged:2,
});

/** The west front: a wall from the court up to a ledge, on it four half columns between antae with a parapet and a
 *  grille, and the room behind. z = 0 is the outer face of the parapet; west is negative Z. */
export function erechtheionWest(width, height, {marble, bronze, laid=marble, wood=marble, water=marble, clay=marble}, plan=erechtheionPlan()) {
  const g = new Group();
  g.name = 'erechtheion:west';
  const { height:h, diameter, pitch, engaged } = westOrder;
  const floor = height - h, sill = floor + engaged, w = width / 2;
  const {west:r,cella,north:n}=plan,d=r.door,south=-w-.25,north=n.wall-.62;
  const wall = new MeshBuilder(), grille = new MeshBuilder();

  // Half columns, antae and parapet stand on one ledge that runs the whole width. The wall under it goes down to
  // the court and is thicker by the projection of the bases. A plain low door leads through it.
  const face=new Ashlar();
  face.wall(2,-1,-r.ledge,south,north,courses(r.floor,floor-.20,.48),{length:1.3,openings:[{a:d.x-d.half,b:d.x+d.half,sill:r.floor,head:r.floor+d.h}]});
  face.wall(0,-1,south,-r.ledge,.60,courses(r.floor,floor-.20,.48),{length:1.3});
  face.wall(2,1,.60,south,-w+.02,courses(r.floor,floor-.20,.48),{length:1.3});
  for(const [out,y0,y1,b] of [[.03,floor-.20,floor-.13,.012],[.065,floor-.13,floor-.05,.018],[.05,floor-.05,floor,.006]])
    box(wall,[south-out,y0,-r.ledge-out],[n.wall-.3,y1,.60],b);
  // Threshold, and a frame that hardly stands out.
  box(wall,[d.x-d.half-.02,r.floor-.12,-r.ledge-.05],[d.x+d.half+.02,r.floor+.012,-.1],.004);
  // Its lintel lies on the jambs, and behind it begins the lining of the opening (erechtheion-west-room.js): no two faces share a plane.
  for(const s of [-1,1])box(wall,[d.x+(s>0?d.half-.05:-d.half-.13),r.floor,-r.ledge-.022],[d.x+(s>0?d.half+.13:-d.half+.05),r.floor+d.h-.05,-r.ledge+.1],.004);
  box(wall,[d.x-d.half-.13,r.floor+d.h-.05,-r.ledge-.022],[d.x+d.half+.13,r.floor+d.h+.15,-r.ledge+.1],.004);
  for (let i=0; i<3; ++i) {
    const y = floor + i*(engaged-.10)/3;
    box(wall, [-w,y,0], [w,y+(engaged-.10)/3,.55], .003);
  }
  box(wall, [-w,sill-.10,-.041], [w,sill,.61], .006);
  const xs = Array.from({length:4}, (_,i) => (i-1.5)*pitch);
  const {geometry} = columnGeometry({order:'ionic',height:h,diameter,detail:.3,head:.15});
  const columns = new InstancedMesh(geometry,marble,xs.length);
  columns.name = 'erechtheion:west-ionic-columns';
  declareRole(columns,{cull:'standing'});
  columns.castShadow = columns.receiveShadow = true;
  xs.forEach((x,i) => columns.setMatrixAt(i,new Matrix4().makeTranslation(x,floor,0)));
  g.add(columns);
  // Antae: the ends of the long walls behind the openings.
  for (const s of [-1,1]) {
    const x=s*(w-.22);
    box(wall, [x-.22,floor-.02,.02], [x+.22,height,r.back-cella.back+.02], .002);
  }

  // Four columns in antis create five openings. Flat narrow bars set
  // behind the axes leave the rounded shaft and capital profiles visible.
  const limits = [-w+.45,...xs,w-.45];
  for (let i=0; i<5; ++i) {
    const x0 = limits[i] + (i ? .217 : 0);
    const x1 = limits[i+1] - (i<4 ? .217 : 0);
    const n = Math.round((x1-x0)/.195);
    for (let j=1; j<n; ++j) {
      const x = x0 + j*(x1-x0)/n;
      box(grille, [x-.012,sill,.091], [x+.012,height,.128]);
    }
    for (const y of [sill+.034, sill+.32*(h-engaged), sill+.68*(h-engaged), height-.045]) {
      box(grille, [x0-.015,y-.022,.057], [x1+.015,y+.022,.1]);
    }
  }
  for (const [builder,mat,name] of [[wall,marble,'parapet'],[grille,bronze,'grille'],[face,laid,'basement']]) {
    const mesh = new Mesh(builder.geometry(),mat);
    mesh.name = 'erechtheion:west-'+name;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  const room=westRoom(plan,doorway,{laid,marble,wood,bronze,water,clay});
  room.position.z=-cella.back;
  g.add(room);
  return g;
}


// A capital is never nearer to the eye than four metres and a half, so its curves stay
// within half a pixel (two millimetres and a half) with a quarter of the detail.
const columnViews={near:{detail:.85,head:.25,rich:true,neck:.40},mid:{detail:.3,head:.08,rich:true,neck:.40},far:{detail:.02}};

/**
 * Ionic columns of a porch from plan rows [x,z,diameter,turn,corner]. view: 'near' for one who may lay a
 * hand on the base, 'mid' from the next porch, both with the double channels and fluted cushions; 'far' plain.
 */
export function porchColumns(side,rows,floor,height,marble,view='near'){
  const g=new Group(),kinds=new Map();
  for(const row of rows){const k=row[2]+(row[4]?'c':'');kinds.set(k,[...kinds.get(k)??[],row]);}
  for(const list of kinds.values()){
    const [,,diameter,,corner]=list[0];
    const {geometry}=columnGeometry({order:'ionic',height,diameter,corner,banded:true,spread:baseSpread[side],
      ...columnViews[view],reeds:view==='near'&&side==='east'?6:0});
    const mesh=new InstancedMesh(geometry,marble,list.length);
    list.forEach(([x,z,,turn],i)=>mesh.setMatrixAt(i,new Matrix4().makeRotationY(turn).setPosition(x,floor,z)));
    mesh.name='erechtheion:'+side+'-column'+(view==='near'?'':'-'+view);
    declareRole(mesh,{cull:'standing'});
    mesh.castShadow=mesh.receiveShadow=true;
    g.add(mesh);
  }
  return g;
}

// Follow the changing slope of the basket. A free-standing oval on
// this taper projects past the marble at its lower end. Sink the rim
// of each carving into the same profile used to turn the capital.
function basketRelief(m,profile,angle,height,w,h,depth,rings){
  const count=8;
  let last;
  for(const radius of rings){
    const ring=[];
    const front=Math.sqrt(1-radius*radius);
    for(let i=0;i<(radius?count:1);i++){
      const u=radius*Math.cos(i*Math.PI*2/count),v=radius*Math.sin(i*Math.PI*2/count);
      const y=height+h*v;
      const j=profile.findIndex(([,top])=>top>=y);
      const [r0,y0]=profile[j-1],[r1,y1]=profile[j];
      const slope=(r1-r0)/(y1-y0),base=r0+(y-y0)*slope;
      const a=angle+w*u/base,s=Math.sin(a),c=Math.cos(a);
      const r=base+depth*front-.0025;
      const tangent=depth*u/w;
      ring.push(m.v(s*r,y,c*r,s*front+c*tangent,depth*v/h-slope*front,c*front-s*tangent));
    }
    if(last)for(let i=0;i<count;i++){
      const j=(i+1)%count;
      if(last.length===1)m.t(last[0],ring[i],ring[j]);
      else m.q(last[i],ring[i],ring[j],last[j]);
    }
    last=ring;
  }
}

export function maidenCapitals(south,marble){
  const m=new MeshBuilder();
  const profile=[[.132,-.012],[.177,.002],[.198,.019],[.196,.035],
    [.193,.045],[.201,.055],[.222,.077],[.234,.115],[.248,.139],
    [.26,.143],[.26,.158],[.247,.164]];
  for(const [x,z] of south.supports){
    m.push().translate(x,south.top+maidenHeight,z);
    lathe(m,profile,36,{capBottom:true});
    for(let i=0;i<18;i++){
      basketRelief(m,profile,Math.PI*i/9,.104,.031,.034,.022,[0,.54,.87,1]);
      basketRelief(m,profile,Math.PI*(i+.5)/9,.042,.023,.011,.013,[0,.73,1]);
    }
    boxC(m,0,(south.capital+.164)/2,0,.56,south.capital-.164,.56,.006);
    m.pop();
  }
  const capitals=new Mesh(m.geometry(),marble);
  capitals.name='erechtheion:caryatid-capitals';
  capitals.castShadow=capitals.receiveShadow=true;
  return capitals;
}

// Only the outward side of this continuous moulding is exposed. Return
// its edges into the podium on all three elevations. The bead profile
// and rhythm are estimates.
export function maidenMoulding({x,z,w,d}){
  const m=new MeshBuilder();
  // One bead a little longer than thick, then two thin reels.
  const profile=[[-.5,.007],[-.455,.020],[-.41,.020],[-.365,.007],[-.29,.0165],[-.16,.0225],
    [0,.024],[.16,.0225],[.29,.0165],[.365,.007],[.41,.020],[.455,.020],[.5,.007]];
  function line(length){
    const count=Math.round(length/.088),step=length/count;
    const arc=4;
    let before;
    for(let i=0;i<count;i++)for(const [j,[t,radius]] of profile.entries()){
      if(i&&t===-.5)continue;
      const u=(i+.5+t)*step-length/2,row=[];
      const r=Math.abs(u)>length/2-.001 ? .003 : radius;
      const prev=profile[j-1],next=profile[j+1];
      const slope=prev&&next?(next[1]-prev[1])/((next[0]-prev[0])*step):0;
      for(let k=0;k<=arc;k++){
        const a=Math.PI*(k/arc-.5),s=Math.sin(a),c=Math.cos(a);
        row.push(m.v(u,r*s,r*c-.004,-slope,s,c,[1-r/.024,0,0,0]));
      }
      if(before)for(let k=0;k<arc;k++)m.q(before[k],row[k],row[k+1],before[k+1]);
      before=row;
    }
  }
  m.push().translate(x-w/2-.02,2.09,z).rotateY(-Math.PI/2);
  line(d);
  m.pop();
  for(const s of [-1,1]){
    m.push().translate(x,2.09,z+s*(d/2+.02)).rotateY(s>0?0:Math.PI);
    line(w);
    m.pop();
  }
  return m.geometry();
}

function carved(builder,material,part,walkable=false){
  const mesh=new Mesh(builder.geometry(),material);
  mesh.name='erechtheion:'+part;
  mesh.castShadow=mesh.receiveShadow=true;
  if(walkable)Object.assign(mesh.userData,{walkable:true,walkableMaxLift:7,noMerge:true});
  return mesh;
}

// The west enclosure and the garden curb are scenic reconstructions.
// Keep the measured lower porch datum and the existing 2.65 m clear route.
export function pandroseionGate(z,marble){
  const m=new MeshBuilder();
  m.translate(0,0,z);
  for(const side of [-1,1]){
    m.push().scale(side,1,1);
    // Alternate the cross joints. The recessed core keeps light from
    // leaking through the joints when seen from the olive.
    box(m,[1.78,.06,-.224],[5.48,2.0,.224]);
    const course=(a,b,y,h,d,bvl)=>box(m,[a,y,-d],[b,y+h,d],bvl);
    course(1.85,5.62,.05,.255,.285,.009);
    course(1.85,5.61,.305,.085,.266,.006);
    for(let i=0;i<4;i++){
      const y=.39+.4*i;
      let x=1.875;
      while(x<5.59){
        const stop=Math.min(5.6,x+(i%2&&x===1.875 ? .62 : 1.24));
        course(x,stop,y,.399,.24,.005);
        x=stop;
      }
    }
    course(1.875,5.655,1.99,.056,.288,.005);
    for(let i=0;i<3;i++)course(1.875+i*1.27,3.145+i*1.27,2.046,.124,.34,.007);
    // Jamb, two narrow fasciae and projecting abacus. There is no
    // threshold lip across the walkable opening.
    course(1.325,1.959,.04,.275,.417,.013);
    course(1.325,1.91,.315,.085,.372,.008);
    course(1.325,1.875,.4,2.174,.35,.007);
    for(const face of [-1,1]){
      m.push().scale(1,1,face);
      box(m,[1.354,.396,.346],[1.487,2.575,.369],.004);
      box(m,[1.487,.396,.346],[1.531,2.575,.385],.004);
      m.pop();
    }
    course(1.325,1.901,2.574,.052,.38,.005);
    course(1.325,1.924,2.626,.052,.408,.009);
    course(1.325,1.954,2.678,.082,.43,.006);
    m.pop();
  }
  boxC(m,0,2.831,0,3.93,.142,.795,.007);
  boxC(m,0,2.965,0,3.99,.126,.837,.007);
  boxC(m,0,3.051,0,4.05,.046,.885,.006);
  boxC(m,0,3.107,0,4.1,.066,.946,.009);
  return carved(m,marble,'olive-gate');
}

// Interpretive flagging. The approach and the court share a landing and
// a single draw. Roll the edge normals inwards over the last centimetre
// of stone, keeping the full surface level under the walking capsule.
export function pandroseionPaving({court,cella},rise,marble){
  const m=new MeshBuilder(),rnd=mulberry32(406312);
  const start=court.gate-.2,end=cella.back-.40,top=.16;
  const [ox,oz]=court.olive;
  function slab(x0,x1,z0,z1,y){
    const light=.912+.128*rnd(),warm=.05*rnd(),joint=.007+.005*rnd();
    const corners=[[x0,z1,-1,1],[x1,z1,1,1],[x1,z0,1,-1],[x0,z0,-1,-1]];
    const outer=[],inner=[];
    for(const [x,z,dx,dz] of corners){
      const gap=Math.min(Math.hypot(x-ox,z-oz)-1.905,end-z,
        Math.hypot(Math.max(0,1.325-Math.abs(x)),z-court.gate));
      const contact=1-.28*Math.exp(-Math.max(0,gap)*3.2);
      const tone=light*contact*(.97+.06*rnd());
      const cut=joint*(.8+.46*rnd());
      outer.push(m.v(x,y,z,.27*dx,.924,.27*dz,[0,0,warm,tone*.44]));
      inner.push(m.v(x-cut*dx,y,z-cut*dz,0,1,0,[0,0,warm,tone]));
    }
    m.q(...inner);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      m.q(outer[j],outer[k],inner[k],inner[j]);
    }
  }
  function course(left,right,a,b,y,n,shift){
    const pitch=(right-left)/n;
    let x=left;
    for(let i=1;i<=n+shift;i++){
      const next=i>=n+shift?right:left+pitch*(i-shift*.5+.07*(rnd()-.5));
      slab(x,next,a,b,y);
      x=next;
    }
  }
  // Retain the original landing footprint and every rise. Close only
  // the exposed ends and sides so no inner faces overlap at the nosing.
  box(m,[-5.55,-.08,start],[5.12,top,end],0,[0,0,0,.7],{top:false});
  const rows=Math.round((end-start)/1.12),depth=(end-start)/rows;
  for(let j=0;j<rows;j++)course(-5.55,5.12,start+j*depth,start+(j+1)*depth,top,7,j%2);
  const count=Math.max(1,Math.ceil(rise/.19)),going=.40;
  for(let i=0;i<count;i++){
    const y=top-rise*i/count,z=start-i*going;
    box(m,[-1.875,y-5,z-going],[1.875,y,z],0,[0,0,0,.79],{top:false,pz:false,bottom:false});
    course(-1.875,1.875,z-going,z,y,3,i%2);
  }
  const g=m.geometry(),{aux,position}=g.attributes;
  const colors=[],uv=[];
  for(let i=0;i<position.count;i++){
    const v=aux.getW(i),w=aux.getZ(i);
    colors.push(v,v*(.995-w*.56),v*(.986-w));
    uv.push(.5*position.getX(i),.5*position.getZ(i));
  }
  g.deleteAttribute('aux');
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const mesh=new Mesh(g,marble);
  mesh.name='Pandroseion:paving';
  mesh.receiveShadow=true;
  Object.assign(mesh.userData,{walkable:true,noMerge:true,castShadow:false});
  return mesh;
}

export function oliveCurb(x,z,marble){
  const m=new MeshBuilder();
  m.translate(x,0,z);
  // The soil surface is at .4825. Raise the rim above it to retain
  // the bed. A recessed inner ring catches the open radial joints.
  lathe(m,[[1.893,.02],[1.893,.234],[1.813,.241],[1.807,.48],
    [1.553,.48],[1.553,.02]],96);
  const sharp=(r,h)=>[r,h,0,0,true];
  const coping=[sharp(1.905,.19),sharp(1.905,.237),sharp(1.899,.244),
    sharp(1.851,.244),sharp(1.831,.408),sharp(1.857,.42),sharp(1.857,.49),
    sharp(1.849,.498),sharp(1.56,.498),sharp(1.55,.491),sharp(1.55,.42)];
  const step=2*Math.PI/16;
  for(let i=0;i<16;i++)lathe(m,coping,6,{a0:i*step+.002,a1:(i+1)*step-.002});
  return carved(m,marble,'olive-curb');
}

// The leaf and bronze hardware are conjectural. Recessed rosettes on the
// marble jambs follow the surviving surround, without the later inner frame.
export function northPortal(plan,stone,wood,bronze,wall=stone){
  const {north:n}=plan;
  const frame=new MeshBuilder(),doors=new MeshBuilder(),metal=new MeshBuilder();
  const {h,half}=doorway;
  boxC(frame,0,.055,.205,3.31,.11,.58,.009);
  for(const sign of [-1,1]){
    // The two leaves stand open into the room behind.
    for(const m of [doors,metal])m.push().translate(sign*half,.02,-.68).rotateY(-sign*1.60).translate(-sign*half,0,-.075);
    boxC(frame,sign*(half+.19),h/2,.165,.38,h,.35,.009);
    for(const u of [.021,.078,.31,.373]){
      boxC(frame,sign*(half+u),h/2,.346,.029,h,.04,.006);
    }
    doorBracket(frame,sign*bracket.x,h+.33,0);
    // Narrow seams between the vertically set boards. Straps terminate
    // before the astragal so the two exposed faces never coincide.
    for(let i=0;i<6;i++){
      boxC(doors,sign*(i+.5)*half/6,h/2,.075,half/6-.004,h,.16,.005);
    }
    for(const y of [.36,1.78,3.13,h-.28]){
      boxC(doors,sign*half/2,y,.173,half-.025,.188,.062,.007);
      boxC(metal,sign*half/2,y,.211,half-.12,.068,.027,.003);
      for(let j=0;j<6;j++){
        metal.push().translate(sign*(.118+j*(half-.236)/5),y,.224);
        ellipsoid(metal,.022,.022,.014,12,6);
        metal.pop();
      }
    }
    const x=sign*.24;
    metal.push().translate(x,1.44,.161);
    ellipsoid(metal,.077,.077,.039,12,6);
    boxC(metal,0,0,.064,.045,.045,.092,.009);
    tube(metal,(t,p)=>{
      p[0]=.083*Math.sin(2*Math.PI*t);
      p[1]=.083*(Math.cos(2*Math.PI*t)-1);
      p[2]=.081;
    },.013,24,7);
    metal.pop();
    for(const m of [doors,metal])m.pop();
  }
  boxC(frame,0,h+.165,.165,3.38,.33,.35,.01);
  // The cornice rests on the two brackets.
  for(const [w,offset,height,d] of [[3.70,.375,.09,.445],[3.74,.47,.1,.49],[3.78,.593,.146,.645]]){
    boxC(frame,0,h+offset,d/2,w,height,d,.007);
  }
  const g=new Group();
  g.position.set(n.wall+.041,n.floor,n.z);
  g.rotation.y=Math.PI/2;
  g.add(carved(frame,stone,'north-surround'),carved(doors,wood,'north-doors'),
    carved(metal,bronze,'north-fittings'));
  const result=new Group();
  result.add(g,carved(northFace(plan,doorway),wall,'north-ashlar'));
  return result;
}

// Remove a rectangular shaft from the triangles of one porch layer.
// Pass the still-inside polygon to the next edge. The outside fragments
// are disjoint and retain the source UVs, normals and material.
function cutShaft(mesh,x,z,half){
  const source=mesh.geometry;
  if(!source.boundingBox)source.computeBoundingBox();
  const {min,max}=source.boundingBox;
  if(min.x>=x+half||max.x<=x-half||min.z>=z+half||max.z<=z-half)return;
  const attrs=Object.entries(source.attributes);
  const output=attrs.map(()=>[]);
  const p=attrs.findIndex(([name])=>name==='position');
  const vertex=i=>attrs.map(([,a])=>Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize)));
  const mix=(a,b,t)=>a.map((v,i)=>v.map((n,j)=>n+(b[i][j]-n)*t));
  const emit=poly=>{
    for(let i=2;i<poly.length;i++)for(const v of [poly[0],poly[i-1],poly[i]]){
      v.forEach((a,j)=>output[j].push(...a));
    }
  };
  const planes=[[0,x-half,1],[0,x+half,-1],[2,z-half,1],[2,z+half,-1]];
  const n=source.index?.count??source.attributes.position.count;
  for(let i=0;i<n;i+=3){
    let poly=[i,i+1,i+2].map(k=>vertex(source.index?source.index.getX(k):k));
    for(const [axis,value,sign] of planes){
      if(poly.length<3)break;
      const inside=[],outside=[];
      let a=poly.at(-1),u=(a[p][axis]-value)*sign;
      for(const b of poly){
        const v=(b[p][axis]-value)*sign;
        if(u*v<0){
          const edge=mix(a,b,u/(u-v));
          inside.push(edge);
          outside.push(edge);
        }
        if(v>=0)inside.push(b);
        if(v<=0)outside.push(b);
        a=b;u=v;
      }
      emit(outside);
      poly=inside;
    }
  }
  const geo=new BufferGeometry();
  attrs.forEach(([name,a],i)=>geo.setAttribute(name,new Float32BufferAttribute(output[i],a.itemSize)));
  mesh.geometry=geo;
  source.dispose();
}

// The well head and grate are conjectural. The pit ends on the living rock with
// the marks of the trident, without modelling an underground route.
export function openNorthPorch(n,steps,roof,stone,bronze,living,footing){
  const {x,z,roofHalf:r,floorHalf:a,rim}=n.well;
  const u=x-n.x,v=z-n.z;
  cutShaft(steps,u,v,a);
  // The ridge runs along the north axis. Its local X points west.
  for(const mesh of roof.children)if(mesh.isMesh)cutShaft(mesh,-v,u,r+.047);

  const frame=new MeshBuilder(),curb=new MeshBuilder(),bars=new MeshBuilder(),pit=new MeshBuilder();
  const ring=(builder,x0,z0,x1,z1,inner,y0,y1,b)=>{
    for(const side of [-1,1]){
      const lo=side<0?x0:inner,hi=side<0?-inner:x1;
      box(builder,[lo,y0,z0],[hi,y1,z1],b);
      box(builder,[-inner,y0,side<0?z0:inner],[inner,y1,side<0?-inner:z1],b);
    }
  };
  const y=n.height;
  const top=y+1.68+1.25*(1-(v-r-.1)/(n.d/2+.42))+.085;
  // Two coffers of the ceiling were never laid. A plain slab above the gap
  // carries the casing, which runs on through the roof.
  const slab=y+northCeiling.coffers+openBlock;
  ring(frame,-1,-.70,1,.70,r,slab-.004,slab+.10,.004);
  ring(frame,-r-.068,-r-.068,r+.068,r+.068,r,slab+.09,top,.003);
  ring(frame,-r-.092,-r-.092,r+.092,r+.092,r-.006,top,top+.052,.005);
  ring(curb,-rim,-rim,rim,rim,a,-.119,.084,.005);
  ring(curb,-rim+.021,-rim+.021,rim-.021,rim-.021,a,.084,.39,.004);
  ring(curb,-rim,-rim,rim,rim,a-.012,.39,.46,.006);
  const rock=new Mesh(markedRock(pit,a,-.52),living);
  rock.name='erechtheion:north-recess';
  rock.receiveShadow=true;
  for(let i=-3;i<=3;i++)boxC(bars,i*.155,.076,0,.017,.030,2*a,.003);
  for(const dz of [-.30,.30])boxC(bars,0,.049,dz,2*a,.022,.026,.003);
  const g=new Group();
  g.position.set(x,n.floor,z);
  g.add(carved(frame,stone,'north-shaft'),carved(curb,stone,'north-wellhead'),
    carved(bars,bronze,'north-grate'),carved(pit,footing,'north-pit'),rock);
  return g;
}
