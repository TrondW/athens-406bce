import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {floristBasket,tiedSack} from '../city/flower-dressing.js';
import {harvest} from '../city/market-wares.js';
import {HERO_ENTERABLE_BUILDINGS} from '../streaming/hero-buildings.js';

// This apron is steeper than the walking sampler indicates. Align local
// up before turning the load, so a wide foot rests on the same tangent
// plane all the way round. Keep Euler angles for the existing prop pools.
const up=new T.Vector3(0,1,0);
export function streetPose(ground,x,z,turn,sc=1,offset=-.003){
  const r=.11;
  const normal=new T.Vector3(ground(x-r,z)-ground(x+r,z),2*r,ground(x,z-r)-ground(x,z+r)).normalize();
  const q=new T.Quaternion().setFromUnitVectors(up,normal).multiply(new T.Quaternion().setFromAxisAngle(up,turn));
  const rotation=new T.Euler().setFromQuaternion(q);
  return {x,y:ground(x,z)+offset,z,rx:rotation.x,ry:rotation.y,rz:rotation.z,sc};
}

// Offsets along and out from the frontage, then scale and yaw relative
// to that frontage. Leave room for the full metre-wide chests.
// Pull the wide basket toward the stool where the corner is tight.
const basketLot=(u,v)=>[
  ['woodenStool1',-.93,-.16,.94,.21],['wickerBasket1',-.12,-.20,1.02,.13],
  ['wickerBasket2',u,v,.98,-.12],['antiqueVases',.91,-.16,.92,.2],
];
const lots={
  pottery:[['antiqueVases',-.80,-.18,1.02,.22],['ceramicVase2',.13,-.31,.96,1.38],
    ['ceramicVase3',.92,-.28,.92,-.18],['woodenCrate2',-.07,.59,.96,.09]],
  basket:basketLot(.25,.60),
  nikias:basketLot(-.72,.48),
  bakery:[['woodenBucket1',-.72,-.21,.94,.8],['wickerBasket1',.01,-.23,1.04,.12],
    ['wickerBasket2',.78,-.20,1.06,-.08],['woodenCrate1',.14,.65,.98,.09]],
  wine:[['barrels',-.72,-.26,.86,.3],['barrels2',.12,-.26,.82,1.1],
    ['jugs',.09,.46,.96,-.5],['woodenStool1',1.02,-.04,.95,.4]],
  amphora:[['antiqueVases',-.70,-.17,1.04,.2],['ceramicVase4',.12,-.32,.94,.8],
    ['brassVase2',.78,-.05,.92,-.4],['woodenCrate1',-.12,.59,.92,.15]],
};

// Work in each building's frame. Each lot gives the contents, distance
// past the corner and depth from the facade. Vary those two distances
// to keep the wider loads on a single grade, clear of both stair flights.
export function shopfronts(){
  const stock=[],braziers=[],loads=[];
  const benches=[{x:229.95,z:56.24,ry:.021}]; // Along the north wall of Choragos House.
  for(const [id,left,right,seat,fire] of [
    // The road turns across this corner. Keep the bench and the
    // basket lot together farther along the north return wall.
    ['house-of-nikias',['nikias',1.79,-3.635],null,true,[-1]],
    ['pottery-of-euphronios',['pottery',1.84,.52],['pottery',2.04,.22],true,[-1,1]],
    ['bakery-of-kriton',['bakery'],['bakery',1.69,1.17],false,[1]],
    ['weavers-house',['basket'],['amphora'],true,[1]],
    ['tripods-kapeleion',['wine'],['wine'],true,[-1]],
    ['olive-press-house',['wine',1.94,1.02],['amphora',1.79,.82],false,[1]],
    ['sculptors-atelier',['pottery'],['basket'],true,[-1]],
  ]){
    const {x,z,w,d,rotY}=HERO_ENTERABLE_BUILDINGS.find(h=>h.id===id);
    const c=Math.cos(rotY),s=Math.sin(rotY),west=rotY>0;
    const at=(u,v)=>[x+c*u+s*(d/2+v),z-s*u+c*(d/2+v)];
    for(const [side,lot] of [[-1,left],[1,right]])if(lot){
      // Leave a level approach beyond the foot of the three west flights.
      const [kind,along=west&&side>0?2.84:1.84,depth=.62]=lot;
      loads.push(at(side*(w/2+along),depth+.12));
      for(const [pool,u,v,sc,delta] of lots[kind]){
        const point=at(side*(w/2+along+u),depth+v);
        stock.push([pool,...point,rotY+side*delta,sc]);
      }
    }
    if(seat){
      const [offset,depth]=id==='house-of-nikias' ? [.58,-5.65] : [.82,-2.25];
      const [bx,bz]=at(-w/2-offset,depth);
      benches.push({x:bx,z:bz,ry:rotY-Math.PI/2});
    }
    for(const side of fire){
      const depth=west?2.27:({'olive-press-house':.78,'house-of-nikias':.94}[id]??1.34);
      braziers.push(at(side*(w/2+(west?1.15:-.72)),depth));
    }
  }
  return {stock,benches,braziers,loads};
}

// The loading alley between the two courtyards. Keep the steps and
// bench clear and leave the centre of the lane open for deliveries.
export const deliveryStock=[
  ['antiqueVases',226.14,50.10,-1.2,1.04],
  ['ceramicVase4',226.36,50.79,-.60,.94],
  ['brassVase2',226.12,51.15,-1.8,.92],
  ['woodenCrate1',225.34,50.42,-1.25,.92],
  ['chairs',225.10,51.80,-1.1,.95],
  ['wickerBasket1',226.95,50.07,.55,.96],
  ['wickerBasket2',227.55,50.67,1.85,.88],
  ['wickerBasket2',224.49,54.66,1.65,.90],
  ['ceramicVase3',225.14,54.72,1.66,.90],
  ['woodenCrate1',223.62,55.18,.14,.88],
  ['wickerBasket2',224.70,56.135,.85,.94],
  ['woodenStool1',225.40,56.37,.45,.96],
  ['woodenCrate1',224.89,55.34,-.04,.86],
  ['ceramicVase2',223.11,57.09,.42,.92],
  ['wickerBasket1',222.62,56.36,1.55,.90],
  ['ceramicPot',226.93,54.66,1.35,.88],
  ['barrels',226.83,55.58,.25,.86],
  ['barrels2',227.92,55.30,1.05,.82],
  ['jugs',227.395,55.96,-.55,.96],
  ['woodenStool1',228.32,55.88,.55,.95],
];

export const handbarrow={x:222,z:58,ry:.30};
export const packDonkey={x:228.30,z:53,ry:-2.05,sc:.96};
export const tripodsCarts=[
  {x:234.18,z:-43.80,rotY:-.14,tripods:true},
  {x:238.20,z:-72.40,rotY:-.11,tripods:true},
];
export function tripodsCrowdBuffers({animals=true}={}){
  const {benches,braziers,loads}=shopfronts();
  return [
    ...benches.map(({x,z})=>[x,z,1.65]),
    ...braziers.map(([x,z])=>[x,z,.97]),
    ...loads.map(([x,z])=>[x,z,1.83]),
    ...tripodsCarts.map(({x,z})=>[x,z,2.4]),
    ...(animals?[[packDonkey.x,packDonkey.z,1.55]]:[]),
  ];
}
const sacks=[
  [0xbfaa82,225.96,56.28,.4,.91],
  [0xb59a6c,226.00,55.67,1.8,.96],
  [0x9b8665,226.50,56.115,2.4,.84],
];
const baskets=[['olive',226.94,50.75,.96],['pomegranate',225.75,54.86,.94]];

// Ground footprints measured from the local prop scans. Fit the long
// faces of the chests, benches and panniers instead of closing the aisles
// with the circular buffers used by moving crowds.
const crate=[.54,.27,.46],vase=[.28,.28,.76];
const bounds={
  woodenCrate1:crate,woodenCrate2:crate,woodenStool1:[.24,.24,.48],chairs:[.29,.30,.48],
  wickerBasket1:[.29,.29,.52],wickerBasket2:[.35,.35,.32],woodenBucket1:[.14,.13,.42],
  antiqueVases:vase,ceramicVase2:vase,ceramicVase3:vase,ceramicVase4:[.25,.25,.42],
  brassVase2:[.11,.11,.56],jugs:[.10,.08,.42],ceramicPot:[.42,.32,.48],
  barrels:[.40,.36,.82],barrels2:[.37,.34,1],
};
export function tripodsObstacles(world,heightAt,{animals=true}={}){
  const {stock,benches,braziers}=shopfronts();
  function box(tag,x,z,rotY,scale,[w,d,h]){
    const y=heightAt(x,z);
    world.addOBB({cx:x,cz:z,rotY,halfW:w*scale,halfD:d*scale,
      minY:y-.36,maxY:y+h*scale+.12,tag:'prop:'+tag,blocksCamera:false});
  }
  function round(tag,cx,cz,radius,h){
    const y=heightAt(cx,cz);
    world.addCylinder({cx,cz,radius,minY:y-.36,maxY:y+h+.12,tag:'prop:'+tag,blocksCamera:false});
  }
  for(const {x,z,ry} of benches)box('bench',x,z,ry,1,[.98,.29,.565]);
  for(const [x,z] of braziers)round('brazier',x,z,.36,1.21);
  for(const [pool,x,z,ry,sc] of [...stock,...deliveryStock])box('stock',x,z,ry,sc,bounds[pool]);
  for(const [,x,z,,sc] of sacks)round('stock',x,z,.29*sc,.625*sc);
  for(const [,x,z,sc] of baskets)round('stock',x,z,.224*sc,.37*sc);
  if(animals){
    const {x,z,ry,sc}=packDonkey;
    box('pack-donkey',x,z,ry,sc,[.466,.642,1.25]);
  }
  const cart=handbarrow;
  box('cart',cart.x,cart.z,cart.ry,1,[.62,.66,1.48]);
  for(const side of [-1,1]){
    const c=Math.cos(cart.ry),s=Math.sin(cart.ry);
    box('cart',cart.x+side*.35*c+1.21*s,cart.z-side*.35*s+1.21*c,cart.ry,1,[.033,.55,.52]);
  }
  for(const {x,z,rotY} of tripodsCarts){
    box('cart',x,z,rotY,1,[1.07,1.325,1.8]);
    for(const side of [-1,1]){
      const c=Math.cos(rotY),s=Math.sin(rotY);
      box('cart',x+side*.44*c+2.35*s,z-side*.44*s+2.35*c,rotY,1,[.05,1.025,.93]);
    }
  }
}

export function marketDelivery(pools,ground){
  for(const [pool,...placement] of deliveryStock)pools[pool].push(streetPose(ground,...placement));
  const parts=[];
  function place(geometry,hex,x,z,turn,sc){
    const {position,color}=geometry.attributes;
    const paint=new T.Color(hex),c=new T.Color(),rgb=[];
    for(let i=0;i<position.count;i++){
      if(color)c.fromBufferAttribute(color,i);else c.setRGB(1,1,1);
      const y=position.getY(i);
      c.multiply(paint).multiplyScalar(.62+.38*T.MathUtils.smoothstep(y,0,.09)).toArray(rgb,3*i);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    const {y,rx,ry,rz}=streetPose(ground,x,z,turn,sc);
    geometry.scale(sc,sc,sc).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
    parts.push(geometry.translate(x,y,z));
  }
  for(const load of sacks)place(tiedSack(true),...load);
  for(const [kind,x,z,scale] of baskets){
    const {basket,crop}=floristBasket(kind);
    place(basket,0xb98b55,x,z,.36,scale);
    place(crop,harvest[kind],x,z,.36,scale);
  }
  const goods=new T.Mesh(mergeGeometries(parts),new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.84}));
  goods.name='r38:tripods-delivery';
  goods.castShadow=goods.receiveShadow=true;
  goods.userData.streetDetailMaxDist=85;
  return goods;
}
