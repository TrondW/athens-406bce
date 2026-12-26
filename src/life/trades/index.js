// The trades: how he earns his bread and gets better at things.
//
// At each place somebody stands who knows the work. One asks, chooses a piece,
// does it with the hands (works/), and is paid for how it came out. Each trade
// pays once in a lived day, and not more than two pay on one day; after that
// it is practice. What he makes of his own clay is his: raw pots wait on a
// board (`raw`) until a kiln is fired.
import {open} from '../screen.js';
import {say} from '../money.js';
import {goods} from '../goods.js';
import {slot,PER} from '../calendar.js';
import {between,after} from '../between.js';
import {places,byId,seen,called} from './places.js';
const names={Wheel:'wheel',Paint:'paint',Kiln:'kiln',Row:'row',Quay:'quay',Stele:'stele',Press:'press',Bowl:'bowl',Band:'band',Bread:'bread'};
export const tradeWorks=Object.fromEntries(Object.entries(names).map(([k,f])=>[k,()=>import(`./works/${f}.js`).then(m=>m.default)]));
export const PAID=2,OWN=2; // pieces a day that bring money, and that he may make for himself
// The look of the pages here and of every work; asked for once.
export const look=()=>{const d=globalThis.document;if(!d?.head||d.querySelector('link[data-trades]'))return;const l=Object.assign(d.createElement('link'),{rel:'stylesheet',href:new URL('./trades.css',import.meta.url).href});l.dataset.trades='';d.head.append(l)};
const whole=(v,a,b,d=a)=>Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d;
const level=(life,p)=>life.skill.level(p.skill);
export const season=(p,life)=>(!p.months||p.months.includes(Math.floor(life.s.slot%72/PER)))&&!(p.until&&life.s.slot>=slot(...p.until));
const hour=(p,h)=>h>=p.hours[0]&&h<p.hours[1]||h+24>=p.hours[0]&&h+24<p.hours[1];
export const isOpen=(p,life)=>season(p,life)&&hour(p,life.host.hour());
/** Obols for a piece: what the hands are worth, and how it came out. Never nothing. */
export const pay=(p,l,score)=>Math.max(1,Math.round(p.pay[l]*(.4+.7*score)));
const today=(m,life)=>{if(m.day.slot!==life.s.slot)m.day={slot:life.s.slot,paid:[],own:[],tried:0};return m.day};
const rec=(m,id)=>m.did[id]??={n:0,good:0,best:0};

export const trades={
  id:'trades',
  fresh:()=>({did:{},day:{slot:-1,paid:[],own:[],tried:0},raw:{cup:0,flask:0,jar:0,painted:0},pieces:[],marked:-99,quality:{cup:0,flask:0,jar:0,painted:0}}),
  clean(raw){
    const f=trades.fresh();if(!raw||typeof raw!=='object')return f;
    for(const p of places){const r=raw.did?.[p.id];if(r&&typeof r==='object')f.did[p.id]={n:whole(r.n,0,9999),good:whole(r.good,0,9999),best:Math.max(0,Math.min(1,+r.best||0))}}
    if(raw.day&&typeof raw.day==='object')f.day={slot:whole(raw.day.slot,-1,9999,-1),paid:list(raw.day.paid).filter(x=>byId.has(x)),own:list(raw.day.own).filter(x=>byId.has(x)),tried:whole(raw.day.tried,0,99)};
    for(const k of Object.keys(f.raw)){f.raw[k]=whole(raw.raw?.[k],0,40);f.quality[k]=Math.max(0,Math.min(1,+raw.quality?.[k]||0))}
    f.pieces=list(raw.pieces).filter(x=>x&&called[x.kind]).slice(-24).map((x,i)=>({kind:x.kind,at:whole(x.at,0,9999),due:whole(x.due,0,9999),where:seen.some(s=>s.id===x.where)?x.where:null,met:!!x.met}));f.marked=whole(raw.marked,-99,9999,-99);
    return f;
  },
  wants:{
    // the place is at work in this season; how often he has done it decently
    trade:(id,life)=>season(byId.get(id),life),worked:(o,life)=>Object.entries(o).every(([id,n])=>(life.mine('trades').did[id]?.good??0)>=n),
  },
  jobs:places.filter(p=>p.job).map(p=>({...p.job,who:p.name,work:p.work,skill:p.skill,circle:p.circle,want:{flag:{['vouch:'+p.id]:true},trade:p.id}})),

  offers(see,life){
    if(!life.open)return;look();const m=life.mine('trades');
    for(const p of places)if(isOpen(p,life))see(p.at,3.2,()=>({id:'trade:'+p.id,text:p.wants,name:'with '+p.name,act:()=>trades.page(life,p)}));
    for(const x of m.pieces)if(x.where&&!x.met){const s=seen.find(s=>s.id===x.where);see(s.at,3.4,()=>({id:'mark:'+x.where,text:'Look',name:'at '+called[x.kind],act:()=>{x.met=true;life.name.add('potters',2,'A piece of his was recognised.');life.host.card([{text:s.text.replace('{n}',called[x.kind])}]);life.host.save?.()}}))}
  },
  dawn(life,report){
    const m=life.mine('trades');
    for(const x of m.pieces)if(!x.where&&life.s.slot>=x.due){const busy=new Set(m.pieces.filter(y=>y.where&&!y.met).map(y=>y.where)),met=m.pieces.map(y=>y.where),s=seen.filter(s=>s.kinds.includes(x.kind)&&!busy.has(s.id)).sort((a,b)=>met.filter(w=>w===a.id).length-met.filter(w=>w===b.id).length)[0];
      if(s){x.where=s.id;life.hear({id:'mark:'+x.at+':'+x.kind,text:s.news,until:life.s.slot+18});break}}
    const j=byId.get(life.s.job);if(j&&!season(j,life)){life.s.job=null;report.push({kind:'work',text:j.lines.gone??'There’s no more work with '+j.name+' until next season.'})}
  },

  // ---- the page at the workplace ----
  page(life,p){
    look();const h=life.host.h,m=life.mine('trades'),d=today(m,life),r=rec(m,p.id),l=level(life,p),paid=d.paid.includes(p.id),full=d.paid.length>=PAID;
    const usual=r.good>4&&l>1?p.lines.good.concat(p.lines.usual):p.lines.usual,line=!r.n?p.lines.first:paid?p.lines.done:usual[(life.s.slot+r.n)%usual.length];
    const rows=[],row=(name,price,text,act,off=false)=>rows.push(h('button',{type:'button',disabled:off,onclick:()=>{if(!off)act()}},h('strong',null,name),h('em',null,price),h('span',null,text)));
    for(const x of p.pieces){
      if((x.level??0)>l){if((x.level??0)===l+1)row(x.name,'not yet',(p.she?'She won’t let him try that yet. She wants':'He won’t let him try that yet. He wants')+' to see a few more of the easy ones first.',()=>{},true);continue}
      row(x.name,paid||full?'practice':'up to '+say(life.paid(pay(p,l,1))),paid||!full?x.text:'He’s been paid twice today, and that’s as much as anybody will give him. He can still do it for practice.',()=>trades.do(life,p,x,{paid:!paid&&!full}));
    }
    if(p.own)trades.own(life,p,m,d,row);
    if(p.job&&life.flags['vouch:'+p.id]){const on=life.s.job===p.job.id;row(on?'He works here on the days between':'Work here on the days between',say(between(life,p.job.id).wage)+' a day',on?'Press to give it up.':p.job.text+' The best piece of the day sets the pay.',()=>{life.s.job=on?null:p.job.id;life.host.save?.();trades.page(life,p)})}
    open(life,{title:p.trade,small:p.name,kind:'trade',body:[h('p.trade-say',null,'“'+line+'”'),h('div.trade-list',null,...rows)]});
  },
  own(life,p,m,d,row){
    const done=d.own.includes(p.id),full=d.own.length>=OWN,has=c=>Object.entries(c??{}).every(([id,n])=>life.satchel.has(id,n)),cost=c=>Object.entries(c??{}).map(([id,n])=>n+' × '+goods[id].name.toLowerCase()).join(', ');
    const no=done||full;
    if(p.id==='wheel')for(const x of p.pieces)if((x.level??0)<=level(life,p))row('For himself: '+x.name.toLowerCase(),cost(p.own.cost),no?'Enough for one day.':has(p.own.cost)?(x.raw[1]>1?['','','Two','Three','Four'][x.raw[1]]+' from one lump. ':'')+p.own.text:'He hasn’t got any clay with him.',()=>trades.do(life,p,x,{own:true}),no||!has(p.own.cost));
    if(p.id==='paint')row('One of his own cups',m.raw.cup+' on the board',no?'Enough for one day.':m.raw.cup?p.own.text:'He hasn’t got any raw ones to paint.',()=>trades.do(life,p,{id:'own',name:'His own cup',opts:{all:true}},{own:true}),no||!m.raw.cup);
    if(p.id==='kiln'){const n=Object.values(m.raw).reduce((a,b)=>a+b,0);row('His own pots',cost(p.own.cost),no?'Enough for one night.':!n?'He’s got nothing on the board to fire.':has(p.own.cost)?n+(n>1?' pieces':' piece')+' on the board. '+p.own.text:'He hasn’t brought enough wood.',()=>trades.do(life,p,{id:'own',name:'His own pots',opts:{}},{own:true}),no||!n||!has(p.own.cost))}
  },
  do(life,p,x,{paid=false,own=false}={}){
    const l=level(life,p),day=today(life.mine('trades'),life);if(paid&&(day.paid.includes(p.id)||day.paid.length>=PAID)||own&&(day.own.includes(p.id)||day.own.length>=OWN))return;
    return life.work(p.work,{level:l,who:p.name,small:p.trade,...x.opts},(score,detail={})=>trades.ended(life,p,x,{paid,own,l},score,detail));
  },
  /** What came of it. */
  ended(life,p,x,{paid,own,l},score,detail){
    if(score===null)return;const m=life.mine('trades'),d=today(m,life),r=rec(m,p.id),helped=!!detail?.helped,first=!r.n;
    r.n++;if(score>=.5&&!helped)r.good++;if(!helped)r.best=Math.max(r.best,score);
    // Practice teaches too, but not all day long.
    // The second piece in the same material on one day teaches less than the first.
    const again=d.paid.concat(d.own).some(id=>byId.get(id).skill===p.skill);
    if(!helped&&(paid||own||d.tried++<2))life.skill.did(p.skill,score,(paid||own)&&!again?.8:.25);
    const best=(paid||own)&&life.made(p.id,helped?.5:score);
    // The hours go by; the light on the way home is another one.
    life.host.setHour(life.host.hour()+(p.id==='kiln'?3:1.75));
    const out=[];
    if(paid){d.paid.push(p.id);const n=life.paid(pay(p,l,helped?0:score));life.purse.earn(n,p.trade);if(score>=.5&&!helped)life.name.add(p.circle,1.5,'Good work: '+p.trade.toLowerCase(),'trade');out.push(p.name+' pays him '+say(n)+'.');
      if(p.loaf){life.satchel.add('bread',1,{force:true});out.push('And a loaf.')}if(p.kind==='oil'&&score>.8&&!helped){life.satchel.add('oil',1,{force:true});out.push('And a flask from the middle jar.')}}
    if(own){d.own.push(p.id);out.push(...trades.made(life,p,x,m,helped?.5:score,detail))}
    if(best){const t=after(life);if(t)out.push(t)}
    if(first&&p.lesson)life.learn(p.lesson);
    // Somebody speaks for him: work for the other days.
    if(p.job&&!life.flags['vouch:'+p.id]&&r.good>=2&&life.pressure!==undefined){life.flags['vouch:'+p.id]=true;out.push(vouch[p.id]??p.name+' would like him to come on the other days as well.');life.hear({id:'vouch:'+p.id,text:p.name+' has put in a word for him: '+p.job.name.toLowerCase()+'.',until:life.s.slot+12})}
    if(out.length)life.host.aside(out.join(' '),6);life.host.save?.();
    const kind=own&&p.id==='kiln'?trades.best(m,detail):own&&p.id==='paint'?null:paid&&['bowl','band','stele'].includes(p.id)?p.id:null;
    if(kind&&score>=.85&&!helped&&life.s.slot-m.marked>=6)trades.mark(life,p,kind,m);
  },
  made(life,p,x,m,score,detail){
    if(p.id==='wheel'){life.satchel.take('clay',1);const [id,n]=x.raw,k=score>.25?n:Math.max(0,n-1);m.quality[id]=mix(m.quality[id]??0,score,m.raw[id],k);m.raw[id]+=k;return [k?(k>1?k+' pieces stand':'It stands')+' on the board to dry. They still need painting, or firing.'.replace('They still need',k>1?'They still need':'It still needs'):'It fell in on itself when he cut it off.']}
    if(p.id==='paint'){if(!m.raw.cup)return [];m.raw.cup--;if(score>.3){m.quality.painted=mix(m.quality.painted??0,score,m.raw.painted,1);m.raw.painted++;return ['His cup’s on the board, painted. It only needs firing now.']}m.raw.cup++;return ['He wipes it all off with a wet rag. At least the cup’s all right.']}
    life.satchel.take('wood',3);const got=[],loss=1-(detail?.survive??1);m.last=null;let bad=loss;
    for(const id of ['painted','jar','flask','cup']){const n=m.raw[id];if(!n)continue;const out=score<.2?0:Math.max(score>.4?1:0,Math.round(n*(1-bad)));if(out){life.satchel.add(id,out,{force:true});got.push(out+' '+(out>1?plural[id]:goods[id].name.toLowerCase()));if((m.quality[id]??0)>.8)m.last??=id}m.raw[id]=0;m.quality[id]=0}
    return [got.length?'In the morning he takes out '+got.join(', ')+'.'+(loss>.2?' The rest have cracked.':''):'They’ve all cracked, every one. He carries them out to the heap.'];
  },
  best:m=>{const k=m.last;delete m.last;return k},
  /** A good one, now and then: his mark goes on it, and it goes its own way. */
  mark(life,p,kind,m){
    const h=life.host.h,go=yes=>{life.close();if(!yes)return;m.marked=life.s.slot;m.pieces.push({kind,at:life.s.slot,due:life.s.slot+4+life.s.slot%5,where:null,met:false});life.host.aside('He scratches it in underneath, very small. Λ.',4);life.host.save?.()};
    open(life,{title:'A good one',small:p.trade,kind:'trade',body:[h('p.trade-say',null,'He turns '+called[kind]+' round once more, and he can’t find a thing wrong with it. '+p.name+' sees him looking. “Go on,” says '+p.name+'. “Put your mark on it, underneath.”'),
      h('div.trade-list',null,h('button',{type:'button',onclick:()=>go(true)},h('strong',null,'Scratch in a letter'),h('span',null,'Lambda. It only takes two strokes.')),h('button',{type:'button',onclick:()=>go(false)},h('strong',null,'Leave it as it is'),h('span',null,'He’ll know it if he sees it again.')))]});
  },
};
const list=v=>Array.isArray(v)?v:[],mix=(a,b,n,k)=>n+k?(a*n+b*k)/(n+k):0;
const plural={cup:'black cups',flask:'oil flasks',jar:'water jars',painted:'painted cups'};
const vouch={wheel:'“If anybody asks,” says Menon, “you work here. All right?”',paint:'Melitta’s cleared a corner of her table for him.',kiln:'Pistias has told all the other yards that you can leave him alone with a fire.',row:'Phormis has told the clerk to put him down for the other days as well.',quay:'Hegesias has put his name down on the list. He’s even spelt it right.',stele:'There’s a second apron on the nail at Euthydikos’s.',press:'Timarete says he can come every day, if he likes.',bowl:'Dexios throws him an apron. “That was mine,” he says. “It’s only got the four holes.”',bread:'“You’ll be here tomorrow, won’t you?” says Kallisto. “And the day after? I can’t do it all by myself any more.”'};
