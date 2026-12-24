// Whether a hill or a wall hides something, without asking anew in every view.
// What was just seen is drawn for up to 27 more views before the next test, so
// an error can only show too much, never too little. A batch looks again in one
// view of four (view-rounds.js): that is about every fifth time. What a hill hides
// stays hidden until the eye has moved (see SLACK in gl-horizon.js). What a
// wall hides is tested each time.
export function sight(size=256){
  let until=new Uint32Array(size),behind=new Uint32Array(size);
  return (filter,i,ball,world)=>{
    if(!filter)return false;
    const now=filter.views;
    if(i>=until.length){
      const n=Math.max(i+1,2*until.length),a=new Uint32Array(n),b=new Uint32Array(n);
      a.set(until);b.set(behind);until=a;behind=b;
    }
    if(now<until[i])return false;
    const place=filter.place;
    if(place&&behind[i]===place)return true;
    if(filter.occluded(ball,world)){if(place&&filter.byHill)behind[i]=place;return true}
    if(now!==undefined)until[i]=now+12+(5*i&15);
    return false;
  };
}
