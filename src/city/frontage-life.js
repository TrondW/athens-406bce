// Hypothetical display boards beside active house fronts. See
// docs/AGORA_QUARTERS.md for evidence, chronology and exclusions.
import {Color,Mesh,MeshStandardMaterial,Float32BufferAttribute} from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {hashString,mulberry32} from '../core/rng.js';
import {RectIndex} from '../core/rect-index.js';
import {queryNearestRoad} from './athens_master_plan.js';
import {districtStreets,industrialApproaches} from './district-streets.js';
import {quarterApproaches} from './agora-layout.js';
import {zApproaches} from './kerameikos-z.js';
import {residentialReserves} from './residential-reserves.js';
import {fantasy} from '../data/period.js';

const trades=new Set(['produce','grain','stone','retail','textiles','leather','wine','pottery','smith','bread']);
const slots={
  2:[2.2,3.55,.6,-3.95],6:[-.7,5.2,-2.6,6.77],7:[-3.31,3.39],
  8:[-3.3,3.3,-2.55,2.55],13:[1.62,.3,3.29],
};

function keepClear(ctx){
  const fixed=new RectIndex(12);
  const reserve=({cx,cz,halfW,halfD,rotY})=>fixed.add(cx,cz,halfW,halfD,rotY);
  for(const list of [ctx.houseColliders,ctx.stairBases,ctx.siteBases,ctx.hillsideBases??[],ctx.yardBases??[]])for(const b of list){
    reserve(b);
    for(const part of b.fixtures??[])reserve(part);
  }
  for(const b of ctx.basementSpots)fixed.add(b.x,b.z,b.scaleX*.518,b.scaleZ*.518,b.rotY);
  for(const b of ctx.doorsteps)fixed.add(b.x,b.z,.55,.55,b.rotY);
  for(const list of [districtStreets,residentialReserves(),quarterApproaches,zApproaches,industrialApproaches]){
    for(const {width,pts} of list)for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i];
      fixed.add((x+u)/2,(z+v)/2,Math.hypot(x-u,z-v)/2+.24,width/2+.25,Math.atan2(z-v,u-x));
    }
  }
  return fixed;
}

// Test the full envelope against every protected entrance, landing,
// fixture and path before exposing a display to the pedestrian side.
export function frontagePlan(lots,ctx){
  const fixed=keepClear(ctx),result=[];
  const foundations=new Map(ctx.basementSpots.map(b=>[b.x+','+b.z,b]));
  for(const lot of lots){
    const {id,role,access,house:h,arch,spec}=lot;
    if(!access?.public||!slots[arch]||!trades.has(role))continue;
    const {rotY,scaleX,scaleZ}=h,c=Math.cos(rotY),s=Math.sin(rotY);
    const fw=ctx.archetypes[arch].wall.boundingBox.max.z*scaleZ;
    const plinth=foundations.get(h.x+','+h.z);
    const random=mulberry32(hashString('front:'+id)),options=slots[arch];
    const i=Math.floor(random()*options.length);
    for(let j=0;j<options.length;j++){
      const a=scaleX*options[(i+j)%options.length];
      if(spec.frontDoors.some(d=>Math.abs(a-scaleX*d.x)<scaleX*d.w/2+.68))continue;
      const b=Math.max(fw+(arch===8?.59:.47),plinth?plinth.scaleZ*.518+.31:0);
      const x=h.x+c*a+s*b,z=h.z-s*a+c*b;
      if(fixed.overlaps(x,z,.4,.255,rotY)||queryNearestRoad(x,z).clearance<1.23)continue;
      const feet=[-.30,.30].flatMap(u=>[-.125,.125].map(v=>ctx.atticaGround(x+c*u+s*v,z-s*u+c*v)));
      if(Math.max(...feet)-Math.min(...feet)>.245)continue;
      if(plinth&&plinth.y-Math.min(...feet)>1.64)continue;
      const y=Math.max(...feet)+.66+.11*random();
      // Flat display surface, legs independently reach the ground.
      result.push({x,y,z,rotY,role,id,feet});
      fixed.add(x,z,.5,.3,rotY);
      break;
    }
  }
  return result;
}

// Carry a palette index through MeshBuilder so lathes and planks share
// one vertex-colour draw per cell. No per-fruit materials or instances.
const colours=[
  0x835533,0xb17b4c,0x674728,0xbd6b43,0x342a27,0x9d6336,0xd9a454,
  0xe8ca92,0x7d8a38,0x6c4156,0x975933,0xc69255,0xbeb7a1,0xeee2c6,
  0x9d4031,0x48586a,0x45403a,0x886343,0xe8c478,
].map(c=>new Color(c));
const tint=i=>[i,0,0,0];
const board=(m,col,...p)=>boxC(m,...p,0,tint(col));
function spin(m,x,y,z,profile,n=10){
  m.push().translate(x,y,z);
  lathe(m,profile,n);
  m.pop();
}
function plate(m,x,z,c){
  spin(m,x,0,z,[[.055,0,c],[.06,.014,c],[.125,.051,c],[.125,.06,c],[.109,.06,c],[.09,.036,c],[0,.019,c]],12);
}
function jar(m,x,z,large,c){
  const size=large?1.22:.86;
  m.push().translate(x,0,z).scale(size,size,size);
  lathe(m,[[.065,0,c],[.067,.017,c],[.093,.09,c],[.105,.186,c],[.095,.225,c],[.049,.259,c],
    [.048,.321,c],[.064,.331,4],[.064,.346,4],[.041,.346,4],[.039,.27,4],[0,.25,4]],12);
  for(const sign of [-1,1]){
    board(m,c,sign*.093,.26,0,.021,.116,.028);
    board(m,c,sign*.074,.307,0,.053,.023,.028);
  }
  m.pop();
}

function display(m,{x,y,z,rotY,role,feet,id}){
  const r=mulberry32(hashString(id));
  m.push().translate(x,y,z).rotateY(rotY);
  let i=0;
  for(const u of [-.30,.30])for(const v of [-.125,.125]){
    const h=y-feet[i++]+.039;
    board(m,0,u,-h/2,v,.061,h,.061);
  }
  for(const sign of [-1,1]){
    board(m,2,0,-.16,.125*sign,.605,.053,.047);
    board(m,0,.30*sign,-.34,0,.061,.055,.28);
  }
  for(let k=0;k<3;k++)board(m,k===1?0:1,0,-.022,.128*(k-1),.74,.044,.125);
  if(role==='produce'||role==='grain'){
    // Shallow basket, woven rims. Mound and measure have no standard mark.
    spin(m,-.141,0,0,[[.109,0,5],[.126,.047,11],[.143,.088,5],[.158,.13,11],
      [.164,.141,5],[.162,.151,11],[.146,.15,11],[.141,.123,5],[0,.122,5]],14);
    if(role==='produce'){
      const color=r()>.5?9:8;
      for(let j=0;j<14;j++){
        const t=j*2.4,q=.11*Math.sqrt(j/14);
        spin(m,-.141+q*Math.cos(t),.134+(.112-q)*.38,q*Math.sin(t),[[.022,0,color],[.037,.028,color],[.019,.063,color],[.007,.079,8],[0,.079,8]],6);
      }
      plate(m,.169,.041,4);
    }else{
      spin(m,-.141,.128,0,[[.149,0,6],[.117,.046,18],[.047,.09,7],[0,.094,7]],13);
      spin(m,.15,0,.011,[[.102,0,3],[.105,.186,3],[.111,.193,4],[.092,.193,4],[.089,.015,3],[0,.017,4]],12);
      board(m,1,.134,.205,.03,.322,.023,.033);
    }
  }else if(role==='bread'){
    for(const [a,b] of [[-.204,0],[.063,-.04],[.245,.07]]){
      const radius=.098+r()*.029;
      spin(m,a,0,b,[[.72*radius,0,5],[radius,.02,6],[.95*radius,.044,6],[.45*radius,.066,11],[0,.069,11]],11);
    }
  }else if(role==='pottery'||role==='retail'||role==='wine'){
    const wine=role==='wine';
    jar(m,-.20,0,wine,wine?3:4);
    if(wine||role==='pottery')jar(m,.055,-.046,false,3);
    plate(m,wine?.228:.194,.05,4);
    if(role==='retail')plate(m,.025,-.06,3);
  }else if(role==='textiles'){
    for(let j=0;j<3;j++){
      const c=[14,13,15][j];
      board(m,c,-.06,.029+j*.06,0,.49,.057,.27);
      for(const side of [-1,1])board(m,7,-.06+.17*side,.031+j*.06,0,.013,.062,.276);
    }
    for(let j=0;j<3;j++)spin(m,.27,0,.1*(j-1),[[.042,0,3],[.022,.087,3],[0,.089,3]],5);
  }else if(role==='leather'){
    for(const a of [-.204,.056]){
      m.push().translate(a,0,0).scale(.48,1,1);
      spin(m,0,0,0,[[.141,0,2],[.14,.028,10],[0,.028,10]],12);
      for(const b of [-.06,.049]){
        for(const side of [-1,1])board(m,0,side*.115,.061,b,.021,.067,.025);
        board(m,0,0,.089,b,.246,.023,.026);
      }
      m.pop();
    }
    board(m,2,.248,.024,0,.085,.043,.245);
    board(m,16,.248,.055,.072,.018,.017,.145);
  }else{
    const stone=role==='stone';
    board(m,stone?13:16,-.172,.091,0,.275,.182,.241);
    board(m,stone?12:16,-.143,.22,0,.17,.076,.20);
    board(m,1,.132,.03,0,.038,.037,.329);
    board(m,16,.132,.052,-.114,.172,.084,.067);
    for(const u of [.244,.306])board(m,16,u,.02,.017,.031,.036,.241);
  }
  m.pop();
}

export function addFrontageLife(root,lots,ctx){
  if(fantasy)return [];
  const boards=frontagePlan(lots,ctx),batches=new Map();
  for(const item of boards){
    const key=Math.floor(item.x/192)+','+Math.floor(item.z/192);
    if(!batches.has(key))batches.set(key,new MeshBuilder());
    display(batches.get(key),item);
  }
  const material=new MeshStandardMaterial({name:'frontage-life',vertexColors:true,roughness:.86});
  for(const [key,builder] of batches){
    const g=builder.geometry(),a=g.attributes.aux,colors=new Float32Array(3*a.count);
    for(let i=0;i<a.count;i++)colours[a.getX(i)].toArray(colors,i*3);
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.deleteAttribute('aux');
    const mesh=new Mesh(g,material);
    mesh.name='Street boards '+key;
    mesh.userData.streetDetailMaxDist=72;
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  return boards;
}
