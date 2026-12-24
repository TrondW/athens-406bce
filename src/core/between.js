// A rich picture of the city takes longer than one refresh of the screen. Drawn in one go it holds everything up, and a
// walk is seen thirty times a second at best. Here the work for a picture is done in slices that end before the next
// refresh, and every refresh shows something new: the finished picture, or the one that lies between it and the picture
// before (gl-optics.js, show). The eye and Lykos then move sixty times a second, whatever the city costs.
//
//   n = 1   the whole picture fits into one refresh: nothing is sliced, nothing lies between.
//   n = 2   thirty pictures a second, each shown twice: half way to it, and arrived.
//   n = 3   twenty of them, for a slow moment. It is the last step.
//
// A piece of work is a generator. What it yields is the name of the piece that comes next. 'gate' is a piece that must
// wait until the picture on the screen has been shown for the last time.
const RESERVE=-2.5; // ms a slice may run into the next refresh: showing a picture takes less than one, so it is still in time
const ROOM=3; // ms of each refresh that go to showing, and to the browser itself
export function betweenPictures({begin,show,later,spare=null,clock=()=>performance.now(),most=3,screen=1000/60}){
  const cost=new Map(),gaps=[],work=new Float32Array(60);
  let n=1,job=null,next='',ready=false,front=false,step=1,of=1,inside=false,spent=0,before=0,strain=0;
  let late=0,since=0,wait=240,tried=false,at=0,seen=0,queued=false,limit=0,held=0;
  const share=q=>{const s=Array.from(work.subarray(0,Math.min(seen,60))).sort((a,b)=>a-b);return s[Math.floor(s.length*q)]??Infinity};
  const change=to=>{n=to;late=since=at=seen=0};
  const took=ms=>{work[at]=ms;at=(at+1)%60;seen++};
  function piece(){
    const t=clock();inside=true;let r;
    try{r=job.next()}catch(e){job=null;throw e}finally{inside=false}
    const ms=clock()-t;spent+=ms;
    if(next){const old=cost.get(next);cost.set(next,old===undefined?ms:ms>old?old+(ms-old)*.5:old+(ms-old)*.08)}
    if(r.done){job=null;next='';ready=true;took(spent);api.note?.('done',spent)}else next=r.value??'';
    return !r.done;
  }
  function start(stamp){spent=0;held=0;next='';job=begin(stamp,n)}
  // One slice. The first piece is always done, or nothing would ever end.
  function slice(){
    queued=false;if(!job)return;
    api.note?.('slice',limit-clock());
    for(let any=false;job;any=true){
      if(next==='gate'&&front&&step<of){api.note?.('gate',limit-clock());return}
      if(any&&clock()+(cost.get(next)??0)>limit){api.note?.(next,limit-clock());return}
      piece();
    }
    // The picture is done, and it is not yet time for the next one.
    if(ready&&spare){const left=limit+RESERVE-1-clock();if(left>.5)spare(left)}
  }
  const api={
    cost,note:null,
    get every(){return n},get screen(){return screen},get strain(){return strain},get late(){return late},get busy(){return !!job},
    /** At each refresh of the screen, with the browser's time of it. */
    refresh(stamp){
      const gap=stamp-before;before=stamp;
      if(gap>3&&gap<60){gaps.push(gap);if(gaps.length===31){gaps.sort((a,b)=>a-b);screen=gaps[10];gaps.length=0}}
      if(gap>300){strain=0;late=0}else strain+=((gap>1.5*screen?1:0)-strain)*.03;
      since++;
      if(n===1){
        api.finish();front=ready=false;
        const t=clock();spent=0;job=begin(stamp,1);while(job)piece();ready=false;
        late+=((gap>1.5*screen&&gap<300?1:0)-late)*.03;
        if(late>.16&&since>30){if(tried&&since<900)wait=Math.min(wait*2,7200);tried=false;change(2)}
        else if(since===900)wait=240;
        return;
      }
      let missed=0;
      if(front&&step<of)show(++step/of);
      else if(ready){ready=false;front=true;of=n;step=1;show(1/n)}
      else if(front)missed=1;
      if(gap<300)late+=(Math.max(missed,gap>1.5*screen?1:0)-late)*.03;
      if(!job&&!ready){
        // Between two pictures one may change the beat.
        if(late>.14&&since>40&&n<most)change(n+1);
        else if(since>wait&&late<.06&&share(.92)<(n-1)*(screen-ROOM)*.95){tried=true;change(n-1);if(n===1)return}
        start(stamp);
      }
      if(job&&!queued){limit=stamp+screen-RESERVE;queued=true;later(slice)}
    },
    /** Whoever needs a whole picture now gets this one done first. */
    finish(){if(inside)return;while(job)piece();},
    /** Nothing half done and nothing old is kept: before a pause, a cut, or a new size. */
    rest(){if(inside)return;api.finish();ready=front=false;step=of=1},
  };
  return api;
}
/** Work right after the picture of this refresh has gone to the screen, before the next. */
export function afterPaint(){
  const line=[],{port1,port2}=new MessageChannel();
  port1.onmessage=()=>{const work=line.shift();work?.()};
  return work=>{line.push(work);port2.postMessage(0)};
}
