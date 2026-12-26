// Between two acts the city is his. Nothing of the story goes on before he has
// slept, or has gone to Myrto and asked. When weeks are left out before the
// next act, they are lived all the same: work is paid, bread is eaten, the
// house grows, and one page says how long it was and what came of it.
import {date,span,slot as slotOf,PER} from '../life/calendar.js';
import {say} from '../life/money.js';

/** The day on which each act begins. The night before the hill is one night. */
export const actDay=[0,0,slotOf('Metageitnion',12),slotOf('Boedromion',12),slotOf('Pyanopsion',18),slotOf('Pyanopsion',18),slotOf('Maimakterion',12)];

// After these acts he is left alone. Act 4 ends with sleep on the night before the Assembly.
export const rests={
  1:{title:'The evening is his',task:'Have a look round, then sleep in the porch at the top of the Agora',where:'Where the great street comes in. They don’t turn people out of there till it’s light. Anywhere else where people sleep will do.',
    says:'“I know a porch,” says Mikon. “At the top of the Agora. They don’t turn you out till it’s light.”'},
  2:{title:'The day is his',task:'Do what you like. The story goes on when you sleep, or ask Myrto',where:'She is out by the kilns, in front of the Dipylon Gate.',
    ask:'Two men had been round, said Myrto. Good cloaks, clean shoes. They’d asked for him by name, and they’d said they would come back.'},
  3:{title:'The day is his',task:'Do what you like. The story goes on when you sleep, or ask Myrto',where:'She is out by the kilns, in front of the Dipylon Gate.',
    ask:'It was nearly the Apatouria, said Myrto. For three days everybody would be off with their own families, and nothing would get done.'},
  5:{title:'The evening is his',task:'Do what you like. The story goes on when you sleep, or ask Myrto',where:'She is out by the kilns, in front of the Dipylon Gate.',
    ask:'In the winter they carried out the year’s dead, said Myrto. She’d be walking behind them. He could come with her, if he liked.'},
};

const weeks=['A few days','A week','Two weeks','Three weeks','Four weeks','Five weeks','Six weeks','Seven weeks','Eight weeks'];
/** Live through the days up to this one. Returns the words for them, or null if there were none. */
export function lived(life,to){
  const s=life.s,k=to-s.slot;if(k<=0)return null;s.turn=false;
  const job=life.jobs.get(s.job),works=job&&life.meets(job.want),had=life.purse.obols;let days=0;for(let i=0;i<k;i++)days+=span(s.slot+i);
  // Nobody is let down, and no debt falls due, in weeks that he could not use himself.
  const end=Math.floor(to/PER)*PER+PER-1;for(const d of s.debts)if(d.due<to){d.due=end;d.told=false}
  for(const id of Object.keys(s.since))s.since[id]+=k;
  for(let i=0;i<k;i++)life.dawn({quiet:true});
  // Without work of his own he carries and digs for whoever asks, and that pays for the bread.
  if(!works&&life.purse.obols<had)s.obols=had;if(!works)s.fed=1;
  const d=date(s.slot),by=life.purse.obols-had,th=n=>n+(n%10===1&&n!==11?'st':'th');
  return weeks[Math.min(8,Math.round(days/7))]+' went by, and it was the '+th(d.day)+' of '+d.month.name+'. '
    +(works?(job.id==='build'?'He had built at home':'He had worked for '+(job.who??'other people'))+(by>0?', and had '+say(by)+' more than before.':by<0?', and had '+say(-by)+' less than before.':'.'):'He took whatever work there was, and it paid for his food.');
}
/** He is through with the act, and the next has not begun. For saves in which that was not written down. */
export const between=(list,state)=>!!rests[state.act]&&list.every(q=>q.act!==state.act||state.done.includes(q.id))&&!list.some(q=>q.act>state.act&&state.step[q.id]!==undefined)?state.act:0;

// ---- what E may not do ----
// An offer says of itself: skips (it lets hours pass), bed (it is a place to sleep that belongs to no errand).
/** Seconds after the last work of the hands in which no hour can be skipped: he may still be pressing for wood. */
export const SETTLE=2;
/** How far around an evening that an errand holds no other bed is offered, in metres. */
export const HELD=30;
/** The offer as it stands now, or null. evenings: the steps that hold the evening. since: seconds since the hands were at work. */
export function allowed(o,at,evenings=[],since=99){
  if(!o)return o;
  const held=evenings.some(s=>s.at&&Math.hypot(s.at[0]-at[0],s.at[1]-at[1])<HELD),no=x=>x.skips&&since<SETTLE||x.bed&&held;
  if(no(o))return null;
  if(o.more?.some(no))o.more=o.more.filter(x=>!no(x));
  return o;
}
/** Is it too light for a step that is a night? Its hour is then set, and a card says so. */
export const tooLight=(s,h)=>!!s?.dark&&h>=4.5&&h<s.hour-1;
