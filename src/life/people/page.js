// "People" in the journal: who, where, what they said, what he owes them and
// they owe him. Nothing is counted; how somebody stands to him is a sentence.
import {neighbours,byId,quarters} from './neighbours.js';
import {deedOf,telling,plainly} from './deeds.js';
import {say} from '../money.js';
const how={cold:'Isn’t talking to me at the moment.',new:'Says good day.',known:'Knows my name.',liked:'Moves up on the bench for me.',great:'Tells people we’re friends.'};
export function entry(n,life,own,standing){
  const me=own.nb[n.id],m=n.matter,q=n.quest&&life.host.quests?.byId?.get(n.quest),out=[];
  if(m){
    if(me.m==='done')out.push(['',m.got]);else if(me.m==='lent')out.push(['Owes me',say(m.lend.back)+'. '+m.note]);
    else if(me.m==='yes')out.push(['I said that I would',m.note]);else if(me.m==='said')out.push(['I have an answer for '+(n.look.sex==='women'?'her':'him'),m.note]);else if(me.m==='no')out.push(['',m.note]);
  }else if(q&&life.host.quests.done(q.id))out.push(['',q.steps.at(-1).note]);
  for(const d of life.s.debts)if(d.id==='p-'+n.id||d.to===n.name)out.push(['I owe',say(d.obols)+', by the old and new day']);
  for(const f of (own.know[n.id]??[]).filter(f=>f.said)){const d=deedOf.get(f.d);if(d)out.push(['Heard about me','Lykos '+telling(d,f.v)+'.'+(plainly(f.v)?'':' It was not like that.')+(f.asked&&byId.get(f.from)?' From '+byId.get(f.from).name+'.':'')])}
  return {n,how:how[standing(n.circle)]??how.new,rows:out};
}
export function make(life,own,standing){
  const {h}=life.host,met=neighbours.filter(n=>own.nb[n.id]?.met>=0||own.nb[n.id]?.m);
  if(!met.length)return [h('p.people-none',null,'Nobody yet. He could go round and say good day to people.')];
  return Object.entries(quarters).flatMap(([q,name])=>{
    const list=met.filter(n=>n.q===q);if(!list.length)return [];
    return [h('h3.people-q',null,name),h('div.people-list',null,...list.map(n=>{const e=entry(n,life,own,standing);return h('article.people-one',null,h('h4',null,n.name,h('small',null,n.trade+', '+n.from)),h('p.people-where',null,n.at[0][7][0].toUpperCase()+n.at[0][7].slice(1)+' in the morning. '+e.how),...e.rows.map(([k,t])=>h('p',null,k&&h('b',null,k+': '),t)))}))];
  });
}
