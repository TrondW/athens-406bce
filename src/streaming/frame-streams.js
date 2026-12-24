// One queue for work that has to happen while the walker moves: building the
// near version of something, or freeing it again. Every source hands over a
// generator that yields often. The queue runs the nearest job first and stops
// when the frame's share of time is used, so no build can hold up a frame.
import {frameShare} from '../core/frame-share.js';

export function createFrameStreams(clock=()=>performance.now()){
  const sources=[],jobs=new Map();
  let x=NaN,z=NaN;
  const nearest=()=>{
    let best=null;
    for(const j of jobs.values())if(!best||j.distance<best.distance)best=j;
    return best;
  };
  const step=j=>{
    if(j.work.next().done)jobs.delete(j.key);
  };
  const api={
    // A source answers scan(x,z,want): call want(key,distance,generatorFactory)
    // for everything that should exist here and does not.
    add(source){sources.push(source);x=NaN;return source},
    get pending(){return jobs.size},
    rescan(u=x,v=z){
      x=u;z=v;
      const wanted=new Set();
      for(const s of sources)s.scan(x,z,(key,distance,make)=>{
        wanted.add(key);
        const j=jobs.get(key);
        if(j)j.distance=distance;else jobs.set(key,{key,distance,work:make()});
      });
      for(const [key,j] of jobs)if(!wanted.has(key)){j.work.return?.();jobs.delete(key)}
    },
    // Regular play. `ms` is the share of this frame. A jump gets a larger one,
    // because the picture has just cut to a new place.
    update(u,v,ms=3){
      const jump=!(Math.hypot(u-x,v-z)<25);
      if(!(Math.hypot(u-x,v-z)<2))api.rescan(u,v);
      if(jump)api.hurry=30;
      if(api.hurry>0){api.hurry--;ms=Math.max(ms,12)}
      if(!jobs.size)return;
      // The share may be given a little later, when the last job is already gone.
      const some=ms=>{const end=clock()+ms;while(jobs.size){step(nearest());if(!(clock()<end))break}};
      if(ms===Infinity)some(ms);else frameShare.give('streams',ms,some,true);
    },
    // Loading and stills: finish everything within `reach` metres now.
    flush(u,v,reach=Infinity){
      api.rescan(u,v);
      for(let j;(j=nearest())&&j.distance<=reach;)step(j);
    },
    show(u,y,v){for(const s of sources)s.show?.(u,y,v)},
    hurry:0,
  };
  return api;
}
