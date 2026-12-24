// The placements are scenic. Keep the approach to the temple free and
// let each vessel find its own footing where the three paths intersect.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {handledAmphora} from '../city/market-frames.js';
import {tripodBowl,tripodLeg} from '../city/tripod-bronze.js';
import {marbleMaterial} from '../materials/marble.js';
import {bronzeMaterial} from '../materials/metal.js';
import {mulberry32} from '../core/rng.js';
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

export const dedications=[
  [87.7,140.3,.15,.54],[101.3,140.3,1.43,.61],
  [88.9,150.9,2.16,.58],[100.3,150.3,-.37,.57],
];

export function courtSurface(soil,court){
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1);
  return (x,z)=>{
    const y=soil(x,z);
    ray.ray.origin.set(x,y+1,z);
    return ray.intersectObject(court,false)[0]?.point.y??y;
  };
}

// The four small tripods share the worked bronze profile of the avenue
// prizes. Each has a rolled rim, a brace, and three handle bosses.
export function festivalTripod(handles=true){
  const m=new MeshBuilder();
  m.merge(tripodBowl());
  m.merge(new T.TorusGeometry(.385,.021,6,32).rotateX(Math.PI/2).translate(0,.48,0));
  const leg=tripodLeg(handles);
  for(let i=0;i<3;i++){
    m.push().rotateY(i*Math.PI*2/3);
    m.merge(leg);
    m.push().translate(.471,0,0);
    lathe(m,[[.098,0],[.098,.037],[.079,.061],[.071,.089]],12,{capTop:true,capBottom:true});
    m.pop();
    m.merge(new T.SphereGeometry(.081,10,8).scale(.84,1.14,1).translate(.588,1.476,0));
    if(handles)m.merge(new T.TorusGeometry(.145,.022,7,20).rotateY(Math.PI/2).translate(.588,1.68,0));
    m.pop();
  }
  return m;
}

// A low bed shines through the gaps between individual pieces of
// charcoal. Keep the ash faces cool in both renderers, in one draw.
export function festivalCoals(foot=1.044){
  const m=new MeshBuilder(),rand=mulberry32(406913);
  const bed=r=>1.327-.64*r*r;
  // Return the outer edge into the bronze. The deep festival cauldron
  // has much more space under the embers than the shallow summit bowls.
  lathe(m,[[.36,foot],[.36,bed(.36)]],24);
  const skirt=m.count;
  lathe(m,[.36,.28,.19,.095,.001].map(r=>[r,bed(r)]),24,{capTop:true});
  const base=m.count;
  const chunk=new T.IcosahedronGeometry(1);
  const colors=[],uv=[];
  function paint(heat,shade){
    colors.push(shade,shade*.86,shade*.77);
    uv.push(.25+.5*heat,.5);
  }
  for(let i=0;i<skirt;i++)paint(.011,.042);
  for(let i=skirt;i<base;i++)paint(.53+.47*rand(),.073);
  for(const [r,count] of [[0,1],[.081,6],[.158,10],[.236,14],[.309,17]]){
    const phase=rand()*Math.PI*2;
    for(let j=0;j<count;j++){
      const a=phase+(j+.18*rand())*Math.PI*2/count;
      const radius=r ? r+.014*rand()-.007 : 0;
      const y=bed(radius)+.009*rand(),first=m.count;
      m.push().translate(radius*Math.cos(a),y,radius*Math.sin(a));
      m.rotateY(-a-Math.PI*.5+.47*rand()-.235).rotateZ(.5*rand()-.25);
      m.scale(.071+.024*rand(),.033+.023*rand(),.045+.017*rand()).merge(chunk).pop();
      const shade=.027+.061*rand(),cracked=rand()>.84;
      const p=m.P.array;
      for(let k=first;k<m.count;k+=3){
        const top=(p[k*3+1]+p[k*3+4]+p[k*3+7])/3-y;
        const heat=(cracked&&rand()>.78 ? .59 : .015)*(.6+.4*rand());
        const ash=top>.018&&rand()>.49 ? .112 : 0;
        for(let q=k;q<k+3;q++)paint(heat+Math.max(0,y+.007-p[q*3+1])*7,shade+ash);
      }
    }
  }
  const geometry=m.geometry();
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const map=new T.DataTexture(new Uint8Array([0,0,0,255,255,255,255,255]),2,1);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const material=declareFinish(new T.MeshStandardNodeMaterial({
    name:'sanctuary-glowing-coals',vertexColors:true,roughness:.91,
    emissive:0xff5714,emissiveIntensity:.83,emissiveMap:map
  }),{kind:'ember'});
  return {geometry,material};
}

// Keep these taller dedications away from the awning corners and their
// wine jars. Both rows use one pair of instanced geometries.
export const courtPrizes=[
  [138,127],[128,132],[118,134],[116.25,122.74],[74.05,121.55],[78,132],
  [85.52,141.44],[113.87,147.68],[78,148],[116.8,152],[136,138],[66,140],
];

export function prizeStands(ground){
  const stone=new MeshBuilder();
  const seat=2.16;
  for(const [bottom,top,width,b] of [
    [-.63,.245,1.56,.014],[.245,.405,1.35,.012],[.405,.535,1.15,.009],
    [.535,.60,1,.008],[.60,1.90,.88,.008],[1.90,1.97,.94,.006],
    [1.97,2.014,1.015,.008],[2.014,seat,1.14,.012]
  ])boxC(stone,0,(bottom+top)*.5,0,width,top-bottom,width,b);
  const plinth=new T.InstancedMesh(stone.geometry(),
    marbleMaterial({variant:'pentelic',tint:0xd8cbb4,weatheredTrim:true}),courtPrizes.length);
  const prize=new T.InstancedMesh(festivalTripod().geometry(),bronzeMaterial(),courtPrizes.length);
  const dummy=new T.Object3D();
  courtPrizes.forEach(([x,z],i)=>{
    const y=ground(x,z),h=.93+(i%4)*.044;
    dummy.position.set(x,y,z);
    dummy.rotation.y=(i%3-1)*.19;
    dummy.scale.set(1,h,1);
    dummy.updateMatrix();
    plinth.setMatrixAt(i,dummy.matrix);
    dummy.position.y=y+h*seat;
    dummy.rotation.y=i*.86;
    dummy.scale.setScalar(.73+(i%5)*.033);
    dummy.updateMatrix();
    prize.setMatrixAt(i,dummy.matrix);
  });
  plinth.name='dionysos:prize-pedestals';
  prize.name='dionysos:prize-tripods';
  for(const mesh of [plinth,prize]){
    ensureStoneUV(mesh.geometry);
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    mesh.instanceMatrix.needsUpdate=true;
  }
  return [plinth,prize];
}

// Two ranks stand to one side of the steps. Formerly the large jars
// blocked the centreline and their feet shared a guessed apron height.
export function stairStore(){
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.dionysus_sanctuary;
  const angle=bearingToRotY(bearingDeg),c=Math.cos(angle),s=Math.sin(angle);
  return [
    [-4.31,13.35,.95],[-5.22,13.46,.88],[-3.91,14.03,.74],
    [-4.49,14.14,.81],[-5.06,14.19,.66],[-5.59,14.02,.72]
  ].map(([u,v,sc])=>[x+u*c+v*s,z-u*s+v*c,sc]);
}

// A slight recess at the foot keeps even narrow rings seated on an incline.
export function ringBed(ground,x,z,r){
  let bed=ground(x,z);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    bed=Math.min(bed,ground(x+r*Math.cos(a),z+r*Math.sin(a)));
  }
  return bed-.004;
}

// A ring foot blocks the nearby sky even in a shaded court. Put the
// visibility on the actual paving, including the overlapping paths.
// An AO map affects indirect light only and leaves the sun free to move.
export function jarContacts(court,jars){
  const g=court.geometry;
  g.computeBoundingBox();
  // Several pairs stand on bare ground between paths. Crop the chart
  // to the groups that actually touch the paving, with a white gutter.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const bounds=new T.Box3();
  const onStone=jars.filter(([x,z])=>{
    ray.ray.origin.set(x,g.boundingBox.max.y+1,z);
    if(!ray.intersectObject(court,false).length)return false;
    bounds.expandByPoint(ray.ray.origin);
    return true;
  });
  if(!onStone.length)return;
  const {min,max}=bounds.expandByScalar(1.6);
  const density=16;
  const w=Math.ceil((max.x-min.x)*density),h=Math.ceil((max.z-min.z)*density);
  const data=new Uint8Array(w*h).fill(255);
  for(const [x,z,foot,belly] of onStone){
    const u=(x-min.x)*density-.5,v=(z-min.z)*density-.5;
    const reach=(foot+1.7*belly)*density;
    for(let j=Math.max(0,Math.ceil(v-reach));j<=Math.min(h-1,v+reach);j++){
      for(let i=Math.max(0,Math.ceil(u-reach));i<=Math.min(w-1,u+reach);i++){
        const d=Math.max(0,Math.hypot(i-u,j-v)/density-foot)/belly;
        // The tight falloff at the foot sits inside the softer shelter
        // of the rounded body. Preserve overlapping contributions.
        const blocked=.43*Math.exp(-36*d*d)+.27*Math.exp(-2.8*d*d);
        data[j*w+i]=Math.round(data[j*w+i]*(1-blocked));
      }
    }
  }
  const p=g.attributes.position,uv=new T.BufferAttribute(new Float32Array(2*p.count),2);
  for(let i=0;i<p.count;i++)
    uv.setXY(i,(p.getX(i)-min.x)*density/w,(p.getZ(i)-min.z)*density/h);
  g.setAttribute('uv2',uv);
  const map=new T.DataTexture(data,w,h,T.RedFormat);
  map.name='Dionysos · pottery contact';
  map.channel=2;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  court.material.aoMap=map;
}

// Keep ceramic surfaces separate from the architectural terracotta shader,
// which adds roof tile bonds to anything named stone:terracotta.
export function firedClay(color=0xb56e4b){
  const mat=new T.MeshStandardNodeMaterial({color,roughness:.74});
  mat.name='pottery:fired-clay';
  declareFinish(mat,{kind:'pottery',variant:'fired'});
  return mat;
}

export function festivalOfferings(ground,stores){
  const group=new T.Group();
  group.name='dionysos:offerings';
  const bronze=new MeshBuilder(),stone=new MeshBuilder(),clay=new MeshBuilder();
  const tripod=festivalTripod(),jar=handledAmphora();
  const place=(x,z,sc,angle)=>{
    clay.push().translate(x,ringBed(ground,x,z,.159*sc),z).rotateY(angle).scale(sc).merge(jar).pop();
  };
  for(const [x,z,angle,scale] of dedications){
    const y=ground(x,z);
    stone.push().translate(x,y,z);
    // Run the plinth below the downhill edge rather than levelling the path.
    boxC(stone,0,-.10,0,1.22,.62,1.22,.015);
    boxC(stone,0,.25,0,1.04,.08,1.04,.009);
    boxC(stone,0,.322,0,.93,.064,.93,.007);
    boxC(stone,0,.64,0,.84,.572,.84,.009);
    boxC(stone,0,.958,0,.905,.064,.905,.005);
    boxC(stone,0,1.045,0,1,.11,1,.012);
    stone.pop();
    bronze.push().translate(x,y+1.1,z).rotateY(angle).scale(scale).merge(tripod).pop();
    place(x+.89,z+.31,.81,angle);
  }
  for(const [i,[x,z,sc]] of stairStore().entries()){
    if(i<2)stores[i].push({x,z,sc,ry:i+.33,y:ringBed(ground,x,z,.162*sc)});
    else place(x,z,sc,i*1.54);
  }
  for(const [name,batch,mat] of [
    ['bronze',bronze,bronzeMaterial()],
    ['plinth',stone,marbleMaterial({variant:'pentelic',tint:0xe2d4ba,weatheredTrim:true})],
    ['amphora',clay,firedClay()],
  ]){
    const geometry=batch.geometry();
    ensureStoneUV(geometry);
    const mesh=new T.Mesh(geometry,mat);
    mesh.name='dionysos:'+name;
    mesh.receiveShadow=mesh.castShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
  return group;
}

// A handful of attached bunches replaces the regular field of large cones.
// The stems meet the timber on the underside of the vine canopy.
export function arborFruit(){
  const fruit=new MeshBuilder(),rng=mulberry32(406806),colors=[];
  const berry=new T.IcosahedronGeometry(1);
  berry.setAttribute('normal',berry.attributes.position.clone());
  const tint=(col,light=1)=>{
    const c=new T.Color(col).multiplyScalar(light);
    while(colors.length<3*fruit.count)colors.push(c.r,c.g,c.b);
  };
  for(let i=0;i<16;i++){
    const x=((i%8)-4)*.70,z=(i<8?-1:1)*(.59+1.18*rng());
    const stalk=.18+.14*rng(),size=.018+rng()*.008;
    const color=[0x493345,0x64526b,0x4a3347,0x727637,0x473753][i%5];
    fruit.push().translate(x,3.28-stalk,z);
    lathe(fruit,[[.004,-size*4],[.008,stalk]],5);
    tint(0x695d32);
    for(let j=0;j<15;j++){
      const row=Math.floor(j/4),a=j*Math.PI*.5+row*.78+x;
      const r=(1.22-.19*row)*size;
      fruit.push().translate(Math.cos(a)*r,-size*(1.39*row+.16*rng()),Math.sin(a)*r);
      fruit.scale(size,1.16*size,size).merge(berry).pop();
      tint(color,.72+.5*rng());
    }
    fruit.pop();
  }
  const g=fruit.geometry();
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}
