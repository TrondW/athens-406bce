// Puts the small vase pictures (sketch.js) into a page once it stands. list: [canvas,[scene,options]].
/** Paint when the page stands; a page that has gone again is left alone. */
export function picture(list,o){
  if(!globalThis.requestAnimationFrame||!globalThis.document?.body)return;
  import('./sketch.js').then(({paint})=>{const next=()=>{const p=list.shift();if(!p)return;if(p[0].isConnected)try{paint(p[0],...p[1],o)}catch(e){console.warn('[hud] picture',e)}if(list.length)requestAnimationFrame(next)};requestAnimationFrame(next)}).catch(()=>{});
}
