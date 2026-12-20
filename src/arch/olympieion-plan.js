import {bearingToRotY} from '../geo/enu.js';

export const olympieionDeck=.38;
export const courseHeight=.52;

// Match makeSiteGroup's nine probes and 65 cm margin around the foundation.
export function olympieionFloor({enu:[x,z],bearingDeg,W,L},ground){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let base=ground(x,z)+.65;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const u=i*(W+4.9),v=j*(L+4.9);
    base=Math.max(base,ground(x+c*u+s*v,z-s*u+c*v)+.45);
  }
  return base+olympieionDeck;
}

// The two runs are an interpretation. Each surviving course ends on a
// whole block and leaves clear air for the camera above the lower parts.
export function* olympieionCourses({courses:{offset,halfLength,width}}){
  for(const side of [-1,1]){
    const x=side*offset;
    const extents=[
      [[-halfLength,halfLength]],
      [[-halfLength,-22+.91*side],[15-1.78*side,halfLength]],
      [[-halfLength,-33-.7*side],[29+1.34*side,halfLength]],
    ];
    for(const [tier,segments] of extents.entries())for(const [start,end] of segments){
      const covered=z=>extents[tier+1]?.some(([lo,hi])=>z>lo&&z<hi);
      yield {x,start,end,tier,width:width-tier*.035,covered};
    }
  }
}
