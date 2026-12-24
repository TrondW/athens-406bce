// One visit to the city: who walks, how far the opening has come, and whether
// somebody is measuring. Modules read it here. `publish` shows the same record
// on the page for tools, which may also set `measuring` and `auditing` there.
const PHASES=['loading','playable','ready'];

export class Session {
  constructor(){this.walker=null;this.interiors=null;this.measuring=false;this.auditing=null;this.phase='loading';this.leisure=false;this.around=null}
  /** The opening only goes forward. */
  reach(phase){
    const to=PHASES.indexOf(phase);if(to<0)throw new Error('no such phase: '+phase);
    if(to>PHASES.indexOf(this.phase))this.phase=phase;
    return this;
  }
  // `leisure` is true while the title or a menu stands before the city: the
  // time for work that would cost a walker his smooth step.
  get playable(){return this.phase!=='loading'}
  get ready(){return this.phase==='ready'}
  /** Everything that can be seen from where the walker stands is there. A dark screen may open. */
  get near(){return this.ready||Boolean(this.around?.())}
  get walking(){return Boolean(this.walker?.active)}
}
export const session=new Session();

/** The names the review tools know. What a tool set beforehand is kept. */
export function publish(page,s=session){
  const views={
    __WALKER:['walker'],__INTERIORS:['interiors'],
    __BENCH_ACTIVE:['measuring'],__REVIEW_GPU_ERRORS:['auditing'],
    __PLAYABLE:['playable','playable'],__READY:['ready','ready'],
  };
  for(const [name,[key,phase]] of Object.entries(views)){
    const early=page[name];
    Object.defineProperty(page,name,{configurable:true,enumerable:true,
      // Unset names stay undefined: tools wait for `__READY`.
      get:()=>s[key]||undefined,
      set:phase?v=>{if(v)s.reach(phase)}:v=>{s[key]=v}});
    if(early)page[name]=early;
  }
  return s;
}
