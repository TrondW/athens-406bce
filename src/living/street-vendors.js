import {declareRole} from '../core/roles.js';
import {vendorDisplay} from './vendor-display.js';
// Small curbside counters on the four arterial roads, distinct from the
// wider Agora pitches. Everything is fitted in the frame's local metres.
// The merchandise is illustrative. Nothing is placed on the walking lane.
import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {handledAmphora,linenRoof,skyphos} from '../city/market-frames.js';
import {marketLamp,harvest} from '../city/market-wares.js';
import {floristBasket,tiedSack} from '../city/flower-dressing.js';

const top=.93, across=1.65, front=1.10, rear=-1.05;
const {sin,cos}=Math;

// Sloping side rails carry the cloth at the same height as the lintels.
// At the centre the woven surface bellies down between the four timbers.
export function vendorShade(){
  const g=linenRoof(1,[across*2,front-rear,3.008,2.728]);
  return g.translate(0,0,(front+rear)/2);
}

export function vendorFrame(){
  const parts=[];
  const board=(w,h,d,x,y,z,rx=0)=>parts.push(
    new RoundedBoxGeometry(w,h,d,1,.006).rotateX(rx).translate(x,y,z));
  for(const [z,y] of [[front,2.66],[rear,2.94]]){
    board(3.44,.09,.09,0,y,z);
    for(const sign of [-1,1])board(.11,y+.75,.11,sign*across,(y-.75)/2,z);
  }
  const slope=Math.atan2(.28,front-rear);
  for(const sign of [-1,1]){
    board(.08,.08,Math.hypot(front-rear,.28),sign*across,2.80,(front+rear)/2,slope);
    // Open trestle, four through-legs, pegged rails and a low stretcher.
    const x=sign*1.22;
    for(const z of [-.129,.489])board(.093,1.42,.093,x,.084,z);
    board(.108,.069,.811,x,.8295,.18);
    board(.075,.082,.687,x,.251,.18);
    board(2.36,.094,.058,0,.745,.18+sign*.309);
  }
  board(2.415,.089,.083,0,.251,.18);
  for(let i=0;i<5;i++)board(2.744+.012*sin(i*4),.066,.169,.004*cos(i*3),top-.033,.18+(i-2)*.172);
  return mergeGeometries(parts);
}

// Capture the exact painted and scaled frame transform for the collision
// world before any instance arrays are reordered for culling.
export function vendorObstacles(matrix){
  const e=matrix.elements, rotY=Math.atan2(e[8],e[10]);
  const sx=Math.hypot(e[0],e[2]), sz=Math.hypot(e[8],e[10]);
  const at=(x,z,w,d)=>({x:e[12]+x*e[0]+z*e[8],z:e[14]+x*e[2]+z*e[10],rotY,w:sx*w,d:sz*d});
  return [at(0,.18,2.75,.86),...[-across,across].flatMap(x=>[front,rear].map(z=>at(x,z,.13,.13)))];
}

// One draw per trade. Use the existing cup, lamp, fruit and sack shapes
// and preserve their local colour variation under a common shop tint.
export function vendorStock(trade){
  const parts=[];
  function place(g,tint,x,z,turn,scale=1){
    const {position:p,color:c}=g.attributes;
    const base=new T.Color(tint),paint=new T.Color(),pigment=new T.Color(),colors=[];
    for(let i=0;i<p.count;i++){
      const h=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i));
      paint.copy(base);
      if(c)paint.multiply(pigment.fromBufferAttribute(c,i));
      if(g.userData.fired){
        if(h<.041||h>.889||Math.abs(h-.589)<.018)
          paint.set(0x37221c);
        paint.multiplyScalar(.98+.075*sin(76*h+3*a));
      }
      paint.multiplyScalar(.65+.35*T.MathUtils.smoothstep(h,.001,.048)).toArray(colors,i*3);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    parts.push(g.scale(scale,scale,scale).rotateY(turn).translate(x,top,z));
  }
  function amphora(x,z,turn,scale,tint){
    const jar=handledAmphora();
    jar.userData.fired=true;
    place(jar,tint,x,z,turn,scale);
  }
  function hamper(kind,x,z,scale){
    const {basket,crop}=floristBasket(kind);
    place(basket,0xc08b4d,x,z,0,scale);
    place(crop,harvest[kind],x,z,0,scale);
  }
  if(trade==='potter'){
    amphora(-1.079,.117,.21,.63,0xc66f44);
    amphora(-.656,.066,-.6,.47,0xd49759);
    amphora(-.786,.392,.87,.339,0xae5637);
    for(let j=0;j<5;j++)place(skyphos(),0xffffff,
      -.279+j*.149,.254+.072*cos(3*j),.56*sin(j*3));
    for(let j=0;j<3;j++)place(marketLamp(),0xffffff,.71+j*.185,.372+.047*sin(2*j),.49-j*.66);
    amphora(.935,-.026,-1.06,.615,0xa95132);
  }else if(trade==='baker'){
    for(const [x,z,s] of [[-.993,.11,.94],[-.449,-.04,.643]])
      place(tiedSack(true),0xc5b18e,x,z,x,s);
    hamper('bread',-.341,.362,.842);
    hamper('bread',.157,.063,1.27);
    hamper('bread',.806,.243,1.162);
    place(skyphos(),0xffffff,1.217,.04,-.55);
  }else{
    hamper('fig',-1.053,.176,1.065);
    hamper('pomegranate',-.502,.044,.816);
    hamper('bread',.028,.219,1.17);
    amphora(.923,.038,.12,.673,0xcb8b54);
    amphora(.62,.353,-1.054,.381,0xbd6940);
    place(skyphos(),0xffffff,1.002,.405,1.29);
  }
  return mergeGeometries(parts);
}

export function addVendorStocks(parent,tables){
  const material=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide});
  const trades=['produce','potter','baker'];
  for(const [i,trade] of trades.entries()){
    const placements=tables.filter((_,j)=>j%trades.length===i);
    if(!placements.length)continue;
    const display=mergeGeometries([vendorStock(trade),vendorDisplay(trade)]);
    const batch=new T.InstancedMesh(display,material,placements.length);
    batch.name='athens-streetfront-awning-stock-'+trade;
    declareRole(batch,{shadow:'street',cull:'stock'});
    batch.castShadow=batch.receiveShadow=true;
    batch.userData.streetDetailMaxDist=100;
    for(const [j,matrix] of placements.entries()){
      batch.setMatrixAt(j,matrix);
      batch.setColorAt(j,new T.Color([0xfff6ec,0xf1e5d6,0xf2efe6,0xf7dcc2][j%4]));
    }
    parent.add(batch);
  }
}
