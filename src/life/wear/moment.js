// What one remembers: the first good tunic, the first good mantle, and the day on which all of it is on him at once. The sheet
// goes away, the noise of the market stays. The lens begins at the hem and goes up, slowly, while he pulls the cloth straight; what
// he has tried on before stays on him as it is; he looks up, turns round once, and somebody near looks up as well and says something.
// Three short lines, nobody claps. Any key, button or touch goes on at once. When he leaves the stall the lens comes round behind
// him (leave.js).
//   due(W,id)                             which of the three it is, or null: 'tunic', 'mantle', 'whole'
//   moment(life,page,{kind,seller,fresh,after,last,then})
//     fresh: he has only just drawn it on; after: a promise that nothing is in his hands any more (hold.js), nothing begins before it
//     last: what is said at the end, one line after the other; then(seen): seen is false where there is no lens to see it with
import {handsOf} from './hold.js';
import {byId,isPicture} from './catalogue.js';
import {says} from './shops.js';
import {plate} from '../people/who.js';
const LINES={
  tunic:['There’s a band above the hem. Somebody counted that.','So far people have looked at the sack, and then at him.','Now they’ll have to begin with him.'],
  mantle:['Over the left shoulder, round the back, and over the arm.','He’s seen it done every day. It takes him three tries.','Then it stays, and he’s as wide as other people.'],
  // Another tunic than the cream one has no band.
  plain:['It ends where a hem should end. The sack never quite made up its mind.','So far people have looked at the sack, and then at him.','Now they’ll have to begin with him.'],
  whole:['The laces, the belt, the cloak, the stick. One after the other, and now all at once.','He knows what each of them cost him. It isn’t written on them.','If he met himself in the street, he’d say good day.'],
};
/** The first good piece of its kind: what changes how he looks from across the street. */
export const fine=w=>w.place==='tunic'&&!['t-sack','t-work','t-plain'].includes(w.id)||w.place==='mantle'&&!['m-old','m-plain'].includes(w.id)&&!w.lent;
export function due(W,id){
  const told=W.mine.told,w=byId.get(id);if(told['moment:whole']===undefined&&isPicture(W.seen))return 'whole';
  return w&&fine(w)&&W.seen[w.place]===id&&told['moment:'+w.place]===undefined?w.place:null;
}
/** Told once: what a bigger moment holds is not told again after it. */
export function tell(W,kind,id){const t=W.mine.told,s=W.slot;t['moment:'+kind]=s;if(kind==='whole')t['moment:tunic']??=s,t['moment:mantle']??=s;W.mine.first??=id}
/** Who looks up: somebody of the street, with his own words for what is new on him; otherwise whoever has sold it to him. */
function onlooker(life,room){
  const street=life.byId?.get('people')?.street,p=life.host.at(),near=(life.host.folk??[]).filter(f=>f.shown&&!f.gone&&f.look&&!f.post?.story&&!f.mount&&Math.hypot(f.x-p.x,f.z-p.z)<7).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
  for(const f of near.slice(0,3)){f.watching='visitor';f.eyes=5}
  // Rather one who can come up to him without walking through the picture.
  const can=new Map(near.map(f=>[f,room?.comes?.(f)?0:1]));near.sort((a,b)=>can.get(a)-can.get(b));
  for(const f of near.slice(0,3)){try{const who=street?.who?.(f),t=who&&street.line('greet',f,who,l=>(l.when.new??[]).some(v=>v.startsWith('new-')||v==='picture'));if(t)return {f,name:plate(who,street.own.met[who.key]?.kn),text:t}}catch(e){console.warn('[wear]',e)}}
  return null;
}
/** With calm pictures, or without him, the words stand on the sheet and the lens stays where it is. */
export function moment(life,page,{kind,id=null,seller=null,fresh=false,after=null,last=null,then}){
  const h=life.host.h,m=page.mirror,hero=life.host.hero,place=byId.get(id)?.place??'tunic',said=LINES[kind==='tunic'&&!byId.get(id)?.make.border?'plain':kind],hands=handsOf(hero);let over=false,timers=[];
  if(life.host.still?.()||!m){then?.(false);return}
  const end=()=>{if(over)return;over=true;for(const off of timers)off();globalThis.removeEventListener?.('keydown',skip,true);page.el.classList.remove('gone');page.pad=was;words.remove();m.slow=0;m.near('all');m.whole=0;then?.(true)};
  const born=globalThis.performance?.now?.()??0,skip=e=>{e.preventDefault?.();e.stopPropagation?.();if(!e.repeat&&performance.now()-born>500)end()};
  const was=page.pad,text=h('span',null,''),words=h('p.wear-words.wait',{'aria-live':'polite'},text,h('button.wear-on',{onclick:end},'Go on'));
  page.el.classList.add('gone');page.el.append(words);globalThis.addEventListener?.('keydown',skip,true);page.pad=act=>{if(act==='map_confirm'||act==='close_modal')end()};
  const at=(s,f)=>timers.push(page.later(s,()=>{if(!over)f()})),put=t=>text.replaceChildren(...[t].flat()),line=i=>put(said[i]);
  // The words lie under the picture, never over what they speak of.
  m.free(0,.02,1,.84);m.front();m.whole=0;m.near('all');m.glance(3.4);
  // Nothing of it is told while he still has a cloth in his hands, or over his head.
  const begin=()=>{
    if(over)return;m.square=false;m.slow=1;words.classList.remove('wait');line(0);life.host.sound?.('note');let t=9.4;
    if(kind==='tunic'){
      m.near('hem');m.glance(4.6);if(!fresh)at(.5,()=>hands?.answer('tunic'));
      at(2.6,()=>m.near('tunic'));at(3.8,()=>line(1));at(6.2,()=>m.near('head'));at(7.2,()=>line(2));
    }else{
      // He has thrown it over his shoulder when he tried it on: it is not thrown again for being paid.
      m.near(kind==='whole'&&!fresh?'feet':'mantle');m.glance(2.0);
      at(1.5,()=>m.near('mantle'));at(4.4,()=>line(1));at(6.2,()=>m.near('head'));at(7.4,()=>line(2));
    }
    at(8.2,()=>{const o=onlooker(life,page.room);if(o){page.room?.invite(o.f);at(4.2,()=>{put([h('b',null,o.name+' '),/[“]/.test(o.text)?o.text:'“'+o.text+'”']);o.f.heed=Math.max(o.f.heed??0,4)})}
      else if(seller)at(2.4,()=>put([h('b',null,seller.name+' '),'“'+says(seller.id,place,'keep',life.s.slot+1)+'”']))});
    at(t,()=>{m.slow=0;m.near('all');m.spin()});t+=6.6;
    // What becomes of the old one is the last thing that is said, and then he goes.
    for(const l of last??[]){at(t,()=>put(l));t+=1.6+l.length*.036}
    if(!last)t-=.6;at(t,end);
  };
  if(after)Promise.race([after,new Promise(r=>page.later(14,r))]).then(begin);else begin();
}
