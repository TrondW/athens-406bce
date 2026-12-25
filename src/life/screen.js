// A page over the city: the satchel, a stall, the house. One look, one way to
// move about in it with keys, gamepad and fingers.
//   open(life,{title,small,kind,body:[elements],foot:[elements],onKey,closed})
// Buttons inside are found by themselves; arrows go to the nearest one in that
// direction, so grids work without being told that they are grids.
import {keycap} from './inputs.js';
export function open(life,{title='',small='',kind='',body=[],foot=[],onKey=null,onPad=null,update=null,closed=null,first=null}={}){
  const h=life.host.h,close=()=>life.close();
  // What ends a page (a footer.leaf-foot among its parts) stands under the part that rolls and is always in sight.
  let foots=[];const ends=k=>k?.classList?.contains?.('leaf-foot')===true,real=l=>l.flat().filter(k=>k!=null&&k!==false);
  const part=l=>{const all=real(l);foots=all.filter(ends);return all.filter(k=>!ends(k))};
  const inner=h('div.leaf-body',null,...part(body)),below=foots;
  const el=h('section.leaf'+(kind?'.'+kind:''),{role:'dialog','aria-modal':'true','aria-label':title},
    h('div.leaf-in',null,h('header.leaf-head',null,small&&h('small',null,small),h('h2',null,title),h('button.leaf-close',{onclick:close,'aria-label':'Close'},keycap(life.host,'Esc'),'Close')),inner,...below,foot.length?h('footer.leaf-foot',null,...foot):null));
  el.addEventListener('pointerdown',e=>{if(e.target===el)close()});
  const all=()=>[...el.querySelectorAll('button,a,input,select,summary')].filter(b=>!b.disabled&&b.getClientRects().length);
  const born=globalThis.performance?.now?.()??0,page={
    el,inner,update,closed,
    /** Put something else on the page; the place in the list is kept. */
    fill(...kids){const i=all().indexOf(document.activeElement);for(const f of foots)f.remove?.();inner.replaceChildren(...part(kids));if(foots.length)inner.after(...foots);if(i>=0)(all()[Math.min(i,all().length-1)]??inner).focus?.({preventScroll:true})},
    shown(){const f=first?.()??inner.querySelector('button,input')??foots[0]?.querySelector?.('button')??el.querySelector('button');f?.focus({preventScroll:true})},
    go(dx,dy){
      const f=all(),now=document.activeElement;if(!f.includes(now))return f[0]?.focus();
      const a=now.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2;let best=null,score=1e9;
      for(const b of f){if(b===now)continue;const r=b.getBoundingClientRect(),u=r.left+r.width/2-x,v=r.top+r.height/2-y,ahead=u*dx+v*dy,aside=Math.abs(u*dy)+Math.abs(v*dx);if(ahead<4)continue;const s=ahead+aside*2.2;if(s<score){score=s;best=b}}
      best?.focus();best?.scrollIntoView?.({block:'nearest'});life.host.sound?.('next');
    },
    key(e){
      // The press that opened this page reaches it too, and would take the first thing on it unread.
      if(e.timeStamp&&e.timeStamp<=born)return;
      if(onKey?.(e))return;const c=e.code,range=e.target?.type==='range';
      if(c==='Escape'){e.preventDefault();return close()}
      if(c==='Tab'){e.preventDefault();const f=all();f[(f.indexOf(document.activeElement)+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();return}
      if(range&&/Left|Right/.test(c))return;
      const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}[c];
      if(d){e.preventDefault();return page.go(...d)}
      if(['Enter','Space','KeyE'].includes(c)&&!e.repeat&&!range){e.preventDefault();e.stopPropagation?.();const b=document.activeElement;if(all().includes(b))b.click()}
    },
    pad(act,way){
      if(onPad?.(act,way))return;
      if(act==='close_modal')close();else if(act==='map_confirm')document.activeElement?.click?.();
      else{const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[way]??{map_prev:[0,-1],map_next:[0,1]}[act];if(d)page.go(...d)}
    },
  };
  return life.show(page);
}
