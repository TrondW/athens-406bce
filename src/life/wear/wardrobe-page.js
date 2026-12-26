// What is his to wear: in the satchel wherever he is, and out of the chest at
// home. Whatever is touched he has on at once, and stands there in it. The
// condition of a piece is said in words; there is nothing here to count.
//   clothes(life,{home:true})
import {places,byId} from './catalogue.js';
import {folded,SHAKEN} from './state.js';
import {thinks} from './shops.js';
import {canDraw} from '../../game/hero-wear.js';
import {moment,due,tell} from './moment.js';
import {handsOf,prepare} from './hold.js';
import {stage} from './stage.js';
import {drawn} from './fitting.js';
import {impression} from './words.js';
const NAMES={tunic:'Tunic',belt:'Belt',mantle:'Over it',feet:'Feet',head:'Head',hand:'In the hand'},SURE={attested:'What is known',inferred:'What is likely',ours:'What is ours'};
/** He is asked to put by the only tunic that is here, while the sack is at the fuller's. */
export const BARE='“Not this one. The sack’s being washed, and I’d have nothing on.”';
/** The two halves of the satchel. */
export const tabs=(h,on,go)=>h('nav.wear-tabs',{'aria-label':'The satchel'},...[['with','What he carries'],['on','What he wears']].map(([id,t])=>h('button'+(id===on?'.on':''),{onclick:()=>{if(id!==on)go(id)},'aria-current':id===on?'page':null},t)));
export function clothes(life,{home=false,back=null,pick:chosen=null,mirror=null}={}){
  const h=life.host.h,W=life.wear;let pick=chosen,line='',known=false,page;const m=()=>page?.mirror;
  const again=f=>{page.fill(...draw());(f&&page.el.querySelector?.(f)||page.el.querySelector?.('.peg.on')||page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true});page.el.querySelector?.('.peg.picked')?.scrollIntoView?.({block:'nearest'})};
  /** On the day on which all of it is on him at once, or the first good piece comes out of the satchel. */
  const first=id=>{const kind=due(W,id);if(!kind)return;tell(W,kind,id);if(page.mirror)page.mirror.sold=true;moment(life,page,{kind,id,fresh:!!hands,after:hands?.rest()??null,then:()=>{looks(null);again('.peg.picked')}})};
  /** The wardrobe says what is on him; his hands see to it, behind a cloth that goes past the lens (hold.js), and he pulls it straight, looks at his feet, throws the cloak over his shoulder. */
  let hands=null;const put=(what,o)=>{const was={...W.on};W.put(what,{late:!!hands});if(hands){const p=o?.place;hands.put(W.on[p]&&W.on[p]!==was[p]?{on:W.on[p]}:{off:was[p]})}};
  /** The belt he shows for as long as it is what he thinks about. */
  const looks=x=>{if(!hands)return;if(x?.place==='belt'&&W.on.belt===x.id){hands.belt();m().near('belt',()=>!hands.busy)}else{hands.nothing();hands.mantle(true)}};
  const touch=x=>{
    const on=W.on[x.place]===x.id;line='';known=false;
    if(!W.has(x.id)){pick=x.id;line='';return again('.peg.picked')}
    if(on&&pick===x.id&&x.place!=='tunic'&&x.place!=='feet'&&x.id!=='b-cord'){put({[x.place]:null},x);life.host.sound?.('next');looks(x)}
    else if(!on){put(x.id,x);life.host.sound?.('choose');m()?.front();m()?.near(x.place==='tunic'||x.place==='mantle'?'all':x.place);if(x.place!=='belt')m()?.glance(1.4);looks(x);pick=x.id;again('.peg.picked');return first(x.id)}else{m()?.near(x.place==='tunic'||x.place==='mantle'?'all':x.place);looks(x)}
    pick=x.id;again('.peg.picked');
  };
  const card=x=>{const on=W.on[x.place]===x.id,here=W.has(x.id),c=W.condition(x.id);return h('button.peg'+(on?'.on':'')+(pick===x.id?'.picked':'')+(here?'':'.away'),{onclick:()=>touch(x),'aria-pressed':String(on),'aria-label':x.name+(on?', he has it on':'')+(c?'. '+c:'')},drawn(h,x.id,W.piece(x.id)),h('b',null,x.name),on?h('span.worn',null,canDraw(x.id)?'on him':'put by for him'):W.lies(x.id)?h('span',null,'in the satchel'):here?null:h('span',null,'not here'))};
  const row=p=>{const l=W.list(p);return l.length?h('section',null,h('h3',null,NAMES[p]),h('div.pegs',null,...l.map(card))):null};
  const about=()=>{
    if(!pick||!W.owns(pick))return h('footer.leaf-foot.chosen',null,h('p.seen',null,impression(W,life)),line?h('p.soft',null,line):null);
    const x=byId.get(pick),q=W.piece(pick),here=W.has(pick),on=W.on[x.place]===pick,g=folded(x),lies=W.lies(pick),c=W.condition(pick),shook=life.mine('wear').told['shake:'+pick]===life.s.slot;
    const act=(t,f,cls='')=>h('button.do'+cls,{onclick:f},t);
    const from=q.how?q.how[0].toUpperCase()+q.how.slice(1)+'.':'';
    return h('footer.leaf-foot.chosen',null,h('h4',null,x.name),h('p',null,line||(lies?'Folded up in the satchel, to sell or to give away.':on&&thinks[pick]||x.words)),c||from?h('p.soft'+(c?'':'.from'),null,c,c&&from?' ':null,from?h('span.from',null,from):null):null,h('div.does',null,
      lies?act('Keep it after all',()=>{put(x.id,x);life.host.sound?.('choose');again();first(x.id)}):null,
      on&&x.place!=='tunic'&&x.id!=='f-bare'&&x.id!=='b-cord'?act(x.place==='feet'?'Go barefoot':x.place==='hand'?'Leave it at home':'Take it off',()=>{put({[x.place]:x.place==='feet'?'f-bare':null},x);line='';life.host.sound?.('next');looks(x);m()?.near(x.place==='mantle'?'all':x.place);again()}):null,
      here&&!lies&&q.dust>SHAKEN&&!shook&&x.place!=='hand'&&x.id!=='f-bare'?act(x.place==='feet'?'Knock them out':'Beat it out',()=>{W.shake(pick,{late:!!hands});hands?.put({on:pick});line='It goes off down the street by itself, a small brown cloud, looking for somebody else.';life.host.sound?.('next');again()}):null,
      here&&g&&!lies&&!home?act(x.place==='feet'?'Put them by':'Fold it up',()=>{const r=W.fold(pick,{late:!!hands});if(r!==true){line=r==='bare'?BARE:'There’s no room for it in the satchel.';return again('.does button')}hands?.put({off:pick});line='';life.host.sound?.('next');again('.peg.picked')}):null,
      x.known?act(known?'Enough of that':SURE[x.known[0]],()=>{known=!known;again('.known-of')},'.known-of'):null),known&&x.known?h('p.known',null,h('b',null,SURE[x.known[0]]+'. '),x.known[1]):null);
  };
  const draw=()=>[back?tabs(h,'on',()=>back()):null,about(),...places.map(row)].filter(Boolean);
  page=stage(life,{mirror,title:home?'The chest':'What he has on',small:home?'His clothes':'The rest is in the satchel',body:draw(),closed(){hands?.close()},first:()=>life.screen?.el.querySelector?.('.peg.on')??null});
  hands=page.mirror?handsOf(life.host.hero)?.open(life,page.mirror)??null:null;if(hands)prepare(life.host.hero);page.touch=touch;return page;
}
/** A thing of the market that is a piece of clothing, until now nobody's: from the first wearing it is his. */
export function wearGood(life,g,id){const W=life.wear;if(W.owns(id)||!life.satchel.take(g,1))return false;W.get(id,'from the satchel');W.put(id);return true}
