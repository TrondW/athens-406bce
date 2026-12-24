// The talk through a shut gate: which ways there are for him tonight, and what
// becomes of them. No page and no city in here. Waiting is always one of them.
import {guards,his,late} from './words.js';
import {DAWN,dusk} from '../hud/gates.js';
/** The lived day on whose evening this night began. A new day begins at four. */
export const nightOf=(hour,slot)=>hour>=4&&hour<DAWN+.6?slot-1:slot;
/** Hours since the gates were shut. */
export const lateBy=(hour,slot)=>{const d=hour-dusk(nightOf(hour,slot));return d<0?d+24:d};
export const guardOf=id=>guards[id]?id:'other';
export const fresh=()=>({pass:null,free:{},caught:{},tried:{},met:{},late:[],told:{},heard:-1});
const plain=(o,f)=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.entries(o).filter(([k,v])=>k.length<60&&f(v))):{};
export function clean(raw){
  const n=v=>Number.isFinite(v),p=raw?.pass;
  return {pass:p&&n(p.night)&&typeof p.gate==='string'?{night:p.night,gate:p.gate}:null,free:plain(raw?.free,n),caught:plain(raw?.caught,n),tried:plain(raw?.tried,n),met:plain(raw?.met,n),told:plain(raw?.told,n),
    late:(Array.isArray(raw?.late)?raw.late:[]).filter(id=>late.some(l=>l.id===id)),heard:n(raw?.heard)?raw.heard:-1};
}
/** Two obols, and one more for every two hours; one more again for a man he has caught twice. Never more than six. */
export const price=(me,key,hour,slot)=>Math.min(6,2+Math.floor(lateBy(hour,slot)/2)+((me.caught[key]??0)>1?1:0));

/** Does the guard know his name well enough? */
export const trusted=(life,key)=>{const g=guards[key];return life.name.rank>=3||life.name.of(g.circle)>=45||key==='dipylon'&&!!life.flags.gatefriend};
/** A true reason, or none: bread on his arm, a dead man, somebody who waits on the other side. */
export function reason(life,barred){
  const Q=life.host.quests,g=life.s.goods;
  if((Q?.active?.()??[]).some(q=>q.id==='bier'))return 'dead';
  if((g.bread??0)>=3||(g.barley??0)>=2||(g.wheat??0)>=1||life.s.job==='bread')return 'bread';
  return barred?'errand':null;
}
/** What he can try here and now, in the order in which it is offered. The last two are always there. */
export function ways(life,gate,{hour,slot,barred=false}){
  const me=life.mine('gates'),key=guardOf(gate),night=nightOf(hour,slot),out=[];
  if(me.pass?.night===night&&me.pass.gate===gate)return ['pass'];
  if(trusted(life,key))out.push('name');
  else{
    out.push('coin');const r=reason(life,barred);
    // The same guard does not take the same reason three nights running for nothing.
    if(r&&(r!=='errand'||(me.free[key]??0)<3))out.push('reason');
    if(out.length<3&&(me.caught[key]??0)<2&&me.tried[key]!==night)out.push('ask');
  }
  out.push('wait','leave');return out;
}
const order=(list,n)=>{const out=[];const l=list.slice();while(l.length)out.push(l.splice(n%l.length,1)[0]);return out};
/** The scene for strip(). through(how), wait() and nothing() are told what came of it when the talk is over. */
export function scene(life,gate,{hour,slot,barred=false,through,wait}){
  const me=life.mine('gates'),key=guardOf(gate),g=guards[key],x=t=>['x',t],night=nightOf(hour,slot),list=ways(life,gate,{hour,slot,barred});
  let end=null;const open=how=>{end=()=>through(how);if(how!=='pass'){me.pass={night,gate};if(how==='reason'||how==='ask')me.free[key]=(me.free[key]??0)+1}};
  const met=me.met[key]??0,hello=list[0]==='pass'?g.pass:!met?g.first:(me.caught[key]??0)>1&&me.told['twice:'+key]!==night?g.twice:(me.free[key]??0)>0&&met%2?g.owes:g.again[(met+night)%g.again.length];
  if(hello===g.twice)me.told['twice:'+key]=night;
  if(list[0]==='pass'){open('pass');return {beats:[x(hello)],who:['x','lykos'],over:()=>end?.()}}
  me.met[key]=met+1;
  const tell=(say,value,then)=>({say,value,then}),n=price(me,key,hour,slot);
  function menu(left){
    const o=[];
    for(const w of left){
      if(w==='name'){const [a,b]=key==='dipylon'&&life.flags.gatefriend?g.friend:g.trust;o.push(tell(a,w,()=>{open('name');return [x(b)]}))}
      if(w==='coin'&&life.purse.can(n))o.push(tell(his.coin(n),w,()=>{if(!life.purse.pay(n,'The guard at the gate'))return [x(g.wrong),menu(left.filter(k=>k!==w))];open('coin');return [x(g.coin)]}));
      if(w==='reason'){const r=reason(life,barred);o.push(tell(his[r],w,()=>{open('reason');return [x(g.reason[r])]}))}
      if(w==='ask')o.push(tell(his.ask,w,()=>{
        const q=g.quiz[(night+met)%g.quiz.length],[ask,right,...no]=q;me.tried[key]=night;
        return [x(g.ask),x(ask),{choose:'people:quiz',options:order([right,...no],night+met).map(a=>tell(a,a===right?'right':'wrong',()=>{
          if(a===right){open('ask');life.name.add(g.circle,.6);return [x(g.right)]}
          me.caught[key]=(me.caught[key]??0)+1;return [x(g.wrong),menu(left.filter(k=>k!=='ask'))]}))}]}));
      if(w==='wait')o.push(tell(his.wait,w,()=>{end=wait;return [x(g.bye)]}));
      if(w==='leave')o.push({say:his.leave,value:'end',then:[]});
    }
    return {choose:'people:gate',options:o};
  }
  return {who:['x','lykos'],beats:[x(hello),menu(list)],over:()=>end?.()};
}
/** The two who are late as well: somebody new each time, as long as there is somebody new. */
export function company(me,night){
  let left=late.filter(l=>!me.late.includes(l.id));if(!left.length){me.late=me.late.slice(-2);left=late.filter(l=>!me.late.includes(l.id))}
  const l=left[((night*7)%left.length+left.length)%left.length];me.late.push(l.id);return l;
}
