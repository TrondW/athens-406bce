// What the days between two lived days bring. They pay for what his hands did
// on the lived day, not for the bed: the best piece of the day sets the wage
// until he is seen again. Without one he runs errands. The sums are OURS,
// between what a poor man was given (two obols) and what a skilled one earned
// (six; IG I3 474-479): see docs/life/HISTORY.md.
import {span} from './calendar.js';
import {say} from './money.js';

/** From here a piece is passable, good, fine. */
export const marks={passable:.35,good:.6,fine:.85};
export const MOST=6,ODD=1,KNOWN=2;
/** Obols a day after a piece that came out like this, from hands of this level. */
export const wage=(score,level=0)=>score<marks.passable?KNOWN:score<marks.good?3:Math.min(MOST,(score<marks.fine?4:5)+(level>=2?1:0));
/** What the days teach: a little if his hands were at it, next to nothing if not, and nothing past the beginnings. */
export const LEARNS=.2,DOZES=.05,BEGUN=20;
const words=['','one day','two days','three days','four days','five days'];

/** The piece that counts tonight. After the old and new day no days follow, so what he made then counts for the new moon as well. */
export function piece(life){
  const s=life.s,m=s.made;if(!m||!life.jobs.has(m.id))return null;
  return m.slot===s.slot||m.slot===s.slot-1&&span(m.slot)===1?m:null;
}
/** Keep the best piece of the day. True if this one is it. */
export function keep(life,id,score){
  if(!life.jobs.has(id)||!Number.isFinite(score))return false;const was=piece(life);if(was&&was.score>=score)return false;
  life.s.made={slot:life.s.slot,id,score:Math.max(0,Math.min(1,score))};return true;
}
/** What he will do until the next lived day, and for how much. The house comes first if he chose it. */
export function between(life,choice=life.s.job){
  const days=span(life.s.slot)-1,chosen=life.jobs.get(choice),ok=chosen&&life.meets(chosen.want)?chosen:null,m=piece(life);
  if(ok?.wage===0)return {job:ok,made:null,days,wage:0,sum:0};
  const job=m?life.jobs.get(m.id):ok,base=m?wage(m.score,life.skill.level(job.skill)):ok?KNOWN:ODD,day=life.paid(base);
  return {job,made:m,days,wage:day,sum:day*days};
}
const obols=n=>n+(n===1?' obol':' obols');
/** One line for the evening: which piece earns what. */
export function tonight(life){
  const b=between(life),next=life.paid(wage(marks.good,b.job?life.skill.level(b.job.skill):0));
  if(b.wage===0&&b.job)return 'He’s building for himself on the days between. Nobody pays him for that.';
  if(!b.days)return b.made?thing(b)+' counts for the days after the new moon, too.':'It’s the new moon tomorrow, so nobody’s taking anybody on.';
  if(b.made)return thing(b)+' brings him '+obols(b.wage)+' a day for the next '+words[b.days]+'.';
  return 'He hasn’t made anything today. On the days between he’ll get '+obols(b.wage)+' a day. If he made something good it’d be '+next+'.';
}
/** The same in the morning, when it has been paid. */
export function told(b){
  if(b.wage===0&&b.job)return (b.job.days??b.job.name)+', '+words[b.days]+'.';
  const head=(b.job?b.job.days??b.job.name:'Odd jobs')+', '+words[b.days]+' at '+obols(b.wage)+': '+say(b.sum)+'.';
  return head+(b.made?' That was '+(b.job.made??'his piece')[0].toLowerCase()+(b.job.made??'his piece').slice(1)+'.':' He didn’t have a piece of his own to show.');
}
/** Right after a piece, if days follow: what it has just earned him. */
export function after(life){const b=between(life,null);return b.made&&b.days?'For the days between that makes '+obols(b.wage)+' a day.':''}
const thing=b=>b.job.made??'What he made';
