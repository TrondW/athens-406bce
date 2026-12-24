// Thompson, Hesperia 28 (1959), 99–102, pls. 16, 17, 20–22.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23
// Local coordinates run east and uphill from the NW corner. These are
// rectified fits to the published restoration. See docs/RECONSTRUCTION.md.
import {clayFloorMaterial} from '../materials/mortar.js';
import {declareFinish,declareWare} from '../materials/finish.js';
import {grows} from '../plants/year.js';
import {Group,Mesh,MeshStandardNodeMaterial,Color,Float32BufferAttribute,DoubleSide} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {yardHerb} from './yard-herbs.js';
import {MeshBuilder,boxC,lathe,triOut} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {buildSocle} from './house-socle.js';
import {mulberry32} from '../core/rng.js';
import {stoaFrame,blockYaw} from './district-streets.js';
import {furnish,fittingSize} from './home-fittings.js';
import {northExtra} from './home-plans.js';
import {paintHouse,ranksFrom} from './room-paint.js';
import {roomAt} from './quarter-rooms.js';
import {setDining} from './dining-rooms.js';
import {FloorWork} from '../arch/floor-work.js';
import {layPlain,plainFloors} from './picture-rooms.js';

export const housePoint=(x,z)=>stoaFrame(x-21,z+17);
// The two western courts are less secure. Omit the divided SW phase
// and the little southern annexes whose relation to the block is unclear.
export const northHouses=[
  {id:'agora-north-nw',rect:[0,0,11,10.8],court:[3.55,3.5,7.9,7.8],door:6.95,
    partitions:[[3.55,0,3.55,3.5],[7.9,0,7.9,3.5],[0,3.5,11,3.5,5.6],
      [3.55,3.5,3.55,7.8,6.95],[7.9,3.5,7.9,7.8,5.1],[0,7.8,11,7.8,6.8],[3.55,7.8,3.55,10.8]]},
  {id:'agora-north-ne',rect:[11,0,22,11.1],court:[14.2,3.5,19.1,8.05],door:3.1,
    partitions:[[18.55,0,18.55,3.5],[11,3.5,18.55,3.5,16.6],[11,8.05,22,8.05,17.7],
      [19.1,3.5,19.1,8.05,4.4],[15.35,8.05,15.35,11.1],[18.7,8.05,18.7,11.1],
      [19.1,5.25,22,5.25]],post:[14.2,5.775]},
  {id:'agora-north-sw',rect:[0,10.8,11,23],court:[3.35,14.1,7.8,18.7],door:13.05,
    partitions:[[3.35,10.8,3.35,23,13.05],[0,14.1,3.35,14.1,1.65],[3.35,14.1,7.8,14.1,5.4],[7.8,10.8,7.8,18.7,15.2],
      [0,18.7,11,18.7,6.1],[3.35,20.2,11,20.2,7.25],[7.8,20.2,7.8,23],[0,17.4,3.35,17.4,1.65]]},
  {id:'agora-north-se',rect:[11,11.1,22,23],court:[15.35,14.7,19.6,19.85],door:16.2,
    partitions:[[15.35,11.1,15.35,23,18.5],[11,14.7,22,14.7,17.9],[11,17.5,15.35,17.5,12.35],
      [19.6,14.7,19.6,19.85,16.2],[15.35,19.85,22,19.85,17.4],
      [19.05,11.1,19.05,14.7],[11,19.85,15.35,19.85,13.1],[19.6,17.65,22,17.65]]},
];
// INTERPRETATION: where household goods stood. The finds Thompson reports
// (five jar beds, two grills, nine loomweights in the SW house) are built
// below. Entry: [kind,x,z,turn], block coordinates. E: back to the west wall.
const E=Math.PI/2,W=-Math.PI/2,S=Math.PI;
export const northGoods=[
  {items:[['jars',.85,4.3,E],['stool',1.1,7.1],['louterion',4.2,4.3],['altar',5.7,5.7],
    ['kline',4.68,.88],['kline',6.75,.88],['table',5.0,1.95],['table',7.0,1.95],['chest',9.5,7.33,S],
    ['kline',10.25,5,W],['chest',9,3.95],['table',9,5.6],['shelf',10.63,6.9,W],
    ['loom',9.4,10.45,S],['basket',8.3,9.9],['stool',9.6,9.5],['pithos',4.3,10.1],['pithos',5.3,10.1]],
    pots:[['aic-87669',9.5,.56,7.33]]},
  {items:[['jars',20.9,1,W],['chest',19.25,.55],['louterion',15.0,7.38],['altar',18.3,5.7],
    ['loom',11.75,4.3,E],['basket',12.6,5],['stool',12.6,3.9],['quern',12,7.45,E],
    ['kline',13.2,.88],['kline',15.25,.88],['kline',17.3,.88],['kline',11.69,2.32,E],['table',13.5,1.95],['table',16.9,1.95],
    ['pithos',15.9,10.45],['pithos',16.9,10.45],['jars',18.1,10.2,W],['brazier',15.9,9]],
    pots:[['aic-84551',12.75,0,3.05,0,.8],['aic-65202',18.55,0,6.6]]},
  {items:[['stool',2.7,13.3],['brazier',4.6,12],['jars',6.9,11.55],['shelf',5.4,11.22],
    ['louterion',4,17.9],['altar',6.6,17.3],['pithos',7.1,13.5],
    ['kline',10.3,13,W],['chest',9,11.55],['table',9.3,13.2],['mat',9.3,16],['kline',10.3,17,W],
    ['pithos',9.9,22.1],['jars',8.6,22.3,S],['toolbench',5,22.25,S]],
    pots:[['aic-111044',9,.56,11.55],['aic-4182',8.8,.56,11.55]]},
  {items:[['jars',20.9,15.3,W],['louterion',18.9,19.1],['altar',17.3,17.4],['brazier',16,15.4],
    ['kline',12.3,11.85],['kline',14.4,11.85],['kline',11.7,13.5,E],['table',13,13.1],['table',14.5,13],
    ['loom',11.55,16,E],['basket',12.5,16.7],['stool',12.7,15.4],['chest',13.8,15.2],
    ['quern',11.7,18.7,E],['pithos',11.75,22.1],['pithos',12.8,22.1],
    ['kline',21,21.4,W],['chest',19,22.35,S],['jars',16,22.1,E],['shelf',17.6,22.45,S]],
    pots:[['aic-84551',17.9,0,12.6,.3,.8],['aic-158',13.8,.56,15.2]]},
];
northGoods.forEach((home,i)=>home.items.push(...northExtra[i]));
northGoods.forEach((home,i)=>setDining(['agora-north-nw','agora-north-ne','agora-north-sw','agora-north-se'][i],home));
// Rooms as the partitions make them; the one with the court in it is a yard.
const northPlans=northHouses.map(h=>({wings:[{rect:h.rect,partitions:h.partitions.map(q=>q.slice(0,4))}]}));
const northRoom=i=>{
  const plan=northPlans[i],[a,b,d,e]=northHouses[i].court,rank=ranksFrom(northGoods[i].items,(u,v)=>roomAt(plan,u,v)),yard=roomAt(plan,(a+d)/2,(b+e)/2);
  return (u,v)=>{const k=roomAt(plan,u,v);return k<0?null:{id:'room-'+k,...(k===yard?{rank:1,colour:'yard'}:rank(k))}};
};
// Every wall of the block: [x,z,u,v,door,thickness,exterior,house,shared].
// door is the coordinate of the opening along the wall.
export function northWalls(){
  return northHouses.flatMap(({rect:[x,z,u,v],partitions,door},i)=>{
    const outside=x===0?.22:21.78,list=[[outside,z,outside,v,door,.44,true,i]];
    if(!x)list.push([11,z,11,v,null,.45,true,i,true]);
    if(!z)list.push([x,.22,u,.22,null,.44,true,i]);
    else list.push([x,22.78,u,22.78,null,.44,true,i],[x,z,u,z,null,.41,true,i]);
    for(const [x0,z0,x1,z1,gap] of partitions)list.push([x0,z0,x1,z1,gap??null,.33,false,i]);
    return list;
  });
}
function colliders(i,floorY,minY,maxY){
  const parts=[];
  const add=(x,z,halfW,halfD)=>{
    const [cx,cz]=housePoint(x,z);
    parts.push({cx,cz,halfW,halfD,rotY:blockYaw,minY,maxY});
  };
  for(const [x,z,u,v,door,T,exterior,house] of northWalls()){
    if(house!==i)continue;
    const vertical=x===u,a=vertical?z:x,b=vertical?v:u,half=exterior?.6:.52;
    const pieces=door===null?[[a,b]]:[[a,door-half],[door+half,b]];
    for(const [s,t] of pieces){
      if(t-s<.03)continue;
      if(vertical)add(x,(s+t)/2,T/2,(t-s)/2);else add((s+t)/2,z,(t-s)/2,T/2);
    }
  }
  for(const [kind,x,z,turn=0] of northGoods[i].items){
    const size=fittingSize[kind];
    if(!size)continue;
    const [w,d]=Math.abs(Math.sin(turn))>.7?[size[1],size[0]]:size;
    add(x,z,w,d);
  }
  return parts;
}
// The beaten floor under a visitor inside one of the four houses, or null.
let floors;
let corner;
export function northFloor(x,z,ground){
  corner??=[...housePoint(0,0),Math.cos(blockYaw),Math.sin(blockYaw)];
  const c=corner[2],s=corner[3],dx=x-corner[0],dz=z-corner[1];
  const u=dx*c-dz*s,v=dx*s+dz*c;
  if(u<=0||u>=22||v<=0||v>=23)return null;
  floors??=northBases(ground).map(b=>b.floorY);
  const i=northHouses.findIndex(({rect:[a,b,d,e]})=>u>=a&&u<=d&&v>=b&&v<=e);
  return i<0?null:floors[i];
}

export function northBases(ground){
  return northHouses.map(({id,door,rect:[x,z,u,v]})=>{
    const [cx,cz]=housePoint((x+u)/2,(z+v)/2);
    const heights=[x,u].flatMap(a=>[z,v].map(b=>ground(...housePoint(a,b))));
    // Set the entrance slightly above the lane, with the rear rooms
    // against the uphill cut. A single high pad creates a staircase
    // taller than the wall base and obstructs the neighbouring lane.
    const edge=ground(...housePoint(x===0?x:u,door));
    // refineNorthTerrain cuts the uphill interior below floorY, so keep the
    // doorway threshold at 1-2 low Classical steps (0.30-0.34 m) above lane grade.
    const floorY=Math.min(edge+(id==='agora-north-sw'?.34:.30),Math.max(...heights)+.15);
    const minY=Math.min(...heights)-.48,maxY=floorY+4.1;
    return {id,cx,cz,floorY,west:x===0,north:z===0,halfW:(u-x)/2,halfD:(v-z)/2,rotY:blockYaw,
      minY,maxY,collisionParts:colliders(northHouses.findIndex(h=>h.id===id),floorY,minY,maxY)};
  });
}

export function northSteps(ground){
  return northBases(ground).map(({floorY},i)=>{
    const {rect,door}=northHouses[i];
    const [cx,cz]=housePoint(rect[0]===0?-.53:22.53,door);
    return {walkableSteps:true,cx,cz,halfW:.53,halfD:.76,rotY:blockYaw,minY:floorY-1.6,maxY:floorY+.07};
  });
}

export function buildNorthBlock(ground){
  const group=new Group(),random=mulberry32(195817);
  group.name='Areopagus · north block';
  group.userData.finds=northHouses.map(h=>h.id);
  const [X,Z]=housePoint(0,0);
  group.position.set(X,0,Z);group.rotation.y=blockYaw;
  const layers=new Map(),shade=new Color();
  function layer(name,color){
    if(!layers.has(name))layers.set(name,new MeshBuilder());
    const b=layers.get(name);
    shade.set(color).multiplyScalar(.91+random()*.14);
    // Store tint separately from the bevel flags.
    (b.tints??=[]).push([b.count,shade.r,shade.g,shade.b]);
    return b;
  }
  const timber=()=>layer('timber',0x79553b),stone=()=>layer('fieldstone',random()<.5?0x918b7e:0x9f998e);
  const heights=northBases(ground).map(b=>b.floorY);
  function wall(x,z,u,v,door,base,top,color,thickness=.43,exterior=false){
    const vertical=x===u,len=vertical?v-z:u-x;
    const at=(t,y)=>vertical?[x,y,z+t]:[x+t,y,z];
    function beam(b,start,end,low,high,w,bevel=.013){
      if(end<=start||high<=low)return;
      boxC(b,...at((start+end)/2,(low+high)/2),vertical?w:end-start,high-low,vertical?end-start:w,bevel);
    }
    const mid=door==null?null:door-(vertical?z:x),half=exterior?.69:.52;
    const perimeter=vertical?(x<1||x>21):(z<1||z>22);
    const pieces=mid===null?[[0,len]]:[[0,mid-half],[mid+half,len]];
    const plaster=()=>layer('mudbrick-plaster',color);
    for(const [a,b] of pieces){
      if(b<=a)continue;
      const low=exterior?base-3:base-.16;
      beam(layer('fieldstone',0x625e54),a,b,low,base+.34,thickness-.04);
      // Face only the exposed edge with polygonal stones and stacks.
      // A lower continuous core takes the load inside the slope.
      if(perimeter){
        const sign=vertical?(x<1?-1:1):(z<1?-1:1);
        const depth=thickness*.5;
        const rocks=stone().push().translate(x,0,z).rotateY(vertical?Math.PI/2:0);
        for(let j=0;j<6;j++){
          const high=base+.36-.405*j;
          const u=vertical?-b:a,v=vertical?-a:b;
          const side=sign>0?depth:-depth;
          buildSocle({min:[u,high-.406,side-.03],max:[v,high,side+.03]},random,
            (p,q,r,t,edge)=>rocks.triP(p.toArray(),q.toArray(),r.toArray(),[.76+.4*t-.07*edge,0,0,0]));
        }
        rocks.pop();
      }else beam(stone(),a,b,base-.04,base+.36,thickness+.015);
      // Plaster is cut square, so no groove shows where coats meet.
      beam(plaster(),a,b,base+.34,top,thickness,0);
    }
    if(mid===null)return;
    const lintel=base+1.99;
    beam(plaster(),mid-half,mid+half,lintel+.15,top,thickness,0);
    beam(timber(),mid-half-.13,mid+half+.13,lintel,lintel+.16,thickness+.05);
    for(const sign of [-1,1]){
      const axis=mid+sign*(half-.055);
      beam(timber(),axis-.056,axis+.056,base,lintel,thickness+.025);
    }
    if(exterior){
      const tread=()=>layer('fieldstone-steps',0x918b7e);
      beam(tread(),mid-half-.09,mid+half+.09,base-2.85,base+.065,thickness+.19,0);
      // The leaf stands open inward on its left jamb, ledged and studded.
      const inward=x<11?1:-1,hinge=z+mid-half+.15;
      for(let k=0;k<7;k++)boxC(timber(),x+inward*(.24+k*.17),(base+.045+lintel)/2,hinge,
        .166,lintel-base-.045,.075,.007);
      for(const y of [.34,1.68]){
        boxC(timber(),x+inward*.75,base+y,hinge+.052,1.14,.1,.035,.004);
        for(let k=0;k<7;k++)boxC(layer('forged-iron',0x3d342e),x+inward*(.24+k*.17),base+y,hinge+.074,.028,.028,.014,.004);
      }
      const direction=x<1?-1:1;
      // The first stone beds into the crossfall of the lane. Set its
      // rise from the lower corner so the uphill end can run into soil.
      const outside=Math.min(...[-.72,.72].map(side=>ground(...housePoint(x+direction*1.27,door+side))));
      const steps=Math.max(1,Math.ceil((base-outside+.065)/.185)-1);
      for(let i=0;i<steps;i++){
        const y=base+.065-(i+1)*(base+.065-outside)/(steps+1);
        const treadX=x+direction*(.30+(i+.5)*.97/steps);
        const treadD=.97/steps+.004;
        // Overlap the square tread edges under the riser. A bevel here
        // breaks the walking sampler at the joint between two steps.
        boxC(tread(),treadX,y-.63,door,treadD,1.26,1.51,0);
        if(steps>=3){
          // Stepped flanking cheek walls (parotids) keep steep lane flights enclosed.
          const cheekTop=y+(i===steps-1?.13:.21);
          const cheekBot=y-1.26;
          for(const side of [-1,1]){
            boxC(tread(),treadX,(cheekTop+cheekBot)*.5,door+side*.83,treadD,cheekTop-cheekBot,.15,.01);
          }
        }
      }
    }
  }
  // Four independent roof falls leave the court open. Rounded cover
  // tiles break the silhouette and short rafter tails show at the eaves.
  function roof(x,z,u,v,h,axis,dir,tint,color){
    const L=axis?v-z:u-x,D=axis?u-x:v-z;
    const angle=.18*dir;
    const rotate=b=>b.push().translate((x+u)/2,h+D*.09,(z+v)/2)
      .rotateY(axis?Math.PI/2:0).apply(rotation.makeRotationX(angle));
    const clay=()=>layer('terracotta',tint);
    const depth=D/Math.cos(angle)+.28;
    // Continue the high wall up to the rafters. Close the triangular
    // verges where end walls meet the sloping clay beds.
    const cheek=layer('mudbrick-plaster',color).push().translate((x+u)/2,h,(z+v)/2)
      .rotateY(axis?Math.PI/2:0);
    const rise=D*Math.tan(.18),back=-dir*(D/2-.22);
    boxC(cheek,0,(rise-.43)/2,back,L,rise+.36,.409,.009);
    for(const side of [-1,1]){
      const edge=side*(L/2-.01);
      triOut(cheek,[edge,-.04,dir*D/2],[edge,-.04,-dir*D/2],
        [edge,rise-.04,-dir*D/2],[side,0,0]);
      boxC(cheek,edge-side*.1,-.15,0,.196,.26,D);
    }
    cheek.pop();
    const bed=rotate(clay());
    boxC(bed,0,0,0,L,.1,depth,.014);bed.pop();
    const n=Math.ceil(L/.47);
    for(let i=0;i<n;i++){
      const a=((i+.5)/n-.5)*L;
      const rafter=rotate(timber());
      boxC(rafter,a,-.119,0,.11,.14,depth+.04,.009);rafter.pop();
      const cover=rotate(clay());
      boxC(cover,a,.078,0,.105,.079,depth+.02,.028);cover.pop();
    }
    for(let d=-depth/2+.61;d<depth/2;d+=.61){
      const rim=rotate(clay());boxC(rim,0,.052,d,L,.022,.042);rim.pop();
    }
  }
  const rotation=group.matrix.clone();
  northHouses.forEach(({rect:[x,z,u,v],court:[a,b,d,e],post},i)=>{
    const base=heights[i],high=base+2.955,color=[0xdecaa5,0xe4d4b7,0xcbb28b,0xe2caa0][i];
    const tint=[0xb06e50,0xbb815d,0xa77050,0xad6042][i];
    boxC(layer('earth',0xb49d74),(u+x)/2,base-.14,(z+v)/2,u-x,.28,v-z);
    // One continuous central spine, and one transverse divider per pair.
    for(const [x0,z0,x1,z1,gap,T,exterior,house,shared] of northWalls()){
      if(house!==i)continue;
      wall(x0,z0,x1,z1,gap,base,shared?Math.max(base,heights[i+1])+2.955:exterior?high:base+2.79,color,T,exterior);
    }
    group.add(furnish(northHouses[i].id,northGoods[i].items,()=>base,5100+i,northGoods[i].pots));
    const inside=northWalls().filter(w=>w[7]===i||w[8]&&w[7]===i-1).map(([x0,z0,x1,z1,gap,T,exterior,house,shared])=>({a:[x0,z0],b:[x1,z1],half:T/2,
      top:shared?Math.max(heights[house],heights[house+1])+2.955:heights[house]+(exterior?2.955:2.79),
      openings:gap===null?[]:[[Math.abs(gap-(x0===x1?z0:x0)),1.05,heights[house]+1.99]],
      sides:exterior?[((x+u)/2-x0)*(z0-z1)+((z+v)/2-z0)*(x1-x0)>0?1:-1]:[1,-1]}));
    const painted=paintHouse(northHouses[i].id,inside,()=>base,northRoom(i));if(painted)group.add(painted);
    for(const o of layPlain(new FloorWork(base),plainFloors[northHouses[i].id],inside).meshes(northHouses[i].id+':fittings')){o.userData.streetDetailMaxDist=48;group.add(o)}
    if(post){
      boxC(stone(),post[0],base+.11,post[1],.43,.22,.43,.018);
      boxC(timber(),post[0],base+1.49,post[1],.215,2.62,.215,.013);
      boxC(timber(),post[0],base+2.78,post[1],.23,.16,e-b,.01);
    }
    roof(x,z,a,v,base+2.97,true,1,tint,color);
    roof(d,z,u,v,base+2.97,true,-1,tint,color);
    roof(a,z,d,b,base+2.97,false,1,tint,color);
    roof(a,e,d,v,base+2.97,false,-1,tint,color);
  });
  // Five beds are attested, their contents and profiles are conjectural.
  for(const [x,z] of [[.89,15],[2.44,15],[1.68,15.77],[.89,16.55],[2.44,16.55]]){
    const pot=layer('pottery',0xa86139).push().translate(x,heights[2],z);
    lathe(pot,[[.21,-.09],[.34,.23],[.445,.72],[.39,.94],[.25,1.03],[.27,1.1],[.21,1.1],[.205,.99],[.32,.83],[0,.27]],20);
    pot.pop();
  }
  // Plate 22e. Model the two grills separately from the jar store.
  const grill=layer('pottery',0x924c32).push().translate(1.36,heights[2],12.2);
  lathe(grill,[[.145,0],[.165,.06],[.145,.06],[.132,.014],[0,.014]],22);
  grill.pop();
  boxC(grill,1.79,heights[2]+.015,12.3,.19,.03,.235,.008);
  for(let i=0;i<5;i++)boxC(grill,1.79,heights[2]+.039,12.21+i*.044,.19,.022,.019,.004);
  // Nine finds from a street room. The line and profiles suggest a
  // stored set, without adding a permanent loom or a textile workshop.
  for(let i=0;i<9;i++){
    const weight=layer('pottery',0xb67650).push().translate(.68+.154*i,heights[2],11.27+.055*random());
    lathe(weight,[[.049,0],[.047,.014],[.023,.098],[.009,.103],[0,.103]],7);
    weight.pop();
  }
  const plants=[];
  northHouses.forEach(({court:[x,z,u,v]},i)=>{
    for(const [a,b] of [[x+.38,z+.36],[u-.43,v-.4]])for(let j=0;j<5;j++){
      const size=.31+random()*.53;
      plants.push(yardHerb(j?'grass':'mallow').scale(size,size,size).rotateY(random()*6.28)
        .translate(a+(random()-.5)*.39,heights[i]-.023,b+(random()-.5)*.36));
    }
  });
  const herbs=new Mesh(mergeGeometries(plants),grows(declareFinish(new MeshStandardNodeMaterial({
    name:'areopagus-grass',vertexColors:true,side:DoubleSide,roughness:.88}),{kind:'leaf'}),'grass'));
  herbs.name='areopagus-court-herbs';herbs.userData.streetDetailMaxDist=55;
  herbs.receiveShadow=true;group.add(herbs);
  for(const [name,b] of layers){
    const g=b.geometry(),colors=new Float32Array(b.count*3);
    b.tints.forEach(([start,r,g,blue],i)=>{
      const end=b.tints[i+1]?.[0]??b.count;
      for(let j=start;j<end;j++){
        const k=name==='fieldstone'?(b.A.array[j*4]||1):1;
        colors.set([r*k,g*k,blue*k],3*j);
      }
    });
    g.deleteAttribute("aux");
    ensureStoneUV(g);
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    // The one earthen layer here is the floor of the rooms.
    const mat=name==='earth'?clayFloorMaterial():new MeshStandardNodeMaterial({name:'areopagus-'+name,vertexColors:true,roughness:.89});
    if(name!=='earth')declareWare(mat,name);
    const mesh=new Mesh(g,mat);mesh.name='areopagus-'+name;
    if(name==='fieldstone-steps'){
      mesh.userData.walkable=true;
      mesh.userData.walkableMaxLift=1.35;
    }
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
