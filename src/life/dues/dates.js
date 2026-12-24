// The next date that matters, for the page Now, for the morning and for the
// evening: a day the story waits for, something he owes, or the next feast.
// Only what people in the street could know beforehand is said beforehand:
// nobody announces a fire, or the end of a war.
import {date,slot as slotOf,sayDate,PER} from '../calendar.js';
import {say} from '../money.js';
import {feasts} from '../home/night.js';
const nth=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
/** "the 24th", or "the 1st of Gamelion" when it is not this month. */
export const theDay=(s,now)=>'the '+nth(date(s).day)+(Math.floor(s/PER)===Math.floor(now/PER)?'':' of '+date(s).month.name);
// {d}: the day. What is expected, said before it happens.
export const expected={
  'b2-wall':'By {d} the storms will be here, says Myrto. She has an ankle for it.',
  'b2-fire':'On {d} Myrto wants to light the kiln again.',
  'b2-claim':'On {d} the man in the clean cloak is coming back, say the neighbours. He is asking for a name.',
  'b2-bench':'On {d} the Plataians meet, by the fresh cheese.',
  'b2-table':'On {d} he has to sit down with Timokles before the arbitrator.',
  'b2-court':'On {d} two hundred and one men will hear his case.',
  'b2-temple':'By {d} there should be wood in the house. The nights are at their longest.',
  'b3-money':'On {d}, the old and new day, everybody pays what he owes, or explains.',
  'b3-boy':'On {d} Euthias wants to count his chorus.','b3-cloth':'On {d} Euthias wants to count his chorus.',
  'b3-steps':'On {d} the oars practise in the street.',
  'b3-lenaia':'On {d} it is the Lenaia, and the oars go on.',
  'b3-jugs':'On {d} the new wine is opened, and everybody brings his own jug.',
  'b3-door':'By {d} the sea will be open again, says Phanias.',
  'g-ship':'On {d} the round ships will be back at Piraeus.',
  'g-short':'On {d} the first new grain is measured on the quay.',
  'g-bench':'On {d} they man the fleet at Zea.',
  'g-rumour':'On {d} it is the Kronia, and the whole Agora will be standing about talking.',
  'g-mole':'By {d} his ship ought to be back.',
  'g-paralos':'On {d} he has to be at the harbour, and home before they shut the gate.',
  'g-home':'By {d} there will be ships in from the islands, with Athenians on them.',
  'w-store':'On {d} the big jar has to be divided, says Myrto.',
  'w-watch':'On {d} it is his street’s turn on the wall.',
  'w-word':'On {d} the barber from Piraeus puts up his stool by the altar.',
  'w-boat':'On {d} there is no moon, and somebody in the street is mending a boat.',
  'w-frogs':'On {d} it would be the Lenaia. Mikon has not forgotten.',
  'w-peace':'By {d} Theramenes will be back from Sparta, they say.',
  'w-walls':'On {d} the walls are to come down.',
  'w-meet':'On {d} the neighbours meet in the street.',
};
const dayOf=q=>Array.isArray(q.when.day)?slotOf(...q.when.day):q.when.day;
/** {slot,text,kind} of what comes next. There is always something. all: also what the page Now says elsewhere. */
export function nextDate(life,all=true){
  const now=life.s.slot,Q=life.host.quests,list=[],add=(s,kind,text)=>{if(s>now)list.push({slot:s,kind,text:text.replace('{d}',theDay(s,now))})};
  for(const q of Q?.list??[])if(expected[q.id]&&q.when?.day&&!Q.done(q.id)&&life.host.state.step?.[q.id]===undefined&&(q.needs??[]).every(id=>Q.done(id)))add(dayOf(q),'story',expected[q.id]);
  for(const d of life.s.debts)if(all||d.id!=='plot')add(d.due,'debt','On {d} '+d.to+' gets '+say(d.obols)+'.');
  const own=all&&life.byId?.get('dues')?.date?.(life);if(own)add(own.slot,'due',own.text);
  // A feast is named when nobody waits for him within the month.
  if(!list.some(x=>x.slot<=now+PER))for(let s=now+1;s<now+72;s++){const d=date(s),p=date(s-1),f=feasts.find(([m,from,to])=>m===d.month.name&&from>(p.month===d.month?p.day:0)&&from<=d.day);if(f){add(s,'feast',f[1]===d.day||f[1]<=d.day&&f[2]>=d.day?'On {d} it is '+f[3]+': '+f[4]+'.':'Before {d} it is '+f[3]+': '+f[4]+'.');break}}
  return list.sort((a,b)=>a.slot-b.slot)[0]??{slot:now+1,kind:'day',text:'The next day he sees is '+sayDate(now+1)+'.'};
}
