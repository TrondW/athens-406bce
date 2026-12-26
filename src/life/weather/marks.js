// What the weather leaves behind in a day, in one line: for the page of the
// evening and for the morning. Nothing is said about it unless it was so.
import {dice,fell,kind,snow,chill} from './days.js';
import {rained,asked} from './index.js';
import {span} from '../calendar.js';
const pick=(list,s,k=20)=>list[Math.floor(dice(s,k)*list.length)];

/** The evening's sentence on the day that was, or null for one like any other. */
export function sentence(life){
  const s=life.s.slot,k=asked(life)??kind(s),wet=rained(life,5.5,20),cold=chill(s,8,k);
  if(k==='first')return 'It rained for the first time since spring, all at once, and people went out and stood in it.';
  if(wet>.5)return pick(['It poured all day.','It rained, and the whole street smelt of clay.','It rained, and half the street was standing under the same porch.'],s);
  if(snow(s)>0&&dice(s,21)<.7)return 'There was snow on Hymettos.';
  if(k==='north'&&cold>.85)return pick(['There was ice on Hagne’s dye vats this morning.','There was such a cold wind that nobody stopped to talk.'],s);
  if(/north|gale|blow|wind/.test(k))return pick(['The wind took a tile off somebody’s roof. It wasn’t his.','It was so windy that the stallholders were hanging on to their awnings.'],s);
  if(k==='mist')return 'There was such a thick mist this morning that he walked into a donkey.';
  if(k==='grey')return 'It was so dark and grey that they had lamps lit in the stoa at noon.';
  return null;
}
/** The line of the morning after: what the night and the days that passed have done. stage: how far his house stands. */
export function morning(life,{stage=0,slept=null,clay=false}={}){
  const s=life.s.slot,night=fell(s-1,20,28)+fell(s,4,6.4),home=slept==='home';
  if(night>.45){
    if(home&&stage<1)return 'It rained in the night, and the awning let it all through.';
    if(home)return pick(['It rained in the night. The roof’s only got the one leak.','It rained in the night. He lay awake for a bit and listened to it on the tiles.','It rained in the night. The jar under the gutter’s full, so nobody has to go for water.'],s,22);
    return pick(['It rained in the night, and somebody had left the washing out.','It rained in the night. You can hear it running into the cisterns.'],s,22);
  }
  if(clay&&span(s-1)>1&&/rain|shower|grey|first/.test(kind(s-1)))return 'It’s been so damp that the cups in the shed took three days to dry.';
  if(snow(s)>0&&!snow(s-1))return 'There’s snow on Parnes. Half the street’s gone up to the corner to look at it.';
  if(kind(s)==='north'&&chill(s,8)>.85&&dice(s,23)<.6)return 'There’s a north wind. The bucket in the yard had ice on it.';
  return null;
}
