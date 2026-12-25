// The land round every farmhouse outside the wall: the trodden yard, the track
// to the next road, a threshing floor with its straw, a watered kitchen plot, a
// pen, firewood, the dung heap, two small fields and a few trees. The places are
// found by tools/farmsteads.mjs and written to data/farmsteads.js, so that
// grass, trees, builder and people all read the same land. farmsteads.js builds it.
//
// Read in translation: a well-rounded threshing floor in a windy place (Hesiod,
// Works and Days 597-599), the dung heap of mules and oxen before the gate that
// is kept for the fields (Odyssey 17.297-299), an Attic farm with grafted fruit
// trees, vines and olives beside the house (Demosthenes 53.15-16), Solon's nine
// feet round an olive or a fig (Plutarch, Solon 23). Since 413 the garrison at
// Dekeleia kept the Athenians from their land, and more than twenty thousand
// slaves had run away (Thucydides 7.27): farms near the wall are worked hard, some
// of those farther out lie waste.
// Conjectural: every farm, its plan, and which of them are deserted.
import {farms as rows,tracks as lines,onward} from '../data/farmsteads.js';

/** House type 0 of city/athens_neighborhoods.js, in metres before scaling, and its walled yard (city/farmyards.js). */
export const HOUSE={w:5.3,d:5.7,doorX:-2.12,yard:7.8,front:11.4};
/** Half sizes of what stands on a farm. */
export const SIZES={floor:[6.4,6.4],straw:[2.1,2.1],garden:[4.8,3.6],pen:[3.6,2.7],wood:[2,1.3],dump:[2.1,1.6],hives:[1.9,.9]};
export const farmPoint=(o,u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+c*u+s*v,o.z-s*u+c*v]};
export const farmLocal=(o,x,z)=>{const a=x-o.x,b=z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [c*a-s*b,s*a+c*b]};

export const farms=rows.map(([id,x,z,yaw,sx,sz,waste,parts])=>{
  const f={id,x,z,yaw,sx,sz,waste:!!waste};
  f.parts=parts.map(([use,x,z,yaw,w,d,v],i)=>({use,x,z,yaw,w:w??SIZES[use]?.[0]??1.5,d:d??SIZES[use]?.[1]??1.5,v:v??0,farm:f,i}));
  return f;
});
/** {pts,w}: w metres wide; a track that serves one farm is narrower. */
export const farmTracks=lines.map(([w,...pts])=>({w,pts}));
/** The roads out of the gates beyond their last kerb: a cart track that narrows and runs out of sight behind a hill. */
export const roadsOn=onward.map(([id,width,...pts])=>({id,width,pts}));
for(const {width,pts} of roadsOn){
  // From the road outwards: as wide as the road, then two carts, then one. Each length laps over the next.
  const far=[...pts].reverse(),cuts=[[0,width*.92],[14,width*.80],[34,Math.min(width*.7,3.4)],[70,2.8],[130,2.4]];let run=0,k=0,from=0;
  for(let i=1;i<far.length;i++){
    run+=Math.hypot(far[i][0]-far[i-1][0],far[i][1]-far[i-1][1]);const last=i===far.length-1;
    if(last||k+1<cuts.length&&run>=cuts[k+1][0]){farmTracks.push({w:cuts[k][1],pts:far.slice(from,i+1).reverse()});from=Math.max(0,i-1);while(k+1<cuts.length&&run>=cuts[k+1][0])k++}
  }
}

const wave=(x,z)=>.5*Math.sin(x*.61+1.7*Math.sin(z*.37))+.5*Math.sin(z*.83-1.3*Math.sin(x*.29));
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const box=(u,v,w,d)=>{const a=Math.abs(u)-w,b=Math.abs(v)-d;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))};
const toLine=(x,z,[a,b],[c,d])=>{const p=c-a,q=d-b,t=Math.max(0,Math.min(1,((x-a)*p+(z-b)*q)/(p*p+q*q||1)));return Math.hypot(x-a-p*t,z-b-q*t)};
/** Metres outside the worn yard round a house, below 0 on it. */
export function outsideYard(f,x,z){
  const [u,v]=farmLocal(f,x,z),front=HOUSE.front*f.sz+2.6,back=-HOUSE.d*f.sz-3.4;
  return box(u,v-(front+back)/2,HOUSE.yard*f.sx+1.4,(front-back)/2)+.8*wave(x,z);
}
export const isField=p=>p.use==='vines'||p.use==='fallow'||p.use==='stubble';
export const isTree=p=>/^(olive|fig|pear|almond|stump)$/.test(p.use);

// What lies within a cell of sixteen metres.
const CELL=16,cells=new Map(),put=(x0,z0,x1,z1,o)=>{for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=i*65536+j,l=cells.get(k);l?l.push(o):cells.set(k,[o])}};
for(const f of farms){
  const r=Math.hypot(HOUSE.yard*f.sx+4,HOUSE.front*f.sz+5);put(f.x-r,f.z-r,f.x+r,f.z+r,{f});
  for(const p of f.parts)if(!isTree(p)){const r=Math.hypot(p.w,p.d)+3;put(p.x-r,p.z-r,p.x+r,p.z+r,{p})}
}
for(const t of farmTracks)for(let i=1;i<t.pts.length;i++){const a=t.pts[i-1],b=t.pts[i],r=t.w/2+3;put(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,{a,b,w:t.w})}
const here=(x,z)=>cells.get(Math.floor(x/CELL)*65536+Math.floor(z/CELL));

/** Metres from the nearest edge of anything that belongs to a farm; below 0 on it. */
export function fromFarm(x,z){
  let least=Infinity;
  for(const o of here(x,z)??[]){
    const d=o.f?outsideYard(o.f,x,z):o.p?box(...farmLocal(o.p,x,z),o.p.w,o.p.d):toLine(x,z,o.a,o.b)-o.w/2;
    if(d<least)least=d;
  }
  return least;
}
export const onFarmstead=(x,z,pad=0)=>fromFarm(x,z)<pad;
/** The track or path whose edge is nearer than `pad`. */
export const onFarmTrack=(x,z,pad=0)=>(here(x,z)??[]).some(o=>o.a&&toLine(x,z,o.a,o.b)<o.w/2+pad);
/** How much grass stands: 0 bare, 1 full stubble, undefined off the farms. */
export function farmSward(x,z){
  let left;
  const take=k=>{left=Math.min(left??1,k)};
  for(const o of here(x,z)??[]){
    if(o.f){const d=outsideYard(o.f,x,z);if(d<1.4)take(o.f.waste?.45+.5*smooth(-3,1.4,d):smooth(-.6,1.4,d))}
    else if(o.p){
      const {use,w,d}=o.p,q=box(...farmLocal(o.p,x,z),w,d);if(q>1)continue;
      take(o.p.farm.waste?1:use==='stubble'?.8:isField(o.p)?smooth(-.3,.6,q):smooth(0,1,q));
    }else{
      // Grass holds on between the ruts, thinly.
      const d=toLine(x,z,o.a,o.b);if(d<o.w/2+.7)take(d<.22&&o.w>1.9?.28*smooth(-.2,.6,wave(x*2,z*2)):smooth(-.35,.7,d-o.w/2));
    }
  }
  return left;
}
/** Trees of the farms, set by athens_flora.js. */
export const farmTrees=()=>farms.flatMap(f=>f.parts.filter(p=>isTree(p)&&p.use!=='stump').map(({use,x,z,w})=>({x,z,kind:use,scale:w})));
