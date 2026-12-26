// What he has with him, laid out on a cloth. Twelve to sixteen things, not a
// list. Weight is felt in the strap and never counted. (Kept apart from the
// rest, so that the journal can take it in.)
import {goods} from '../goods.js';
import {say} from '../money.js';
import {open} from '../screen.js';
import {all} from '../../game/packs.js';
import {things as mainThings} from '../../game/story-text.js';
import {drawings as mainDrawings} from '../../game/story-drawings.js';
import {Prices,tag} from './state.js';
import {pic,thing,both,owl} from './parts.js';
import {sellers} from './sellers.js';
import {clothes,tabs,wearGood} from '../wear/wardrobe-page.js';
import {GOODS,folded} from '../wear/state.js';
import {byId as garments} from '../wear/catalogue.js';
import {drawn} from '../wear/fitting.js';
const quest={...mainThings,...all.things},figures={...mainDrawings,...all.drawings};
export const strap=(w,limit,empty=!w)=>{const f=w/limit;return empty?'It’s empty, and it still smells of somebody’s cheese.':f<.35?'It weighs hardly anything.':f<.65?'He can feel the weight of it.':f<.9?'The strap’s cutting into his shoulder.':'He can only just carry it.'};
/** Who is standing near enough to be given something. */
export function near(life){
  const p=life.host.at(),out=[],M=life.market;
  for(const s of sellers)if(Math.hypot(s.at[0]-p.x,s.at[1]-p.z)<4.2&&life.host.hour()>=s.hours[0]&&life.host.hour()<s.hours[1])out.push({id:s.id,name:s.name,seller:s});
  const cast=life.host.cast;for(const id of cast?.people?.keys?.()??[]){if(id==='lykos'||out.some(o=>o.id===id))continue;const h=cast.head(id),n=(all.people[id]??life.host.story?.nameOf?.(id))?.name;if(h?.x!=null&&n&&Math.hypot(h.x-p.x,h.z-p.z)<3.4)out.push({id,name:n.split(',')[0]})}
  return M?out:[];
}
const kindly={food:'breaks it in two and gives him half back.',drink:'pours a drop on the ground for the god, and tries it.',gift:'is so pleased that it’s almost embarrassing.',ware:'knocks on it, and it rings.',stuff:'puts it away at once, before anybody else sees it.',tool:'tries it out straight away.',house:'knows exactly where it’ll go.'};
export function satchel(life){
  if(life.mine('market').owlDue)return owl(life,()=>satchel(life));
  const M=life.market??new Prices(life),h=life.host.h;let pick=null,ask=null,line='';
  const own=()=>life.host.state.items?.filter(id=>quest[id]||figures[id])??[];
  const again=focus=>{page.fill(...draw());(page.el.querySelector?.(focus??'.on')??page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true})};
  // His own clothes that he has put by lie here as what they are, by name (wear/state.js, fold).
  const W=life.wear,lies=()=>W?W.list().filter(w=>W.lies(w.id)):[],G=()=>pick?.startsWith('+')?garments.get(pick.slice(1)):null;
  const does=()=>{
    const holds=Object.keys(life.satchel.all).length||own().length||lies().length;
    if(!pick)return h('div.about',null,h('p.strap',null,line||strap(life.satchel.weight,life.canCarry,!holds)),h('p.soft',null,holds?'Pick something to look at it.':'There’s nothing in it. The market’s full of things.'));
    if(pick[0]==='='){const q=quest[pick.slice(1)]??{};return h('div.about',null,h('h3',null,q.name??'Something'),q.of?h('p.soft',null,q.of):null,h('p',null,q.text??''),h('p.soft',null,'Not for sale.'))}
    const w=G(),kind=w?folded(w):pick,g=goods[kind],n=w?1:life.satchel.plain(pick),people=near(life),buy=M.buyers(kind).filter(b=>b.sum>0||M.give(b.s,kind,3)>0).map(b=>w?{...b,sum:Math.round(b.sum*W.worth(w.id))}:b),still=()=>w?W.lies(w.id):life.satchel.plain(pick)>0,called=w?W.condition(w.id):'';
    const act=(text,f,cls='')=>h('button.do'+cls,{onclick:f},text);
    if(ask==='who')return h('div.about',null,h('h3',null,'Who wants '+(n>1?'these':'this')),buy.length?h('ul.who',null,...buy.slice(0,5).map(b=>h('li',null,h('button',{onclick:()=>{life.close();life.host.wayTo?.([b.s.at[0],b.s.at[1]],b.s.name+', '+b.s.what.toLowerCase()+'.')}},h('b',null,b.s.name),h('span',null,b.s.what+(b.place==='port'?', in Piraeus':'')),h('span',null,b.sum?'about '+tag(b.sum):'several for an obol'))))):h('p',null,'Nobody in the market’s buying that.'),h('div.does',null,act('Back',()=>{ask=null;again('.on')},'.back')));
    if(ask==='give')return h('div.about',null,h('h3',null,'Give it to'),h('div.does',null,...people.slice(0,5).map(p=>act(p.name,()=>{if(w)W.leaving=w.id;life.satchel.take(kind,1);if(g.price>=1)life.name.add(p.seller?.place==='port'?'harbour':'market',Math.min(3,.6+g.price/12),'Gave '+p.name+' '+g.unit.replace(/^the /,'')+'.','gift');life.tell('gave',{id:kind,to:p.id});line=p.name+' '+(w?'holds it up to see if it’ll fit.':kindly[g.kind]??'turns it over and looks pleased.');if(!still())pick=null;ask=null;again()})),act('Keep it',()=>{ask=null;again('.on')},'.back')));
    return h('div.about',null,h('h3',null,w?w.name:g.name+(n>1?', '+Math.round(n):'')),h('p',null,w?w.words:g.text),called?h('p.soft',null,called):null,line?h('p.soft',null,line):null,
      h('div.does',null,g.feeds?act('Eat',()=>{const again2=pick;line=life.s.fed>=1&&life.s.bites>0?'He wasn’t really hungry, but it went down all right.':'He was hungrier than he’d thought.';life.eat(pick);if(!life.satchel.has(again2))pick=null;again()},'.main'):null,
        g.kind==='coin'?act('Look at it',()=>{line='It’s red at the edge. That’s bronze, under the silver.';again('.on')},'.main'):null,
        people.length?act('Give',()=>{ask='give';again('.about .do')}):null,g.price?act('Who wants this',()=>{ask='who';again('.who button')}):null,
        w?act('Put '+(w.place==='feet'?'them':'it')+' on',()=>{W.put(w.id);life.host.sound?.('choose');clothes(life,{back:()=>satchel(life),pick:w.id})},'.main'):null,
        life.wear&&GOODS[pick]&&!life.wear.owns(GOODS[pick])?act('Put it on',()=>{if(wearGood(life,pick,GOODS[pick]))clothes(life,{back:()=>satchel(life)})}):null,
        w?null:act('Put one down',()=>{M.put(pick,1);if(!still())pick=null;line='He’s put it down by the wall. If nobody takes it, he can pick it up again today.';again()})));
  };
  const draw=()=>{
    const list=Object.entries(life.satchel.all).filter(([id])=>goods[id]),mine=own(),f=Math.min(1,life.satchel.weight/life.canCarry);
    const cloth=h('div.cloth',null,
      ...list.map(([id,n],i)=>{const e=h('button.lies'+(pick===id?'.on':''),{onclick:()=>{pick=id;ask=null;line='';again('.on')},'aria-label':goods[id].name+(n>1?', '+n:''),'aria-pressed':String(pick===id)},...Array.from({length:Math.min(3,Math.ceil(n))},()=>thing(h,id)),n>1?h('span.n',null,String(Math.round(n))):null);e.style.setProperty?.('--r',(((i*53)%13)-6)*.8+'deg');e.style.setProperty?.('--y',((i*31)%9)-4+'px');return e}),
      ...lies().map((x,i)=>{const e=h('button.lies.cloth-of-his'+(pick==='+'+x.id?'.on':''),{onclick:()=>{pick='+'+x.id;ask=null;line='';again('.on')},'aria-label':x.name,'aria-pressed':String(pick==='+'+x.id)},drawn(h,x.id,W.piece(x.id)),h('span.word',null,x.name));e.style.setProperty?.('--r',(((i*37)%9)-4)*.7+'deg');return e}),
      ...mine.map(id=>h('button.lies.his'+(pick==='='+id?'.on':''),{onclick:()=>{pick='='+id;ask=null;again('.on')},'aria-label':quest[id]?.name??id},figures[id]?pic(h,figures[id]):h('span.word',null,quest[id]?.name??id))));
    cloth.style.setProperty?.('--sag',(f*16).toFixed(1)+'px');
    const last=life.s.accounts.slice(-6).reverse();
    return [life.wear?tabs(h,'with',()=>clothes(life,{back:()=>satchel(life)})):null,h('div.bag',null,cloth,does()),h('div.money',null,h('div',null,h('h3',null,'The purse'),both(h,life,{cls:'large'}),h('p',null,life.purse.obols?say(life.purse.obols)+'. The big coins are in the purse on his belt. The obols he keeps in his cheek, like everybody else.':'It’s empty.')),
      last.length?h('div',null,h('h3',null,'Lately'),h('ul.book',null,...last.map(([,n,why])=>h('li',null,h('span',null,why||'Money'),h('b',null,(n>0?'got ':'paid ')+tag(Math.abs(n))))))):null)].filter(Boolean);
  };
  const page=open(life,{title:'What he has with him',kind:'market',body:draw(),first:()=>life.screen?.el.querySelector?.('.lies')??null});
  return page;
}
