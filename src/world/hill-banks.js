// What grows on the steep banks between the hill houses: thyme, dry grass,
// asphodel and capers, thickest at the foot of a terrace wall and behind its
// coping, thinner up the slope. The kinds are those of the hills
// (hill-herbs.js); each drift is invented.
import {RNG} from '../core/rng.js';
import {fbmPatch} from '../plants/patches.js';
import {untrodden} from '../city/trodden.js';
import {queryNearestRoad} from '../city/athens_master_plan.js';
import {bankCell,bankWalls} from '../city/bank-terraces.js';
import {COPING} from '../plants/climbers.js';

const boxes=new WeakMap();
const box=w=>{let b=boxes.get(w);if(!b)boxes.set(w,b=[Math.min(...w.line.map(p=>p[0])),Math.min(...w.line.map(p=>p[1])),Math.max(...w.line.map(p=>p[0])),Math.max(...w.line.map(p=>p[1]))]);return b};
/** Metres to the nearest terrace wall, above zero behind it and below in front. */
export function besideWall(x,z,walls){
  let best=9;
  for(const {line} of walls)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,l=u*u+v*v||1,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/l)),r=Math.hypot(x-a-t*u,z-b-t*v);
    if(r<Math.abs(best))best=(x-a)*-v+(z-b)*u>0?-r:r;
  }
  return best;
}
export const nearBanks=(x,z,reach=58)=>{
  for(let a=-reach;a<=reach;a+=8)for(let b=-reach;b<=reach;b+=8)if(bankCell(x+a,z+b))return true;
  return false;
};

export function planBankTile(ix,iz,size,at){
  const out=[],X=ix*size,Z=iz*size;
  if(![2,10].some(a=>[2,10].some(b=>bankCell(X+a,Z+b))))return out;
  const rng=new RNG(`hill banks/${ix}/${iz}`),n=Math.round(size/.46),walls=bankWalls().filter(w=>{const [a,b,c,d]=box(w);return a<X+size+4&&c>X-4&&b<Z+size+4&&d>Z-4});
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=X+(i+rng.random())/n*size,z=Z+(j+rng.random())/n*size,chance=rng.random(),draw=rng.random(),plant={x,z,size:rng.range(.75,1.35),yaw:rng.range(0,6.283),tone:rng.range(.78,1.12),bank:true};
    if(!bankCell(x,z))continue;
    const steep=Math.hypot(at(x+1,z)-at(x-1,z),at(x,z+1)-at(x,z-1))/2;if(!(steep>.36))continue;
    const d=besideWall(x,z,walls);if(Math.abs(d)<.40)continue;
    const thyme=fbmPatch(x*.13+7,z*.13),grass=fbmPatch(x*.10-31,z*.10+5);
    const dense=d>0&&d<1.5?.92:d<0&&d>-1.1?.80:.30+.42*Math.min(1,Math.max(0,(Math.max(thyme,grass)-.40)*6));
    if(chance>dense||queryNearestRoad(x,z).clearance<.7||untrodden(x,z)<.7)continue;
    const kind=draw<.035?'caper':thyme>grass?(draw<.36?'cushion':draw<.80?'straw':draw<.86?'asphodel':'barley'):draw<.10?'cushion':draw<.70?'straw':draw<.76?'asphodel':draw<.79?'mullein':draw<.81?'fennel':'barley';
    out.push({...plant,kind,size:plant.size*(kind==='cushion'?2.2:kind==='caper'?1.9:kind==='straw'?.85:1)});
  }
  return out;
}

/** Capers and vines over the copings, a pomegranate or myrtle behind, for lush-streets.js. */
export function bankClimbers(){
  const out=[];
  for(const {line,top} of bankWalls()){
    const rng=new RNG(`bank wall/${line[0][0].toFixed(1)}/${line[0][1].toFixed(1)}`);let next=rng.range(1.4,2.4),run=0;
    const all=line.reduce((n,p,i)=>i?n+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0);
    for(let i=1;i<line.length;i++)for(const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),from=run;;){
      if(next>from+l||next>all-1.6){run=from+l;break}
      const t=(next-from)/l,x=a+(c-a)*t,z=b+(d-b)*t;next+=rng.range(1.9,3.4);
      const kind=rng.pick(['caper','caper','caper','vine','honeysuckle','pomegranate','myrtle']),lean=/pomegranate|myrtle/.test(kind),scale=rng.range(.80,1.06);
      out.push({x,z,y:top-COPING*(lean?Math.max(1,scale):scale),yaw:Math.atan2(-(d-b),c-a),kind,shape:lean?'lean':'spill',seed:rng.int(0,1),high:1,scale,tone:rng.range(.84,1.08)});
    }
  }
  return out;
}
