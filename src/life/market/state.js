// What the market remembers of him and he of the market. Plain data in the
// save under plug.market; the rules in prices.js, coins.js and haggle.js know
// nothing of it.
import {outdoors} from '../../living/outdoors.js';
import {goods} from '../goods.js';
import {say,short} from '../money.js';
import {sellers,byId,stock,short as shortDay,measured,faultsOf,USUAL,BEST} from './sellers.js';
import {priceAt,takings,ease,lot,coming,reasons,siege} from './prices.js';
import {markup} from '../people/standing.js';
import {among,values,hash,seen,afoot,inCopper,agio} from './coins.js';
import {echoes} from '../../game/pack-market.js';
const low=id=>goods[id].name.toLowerCase();
/** Prices of less than an obol are said in halves. */
export const tag=n=>n<1?'half an obol':n%1?(n>1.5?Math.floor(n)+' and a half obols':'an obol and a half'):say(n);
export const tagShort=n=>{if(!(n%1))return short(n);const d=Math.floor(n/6),o=Math.floor(n%6);return (d?d+' dr ':'')+(o||'')+'½ ob'};
const num=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d,rec=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const counts=(o,ok=k=>goods[k],max=9999)=>Object.fromEntries(Object.entries(rec(o)).filter(([k,n])=>ok(k)&&Number.isFinite(n)&&n>0).map(([k,n])=>[k,Math.min(n,max)]));
export class Prices{
  static fresh(){return {glut:{},all:{},day:{},seen:{},times:{},last:{},talk:{},cold:{},own:[],bad:[],passed:[],down:[],owl:false,owlDue:false,won:0,tested:0,n:0,trayDay:-1,pinch:[],usual:{},heard:{},friend:0,copper:0}}
  static clean(raw){
    const r=rec(raw),s=Prices.fresh(),who=k=>byId.has(k);
    for(const p of ['city','port'])if(r.glut?.[p])s.glut[p]=counts(r.glut[p]);
    s.all=counts(r.all);s.times=counts(r.times,who);s.last=counts(r.last,who);s.talk=counts(r.talk,who,9);s.cold=counts(r.cold,who);
    for(const [k,v] of Object.entries(rec(r.day)))if(who(k))s.day[k]={got:counts(v?.got),no:counts(v?.no,()=>true)};
    for(const [k,v] of Object.entries(rec(r.seen)))if(goods[k])s.seen[k]=Object.fromEntries(Object.entries(rec(v)).filter(([w,x])=>who(w)&&Array.isArray(x)&&x.every(Number.isFinite)).map(([w,x])=>[w,x.slice(0,2)]));
    s.bad=(Array.isArray(r.bad)?r.bad:[]).filter(k=>values[k]).slice(0,20);
    s.passed=(Array.isArray(r.passed)?r.passed:[]).filter(p=>p&&who(p.who)&&Number.isFinite(p.at)).slice(-12).map(p=>({who:p.who,at:p.at,told:!!p.told,said:!!p.said,knew:!!p.knew,n:num(p.n,0,999,0)}));
    s.down=(Array.isArray(r.down)?r.down:[]).filter(d=>d&&goods[d.id]&&Number.isFinite(d.x)&&Number.isFinite(d.z)&&d.n>0).slice(-12).map(d=>({id:d.id,n:Math.floor(d.n),x:d.x,z:d.z,at:num(d.at,0,2000,0)}));
    s.pinch=(Array.isArray(r.pinch)?r.pinch:[]).filter(d=>d&&who(d.who)&&goods[d.id]).slice(-4).map(d=>({who:d.who,id:d.id,n:num(d.n,1,99,1),paid:num(d.paid,0,9999,0),at:num(d.at,0,2000,0),sure:!!d.sure}));
    for(const k of ['won','tested','n'])s[k]=Math.floor(num(r[k],0,1e6,0));s.trayDay=num(r.trayDay,-1,2000,-1);for(const [k,v] of Object.entries(rec(r.usual)))if(who(k)&&Array.isArray(v)&&byId.get(k).sells[v[0]]&&v[1]>0)s.usual[k]=[v[0],Math.min(99,Math.floor(v[1]))];
    for(const [k,v] of Object.entries(rec(r.heard)))if(Number.isFinite(v)||v===true)s.heard[k]=v;s.friend=num(r.friend,-1,2000,0);s.copper=Math.floor(num(r.copper,0,1e6,0));
    s.owl=r.owl===true;s.owlDue=r.owlDue===true;return s;
  }
  constructor(life){this.life=life}
  get mine(){return this.life.mine('market')}
  get slot(){return this.life.s.slot}
  /** Coins that he knows to be bad. They are out of the purse and lie by themselves. */
  get bad(){return Object.keys(values).flatMap(id=>Array(this.life.satchel.count(id)).fill(id))}
  /** Coppers are money in the purse like any other, and counted with it. */
  get copper(){return Math.min(this.mine.copper,this.life.purse.obols)}
  get silver(){return this.life.purse.obols-this.copper}
  /** In the city everybody has to take coppers. A man with a ship behind him does not. */
  canPay(s,sum){return s.place==='port'?this.silver>=sum:this.life.purse.can(sum)}
  _paid(sum){this.mine.copper=Math.max(0,this.copper-sum)}
  /** At the changer's. to 'copper': silver goes out and more coppers come back. Returns what he counts out. */
  change(to,n){
    const a=agio(this.slot),p=this.life.purse,m=this.mine,c=this.copper;
    if(to==='copper'){n=Math.min(n,this.silver);const got=Math.floor(n*(1+a*.85));if(!(n>0)||got<=n)return 0;p.earn(got-n,'Silver changed into copper');m.copper=c+got;return got}
    n=Math.min(n,c);const got=Math.floor(n/(1+a*1.2));if(!(got>0))return 0;p.pay(n-got,'Copper changed into silver');m.copper=c-n;return got;
  }
  sold(place='city'){return this.mine.glut[place]??={}}
  /** For everybody: what one costs in the city today. */
  price(id,place='city'){return priceAt(id,this.slot,{place,sold:this.mine.glut[place]})}
  tag(id){return tag(this.price(id))}
  // ---- one seller ----
  place(s){return s.place??'city'}
  ask(s,id){return priceAt(id,this.slot,{place:this.place(s)})*(s.dear??1)}
  /** The fair sum for n. Fish and flowers get cheaper when the day gets late. */
  cost(s,id,n=1){return Math.max(1,Math.ceil(n*this.ask(s,id)*(this.late(s,id)?.6:1)-1e-6))}
  late(s,id){return s.deals==='late'&&!!goods[id]?.keeps&&(this.life.host.hour()>=s.hours[1]-2.5||this.soaked(s))}
  /** Nobody comes out in the rain. What will not keep is let go for less, all day long. */
  soaked(s){return outdoors.rain>.25&&this.place(s)==='city'}
  /** What he gives for n of them. */
  give(s,id,n=1){const r=s.buys[id];return r&&!this.late(s,id)?takings(id,n,this.slot,{place:this.place(s),sold:this.sold(this.place(s)),ratio:Math.min(BEST,r)}):0}
  left(s,id){return Math.max(0,(stock(s,this.slot)[id]??0)-(this.mine.day[s.id]?.got[id]??0))}
  /** Never more than two loads of one thing in a day: then his chest is empty. */
  takes(s,id){return s.buys[id]?Math.max(0,lot(id)*2-(this.mine.day[s.id]?.no['in:'+id]??0)):0}
  room(id,n=1){return goods[id].home?n:this.life.satchel.fits(id,n)}
  day(s){return this.mine.day[s.id]??={got:{},no:{}}}
  /** Which of his goods has something wrong with it today, and what. */
  flaw(s,id){return faultsOf[id]&&hash('flaw',s.id,id,this.slot)<.45?faultsOf[id]:null}
  /** How he stands with this seller: 'cold', 'new', 'known', 'liked' or 'great'. */
  standing(s){const l=this.life;return l.byId?.get('people')?.standing?.(s.place==='port'?'harbour':'market',l)??'known'}
  manner(s){return markup(this.standing(s))}
  /** Whose thumb is in the measure today. Whoever does not like him has one, two days out of three. */
  thumb(s){return shortDay(s,this.slot)||this.spite(s)}
  spite(s){return this.standing(s)==='cold'&&Object.keys(s.sells).some(id=>measured.has(id))&&hash('thumb',s.id,this.slot)<.67}
  /** He has looked into the measure before he left the counter: it is made good, and nobody has to go to the officers. */
  refill(s){const m=this.mine,p=m.pinch.find(p=>p.who===s.id);if(!p)return 0;m.pinch=m.pinch.filter(x=>x!==p);const back=Math.max(1,Math.round(p.paid*.2));this.life.purse.earn(back,'What was missing in the measure');this.life.learn('m-measure');this.life.skill.did('trade',.7,.6);return back}
  cold(s){return (this.mine.cold[s.id]??0)>this.slot}
  visit(s){
    const m=this.mine;if(m.last[s.id]!==this.slot){m.last[s.id]=this.slot;m.times[s.id]=(m.times[s.id]??0)+1}
    for(const id of Object.keys(s.sells))(m.seen[id]??={})[s.id]=[this.slot,this.ask(s,id)];
    this.life.note('stall/'+s.id);
  }
  regular(s){return (this.mine.times[s.id]??0)>=4}
  /** What he says when somebody steps up. */
  hello(s){
    const p=this.mine.passed.find(p=>p.who===s.id&&p.told&&!p.said);if(p){p.said=true;return 'Somebody’s given me a false owl. Bronze, with silver on top. I’m not saying it was you. I’m just having a good look at everybody.'}
    const e=this.echo(s);if(e)return e;
    if(this.cold(s))return s.hurt;if(this.late(s,Object.keys(s.sells)[0]))return this.soaked(s)?'You’re the only one who’s come out in this. Go on, I’ll give you something off, it’s all getting wet.':'I want to get home. Tell me what you’ll give me for it, and take it with you.';
    return this.regular(s)&&(this.slot+s.id.length)%2?s.regular:s.greet[(this.slot+(this.mine.times[s.id]??0))%s.greet.length];
  }
  /** What people have heard about him, a day or two later and somewhere else. */
  echo(s){
    const f=this.life.flags,m=this.mine;
    for(const [i,e] of echoes.entries()){
      if(e.who!==s.id||(e.day!==undefined?this.slot<e.day:f[e.flag]===undefined)||e.is&&f[e.flag]!==e.is||m.heard['e'+i])continue;
      if(e.day!==undefined){m.heard['e'+i]=true;return e.text}const since=m.heard[e.flag]??=this.slot;if(this.slot-since<(e.is?1:2))continue;m.heard['e'+i]=true;return e.text;
    }
    return null;
  }
  /** Nikon pays back what was put on the cord, when two lived days have gone by. */
  friends(report){
    const m=this.mine,f=this.life.flags;if(f.mEranos!==undefined&&f.mEranosJob==='two'&&m.friend>=0){if(!m.friend)m.friend=this.slot;else if(this.slot-m.friend>=2){m.friend=-1;this.life.purse.earn(12,'From Nikon, on the cord');report.push({kind:'market',text:'Nikon was at the door with the two drachmas. He’d brought an onion, too. He said that was the interest.'});this.life.satchel.add('onions',1)}}
    for(const e of echoes)if(e.flag&&f[e.flag]!==undefined)m.heard[e.flag]??=this.slot;
  }
  buy(s,id,n,sum,why){
    n=Math.min(n,this.left(s,id),this.room(id,n));if(!(n>0)||!this.canPay(s,sum))return 0;
    if(s.place!=='port'){const c=this.copper;this.mine.copper=c;this._paid(sum)}
    if(!this.life.purse.pay(sum,why??goods[id].name+' from '+s.name))return 0;
    const short=measured.has(id)&&this.thumb(s)&&n>=1,d=this.day(s);d.got[id]=(d.got[id]??0)+n;
    (goods[id].home?this.life.stash:this.life.satchel).add(id,n,{force:true});
    if(short){const m=this.mine;m.pinch=m.pinch.filter(p=>p.who!==s.id);m.pinch.push({who:s.id,id,n,paid:sum,at:this.slot,sure:false})}
    this.life.tell('bought',{id,n,obols:sum,from:s.id});this._known(s);return n;
  }
  /** Returns {n, sum, bad}: bad is the coin among them that is not silver, and nobody has said so. */
  sell(s,id,n,sum){
    n=Math.min(n,this.life.satchel.count(id),this.takes(s,id));if(!(n>0)||!(sum>0)||!this.life.satchel.take(id,n))return null;
    const g=this.sold(this.place(s)),d=this.day(s),m=this.mine;g[id]=(g[id]??0)+n;d.no['in:'+id]=(d.no['in:'+id]??0)+n;m.all[id]=(m.all[id]??0)+n;m.n++;
    const cu=s.place==='port'?0:Math.floor(sum*inCopper(this.slot));m.copper=this.copper+cu;this.life.purse.earn(sum,goods[id].name+' to '+s.name);this.life.tell('sold',{id,n,obols:sum,to:s.id});this._known(s);
    return {n,sum,copper:cu,bad:among(sum-cu,this.slot,s.id,m.n)};
  }
  _known(s){this.life.skill.did('trade',.35,.25);const d=this.day(s);if(!d.no.name){d.no.name=1;this.life.name.add(s.place==='port'?'harbour':'market',.6,'','market')}}
  /** It lay among the others, he took it, and now somebody has told him. */
  found(id){const v=values[id];if(!v)return;const p=this.life.purse;p.pay(Math.min(v,p.obols),'A coin that was not silver');this.life.satchel.add(id,1,{force:true})}
  /** Nobody looked. It is in the purse, until somebody does. */
  slip(id){this.mine.bad.push(id)}
  /** When he pays, the other one looks. Returns the coin that comes back across the counter, or null. */
  caught(s){
    const m=this.mine,id=m.bad[0];if(!id||this.life.purse.obols<values[id])return null;m.n++;
    if(!seen(this.slot,s.id,m.n))return null;m.bad.shift();this.found(id);return id;
  }
  /** He puts a coin on the counter that he knows is bad. True if it was taken. */
  pass(s,id){
    const m=this.mine;if(!this.life.satchel.take(id,1))return false;m.n++;
    if(seen(this.slot,s.id,m.n,this.life.skill.level('trade'),true)){this.life.satchel.add(id,1,{force:true});this.life.name.add(s.place==='port'?'harbour':'market',-6,'Put a bronze coin on '+s.name+'’s counter.');m.cold[s.id]=this.slot+3;return false}
    this.life.purse.earn(values[id],'A coin that was not silver');m.passed.push({who:s.id,at:this.slot,told:false,knew:true,n:m.n});this.life.flags.passedBad=s.id;return true;
  }
  /** Is there reason to look at what is counted out? */
  doubtful(sum){return afoot(this.slot)&&sum>=6}
  /** The seller as he is today: whoever has a thumb in the measure does not want it poured. */
  temper(s){return this.thumb(s)?{...s,likes:[...s.likes,'measure'],sore:s.sore.filter(k=>k!=='measure')}:s}
  // ---- arguments: only what he knows ----
  arguments(s,id,n,mode){
    const m=this.mine,out=[],here=this.place(s),slot=this.slot,S=m.seen[id]??{},fair=this.ask(s,id);
    const known=Object.entries(S).filter(([w,[at]])=>w!==s.id&&slot-at<=8).map(([w,[at,p]])=>({s:byId.get(w),p,at}));
    const better=known.filter(k=>mode==='buy'?k.p<fair*.97:k.p>fair*1.03).sort((a,b)=>mode==='buy'?a.p-b.p:b.p-a.p);
    const far=better.find(k=>this.place(k.s)!==here),near=better.find(k=>this.place(k.s)===here);
    if(far)out.push(['harbour',{price:tag(far.p),place:here}]);if(near)out.push(['rival',{who:near.s.name,price:tag(near.p)}]);
    if(mode==='buy'){
      if(this.day(s).no['turned:'+id]&&this.flaw(s,id))out.push(['flaw',{text:this.flaw(s,id)}]);
      if(coming(slot).some(e=>(e.goods[id]??1)<1)&&this.life.s.news.some(x=>x.id.endsWith(':soon')))out.push(['ship',{}]);
      if(m.pinch.some(p=>p.who===s.id&&p.sure))out.push(['proof',{}]);else if(measured.has(id)&&this.life.s.lessons.includes('m-measure'))out.push(['measure',{}]);
      if(n>=lot(id)&&n>1)out.push(['bulk',{n}]);
      const y=reasons(id,slot,{place:here}).find(r=>r.k==='season');if(y&&y.f<=.92)out.push(['season',{text:'It’s the season. They’ve all got it.'}]);
      if(this.late(s,id)||this.life.host.hour()>=s.hours[1]-1.5)out.push(['late',{}]);
    }else{
      const y=reasons(id,slot,{place:here}).find(r=>r.k==='season');if(y&&y.f>=1.1)out.push(['season',{text:'You won’t find any more of them this year.'}]);
      if(coming(slot).some(e=>(e.goods[id]??1)>1))out.push(['ship',{}]);
    }
    if(this.regular(s))out.push(['regular',{}]);
    if((m.talk[s.id]??0)>=2)out.push(['friend',{text:friendly(s)}]);
    return out;
  }
  /** What he always talks about: one more piece of it each day. */
  chat(s,quiet=false){
    const m=this.mine,n=m.talk[s.id]??0,d=this.day(s);if(!d.no.talk){d.no.talk=1;m.talk[s.id]=Math.min(s.talk.length,n+1)}
    const line=s.talk[Math.max(0,Math.min(s.talk.length-1,(m.talk[s.id]??1)-1))];if(!quiet)this.life.host.aside(s.name+': '+line,7);return line;
  }
  show(s){this.life.host.aside(s.name+' holds it up to the light, and gives it back quickly. “Take that to Leukon, at the south end of the tables. I never saw it.”',7)}
  // ---- things on the ground ----
  put(id,n){const p=this.life.host.at();if(!this.life.satchel.take(id,n))return;this.mine.down.push({id,n,x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10,at:this.slot})}
  lift(d){const k=this.life.satchel.add(d.id,d.n);d.n-=k;if(d.n<=0)this.mine.down=this.mine.down.filter(x=>x!==d);if(!k)this.life.host.aside('There is no room for it.',3)}
  walk(){const m=this.mine;if(!m.owl&&!m.owlDue&&this.life.open&&this.life.purse.obols>=24){m.owlDue=true;this.life.host.aside('There is an owl in the purse. It is the first that is his.',5)}}
  dawn(){
    const m=this.mine;m.day={};for(const p of ['city','port'])for(const [id,n] of Object.entries(m.glut[p]??{})){const k=ease(n);if(k)m.glut[p][id]=k;else delete m.glut[p][id]}
    // The bread of the last days was paid for with what is easiest to part with.
    for(const a of this.life.s.accounts.slice(-6))if(a[0]===this.slot-1&&a[2]==='Bread')this._paid(-a[1]);m.copper=this.copper;
    m.pinch=m.pinch.filter(p=>this.slot-p.at<3);
    m.down=m.down.filter(d=>this.slot-d.at<1);
    // A bad coin wanders, and comes back as a story.
    for(const p of m.passed)if(!p.told&&this.slot-p.at>=2){p.told=true;const s=byId.get(p.who);this.life.name.add('market',-5,'A bronze owl was found in '+s.name+'’s box.');this.life.hear({id:'badcoin:'+p.at,text:s.name+' has found a bronze coin in the box, with silver on top. Now everybody’s being looked at.',until:this.slot+6})}
  }
  /** Who takes this, and where he stands. */
  buyers(id){return sellers.filter(s=>s.buys[id]).map(s=>({s,sum:this.give(s,id,1),place:this.place(s)})).sort((a,b)=>b.sum-a.sum)}
}
const topics={smikros:'“Have you heard from your brother?”',melitta:'“How’s your mother-in-law getting on with that cloth?”',sostratos:'“Has he been back, that man with the cloak?”',moschion:'“How many trees is it now?”',zopyros:'“Has your boy written?”',kittos:'“Have you got a new head on that hammer?”',hermon:'“How’s the old one doing?”',kleiso:'“Have you kept one for yourself today?”',kallisto:'“Is that the new stick?”',plangon:'“Has your dancer been in for his loaf?”',dexias:'“Is it still so quiet next door?”',chairias:'“Have you been to see the grey one?”',nannion:'“Did he come back, that old man with the pot?”',teisias:'“Did she come back for the one with the hand?”',gryllion:'“I heard you ring it for him this morning.”',tibeios:'“How’s your sister’s baby?”',hegias:'“Has the boy been in?”',rhode:'“How’s your niece?”',philon:'“Have you still got a whole one there?”',bion:'“Have you been down to see the sea yet?”',parmenon:'“Has your brother written?”',sosibia:'“Were you down there again this morning?”',kydon:'“Has he got a roof yet, that friend of yours?”',battos:'“Does it still rain like that, where you come from?”'};
const friendly=s=>(topics[s.id]??'“How’s everybody at home?”').replace(/[“”]/g,'');
export {low,USUAL,siege,afoot};
