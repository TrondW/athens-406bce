// Puts the small vase pictures (sketch.js) into a page once it stands. list: [canvas,[scene,options]].
// Once painted, a picture keeps its people whole: when the page gets another shape, a turned phone say, it is painted anew.
function follow(canvas,again){
  if(!globalThis.ResizeObserver)return;
  let w=canvas.clientWidth,h=canvas.clientHeight;
  const o=new ResizeObserver(()=>{
    if(!canvas.isConnected)return o.disconnect();
    const x=canvas.clientWidth,y=canvas.clientHeight;if(!x||!y||Math.abs(x-w)<2&&Math.abs(y-h)<2)return;
    w=x;h=y;again();
  });o.observe(canvas);
}
/** Paint when the page stands; a page that has gone again is left alone. */
export function picture(list,o){
  if(!globalThis.requestAnimationFrame||!globalThis.document?.body)return;
  import('./sketch.js').then(({paint})=>{const next=()=>{const p=list.shift();if(!p)return;if(p[0].isConnected)try{const again=()=>paint(p[0],...p[1],o);again();if(o?.big)follow(p[0],again)}catch(e){console.warn('[hud] picture',e)}if(list.length)requestAnimationFrame(next)};requestAnimationFrame(next)}).catch(()=>{});
}
