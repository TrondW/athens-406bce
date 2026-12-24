// Another day for the city: the sun and the moon, ground, sward, leaves, flowers
// and the snow on the mountains, all at once and only by numbers that the shaders
// already read. The story calls it behind a card or a closed eye
// (game/story-mode.js), the settings behind the veil (ui/experience.js). Without
// a date it is the late summer of the pictures.
import {green,sunOf} from '../life/calendar.js';
import {chill,snow} from '../life/weather/days.js';
import {setSeason,seasonNow} from './green-ground.js';
import {setYear,yearDay} from '../plants/year.js';
import {outdoors} from '../living/outdoors.js';

/** d: a day of calendar.js, or null. */
export function turnYear(d){
  const k=d?green(d.slot):1;
  // The chart of the sward is read again when the season has moved.
  if(Math.abs(seasonNow()-k)>.04||k===1&&seasonNow()!==1)setSeason(k);
  outdoors.day=d?yearDay(d.sky):null;outdoors.cold=d?chill(d.slot,12,'cloud'):0;
  setYear(d?.sky??null,Math.min(1,Math.max(0,(k-1)/.8)),d?snow(d.slot):0);
}
let shown=-1;
/** The whole of it. Returns false when that day stands already. */
export function showDay(engine,d){
  const key=d?.slot??-1;if(key===shown)return false;shown=key;
  engine.setDate?.(d?{...d.sky,...sunOf(d.sky)}:null);turnYear(d);return true;
}
export const dayShown=()=>shown;
