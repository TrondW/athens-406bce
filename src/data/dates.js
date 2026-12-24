// When a thing stood. Years before our era are negative; `built` is the
// earliest and the latest year in which it can have been finished, `until` the
// last year it stood in this form.
export const YEAR=-406;
/** 'yes', 'perhaps' (the dates allow it but do not prove it) or 'no'. */
export function stood({built,until=Infinity},year=YEAR){
  if(!built)return 'yes';
  if(built[0]>year||until<year)return 'no';
  return built[1]<=year?'yes':'perhaps';
}
