// A counter. Things are looked at, not read; a regular needs two presses; and
// whoever likes to talk about the price can do so for as long as the seller
// has patience.
import {goods} from '../goods.js';
import {open} from '../screen.js';
import {lot} from './prices.js';
import {pic,thing,row,purse,owl,ring,wave,said,lower} from './parts.js';
import {close,ahead,PLATED} from './coin-view.js';
import {tag,tagShort} from './state.js';
import {begin,argue,walk,worth,better,score,kinds} from './haggle.js';
import {strike} from './coins.js';
import {measured} from './sellers.js';
import {fitting,drawn} from '../wear/fitting.js';
import {prepare} from '../wear/hold.js';
import {stage} from '../wear/stage.js';
import {railOf,promised,askOf} from '../wear/shops.js';
import {GOODS,folded} from '../wear/state.js';
import {byId as garment} from '../wear/catalogue.js';
const count=(n,id)=>n===1?goods[id].unit:n+' × '+goods[id].unit.replace(/^an? /,'');
const moods=['He’s had enough.','He looks past him, at the next man.','He shifts his feet.','He’s in no hurry.','He’s got all day.','He’s got all day.'];
const pebbles=(h,n,most)=>h('span.pebbles',{role:'img','aria-label':'Patience: '+n+' of '+most},...Array.from({length:most},(_,i)=>h('i'+(i<n?'.on':''))));
export function stall(life,s,{mirror=null}={}){
  const M=life.market;if(life.mine('market').owlDue)return owl(life,()=>stall(life,s));
  const h=life.host.h,she=s.who.sex==='women',they=t=>she?t.replace(/^He /,'She ').replace(/^His /,'Her '):t;M.visit(s);
  let line=M.hello(s),view='counter',pick=null,mine=null,n=1,mode='buy',g=null,payout=null;
  const cold=M.cold(s),worn=id=>!!life.wear&&id in GOODS;
  const speak=t=>{line=t};
  const show=(v,first)=>{view=v;page.fill(...draw());(first&&page.el.querySelector?.(first)||page.el.querySelector?.('.do.main')||page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true})};
  const words=()=>h('p.says',null,h('b',null,s.name+' '),line.includes('“')?line:'“'+line+'”');
  // One of his own clothes that he has put by (wear/state.js): what it is worth goes by what it is and what the road has done to it.
  const W=life.wear,lies=()=>W?W.list().filter(w=>W.lies(w.id)&&s.buys[folded(w)]):[],worthOf=id=>Math.max(1,Math.round(M.give(s,folded(garment.get(id)),1)*W.worth(id)));
  const fair=()=>mode==='buy'?M.cost(s,pick,n):mine?worthOf(mine):M.give(s,pick,n);
  const most=()=>mode==='buy'?Math.min(M.left(s,pick),Math.max(M.room(pick,99),goods[pick].home?99:0)):Math.min(mine?1:life.satchel.plain(pick),M.takes(s,pick));
  const choose=(id,m,own=null)=>{pick=id;mine=own;mode=m;n=1;g=null;const max=most();if(m==='sell')while(n<max&&M.give(s,id,n)<1)n++;const u=life.mine('market').usual?.[s.id];if(m==='buy'&&u?.[0]===id)n=Math.max(1,Math.min(max,u[1]));show('one')};
  // ---- the counter ----
  const card=(id,m)=>{
    const left=m==='buy'?M.left(s,id):M.takes(s,id),each=m==='buy'?M.cost(s,id,1):M.give(s,id,1),none=!left||(m==='sell'&&!M.give(s,id,Math.min(life.satchel.plain(id),left)));
    return h('button.ware'+(none?'.none':''),{onclick:()=>choose(id,m),disabled:none,'aria-label':goods[id].name+', '+tag(m==='buy'?M.ask(s,id)*(M.late(s,id)?.6:1):each)},thing(h,id),h('b',null,goods[id].name),h('span',null,!left?(m==='buy'?'gone':'enough'):m==='buy'?tagShort(Math.round(M.ask(s,id)*(M.late(s,id)?.6:1)*2)/2):each?'gives '+tagShort(each):'only several'));
  };
  // Clothes are not lifted off a counter: he holds them up and tries them on (life/wear/fitting.js).
  const clothes=life.wear?railOf(s.id,life.s.slot,life.wear):[],fit=pick=>fitting(life,s,{pick,back:mirror=>stall(life,s,{mirror}),mirror:page.hands?.()});if(clothes.length)prepare(life.host.hero,!mirror,s.at&&{x:s.at[0],z:s.at[1]});
  const priced=w=>promised(w,life.s.slot)?'promised':tag(askOf(w,s,life.s.slot));
  const garments=()=>clothes.length&&!cold?h('div.pegs.on-counter',null,...clothes.map(w=>h('button.peg',{onclick:()=>fit(w.id),'aria-label':w.name+', '+priced(w)},drawn(h,w.id),h('b',null,w.name),h('span',null,priced(w))))):null;
  const counter=()=>{
    const have=Object.keys(life.satchel.all).filter(id=>s.buys[id]&&goods[id].buys!==false),u=life.mine('market').usual?.[s.id],can=u&&M.left(s,u[0])>=u[1]&&M.room(u[0],u[1])>=u[1]&&M.canPay(s,M.cost(s,u[0],u[1]));
    return [words(),can&&!cold?h('button.do.main.usual',{onclick:()=>{pick=u[0];n=u[1];mode='buy';pay(M.cost(s,pick,n))}},'The usual: '+count(u[1],u[0]).replace(/^an? /,'')+', '+tag(M.cost(s,u[0],u[1]))):null,
      garments(),Object.keys(s.sells).some(id=>!worn(id))?h('div.counter',null,...Object.keys(s.sells).filter(id=>!worn(id)).map(id=>card(id,'buy'))):null,
      // Plain ones, folded: a neighbour may have asked him for a cloak (people/neighbours-east.js).
      Object.keys(s.sells).some(worn)?h('h3',null,'To take to somebody else'):null,Object.keys(s.sells).some(worn)?h('div.counter.for-others',null,...Object.keys(s.sells).filter(worn).map(id=>card(id,'buy'))):null,
      have.length||lies().length?h('h3',null,'What '+s.name+' would buy'):null,have.length?h('div.counter.his',null,...have.map(id=>card(id,'sell'))):null,
      lies().length?h('div.pegs.on-counter.his',null,...lies().map(w=>h('button.peg',{onclick:()=>choose(folded(w),'sell',w.id),disabled:!M.takes(s,folded(w)),'aria-label':w.name+', '+tag(worthOf(w.id))},drawn(h,w.id,W.piece(w.id)),h('b',null,w.name),h('span',null,M.takes(s,folded(w))?'gives '+tagShort(worthOf(w.id)):'enough')))):null,
      h('div.does',null,h('button.do',{onclick:()=>{speak(M.chat(s,true));show('counter')}},'Listen to '+(she?'her':'him')),life.satchel.count('badowl')+life.satchel.count('baddrachma')&&!cold?h('button.do',{onclick:()=>show('pass')},'Pay with the false coin'):null),purse(h,life)].filter(Boolean);
  };
  // ---- one thing ----
  const step=d=>{const max=Math.max(1,most());n=Math.max(1,Math.min(max,n+d));page.fill(...draw());page.el.querySelector?.(d>0?'.plus':'.minus')?.focus?.({preventScroll:true})};
  const one=()=>{
    const G=mine?garment.get(mine):goods[pick],sum=fair(),max=most(),can=mode==='buy'?M.canPay(s,sum)&&max>=1:sum>0&&max>=1,turned=M.day(s).no['turned:'+pick],flaw=mode==='buy'&&turned&&M.flaw(s,pick),big=lot(pick);
    const no=mode==='buy'&&M.left(s,pick)<1?'There’s none left today.':mode==='buy'&&max<1?'He can’t carry that as well.':mode==='buy'&&!M.canPay(s,sum)?life.purse.can(sum)?'They only take silver here, and he hasn’t got enough of it.':'He hasn’t got enough in his purse.':'';
    return [words(),h('div.one',null,mine?drawn(h,mine,W.piece(mine),'large'):h('div.look',null,pic(h,thingMark(pick,!!flaw))),
      h('div.about',null,h('h3',null,G.name),h('p',null,mine?W.condition(mine)||G.words:flaw?'“'+flaw+'”':turned&&mode==='buy'?'There’s nothing wrong with it.':G.text),
        mine?null:h('div.amount',null,h('button.do.minus',{onclick:()=>step(-1),disabled:n<=1,'aria-label':'Fewer'},'−'),h('b',null,count(n,pick)),h('button.do.plus',{onclick:()=>step(1),disabled:n>=max,'aria-label':'More'},'+')),
        G.home&&mode==='buy'?h('p.soft',null,'They’ll bring it to his door.'):mode==='sell'&&(M.sold(M.place(s))[pick]??0)>=big?h('p.soft',null,'He’s brought a good many of these lately, so '+(she?'she':'he')+' gives less for them.'):no?h('p.soft',null,no):null,
        h('div.sum',null,row(h,sum),h('b',null,tag(sum))),
        h('div.does',null,h('button.do.main',{onclick:()=>mode==='buy'?pay(sum):sell(sum),disabled:!can},mode==='buy'?'Pay '+tag(sum):'Take '+tag(sum)),
          worth({fair:sum})&&s.deals!=='fixed'&&!cold&&max>=1&&!M.day(s).no['bargain:'+pick]?h('button.do',{onclick:()=>{g=begin({fair:sum,seller:M.temper(s),skill:life.skill.level('trade'),mode,name:life.name.of(s.place==='port'?'harbour':'market'),manner:M.manner(s)});speak(open1(s,g,M.standing(s)));show('talk')}},'Talk about the price'):null,
          mode==='buy'?h('button.do',{onclick:()=>{M.day(s).no['turned:'+pick]=1;show('one','.do.main')},disabled:!!turned},'Turn it over'):null,
          h('button.do.back',{onclick:()=>show('counter')},'Back to the counter')))),purse(h,life)];
  };
  const thingMark=(id,flaw)=>thing(h,id,{flaw}).innerHTML??'';
  // ---- the price ----
  const talk=()=>{
    const args=M.arguments(s,pick,n,mode).filter(([k])=>!g.used.includes(k)).slice(0,5),sum=fair(),done=g.over||g.left,turned=M.day(s).no['turned:'+pick];
    const say=(k,x={})=>{const r=argue(g,k);speak(answer(s,g,r));life.host.sound?.('next');show('talk','.argue button')};
    return [words(),h('div.one',null,h('div.look',null,mine?drawn(h,mine,W.piece(mine)):pic(h,thingMark(pick,mode==='buy'&&turned&&!!M.flaw(s,pick))),h('p.mood',null,pebbles(h,g.patience,g.most),they(g.left?'He’s turned to somebody else.':moods[Math.min(5,g.patience)]))),
      h('div.about',null,h('div.sum.asks',null,h('small',null,mode==='buy'?(she?'She asks':'He asks'):(she?'She offers':'He offers')),row(h,g.ask),h('b',null,tag(g.ask))),
        done?null:h('div.argue',null,...args.map(([k,x])=>h('button',{onclick:()=>say(k,x)},kinds[k].say(x))),
          mode==='buy'&&!turned?h('button',{onclick:()=>{M.day(s).no['turned:'+pick]=1;speak(M.flaw(s,pick)?'“What is it? Is something wrong?”':'“You go on and look.”');show('talk','.argue button')}},'Turn it over'):null,
          g.used.includes('quiet')?null:h('button',{onclick:()=>say('quiet')},'Say nothing'),g.used.includes('plain')?null:h('button',{onclick:()=>say('plain')},mode==='buy'?'“That’s too much.”':'“That’s not enough.”'),
          h('button',{onclick:()=>{const r=walk(g);speak(answer(s,g,r));show('talk','.do.main')}},'Turn to go')),
        h('div.does',null,g.left?null:h('button.do.main',{onclick:()=>settle(g.ask),disabled:mode==='buy'&&!M.canPay(s,g.ask)},(mode==='buy'?'Pay ':'Take ')+tag(g.ask)),
          h('button.do',{onclick:()=>settle(sum,true),disabled:mode==='buy'&&!M.canPay(s,sum)},'The usual price, '+tag(sum)),h('button.do.back',{onclick:()=>{M.day(s).no['bargain:'+pick]=1;speak(M.hello(s));show('counter')}},'Leave it')))),purse(h,life)];
  };
  const settle=(sum,usual=false)=>{
    M.day(s).no['bargain:'+pick]=1;if(!usual){life.skill.did('trade',score(g),.9);if(better(g)){life.mine('market').won++;life.flags.haggled=true}}
    mode==='buy'?pay(sum,true):sell(sum,true);
  };
  // ---- paying and being paid ----
  const pay=(sum,talked)=>{
    const cu=s.place==='port'?0:Math.min(M.copper,sum);const id=pick,k=n,back=M.caught(s),got=M.buy(s,id,k,sum);
    if(!got){speak(back?'“This one’s false. Look at the edge.”':'“Count again.”');return show('one')}
    if(!talked)(life.mine('market').usual??={})[s.id]=[id,got];life.host.sound?.('choose');
    speak(back?'“This one’s false. Feel it. Have you got another?”':talked||(M.slot+got)%3?s.yes:'“'+pickOf(['Thank you. Good day to you.','There you are.','Have you got a good hold of it?'],M.slot+got)+'”');paid(sum,cu,measured.has(id)&&M.spite(s)&&M.mine.pinch.some(p=>p.who===s.id&&p.id===id));
  };
  const paid=(sum,copper,thumb=false)=>{payout={sum,copper,out:true,thumb};if(s.id==='gryllion'&&life.purse.can(1)&&(M.slot*5+M.mine.n+sum)%3===1){life.purse.pay(1,'A fish scale');payout.scale=true;speak('He counts the change into Lykos’s palm, very fast. “And one, and one, and there you go.” One of the obols is a fish scale.')}show('paid','.do.main')};
  const sell=sum=>{if(mine)W.leaving=mine;const r=M.sell(s,pick,n,sum);if(W)W.leaving=null;mine=null;if(!r){speak('“Not today, thanks.”');return show('counter')}payout={...r,look:false,swapped:false};speak(s.yes.includes('.')?'“'+pickOf(['There. You’d better count it.','Here you are, then.','And there’s your money.'],M.slot+r.n)+'”':s.yes);show('paid','.do.main')};
  const inHand=(big,odd)=>payout.c??=strike('p/'+M.slot+'/'+s.id+'/'+payout.sum,odd===big?'bad':'good',big==='owl'?24:6);
  const counted=()=>{
    const big=payout.sum-(payout.copper??0)>=24?'owl':'drachma',odd=payout.bad==='badowl'?'owl':payout.bad?'drachma':null,bronze=!payout.out&&M.doubtful(payout.sum-payout.copper);
    if(bronze)ahead(big,inHand(big,odd));
    if(payout.look){
      const c=inHand(big,odd);
      return [words(),h('div.one',null,h('div.look.big-coin',null,close(h,life,big,c,{side:payout.head?'head':'owl'}),payout.rung?wave(h,c.ring):null),h('div.about',null,
        h('p',null,payout.rung?said[c.ring]:c.edge?'There’s a thin red line at the edge. That’s bronze.':'It looks like silver.'),payout.held?h('p',null,c.grams<(big==='owl'?16:4)?'It’s too light. It feels hollow.':'It weighs what an '+(big==='owl'?'owl':'honest drachma')+' weighs.'):null,
        h('div.does',null,h('button.do',{onclick:()=>{payout.rung=true;ring(life,c.ring);show('paid')},disabled:!!payout.rung},'Drop it on the stone'),h('button.do',{onclick:()=>{payout.held=true;show('paid')},disabled:!!payout.held},'Weigh it in the hand'),
          h('button.do',{onclick:()=>{if(odd){payout.bad=null;speak('“Oh, so it is. Somebody must have given me that.” Another one comes out of the box.');life.skill.did('trade',.9,.8);life.learn('m-plated')}else speak('“There’s nothing wrong with that one. But here, have another, if it makes you happy.”');payout.look=false;payout.done=true;show('paid','.do.main')}},'“Another one, please.”'),
          h('button.do.main',{onclick:sweep},'Take it'))))];
    }
    return [words(),h('div.paid',null,h('p',null,payout.out?'He counts out '+tag(payout.sum)+'.':(she?'She':'He')+' counts out '+tag(payout.sum)+'.'),payout.sum>payout.copper?row(h,payout.sum-payout.copper,{cls:'large',odd,fresh:!life.host.still()}):null,payout.copper?row(h,payout.copper,{cls:'large',copper:true,fresh:!life.host.still()}):null,payout.copper&&!payout.out?h('p.soft',null,'The copper’s only good inside the city.'):null,
      payout.thumb?h('p',null,(she?'She':'He')+' poured it very fast, with a thumb on the inside of the measure.'):null,
      h('div.does',null,payout.thumb?h('button.do',{onclick:()=>{payout.thumb=false;const b=M.refill(s);speak('“Oh, did my hand slip?” '+(she?'She':'He')+' puts '+tag(b)+' on the counter for what’s missing.');show('paid')}},'“Show me the measure.”'):null,payout.scale?h('button.do',{onclick:()=>{payout.scale=false;life.purse.earn(1,'An obol for a fish scale');speak('“This one can swim.” Gryllion laughs so loudly that people turn round, and he gives him his obol. “You’d be surprised how many people don’t look!”');show('paid')}},'Hold up the fish scale'):null,h('button.do.main',{onclick:payout.out?()=>show('counter','.ware'):sweep},payout.out?'Back to the counter':'Into the purse'),bronze&&!payout.done?h('button.do',{onclick:()=>{payout.look=true;show('paid')}},'Look at them first'):null,h('button.do.back',{onclick:()=>{if(!payout.out)sweep(true);life.close()}},'Go'))),purse(h,life)];
  };
  const sweep=gone=>{if(payout.bad){M.slip(payout.bad);payout.bad=null}if(gone!==true){speak(M.hello(s));show('counter','.ware')}};
  // ---- the bronze coin ----
  const pass=()=>[words(),h('div.one',null,h('div.look.big-coin',null,close(h,life,'owl',PLATED,{side:'head'})),h('div.about',null,h('p',null,'It’ll pass for silver with anybody who’s in a hurry. '+s.name+' is '+(M.left(s,Object.keys(s.sells)[0])<3?'in a hurry.':'not in a hurry.')),
    h('p',null,'That’s how he got it himself.'),h('div.does',null,...['badowl','baddrachma'].filter(id=>life.satchel.has(id)).map(id=>h('button.do',{onclick:()=>{const ok=M.pass(s,id);speak(ok?'“Thanks.” It goes into the box with the others.':'“'+pickOf(['What’s this? Do you think I’m blind?','That’s red at the edge, that is. Hey! Have a look at this man, all of you!'],M.slot)+'”');show('counter','.do')}},'Put the '+(id==='badowl'?'owl':'drachma')+' down with the others')),h('button.do.main',{onclick:()=>show('counter')},'Keep it'))))];
  const draw=()=>({counter,one,talk,paid:counted,pass})[view]();
  // Where clothes hang he is seen beside the counter from the first page on, in what he has on now.
  const page=(clothes.length&&!cold?stage:open)(life,{mirror,seller:s.id,sold:[...new Set(clothes.map(w=>w.place))],title:s.what,small:s.name,kind:clothes.length&&!cold?'market.wear':'market',body:draw(),closed(){if(payout&&payout.bad)M.slip(payout.bad)}});
  page.view=()=>({view,pick,n,mode,g,payout,line});page.choose=choose;page.settle=settle;page.sweep=sweep;page.pay=pay;page.sell=sell;
  return page;
}
const pickOf=(a,n)=>a[Math.abs(n)%a.length];
const warm=g=>['“For you, '+tag(g.ask)+'. Don’t tell the next one.”','“'+tag(g.ask)+'. And I’ve taken something off already, before you start.”','“'+tag(g.ask)+', because it’s you. My wife’s sister was talking about you only yesterday.”'];
const cool=g=>['“'+tag(g.ask)+'. That’s the price for you.”','“'+tag(g.ask)+'. Yes, I know what I said to him. That was him.”'];
const open1=(s,g,how='known')=>g.mode==='buy'&&/liked|great/.test(how)?pickOf(warm(g),s.id.length+g.ask):g.mode==='buy'&&how==='cold'?pickOf(cool(g),s.id.length+g.ask):g.mode==='buy'?pickOf(['“'+tag(g.ask)+', and I’m hardly making anything on it.”','“That’s '+tag(g.ask)+'.”','“'+tag(g.ask)+'. What did you think it’d be?”'],s.id.length+g.ask):pickOf(['“I can give you '+tag(g.ask)+'. I’ve got a whole shelf of those already.”','“'+tag(g.ask)+'. Don’t look at me like that.”'],s.id.length+g.ask);
/** What the seller says to an argument. */
export function answer(s,g,r){
  if(!r)return s.no;if(r.how==='gone')return '“All right, go. See if you find it cheaper.”';
  if(r.how==='called')return '“Wait, wait. Come back. '+tag(g.ask)+'.”';
  if(g.over)return '“'+tag(g.ask)+'. And that’s it. I’m not going any further.”';
  if(r.how==='hurt')return s.hurt;if(r.how==='no')return s.no;
  const pool={harbour:['“Yes, and who’s going to go and get it? '+tag(g.ask)+'.”','“They’ll tell you anything down there. '+tag(g.ask)+'.”'],rival:['“For that rubbish? Oh, all right. '+tag(g.ask)+'.”','“Does he? He told me something quite different. '+tag(g.ask)+'.”'],flaw:['“I hoped you wouldn’t see that. '+tag(g.ask)+'.”','“That wasn’t there this morning! '+tag(g.ask)+'.”'],ship:['“Who told you that? '+tag(g.ask)+', then, if you take it now.”'],proof:['He looks round to see who’s heard. “All right, all right. '+tag(g.ask)+'. Not so loud.”'],measure:['“There’s no need for that. '+tag(g.ask)+'.”'],season:['“Yes, I know, I know. '+tag(g.ask)+'.”'],bulk:['“You’d take the lot? '+tag(g.ask)+', then.”'],late:['“Don’t remind me. '+tag(g.ask)+'.”'],regular:['“That’s true, you are. '+tag(g.ask)+'.”'],friend:['“You remembered! '+tag(g.ask)+'. Go on, take it.”'],quiet:['“Well, say something! '+tag(g.ask)+'. How’s that?”'],plain:['“That’s what they all say. '+tag(g.ask)+'.”']}[r.kind]??[s.no];
  return pickOf(pool,s.id.length+g.used.length);
}
