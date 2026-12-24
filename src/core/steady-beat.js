// A screen shows a new picture sixty times a second or not at all. Work that
// takes 25 ms is shown after 33 ms, now and then after 17 or 50, and a walk
// through such pictures limps, however good the average is. So the game keeps
// to a beat that it can hold: every refresh of the screen, or every second one.
// It tries the quicker beat again when the work leaves room for it, and waits
// longer before the next attempt each time it did not last.
const SLOWEST=34; // never fewer than thirty pictures a second on purpose
export function steadyBeat(){
  const work=new Float32Array(90),gaps=[];
  let screen=1000/60,n=1,last=-Infinity,before=-Infinity,at=0,late=0,seen=0,since=0,wait=240,tried=false,skipped=false;
  const share=q=>{const s=Array.from(work.subarray(0,Math.min(seen,90))).sort((a,b)=>a-b);return s[Math.floor(s.length*q)]??Infinity};
  function change(to){n=to;at=late=seen=since=0}
  return {
    get every(){return n},get screen(){return screen},
    /** Called at each refresh of the screen. False: not yet, the last picture stays. */
    plays(stamp){
      const gap=stamp-before;before=stamp;
      // Work between two calls can hide the screen's own beat. After a picture that was left out there was none.
      if(gap>3&&gap<60&&(skipped||gap<screen*.9||share(.5)<gap*.5)){
        gaps.push(gap);if(gaps.length===30){gaps.sort((a,b)=>a-b);screen=gaps[10];gaps.length=0}
      }
      skipped=false;
      const past=stamp-last;
      if(past<(n-.5)*screen){skipped=true;return false}
      last=stamp;
      if(past>300)return true; // a pause, not a late picture
      since++;late+=((past>(n+.5)*screen?1:0)-late)*.03;
      if(late>.16&&since>30&&(n+1)*screen<SLOWEST+1){
        if(tried&&since<900)wait=Math.min(wait*2,7200);
        tried=false;change(n+1);
      }else if(n>1&&since>wait&&late<.1&&share(.92)<(n-1)*screen*.82){tried=true;change(n-1)}
      else if(since===900&&n===1)wait=240;
      return true;
    },
    /** How long the work for this picture took, in milliseconds. */
    took(ms){work[at]=ms;at=(at+1)%90;seen++},
    reset(){last=before=-Infinity},
  };
}
