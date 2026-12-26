// Buying, selling and money: who sells what and where, what it costs today,
// what he carries, and what is in his purse. See sellers.js for the people,
// prices.js for the prices, haggle.js for the bargaining, coins.js for bad
// silver, docs/life/PRICES.md for what is known.
import {goods} from '../goods.js';
import {deals} from '../wear/index.js';
import {say} from '../money.js';
import {emit} from '../../game/bus.js';
import {Prices} from './state.js';
import {sellers,byId,tables,open} from './sellers.js';
import {events,running,coming,siege} from './prices.js';
import {stall} from './stall-page.js';
import {satchel} from './satchel-page.js';
import {bank,tester,bronze,officers} from './tables.js';
import {tray} from './coins.js';
import {warm,ahead,FIRST,PLATED} from './coin-view.js';
export {sellers,byId};

// The first coins of the tray that Leukon will tip out.
const Coins_ahead=life=>{for(const c of tray('red',12).slice(0,2))ahead(c.value===24?'owl':'drachma',c)};
// The styles are fetched when his life begins, not with the first picture.
const styles=()=>{if(typeof document==='undefined'||!document.head)return;for(const href of [new URL('../life.css',import.meta.url).href,new URL('./market.css',import.meta.url).href])if(![...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href===href))document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href}))};
const clean=raw=>Prices.clean(raw);
const shut=s=>{const [a,b]=s.hours,t=h=>['midnight','one','two','three','four','five','six','seven','eight','nine','ten','eleven','noon','one','two','three','four','five','six','seven','eight','nine'][Math.floor(h)]??h;return s.name+' packs up at '+t(b)+' and is back at '+t(a)+'.'};
export default {
  id:'market',fresh:Prices.fresh,clean,
  start(life){styles();life.market=new Prices(life);if(typeof document!=='undefined'&&document.createElement)warm()},
  stop(life){life.market=null},
  price(id,life){return goods[id]?.price?(life.market??new Prices(life)).price(id):null},
  /** A donkey that is his carries for him. */
  carry:life=>life.stash.has('donkey')?goods.donkey.carries:0,
  keys:{KeyI:life=>{emit('satchel',{});return satchel(life)}},
  jobs:[{id:'tester',name:'At the coin tester’s table',days:'He sat beside Leukon and looked at silver',who:'Leukon',work:'Coins',made:'The silver he tried',skill:'trade',circle:'market',want:{skill:{trade:1}},text:'He’d sit on a bench for six hours, looking at other people’s money.'}],
  wants:{sold:(o,life)=>Object.entries(o).every(([id,n])=>(life.mine('market').all?.[id]??0)>=n),bargained:(n,life)=>life.mine('market').won>=n,tested:(n,life)=>life.mine('market').tested>=n},
  gives:{why(){},bad:(id,life)=>life.market?.found(id)},
  dawn(life,report){
    const M=life.market;if(!M)return;M.dawn();const s=life.s.slot;
    for(const e of running(s))if(e.from===s)life.hear({id:e.id,text:e.said,until:e.to,from:'the market'});
    for(const e of coming(s))life.hear({id:e.id+':soon',text:e.soon,until:s,from:'the market'});
    const soon=coming(s)[0],now=running(s).find(e=>e.from===s);
    if(now)report.push({kind:'market',text:now.said});else if(soon)report.push({kind:'market',text:soon.soon,waits:true});
    M.friends(report);
    // The two-obol grant (Ath. Pol. 28.3; IG I3 375). Who got it is not known: that it goes to those with nothing is a game choice.
    if(life.purse.obols<4&&!Object.keys(life.stash.all).some(id=>goods[id]?.feeds)){life.purse.earn(12,'The two obols');report.push({kind:'market',text:'He’s queued for the two obols that the city gives to the poor, six days running. Everybody in that queue looks at the ground.',obols:12})}
    const w=siege(s);if(w>1&&s%6===0)report.push({kind:'market',text:'A loaf’s gone up to '+M.tag('bread')+' now.'});
  },
  notice(p,life){life.market?.walk(p)},
  offers(see,life){
    const M=life.market;if(!M||!life.open)return;const h=life.host.hour(),p=life.host.at();
    for(const s of sellers){
      if(Math.abs(s.at[0]-p.x)>5||Math.abs(s.at[1]-p.z)>5)continue;
      // What he may hold in his hand here is struck while he walks up.
      if(M.mine.owlDue){ahead('owl',FIRST.owl);ahead('owl',FIRST.head,'head')}else if(M.bad.length)ahead('owl',PLATED,'head');
      see([s.at[0],s.at[1]],s.reach??3.6,()=>open(s,h)
        ?{id:'stall:'+s.id,text:'Buy or sell',name:'with '+s.name,act:()=>stall(life,s),more:[...deals(life,s.id),{text:'Listen to '+s.name,act:()=>M.chat(s)},...(M.bad.length?[{text:'Show the doubtful coin',act:()=>M.show(s)}]:[])]}
        :{id:'stall:'+s.id,text:'Look at the empty counter',name:'of '+s.name,act:()=>life.host.aside(shut(s),4)});
    }
    for(const t of Object.values(tables)){
      if(Math.abs(t.at[0]-p.x)>5||Math.abs(t.at[1]-p.z)>5||!open(t,h))continue;
      if(t.id==='tester')Coins_ahead(life);
      const make={bank:()=>({text:'Speak to the changer',name:t.name,act:()=>bank(life)}),tester:()=>({text:'Sit down with the tester',name:t.name,act:()=>tester(life)}),bronze:()=>({text:'Use the city’s measures',act:()=>bronze(life)}),officers:()=>({text:'Speak to the market officers',act:()=>officers(life)})}[t.id];
      see([t.at[0],t.at[1]],3.6,()=>({id:'table:'+t.id,...make()}));
    }
    for(const d of M.mine.down)see([d.x,d.z],2.2,()=>({id:'down:'+d.id+d.x,text:'Pick up',name:goods[d.id].name.toLowerCase(),act:()=>M.lift(d)}));
  },
  asIf(act,life){life.s.plug.market=Prices.fresh();if(act>2)Object.assign(life.mine('market'),{owl:true})},
};
export {say,events};
