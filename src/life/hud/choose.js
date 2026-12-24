// Which of the things around him the E key belongs to. Whatever is close and
// in front of the eyes wins, and what has been chosen is not given up for a
// trifle, so that the words on the screen never flicker.
export const TURN=.87;        // half of what he takes in: fifty degrees
const CLOSE=1.2;              // so near that it does not matter where he looks
const LOOSE=1.18,WIDER=.3;    // the chosen thing is held a little further and wider
const BASE=.4;                // every score lies above this below nought
export const BETTER=.25,LONG=.15; // another has to be a quarter better, for this many seconds
// Somebody of the errand he follows, this near: then E is for no passer-by.
export const OURS=4;
const PASSER=/^(greet|ask|meet):/;
export const HOLD=.8;          // words that have just come up stay up this long, while they are true
// An offer with light:true (a greeting) gives way to a weightier one at once.
export class Chooser{
  constructor(){this.from=-9;this.all=[];this.now=null;this.x=this.z=0;this.dx=0;this.dz=-1;this.rival=null;this.since=0}
  /** Look again: from (x,z) along (dx,dz). */
  look(x,z,dx,dz){const l=Math.hypot(dx,dz)||1;this.x=x;this.z=z;this.dx=dx/l;this.dz=dz/l;this.all.length=0}
  /** Something at `at` that can be used from `reach` metres. bias: how much it matters.
   *  round: so near (metres) that it can be used wherever he looks. */
  see(at,reach,make,bias=0,round=CLOSE){
    const x=at[0]-this.x,z=at[1]-this.z,r=Math.hypot(x,z);if(r>reach*LOOSE)return;
    const off=r<.05?0:Math.acos(Math.max(-1,Math.min(1,(x*this.dx+z*this.dz)/r)));
    if(off>TURN+WIDER&&r>round*LOOSE)return;
    const o=make();if(!o)return;
    this.put(o,r/reach*.7+off*.9-bias,r<=reach&&(off<=TURN||r<=round),r);
  }
  /** Something that has judged for itself how near it is. */
  put(o,score,strict=true,r=9){this.all.push({o,score,strict,r})}
  /** The one that E belongs to, or null. t: seconds. */
  pick(t=0){
    if(this.all.some(c=>c.o.errand&&c.r<=OURS))this.all=this.all.filter(c=>!PASSER.test(c.o.id));
    const old=this.now;let best=null,held=null;
    for(const c of this.all){
      if(old&&c.o.id===old.id&&(!held||c.score<held.score))held=c;
      if(c.strict&&(!best||c.score<best.score))best=c;
    }
    let c=best;
    if(held){
      c=held;
      if(best&&best.o.id!==old.id&&best.score+BASE<=(held.score+BASE)*(1-BETTER)){
        if(this.rival!==best.o.id){this.rival=best.o.id;this.since=t}
        if(t-this.since>=LONG-1e-6&&(t-this.from>=HOLD-1e-6||held.o.light&&!best.o.light))c=best;
      }else this.rival=null;
    }
    if(c!==held)this.rival=null;
    if(c&&c.o.id!==old?.id)this.from=t;
    return this.now=c?c.o:null;
  }
  /** Everything within reach, the best first, each once. */
  get within(){const seen=new Set();return this.all.filter(c=>c.strict).sort((a,b)=>a.score-b.score).map(c=>c.o).filter(o=>!seen.has(o.id)&&seen.add(o.id))}
}
/** The other things that could be done: what belongs to the first thing, then what else is near. At most five. */
export function others(first,within,extra=[]){
  const out=[],seen=new Set(first?[[first.text,first.name].filter(Boolean).join(' ')]:[]);
  const add=o=>{const text=[o.text,o.name].filter(Boolean).join(' ')+(o.title?': '+o.title:'');if(!o.act||seen.has(text)||out.length>=5)return;seen.add(text);out.push({text,act:o.act})};
  for(const o of first?.more??[])add(o);
  for(const o of within)if(o.id!==first?.id)add(o);
  for(const o of extra)if(o)add(o);
  return out;
}
