// Terrace walls and planting ground on the steep banks between the hill houses.
// Terraced slopes and dry field walls are ordinary in Attica (Demosthenes 55
// turns on one); every single wall and bed here is conjectural.
//
// Each wall follows one contour at a constant height. It runs from house base
// to house base, or its end turns uphill until the ground closes over it. Low walls
// then take the short banks that are too small for one of the tall ones.
import {bankCells,walls} from '../data/bank-walls.js';

export const RISE=2.7,PROUD=.60,DEEP=.62;
// `relief` within 8 m, slope where a wall may start and where it goes on, step between two contours.
const TALL={relief:2.6,start:.56,bank:.45,hold:.40,rise:RISE,shift:0,proud:PROUD,off:1.4},LOW={relief:1.3,start:.42,bank:.38,hold:.25,rise:1.35,shift:.675,proud:.5,off:.7,least:8};
const STEP=.5,CELL=8;
const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);

/**
 * ground(x,z): bare soil. house(x,z): inside the base of a house.
 * around: the 8 m cells near houses, as [i,j]. closed(x,z): a way, a stair, water or another place that must stay open.
 */
export function planBankTerraces({around,ground,house,closed}){
  const walls=[],steep=new Map(),built=new Map();let pass=TALL;
  const slope=(x,z)=>{const a=(ground(x+1,z)-ground(x-1,z))/2,b=(ground(x,z+1)-ground(x,z-1))/2;return [a,b,Math.hypot(a,b)]};
  const beside=(x,z,r)=>{
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [a,b] of built.get(key(x+i*CELL,z+j*CELL))??[])if(Math.hypot(a-x,b-z)<r)return true;
    return false;
  };
  const settle=(x,z,level)=>{
    for(let i=0;i<4;i++){const [a,b,g]=slope(x,z);if(!(g>.2))return null;const t=Math.max(-1,Math.min(1,(level-ground(x,z))/g));x+=a/g*t;z+=b/g*t}
    return Math.abs(ground(x,z)-level)<.12?[x,z]:null;
  };
  // Walk the contour one way. Ends in 'house', or in 'open' ground.
  function follow(x,z,level,way,limit){
    const pts=[];
    for(let i=0;i<limit/STEP;i++){
      const [a,b,g]=slope(x,z);if(!(g>pass.hold))return {pts,end:'open'};
      const next=settle(x-b/g*way*STEP,z+a/g*way*STEP,level);
      if(!next)return {pts,end:'open'};
      [x,z]=next;
      if(house(x,z)){pts.push(next);return {pts,end:'house'}}
      if(closed(x,z,.75)||beside(x,z,2.3))return {pts,end:'open'};
      pts.push(next);
    }
    return {pts,end:'open'};
  }
  // Turn the end into the hill until its coping is under the earth.
  function bury(line,level){
    for(let tries=0;tries<9&&line.length>5;tries++,line.pop()){
      let [x,z]=line.at(-1);const [px,pz]=line.at(-3),l=Math.hypot(x-px,z-pz)||1;let tx=(x-px)/l,tz=(z-pz)/l;
      const more=[];
      for(let i=0;i<9;i++){
        const [a,b,g]=slope(x,z);if(!(g>Math.min(.3,pass.hold)))break;
        tx+=a/g*.62;tz+=b/g*.62;const n=Math.hypot(tx,tz);tx/=n;tz/=n;x+=tx*.4;z+=tz*.4;
        if(closed(x,z,.6)||beside(x,z,1.6))break;
        more.push([x,z]);
        if(house(x,z)||ground(x,z)>level+pass.proud+.16)return line.concat(more);
      }
    }
    return null;
  }
  around=[...around];
  for(pass of [TALL,LOW])plan();
  function plan(){
  const spots=[];
  for(const [i,j] of around){
    // Most of the city is level: five heights settle that for a whole cell.
    const h=[[0,0],[8,0],[0,8],[8,8],[4,4]].map(([a,b])=>ground(i*CELL+a,j*CELL+b));
    if(Math.max(...h)-Math.min(...h)>pass.relief)for(let b=0;b<8;b+=2)for(let a=0;a<8;a+=2)spots.push([i*CELL+a,j*CELL+b]);
  }
  for(const [x,z] of spots){
    const h=ground(x,z),[,,g]=slope(x,z);
    if(!(g>pass.bank&&g<1.7)||closed(x,z,.4)||house(x,z))continue;
    {const i=Math.floor(x/CELL);if(!steep.has(i))steep.set(i,new Set());steep.get(i).add(Math.floor(z/CELL))}
    if(g<pass.start)continue;
    const level=Math.round((h-pass.shift)/pass.rise)*pass.rise+pass.shift;if(Math.abs(level-h)>pass.off)continue;
    const start=settle(x,z,level);
    if(!start||closed(...start,.75)||house(...start)||beside(...start,2.3))continue;
    const a=follow(...start,level,-1,13),b=follow(...start,level,1,13);
    let right=[start,...b.pts],left=[start,...a.pts];
    if(b.pts.length+a.pts.length<9)continue;
    let line=left.slice(1).reverse().concat(right);
    if(b.end==='open')line=bury(line,level);
    if(line&&a.end==='open'){line=bury(line.reverse(),level);line?.reverse()}
    if(!line)continue;
    for(let k=0;k<3;k++)line=line.map((p,i)=>i&&i<line.length-1?[(line[i-1][0]+2*p[0]+line[i+1][0])/4,(line[i-1][1]+2*p[1]+line[i+1][1])/4]:p);
    const len=line.reduce((n,p,i)=>i?n+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0);
    if(len<(pass.least??6))continue;
    // Downhill lies to the left of the line or to its right; walls keep it at +z.
    const mid=line[line.length>>1],m=line[(line.length>>1)-1],[sx,sz]=slope(...mid);
    if(-(mid[1]-m[1])*-sx+(mid[0]-m[0])*-sz<0)line.reverse();
    for(const p of line){const k=key(...p);if(!built.has(k))built.set(k,[]);built.get(k).push(p)}
    walls.push({line:corners(line).map(p=>p.map(v=>+v.toFixed(2))),top:+(level+pass.proud).toFixed(2)});
  }
  }
  return {walls,bankCells:[...steep].map(([i,js])=>[i,...js])};
}

// Corners of a wall between which it is straight to within a hand's breadth.
export function corners(line){
  const out=[line[0]];let i=0;
  while(i<line.length-1){
    let j=i+1;
    for(let k=i+2;k<line.length;k++){
      const [ax,az]=line[i],[bx,bz]=line[k],l=Math.hypot(bx-ax,bz-az);if(l>4.2)break;
      if(line.slice(i+1,k).some(([x,z])=>Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/l>.07))break;
      j=k;
    }
    out.push(line[j]);i=j;
  }
  return out;
}

/** Straight lengths of the hillside masonry along a wall, for `wallSegs`. */
export const terraceLengths=({line,top})=>line.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=line[i],l=Math.hypot(bx-ax,bz-az);
  // A hand's breadth of overlap closes the joint at each bend.
  return {x:(ax+bx)/2,z:(az+bz)/2,y:top-.95-(i%2)*.006,rotY:-Math.atan2(bz-az,bx-ax),len:l+.20,deep:DEEP};
});

// tools/bank-walls.mjs turns this on to lay the walls out afresh.
export const planning={on:false,found:null};
let cells;
export const bankCell=(x,z)=>(cells??=new Set(bankCells.flatMap(([i,...js])=>js.map(j=>i+','+j)))).has(key(x,z));
export const bankWalls=()=>walls;
