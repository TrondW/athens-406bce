import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {mulberry32} from '../core/rng.js';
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

// Dressed walls hold the stream from a little outside the city wall to a little beyond
// the Sacred Gate. Above and below that it is a brook between banks of earth
// (eridanos-brook.js).
export const walledFrom=546,walledTo=-800;
export const atBrook=x=>x>walledFrom||x<walledTo;
/** West of here the last of the summer water has sunk into the gravel. */
export const drySince=-1146;
export function walledChannel(runs){
  const after=(run,at)=>{
    const k=run.findIndex(p=>p[0]<=at);
    if(k<=0)return k?[]:run;
    const [a,b]=run[k-1],[c,d]=run[k],t=(a-at)/(a-c);
    return t>.999?run.slice(k):[[at,b+(d-b)*t],...run.slice(k)];
  };
  const mirror=run=>run.map(([x,z])=>[-x,z]).reverse();
  return openChannel(runs).map(run=>mirror(after(mirror(after(run,walledFrom)),-walledTo))).filter(run=>run.length>1);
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
/** How far the water lies under the meadow above the city. */
const deep=x=>.16+.46*Math.min(1,Math.max(0,(x-walledFrom-10)/30))*(1-Math.min(1,Math.max(0,(x-1075)/30)));
const profiles=new WeakMap();
/** The brook's own line: it swings gently from side to side within the old bed. */
export function brookLine(x){
  let k=1;while(k<pts.length-1&&x<pts[k][0])k++;
  const [u,v]=pts[k-1],[a,b]=pts[k],l=Math.hypot(a-u,b-v),nx=-(b-v)/l,nz=(a-u)/l;
  const free=Math.min(1,Math.max(0,(x-walledFrom)/12,Math.min(walledTo-x,x-west)/12));
  // Long, uneven bends: a swing of forty to ninety metres with a lesser one laid over it.
  const swing=.80*Math.sin(x*.083+1.7*Math.sin(x*.021)),off=free*(1.25*swing+.35*Math.sin(x*.19+2*Math.sin(x*.043)));
  return {x:x+nx*off,z:v+(x-u)*(b-v)/(a-u)+nz*off,nx,nz,bend:free*swing};
}

/** Metres from the middle of the brook, or undefined beside the walled reach. */
export function brookDistance(x,z){
  if(x<west||x>east)return undefined;
  let at=x,p=brookLine(at);
  for(let i=0;i<2;i++){at=Math.min(east,Math.max(west,at+((x-p.x)*p.nz-(z-p.z)*p.nx)*p.nz));p=brookLine(at)}
  return atBrook(at)?Math.abs((x-p.x)*p.nx+(z-p.z)*p.nz):undefined;
}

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
  // The brook falls with its valley. Where the survey has a low rise across the
  // valley floor, the stream has cut through it instead of standing brim-full before it.
  // Between its walls it stands level up to the mouth, and the brook comes down to that.
  const mouth=x=>h[Math.round(east-505)]+fall*(x-505);
  for(let j=0;j<g.length&&g[j].x>505;j++)if(g[j].x<=walledFrom)h[j]=Math.min(h[j],mouth(g[j].x));
  let run=Infinity;
  for(let j=0;j<g.length&&g[j].x>walledFrom;j++){
    const {x}=g[j],p=brookLine(x),rim=Math.abs(x)>1112;
    const bed=rim?g[j].bed+.5:Math.max(...[-1,0,1].map(q=>heightAt(p.x+p.nx*.7*q,p.z+p.nz*.7*q)))-deep(x);
    run=Math.min(run-.004,bed,x<walledFrom+16?mouth(x)+.03+.104*(x-walledFrom):Infinity);
    h[j]=run;
  }
  // The city's water stands at its own level; the brook must not come in below it.
  for(let j=Math.round(east-walledFrom)-1;j>=0;j--)h[j]=Math.max(h[j],h[j+1]+.004);
  // Below the walls it falls to its place a good pace under the meadow. Where the ground
  // drops away it has worn back the step, so it never runs faster than one in twenty-five.
  const lower=g.findIndex(s=>s.x<walledTo),low=[];
  for(let j=lower;j<g.length;j++){
    const p=brookLine(g[j].x),d=g[j].x>-1105?1.05:Math.max(.10,1.05-(-1105-g[j].x)*.0115);
    low[j]=Math.min(...[-3,0,3].map(q=>heightAt(p.x+p.nx*q,p.z+p.nz*q)))-d;
  }
  for(let j=g.length-2;j>=lower;j--)low[j]=Math.min(low[j],low[j+1]+.04);
  run=h[lower-1];
  for(let j=lower;j<g.length;j++)h[j]=run=Math.min(run-.004,low[j]);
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
  const lower4=(dx,dz,y)=>{const id=key(dx,dz);for(const k of [id,id-1,id-1024,id-1025])changed.add(k);cut.set(id,Math.min(cut.get(id)??Infinity,y))};
  // The earth banks: undercut and steep outside a bend, a long flat slope within it.
  for(const {x} of g){
    if(!atBrook(x)||x>1122||x<-1168)continue;
    const p=brookLine(x),level=stage(x);
    for(let i=Math.floor((p.x-11)/pitch);i<=(p.x+11)/pitch;i++)for(let j=Math.floor((p.z-11)/pitch);j<=(p.z+11)/pitch;j++){
      const u=i*pitch-p.x,v=j*pitch-p.z,q=u*p.nx+v*p.nz;
      if(Math.abs(u*p.nz-v*p.nx)>.8||Math.abs(q)>10)continue;
      const outer=q*p.bend>0?1:-1,slope=.56+.26*outer*Math.min(1,Math.abs(p.bend)*1.5)+.05*Math.sin(x*.13+q),y=heightAt(i*pitch,j*pitch);
      const bank=level-.12+Math.max(0,Math.abs(q)-1.3)*slope;
      if(y>bank)lower4(i,j,bank);
    }
  }
  for(const {x,z,nx,nz,bed} of g){
    if(beneathStoa(x)||x>1122||x<-1160)continue;
    const brook=atBrook(x),mid=brook?brookLine(x):{x,z},target=stage(x)-(brook?.10:.143);
    if(target>bed+.08)continue;
    for(let side=-8;side<=8;side++){
      const wide=brook?.13:.32,a=(mid.x+nx*wide*side)/pitch,b=(mid.z+nz*wide*side)/pitch;
      const i=Math.floor(a),j=Math.floor(b),t=a-i,u=b-j;
      const local=t+u<=1?[[i,j,1-t-u],[i+1,j,t],[i,j+1,u]]:[[i+1,j+1,t+u-1],[i+1,j,1-u],[i,j+1,1-t]];
      let y=0;
      const lies=(dx,dz)=>brook&&cut.get(key(dx,dz))||heightAt(dx*pitch,dz*pitch);
      for(const [dx,dz,w] of local)y+=w*lies(dx,dz);
      if(y<=target)continue;
      for(const [dx,dz] of local)lower4(dx,dz,lies(dx,dz)-(y-target));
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

const EAST=1176,WEST=-1177;
const half=d=>.52+.17*Math.sin(d*.37+1)+.13*Math.sin(d*.91);

/** Stations down the brook: where it runs, how wide it is, and the level of its pool. */
const line={};
export function brookStations(reach='upper'){
  if(line[reach])return line[reach];
  const upper=reach==='upper',stage=eridanosBed().stage,random=mulberry32(upper?40610:40612),out=[];
  let d=0,last=null,pool=Infinity,since=0,drop=.12;
  for(let x=upper?EAST:walledTo+.6;x>=(upper?walledFrom-.6:WEST);x-=.5){
    const p=brookLine(x);if(last)d+=Math.hypot(p.x-last.x,p.z-last.z);
    const low=stage(x);let sill=false;
    if(pool===Infinity)pool=low;
    // A pool holds its level until the valley has fallen away under it.
    else if(pool-low>drop&&d-since>.9||d-since>13&&pool-low>.02){pool=low;since=d;drop=.09+.11*random();sill=true}
    out.push(last={...p,at:x,d,half:half(d),level:pool,sill,dry:x<drySince});
  }
  // The turf does not know of the sills: its margin follows the fall of the valley, not the steps of the water.
  for(const [i,s] of out.entries()){let n=0,sum=0;for(let j=Math.max(0,i-12);j<=Math.min(out.length-1,i+12);j++){const w=13-Math.abs(j-i);n+=w;sum+=w*out[j].level}s.valley=sum/n}
  return line[reach]=out;
}

/** Half the width of the brook at a station, out to where its bank is topped. */
export const brookBrow=(s,side)=>s.half+.75+1.35*Math.max(0,-side*s.bend)-.35*Math.max(0,side*s.bend)+.22*Math.sin(s.d*.113+side*2)*Math.sin(s.d*.041)+.05*Math.sin(s.d*.83+side)+.03*Math.sin(s.d*2.3);
/** Metres over which the bank runs out into the meadow. */
export const bankFoot=5.6;
let rough=null;
/** The turf beside the brook. The triangles of the soil are five metres wide, so the bed that is
 * cut into them lies open far beyond the water; there the bank stands between brow and meadow, no
 * dyke but a level margin that runs out into the slope. Everything else keeps its `soil`. */
export function brookside(x,z,soil){
  if(z>-495||z<-990||x>EAST||x<WEST||x<walledFrom&&x>walledTo||!getCoreGrid().data)return soil;
  // Most of the meadow is far off: one look at the middle of the brook settles it.
  rough??=new Float32Array(EAST-WEST+2).map((_,i)=>brookLine(Math.min(east,Math.max(west,WEST+i))).z);
  if(Math.abs(z-rough[Math.round(x-WEST)])>13)return soil;
  let at=x,p=brookLine(at);
  for(let i=0;i<2;i++){at=Math.min(east,Math.max(west,at+((x-p.x)*p.nz-(z-p.z)*p.nx)*p.nz));p=brookLine(at)}
  if(!atBrook(at))return soil;
  const all=brookStations(at>0?'upper':'lower'),s=all[Math.min(all.length-1,Math.max(0,Math.round((all[0].at-at)*2)))];
  const q=(x-p.x)*p.nx+(z-p.z)*p.nz,off=Math.abs(q)-brookBrow(s,Math.sign(q)||1);
  if(Math.abs(q)<s.half+.18||off>bankFoot)return soil;
  const lump=.06*Math.sin(x*.71+2.3*Math.sin(z*.47))*Math.sin(z*.93+1.7*Math.sin(x*.39)),crest=Math.max(s.level+(s.dry?.10:.22),s.valley+(s.dry?.12:.30)+(s.dry?.5:1)*lump),t=Math.min(1,Math.max(0,(off-.8)/(bankFoot-1))),end=Math.min(1,(at>0?at-walledFrom:walledTo-at)/4,Math.min(EAST-at,at-WEST)/14);
  // Between the water and the brow the bank itself is the ground, for feet and for roots.
  if(off<0){const foot=s.level+.05,k=1+off/(brookBrow(s,Math.sign(q)||1)-s.half-.18);return Math.max(soil,soil+(foot+(Math.max(soil,crest)-foot)*k-soil)*Math.max(0,end))}
  return Math.max(soil,soil+(crest-soil)*(1-t*t*(3-2*t))*Math.max(0,end));
}
