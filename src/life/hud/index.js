// What his life says to the screen by itself. It listens to the bus and to
// nobody else: money as coins, one line for the thread he is on, a note when
// something is understood, heard, owed or due, the horn on the wall before
// the gates close (src/life/gates/). Hunger and tiredness are told in words, never with a bar.
import {on,off} from '../../game/bus.js';
import {Notices} from './notices.js';
import {cue,count,matter} from './cues.js';
import {pages,lastTime} from './pages.js';
import {goods} from '../goods.js';
import {say,coins} from '../money.js';
import {skills} from '../name.js';
import {date,sayDate} from '../calendar.js';
import {marks} from './marks.js';
import {open} from '../screen.js';
import {may,stays,survey,screen} from './priority.js';
import {dayPage} from '../home/night.js';
export const BREAK=8*3600*1000;
let notes=null,ears=[],t=0,since=null,last='',lastAt=-99;

const says={
  coin:d=>({kind:'coin',key:'coin',by:d.by,why:d.why,weight:2}),
  noted:d=>d.first&&d.title?{kind:'note',small:'Understood',text:d.title}:null,
  lesson:d=>({kind:'note',key:'lesson:'+d.id,small:'Learned',text:d.title,weight:2}),
  news:d=>({kind:'note',key:'news:'+d.id,small:d.from?'Heard from '+d.from:'Heard',text:d.text}),
  tip:d=>d.text?{kind:'note',key:'tip:'+d.id,small:'Told',text:d.text}:null,
  gift:d=>d.text?{kind:'note',key:'gift',small:'His to keep',text:d.text,weight:2}:null,
  debt:(d,life)=>{const x=life.s.debts.find(x=>x.id===d.id);return x?{kind:'note',key:'debt:'+d.id,small:'Owed',text:say(x.obols)+' to '+x.to+', by '+sayDate(x.due)+'.',weight:3}:null},
  paid:()=>({kind:'note',small:'Paid back',text:'He owes nothing there now.'}),
  gate:d=>d.text?{kind:'note',key:'gate',small:d.small,text:d.text,cue:'none',weight:3,danger:true}:null,
  name:(d,life)=>d.rank!=null&&d.up?{kind:'note',key:'name',small:'His name in the city',text:life.name.now.name+'.',weight:2}:null,
  skill:(d,life)=>({kind:'note',key:'skill:'+d.id,small:'His hands know more',text:skills[d.id]?.name??d.id}),
};

export const plugin={
  id:'hud',pages,
  fresh:()=>({seen:0,told:{}}),
  clean:raw=>({seen:Number.isFinite(raw?.seen)?raw.seen:0,told:raw?.told&&typeof raw.told==='object'&&!Array.isArray(raw.told)?Object.fromEntries(Object.entries(raw.told).filter(([k,v])=>k.length<40&&Number.isFinite(v))):{}}),
  start(life){
    this.stop();const host=life.host,xp=host.xp;t=0;since=null;
    if(typeof document!=='undefined'&&!document.querySelector('link[data-hud]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./hud.css',import.meta.url).href;l.dataset.hud='';document.head.append(l)}
    // priority.js knows what may be said now. The thread he is on is told even while he runs after somebody.
    const quiet=n=>{if(life.busy)return true;if(!xp)return false;const on=survey(xp),kind=n?.danger||n?.kind==='thread'&&on.chase?'danger':'note';return n&&notes?.queue.now===n?!stays(kind,on):!may(kind,on)};
    notes=new Notices(host,quiet);
    const hear=(name,f)=>{on(name,f);ears.push([name,f])};
    for(const [k,f] of Object.entries(says))hear('life:'+k,d=>{
      const n=f(d,life);if(!n)return;
      // Coins are heard when they are paid, even if the picture has to wait.
      if(k==='coin'&&d.by&&quiet()){count(host.audio,coins(Math.abs(d.by)));n.heard=true}
      notes?.push(n);
    });
    hear('thread',d=>{if(d.id===last&&t-lastAt<25)return;last=d.id;lastAt=t;notes?.push({kind:'thread',key:'thread',small:d.title,text:d.task,weight:4})});
    // What is said gives names to the map.
    for(const k of ['thread','life:news','life:tip'])hear(k,d=>xp?.map?.hearOf?.([d.text,d.task,host.quests?.tracked&&host.quests.step(host.quests.tracked)?.where].join(' ')));
    hear('life:goods',d=>{if(d.id)cue(host.audio,matter(d.id,goods[d.id]?.kind))});
    hear('life:moved',d=>{if(d.id)cue(host.audio,matter(d.id,goods[d.id]?.kind))});
    hear('life:open',()=>cue(host.audio,'cloth'));
    // A morning that had to wait is over when the next one comes.
    hear('life:day',d=>{since=d.report?.length&&!d.quiet&&!d.report.told?{report:d.report,slot:d.slot,at:t}:null});
  },
  stop(){for(const [n,f] of ears)off(n,f);ears=[];notes?.gone();notes=null},
  update(dt,life){t+=dt;notes?.update(dt)},
  notice(p,life){
    const me=life.mine('hud'),told=me.told??={};me.seen=Date.now();if(!life.open)return;
    const slot=life.s.slot,once=(k,n)=>{if(told[k]===slot)return false;told[k]=slot;if(n)notes?.push(n);return true};
    // The night's reckoning, in the morning, when nothing else is going on.
    if(since&&!life.busy&&life.host.story&&t-since.at>.4&&(!life.host.xp||!survey(life.host.xp).whole&&!screen.line)){const r=since;since=null;if(!r.report.told)morning(life,r.report);return}
    if(life.pressure==='off')return;
    const h=p.hour;
    if(life.s.fed<.5&&h>9&&h<20)once('hungry',{kind:'body',text:life.s.fed<.2?'He had not eaten. His hands were slower than he was.':'There had not been enough to eat, and he could think of little else.',cue:'none'});
    if((h>21.6||h<3.4)&&life.pressure==='full')once('tired',{kind:'body',text:'His legs were heavy. It was time to lie down somewhere.',cue:'none'});
    for(const d of life.s.debts)if(d.due===slot&&h>7)once('due:'+d.id,{kind:'note',small:'The old and new day',text:say(d.obols)+' to '+d.to+', today.',weight:3,danger:true});
  },
  /** For his map (ui/atlas.js). */
  marks:(life,memory)=>marks(life,{knows:(x,z)=>memory?.knows(x,z)??true}),
  /** How long it is since he was last here, in milliseconds. */
  away(life){const s=life.mine('hud').seen;return s?Date.now()-s:0},
  lastTime,
};
/** The morning of a day that began while he was up: the same page as after a night's sleep (home/night.js). */
export function morning(life,report){
  report.told=true;const d=date(life.s.slot);
  return open(life,{title:'Morning',small:d.month.name+', near '+d.month.near,kind:'morning',body:dayPage(life,d,report),first:()=>life.screen?.el.querySelector('.night-up')});
}
export {book} from './pages.js';
