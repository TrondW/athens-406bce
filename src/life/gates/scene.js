// The talk through a shut gate: which ways there are for him tonight, and what
// becomes of them. No page and no city in here. Waiting is always one of them.
import {guards,his,late} from './words.js';
import {DAWN,dusk} from '../hud/gates.js';
import {frameAt,round} from '../grain/round.js';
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
/** Three places on the ground round a point, or nothing if there is no room for three. Nobody sits in anybody else, and nobody a step higher than the others.
 *  He himself has his back to the road, where nothing grows between him and the eye; the others are across from him if it can be, beside him if not. */
export function circle([fx,fz],{out=1.3,ground=()=>0,clear=()=>true,road=()=>0,free=()=>true,open=()=>1,met=true}={}){
  const y=ground(fx,fz),all=[],sees=(x,z)=>[.5,.95,1.2].every(h=>open({x,y:ground(x,z)+h,z},{x:fx,y:y+h,z:fz})>.98); // no notice-board between him and the others
  for(const r of [out,out+.3,out+.6,out+.95])for(let i=0;i<24;i++){const a=i*Math.PI/12,x=fx+Math.sin(a)*r,z=fz+Math.cos(a)*r;
    if(free(x,z)&&clear(x,z)&&Math.abs(ground(x,z)-y)<.28&&sees(x,z))all.push({x,z,a,cost:(r-out)*.6,view:road(x,z)*.25+[1.1,2.1,3.1].reduce((n,d)=>n+(clear(x+Math.sin(a)*d,z+Math.cos(a)*d,.45)?0:.8),0)})}
  const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),turn=(p,q)=>Math.abs(Math.atan2(Math.sin(p.a-q.a),Math.cos(p.a-q.a)));
  // They see each other as well as the fire, if it can be (`met`). Asked only of those who would sit there.
  const known=new Map(),meet=(p,q)=>{if(!met)return true;const k=all.indexOf(p)*100+all.indexOf(q);if(!known.has(k))known.set(k,open({x:p.x,y:ground(p.x,p.z)+.9,z:p.z},{x:q.x,y:ground(q.x,q.z)+.9,z:q.z})>.98);return known.get(k)};
  // Two who sit across from each other are seen past each other. Under a metre is too close.
  const pair=(p,q)=>gap(p,q)<1?9:Math.max(0,2-turn(p,q))*.7;let best=null,least=8;
  for(const m of all)if(m.cost+m.view<least)for(let i=0;i<all.length;i++){const a=all[i],c=m.cost+m.view+a.cost+pair(m,a);if(c>=least)continue;for(let j=i+1;j<all.length;j++){const b=all[j],n=c+b.cost+pair(m,b)+pair(a,b);if(n<least&&meet(m,a)&&meet(m,b)&&meet(a,b)){least=n;best=[m,a,b]}}}
  if(!best)return null;const [m,a,b]=best;
  return {x:m.x,z:m.z,fx,fz,yaw:Math.atan2(m.x-fx,m.z-fz),seats:[[a.x,a.z],[b.x,b.z]]};
}
/**
 * The three of them round the fire, for game/talk.js: he and the two strangers sit on the ground where fire() in index.js found room, and
 * each is seen across the middle, from a place that is free. spot: {x,z,fx,fz,seats}. clear(x,z,r): may a lens stand there?
 * open(a,b): how much of the way from a to b is free, 0 to 1; a and b are {x,y,z}.
 */
export function hearth(spot,{clear=()=>true,open=()=>1,ground=()=>0}={}){
  const yaw=Math.atan2(spot.x-spot.fx,spot.z-spot.fz),c=Math.cos(yaw),s=Math.sin(yaw),frame=frameAt([spot.fx,spot.fz],yaw);
  const uv=(x,z)=>{x-=spot.fx;z-=spot.fz;return [x*c-z*s,x*s+z*c]},who={lykos:[spot.x,spot.z],'g-late-a':spot.seats[0],'g-late-b':spot.seats[1]};
  const seats=Object.fromEntries(Object.entries(who).map(([id,p])=>[id,[...uv(...p),0,0,'ground']])),HEAD=.82;
  const at=(u,v,h)=>{const [x,z]=frame.at(u,v);return {x,y:ground(x,z)+h,z}};
  // If the boy is with him he sits down beside him, and does not stand in the middle of it.
  {const [u,v]=seats.lykos,r=Math.hypot(u,v),a=Math.atan2(u,v),room=p=>Math.min(...Object.values(seats).map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])));
    for(const t of [.62,-.62,.8,-.8,1,-1])for(const k of [r,r+.35]){const p=[Math.sin(a+t)*k,Math.cos(a+t)*k];if(!seats.mikon&&room(p)>=.78&&clear(...frame.at(...p),.3)&&Object.values(seats).every(q=>open(at(p[0],p[1],HEAD),at(q[0],q[1],HEAD))>.98))seats.mikon=[...p,0,0,'ground']}}
  const all=Object.values(seats);
  // How near the line from the lens to what it looks at comes to somebody else's head.
  const past=(E,A,not)=>Math.min(9,...all.filter(p=>p!==not).map(p=>{const x=A[0]-E[0],z=A[1]-E[1],t=Math.max(0,Math.min(1,((p[0]-E[0])*x+(p[1]-E[1])*z)/(x*x+z*z)));return Math.hypot(E[0]+x*t-p[0],E[1]+z*t-p[1])}));
  const pick=(A,h,to,list,not,room)=>{let best=null,most=-1;for(const [a,r,cost,,up=h] of list){
    const E=[A[0]+Math.sin(a)*r,A[1]+Math.cos(a)*r];if(!clear(...frame.at(...E),.22)||all.some(p=>Math.hypot(p[0]-E[0],p[1]-E[1])<.75)||past(E,A,not)<room)continue;
    // Nobody's head and shoulders right before the picture of all of them.
    const by=not?0:Math.max(0,1.3-Math.min(...all.map(p=>Math.hypot(p[0]-E[0],p[1]-E[1]))))*.6;
    const free=Math.min(open(at(...A,to),at(...E,up)),open(at(...A,to+.22),at(...E,up+.12)))-cost-by;if(free>most){most=free;best=[E,r,up]}}return most>.55?best:null};
  const faces={};
  for(const [id,p] of Object.entries(seats)){
    const front=Math.atan2(-p[0],-p[1]),list=[];for(const t of [.35,-.35,.6,-.6,.1,.85,-.85])for(const r of [2.5,2.1,2.9,1.7])list.push([front+t,r,Math.abs(Math.abs(t)-.35)*.3+Math.abs(r-2.5)*.12]);
    const f=pick(p,HEAD+.12,HEAD,list,p,.46)??pick(p,HEAD+.12,HEAD,list,p,.34);if(f)faces[id]=[...f[0],.10,+Math.max(20,Math.min(36,2*Math.atan(.50/f[1])*180/Math.PI)).toFixed(1)];
  }
  // All of them, from behind his shoulder: the road lies there, and nothing grows on it. If a notice-board hides one of them from there, from higher up or from another side.
  const list=[],sees=(E,h)=>all.filter(p=>open(at(p[0],p[1],HEAD),at(...E,h))>.98).length;
  for(let k=2;k<=17;k++)for(const t of [k*.155,-k*.155])for(const r of [4.2,3.6,3,2.4]){const E=[Math.sin(t)*r,Math.cos(t)*r];
    if(clear(...frame.at(...E),.22))for(const h of [1.75,2.5])list.push([t,r,Math.abs(Math.abs(t)-.62)*.2+Math.abs(r-4.2)*.10+(h>2?.08:0),sees(E,h),h])}
  let w=null;for(let n=all.length;n>=0&&!w;n--)w=pick([0,0],1.75,.6,list.filter(l=>l[3]===n),null,.30);w??=[[Math.sin(.62)*2.4,Math.cos(.62)*2.4],2.4,1.75];
  return round({frame,seats,faces,wide:{wide:[...w[0],w[2],0,-.05,.52,+Math.min(56,2*Math.atan(1.42/w[1])*180/Math.PI).toFixed(1)]},alias:{two:'wide',over:'wide'}});
}
