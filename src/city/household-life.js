// Portable equipment on fitted infill courts. These do not identify a
// particular household, a room function, an occupant or a festival date.
// Catalogue references, dimensions and inference limits in docs/COURT_LIFE.md.
import {InstancedMesh,Color,Matrix4} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder,ellipsoid,tube} from '../arch/geom.js';
import {paint,paintedMesh,vessel} from './household-objects.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {hashString,mulberry32} from '../core/rng.js';

const wood=0x96633d,dark=0x583624,cut=0xc59359,clay=0xbe724b,slip=0x38241c,
  iron=0x312b26,earth=0x946342,buff=0xd7ba82,cloth=0xe0cea8,red=0x954535;
const box=(m,x,y,z,w,h,d,k=wood,b=.004)=>boxC(m,x,y,z,w,h,d,b,paint(k));
function disc(m,x,z,r,y,h,k,n=12){
  m.push().translate(x,y,z);
  cylinder(m,r,r,0,h,n,{capTop:true,capBottom:true,aux:paint(k)});
  m.pop();
}
function ovoid(m,x,y,z,w,h,d,k){
  m.push().translate(x,y,z);ellipsoid(m,w,h,d,8,6,paint(k));m.pop();
}
function jug(m,x,y,z,H,k){
  m.push().translate(x,y,z).scale(H,H,H);
  vessel(m,[[.23,0,k],[.24,.055,clay],[.212,.082,k],[.35,.3,k],[.355,.48,clay],
    [.31,.59,k],[.17,.717,k],[.146,.85,clay],[.216,.9,k],[.217,.933,k],[.176,.933,k],
    [.105,.82,slip],[.14,.68,iron]],14);
  tube(m,(t,p)=>{
    p[0]=0;p[1]=.55+.375*t+.098*Math.sin(Math.PI*t);p[2]=-.315+.136*t-.242*Math.sin(Math.PI*t);
  },.048,8,5,{aux:paint(k)});
  m.pop();
}

function play(m){
  // A little wheeled toy, not a full cart. The small chous is separate.
  for(const sign of [-1,1]){
    m.push().translate(.046,.098,.124*sign).rotateX(Math.PI/2);
    disc(m,0,0,.098,-.013,.026,dark,16);
    disc(m,0,0,.087,-.015,.03,cut,16);
    disc(m,0,0,.025,-.027,.054,red);
    m.pop();
  }
  m.push().translate(.046,.098,-.145).rotateX(Math.PI/2);
  disc(m,0,0,.013,0,.29,wood,8);
  m.pop();
  box(m,.046,.126,0,.18,.03,.213);
  box(m,.12,.163,0,.021,.05,.21,cut);
  m.push().translate(-.155,.0881,0).rotateZ(.4);
  box(m,0,0,0,.389,.022,.024,cut);
  box(m,-.183,0,0,.028,.028,.145,wood);
  m.pop();
  jug(m,.296,0,.13,.092,slip);
}

function bench(m){
  const h=.41;
  for(const a of [-1,1])for(const b of [-1,1])
    box(m,.212*a,h/2,.124*b,.043,h,.041,dark);
  for(const a of [-1,1]){
    box(m,0,h-.046,a*.124,.405,.056,.03,wood);
    box(m,a*.212,.155,0,.03,.036,.219,wood);
    box(m,0,h+.02,a*.091,.51,.041,.18,cut);
  }
}
function study(m){
  bench(m);
  // Two inset wax surfaces. An unattested inscription would give the
  // exercise a specific owner, language or role, so the wax stays blank.
  for(const a of [-1,1]){
    box(m,a*.084,.459,0,.163,.016,.244,wood,.002);
    box(m,a*.084,.468,0,.134,.003,.21,0x5a4032,0);
    box(m,0,.471,a*.084,.027,.007,.01,earth,.001);
  }
  m.push().translate(-.09,.47,.014).rotateY(.23).rotateX(Math.PI/2);
  cylinder(m,.004,.003,-.087,.064,6,{aux:paint(buff),capBottom:true});
  cylinder(m,.003,.0006,.064,.084,6,{aux:paint(buff),capTop:true});m.pop();
}

function baking(m){
  // A concave stationary quern and the upper hand stone.
  const grey=0x787468;
  function point(t,s){
    return [-.15+t*.27,.088+.058*t*t,s*(.142-.024*t*t)];
  }
  for(let j=0;j<10;j++){
    const a=j/5-1,b=a+.2;
    m.quadP(point(a,-1),point(a,1),point(b,1),point(b,-1),paint(0x989386,1-.07*(j%2)));
    for(const s of [-1,1]){
      const p=point(a,s),q=point(b,s);
      m.quadP(p,q,[q[0],0,q[2]],[p[0],0,p[2]],paint(grey));
    }
  }
  for(const s of [-1,1]){
    const p=point(s,-1),q=point(s,1);
    m.quadP(p,q,[q[0],0,q[2]],[p[0],0,p[2]],paint(grey));
  }
  ovoid(m,-.128,.13,0,.083,.045,.15,0x665f53);
  m.push().translate(.298,0,.03);
  vessel(m,[[.079,0,clay],[.086,.013,earth],[.11,.028,clay],[.176,.114,clay],
    [.183,.127,buff],[.166,.128,earth],[.151,.101,earth],[.115,.06,0xd4b17b]],14);
  ovoid(m,.015,.069,0,.103,.052,.084,0xe5c88b);
  m.pop();
}

function weaving(m){
  // Warp weighted upright loom with a narrow, unfinished striped web.
  // The lower shed is separated into two alternating groups of weights.
  for(const side of [-1,1]){
    box(m,.432*side,.888,0,.056,1.776,.063);
    box(m,.432*side,.023,0,.072,.046,.53,dark);
    m.push().translate(.432*side,.194,-.118).rotateX(.56);
    box(m,0,0,0,.04,.386,.042,cut);m.pop();
  }
  box(m,0,1.687,0,.995,.077,.079,cut);
  box(m,0,.586,.038,.922,.033,.034,wood);
  box(m,0,1.314,.05,.733,.762,.012,cloth,0);
  for(const h of [1.614,1.586,1.54,1.04,.998]){
    box(m,0,h,.05,.732,h===1.54?.038:.011,.017,red,0);
  }
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.06,z=j%2?.101:-.035;
    for(const s of [-1,1]){
      box(m,x+s*.012,.774,.051,.005,.328,.005,cloth,0);
      m.push().translate(x,.61,.051).rotateX(-Math.atan2(z-.051,.336));
      box(m,s*.006,-.17,0,.008,.347,.006,buff,0);m.pop();
    }
    m.push().translate(x,0,z);
    cylinder(m,.031,.017,.185,.281,4,{capTop:true,capBottom:true,aux:paint(j%3?clay:earth)});
    box(m,0,.27,.015,.012,.01,.008,dark,0);m.pop();
  }
}

function worship(m){
  // Portable offering vessels. No permanent altar assigned to this lot.
  bench(m);jug(m,-.116,.451,.013,.235,slip);
  m.push().translate(.1,.451,.033);
  vessel(m,[[.068,0,clay],[.086,.005,slip],[.115,.039,slip],[.117,.052,clay],
    [.112,.052,slip],[.093,.023,slip],[.042,.009,slip],[.025,.034,clay],[.01,.042,slip]],16);
  m.pop();
}
function food(m){
  // Agora P 21955. Dimensions of lip and height, schematic lug and lip cut.
  m.push().translate(-.15,0,0);
  vessel(m,[[.123,0,earth],[.125,.017,buff],[.162,.033,buff],[.206,.091,buff],
    [.2175,.095,buff],[.2175,.12,buff],[.19,.12,0xc4a577],[.163,.069,0xc4a577],
    [.113,.041,buff]],20);
  for(const side of [-1,1])ovoid(m,side*.211,.101,0,.034,.021,.048,buff);
  for(const side of [-1,1])box(m,side*.022,.107,.226,.012,.019,.056,buff);
  box(m,0,.096,.225,.056,.008,.056,buff,.002);
  ovoid(m,.008,.073,.014,.123,.035,.041,0x706a5d);
  m.pop();
  m.push().translate(.255,0,-.017);
  vessel(m,[[.057,0,iron],[.118,.044,iron],[.145,.115,0x674133],[.14,.176,earth],
    [.112,.222,earth],[.101,.235,clay],[.117,.245,earth],[.115,.258,slip],
    [.093,.258,slip],[.094,.221,iron],[.119,.163,iron]],14);
  tube(m,(t,p)=>{p[0]=.14-.034*t+.062*Math.sin(Math.PI*t);p[1]=.12+.12*t;p[2]=0},
    .012,7,5,{aux:paint(earth)});
  m.pop();
}

const models={play,study,bake:baking,weave:weaving,worship,food};
export function householdLifeModel(activity){
  const m=new MeshBuilder();
  models[activity](m);
  return paintedMesh(m,'court-life-'+activity);
}

// x, z and a clear half-square in the unscaled template. Skip the
// vine-covered yard on 14. The recessed porch on 15 is available only
// to the low groups. Leave the central route and side stairs free.
const pads={
  0:[[-1.5,1.5,1],[2.5,-1,1],[3,1.5,1]],
  1:[[-1.25,1,.9]],
  4:[[-1.5,-.5,1],[2,-.5,1]],
  5:[[-1.5,1,.9],[2.5,0,1],[2.5,1.5,1]],
  12:[[2,.5,1],[1.5,1,1]],
  15:[[-2.72,4.61,.6],[2.72,4.61,.6]],
  16:[[3,.5,.9]],
  17:[[-1.5,-1,1],[3,1.5,1],[2,-1,1]],
};

export function lifePlacement({activity,house:p,arch,id,water},atticaGround){
  if(typeof models[activity]!=='function'||water||!pads[arch]||arch===15&&activity==='weave')return;
  const rng=mulberry32(hashString('athens-life/'+id));
  const [u,v,r]=pads[arch][Math.floor(rng()*pads[arch].length)];
  const radius={weave:.55,food:.48,bake:.54,study:.34,worship:.34,play:.42}[activity];
  if(radius>r*Math.min(p.scaleX,p.scaleZ))return;
  if(activity==='weave'&&p.scaleY<.8)return;
  const s=Math.sin(p.rotY),c=Math.cos(p.rotY);
  const x=p.x+u*p.scaleX*c+v*p.scaleZ*s,z=p.z-u*p.scaleX*s+v*p.scaleZ*c;
  const y=p.y+(arch===17?.725:.7)*p.scaleY;
  if(atticaGround)for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius])
    if(atticaGround(x+dx,z+dz)>y+.005)return;
  const yaw=p.rotY+(rng()-.5)*.43+(rng()<.5?Math.PI:0);
  return {matrix:new Matrix4().makeRotationY(yaw).setPosition(x,y,z),tint:.84+.3*rng()};
}

export function addHouseholdLife(root,lots,{atticaGround}={}){
  const groups=new Map();
  for(const lot of lots){
    if(!lot.activity)continue;
    const item=lifePlacement(lot,atticaGround);
    if(!item)continue;
    if(!groups.has(lot.activity))groups.set(lot.activity,[]);
    groups.get(lot.activity).push(item);
  }
  let count=0;
  for(const [activity,list] of groups){
    const {geometry,material}=householdLifeModel(activity);
    const mesh=new InstancedMesh(geometry,material,list.length),tint=new Color();
    mesh.name='neighborhoods:household-life-'+activity;
    list.forEach(({matrix,tint:k},i)=>{
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.setRGB(k,k,k));
    });
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=45;
    filterStaticInstances(mesh,.04,false,45);
    root.add(mesh);
    count+=list.length;
  }
  return count;
}
