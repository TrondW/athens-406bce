// What the weather leaves behind in a day, in one line: for the page of the
// evening and for the morning. Nothing is said about it unless it was so.
import {dice,fell,kind,snow,chill} from './days.js';
import {rained,asked} from './index.js';
import {span} from '../calendar.js';
const pick=(list,s,k=20)=>list[Math.floor(dice(s,k)*list.length)];

/** The evening's sentence on the day that was, or null for one like any other. */
export function sentence(life){
  const s=life.s.slot,k=asked(life)??kind(s),wet=rained(life,5.5,20),cold=chill(s,8,k);
  if(k==='first')return 'The first rain of the year came up from the sea all at once, and people went out to stand in it.';
  if(wet>.5)return pick(['It rained as if it had been paid to.','It rained, and the whole street smelled of clay.','It rained, and everybody he met was under the same porch.'],s);
  if(snow(s)>0&&dice(s,21)<.7)return 'Hymettos had snow on it, like flour on a table.';
  if(k==='north'&&cold>.85)return pick(['There was ice on the dye vats in the morning.','The wind came down from Parnes, and nobody stood still to talk.'],s);
  if(/north|gale|blow|wind/.test(k))return pick(['The wind took a tile off somebody’s roof, not his.','The wind had the awnings, and the stallholders had the wind.'],s);
  if(k==='mist')return 'Until the market opened there was no city, only voices.';
  if(k==='grey')return 'It was grey from one end to the other, and they lit lamps at noon in the back of the stoa.';
  return null;
}
/** The line of the morning after: what the night and the days that passed have done. stage: how far his house stands. */
export function morning(life,{stage=0,slept=null,clay=false}={}){
  const s=life.s.slot,night=fell(s-1,20,28)+fell(s,4,6.4),home=slept==='home';
  if(night>.45){
    if(home&&stage<1)return 'It rained in the night. An awning is not a roof.';
    if(home)return pick(['It rained in the night. The roof let in one drop and then, when it had thought about it, another.','It rained in the night, on the tiles and not on him. He lay awake a while to hear it.','It rained in the night. The jar under the gutter is full, and nobody had to carry it.'],s,22);
    return pick(['It rained in the night. The washing on the line is back where it began.','It rained in the night. The cisterns are talking.'],s,22);
  }
  if(clay&&span(s-1)>1&&/rain|shower|grey|first/.test(kind(s-1)))return 'The damp got into the shed. Cups that dry in one day stood about for three.';
  if(snow(s)>0&&!snow(s-1))return 'There is snow on Parnes. Half the street has gone up to the corner to look.';
  if(kind(s)==='north'&&chill(s,8)>.85&&dice(s,23)<.6)return 'The wind is in the north. The pail in the yard had a skin of ice on it.';
  return null;
}
