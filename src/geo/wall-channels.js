// Wall, road and channel intersections in metres east and south. Field
// locations come from attic-waters.js. The lateral reserves model open
// beds. They do not describe surviving headwalls, arches or sluices.
import {waterSegments} from './attic-waters.js';
import {THEMISTOCLEAN_WALL_RING,gatePlan,wallTowers} from '../city/athens_master_plan.js';

const streams=waterSegments();
export function channelCuts([x,z],tx,tz,length,width=0){
  const cuts=[];
  for(const s of streams){
    const u=(s.x-x)*tx+(s.z-z)*tz,v=(s.z-z)*tx-(s.x-x)*tz;
    const along=s.dx*tx+s.dz*tz,across=s.dz*tx-s.dx*tz;
    if(Math.abs(across)<1e-6)continue;
    const t=-v/across,at=u+t*along;
    if(t<0||t>1||at<0||at>length)continue;
    // The first term clears the model channel and 1.2 m of bank either
    // side. At oblique crossings the outer face reaches water sooner.
    const pad=((s.reach.width/2+1.2)*s.length+width/2*Math.abs(along))/Math.abs(across);
    cuts.push({start:at-pad,end:at+pad,river:s.reach.river,point:[x+at*tx,z+at*tz]});
  }
  return cuts.sort((a,b)=>a.start-b.start);
}

// Split the actual wall strip and its solid volumes with the same end
// stations. Hold the earlier tower pitch rather than restarting the series
// at each bank. The existing Sacred Gate already spans the water outlet.
export function* dryWallSpans(pts,gates,overhang=0){
  const city=pts===THEMISTOCLEAN_WALL_RING;
  for(let i=0;i<pts.length-(city?0:1);i++){
    const next=(i+1)%pts.length,[x,z]=pts[i],[u,v]=pts[next];
    const length=Math.hypot(u-x,v-z);
    const g0=city&&gates.get(i),g1=city&&gates.get(next);
    const start=g0?gatePlan(g0).cut:-overhang;
    const end=g1?gatePlan(g1).incoming:-overhang;
    const stop=length-end;
    if(stop<=start)continue;
    const towers=wallTowers(pts,i,start,end);
    const cuts=channelCuts([x,z],(u-x)/length,(v-z)/length,length,5.6);
    const span=(a,b)=>({
      i,start:a,stop:b,startBank:a>start,endBank:b<stop,
      gate0:a===start?g0:null,gate1:b===stop?g1:null,
      towers:towers.filter(t=>t.at-t.half-.6>a&&t.at+t.half+.6<b),
    });
    let cursor=start;
    for(const cut of cuts){
      if(cut.end<=cursor||cut.start>=stop)continue;
      if(cut.start>cursor)yield span(cursor,cut.start);
      cursor=Math.max(cursor,cut.end);
    }
    if(stop>cursor)yield span(cursor,stop);
  }
}
