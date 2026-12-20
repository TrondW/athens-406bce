// Private courtyards and sheltered work spaces, 406 BCE. Measurements,
// analogies and phase limits are catalogued in docs/ATTIC_WATERS.md.
import {InstancedMesh,Matrix4,Vector3,Color} from 'three/webgpu';
import {MeshBuilder,tube} from '../arch/geom.js';
import {paint,vessel,paintedMesh} from './household-objects.js';
import {hashString,mulberry32} from '../core/rng.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {lowerCourtFinish} from './court-runoff.js';

const clay=0xc0794e,rim=0xd6925f,iron=0x3a241d,inside=0x70412e,cord=0xb09261;
const tau=Math.PI*2;
const arc=(m,xyz,r=.01,colour=clay,n=7)=>tube(m,(t,p)=>{
  const [x,y,z]=xyz(t);p[0]=x;p[1]=y;p[2]=z;
},r,n,5,{aux:paint(colour)});

// The dimension reference is Met 25.28. This household version has
// plain fired clay, two horizontal lifting handles and a pouring grip.
function hydria(m,x,z,yaw=0){
  m.push().translate(x,0,z).rotateY(yaw);
  vessel(m,[[.069,0,inside],[.072,.018,clay],[.058,.027,rim],[.111,.093,clay],
    [.141,.177,clay],[.141,.209,clay],[.129,.248,rim],[.063,.293,clay],
    [.059,.343,clay],[.082,.352,rim],[.082,.368,iron],[.067,.368,iron],
    [.05,.342,inside],[.049,.29,0x37231e]],14);
  for(const sign of [-1,1])arc(m,t=>[
    sign*(.121+.073*Math.sin(Math.PI*t)),.215+.015*Math.sin(Math.PI*t),.119*(t-.5)]);
  arc(m,t=>[0,.24+t*.11,-.115+.058*t-.062*Math.sin(Math.PI*t)],.012);
  m.pop();
}

// A terracotta bowl on a separate central support. Silt and a shallow
// water surface are colour inlays in this single, opaque prop mesh.
function washing(m){
  m.push().translate(-.176,0,0);
  vessel(m,[[.19,0,inside],[.19,.045,clay],[.123,.1,rim],[.088,.18,clay],
    [.077,.54,clay],[.099,.62,rim],[.149,.645,clay],[.149,.674,inside]],14);
  vessel(m,[[.13,.674,inside],[.23,.716,clay],[.32,.81,clay],[.338,.818,rim],
    [.338,.842,rim],[.309,.842,clay],[.29,.799,inside],[.258,.77,0x709697]],20);
  m.pop();
  hydria(m,.343,.105,-.36);
}

// A portable well pot with a bail, knotted line and a coil at its foot.
// A dark inner return gives the well mouth depth without suggesting the
// underlying shaft was excavated at this particular address.
function drawing(m){
  m.push().translate(-.163,0,0);
  vessel(m,[[.35,0,inside],[.359,.058,clay],[.318,.091,rim],[.295,.454,clay],
    [.313,.49,clay],[.313,.529,rim],[.267,.529,clay],[.249,.466,inside],
    [.247,.213,0x36231d],[.246,.013,0x1d1813]],18);
  m.pop();
  m.push().translate(.35,0,-.103);
  vessel(m,[[.071,0,inside],[.113,.092,clay],[.12,.168,clay],
    [.077,.224,inside],[.089,.245,rim],[.065,.245,inside],[.073,.154,0x39251e]],12);
  arc(m,t=>[.11*Math.cos(Math.PI*t),.178+.185*Math.sin(Math.PI*t),0],.014,clay,10);
  arc(m,t=>[.016*Math.sin(t*tau*1.9),.362+.012*Math.cos(t*tau*1.9),.025*t-.012],.006,cord,16);
  arc(m,t=>[.044*Math.sin(t*Math.PI),.36*(1-t*t)+.006,.211*t],.006,cord,10);
  arc(m,t=>[(.103+.038*t)*Math.sin(3*tau*t),.008+.009*t,
    .314-(.103+.038*t)*Math.cos(3*tau*t)],.006,cord,30);
  m.pop();
}

// A storage jar and a water carrier can serve multiple purposes. The
// jar's contents cannot be inferred from a pithos bedding alone.
function storage(m){
  m.push().translate(-.185,0,0);
  vessel(m,[[.117,0,inside],[.22,.148,clay],[.269,.32,clay],[.28,.458,rim],
    [.284,.47,inside],[.28,.48,clay],[.25,.612,clay],[.189,.691,rim],
    [.158,.713,inside],[.166,.739,clay],[.166,.77,rim],[.145,.77,clay],
    [.145,.724,inside],[.19,.63,0x3f2a21]],16);
  for(const k of [-1,1])arc(m,t=>[k*(.224+.062*Math.sin(Math.PI*t)),
    .62+.06*Math.sin(Math.PI*t),.174*(t-.5)],.019);
  m.pop();
  hydria(m,.355,-.038,.27);
}

// Agora P 31849, upper part and bands, Lynch & Papadopoulos B7. The
// restored pedestal is hollow. Two apertures interrupt the turned wall.
function commode(m){
  const n=28;
  const profile=[
    [.141,0,iron],[.143,.02,clay],[.077,.118,rim],[.073,.218,clay],
    [.113,.255,clay],[.111,.323,clay],[.112,.328,iron],[.112,.333,clay],
    [.113,.399,clay],[.114,.413,iron],[.115,.421,clay],
    [.125,.433,iron],[.124,.45,iron],[.103,.45,iron],
    [.098,.42,rim],[.097,.399,rim],[.096,.333,clay],[.095,.323,clay],
    [.094,.255,clay],[.036,.241,inside],[.036,.218,inside],[.05,.105,0x44281f],
    [.114,.009,inside],[.141,0,iron],
  ];
  const vertex=(i,j)=>{
    const [r,y]=profile[i],a=tau*j/n;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  };
  const holes=j=>j>=1&&j<5||j>=n-5&&j<n-1;
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<n;j++){
    if(holes(j)&&(i>=4&&i<8||i>=15&&i<18))continue;
    m.quadP(vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j),paint(profile[i][2]));
  }
  for(const j of [1,5,n-5,n-1]){
    m.quadP(vertex(4,j),vertex(8,j),vertex(15,j),vertex(18,j),paint(inside));
  }
  for(let j=0;j<n;j++)if(holes(j))for(const [a,b] of [[4,18],[8,15]]){
    m.quadP(vertex(a,j),vertex(b,j),vertex(b,j+1),vertex(a,j+1),paint(rim));
  }
}

const kinds={wash:washing,draw:drawing,pot:commode,store:storage};
// Floor pads in house coordinates. Each is on the court foundation or
// the recessed porch. The main passage and the porch columns stay free.
export const courtWaterPads={
  0:[[-1.5,1.5],[2.5,-1],[3,1.5]],
  1:[[-1.25,1],[1.25,1],[1.1,0]],
  4:[[-1.5,-.5],[2,2.5],[2,-.5]],
  5:[[-1.5,1],[2.5,0],[2.5,1.5]],
  12:[[-1,1.5],[2,.5],[1.5,1]],
  14:[[1.5,.5],[2,2.5],[3,2.5]],
  15:[[-2.72,4.61],[2.72,4.61]],
  16:[[2.5,-1],[3,.5],[3,2]],
  17:[[-1.5,-1],[3,1.5],[2,-1]],
};

export function householdWaterModel(kind){
  const m=new MeshBuilder();
  kinds[kind](m);
  return paintedMesh(m,'domestic-water-'+kind);
}

export function addHouseholdWater(root,lots,{atticaGround,accepted}={}){
  // A floor finish belongs to the court, outside the vessel census.
  const floor=lowerCourtFinish(lots,atticaGround);
  if(floor)root.add(floor);
  const groups={wash:[],draw:[],pot:[],store:[]};
  const scale=new Vector3(),local=new Matrix4(),pose=new Matrix4();
  for(const {water,house:p,arch,id} of lots){
    const pads=courtWaterPads[arch];
    if(!water||!pads||!groups[water])continue;
    const rng=mulberry32(hashString('household-water/'+id));
    const [x,z]=pads[Math.floor(rng()*pads.length)];
    const y=arch===17?.725:.70;
    pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    const here=new Vector3(x,y,z).applyMatrix4(pose);
    if(atticaGround&&atticaGround(here.x,here.z)>here.y+.008)continue;
    // Real pots do not grow with the house. Turn with its walls but
    // decouple the dimensions from the parcel's nonuniform scale.
    const a=p.rotY+(rng()-.5)*.8;
    local.makeRotationY(a).setPosition(here);
    accepted?.add(id);
    groups[water].push({matrix:local.clone(),tint:.81+.36*rng()});
  }
  let count=0;
  for(const [kind,items] of Object.entries(groups)){
    if(!items.length)continue;
    const {geometry,material}=householdWaterModel(kind);
    const mesh=new InstancedMesh(geometry,material,items.length);
    mesh.name='neighborhoods:household-water-'+kind;
    const tint=new Color();
    items.forEach(({matrix,tint:k},i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,tint.setRGB(k,k,k));
    });
    mesh.castShadow=mesh.userData.castShadow=false;
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=53;
    filterStaticInstances(mesh,.04,false,50);
    root.add(mesh);count+=items.length;
  }
  return count;
}
