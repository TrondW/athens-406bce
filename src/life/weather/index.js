// The weather of his days, handed to the engine (src/core/weather_system.js)
// and to whoever asks: the street, the roof, the pots in the yard. Nothing of
// it is kept in the save, because the calendar already knows it (days.js).
import {weatherAt,kind,fell,snow,chill} from './days.js';
import {outdoors} from '../../living/outdoors.js';
import {morning} from './marks.js';
import {RoofSmoke} from './smoke.js';
let smoke=null;
/** The kind of day a story that is open today was written for. */
export function asked(life){
  const Q=life.host.quests,slot=life.s.slot;
  for(const q of Q?.active?.()??[]){
    const since=slot-(life.s.since[q.id]??slot),step=Q.step(q);
    if(step?.sky&&since<=1)return step.sky;
    if(q.sky&&since===0)return q.sky;
  }
}
const mem=new WeakMap();
/** The weather now: {rain,grey,cloud,mist,wind,wet,pool,kind,cold,chill}. The street dresses by it (living/outdoors.js). */
export function now(life){
  const hour=life.host.hour(),m=mem.get(life);
  // Looked up again after a minute of the day, or when the day is another.
  if(m&&m.slot===life.s.slot&&Math.abs(hour-m.hour)<.02&&life.t-m.t<1)return m.w;
  const ask=asked(life),w=weatherAt(life.s.slot,hour,ask);w.chill=chill(life.s.slot,hour,w.kind);
  outdoors.rain=w.rain;outdoors.cold=w.chill;outdoors.wind=w.wind;mem.set(life,{slot:life.s.slot,hour,t:life.t,w});return w;
}
/** Hours of rain today between two hours, by its strength. */
export const rained=(life,from=4,to=28)=>fell(life.s.slot,from,to,asked(life));
export const weather={
  id:'weather',
  start(life){const w=life.host.xp?.weather;if(w){w.byHand=false;w.lived=()=>now(life)}
    const e=life.host.xp?.engine;if(e?.addWorld&&!smoke){smoke=new RoofSmoke(e);smoke.build()}},
  update(dt,life){if(smoke)smoke.update(life.t,now(life),life.host.hour(),1-(life.host.xp.engine._nightFactor??0))},
  stop(life){smoke?.end();smoke=null;outdoors.rain=outdoors.cold=0;outdoors.wind=1;const w=life.host.xp?.weather;if(w){w.lived=null;w.setWeather?.('clear');w.byHand=false}},
  // Weather that was chosen by hand is over with the day.
  dawn(life,report){
    const w=life.host.xp?.weather,home=life.byId?.get('home');if(w)w.byHand=false;
    const text=report&&morning(life,{stage:home?.stage?.(life)??0,slept:life.s.slept,clay:/wheel|paint|kiln/.test(life.s.job??'')});
    if(text)report.push({kind:'weather',text});
  },
};
export {kind,snow};
