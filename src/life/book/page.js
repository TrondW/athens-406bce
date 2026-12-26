// The page of his notebook about the city: five roads through it, then the
// quarters, and for each place what he has understood, with a small drawing,
// what is known and what is ours, and what is still open. The texts and the
// drawings of a place are fetched when he turns to it.
import {places,placeById,areaOf,fetchArea,have} from '../../data/learn/index.js';
import {roads} from '../../data/learn/roads.js';
import {visitable} from '../../data/places.js';
import {number} from './hands.js';
import {fact} from './look.js';
const cap=t=>t[0].toUpperCase()+t.slice(1);
/** What he has of a road: stops with something understood, and whether its end is open. */
export function road(life,r){const got=r.stops.filter(id=>Object.keys(life.s.book).some(k=>k.startsWith(id+'/')));return {got,left:r.stops.length-got.length,open:got.length>=r.stops.length,done:!!life.s.book[r.end.key]}}

export function make(life,plugin){
  const {h}=life.host,xp=life.host.xp,known=new Map();
  for(const k of Object.keys(life.s.book)){const p=k.slice(0,k.indexOf('/'));known.set(p,(known.get(p)??0)+1)}
  const found=id=>known.has(id)||xp?.found?.has(id),root=h('div.book-page');
  const total=[...known.values()].reduce((a,b)=>a+b,0);
  const map=id=>{if(!xp)return;xp.closeMenu();xp.map.setOpen(true);xp.map.select(placeById.get(id),true)};
  const chip=id=>{const p=placeById.get(id),n=known.get(id)??0;return h('li',null,h('button',{onclick:()=>turn(id)},p.name+(n?' · '+n:'')))};
  const row=ids=>{const seen=ids.filter(found),rest=ids.length-seen.length;return h('ul.book-stops',null,...seen.map(chip),rest?h('li',null,h('span.none',null,seen.length?'and '+number(rest)+' he has not come to yet':cap(number(rest))+' stops, none of them seen yet')):'')};
  function front(){
    root.replaceChildren(
      h('p.lead',null,total?'He has understood '+number(total)+(total===1?' thing':' things')+' at '+number(known.size)+(known.size===1?' place':' places')+'. Nobody asked him to.':'Nothing yet. When he’s standing in front of something that’s worth a second look, the city will tell him.'),
      ...(life.byId.get('herms')?.page?.(life,h)??[]),
      h('h3',null,'Five roads through the city'),
      ...roads.map(r=>{const s=road(life,r);return h('div.book-road',null,h('h4',null,r.name),h('p',null,s.done?r.after:s.open?'He has something from every stop. '+r.end.where:s.got.length?cap(number(s.left))+(s.left===1?' stop':' stops')+' still to go. There’s something to do at the end of the road.':r.line),row(r.stops))}),
      ...(()=>{const by=new Map(),on=new Set(roads.flatMap(r=>r.stops));for(const p of visitable)if(!on.has(p.id))by.set(p.area,[...(by.get(p.area)??[]),p]);
        const out=[];for(const [area,all] of by){const seen=all.filter(p=>found(p.id));if(seen.length)out.push(h('h3',null,area),h('ul.book-stops',null,...seen.map(p=>chip(p.id))))}return out})());
  }
  async function turn(id){
    const p=placeById.get(id),a=areaOf.get(id),box=h('div.book-notes',null,h('p',null,'He turns the page.'));
    const back=h('div.book-ways',null,h('button',{onclick:()=>{front();root.querySelector?.('button')?.focus({preventScroll:true})}},'Back to the roads'),xp?h('button',{onclick:()=>map(id)},'Show it on the map'):'');
    root.replaceChildren(h('h3',null,p.name,' ',h('span.greek',{lang:'el'},p.greek??'')),h('p',null,p.line??''),box,back);back.querySelector?.('button')?.focus({preventScroll:true});
    let list=[],draw=()=>'';
    try{const [m]=await Promise.all([import('./sketches.js'),a&&fetchArea(a.id)]);draw=m.sketch;list=a?have(a.id).places[id]??[]:[]}catch{box.replaceChildren(h('p',null,'The page won’t open. Try again in a moment.'));return}
    const mine=list.filter(s=>life.s.book[s.key]),rest=list.filter(s=>!life.s.book[s.key]&&(!s.want||life.meets(s.want)));
    box.replaceChildren(...mine.map(s=>{
      const pic=h('div');pic.innerHTML=draw(s.pic);const lv=life.mine('book').lv[s.key];
      return h('article.book-note',null,pic,h('div',null,h('h4',null,s.name),h('p',null,s.say.replace('{n}',s.do?.about??'')),lv!=null&&lv<9&&s.do.lines.some(l=>(l.lv??0)>lv)&&h('p.book-open',null,'He couldn’t read all of it. He might be able to when he’s read a bit more.'),
        h('details',null,h('summary',null,'What is known, and what is ours'),h('ul.book-proof',null,...s.facts.map(f=>fact(h,f))))))}));
    if(!mine.length)box.replaceChildren(h('p.book-open',null,'He’s been here, but he hasn’t had a look yet.'));
    if(rest.length)root.insertBefore?.(h('div',null,h('h4',null,'Still open'),h('ul.plain-list',null,...rest.map(s=>h('li',null,s.ask+'.')))),back);
    root.insertBefore?.(h('p',null,h('b',null,'Known. '),p.known,' ',h('b',null,'Argued. '),p.inferred,' ',h('b',null,'Ours. '),p.invented),back);
  }
  front();root.turn=turn;return [root];
}
export {places};
