// A start that stands still must not keep a visitor before a bar for ever. As
// long as files arrive or steps finish, nobody is told anything. After a minute
// in which nothing has come the page says so and offers to begin again.
/** `tell(true)` when the start stands still, `tell(false)` when it goes on. Returns {moved, tick, end}. */
export function createStartWatch(tell,{patience=60,step=5}={}){
  // Counted in ticks, not by the clock: while the page itself works no tick comes.
  let still=0,said=false;
  return {
    moved(){still=0;if(said){said=false;tell(false)}},
    tick(){if(document.hidden)return;still+=step;if(still>=patience&&!said){said=true;tell(true)}},
    end(){this.tick=()=>{};if(said){said=false;tell(false)}},
  };
}
/** What a visitor reads when the city cannot be built. `box` holds the bar, `line` is its text. The reason stands in the console. */
export function startFailed(box,line,again=()=>location.reload()){
  if(line)line.textContent='The city did not load. A part of it never arrived.';
  const note=document.createElement('p'),button=document.createElement('button');note.className='loading-again failed';note.setAttribute('role','alert');
  button.type='button';button.textContent='Try again';button.onclick=again;note.append('This is usually the connection.',button);
  box?.append(note);button.focus?.({preventScroll:true});
}
/** Puts the watch on a loading page. `box` holds the bar and its text. */
export function watchStart(box,again=()=>location.reload()){
  let note=null;
  const watch=createStartWatch(on=>{
    if(!on){note?.remove();return}
    if(!note){
      note=document.createElement('p');note.className='loading-again';note.setAttribute('role','status');
      const button=document.createElement('button');button.type='button';button.textContent='Try again';button.onclick=again;
      note.append('Nothing has arrived for a minute. You can wait, or ',button);
    }
    box?.append(note);
  });
  const timer=setInterval(()=>watch.tick(),5000);
  let files=null;
  try{files=new PerformanceObserver(()=>watch.moved());files.observe({type:'resource'})}catch{}
  return {moved:()=>watch.moved(),end(){clearInterval(timer);files?.disconnect();watch.end()}};
}
