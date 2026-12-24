import {moonAge} from '../calendar.js';
/** How much of the moon is lit on a day of the month, which begins with the new moon; and whether it grows. */
export const moonOf=day=>{const a=moonAge(day)/29.53%1;return {lit:(1-Math.cos(a*2*Math.PI))/2,grows:a<.5}};
/** "The 12th of Metageitnion, near full moon": the day as he would say it. */
export function dayLine(d){
  const m=d.month.name;if(d.index===0)return 'New moon of '+m;if(d.index===5)return 'The old and new day of '+m;
  const [day,moon]=d.called.split(', ');return day+' of '+m+', '+moon;
}
