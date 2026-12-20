// Fit the exported walking line to the live controller. This second
// envelope applies to physical colliders. The audited stair and terrace
// reservations keep their original separate protection throughout.
import {nearIndex} from './side-entries.mjs';
import {crossesFootprint} from './narrow-passages.mjs';

const offsets=[[0,0]];
for(const r of [.025,.045,.06,.09,.125,.18,.25,.34,.43,.56,.72]){
  const n=Math.ceil(2*Math.PI*r/.032);
  for(let i=0;i<n;i++)offsets.push([r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
}

export function refineCentrelines({residentialPaths,directPoints,routedLandings,direct},{obstacles,controllers,landings,ground,valid,gradeLimit,street}){
  const near=nearIndex(obstacles,7.7);
  const nodes=new Map(),touched=new Set();
  function node(p){
    const k=p.join();
    if(!nodes.has(k))nodes.set(k,{p,records:[],arrivals:[],doors:[]});
    const n=nodes.get(k);
    n.records.push(p);
    return n;
  }
  let clearance=.4202;
  function safe([x,z],[u,v]){
    for(const b of near((x+u)/2,(z+v)/2)){
      if(crossesFootprint(x,z,u,v,b,controllers.has(b)?clearance:undefined))return false;
    }
    return true;
  }
  function clear(p,q){
    if(!safe(p,q))return false;
    const d=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if(d<.01||d>12)return false;
    const n=Math.ceil(d/.09);
    let y=ground(...p);
    for(let i=1;i<=n;i++){
      const x=p[0]+(q[0]-p[0])*i/n,z=p[1]+(q[1]-p[1])*i/n;
      const h=ground(x,z);
      if(!valid(x,z)||Math.abs(h-y)>gradeLimit*d/n)return false;
      y=h;
    }
    return true;
  }
  for(const [i,{pts}] of residentialPaths.entries()){
    const line=pts.map(node);
    line[0].doors.push(landings[routedLandings[i]]);
    for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j];
      a.exit=b;b.arrivals.push(a);
      if(!safe(a.p,b.p)){touched.add(a);touched.add(b)}
    }
  }
  directPoints.forEach((p,i)=>node(p).doors.push(landings[direct[i]]));
  for(const n of nodes.values())if(!safe(n.p,n.p))touched.add(n);
  // The directed trace graph is a forest. Keep all references to a
  // junction coincident. Never move a point onto another branch.
  const occupied=new Set(nodes.keys());
  const choices=new Map();
  function* candidates(n){
    const [x,z]=n.p;
    for(const [dx,dz] of offsets){
      const p=dx||dz?[Math.round((x+dx)*1000)/1000,Math.round((z+dz)*1000)/1000]:n.p;
      if(p!==n.p&&occupied.has(p.join()))continue;
      if(!safe(p,p)||!valid(...p))continue;
      if(!n.exit&&!street(...p))continue;
      if(n.doors.some(d=>Math.hypot(p[0]-d.x,p[1]-d.z)>2.28))continue;
      if(n.arrivals.some(a=>!touched.has(a)&&!clear(p,a.p)))continue;
      yield p;
    }
  }
  function select(n,child){
    // The first candidate that satisfies the fixed trunk and all incoming
    // branches keeps a deterministic local adjustment.
    if(n.clearance!==clearance){
      n.clearance=clearance;
      n.candidates=[...candidates(n)];
      n.dead=new Set();
    }
    for(const p of n.candidates){
      if(n.dead.has(p))continue;
      if(child&&!clear(p,child))continue;
      if(!n.arrivals.every(a=>!touched.has(a)||select(a,p))){n.dead.add(p);continue}
      choices.set(n,p);
      return true;
    }
    return false;
  }
  const slide=[];
  for(const n of touched)if(!n.exit||!touched.has(n.exit)){
    if(!select(n,n.exit?.p)){
      // Allow up to 16 mm of normal controller slide at a tight return.
      // The worn line must still maintain the full separate reservation
      // against every obstacle. Report each such case for walking review.
      choices.clear();
      clearance=.4042;
      if(!select(n,n.exit?.p))throw new Error('No verified walking clearance at '+n.p);
      slide.push([...n.p]);
      clearance=.4202;
    }
    for(const [b,point] of choices)if(point!==b.p){
      for(const row of b.records){row[0]=point[0];row[1]=point[1]}
      occupied.add(point.join());
    }
    choices.clear();
  }
  if(slide.length)console.log("Check controller slide at",slide);
  return {slide,touched:touched.size};
}
