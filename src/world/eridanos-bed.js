import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {getCoreGrid,heightAt} from './athens_heightfield.js';

// Interpretive covered reach. The old open ribbon put the stream and
// both masonry banks through the Painted Stoa and the Acharnian street.
// Keep its alignment on the plan. Both wet edges end inside the stonework.
const stoa=[-318,-414];
// At the oblique Panathenaic crossing the cut across the centreline
// left one bank almost four metres inside the street. Stop both banks
// outside the shoulders. The western mouth sits on the next bend.
const road=[-437.2,-470];
const beneathStoa=x=>x<stoa[0]&&x>stoa[1];
export const coveredChannel=x=>beneathStoa(x)||x<road[0]&&x>road[1];

export function openChannel(runs){
  return exposedRuns(exposedRuns(runs,stoa),road);
}

function exposedRuns(runs,[inlet,outlet]){
  const exposed=[];
  for(const run of runs){
    if(run[0][0]<=outlet||run.at(-1)[0]>=inlet){
      exposed.push(run);
      continue;
    }
    for(const side of [1,-1]){
      const segment=run.filter(([x])=>side>0?x>=inlet:x<=outlet);
      if(!segment.length)continue;
      const x=side>0?inlet:outlet;
      const j=run.findIndex(q=>q[0]<=x);
      if(run[j][0]!==x){
        const [a,b]=run[j-1],[c,d]=run[j];
        const p=[x,b+(x-a)*(d-b)/(c-a)];
        if(side>0)segment.push(p);
        else segment.unshift(p);
      }
      if(segment.length>=2)exposed.push(segment);
    }
  }
  return exposed;
}

const {pts,width}=ANCIENT_STREAMS.eridanos;
const east=pts[0][0],west=pts.at(-1)[0],fall=.0009;
const profiles=new WeakMap();

// Every reach runs westward. Build a waterline at one metre intervals
// in X, sampling the highest part of each transverse bed. Subtracting
// fall * X first leaves a small current through otherwise level pools.
function channel(){
  const h=[],g=[],cut=new Map();
  let k=1;
  for(let x=east;x>=west;x--){
    while(x<pts[k][0])k++;
    const [u,v]=pts[k-1],[a,b]=pts[k];
    const slope=(v-b)/(u-a),nz=1/Math.hypot(1,slope),nx=-slope*nz;
    const z=v+(x-u)*slope;
    let bed=-Infinity;
    for(let j=-4;j<=4;j++)bed=Math.max(bed,heightAt(x+nx*j*width/8,z+nz*j*width/8));
    g.push({x,z,nx,nz,bed});
  }
  // Work upstream to find the level that clears all downstream humps,
  // then downstream to constrain headroom under the urban bridges.
  // The remote reaches have more room between the banks.
  let high=-Infinity;
  for(let j=g.length-1;j>=0;j--){
    const {x,bed}=g[j];
    if(!beneathStoa(x))high=Math.max(high,bed+.17-fall*x);
    h[j]=high+fall*x;
  }
  let lowest=Infinity;
  for(let j=0;j<g.length;j++){
    const {x,bed}=g[j];
    if(!beneathStoa(x)){
      const allowance=x>330||x<=-759?1.27:.7;
      lowest=Math.min(lowest,Math.min(Math.max(h[j],bed+.36),bed+allowance)-fall*x);
    }
    h[j]=lowest+fall*x;
  }
  // The basin overlap at either end cannot be cut. Leave clearance
  // for the higher of the two visible surfaces at each rim.
  high=-Infinity;
  for(let j=h.length-1;j>=0;j--){
    const {x,bed}=g[j];
    high=Math.max(high,Math.abs(x)>1112?bed+.63-fall*x:-Infinity);
    h[j]=Math.max(h[j],high+fall*x);
  }
  function stage(x){
    const f=Math.min(h.length-1,Math.max(0,east-x)),i=Math.min(h.length-2,Math.floor(f));
    return h[i]+(h[i+1]-h[i])*(f-i);
  }
  // Cut just the intersected core triangles. Move all three corners
  // down by the excess at the sample, keeping the deepest cut that
  // touches each corner. Leave the surveyed grid unchanged so terrain
  // used to generate property lots and monument bases stays stable.
  const pitch=2400/512,key=(x,z)=>x+z*1024;
  const changed=new Set();
  for(const {x,z,nx,nz,bed} of g){
    if(beneathStoa(x)||Math.abs(x)>1122)continue;
    const target=stage(x)-.143;
    if(target>bed+.08)continue;
    for(let side=-8;side<=8;side++){
      const a=(x+nx*.32*side)/pitch,b=(z+nz*.32*side)/pitch;
      const i=Math.floor(a),j=Math.floor(b),t=a-i,u=b-j;
      const local=t+u<=1?[[i,j,1-t-u],[i+1,j,t],[i,j+1,u]]:[[i+1,j+1,t+u-1],[i+1,j,1-u],[i,j+1,1-t]];
      let y=0;
      for(const [dx,dz,w] of local)y+=w*heightAt(dx*pitch,dz*pitch);
      if(y<=target)continue;
      for(const [dx,dz] of local){
        const id=key(dx,dz);
        changed.add(id);
        changed.add(id-1);
        changed.add(id-1024);
        changed.add(id-1025);
        cut.set(id,Math.min(cut.get(id)??Infinity,heightAt(dx*pitch,dz*pitch)-(y-target)));
      }
    }
  }
  return {
    stage,
    vertex:(x,z,y)=>cut.get(key(x/pitch,z/pitch))??y,
    changed:(x,z)=>changed.has(key(Math.floor(x/pitch),Math.floor(z/pitch))),
  };
}

const empty={stage:()=>.36,vertex:(x,z,y)=>y,changed:()=>false};
export function eridanosBed(){
  const core=getCoreGrid().data;
  if(!core)return empty;
  if(!profiles.has(core))profiles.set(core,channel());
  return profiles.get(core);
}
