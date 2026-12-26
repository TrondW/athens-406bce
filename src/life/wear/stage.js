// A page about clothes: the sheet at one side, and he himself in the rest of the
// picture (mirror.js). He is turned by dragging beside the sheet, with Q and R,
// or with a button. Where he cannot be seen (no body yet, on a horse, in the
// water) the sheet stands in the middle and has only the drawings.
//   page.later(seconds,f)
//   const page=stage(life,{title,small,body,…as screen.js})      page.mirror may be null
//   page.hands()                    the lens stays for the next page: stage(life,{…,mirror:page.hands()})
import {open} from '../screen.js';
import {keycap} from '../inputs.js';
import {Mirror} from './mirror.js';
import {leave} from './leave.js';
const WAIT=3.6;
export function stage(life,{closed,update,onKey,onPad,kind='market.wear',mirror:kept=null,seller=null,sold=[],...o}){
  const h=life.host.h,mirror=kept&&!kept.over?kept:Mirror.open(life,{seller,sold});let t=0,drag=null,wait=[],w8=WAIT;
  const step=by=>mirror?.turn(by);
  // The sheet comes when the lens stands and he is seen: until then he is the whole picture (WAIT seconds at the most).
  let held=!!mirror&&!mirror.calm&&mirror!==kept,gives=false;const show=()=>{if(!held)return;held=false;page.el.classList.remove('coming');page.shown?.();frame()};
  // The lens glides back behind him after this one: his own feet begin it (leave.js).
  const page=open(life,{...o,kind:kind+(mirror?'.seen':''),
    onKey(e){if(held&&e.code!=='Escape'){show()}mirror?.still();if(onKey?.(e))return true;if(!mirror)return false;const by={KeyQ:-1,KeyR:1}[e.code];if(!by)return false;e.preventDefault?.();step(by*(e.repeat?.22:.6));return true},
    onPad(act,way){return !!onPad?.(act,way)},
    update(dt){
      update?.(dt);for(const w of wait.splice(0)){w[0]-=dt;if(w[0]>0)wait.push(w);else w[1]()}
      if(!mirror)return;t-=dt;if(held&&((w8-=dt)<0||mirror.t>.3&&mirror.ready))show();
      const pad=globalThis.navigator?.getGamepads?.()?.[0],x=pad?.axes?.[2]??0;if(Math.abs(x)>.2)mirror.turn(x*2.4*dt);
      if(t<=0){t=.25;frame()}
    },
    closed(){wait=[];closed?.();if(!gives)mirror?.end({walks:mirror.sold?leave(life):null})}});
  page.mirror=mirror;page.room=mirror?.room??null;if(held)page.el.classList.add('coming');
  page.hands=()=>{gives=!!mirror&&!mirror.over;return gives?mirror:null};
  /** After so many seconds of the game, as long as the page is open. Gives a function that calls it off. */
  page.later=(sec,f)=>{const w=[sec,f];wait.push(w);return()=>{wait=wait.filter(x=>x!==w)}};
  /** The part of the picture that the sheet leaves free. */
  const frame=()=>{
    // Where the sheet is going to stand, not where it is on its way: the lens goes there once and stays.
    const l=page.el.querySelector?.('.leaf-in'),r=l?.offsetWidth?{left:l.offsetLeft,top:l.offsetTop,width:l.offsetWidth}:l?.getBoundingClientRect?.(),W=globalThis.innerWidth||1,H=globalThis.innerHeight||1;if(!r)return;
    if(page.el.classList.contains('gone')||!r.width)mirror.free(0,.02,1,.84);else if(r.width>W*.8)mirror.free(0,.04,1,Math.max(.3,r.top/H-.01));else mirror.free(0,.03,Math.max(.3,r.left/W),.97);
  };
  if(mirror){
    const field=h('div.wear-field',{'aria-hidden':'true'}),hint=h('p.wear-hint',null,h('button',{onclick:()=>{mirror.spin();life.host.sound?.('next')},'aria-label':'Turn round'},h('span',null,'Turn round')),h('span.keys',null,keycap(life.host,'Q'),keycap(life.host,'R')));
    field.addEventListener('pointerdown',e=>{mirror.still();drag=e.clientX;field.setPointerCapture?.(e.pointerId);e.preventDefault()});
    field.addEventListener('pointermove',e=>{if(drag===null)return;step((e.clientX-drag)*.0085);drag=e.clientX});
    for(const k of ['pointerup','pointercancel'])field.addEventListener(k,()=>{drag=null});
    page.el.prepend?.(field);page.el.append?.(hint);
    frame();
  }
  return page;
}
