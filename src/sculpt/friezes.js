// The frieze of the Erechtheion: white marble figures, each carved by itself and pinned to dark Eleusinian stone.
// Its accounts name some of them (IG I3 476, 159-181, 408/7 BCE): the one with the spear, the young man next to the
// breastplate, the horse and the man striking it, the chariot with the two yoked horses, the man leading the horse,
// the man leaning on the stick by the altar, the woman whom the child has leant against.
// Where each stood, and the story they told, nobody knows: the order here is conjectural.
// The strips are carved in pipeline/statues/friezes.py; they load as the walker comes near, like the other reliefs.
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,TextureLoader} from 'three';
import {placeRelief} from './relief-library.js';
import {declareFinish} from '../materials/finish.js';

// Width of each strip in metres, as carved: .58 m high, the height of the dark band.
export const strips=Object.freeze({
  spear:1.66,yoke:2.12,strike:1.42,lead:1.86,whip:1.74,altar:1.62,child:1.62,seated:1.72,
  apollo:1.76,women:1.60,pair:1.72,four:1.76,gifts:1.72,king:1.70,dance:1.72,
});
// What the figures take from the light of the stone behind them: one tile a strip, in the order of strips
// (pipeline/statues/frieze-shade.py). Without it white figures look laid on, not standing before a wall.
let shadow;
function shadeMaterial(){
  if(shadow)return shadow;
  shadow=new MeshBasicMaterial({name:'frieze-shade',color:0x05070b,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  declareFinish(shadow,{kind:'basic'});
  if(globalThis.document?.createElementNS){
    shadow.visible=false;
    new TextureLoader().load(new URL('../../assets/reliefs/friezes-shade.png',import.meta.url).href,t=>{t.anisotropy=4;shadow.alphaMap=t;shadow.visible=true;shadow.needsUpdate=true});
  }
  return shadow;
}
function shadeWall(sites,names,scale){
  const order=Object.keys(strips),position=[],uv=[],index=[],h=.58*scale;
  sites.forEach((s,i)=>{
    const w=strips[names[i]]*scale/2,k=order.indexOf(names[i]),u=k%3/3,v=1-Math.floor(k/3)/5,c=Math.cos(s.ry),n=Math.sin(s.ry),[x,y,z]=s.foot,a=position.length/3;
    for(const [e,t] of [[-1,0],[1,0],[1,1],[-1,1]]){position.push(x+c*e*w,y+t*h,z-n*e*w);uv.push(u+(e+1)/6,v-(1-t)/5)}
    index.push(a,a+1,a+2,a,a+2,a+3);
  });
  const g=new BufferGeometry().setIndex(index);g.setAttribute('position',new Float32BufferAttribute(position,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const m=new Mesh(g,shadeMaterial());m.name='frieze:shade-on-stone';m.userData.castShadow=false;m.userData.noMerge=true;m.renderOrder=1;return m;
}
// Left to right as the eye meets them. Gods and women over the east front, teams on the long sides, men and horses west.
export const erechtheionOrder=Object.freeze({
  east:['women','king','seated','apollo','child','gifts'],
  south:['yoke','lead','women','altar','four','spear','dance','strike','seated','whip','child','apollo'],
  west:['lead','spear','whip','altar','strike','king'],
  north:['pair','gifts','lead','apollo','spear','women','four','altar','whip','dance','king','child'],
  porchNorth:['child','dance','four','seated','apollo','spear'],
  porchEast:['gifts','women','altar'],
  porchWest:['king','strike','spear','altar'],
});
export const bandWidth=names=>names.reduce((w,n)=>w+strips[n],0);

// The groups draw together and leave air again; no two intervals are alike. Where two meet, one stands a little before the other.
const beat=[-1,.8,-.55,-1,1.25,-.25,-.9,.95,-1,.45,-.7,1.1,-.35];
export function intervals(count,free){
  if(count<2)return [];
  const b=Array.from({length:count-1},(_,i)=>beat[i%beat.length]),even=free/(count-1),middle=b.reduce((s,v)=>s+v,0)/b.length;
  // They may lap over each other by the empty margin of their strips, a hand's breadth.
  const reach=Math.min(.24,(even+.11)/(middle-Math.min(...b)||1));
  return b.map(v=>even+(v-middle)*reach);
}
// One side of a building: the middle of the band's foot, on its face; ry turns +z to the eye.
export function pinFigures({parent,names,x,y,z,ry=0,length,scale=1}){
  const free=length-bandWidth(names)*scale;
  if(free<0)throw Error('the figures do not fit on '+length+' m');
  const edge=names.length>1?Math.min(.04,free/4):free/2,gaps=intervals(names.length,free-2*edge);
  let at=-length/2+edge;
  const feet=[],placed=names.map((n,i)=>{
    const w=strips[n]*scale,u=at+w/2,out=(i%2)*.012*scale;at+=w+(gaps[i]??0);
    feet.push({ry,foot:[x+Math.cos(ry)*u-Math.sin(ry)*.0015,y,z-Math.sin(ry)*u-Math.cos(ry)*.0015]});
    // Nobody stands nearer than nine metres: they keep their full shape as if they were two metres high.
    return placeRelief({name:'frieze-'+n,parent,x:x+Math.cos(ry)*u+Math.sin(ry)*out,y,z:z-Math.sin(ry)*u+Math.cos(ry)*out,ry,scale,size:2,cast:false,worn:.06});
  });
  parent.add?.(shadeWall(feet,names,scale));return placed;
}
