// A button under the thumb answers when it is touched, not when it is let go.
// Keys and screen readers still press it with a click. One touch counts once.
export function thumb(el,go,{wait,held,ms=350,now=()=>performance.now()}={}){
  let id=null,spent=-1e9,timer=0;
  const off=()=>{clearTimeout(timer);id=null};
  // No click may follow: by then something else can lie under the thumb.
  el.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  el.addEventListener('pointerdown',e=>{
    if(e.button||id!==null)return;
    spent=now();
    if(!wait?.())return void go();
    id=e.pointerId;try{el.setPointerCapture(id)}catch{}
    timer=setTimeout(()=>{if(id===null)return;off();held()},ms);
  });
  el.addEventListener('pointerup',e=>{
    spent=now();if(e.pointerId!==id)return;off();
    const r=el.getBoundingClientRect();
    if(e.clientX>r.left-20&&e.clientX<r.right+20&&e.clientY>r.top-20&&e.clientY<r.bottom+20)go();
  });
  el.addEventListener('pointercancel',e=>{if(e.pointerId===id)off()});
  el.addEventListener('click',()=>{if(now()-spent<700){spent=-1e9;return}go()});
  el.addEventListener('contextmenu',e=>e.preventDefault());
  return off;
}
