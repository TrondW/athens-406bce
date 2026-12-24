// What a frame may spend on building the places near the walker, shared by all
// who build. Each of them used to keep to its own limit, and after an arrival
// five or six limits were spent in the same frame. Whoever is turned away
// goes first in the next one.
export function createFrameShare(limit=9,clock=()=>performance.now()){
  let used=0,frame=0,on=false;const waiting=new Map();
  return {
    limit,
    // Play opens each frame. Stills and film steps never do, and have no limit.
    open(){on=true;frame++;used=0;for(const [k,w] of waiting)if(w.last<frame-3)waiting.delete(k)},
    close(){on=false},
    // Do `work(ms)` for `who` if there is time, with no more than `ms` to spend.
    // Returns what it gave, or undefined when it has to wait.
    give(who,ms,work){
      if(!on)return work(ms);
      const own=waiting.get(who);let turn=used<limit;
      if(turn)for(const [k,w] of waiting)if(k!==who&&w.last===frame-1&&w.from<(own?.from??frame)){turn=false;break}
      if(!turn){if(own)own.last=frame;else waiting.set(who,{from:frame,last:frame});return}
      waiting.delete(who);
      const start=clock();
      try{return work(Math.max(1,Math.min(ms,limit-used)))}finally{used+=clock()-start}
    },
    get used(){return used},
    /** False for stills and film steps, which may take their time. */
    get playing(){return on},
  };
}
export const frameShare=createFrameShare();
