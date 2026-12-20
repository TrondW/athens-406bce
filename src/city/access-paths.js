// Offline, static walking graph. Match the collision capsule (38 cm).
// These are inferred walking lines. No historic road is added by a route.
export const walkerRadius=.3802;

// An isolated doorway can have its only exit at the end of a stair.
// Examine the full edge of the last tread and its outward sides.
// Reach is bounded by the first patch of wear painted around the landing.
export function startOnLanding(door,grid,ground,limit){
  const {cells,cost,height,rectangle,at}=grid;
  const {x,z,width,rotY}=door,s=Math.sin(rotY),c=Math.cos(rotY);
  let best=Infinity,id,accessible,near=Infinity;
  const usable=Math.max(0,width/2-walkerRadius);
  rectangle(x,z,2.3,2.3,(a,u,v)=>{
    if(!cells[a])return;
    const forward=(u-x)*s+(v-z)*c,side=(u-x)*c-(v-z)*s;
    const lateral=Math.abs(side)>width/2+walkerRadius;
    if(forward<(lateral?-.20:.02))return;
    const d=Math.hypot(u-x,v-z);
    if(d<walkerRadius||d>2.28)return;
    const along=Math.max(-usable,Math.min(usable,side));
    const startX=x+c*along,startZ=z-s*along;
    const reach=Math.hypot(u-startX,v-startZ);
    if(reach<walkerRadius||Math.abs(height[a]-ground(startX,startZ))>limit*reach)return;
    // Allow the nose of the stair itself, then sample one continuous
    // exit. Reject a target on the far side of any other occupied cell.
    const entry=lateral?Math.min(reach,Math.max(.55,reach*walkerRadius*2/(Math.abs(side)-usable))):.56;
    for(let t=entry;t<reach-.09;t+=.085){
      if(!cells[at(startX+(u-startX)*t/reach,startZ+(v-startZ)*t/reach)])return;
    }
    if(d<near){accessible=a;near=d}
    const score=d+Math.abs(side)*1.7+.12*cost[a]+(lateral?.65:0);
    if(score<best){best=score;id=a}
  });
  return {id,accessible};
}

// Two .42 m endpoints 25 cm apart diagonally already clear a 38 cm
// capsule around a convex corner. For tighter endpoints test the nearest
// point of each corner against the actual line, in the obstacle's frame.
export function pinchMask(x,z,c,s,w,d,step){
  let flags=0;
  for(let i=0;i<8;i++){
    const dx=i<2||i>3?(i<2?2*i-1:i<6?-1:1)*step:0;
    const dz=i<2?0:(i%2?step:-step);
    const u=dx*c-dz*s,v=dx*s+dz*c;
    const a=Math.sign(x)*w-x,b=Math.sign(z)*d-z;
    const t=(a*u+b*v)/(u*u+v*v);
    if(t>0&&t<1&&(a-t*u)**2+(b-t*v)**2<walkerRadius**2)flags|=1<<i;
  }
  return flags;
}

// Accumulate the exact distance to the receiving street along each
// exported chain. A shared tail is evaluated once. Any cycle indicates
// bad links in the exported geometry and invalidates the access audit.
export function routeDistances(paths){
  const next=new Map(),lengths=new Map();
  for(const {pts} of paths)for(let j=1;j<pts.length;j++){
    const a=pts[j-1],b=pts[j],key=a.join();
    if(next.has(key))throw new Error('Conflicting path directions at '+key);
    next.set(key,{key:b.join(),length:Math.hypot(b[0]-a[0],b[1]-a[1])});
  }
  return paths.map(({pts})=>{
    let key=pts[0].join();
    const stack=[];
    while(next.has(key)&&!lengths.has(key)){
      lengths.set(key,NaN);
      stack.push(key);
      key=next.get(key).key;
    }
    let length=lengths.get(key)??0;
    if(!Number.isFinite(length))throw new Error('Cyclic footway at '+key);
    while(stack.length){
      key=stack.pop();
      length+=next.get(key).length;
      lengths.set(key,length);
    }
    return Math.round(length*100)/100;
  });
}
