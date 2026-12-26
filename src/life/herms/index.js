// Herms in his life: which he has greeted is kept with the rest of the save.
// Finding, the card and the way back are in core.js, because whoever walks
// without a story has them too.
import {fresh,clean,begin,greeted,find,due,praise,called,cap,met} from './found.js';
import {herms} from '../../data/herms.js';
import {cue} from '../hud/cues.js';
const core=life=>life.host.xp?.herms??null;
const been=life=>id=>{const s=life.host.story?.state??life.host.state,q=life.host.quests,home=!!q?.done?.('ashore')||!!s?.done?.includes('ashore');return id==='the-herms'?home&&((s?.act??0)>=2||!!life.host.xp?.found?.has('agora')):home};
export const plugin={
  id:'herms',fresh,clean,
  start(life){begin(life.mine('herms'),{been:been(life),slot:life.s.slot})},
  asIf(act,life){if(act<2)return;const own=life.mine('herms');own.v=0;begin(own,{been:()=>true,slot:life.s.slot})},
  offers(see,life){
    const c=core(life);if(!c)return;c.offers(see,o=>this.more(life,o));
    const own=life.mine('herms'),g=own.gift,o=g&&!g.done&&g.slot===life.s.slot&&met(own,g.id)&&own.day[g.id]===g.slot&&herms.find(h=>h.id===g.id);
    if(o)see([o.x+Math.sin(o.yaw)*.35,o.z+Math.cos(o.yaw)*.35],2.2,()=>({id:'hermaion',text:'Take',name:g.kind==='fig'?'the fig':'the half obol',act:()=>this.take(life)}),.2);
  },
  /** He has put his hand on a stone. Called before the day is written down. */
  touched(life,o){return find(life.mine('herms'),o.id,life.s.slot)},
  take(life){
    const own=life.mine('herms'),g=own.gift;if(!g||g.done)return false;g.done=true;
    if(g.kind==='fig'){cue(life.host.audio,'leaves');life.host.aside?.('Somebody’s left a dried fig for whoever comes past. It’s still good.',5)}
    else if(own.half){own.half=false;life.purse.earn(1,'two halves, from the foot of a herm')}
    else{own.half=true;cue(life.host.audio,'coin');life.host.aside?.('Half an obol. He’ll need to find another half before he can spend it.',5)}
    life.host.xp?.walker?.hero?.hands?.('pickup',[],{what:g.kind==='fig'?'bit':'one',again:true});life.host.save?.();return true;
  },
  /** What else he can do at a stone he knows: leave something, once in a day. */
  more(life,o){
    const own=life.mine('herms');if(own.leftOn===life.s.slot)return [];
    return [['figs','Leave him some figs'],['oil','Pour him some oil']].filter(([id])=>life.satchel.has(id)).map(([id,text])=>({text,act:()=>this.leave(life,o,id)}));
  },
  leave(life,o,id){
    const own=life.mine('herms');if(own.leftOn===life.s.slot||!life.satchel.take(id,1))return false;own.leftOn=life.s.slot;own.left++;
    cue(life.host.audio,id==='oil'?'water':'leaves');life.host.xp?.walker?.hero?.play?.('reach');
    const P=life.byId.get('people');P?.did?.('herm',life,P.street?.closest?.(o.x,o.z,2));life.name.add(P?.street?.circleAt?.(o.x,o.z)??'potters',.5,'Left something at '+called(o));
    life.host.aside?.(id==='oil'?'The oil runs down over the shoulder, and the stone goes dark.':'He puts them down at the foot. They’ll be gone by the morning.',5);life.host.save?.();return true;
  },
  // A word from somebody in the street, a few steps after the stone, when nothing else is said.
  notice(p,life){
    const own=life.mine('herms'),c=core(life),x=life.host.xp;if(!c||life.busy||life.host.story?.holds?.size)return;
    const d=due(own),P=life.byId.get('people')?.street;
    if(d&&!(c.left>0)&&P&&P.quiet!==false){
      // Whoever has greeted them all hears that, and not the smaller word before it.
      for(const q of praise)if(q.n<=d.n&&!own.said.includes(q.id))own.said.push(q.id);
      P.speak(d.who,d.line);if(d.id==='all')life.give({thing:'hermlet'},'every herm in the city');life.host.save?.();return;
    }
    c.teach?.(p);
  },
  /** Somebody was asked for a way that ends at `at`: he may know of a herm there. */
  asked(life,at){
    const own=life.mine('herms'),o=herms.filter(h=>!met(own,h.id)&&!own.told.includes(h.id)).map(h=>[Math.hypot(h.x-at[0],h.z-at[1]),h]).sort((a,b)=>a[0]-b[0])[0];
    if(!o||o[0]>260||own.askedOn===life.s.slot)return null;own.askedOn=life.s.slot;own.told.push(o[1].id);core(life)?.saying?.('“There’s a herm by there, '+called(o[1]).replace(/^the herm /,'')+'.”');return o[1];
  },
  /** For the page of the city in his journal. */
  page(life,h){
    const own=life.mine('herms'),all=greeted(own);if(!all.length)return [];const show=o=>{const x=life.host.xp;if(!x)return;x.closeMenu();x.map.setOpen(true);const p=x.map.items.find(p=>p.id==='herm-'+o.id);if(p)x.map.select(p,true)};
    return [h('details.herms',{open:all.length<7},h('summary',null,'Herms greeted: '+all.length+' of '+herms.length),h('ul.herm-list',null,...all.map(o=>h('li',null,h('button',{onclick:()=>show(o)},cap(o.name)),h('span',null,o.saying)))))];
  },
};
export default plugin;
