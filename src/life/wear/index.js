// His clothes as a part of his life: what he owns and has on (state.js), who
// sells, mends, washes and dyes (shops.js, fitting.js), where he changes
// (wardrobe-page.js), what he is given, and what the rain does. Nobody needs any
// of it to get on with the story; the whole city notices all the same (words.js,
// said by people/). docs/life/WEAR.md has the prices, the pace and the sources.
import {Wardrobe,GOODS,LENT} from './state.js';
import {byId,GIVEN} from './catalogue.js';
import {canDraw} from '../../game/hero-wear.js';
import {soak} from '../../game/hero-parts.js';
import {dealers,sellerOf,railOf} from './shops.js';
import {fitting} from './fitting.js';
import {clothes} from './wardrobe-page.js';
import {step} from './leave.js';
import {prepare,whole,tick} from './hold.js';
import {feasts} from '../days/index.js';
import {rained} from '../weather/index.js';
import {outdoors} from '../../living/outdoors.js';

/**
 * What he is given, and when: the morning after a piece of the story, by somebody whom it has made fond of him. No scene is changed
 * for it. Each is the only one of its kind and hangs on no stall, so nobody can have bought it before. has: if he has got the bought one.
 * bare: only for him who has no tunic but the sack, whatever else he has bought, and then he has it on: whoever only follows the story
 * never opens the page of his clothes.
 */
export const gifts=[
  {id:'s-karion',done:'goat',has:'s-staff',also:'There’s a second staff leaning by his door, wild olive, with the bark still on at the top. “I know you’ve got one,” says Karion. “That’s from a shop. I cut this one myself. One of the goats got at it, I’m sorry about that.”',text:'There’s a staff leaning by his door, wild olive, with the bark still on at the top and teeth marks lower down. Karion’s halfway down the lane already. “It’s from me!” he calls. “The teeth aren’t!”'},
  {id:'b-myrto',done:'bier',has:'b-woven',also:'Myrto’s left something on the step, rolled up like a snail. It’s a belt. “I know you’ve bought one,” she says. “I’d started this before you did, so you can wear it on feast days.” And she goes to look at the kiln.',text:'Myrto’s left something on the step, rolled up like a snail. It’s a belt. “That string was getting on my nerves,” she says, and goes to look at the kiln.'},
  {id:'t-brother',done:'b2-table',bare:true,text:'“It was my brother’s,” says Myrto, with a folded tunic on her arm. “He was wider. Take it in.”'},
  {id:'h-wreath',feast:true,text:'Kallisto’s been down the lane before it was light. There’s a wreath on every latch, and on his, too.'},
];
/** Has he no tunic but the sack? One that lies in the satchel or at home is one as well. Belts, shoes and hats do not count. */
export const bare=(W,life)=>W.list().every(w=>w.place!=='tunic'||GIVEN.includes(w.id))&&!life.satchel.count('tunic')&&!life.stash.count('tunic');
/**
 * How wet each piece is, by itself. What comes off a peg or out of his chest is dry, however wet he is, and on him it has the colour
 * that it had in his hands. The rain gets into wool four times as slowly as into hair, and never as far as the river does; while he
 * tries something on it does not get into it at all. river: how wet he is from swimming, and then whatever he had on is as wet.
 */
export const WOOL={slow:.25,most:.6};
export function wets(W,{rain=0,dries=0,river=0,shop=false}={}){
  const D=W.damps??=new Map(),on=Object.values(W.shown).filter(Boolean);
  for(const id of on)if(river>0){if(W.swam?.has(id))D.set(id,river)}else if(rain>0&&!shop)D.set(id,Math.max(D.get(id)??0,Math.min(WOOL.most,(D.get(id)??0)+rain*WOOL.slow)));
  if(dries>0)for(const [id,w] of [...D])if(!(river>0&&W.swam?.has(id)&&on.includes(id))){const to=w-dries;if(to>0)D.set(id,to);else D.delete(id)}
  return D;
}
/** The woven things on him get their own wetness: on the picture on which they appear, and after each time that the whole of him was soaked. */
const has=new WeakMap();
export function dampens(W,body){
  const c=body?.part?.('cloth');if(!c?.parts||!c.wear)return;
  for(const [k,place] of [['chiton','tunic'],['belt','belt'],['mantle','mantle']]){
    // A dyed one is 't-cream+dyed' there (catalogue.js, numbers).
    const m=c.parts[k],id=c.wear[place]?.id?.split('+')[0];if(!m||!id)continue;const to=W.damps?.get(id)??0,was=has.get(m);
    if(was===undefined||W.soaked||Math.abs(was-to)>.01||was!==to&&(to===0||to===WOOL.most)){soak([m],to);has.set(m,to)}
  }
  W.soaked=false;
}
/**
 * Pamphilos sends him a cloak for the court (pack-two), and as long as the trial goes on he is given it, and has it on. He still has it
 * when the poet comes in book three (“I’ve still got his cloak”), and gives it back on the first visit to Pamphilos after that. If it
 * was at the fuller's, he had fetched it: what the scene says has happened. Whoever loads a save from later on has given it back long ago.
 */
export const RETURNED='Theodoros’s cloak has gone back to his father.';
function loan(life){
  const W=life.wear,m=W.mine,Q=life.host.quests;
  if(life.flags['b2:cloak']==='lent'&&!W.owns('m-lent')&&m.told.lent===undefined&&Q?.step?.('b2-court')){m.told.lent=life.s.slot;if(W.get('m-lent',LENT))W.put('m-lent');return}
  const s=life.host.story;if(!W.owns('m-lent')||!visited(Q)||life.screen||s?.holds?.size||s?.asideFor>0)return;
  W.ownMantle();W.lose('m-lent');life.host.aside?.(RETURNED,7);
}
/** Has he been to see Pamphilos about the chorus? */
const visited=Q=>{if(!Q)return false;if(Q.done('b3-money'))return true;const at=Q.state?.step?.['b3-money'];return at!==undefined&&at>Q.byId.get('b3-money').steps.findIndex(s=>s.id==='father')};
let link=null;
const styles=()=>{if(link||typeof document==='undefined'||!document.head)return;const href=new URL('./wear.css',import.meta.url).href;if([...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href===href))return;link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link)};
let heard=null;
/** The program of a held cloth is made while the city still loads, or as soon as the body can link: the first stall must not wait for it. */
const warm=(life,n=0)=>{const hero=life.host.hero;if(!life.wear||n>120)return;if(hero?.body?.link)prepare(hero,false);else if(globalThis.setTimeout&&globalThis.document?.head)setTimeout(()=>warm(life,n+1),1000)};
export const wear={
  id:'wear',fresh:Wardrobe.fresh,clean:Wardrobe.clean,
  start(life){
    styles();whole(life.host.hero);const W=life.wear=new Wardrobe(life);W.wet=0;W.move();W.show();warm(life);
    // His body may come later than his life.
    if(heard)globalThis.removeEventListener?.('athens:hero',heard);heard=()=>{if(life.wear===W){whole(life.host.hero);W.show();warm(life)}};globalThis.addEventListener?.('athens:hero',heard);
  },
  stop(life){life.satchel.also=null;if(heard)globalThis.removeEventListener?.('athens:hero',heard);heard=null;life.host.hero?.body?.dress?.({...Wardrobe.fresh().on,state:{}});life.wear=null},
  dawn(life,report){
    const W=life.wear;if(!W)return;const m=W.mine,Q=life.host.quests;
    if(rained(life,7,19)>1.5)m.rain=Math.max(m.rain,.35);W.wet=0;W.damps?.clear();W.dawn(report);
    for(const g of gifts){if(m.told['gift:'+g.id]!==undefined||!canDraw(g.id))continue;if(g.done?!Q?.done?.(g.done):!(g.feast&&life.open&&feasts(life.s.slot).length))continue;if(g.bare&&!bare(W,life))continue;m.told['gift:'+g.id]=life.s.slot;if(W.get(g.id,'a gift')){if(g.bare)W.put(g.id);report.push({kind:'wear',text:g.has&&W.owns(g.has)?g.also:g.text});break}}
    // The morning after the first good tunic, and after the first good mantle.
    for(const [k,text] of [['tunic','He woke up with a sleeve on his arm that he didn’t know. Then he remembered. It’s his.'],['mantle','He woke up warm, right down to his feet. He can’t think when that last happened.']])
      if(m.told['moment:'+k]!==undefined&&m.told['morning:'+k]===undefined){m.told['morning:'+k]=life.s.slot;if(W.on[k]&&W.on[k]!=='t-sack')report.push({kind:'wear',text});break}
  },
  update(dt,life){tick(dt);step(life,dt);if(life.wear)dampens(life.wear,life.host.hero?.body)},
  notice(p,life){
    const W=life.wear,hero=life.host.hero;if(!W)return;const m=W.mine;
    loan(life);
    const under=outdoors.under?.(p.x,p.z),r=under?0:outdoors.rain??0;if(r>.05)m.rain=Math.min(1,m.rain+r*.004);
    const was=W.wet;W.wet=Math.max(0,Math.min(1,W.wet+(r>.05?r*.012:-(outdoors.cold>.5?.0015:.004))));
    const s=hero?.swim?.s;if(hero?.body?.soak&&(!s||s.wet<=0&&s.depth<=0)&&(Math.abs(W.wet-(W.damp??0))>.01||was>0&&W.wet===0)){W.damp=W.wet;hero.body.soak(W.wet);W.soaked=true}else if(s?.wet>0){W.damp=0;W.soaked=true}
    // He was in the water with what he had on then, and with nothing that he has put on since.
    const river=s?.wet>0?s.wet:0;if(s?.depth>0)W.swam=new Set(Object.values(W.shown));else if(!river)W.swam=null;
    wets(W,{rain:r>.05?r*.012:0,dries:r>.05?0:.004,river,shop:!!hero?.talks?.some(t=>t.sells&&!t.over)});
  },
  wants:{
    /** {wears:'m-madder'} or a list of which one is enough. */
    wears:(v,life)=>{const on=Object.values(life.wear?.on??{});return [v].flat().some(id=>on.includes(id))},
    owns:(v,life)=>[v].flat().every(id=>life.wear?.owns(id)),
  },
  gives:{
    /** {garment:'m-hagne'}: it is his, and he puts it on as one does before the giver. */
    garment:(v,life)=>{const W=life.wear;if(!W)return;for(const id of [v].flat())if(W.get(id,'a gift'+(byId.get(id)?.gift?' of '+byId.get(id).gift:''))){W.put(id);life.tell('gift',{text:byId.get(id).name+'. He has it on.'})}},
  },
  /** An act from the menu: the clothes of a man who has got as far. */
  asIf(act,life){life.s.plug.wear=Wardrobe.fresh();const W=life.wear??=new Wardrobe(life);W.mine.moved=true;if(act>3){W.get('f-laced','from Dexias');W.put('f-laced')}if(act>4){W.get('t-cream','from Melitta');W.put('t-cream');W.mine.first='t-cream';W.mine.told['moment:tunic']=W.mine.told['morning:tunic']=life.s.slot}W.show()},
};
/** What a neighbour or a stall has to offer besides talk: for the second line of what can be done there. */
export function deals(life,id){
  const W=life.wear;if(!W||!life.open||!dealers.includes(id)&&id!=='hagne')return [];const s=sellerOf(id),h=life.host.hour();if(!s||h<s.hours[0]||h>=s.hours[1])return [];
  const n=railOf(id,life.s.slot,W).length;return n||['theano','hagne','dexias'].includes(id)?[{text:n?'Try something on':'Have something seen to',act:()=>fitting(life,s,{back:life.market&&Object.keys(s.sells).length?()=>import('../market/stall-page.js').then(m=>m.stall(life,s)):null})}]:[];
}
export {clothes,fitting,GOODS};
export default wear;
