// At a stall with clothes. He takes a cloth by the shoulders and holds it up,
// tries it on, turns round in it, turns it over and finds what is wrong with
// it, and talks about the price as over any other counter (market/haggle.js).
// He himself is seen beside the sheet all the while (stage.js, mirror.js).
//   fitting(life,seller,{pick,back,mirror})     seller: of sellers.js or shops.js; back(mirror): opens the ordinary counter
import {say} from '../money.js';
import {row,purse} from '../market/parts.js';
import {begin,argue,walk,worth,better,score,kinds} from '../market/haggle.js';
import {answer} from '../market/stall-page.js';
import {stage} from './stage.js';
import {handsOf,prepare} from './hold.js';
import {garment} from './drawings.js';
import {byId} from './catalogue.js';
import {spotOf,railOf,promised,KEPT,askOf,says,opens,thinks,WORK,VATS,takesDye} from './shops.js';
import {canDraw} from '../../game/hero-wear.js';
import {DARN} from './state.js';
import {moment,due,tell} from './moment.js';
const SURE={attested:'What is known',inferred:'What is likely',ours:'What is ours'};
export const drawn=(h,id,q,cls='')=>{const e=h('span.cloth-pic'+(cls?'.'+cls:''),{'aria-hidden':'true'});e.innerHTML=garment(id,q);return e};
const moods=['That was the last word on it.','A look past him, at the next man.','A foot is tapping.','No hurry yet.','All the time in the world.','All the time in the world.'];

/** What a purchase gives him to think about. */
const LESSON={'t-work':'w-poor','t-fine':'w-plain','m-old':'w-cold','m-winter':'w-cold','m-chlamys':'w-drape','m-madder':'w-drape','m-white':'w-drape'};
export function fitting(life,s,{pick:first=null,back=null,mirror=null}={}){
  const h=life.host.h,W=life.wear,M=life.market,slot=life.s.slot,she=s.who.sex==='women',a=life.mine('wear');let view='rail',pick=null,g=null,line='',on=false,known=false,before=null,n=slot,late=false,page;
  M.visit(s);const day=M.day(s).no,stockNow=()=>railOf(s.id,slot,W),w=()=>byId.get(pick),place=()=>w().place;
  line=M.cold(s)?s.hurt:M.regular(s)?s.regular:s.greet[slot%s.greet.length];
  const cloth=()=>place()==='tunic'||place()==='mantle';
  const words=()=>h('p.says',null,h('b',null,s.name+' '),/[“]/.test(line)?line:'“'+line+'”');
  const price=x=>askOf(x,s,slot,{late:late&&s.deals==='late'}),can=sum=>M.canPay(s,sum),m=()=>page?.mirror;
  const show=(v,focus)=>{view=v;page.fill(...draw());const b=page.el.querySelector?.('.leaf-body');if(b&&focus!=='.known-of')b.scrollTop=0;(focus&&page.el.querySelector?.(focus)||page.el.querySelector?.('.do.main')||page.el.querySelector?.('.leaf-body button'))?.focus?.({preventScroll:true})};
  // What he holds and what he has on is told to his hands (hold.js), and they see to it. Nobody sees him: then it is on him at once.
  let hands=null;const body=o=>hands?hands.put(o):W.show(),tells=(kind,k=n++)=>says(s.id,place(),kind,k);
  const lift=()=>{if(!hands)return;m().near('all');m().front();hands.hold(pick)};
  /** His own things again. */
  const plain=()=>{const was=pick;if(W.trying){on=false;W.try(null,{late:true});body({off:was})}else{on=false;W.unready()}};
  // ---- the rail ----
  const choose=id=>{
    plain();pick=id;known=false;g=null;line=promised(w(),slot)?KEPT[id]??KEPT[s.id]??tells('hold'):tells('hold');
    if(cloth())lift();else if(hands){m().front();if(place()==='belt'){hands.belt();m().near('belt',()=>!hands.busy)}else{hands.nothing();hands.mantle(true);m().near(place())}}
    life.host.sound?.('next');show('piece')};
  const leave=()=>{plain();hands?.nothing();hands?.mantle(true);m()?.near('all');pick=null;g=null;show('rail','.peg')};
  const peg=x=>h('button.peg',{onclick:()=>choose(x.id),'aria-label':x.name+', '+(promised(x,slot)?'promised to somebody':say(price(x)))},drawn(h,x.id),h('b',null,x.name),h('span'+(promised(x,slot)||can(price(x))?'':'.far'),null,promised(x,slot)?'promised':say(price(x))));
  const rail=()=>{
    const l=stockNow(),work=works();
    return [words(),l.length?h('div.pegs',null,...l.map(peg)):h('p',null,work.length?'':'There’s nothing here today that he hasn’t already got.'),
      work.length?h('div.does.work',null,...work):null,
      back?h('div.does',null,h('button.do.back',{onclick:()=>{plain();back(page.hands())}},'The rest of the counter')):null,purse(h,life)].filter(Boolean);
  };
  // ---- one piece ----
  const tryOn=()=>{
    if(!canDraw(pick))return;const id=pick,k=m();on=true;if(W.owns(id))W.trying=null;else W.try({[place()]:id},{late:true});if(hands&&cloth())hands.hold(id);body({on:id});line=tells('try');
    if(k){k.near(cloth()?'all':place());const sees=place()==='belt',rest=hands?.rest()??Promise.resolve();if(cloth())rest.then(()=>{if(on&&pick===id&&k===m())k.glance(1.3)});else if(!sees)k.glance(1.9);
      if(place()!=='feet'&&!sees){const long=cloth()?3.2:1.7;rest.then(()=>page.later(long,()=>{if(on&&pick===id&&k===m()&&!hands?.busy)k.spin()}))}}
    life.host.sound?.('choose');show('piece')};
  const off=()=>{const id=pick;on=false;W.try(null,{late:true});line=tells('off',n);body({off:id,fold:true});m()?.near(cloth()?'all':place());m()?.front();show('piece')};
  const fault=()=>w().faults?.[(slot+s.id.length)%w().faults.length]??null,turned=()=>!!day['turned:'+pick];
  const over=v=>()=>{day['turned:'+pick]=1;if(v==='talk')line=fault()?'What is it? Is something wrong?':'You go on and look.';show(v,v==='talk'?'.argue button':null)};
  const need=sum=>can(sum)?null:h('p.soft',null,life.purse.can(sum)?'They only take silver here, and he hasn’t got enough of it.':life.purse.obols?'He has '+say(life.purse.obols)+'. That leaves '+say(sum-life.purse.obols)+'.':'His purse is empty. But he can look.');
  const piece=()=>{
    const x=w(),later=promised(x,slot),sum=price(x),wool=cloth(),wears=on?thinks[pick]:null,k=x.known;
    return [words(),h('div.piece'+(wool?'.in-hand':''),null,drawn(h,pick,{},'large'),h('div.about',null,h('h3',null,x.name),on?null:h('b.tag',{'aria-hidden':'true'},later?'promised':say(sum)),h('p.greek',{lang:'grc'},x.greek),h('p',null,wears??x.words),turned()?h('p.soft',null,fault()?'He turns it over. '+fault():'There’s nothing wrong with it.'):null)),
      later?h('p.soft',null,'It’s promised to somebody else. '+(canDraw(pick)?'But he can try it on.':'But he can look.')):h('div.sum',null,row(h,sum),h('b',null,say(sum))),later?null:need(sum),
      h('footer.leaf-foot.does',null,
        on?later?null:h('button.do.main',{onclick:()=>pay(sum),disabled:!can(sum)},'Keep '+(place()==='feet'?'them':'it')+' on, for '+say(sum)):canDraw(pick)?h('button.do.main',{onclick:tryOn},place()==='hand'?'Take it in the hand':wool?'Try it on':'Try '+(place()==='feet'?'them':'it')+' on'):null,
        on?h('button.do',{onclick:off},place()==='feet'?'Take them off':place()==='hand'?'Put it back':'Take it off'):later?null:h('button.do',{onclick:()=>pay(sum),disabled:!can(sum)},'Buy '+(place()==='feet'?'them':'it')),
        !later&&worth({fair:sum})&&!day['bargain:'+pick]&&!M.cold(s)?h('button.do',{onclick:haggle},'Talk about the price'):null),
      h('div.does.more',null,
        turned()?null:h('button.do',{onclick:over('piece')},'Turn '+(place()==='feet'?'them':'it')+' over'),
        k?h('button.do.known-of',{onclick:()=>{known=!known;show('piece','.known-of');if(known)page.el.querySelector?.('.known')?.scrollIntoView?.({block:'nearest'})},'aria-expanded':String(known)},known?'Close':SURE[k[0]]):null,
        h('button.do.back',{onclick:leave},'Back to the rail')),
      known&&k?h('p.known',null,h('b',null,SURE[k[0]]+'. '),k[1]):null,purse(h,life)].filter(Boolean);
  };
  // ---- the price ----
  const reasons=()=>{
    const out=[],month=((Math.floor(slot/6)%12)+12)%12,x=w();if(turned()&&fault())out.push(['flaw',{text:fault()}]);
    if(x.place==='mantle'&&(month<3||month>9))out.push(['season',{text:'It’s summer. Who’s going to buy a cloak off you now?'}]);else if(x.id==='m-winter'&&month>6)out.push(['season',{text:'Winter’s nearly over. Do you want to store it till next year?'}]);
    if(life.host.hour()>=s.hours[1]-1.5)out.push(['late',{}]);if(M.regular(s))out.push(['regular',{}]);if(W.on[x.place]&&s.id!=='kydon')out.push(['friend',{text:FRIEND[x.place]}]);return out;
  };
  const haggle=()=>{g=begin({fair:price(w()),seller:s,skill:life.skill.level('trade'),mode:'buy',name:life.name.of(s.place==='port'?'harbour':'market'),manner:M.manner(s)});line=opens(s,say(g.ask),M.standing(s),n++);show('talk','.argue button')};
  const talk=()=>{
    const sum=price(w()),args=reasons().filter(([k])=>!g.used.includes(k)).slice(0,4),done=g.over||g.left;
    const put=(k,x={})=>{const r=argue(g,k);line=answer(s,g,r);life.host.sound?.('next');show('talk',g.over?'.do.main':'.argue button')};
    return [words(),h('div.sum.asks',null,h('small',null,she?'She asks':'He asks'),row(h,g.ask),h('b',null,say(g.ask))),h('p.mood',null,h('span.pebbles',{role:'img','aria-label':'Patience: '+g.patience+' of '+g.most},...Array.from({length:g.most},(_,i)=>h('i'+(i<g.patience?'.on':'')))),g.left?(she?'She':'He')+' has turned to somebody else.':moods[Math.min(5,g.patience)]),
      done?null:h('div.argue',null,...args.map(([k,x])=>h('button',{onclick:()=>put(k,x)},kinds[k].say(x))),
        turned()?null:h('button',{onclick:over('talk')},'Turn it over'),g.used.includes('quiet')?null:h('button',{onclick:()=>put('quiet')},'Say nothing'),g.used.includes('plain')?null:h('button',{onclick:()=>put('plain')},'“Too much.”'),
        h('button',{onclick:()=>{const r=walk(g);line=answer(s,g,r);show('talk','.do.main')}},'Turn to go')),need(Math.min(g.ask,sum)),
      h('div.does',null,g.left?null:h('button.do.main',{onclick:()=>settle(g.ask),disabled:!can(g.ask)},'Pay '+say(g.ask)),h('button.do',{onclick:()=>settle(sum,true),disabled:!can(sum)},'The usual price, '+say(sum)),
        h('button.do.back',{onclick:()=>{day['bargain:'+pick]=1;line=M.cold(s)?s.hurt:tells('off',n);show('piece')}},'Leave it at that'))].filter(Boolean);
  };
  const settle=(sum,usual)=>{day['bargain:'+pick]=1;if(!usual){life.skill.did('trade',score(g),.9);if(better(g)){life.mine('market').won++;life.flags.haggled=true}}pay(sum)};
  // ---- it is his ----
  function pay(sum){
    const x=w(),id=pick,was=W.on[x.place];if(!can(sum)||W.owns(id)||promised(x,slot))return;if(s.place!=='port')M._paid(sum);if(!life.purse.pay(sum,x.name+' from '+s.name))return;before=was;if(page.mirror)page.mirror.sold=true;
    // What he holds before him he puts on now; what is on its way there stays on its way.
    W.trying=null;on=false;W.get(id,'from '+s.name);W.put(id,{late:true});if(hands&&cloth()&&W.on[x.place]===id&&hands.body.wardrobe.on[x.place]!==id)hands.hold(id);body({on:id});const busy=!!hands?.busy,kind=due(W,id);life.tell('bought',{id:'wear:'+id,n:1,obols:sum,from:s.id});M._known(s);life.host.sound?.('choose');life.host.save?.();
    life.learn(LESSON[id]??(sum>=90?'w-price':x.place==='feet'?'w-shoes':null));
    pick=id;line=tells('keep',slot);
    page.room?.nods(s.id);
    // The first good piece of his life here is not a line in a book of accounts.
    if(kind){tell(W,kind,id);return moment(life,page,{kind,id,seller:s,fresh:busy,after:busy?hands.rest():null,last:before==='t-sack'?sack():null,then:seen=>{hands?.nothing();if(seen)life.close();else show('kept')}})}
    m()?.near(cloth()||place()==='belt'?'all':place());m()?.glance(busy?3.4:1.4);show('kept');
    // The belt he looks at a moment longer: it is his.
    if(place()==='belt'&&hands)page.later(2.6,()=>{hands.nothing();hands.mantle(true)});
  }
  /** What becomes of what he had on, if he had anything on there. */
  const keeps=(at,old)=>'He keeps '+(at==='feet'?'them':'it')+' on.'+(!old||old==='f-bare'?'':at==='feet'?' The old ones go into the satchel.':' The old one goes into the satchel.');
  /** What becomes of the brown sack. He never throws it away, whatever one says. */
  const sack=()=>[s.name+' holds up the brown sack by one shoulder. “And this? Do you want it, or shall I use it for the floor?”','He rowed in it. He takes it back, and rolls it up.'];
  const kept=()=>{const x=w();return [words(),h('div.piece',null,drawn(h,pick,{},'large'),h('div.about',null,h('h3',null,x.name),h('p',null,thinks[pick]??x.words),...(before==='t-sack'?sack().map(t=>h('p.soft',null,t)):[h('p.soft',null,keeps(x.place,before))]))),
    h('div.does',null,h('button.do.main',{onclick:()=>life.close()},'Go on'),h('button.do',{onclick:leave},'See what else there is')),purse(h,life)]};
  // ---- the work of others ----
  const works=()=>{
    const out=[],b=(t,v,small)=>h('button.do',{onclick:()=>{line=ASK[v];m()?.near('all');show(v,'.peg')}},t);
    if(s.id==='theano'&&W.list().some(x=>canMend(x)))out.push(b('Have something mended','mend'));
    if(s.id==='hagne'){if(W.list().some(x=>canWash(x)))out.push(b('Send something to the fuller next door','wash'));if(W.list().some(x=>W.has(x.id)&&takesDye(x,W.piece(x.id))))out.push(b('Have something dyed','dye'))}
    if(s.id==='dexias'&&W.list('feet').some(x=>canMend(x)))out.push(b('Have new soles put on','sole'));return out;
  };
  const canMend=x=>W.has(x.id)&&(x.place==='feet')===(s.id==='dexias')&&['tunic','mantle','feet'].includes(x.place)&&x.id!=='f-bare'&&!x.lent&&(W.piece(x.id)?.wear??0)>=DARN,canWash=x=>W.has(x.id)&&(x.place==='mantle'||x.place==='tunic')&&W.piece(x.id).dust>=.2&&W.other(x.place,x.id)!==(x.place==='tunic'?x.id:null);
  const bring=(list,cost,go,none)=>()=>[words(),h('div.pegs',null,...list().map(x=>h('button.peg',{onclick:()=>go(x),disabled:!life.purse.can(cost),'aria-label':x.name+', '+say(cost)},drawn(h,x.id,W.piece(x.id)),h('b',null,x.name),h('span',null,W.condition(x.id)||'As it was'),h('span'+(life.purse.can(cost)?'':'.far'),null,say(cost))))),list().length?null:h('p',null,none),h('div.does',null,h('button.do.back',{onclick:()=>show('rail')},'Back')),purse(h,life)].filter(Boolean);
  const done=(text,learn)=>{line=text;if(learn)life.learn(learn);life.host.sound?.('choose');life.host.save?.();show('rail')};
  const mend=bring(()=>W.list().filter(canMend),WORK.mend,x=>{if(!life.purse.pay(WORK.mend,'A darn, by Theano'))return;const q=W.piece(x.id);W.darn(q);W.show();if(x.id==='t-sack')return done('“There.” She bites the thread off. “Who did the one at the hip? Was it dark? It looks as if she did it in the dark.”');done('“There you are.” She bites the thread off. “I’ve gone over the bit under the arm as well, while I was at it.”')},'There’s nothing to mend.');
  const sole=bring(()=>W.list('feet').filter(canMend),WORK.resole,x=>{if(!life.purse.pay(WORK.resole,'New soles, by Dexias'))return;const q=W.piece(x.id);q.wear=.08;q.mends++;W.show();done('“You come down on the outside, did you know? I’ve made them a bit thicker there. Come and see me when that’s gone.”','w-shoes')},'They’ll do for a while yet.');
  const wash=bring(()=>W.list().filter(canWash),WORK.wash,x=>{if(!W.send(x.id,'fuller'))return done('“And what are you going to go home in?”');life.purse.pay(WORK.wash,'The fuller');done('“Two days. He treads it himself, he doesn’t leave it to the boy. Don’t ask me what he treads it in.”','w-fuller')},'There’s nothing that needs washing.');
  let dyeing=null;
  const dye=()=>dyeing?[words(),h('div.pegs.vats',null,...VATS.map(v=>h('button.peg',{onclick:()=>{const id=dyeing;dyeing=null;if(!life.purse.can(WORK.dye)||!W.send(id,'hagne',{colour:v.colour}))return done('“I can’t dye it with you in it! Bring me something else.”');life.purse.pay(WORK.dye,'Hagne’s vat');done('“Two days. Don’t come tomorrow, it always looks awful on the first day.”','w-dye')},'aria-label':v.name+', '+say(WORK.dye)},drawn(h,dyeing,{...W.piece(dyeing),dust:0,colour:v.colour}),h('b',null,v.name),h('span',null,v.text),h('span',null,say(WORK.dye))))),h('div.does',null,h('button.do.back',{onclick:()=>{dyeing=null;show('dye')}},'Another piece'))]
    :bring(()=>W.list().filter(x=>W.has(x.id)&&takesDye(x,W.piece(x.id))),WORK.dye,x=>{dyeing=x.id;line='I can make it darker, I can’t make it lighter. People never believe me.';show('dye','.peg')},'“I can’t do anything with that, it’s too dark already.”')();
  const draw=()=>({rail,piece,talk,kept,mend,sole,wash,dye})[view]();
  // ----
  if(s.deals==='late')late=life.host.hour()>=s.hours[1]-2.5;
  {const a=s.at??spotOf(s.id,life.host.hour());prepare(life.host.hero,!mirror,a&&{x:a[0],z:a[1]})}
  page=stage(life,{mirror,seller:s.id,sold:[...new Set(stockNow().map(x=>x.place))],title:s.what,small:s.name+(s.place==='port'?', in Piraeus':''),body:draw(),closed(){W.trying=null;if(hands)hands.close();else W.show()}});
  hands=page.mirror?handsOf(life.host.hero)?.open(life,page.mirror)??null:null;
  page.view=()=>({view,pick,g,on,line,held:hands?.held??null});Object.assign(page,{choose,tryOn,pay,settle,haggle,leave,show});
  if(first&&stockNow().some(x=>x.id===first))choose(first);
  return page;
}
const FRIEND={tunic:'Look what I’m wearing. Be nice.',mantle:'The moths have had mine. I’ve got to have something.',feet:'Look at what I’ve been walking on.',belt:'I’ve been going about with a bit of string.',head:'I’m out in the sun all day. Be kind.',hand:'Come on, it’s a stick.'};
const ASK={mend:'What have you torn now? Give it here, inside out.',sole:'Let me see. No, the other one. Oh dear, yes.',wash:'I’ll take it next door for you. He’s a bit deaf, the fuller, he’ll only shout at you.',dye:'What would you like? The green’s a bit chancy today.'};

