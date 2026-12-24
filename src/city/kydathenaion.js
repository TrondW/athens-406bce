// Household textile work by the eastern lane. The c. 460 BCE Attic
// pyxis in the Met (06.1117a, b, collection 247535) shows a spindle over a
// kalathos. This address and the airing rail are interpretive.
import {BufferGeometry,Group,Mesh,MeshStandardMaterial,DoubleSide,Float32BufferAttribute,CatmullRomCurve3,Vector3} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {MeshBuilder,boxC,surface,tube,lathe} from '../arch/geom.js';
import {plainWeave,wovenMaterial} from '../arch/woven-cloth.js';
import {marketBread,produceBasket,harvest,basketFill} from './market-wares.js';
import {addDoorsteps} from './threshold-crafts.js';
import {turningLanding} from './hillside-terraces.js';
import {declareRole} from '../core/roles.js';

// Survey point on the 12-step rear flight after it turns along the lane.
// The doorway lies 35 cm along the flight and the wall is to its left.
export const textileLanding={
  x:247.96682589077844,y:83.3211411760866,z:-332.53234348705166,
  rotY:1.0658971376485258,scaleX:.8829787234042553,scaleY:.8683491852307305,
};

const railZ=.267,railY=-.094;

const hemBands=[[.926,.936],[.949,.977]];
function hanging(cloth,border,x,width,length,seed,radius=.033,bands=hemBands){
  const coord=(u,v,p,relief=0)=>{
    const front=v>.48,back=v<.37;
    const t=front?(v-.48)/.52:back?1-v/.37:0;
    const bend=back?0:front?Math.PI:(v-.37)*Math.PI/.11;
    const phase=u*(24+4*Math.sin(seed))+seed+.53*t;
    const fold=.026*Math.sin(phase)+.017*Math.sin(phase*1.78+seed)+.011*Math.cos(phase*2.62+t);
    // Carry the same weave around the rail. The back edge sits against
    // the wall and the front edge falls in progressively deeper folds.
    p[0]=x+u*width+t*(.022*Math.cos(2*u+seed)+.004*Math.sin(4*t));
    p[1]=railY+radius*Math.sin(bend)-length*(front?1:.63)*t+
      (.014*Math.sin(phase)+.012*Math.cos(u*8+seed)+.088*(u-.5)*Math.cos(seed*2.31))*t*t;
    p[2]=railZ-radius*Math.cos(bend)+fold*t*.825+(front ? .028*t : 0)+relief;
  };
  const vs=[];
  for(let i=0;i<=10;i++)vs.push(i*.037);
  for(let i=1;i<=10;i++)vs.push(.37+.011*i);
  for(let i=1;i<=22;i++)vs.push(.48+.52*i/22);
  surface(cloth,coord,40,vs.length-1,{vs,flip:true,aux:(u,v)=>[u*width,v*length*1.77,0,0]});
  for(const [v0,v1] of bands){
    surface(border,(u,v,p)=>coord(u,v0+(v1-v0)*v,p,.0025),40,2,
      {flip:true,aux:(u,v)=>[u*width,v*(v1-v0)*length,0,0]});
  }
  for(let i=0;i<26;i++){
    const u=(i+.45)/26;
    const a=[0,0,0];
    coord(u,1,a);
    tube(cloth,(t,p)=>{
      p[0]=a[0]+.007*Math.sin(t*3.8+i);
      p[1]=a[1]-t*(.034+.008*Math.cos(i*2.67));
      p[2]=a[2]+.005*Math.cos(t*4+i);
    },.0027,3,4);
  }
}

function fixture(m){
  tube(m,(t,p)=>{
    p[0]=1.199+3.14*t;p[1]=railY;p[2]=railZ;
  },.033,4,10);
  for(const x of [1.305,2.865,4.217]){
    boxC(m,x,railY-.081,.178,.084,.106,.354,.007);
    boxC(m,x,railY-.105,.073,.122,.269,.068,.008);
    boxC(m,x,railY-.022,.331,.071,.095,.048,.005);
  }
}

export function kydathenaionTextiles(){
  const group=new Group(),a=textileLanding;
  group.name='Kydathenaion household';
  group.position.set(a.x,a.y,a.z);
  group.rotation.y=a.rotY;
  const wool=new MeshBuilder(),linen=new MeshBuilder(),wood=new MeshBuilder(),weave=plainWeave();
  for(const m of [wool,linen,wood])m.push().translate(-.73,0,.35).rotateY(Math.PI/2);
  fixture(wood);
  hanging(wool,linen,1.50,1.208,1.304,.86);
  hanging(linen,wool,3.021,.944,.947,2.66);
  for(const m of [wool,linen,wood])m.pop();
  function attach(mb,name,color,cloth){
    const g=mb.geometry();
    const mat=cloth?wovenMaterial(g,color,weave):new MeshStandardMaterial({color,roughness:.91,side:DoubleSide});
    const mesh=new Mesh(g,mat);
    mesh.name='Kydathenaion:'+name;
    if(name==='timber-rail')declareRole(mesh,{front:'opening'});
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=64;
    group.add(mesh);
  }
  attach(wood,'timber-rail',0x714d34,false);
  attach(wool,'madder-cloth',0xa54832,true);
  attach(linen,'linen',0xe9d2a2,true);
  // Rest the spinning basket directly on the eighth tread. The 1.1 m
  // central walking route and the outer stone cheek both stay clear.
  const {landing,tread}=turningLanding(12);
  addDoorsteps(group,[{kind:'wool',x:.687,y:-8*.185*a.scaleY,
    z:landing+7.5*tread,rotY:.14,scale:1.04,tint:.96}]);
  group.children.at(-1).name='Kydathenaion:wicker-kalathos';
  return group;
}

// The household on the stepped landing airs dyed thread opposite
// the gate to its courtyard. All local coordinates are measured from
// the centre of the timber cross rail.
export const airingSite={x:254.1,z:-340.15,rotY:-.995};
export const airingTable={x:.75,z:.785,w:1.85,d:.781,y:.487};
const beam=1.614;

export function airingYard(soil,cedar){
  const g=new Group(),a=airingSite,h=soil(a.x,a.z),table=airingTable;
  g.name='Kydathenaion airing yard';
  g.position.set(a.x,h,a.z);
  g.rotation.y=a.rotY;
  const c=Math.cos(a.rotY),s=Math.sin(a.rotY);
  const floor=(x,z)=>soil(a.x+x*c+z*s,a.z-x*s+z*c)-h;
  const wood=new MeshBuilder(),undyed=new MeshBuilder(),madder=new MeshBuilder(),ochre=new MeshBuilder();
  for(const sign of [-1,1]){
    const x=sign*1.59,foot=floor(x,0)-.115,top=beam+.117;
    boxC(wood,x,(foot+top)*.5,0,.124,top-foot,.141,.012);
    // The crosspiece passes through the upright. The sloping timber
    // feet catch opposite sides of the frame.
    for(const side of [-1,1]){
      const bottom=floor(x,side*.35)-.063,rise=.565-bottom;
      wood.push().translate(x,.565-rise*.5,side*.175).rotateX(-Math.atan2(.35*side,rise));
      boxC(wood,0,0,0,.077,Math.hypot(rise,.35),.087,.006);
      wood.pop();
    }
    for(let k=0;k<4;k++)tube(undyed,(t,p)=>{
      p[0]=x+sign*(.065+k*.013);
      p[1]=beam+.038*Math.sin(t*2*Math.PI);
      p[2]=.038*Math.cos(t*2*Math.PI);
    },.0064,14,5);
  }
  wood.push().translate(0,beam,0).rotateZ(-Math.PI/2);
  lathe(wood,[[.032,-1.78],[.035,-1.77],[.035,1.77],[.032,1.78]],16,{capTop:true,capBottom:true});
  wood.pop();
  for(const m of [undyed,madder,ochre])m.push().translate(0,beam-railY,-railZ);
  hanging(undyed,ochre,-1.393,.927,1.226,1.49,.035,[[.804,.875],[.939,.951]]);
  hanging(madder,undyed,-.361,.736,1.021,3.19,.035,[]);
  for(const m of [undyed,madder,ochre])m.pop();
  // A skein wraps the rail and hangs under its own weight. The two
  // sides draw together below the rod before opening into a lower loop.
  for(let i=0;i<6;i++){
    const x=.539+.161*i,drop=.59+.115*Math.cos(4*i+.03);
    const dye=[ochre,ochre,madder,madder,madder,undyed][i];
    for(const end of [.32,.68])tube(undyed,(t,p)=>{
      // Take three samples around each corner of the bundle. A narrow
      // ellipse here cuts through the outside strands on all four sides.
      const a=2*Math.PI*(t+1/24),s=Math.sin(a),c=Math.cos(a);
      p[0]=x+.016*end*Math.sin(7*end+2*i)+.031*Math.sign(s)+.022*s;
      p[1]=beam-end*drop;
      p[2]=(.052-.023*Math.sin(Math.PI*end))*Math.sign(c)+.022*c;
    },.0064,12,5);
    for(let j=-1;j<=1;j++)tube(dye,(t,p)=>{
      const q=t*4,f=q%1;
      const u=q<1 ? 0:q<2 ? f:q<3 ? 1:4-q;
      const across=.052*Math.cos(Math.PI*f);
      const low=q>=2&&q<3;
      const curve=q<1||low;
      const side=low||q<1 ? 0:q<2 ? -1:1;
      p[0]=x+j*.031+.016*u*Math.sin(7*u+2*i);
      p[1]=beam-drop*u+(curve?(low?-1:1)*.052*Math.sin(Math.PI*f):0);
      p[2]=curve?(low?-across:across):side*(.052-.023*Math.sin(Math.PI*f));
    },.0172,28,6,{aux:(u,v)=>[u*.72,v*.09,0,0]});
  }
  for(const sign of [-1,1]){
    const x=table.x+sign*(table.w*.5-.121);
    for(const side of [-1,1]){
      const z=table.z+side*(table.d*.5-.103);
      const low=floor(x,z)-.092,top=table.y-.044;
      boxC(wood,x,(low+top)*.5,z,.102,top-low,.093,.006);
    }
    boxC(wood,x,table.y-.105,table.z,.121,.102,table.d-.043,.006);
  }
  for(let k=-1;k<=1;k++)
    boxC(wood,table.x,table.y-.028,table.z+k*table.d/3,table.w,.056,table.d/3-.003,.005);
  const pottery=new MeshBuilder();
  pottery.push().translate(.49,table.y,table.z);
  lathe(pottery,[[0,.018,.5],[.168,.019],[.186,0],[.206,0],[.207,.032],
    [.239,.052],[.295,.134],[.331,.234],[.356,.251],[.351,.276],
    [.316,.279],[.292,.205],[.265,.14,.41],[.219,.096,.59],[.157,.063,.7],[0,.063,.78]],32);
  pottery.pop();
  // Wet yarn returned to the bowl. The strands share the same turn
  // over the rolled lip before falling onto the table.
  const path=new CatmullRomCurve3([[.01,.091],[.16,.143],[.267,.292],
    [.33,.295],[.377,.267],[.399,.15],[.408,.063],[.423,.019],[.448,.0155]]
    .map(([d,y])=>new Vector3(-.7*d,y,.714*d)));
  // The wet ends turn toward the front of the board. Taper the tufts
  // as the fibres fan out and come to rest against the timber.
  const size=t=>.016*Math.sqrt(Math.max(.0001,Math.min(1,t*19,(1-t)*17)));
  for(let k=-2;k<=2;k++)tube(madder,(t,p)=>{
    const turn=Math.min(1,t*26/19),tail=Math.max(0,(26*t-19)/7);
    const flow=path.getPoint(turn);
    const offset=.027*k+.015*Math.sin(5*turn);
    p[0]=.49+flow.x+.714*offset-(.107+.045*Math.sin(2.24*k+.39))*tail;
    p[1]=table.y+(turn===1 ? size(t)*.966 : flow.y+.005*(1-turn)*Math.cos(3*k+7*turn));
    p[2]=table.z+flow.z+.70*offset+.014*Math.sin(tail*3.1)+.006*k*tail;
  },size,26,7,{aux:(u,v)=>[u*.77,v*.094,0,0]});
  const weave=plainWeave();
  const vessel=pottery.geometry();
  const tint=new Float32Array(vessel.attributes.position.count*3);
  for(let i=0;i<tint.length/3;i++)tint.fill(1-vessel.attributes.aux.getX(i),3*i,3*i+3);
  vessel.setAttribute('color',new Float32BufferAttribute(tint,3));
  function attach(name,geo,material){
    const mesh=new Mesh(geo,material);
    mesh.name='Kydathenaion:'+name;
    mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=47;
    g.add(mesh);
  }
  attach('basin',vessel,new MeshStandardMaterial({color:0xb56b42,vertexColors:true,roughness:.76}));
  attach('airing-rail',wood.geometry(),cedar);
  for(const [m,kind,dye] of [[undyed,'wool',0xe2caa5],[madder,'madder',0xa54634],[ochre,'ochre',0xc0853f]]){
    const geometry=m.geometry();
    attach(kind,geometry,wovenMaterial(geometry,dye,weave));
  }
  addDoorsteps(g,[{kind:'wool',x:1.264,z:.67,y:table.y,scale:1.61,rotY:-.44,tint:.93}]);
  g.children.at(-1).name='Kydathenaion:spun-wool';
  g.children.at(-1).castShadow=g.children.at(-1).userData.castShadow=true;
  return g;
}

export const benchSite={x:-194,z:-599,rotY:-1.1};
function resident(site,u,v,lookX,lookZ,arch,dist,pitch,roll,yOff){
  const c=Math.cos(site.rotY),s=Math.sin(site.rotY);
  return {
    x:site.x+u*c+v*s,z:site.z-u*s+v*c,
    yaw:site.rotY+Math.atan2(lookX-u,lookZ-v),arch,dist,pitch,roll,yOff,
  };
}

// The residents share their original district slots, so the rest of the
// crowd keeps its seeded assignments. Pitch, roll and offsets match the
// two sandal soles and staff to the local grade. Hands stay clear of the
// vessels even when a resident steps aside for a passer-by.
export const householdResidents={
  spinner:resident(airingSite,-1.67,1.77,-.25,2.57,3,'melite_kydathenaion',-.014,-.014,-.0105),
  dyer:resident(airingSite,-.24,2.81,-1.34,1.48,4,'melite_kydathenaion',-.06,.026,-.011),
  customer:resident(benchSite,1.02,-2.01,-1.28,-1.36,6,'agora',-.009,-.089,-.005),
  householder:resident(benchSite,-1.24,-1.71,1.02,-1.89,4,'agora',.033,.028,-.009),
};

export const bench={w:1.92,d:.78,y:.713};

// Worn ground runs from each workstation out to the verge. These are
// contact and footfall marks only. Keep the solved road and stair layouts.
export function householdGround(bases,landings){
  function shade({x,z,rotY},u,v,w,d,exposure,fade){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    bases.push({cx:x+u*c+v*s,cz:z-u*s+v*c,rotY,halfW:w*.5,halfD:d*.5,exposure,fade});
  }
  const t=airingTable;
  shade(airingSite,t.x,t.z,t.w,t.d,.44,.64);
  for(const u of [-1.59,1.59])shade(airingSite,u,0,.13,.72,.49,.53);
  shade(benchSite,0,0,bench.w,bench.d,.36,.63);
  for(const u of [-1,1])for(const v of [-1,1])
    shade(benchSite,u*(bench.w/2-.156),v*(bench.d/2-.129),.14,.13,.72,.65);
  const {spinner,householder}=householdResidents;
  for(const {x,z,yaw} of [spinner,householder])
    landings.push({x,z,rotY:yaw,width:1.69});
}

// The trestle has been dragged in and out. Follow the actual grade
// with short grooves, a raised lip of pale grit and scattered chaff.
function benchScuffs(floor){
  const pos=[],color=[],idx=[],random=mulberry32(406117);
  function point(x,z,h,r,g,b,a){
    pos.push(x,floor(x,z)+h,z);
    color.push(r,g,b,a);
    return pos.length/3-1;
  }
  for(const u of [-1,1])for(const v of [-1,1]){
    const x=u*(bench.w/2-.156),z=v*(bench.d/2-.129);
    const length=.32+.24*random();
    for(let i=0;i<=8;i++){
      const t=i/8,s=.72*(1-t),a=z+t*length;
      const mid=x+.061*t+.017*Math.sin(i*1.02+v);
      const w=.058+.045*random();
      const k=point(mid-w,a,.001,.075,.043,.021,0);
      point(mid-.33*w,a,.002,.067,.045,.033,s);
      point(mid+.4*w,a,.003,.113,.071,.049,s*.73);
      point(mid+.68*w,a,.005,.46,.32,.18,s*.87);
      point(mid+w,a,.001,.32,.26,.15,0);
      if(i)for(let j=k;j<k+4;j++)idx.push(j-5,j,j+1,j-5,j+1,j-4);
    }
  }
  function grit(x,z,length){
    const width=length*(.16+.36*random());
    const a=2*Math.PI*random(),dx=Math.cos(a),dz=Math.sin(a);
    const tone=.12+random()*.38;
    const k=point(x,z,.007+.012*random(),tone,tone*.65,tone*.32,1);
    for(let j=0;j<5;j++){
      const u=length*Math.cos(j*1.257),v=width*Math.sin(j*1.257);
      point(x+u*dx+v*dz,z+u*dz-v*dx,-.002,tone*.61,tone*.4,tone*.2,.77);
      idx.push(k,k+j+1,k+1+(j+1)%5);
    }
  }
  // The table faces across the lane. Lay out the foot traffic in
  // street metres relative to the table, then apply the same grade
  // and rotation as the trestle. The west steps end at (-8.3,1.1).
  const c=Math.cos(benchSite.rotY),s=Math.sin(benchSite.rotY);
  const local=(x,z)=>[c*x-s*z,s*x+c*z];
  function sweep(x,z,reach,width,angle,pressure){
    const dx=Math.cos(angle),dz=Math.sin(angle),phase=random()*6.28;
    const center=point(...local(x,z),.002,.072,.042,.022,pressure);
    const count=reach>.4?16:8;
    for(let j=0;j<count;j++){
      const a=j*Math.PI*2/count,drift=.8+.26*random()+.11*Math.cos(3*a+phase);
      const u=Math.cos(a)*reach*drift,v=Math.sin(a)*width*drift;
      const spot=t=>local(x+t*(dx*u-dz*v),z+t*(dz*u+dx*v));
      // Compacted dark soil gives way to interrupted lips of dust.
      // Fade to the underlying gravel before the outside of the fan.
      point(...spot(.53),.003,.10,.060,.032,pressure*(.34+.6*random()));
      const dust=random()>.56;
      point(...spot(.74),.004,dust?.47:.09,dust?.328:.051,dust?.18:.031,pressure*random()*.52);
      point(...spot(1),.001,.28,.178,.085,0);
      const k=center+1+j*3,next=center+1+(j+1)%count*3;
      idx.push(center,next,k);
      for(let i=0;i<2;i++)idx.push(k+i,next+i,next+i+1,k+i,next+i+1,k+i+1);
    }
  }
  // Overlapping pressure at the turning points, broken stretches on
  // the way to the table and a short branch out to the curb.
  for(const [x,z,l,w,a,pressure] of [
    [-8.25,1.43,.86,.46,.08,.41],[-7.85,1.91,.67,.34,.79,.38],
    [-7.16,1.75,.97,.42,-.11,.30],[-6.10,1.46,1.04,.33,-.39,.33],
    [-4.86,1.29,1.25,.44,.017,.23],[-3.47,1.21,.92,.5,-.29,.32],
    [-2.14,.84,1.32,.51,-.42,.34],[-1.06,.44,.65,.78,.19,.44],
    [-.65,1.01,.72,.48,.86,.38],[-1.32,1.56,.94,.45,1.78,.29],
    [-1.42,2.52,.82,.36,1.49,.24],
  ]){
    sweep(x,z,l,w,a,pressure);
    for(let j=0;j<3;j++){
      const u=(random()-.5)*l,v=(random()-.5)*w;
      sweep(x+u,z+v,.14+.21*random(),.046+.055*random(),a+random()-.5,.33+.35*random());
    }
  }
  // Chaff and small stones collect by the legs and on the shoulders
  // of the route. Keep the walking line and quiet wall edges clear.
  for(const [x,z,span,n] of [
    [-.58,-.81,.54,14],[.13,.87,.51,18],[-1.51,.12,.46,12],
    [-2.13,1.87,.36,9],[-3.52,.57,.62,13],[-5.84,2.05,.67,16],
    [-6.82,.92,.46,11],[-8.91,1.53,.48,16],
  ])for(let j=0;j<n;j++){
    const a=random()*Math.PI*2,r=span*random();
    grit(...local(x+r*Math.cos(a),z+.55*r*Math.sin(a)),.014+.069*random()**2);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('color',new Float32BufferAttribute(color,4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh=new Mesh(g,new MeshStandardMaterial({
    vertexColors:true,transparent:true,depthWrite:false,roughness:.96,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  mesh.name='Skambonidai:trestle-scuffs';
  mesh.userData.streetDetailMaxDist=28;
  mesh.userData.castShadow=false;
  mesh.receiveShadow=true;
  return mesh;
}

// A few loaves and figs set out on a trestle on the north lane.
export function breadStand(soil,cedar){
  const {x,z,rotY}=benchSite,c=Math.cos(rotY),s=Math.sin(rotY),h=soil(x,z);
  const g=new Group();
  g.name='Skambonidai bread stand';
  g.position.set(x,h,z);
  g.rotation.y=rotY;
  const timber=new MeshBuilder(),{w,d,y}=bench;
  const floor=(u,v)=>soil(x+u*c+v*s,z-u*s+v*c)-h;
  g.add(benchScuffs(floor));
  for(const sign of [-1,1]){
    const u=sign*(w/2-.156);
    for(const side of [-1,1]){
      const v=side*(d/2-.129);
      const low=floor(u,v)-.078,top=y-.061;
      boxC(timber,u,(top+low)/2,v,.117,top-low,.104,.007);
    }
    boxC(timber,u,y-.118,0,.148,.115,d-.013,.009);
  }
  boxC(timber,0,.234,0,w-.21,.091,.092,.008);
  for(const u of [-1,1]){
    boxC(timber,u*(w/2-.156),.229,0,.114,.106,d-.203,.008);
    boxC(timber,0,y-.033,u*d/4,w,.066,d/2-.003,.005);
  }
  function piece(name,geometry,color){
    const material=color?new MeshStandardMaterial({color,roughness:.89,vertexColors:true}):cedar;
    const m=new Mesh(geometry,material);
    m.name='Skambonidai:'+name;
    m.userData.streetDetailMaxDist=48;
    m.castShadow=m.userData.castShadow=m.receiveShadow=true;
    g.add(m);
  }
  piece('trestle',timber.geometry());
  piece('loaves',marketBread().translate(1.114,y-.98,-.54),harvest.bread);
  const basket=g=>g.scale(.83,.83,.83).translate(.625,y,-.034);
  piece('basket',basket(produceBasket()),0xae7641);
  piece('figs',basket(basketFill('fig',{compact:true})),harvest.fig);
  addDoorsteps(g,[{kind:'hydria',x:-.652,z:-.034,y,scale:1.31,rotY:.51,tint:.86}]);
  g.children.at(-1).name='Skambonidai:water';
  g.children.at(-1).castShadow=g.children.at(-1).userData.castShadow=true;
  return g;
}
