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
