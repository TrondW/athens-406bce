// What a frame may spend on building the places near the walker, shared by all
// who build. Each of them used to keep to its own limit, and after an arrival
// five or six limits were spent in the same frame. Whoever is turned away
// goes first in the next one.
const PATIENCE=8; // pictures
export function createFrameShare(limit=9,clock=()=>performance.now()){
  let used=0,frame=0,on=false;const waiting=new Map(),later=new Map();
  // The last job that could not be cut small enough, for whoever looks for halts.
  const told=(who,start)=>{const ms=clock()-start;if(ms>16)api.long={who,ms,at:start};return ms};
  const api={
    limit,
    long:null,
    /** While pictures are drawn in slices (between.js) there is time left over between them, and quiet work goes there. */
    spares:false,
    // Play opens each frame. Stills and film steps never do, and have no limit.
    open(){on=true;frame++;used=0;for(const [k,w] of waiting)if(w.last<frame-3)waiting.delete(k)},
    close(){on=false},
    // Do `work(ms)` for `who` if there is time, with no more than `ms` to spend.
    // Returns what it gave, or undefined when it has to wait.
    // `quiet` work needs no answer at once. It must not keep anything from the picture it is called in.
    give(who,ms,work,quiet=false){
      if(!on)return work(ms);
      if(quiet&&api.spares&&ms<=limit){
        const own=later.get(who);
        if(!own||frame-own.from<PATIENCE){later.set(who,{ms,work,from:own?.from??frame});return}
        // Nothing was left over for a while.
      }
      later.delete(who);
      const own=waiting.get(who);let turn=used<limit;
      if(turn)for(const [k,w] of waiting)if(k!==who&&w.last===frame-1&&w.from<(own?.from??frame)){turn=false;break}
      if(!turn){if(own)own.last=frame;else waiting.set(who,{from:frame,last:frame});return}
      waiting.delete(who);
      const start=clock();
      try{return work(Math.max(1,Math.min(ms,limit-used)))}finally{used+=told(who,start)}
    },
    /** Do quiet work for up to `left` ms, whoever has waited longest first. False when there is none. */
    spend(left){
      const end=clock()+left;let any=false;
      for(const [who,w] of later){
        const ms=Math.min(w.ms,end-clock());if(ms<.4)break;
        later.delete(who);any=true;const start=clock();w.work(ms);told(who,start);
      }
      return any;
    },
    get used(){return used},
    /** False for stills and film steps, which may take their time. */
    get playing(){return on},
  };
  return api;
}
export const frameShare=createFrameShare();
