// Local fittings between exact nodes of the residential routing grid.
// A pinched walking line can run parallel to a terrace at an oblique
// angle that fits between grid columns. Preserve the measured clearances
// of the simulated plan. This supplies no archaeological street alignment.
import {crossesFootprint} from './narrow-passages.mjs';

// West of the Nymphs ridge. Follow the terrace belonging to the stair,
// turn at its lower end and enter the path to the Marble Workers street.
// The two model faces leave 0.810 m. The endpoints are grid coordinates.
export const westernFeeder=[
  [-871.25,-165],[-868.541,-164.772],[-860.817,-161.15],[-858.824,-161.221],
  [-857.342,-162.011],[-857.492,-166.148],[-858.5,-172.75],
];

function clear(pts,{valid,gradeLimit,ground,obstacles}){
  let length=0;
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],d=Math.hypot(x-u,z-v);
    if(!Number.isFinite(d)||d<.01)return;
    for(const box of obstacles){
      const r=Math.hypot(box.halfW,box.halfD)+.5;
      if(box.cx<Math.min(x,u)-r||box.cx>Math.max(x,u)+r||
         box.cz<Math.min(z,v)-r||box.cz>Math.max(z,v)+r)continue;
      if(crossesFootprint(x,z,u,v,box))return;
    }
    const n=Math.ceil(d/.045);
    let y=ground(x,z);
    for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=ground(a,b);
      if(!valid(a,b)||!(h>0)||Math.abs(h-y)>gradeLimit*d/n)return;
      y=h;
    }
    length+=d;
  }
  return length;
}

export function clearanceLinks(grid,paths=[westernFeeder]){
  const {cells,cost,X,Z,at,connect,spread}=grid;
  const links=new Map();
  for(const pts of paths){
    const a=at(...pts[0]),b=at(...pts.at(-1));
    if(!cells[a]||!cells[b]||Number.isFinite(cost[a])||!Number.isFinite(cost[b]))continue;
    if(X(a)!==pts[0][0]||Z(a)!==pts[0][1]||X(b)!==pts.at(-1)[0]||Z(b)!==pts.at(-1)[1])continue;
    const d=clear(pts,grid);
    if(!d)continue;
    links.set(a,{to:b,pts:pts.slice(1)});
    connect(a,b,d);
    spread();
  }
  return links;
}

// The downhill face of the northern bench is continuous masonry. Keep
// the walking network below it until it reaches an actual junction.
// The measured offset of the modeled skirt is used in retainNorthRim.
// Allow for the turn of its small masonry units at each mitre.
export function northBankReserve(streets){
  const {pts,width}=streets.find(r=>r.id==='peripatos');
  const spans=[];
  for(let i=2;i<=4;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,d=Math.hypot(dx,dz);
    const r=width/2+.16;
    spans.push({cx:(x+u)/2+dz*r/d,cz:(z+v)/2-dx*r/d,halfW:d/2+1,halfD:.47,
      rotY:-Math.atan2(dz,dx)});
  }
  return spans;
}
