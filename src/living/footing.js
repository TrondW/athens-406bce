// Where somebody who keeps one place may really stand. The old crowd positions were tested against stalls and a few
// monuments when they were chosen, and trusted ever after; buildings that came later closed round some of them.
const REACH=.35;   // from the middle of the body to a wall, column, step or altar

/**
 * m: {x,z,...} from a post; y: its floor; hit(x,z,y,radius): the stones there. Returns m, or m a step aside where a
 * step is enough, or null where the place lies inside something. Whoever sits, or stands on something the post
 * itself names (`lift`), or belongs to a team whose tools are measured in (`court`), has been placed by hand.
 */
export function footing(m,y,hit,ground){
  if(m.sit||m.lift||m.court)return m;
  const first=hit(m.x,m.z,y,REACH);
  if(!first.hitCount)return m;
  // Out along the shortest way, a little further than the wall asks, at most one step.
  const dx=first.x-m.x,dz=first.z-m.z,l=Math.hypot(dx,dz);
  if(l<.75&&l>1e-6){
    const x=first.x+dx/l*.04,z=first.z+dz/l*.04;
    if(!hit(x,z,y,REACH).hitCount&&(!ground||Math.abs(ground(x,z)-y)<.25))return {...m,x,z};
  }
  return null;
}

/**
 * For whoever has no place left by `footing`: the nearest clear spot on the same floor from which one can walk on for
 * AWAY metres in the open. Nobody comes back into a shut corner. Null where there is none within `far`.
 */
const FAR=4.6,AWAY=12,CELL=.45;
export function refuge(m,y,hit,ground,far=FAR){
  if(m.sit||m.lift||m.court)return null;
  for(let r=.6;r<=far;r+=.4)for(let k=0,n=Math.ceil(r*12);k<n;k++){
    const a=m.yaw+k/n*2*Math.PI,x=m.x+Math.sin(a)*r,z=m.z+Math.cos(a)*r,h=ground(x,z);
    if(Math.abs(h-y)<.4&&!hit(x,z,h,REACH+.1).hitCount&&leadsOn(x,z,h,hit,ground))return {...m,x,z,y:h};
  }
  return null;
}
function leadsOn(x,z,h,hit,ground){
  const seen=new Set(['0,0']),line=[[0,0,h]];
  while(line.length&&seen.size<2600){
    const [i,j,y]=line.shift();
    if(Math.hypot(i,j)*CELL>AWAY)return true;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const key=(i+a)+','+(j+b);if(seen.has(key))continue;seen.add(key);
      const p=x+(i+a)*CELL,q=z+(j+b)*CELL,t=ground(p,q);
      if(Math.abs(t-y)<=.4&&!hit(p,q,t,.3).hitCount)line.push([i+a,j+b,t]);
    }
  }
  return false;
}
