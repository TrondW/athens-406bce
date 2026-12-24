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
const count=(n,id)=>n===1?goods[id].unit:n+' × '+goods[id].unit.replace(/^an? /,'');
const moods=['His last word.','He looks past him, at the next man.','He shifts his feet.','He has time.','He has all day.','He has all day.'];
const pebbles=(h,n,most)=>h('span.pebbles',{role:'img','aria-label':'Patience: '+n+' of '+most},...Array.from({length:most},(_,i)=>h('i'+(i<n?'.on':''))));
export function stall(life,s){
  const M=life.market;if(life.mine('market').owlDue)return owl(life,()=>stall(life,s));
  const h=life.host.h,she=s.who.sex==='women',they=t=>she?t.replace(/^He /,'She ').replace(/^His /,'Her '):t;M.visit(s);
  let line=M.hello(s),view='counter',pick=null,n=1,mode='buy',g=null,payout=null;
  const cold=M.cold(s);
  const speak=t=>{line=t};
  const show=(v,first)=>{view=v;page.fill(...draw());(first&&page.el.querySelector?.(first)||page.el.querySelector?.('.do.main')||page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true})};
  const words=()=>h('p.says',null,h('b',null,s.name+' '),line.includes('“')?line:'“'+line+'”');
  const fair=()=>mode==='buy'?M.cost(s,pick,n):M.give(s,pick,n);
  const most=()=>mode==='buy'?Math.min(M.left(s,pick),Math.max(M.room(pick,99),goods[pick].home?99:0)):Math.min(life.satchel.count(pick),M.takes(s,pick));
  const choose=(id,m)=>{pick=id;mode=m;n=1;g=null;const max=most();if(m==='sell')while(n<max&&M.give(s,id,n)<1)n++;const u=life.mine('market').usual?.[s.id];if(m==='buy'&&u?.[0]===id)n=Math.max(1,Math.min(max,u[1]));show('one')};
  // ---- the counter ----
  const card=(id,m)=>{
    const left=m==='buy'?M.left(s,id):M.takes(s,id),each=m==='buy'?M.cost(s,id,1):M.give(s,id,1),none=!left||(m==='sell'&&!M.give(s,id,Math.min(life.satchel.count(id),left)));
    return h('button.ware'+(none?'.none':''),{onclick:()=>choose(id,m),disabled:none,'aria-label':goods[id].name+', '+tag(m==='buy'?M.ask(s,id)*(M.late(s,id)?.6:1):each)},thing(h,id),h('b',null,goods[id].name),h('span',null,!left?(m==='buy'?'gone':'enough'):m==='buy'?tagShort(Math.round(M.ask(s,id)*(M.late(s,id)?.6:1)*2)/2):each?'gives '+tagShort(each):'only several'));
  };
  const counter=()=>{
    const mine=Object.keys(life.satchel.all).filter(id=>s.buys[id]&&goods[id].buys!==false),u=life.mine('market').usual?.[s.id],can=u&&M.left(s,u[0])>=u[1]&&M.room(u[0],u[1])>=u[1]&&M.canPay(s,M.cost(s,u[0],u[1]));
    return [words(),can&&!cold?h('button.do.main.usual',{onclick:()=>{pick=u[0];n=u[1];mode='buy';pay(M.cost(s,pick,n))}},'The usual: '+count(u[1],u[0]).replace(/^an? /,'')+', '+tag(M.cost(s,u[0],u[1]))):null,
      h('div.counter',null,...Object.keys(s.sells).map(id=>card(id,'buy'))),
      mine.length?h('h3',null,'What '+s.name+' would buy'):null,mine.length?h('div.counter.his',null,...mine.map(id=>card(id,'sell'))):null,
      h('div.does',null,h('button.do',{onclick:()=>{speak(M.chat(s,true));show('counter')}},'Listen to '+(she?'her':'him')),life.satchel.count('badowl')+life.satchel.count('baddrachma')&&!cold?h('button.do',{onclick:()=>show('pass')},'Pay with the false coin'):null),purse(h,life)].filter(Boolean);
  };
  // ---- one thing ----
  const step=d=>{const max=Math.max(1,most());n=Math.max(1,Math.min(max,n+d));page.fill(...draw());page.el.querySelector?.(d>0?'.plus':'.minus')?.focus?.({preventScroll:true})};
  const one=()=>{
    const G=goods[pick],sum=fair(),max=most(),can=mode==='buy'?M.canPay(s,sum)&&max>=1:sum>0&&max>=1,turned=M.day(s).no['turned:'+pick],flaw=mode==='buy'&&turned&&M.flaw(s,pick),big=lot(pick);
    const no=mode==='buy'&&M.left(s,pick)<1?'There is none left today.':mode==='buy'&&max<1?'He cannot carry that as well.':mode==='buy'&&!M.canPay(s,sum)?life.purse.can(sum)?'He takes silver only. There is not enough silver in the purse.':'There is not enough in the purse.':'';
    return [words(),h('div.one',null,h('div.look',null,pic(h,thingMark(pick,!!flaw))),
      h('div.about',null,h('h3',null,G.name),h('p',null,flaw?'“'+flaw+'”':turned&&mode==='buy'?'Nothing wrong with it, on any side.':G.text),
        h('div.amount',null,h('button.do.minus',{onclick:()=>step(-1),disabled:n<=1,'aria-label':'Fewer'},'−'),h('b',null,count(n,pick)),h('button.do.plus',{onclick:()=>step(1),disabled:n>=max,'aria-label':'More'},'+')),
        G.home&&mode==='buy'?h('p.soft',null,'It is brought to his door.'):mode==='sell'&&(M.sold(M.place(s))[pick]??0)>=big?h('p.soft',null,'He has brought a good many of these lately. '+(she?'She':'He')+' gives less for them.'):no?h('p.soft',null,no):null,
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
    return [words(),h('div.one',null,h('div.look',null,pic(h,thingMark(pick,mode==='buy'&&turned&&!!M.flaw(s,pick))),h('p.mood',null,pebbles(h,g.patience,g.most),they(g.left?'He has turned to somebody else.':moods[Math.min(5,g.patience)]))),
      h('div.about',null,h('div.sum.asks',null,h('small',null,mode==='buy'?(she?'She asks':'He asks'):(she?'She offers':'He offers')),row(h,g.ask),h('b',null,tag(g.ask))),
        done?null:h('div.argue',null,...args.map(([k,x])=>h('button',{onclick:()=>say(k,x)},kinds[k].say(x))),
          mode==='buy'&&!turned?h('button',{onclick:()=>{M.day(s).no['turned:'+pick]=1;speak(M.flaw(s,pick)?'“Is something the matter?”':'“Look as long as you like.”');show('talk','.argue button')}},'Turn it over'):null,
          g.used.includes('quiet')?null:h('button',{onclick:()=>say('quiet')},'Say nothing'),g.used.includes('plain')?null:h('button',{onclick:()=>say('plain')},mode==='buy'?'“Too much.”':'“Too little.”'),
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
    if(!got){speak(back?'“This one is false. Look at the edge.”':'“Count again.”');return show('one')}
    if(!talked)(life.mine('market').usual??={})[s.id]=[id,got];life.host.sound?.('choose');
    speak(back?'“This one is false. Feel it. Give me another.”':talked||(M.slot+got)%3?s.yes:'“'+pickOf(['Good.','There you are.','Carry it well.'],M.slot+got)+'”');paid(sum,cu,measured.has(id)&&M.spite(s)&&M.mine.pinch.some(p=>p.who===s.id&&p.id===id));
  };
  const paid=(sum,copper,thumb=false)=>{payout={sum,copper,out:true,thumb};if(s.id==='gryllion'&&life.purse.can(1)&&(M.slot*5+M.mine.n+sum)%3===1){life.purse.pay(1,'A fish scale');payout.scale=true;speak('He counts the change into Lykos’s palm, quickly. “And one, and one.” One of the obols has rings on it, like a tree.')}show('paid','.do.main')};
  const sell=sum=>{const r=M.sell(s,pick,n,sum);if(!r){speak('“No. Not today.”');return show('counter')}payout={...r,look:false,swapped:false};speak(s.yes.includes('.')?'“'+pickOf(['There. Count it.','Here is your money.','Fair is fair.'],M.slot+r.n)+'”':s.yes);show('paid','.do.main')};
  const inHand=(big,odd)=>payout.c??=strike('p/'+M.slot+'/'+s.id+'/'+payout.sum,odd===big?'bad':'good',big==='owl'?24:6);
  const counted=()=>{
    const big=payout.sum-(payout.copper??0)>=24?'owl':'drachma',odd=payout.bad==='badowl'?'owl':payout.bad?'drachma':null,bronze=!payout.out&&M.doubtful(payout.sum-payout.copper);
    if(bronze)ahead(big,inHand(big,odd));
    if(payout.look){
      const c=inHand(big,odd);
      return [words(),h('div.one',null,h('div.look.big-coin',null,close(h,life,big,c,{side:payout.head?'head':'owl'}),payout.rung?wave(h,c.ring):null),h('div.about',null,
        h('p',null,payout.rung?said[c.ring]:c.edge?'There is something red at the edge, thin as a hair.':'Silver, as far as one can see. One cannot see far into silver.'),payout.held?h('p',null,c.grams<(big==='owl'?16:4)?'It lies in the hand like something that has been emptied.':'It weighs what an '+(big==='owl'?'owl':'honest drachma')+' weighs.'):null,
        h('div.does',null,h('button.do',{onclick:()=>{payout.rung=true;ring(life,c.ring);show('paid')},disabled:!!payout.rung},'Drop it on the stone'),h('button.do',{onclick:()=>{payout.held=true;show('paid')},disabled:!!payout.held},'Weigh it in the hand'),
          h('button.do',{onclick:()=>{if(odd){payout.bad=null;speak('“So it is. I had that from somebody, too.” Another one comes out of the box.');life.skill.did('trade',.9,.8);life.learn('m-plated')}else speak('“That one was good. But here, have its brother.”');payout.look=false;payout.done=true;show('paid','.do.main')}},'“Another one, please.”'),
          h('button.do.main',{onclick:sweep},'Take it'))))];
    }
    return [words(),h('div.paid',null,h('p',null,payout.out?'He counts out '+tag(payout.sum)+'.':(she?'She':'He')+' counts out '+tag(payout.sum)+'.'),payout.sum>payout.copper?row(h,payout.sum-payout.copper,{cls:'large',odd,fresh:!life.host.still()}):null,payout.copper?row(h,payout.copper,{cls:'large',copper:true,fresh:!life.host.still()}):null,payout.copper&&!payout.out?h('p.soft',null,'The part in copper is good in the city, and nowhere else.'):null,
      payout.thumb?h('p',null,(she?'She':'He')+' poured quickly, and looked at something else, and held the measure with a thumb on the inside.'):null,
      h('div.does',null,payout.thumb?h('button.do',{onclick:()=>{payout.thumb=false;const b=M.refill(s);speak('“My hand slipped.” '+(she?'She':'He')+' does not pour again, but puts '+tag(b)+' on the counter for what was missing.');show('paid')}},'“Show me the measure.”'):null,payout.scale?h('button.do',{onclick:()=>{payout.scale=false;life.purse.earn(1,'An obol for a fish scale');speak('“This one can swim.” He laughs so loudly that three people turn round, and gives him an obol. “My cousin does that all day.”');show('paid')}},'Hold up the fish scale'):null,h('button.do.main',{onclick:payout.out?()=>show('counter','.ware'):sweep},payout.out?'Back to the counter':'Into the purse'),bronze&&!payout.done?h('button.do',{onclick:()=>{payout.look=true;show('paid')}},'Look at them first'):null,h('button.do.back',{onclick:()=>{if(!payout.out)sweep(true);life.close()}},'Go'))),purse(h,life)];
  };
  const sweep=gone=>{if(payout.bad){M.slip(payout.bad);payout.bad=null}if(gone!==true){speak(M.hello(s));show('counter','.ware')}};
  // ---- the bronze coin ----
  const pass=()=>[words(),h('div.one',null,h('div.look.big-coin',null,close(h,life,'owl',PLATED,{side:'head'})),h('div.about',null,h('p',null,'It looks like silver to anybody who is in a hurry. '+s.name+' is '+(M.left(s,Object.keys(s.sells)[0])<3?'in a hurry.':'not in a hurry.')),
    h('p',null,'Somebody gave it to him in the same way.'),h('div.does',null,...['badowl','baddrachma'].filter(id=>life.satchel.has(id)).map(id=>h('button.do',{onclick:()=>{const ok=M.pass(s,id);speak(ok?'“Thank you.” It goes into the box with the others.':'“'+pickOf(['Do you take me for blind?','This has a red edge. Now everybody here has seen your face.'],M.slot)+'”');show('counter','.do')}},'Put the '+(id==='badowl'?'owl':'drachma')+' down with the others')),h('button.do.main',{onclick:()=>show('counter')},'Keep it'))))];
  const draw=()=>({counter,one,talk,paid:counted,pass})[view]();
  const page=open(life,{title:s.what,small:s.name,kind:'market',body:draw(),closed(){if(payout&&payout.bad)M.slip(payout.bad)}});
  page.view=()=>({view,pick,n,mode,g,payout,line});page.choose=choose;page.settle=settle;page.sweep=sweep;page.pay=pay;page.sell=sell;
  return page;
}
const pickOf=(a,n)=>a[Math.abs(n)%a.length];
const warm=g=>['“For you, '+tag(g.ask)+'. And do not tell the next one.”','“'+tag(g.ask)+'. I know who you are. I took something off before you opened your mouth.”','“'+tag(g.ask)+', because it is you. They say good things of you at the fountain.”'];
const cool=g=>['“'+tag(g.ask)+'. For others it may be less.”','“'+tag(g.ask)+'.” It is said to somebody behind him.'];
const open1=(s,g,how='known')=>g.mode==='buy'&&/liked|great/.test(how)?pickOf(warm(g),s.id.length+g.ask):g.mode==='buy'&&how==='cold'?pickOf(cool(g),s.id.length+g.ask):g.mode==='buy'?pickOf(['“'+tag(g.ask)+', and I am not making anything on it.”','“'+tag(g.ask)+'. I said it before I had looked at you properly.”','“For you? '+tag(g.ask)+'. For anybody.”'],s.id.length+g.ask):pickOf(['“I can give '+tag(g.ask)+'. I have a full shelf.”','“'+tag(g.ask)+'. Do not look like that.”'],s.id.length+g.ask);
/** What the seller says to an argument. */
export function answer(s,g,r){
  if(!r)return s.no;if(r.how==='gone')return '“Go, then. The market is large.”';
  if(r.how==='called')return '“Wait. Wait. '+tag(g.ask)+'.”';
  if(g.over)return '“'+tag(g.ask)+'. That is my last word, and I had fewer when you came.”';
  if(r.how==='hurt')return s.hurt;if(r.how==='no')return s.no;
  const pool={harbour:['“And who carried it, there and back? Well.”','“They say anything, there. '+tag(g.ask)+'.”'],rival:['“Is that what is asked over there. With that thing? '+tag(g.ask)+'.”','“Then we both know what it is worth. '+tag(g.ask)+'.”'],flaw:['“You have eyes. '+tag(g.ask)+'.”','“That was not there this morning. '+tag(g.ask)+'.”'],ship:['“Who told you? '+tag(g.ask)+', and be quick.”'],proof:['He looks round, to see who has heard it. “'+tag(g.ask)+'. And we do not speak of it.”'],measure:['“There is no need to walk so far. '+tag(g.ask)+'.”'],season:['“That is true, and it does not make me happy. '+tag(g.ask)+'.”'],bulk:['“All of it? Then I can sit down. '+tag(g.ask)+'.”'],late:['“My back agrees with you. '+tag(g.ask)+'.”'],regular:['“I know. I count the days. '+tag(g.ask)+'.”'],friend:['“You remembered that.” It is quiet for a moment. “'+tag(g.ask)+'.”'],quiet:['“You do not say much. '+tag(g.ask)+'.”'],plain:['“Everybody says so. '+tag(g.ask)+'.”']}[r.kind]??[s.no];
  return pickOf(pool,s.id.length+g.used.length);
}
