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
const quest={...mainThings,...all.things},figures={...mainDrawings,...all.drawings};
export const strap=(w,limit,empty=!w)=>{const f=w/limit;return empty?'Nothing in it but the smell of the last man’s cheese.':f<.35?'It hangs as if it were not there.':f<.65?'He knows that he is carrying it.':f<.9?'The strap has found the bone.':'He walks like a man with a wet sheep.'};
/** Who is standing near enough to be given something. */
export function near(life){
  const p=life.host.at(),out=[],M=life.market;
  for(const s of sellers)if(Math.hypot(s.at[0]-p.x,s.at[1]-p.z)<4.2&&life.host.hour()>=s.hours[0]&&life.host.hour()<s.hours[1])out.push({id:s.id,name:s.name,seller:s});
  const cast=life.host.cast;for(const id of cast?.people?.keys?.()??[]){if(id==='lykos'||out.some(o=>o.id===id))continue;const h=cast.head(id),n=(all.people[id]??life.host.story?.nameOf?.(id))?.name;if(h?.x!=null&&n&&Math.hypot(h.x-p.x,h.z-p.z)<3.4)out.push({id,name:n.split(',')[0]})}
  return M?out:[];
}
const kindly={food:'takes it, looks at it, and breaks it in two.',drink:'pours some on the ground first.',gift:'says nothing for a while, and then too much.',ware:'knocks on it and nods.',stuff:'finds a place for it at once.',tool:'tries the edge with a thumb.',house:'moves something, so that there is room for it.'};
export function satchel(life){
  if(life.mine('market').owlDue)return owl(life,()=>satchel(life));
  const M=life.market??new Prices(life),h=life.host.h;let pick=null,ask=null,line='';
  const own=()=>life.host.state.items?.filter(id=>quest[id]||figures[id])??[];
  const again=focus=>{page.fill(...draw());(page.el.querySelector?.(focus??'.on')??page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true})};
  const does=()=>{
    const holds=Object.keys(life.satchel.all).length||own().length;
    if(!pick)return h('div.about',null,h('p.strap',null,line||strap(life.satchel.weight,life.canCarry,!holds)),h('p.soft',null,holds?'Take something up.':'The cloth is empty. There is a market for that.'));
    if(pick[0]==='='){const q=quest[pick.slice(1)]??{};return h('div.about',null,h('h3',null,q.name??'Something'),q.of?h('p.soft',null,q.of):null,h('p',null,q.text??''),h('p.soft',null,'Not for sale.'))}
    const g=goods[pick],n=life.satchel.count(pick),people=near(life),buy=M.buyers(pick).filter(b=>b.sum>0||M.give(b.s,pick,3)>0);
    const act=(text,f,cls='')=>h('button.do'+cls,{onclick:f},text);
    if(ask==='who')return h('div.about',null,h('h3',null,'Who wants '+(n>1?'these':'this')),buy.length?h('ul.who',null,...buy.slice(0,5).map(b=>h('li',null,h('button',{onclick:()=>{life.close();life.host.wayTo?.([b.s.at[0],b.s.at[1]],b.s.name+', '+b.s.what.toLowerCase()+'.')}},h('b',null,b.s.name),h('span',null,b.s.what+(b.place==='port'?', in Piraeus':'')),h('span',null,b.sum?'about '+tag(b.sum):'several for an obol'))))):h('p',null,'Nobody at a counter. Somebody, somewhere.'),h('div.does',null,act('Back',()=>{ask=null;again('.on')},'.back')));
    if(ask==='give')return h('div.about',null,h('h3',null,'Give it to'),h('div.does',null,...people.slice(0,5).map(p=>act(p.name,()=>{life.satchel.take(pick,1);if(goods[pick].price>=1)life.name.add(p.seller?.place==='port'?'harbour':'market',Math.min(3,.6+goods[pick].price/12),'Gave '+p.name+' '+g.unit.replace(/^the /,'')+'.','gift');life.tell('gave',{id:pick,to:p.id});line=p.name+' '+(kindly[g.kind]??'turns it over twice.');if(!life.satchel.has(pick))pick=null;ask=null;again()})),act('Keep it',()=>{ask=null;again('.on')},'.back')));
    return h('div.about',null,h('h3',null,g.name+(n>1?', '+Math.round(n):'')),h('p',null,g.text),line?h('p.soft',null,line):null,
      h('div.does',null,g.feeds?act('Eat',()=>{const again2=pick;line=life.s.fed>=1&&life.s.bites>0?'He was not hungry. Now he is less so.':'That was better than it looked.';life.eat(pick);if(!life.satchel.has(again2))pick=null;again()},'.main'):null,
        g.kind==='coin'?act('Look at it',()=>{line='Red at the edge. Whoever has seen it once sees it always.';again('.on')},'.main'):null,
        people.length?act('Give',()=>{ask='give';again('.about .do')}):null,g.price?act('Who wants this',()=>{ask='who';again('.who button')}):null,
        act('Put one down',()=>{M.put(pick,1);if(!life.satchel.has(pick))pick=null;line='It stands by the wall. Until tomorrow it is still his.';again()})));
  };
  const draw=()=>{
    const list=Object.entries(life.satchel.all).filter(([id])=>goods[id]),mine=own(),f=Math.min(1,life.satchel.weight/life.canCarry);
    const cloth=h('div.cloth',null,
      ...list.map(([id,n],i)=>{const e=h('button.lies'+(pick===id?'.on':''),{onclick:()=>{pick=id;ask=null;line='';again('.on')},'aria-label':goods[id].name+(n>1?', '+n:''),'aria-pressed':String(pick===id)},...Array.from({length:Math.min(3,Math.ceil(n))},()=>thing(h,id)),n>1?h('span.n',null,String(Math.round(n))):null);e.style.setProperty?.('--r',(((i*53)%13)-6)*.8+'deg');e.style.setProperty?.('--y',((i*31)%9)-4+'px');return e}),
      ...mine.map(id=>h('button.lies.his'+(pick==='='+id?'.on':''),{onclick:()=>{pick='='+id;ask=null;again('.on')},'aria-label':quest[id]?.name??id},figures[id]?pic(h,figures[id]):h('span.word',null,quest[id]?.name??id))));
    cloth.style.setProperty?.('--sag',(f*16).toFixed(1)+'px');
    const last=life.s.accounts.slice(-6).reverse();
    return [h('div.bag',null,cloth,does()),h('div.money',null,h('div',null,h('h3',null,'The purse'),both(h,life,{cls:'large'}),h('p',null,life.purse.obols?say(life.purse.obols)+'. The owls hang at the belt. The obols he carries in his cheek, like everybody.':'Empty. It weighs less than the string.')),
      last.length?h('div',null,h('h3',null,'Lately'),h('ul.book',null,...last.map(([,n,why])=>h('li',null,h('span',null,why||'Money'),h('b',null,(n>0?'got ':'paid ')+tag(Math.abs(n))))))):null)];
  };
  const page=open(life,{title:'What he has with him',kind:'market',body:draw(),first:()=>page0()});
  function page0(){return null}
  return page;
}
