// Coins on a page. The small ones lie ready on one sheet of pictures, struck
// beforehand by tools/coin-sheet.mjs. The one in his hand is struck finely on a
// thread of its own, ahead of time where one can tell which it will be, and the
// light follows the pointer, the finger or the right stick over it. Until it is
// there the one from the sheet lies in its place: there is never a hole.
import {flan,shine} from './metal.js';
/** Five coins of each kind, no two alike. */
export const five=v=>({turn:v*11-22,off:[v*2%5-2,v*3%5-2],wear:v*.2,seed:v*11-22});
const worn={...five(1),wear:.8,edge:true};
/** Everything on the sheet: name → [die, side of the picture, coin], and where it lies. */
export const sheet=(()=>{
  const list=[];for(const [k,n] of [['owl',148],['drachma',100],['half',74],['obol',54]]){
    for(const copper of [false,true])for(let v=0;v<5;v++)list.push([k+v+(copper?'c':''),k,n,copper?{...five(v),copper}:five(v)]);
    if(n>99)list.push([k+'e',k,n,worn]);
    if(k==='owl')list.push(['head','head',n,five(2)],['heade','head',n,worn],['foreign','foreign',n,five(2)]);
    if(k==='drachma')list.push(['small','small',n,five(2)],['smalle','small',n,worn]);
  }
  const W=1036,at=new Map();let x=0,y=0,row=0;for(const [name,die,n,c] of list){if(x+n>W){x=0;y+=row;row=0}at.set(name,{die,n,c,x,y});x+=n;row=Math.max(row,n)}
  return {W,H:y+row,at};
})();
const real=()=>typeof document!=='undefined'&&!!document.createElement;
let picture=null,waiting=[];
const canvas=n=>{const e=document.createElement('canvas');e.width=e.height=n;e.className='coin';return e};
/** Fetch the sheet. When his life begins, so that it is there long before the first purse is opened. */
export function warm(){
  if(picture||!real()||typeof Image==='undefined')return;const i=picture=new Image();i.src=new URL('./coins.webp',import.meta.url).href;
  i.decode().then(()=>{i.ready=true;for(const f of waiting)f();waiting=[]},()=>{picture=null});
}
const lay=(x,tile,n,turn=0)=>{const t=sheet.at.get(tile),go=()=>{x.save();x.translate(n/2,n/2);x.rotate(turn*Math.PI/180);x.drawImage(picture,t.x,t.y,t.n,t.n,-n/2,-n/2,n,n);x.restore()};if(picture?.ready){go();return true}warm();return go};
/** A small coin. v: which of the five. */
export function small(h,kind,v=0,{copper=false,edge=false,cls=kind}={}){
  const e=h('span.pic.metal'+(cls?'.'+cls:''),{'aria-hidden':'true'});if(!real())return e;
  const name=kind+(edge&&sheet.at.has(kind+'e')?'e':((v%5)+5)%5+(copper?'c':'')),el=canvas(sheet.at.get(name).n),x=el.getContext('2d');e.append(el);
  const r=lay(x,name,el.width);if(r!==true){e.classList.add('raw');waiting.push(()=>{r();e.classList.remove('raw')})}return e;
}
// ---- the one in his hand ----
const N=400,struck=new Map(),ask=new Map();let mint=null,count=0,queue=Promise.resolve();
const here=(q,then)=>{queue=queue.then(()=>new Promise(r=>setTimeout(r,30))).then(()=>then(flan(q.name,q.n,q.c)))};
const strike=(q,then)=>{
  if(mint===null)try{mint=new Worker(new URL('./metal-work.js',import.meta.url),{type:'module'});
    mint.onmessage=({data})=>{const a=ask.get(data.id);ask.delete(data.id);a?.then(data.f)};
    // Without the thread: here, one at a time, between the frames.
    mint.onerror=e=>{e.preventDefault?.();mint=false;for(const a of ask.values())here(a.q,a.then);ask.clear()}}catch{mint=false}
  if(!mint)return here(q,then);const id=++count;ask.set(id,{q,then});mint.postMessage({id,...q});
};
const dieOf=(kind,c,side)=>side==='head'?(kind==='owl'?'head':'small'):c.style?'foreign':kind;
const tidy=({turn=0,off=[0,0],wear=.3,edge,scratch,cut,kind,seed})=>({turn,off,wear,seed:seed??turn,...(edge?{edge}:{}),...(scratch?{scratch}:{}),...(cut?{cut,kind}:{})});
const keyOf=(name,c)=>name+JSON.stringify(tidy(c));
const get=(name,c)=>{
  const key=keyOf(name,c);let k=struck.get(key);if(k){struck.delete(key);struck.set(key,k);return k}
  k={f:null,wait:[]};struck.set(key,k);strike({name,n:N,c:tidy(c)},f=>{k.f=f;for(const w of k.wait)w();k.wait=[]});
  // Five of them at most lie on the bench.
  for(const [a,b] of struck){if(struck.size<=5)break;if(b.f&&b!==k)struck.delete(a)}return k;
};
/** He will look at this one soon. */
export const ahead=(kind,c={},side='owl')=>{if(real()&&typeof requestAnimationFrame==='function')get(dieOf(kind,c,side),c)};
/** The first owl, both sides. */
export const FIRST={owl:{turn:-6,wear:.2,off:[2,1]},head:{turn:4,wear:.45,off:[2,1]}};
export const PLATED={edge:true,turn:6,wear:.8};
const REST=[-.55,-.62];let hand=null;
/** The coin he is looking at. Asked for again, it is the same picture: a page drawn anew does not begin again. */
export function close(h,life,kind,c={},{side='owl',cls=''}={}){
  const box=h('span.pic.metal'+(cls?'.'+cls:''),{'aria-hidden':'true'});if(!real())return box;
  const name=dieOf(kind,c,side),key=keyOf(name,c)+cls;if(hand?.key===key&&!hand.over)return hand.el;
  const old=hand,el=canvas(N),x=el.getContext('2d'),coin=get(name,c);box.append(el);
  const me={key,el:box,plain:keyOf(name,{...c,cut:false}),canvas:el},img=x.createImageData(N,N),still=life.host.still?.();let lx=still?REST[0]:.75,ly=still?REST[1]:-.35,tx=REST[0],ty=REST[1],run=0,seen=false,late=0;
  const light=()=>{shine(coin.f,img.data,lx,ly,.62);x.putImageData(img,0,0)};
  if(coin.f)light();
  else if(c.cut&&old?.plain===me.plain)x.drawImage(old.canvas,0,0);
  else{const base=name+(c.edge&&sheet.at.has(name+'e')?'e':sheet.at.has(name)?'':'2'),r=lay(x,base,N,(c.turn??0)-sheet.at.get(base).c.turn);if(r!==true){box.classList.add('raw');waiting.push(()=>{if(!coin.f&&!me.over)r();box.classList.remove('raw')})}}
  old?.gone();
  const step=()=>{run=0;if(me.over)return;if(!box.isConnected){if(seen||late++>120)return me.gone();run=requestAnimationFrame(step);return}seen=true;if(!coin.f)return;
    const p=life.host.device?.()==='gamepad'?[...navigator.getGamepads?.()??[]].find(Boolean):null;if(p){const a=p.axes[2]??0,b=p.axes[3]??0;if(Math.hypot(a,b)>.2){tx=a*.95;ty=b*.95}}
    const dx=tx-lx,dy=ty-ly;if(Math.abs(dx)+Math.abs(dy)>.012){const k=still?1:.11;lx+=dx*k;ly+=dy*k;light();run=requestAnimationFrame(step)}else if(p)run=requestAnimationFrame(step)};
  const go=()=>{run||=requestAnimationFrame(step)};
  const move=e=>{const r=box.getBoundingClientRect();if(!r.width)return;const u=(e.clientX-r.left)/r.width*2-1,v=(e.clientY-r.top)/r.height*2-1,m=Math.max(1,Math.hypot(u,v)/.95);tx=u/m;ty=v/m;go()};
  me.gone=()=>{if(me.over)return;me.over=true;removeEventListener('pointermove',move);if(run)cancelAnimationFrame(run);if(hand===me)hand=null};
  addEventListener('pointermove',move,{passive:true});hand=me;
  if(!coin.f)coin.wait.push(()=>{if(me.over)return;box.classList.remove('raw');light();go()});go();return box;
}
