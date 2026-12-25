// Work that may wait until the visitor has control. A piece of work is a
// function, or a generator that rests at each `yield`. In every frame the
// runner does steps until its time is used up, so the picture keeps moving.
export const whole=work=>{const steps=work();if(typeof steps?.next!=='function')return steps;for(;;){const s=steps.next();if(s.done)return s.value}};
export async function inSteps(works,{ms=6,next=()=>new Promise(done=>requestAnimationFrame(done)),clock=()=>performance.now(),slow}={}){
  const span=typeof ms==='function'?ms:()=>ms;
  await next();let until=clock()+span();
  for(const work of works){
    const steps=work();if(typeof steps?.next!=='function')continue;
    for(let n=0,last;;n++){
      if(clock()>=until){await next();until=clock()+span()}
      const at=clock(),{done,value}=steps.next();slow?.(last??n,clock()-at,work);last=value;
      if(done)break;
    }
  }
}

// Builders were written to run in one go: they list the trees, ask for the models, and go on
// clearing the list. Now they rest in between, and a model that is already here would be set
// up from a list that is not finished. So whatever is asked for during a build is handed
// over when that build is done, in the order in which it came, and never in the middle.
let builds=0;const held=[];
const done=()=>builds?new Promise(go=>held.push(go)):null;
/** A promise that keeps what it brings until no builder is at work. */
export const delivered=promise=>promise.then(async v=>{while(builds)await done();return v},async e=>{while(builds)await done();throw e});
/** A loader (three.js) that does so. */
export function patient(loader){
  // Looked up at every call: a test may have put something else in the place of the class's own.
  const kind=Object.getPrototypeOf(loader),own=Object.hasOwn(loader,'load')?{load:loader.load}:kind;
  loader.load=function(url,ok,progress,fail){
    return own.load.call(this,url,v=>{if(!builds)return ok(v);delivered(Promise.resolve(v)).then(ok).catch(e=>fail?fail(e):console.error(e))},progress,fail);
  };
  return loader;
}
/** Runs a builder that rests at times. Then come the things it was brought meanwhile, one by one. */
export async function building(run,rest){
  builds++;
  try{return await run()}
  finally{builds--;while(!builds&&held.length){held.shift()();await rest()}}
}
