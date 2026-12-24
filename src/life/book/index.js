// His own book of the city: things to notice where they stand, people who have
// a reason to talk about them, and what he has understood, written down.
//   life.byId.get('book').knows(life,'parthenon')   how many things he knows there
//   life.meets({known:'parthenon/frieze'})          or {known:{parthenon:2}}
// Everything runs four times a second and only for what is within a few steps;
// the texts of a district are fetched when he comes near it.
import {areas,near,fetchArea,have,placeById,areaOf} from '../../data/learn/index.js';
import {look} from './look.js';
import {Pace} from './hands.js';
import {strip} from '../people/strip.js';
import {make as page} from './page.js';
import {Tours,fresh as freshTour,clean as cleanTour} from './tour.js';
import {askFor} from '../../data/learn/asks.js';
const FAR=85,CLOSE=60;
let here=[],folk=[],pace=null,placed=new Map(),asked=new Set(),t=0,tours=null;

export const level=life=>life.skill.level('word');
/** Lines he could not read last time, and might now. */
export const unread=(life,s)=>{const lv=life.mine('book').lv[s.key];return s.do?.kind==='read'&&lv!=null&&level(life)>lv&&s.do.lines.some(l=>(l.lv??0)>lv)};
export const book={
  id:'book',
  fresh:()=>({lv:{},met:{},ends:{},said:{},put:{},tour:freshTour()}),
  clean(raw){const f=this.fresh();for(const k in f)if(raw?.[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k]))f[k]=raw[k];f.tour=cleanTour(f.tour);return f},
  knows:(life,place)=>Object.keys(life.s.book).filter(k=>k.startsWith(place+'/')).length,
  wants:{guided:(n,life)=>life.mine('book').tour.n>=n},
  start(life){
    tours?.stop();tours=new Tours(life,book);
    here=[];folk=[];placed=new Map();asked=new Set();t=0;
    if(globalThis.document?.head&&!document.querySelector('link[data-book]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./book.css',import.meta.url).href;l.dataset.book='';document.head.append(l)}
  },
  stop(life){tours?.stop();tours=null;pace?.el.remove();pace=null;for(const id of placed.keys())life.host.cast?.remove?.(id);placed.clear();here=[]},
  update(dt){pace?.update(dt)},
  notice(p,life){
    tours?.notice(p);
    for(const id of near(p.x,p.z))if(!have(id)&&!asked.has(id)){asked.add(id);fetchArea(id).then(()=>asked.delete(id)).catch(e=>{console.warn('[book] '+id,e);setTimeout(()=>asked.delete(id),8000)})}
    here=[];folk=[];
    for(const a of areas){const d=have(a.id);if(!d)continue;
      for(const id of a.places){const pl=placeById.get(id);if(Math.hypot(pl.at[0]-p.x,pl.at[1]-p.z)>(pl.r||20)+70)continue;
        for(const s of d.places[id]??[])if(Math.abs(s.from[0]-p.x)<7&&Math.abs(s.from[1]-p.z)<7&&(!s.want||life.meets(s.want)))here.push(s)}
      for(const c of d.people??[])this._person(c,p,life)}
  },
  _person(c,p,life){
    const cast=life.host.cast;if(!cast?.place)return;const d=Math.hypot(c.at[0]-p.x,c.at[1]-p.z),[a,b]=c.hours??[7,18.5],up=p.hour>=a&&p.hour<b&&(!c.want||life.meets(c.want)),is=placed.has(c.id);
    if(!is&&up&&d<CLOSE&&d>7&&!cast.has?.(c.id)||!is&&up&&d<=7&&t===0){cast.place(c.id,{x:c.at[0],z:c.at[1],yaw:c.yaw??0,clip:c.clip??'idle',who:c.who,things:c.things??[]});placed.set(c.id,c)}
    else if(is&&(d>FAR||!up&&d>30)){cast.remove?.(c.id);placed.delete(c.id)}
    if(placed.has(c.id)&&d<9)folk.push(c);
  },
  offers(see,life){
    if(pace)return;tours?.offers(see,here);
    for(const s of here){
      const [x,z]=s.from,dx=s.see[0]-x,dz=s.see[1]-z,l=Math.hypot(dx,dz)||1,k=Math.min(1.3,l),known=!!life.s.book[s.key],more=known&&unread(life,s);
      see([x+dx/l*k,z+dz/l*k],known&&!more?1.6:(s.r??3.1),()=>({id:'book:'+s.key,text:more?'Read it again':s.ask,name:'',act:()=>this.open(life,s)}),known&&!more?-.35:0);
    }
    for(const c of folk)see(c.at,3.2,()=>({id:'book:'+c.id,text:'Talk',name:'to '+(life.mine('book').met[c.id]?c.name:c.called),act:()=>this.talk(life,c)}),.08);
  },
  /** Look closely at something. done(understood) */
  open(life,s,done=()=>{}){
    const own=life.mine('book'),known=!!life.s.book[s.key],lv=level(life),again=own.lv[s.key]!=null&&own.lv[s.key]>=0;s.at=placeById.get(s.place)?.name??'';
    const show=(o={})=>look(life,o.answered?{...s,do:null,say:o.say??s.say}:s,{level:lv,again:known&&again&&lv>=(own.lv[s.key]??0),done:({first,missed=0})=>{
      if(!first)return done(false);
      if(s.do?.kind==='read'){if(!known||unread(life,s))life.skill.did('word',.6,.5);own.lv[s.key]=missed?lv:9}
      life.note(s.key,{title:s.name});if(!known)life.skill.did('body',.4,.02);life.host.save?.();done(true);
    }});
    if(s.do?.kind==='pace'&&!known){pace=new Pace(life,s,(ok,n)=>{pace=null;if(ok)show({answered:true,say:s.say.replace('{n}',n)});else done(false)});return pace}
    return show(s.do?.kind==='pace'?{answered:true,say:s.say.replace('{n}',s.do.about)}:{});
  },
  /** A question for whoever passes, that needs something understood first. */
  ask(life,who){
    const own=life.mine('book'),a=askFor(who.kind,life.s.book,own.put,life.s.slot+(who.name?.length??0));
    return a&&{say:a.say,then:a.then,done(){own.put[a.key]=life.s.slot}};
  },
  /** Talk to somebody who cares about the place. */
  talk(life,c){
    const own=life.mine('book'),first=!own.met[c.id],said=own.said[c.id]??=[],one=c.id;
    const menu=()=>{
      const o=c.asks.filter((q,i)=>!said.includes(i)&&(!q.want||life.meets(q.want))).sort((a,b)=>!!b.want-!!a.want).slice(0,4).map(q=>({say:q.say,value:'q',then:()=>{said.push(c.asks.indexOf(q));if(q.note)life.note(q.note,{title:q.title});if(q.give)life.give(q.give,c.name);return [...q.then.map(b=>b[0]==='x'?[one,b[1]]:b),menu()]}}));
      return {choose:'people:book',options:[...o,{say:o.length?'Good day.':'That was all. Good day.',value:'end',then:[]}]};
    };
    const beats=[...(first?c.hello:[['x',said.length<c.asks.length?c.again:c.told??c.again]]).map(b=>b[0]==='x'?[one,b[1]]:b),menu()];
    if(first){own.met[c.id]=life.s.slot+1;life.name.add(c.circle??'stone',.6,'','talk')}
    life.host.cast?.look?.(c.id,'lykos');
    return strip(life,{who:[one,'lykos'],beats},{names:{[one]:c.name,lykos:'Lykos'},done:()=>{life.host.cast?.look?.(c.id,null);life.host.save?.()}});
  },
  pages:[{id:'city',name:'The city',order:40,make:life=>page(life,book)}],
  get here(){return here},get folk(){return folk},get pace(){return pace},get tours(){return tours},areaOf,
};
