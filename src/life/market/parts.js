// Small parts that the money pages share: drawings, coins, a counted sum, the
// ring of silver, and the first owl.
import {goods} from '../goods.js';
import {open} from '../screen.js';
import {coins,say} from '../money.js';
import {mark} from './marks.js';
import {small,close,ahead,FIRST} from './coin-view.js';
export const pic=(h,svg,cls='')=>{const e=h('span.pic'+(cls?'.'+cls:''),{'aria-hidden':'true'});e.innerHTML=svg;return e};
const false_={badowl:'owl',baddrachma:'drachma'};
export const thing=(h,id,o)=>false_[id]?small(h,false_[id],0,{edge:true,cls:'thing-coin'}):pic(h,mark(id,o),'thing-'+(goods[id]?.kind??'x'));
export const lower=id=>goods[id].name.toLowerCase();
const words={owl:['owl','owls'],drachma:['drachma','drachmas'],half:['three-obol piece','three-obol pieces'],obol:['obol','obols']};
/** "2 owls, 1 drachma and 3 obols" */
export function inCoins(n){
  const c=coins(n),out=Object.entries(c).filter(([,k])=>k).map(([k,v])=>v+' '+words[k][v===1?0:1]);
  return out.length>1?out.slice(0,-1).join(', ')+' and '+out.at(-1):out[0]??'nothing';
}
/** The coins of a sum, side by side. Many of one kind lie on top of each other. */
export function row(h,n,{cls='',odd=null,fresh=false,copper=false}={}){
  const c=coins(n),el=h('span.coins'+(cls?'.'+cls:'')+(fresh?'.fresh':''),{role:'img','aria-label':inCoins(n)+(copper?', in copper':'')});let i=0;
  for(const [k,v] of Object.entries(c))for(let j=0;j<Math.min(v,k==='owl'?14:6);j++){
const e=small(h,k,i,{copper,edge:!!odd&&odd===k&&j===0});e.style.setProperty?.('--i',i++);if(j>0&&v>4)e.classList.add('over');el.append(e);
  }
  if(c.owl>14)el.append(h('span.more',null,'and '+(c.owl-14)+' more owls'));
  return el;
}
/** The purse at the edge of a page. */
export const purse=(h,life)=>h('div.purse',null,h('b',null,life.purse.obols?say(life.purse.obols):'Nothing in the purse'),both(h,life));
/** Silver, and beside it the coppers that everybody would like to be rid of. */
export function both(h,life,o={}){const c=life.market?.copper??0,s=life.purse.obols-c;return h('span.both',null,s?row(h,s,o):null,c?row(h,c,{...o,copper:true}):null,c?h('span.soft',null,say(c)+' of it is copper'):null)}
/** Silver on stone. dull: bronze under the skin. */
export function ring(life,how='long'){
  const a=life.host.audio,c=a?.ctx;if(c?.state!=='running'||a.isMuted||!a._masterGain)return;
  const t=c.currentTime,parts=how==='dull'?[[610,.16,.09],[1330,.05,.05]]:how==='short'?[[2650,.05,.25],[4310,.03,.16]]:[[3120,.055,1.1],[5210,.035,.8],[7930,.016,.5]];
  for(const [f,g,l] of parts){const o=c.createOscillator(),v=c.createGain();o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(v).connect(a._masterGain);o.start(t);o.stop(t+l+.05)}
}
/** The same thing for the eye: a line that swings for as long as the coin does. */
export function wave(h,how='long'){
  const n=how==='long'?7:how==='short'?3:1;let d='M6 20';for(let i=0;i<n;i++){const a=how==='dull'?5:15*(1-i/9),x=6+i*26;d+=`C${x+6} ${20-a} ${x+9} ${20-a} ${x+13} 20C${x+17} ${20+a} ${x+20} ${20+a} ${x+26} 20`}
  return pic(h,`<svg viewBox="0 0 196 40" xmlns="http://www.w3.org/2000/svg"><path d="M6 20H190" stroke="#22282a44" stroke-width="1.5"/><path d="${d}" fill="none" stroke="#8a3420" stroke-width="3" stroke-linecap="round"/></svg>`,'wave');
}
export const said={long:'It sings, and goes on singing.',short:'It rings, and stops early.',dull:'It clacks, like a pebble.'};
/** The first owl that is his. Once in a life. */
export function owl(life,then){
  const h=life.host.h,m=life.mine('market');m.owl=true;m.owlDue=false;let side='owl',rung=false;ahead('owl',FIRST.owl);ahead('owl',FIRST.head,'head');
  const draw=()=>[h('div.first-owl',null,
    h('div.big-coin'+(side==='head'?'.turned':''),null,close(h,life,'owl',FIRST[side],{side}),rung?wave(h,'long'):null),
    h('div.words',null,h('p',null,side==='owl'?'An owl, a sprig of olive, and three letters: ΑΘΕ. She looks at whoever is looking.':'Athena, with an eye that does not close. She has been worn smooth on the side where thumbs go.'),
      h('p',null,rung?'It sings, and goes on singing. He would know that sound again.':'Four drachmas in one piece. He has carried thousands of them, in sacks, from one man’s house to another man’s ship.'),
      h('div.does',null,h('button.do',{onclick:()=>{side=side==='owl'?'head':'owl';again()}},'Turn it over'),h('button.do',{onclick:()=>{rung=true;ring(life);life.learn('m-owl');again()}},'Drop it on the stone'),h('button.do.main',{onclick:()=>{life.learn('m-owl');life.close();then?.()}},'Put it away'))))];
  const again=()=>page.fill(...draw());
  const page=open(life,{title:'The first one',small:'In his hand',kind:'market',body:draw()});return page;
}
