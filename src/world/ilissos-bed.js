import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';

const {pts}=ANCIENT_STREAMS.ilissos;
const reaches=[];
let length=0;
for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[u,v]=pts[i];
  const span=Math.hypot(u-x,v-z);
  reaches.push({x,z,dx:(u-x)/span,dz:(v-z)/span,span,start:length});
  length+=span;
}
const count=Math.ceil(length/3),step=length/count;
const minDz=Math.min(...reaches.map(q=>q.dz));
const fall=.0012;
const ease=t=>t<0?0:t>=1?1:t*t*(3-2*t);

// The DEM contains rises along the river and records the adjacent hills
// on the opposite banks of a single section. Fit a descending waterline
// to the surveyed centreline by isotonic regression. Removing the small
// minimum fall first keeps a current through long, nearly level pools.
function waterline(ground){
  const pools=[];
  for(let i=0;i<=count;i++){
    const t=i*step;
    const a=reaches.find(q=>q.start+q.span>=t)??reaches.at(-1);
    const x=a.x+a.dx*(t-a.start),z=a.z+a.dz*(t-a.start);
    let h=ground(x,z)+.16+fall*t,n=1;
    while(pools.length&&pools.at(-1).h<h){
      const low=pools.pop();
      h=(low.h*low.n+h*n)/(low.n+n);
      n+=low.n;
    }
    pools.push({h,n});
  }
  const heights=pools.flatMap(p=>Array(p.n).fill(p.h));
  // Convolution rounds the breaks in slope without introducing a rise.
  const levels=heights.map((_,i)=>{
    let sum=0,weight=0;
    for(let j=-5;j<=5;j++){
      const w=(6-Math.abs(j))**2;
      sum+=w*heights[Math.max(0,Math.min(count,i+j))];
      weight+=w;
    }
    return sum/weight-fall*i*step;
  });
  return t=>{
    const f=t/step,k=Math.max(0,Math.min(count-1,Math.floor(f)));
    return levels[k]+(levels[k+1]-levels[k])*(f-k);
  };
}

// Keep the river and the banks in the same height field as the paths,
// bridge foundations and planting. Blend into the valley over the outer
// thirty metres. Leave the overlap with the coarser basin untouched.
export function gradeIlissos(data,N,half,ground){
  const level=waterline(ground);
  const pitch=2*half/(N-1),radius=38;
  for(let j=0;j<N;j++){
    const z=j*pitch-half;
    if(z<pts[0][1]-radius||z>=1134)continue;
    const a=reaches.find(q=>q.z+q.dz*q.span>=z)??reaches.at(-1);
    const centre=a.x+(z-a.z)*a.dx/a.dz;
    // Limit the search to a strip around even the most oblique reach.
    const first=Math.max(0,Math.floor((centre-radius/minDz+half)/pitch));
    const last=Math.min(N-1,Math.ceil((centre+radius/minDz+half)/pitch));
    for(let i=first;i<=last;i++){
      const x=i*pitch-half;
      let distance=radius*radius,station;
      for(const r of reaches){
        const u=x-r.x,v=z-r.z;
        const t=Math.max(0,Math.min(r.span,u*r.dx+v*r.dz));
        const d=(u-t*r.dx)**2+(v-t*r.dz)**2;
        if(d<distance){distance=d;station=r.start+t;}
      }
      if(station===undefined)continue;
      const d=Math.sqrt(distance),idx=j*N+i;
      const rim=1-ease((Math.max(Math.abs(x),z)-1100)/34);
      const bed=level(station)-.19+.39*ease((d-1.5)/7);
      data[idx]+=(bed-data[idx])*(1-ease((d-8)/(radius-8)))*rim;
    }
  }
  return level;
}

// The short ends on the basin rim have no excavation. Work uphill from
// the lower end, lifting each level section just enough to clear the bed.
export function seatIlissos(geometry,level,soil){
  const {position:p}=geometry.attributes;
  let below=-Infinity,dist=length,px,pz;
  for(let i=p.count-2;i>=0;i-=2){
    const x=p.getX(i),z=p.getZ(i);
    const cx=(x+p.getX(i+1))*.5,cz=(z+p.getZ(i+1))*.5;
    const run=px===undefined?0:Math.hypot(cx-px,cz-pz);
    px=cx;
    pz=cz;
    dist-=run;
    let h=Math.max(level(dist),below+fall*run);
    if(Math.max(x,z)>1090)for(let j=0;j<=8;j++){
      const u=x+(p.getX(i+1)-x)*j/8,v=z+(p.getZ(i+1)-z)*j/8;
      h=Math.max(h,soil(u,v)+.078);
    }
    p.setY(i,h);
    p.setY(i+1,h);
    below=h;
  }
  geometry.computeVertexNormals();
  return geometry;
}
