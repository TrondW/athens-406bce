// Books Four and Five in the city: what stands behind the grain road missions besides
// their words. Two things, and neither costs anything until it is needed: the
// night on the road between the Long Walls, and the day the walls come down.
import {remember} from './ending.js';
import {place} from './gap.js';
const QUEST='g-paralos';
const step=life=>{const q=life.host.quests?.byId?.get(QUEST);return q&&life.host.state?.step?.[QUEST]!==undefined?life.host.quests.step(q)?.id:null};
let night=null,asked=false,met=-1;
const end=()=>{night?.end();night=null;asked=false};
let breach=null,digging=false;const [bx,bz]=place(105,0);
const close=()=>{breach?.end();breach=null;digging=false};
/** Whether the wall is being taken down just now, and he is near enough to see it. */
const falling=(p,life)=>{const Q=life.host.quests,q=Q?.byId?.get('w-walls');return !!q&&life.host.state?.step?.[q.id]!==undefined&&!Q.done(q.id)&&Math.hypot(p.x-bx,p.z-bz)<(breach?480:380)};
export const grain={
  id:'grain',step,
  notice(p,life){
    const m=life.host.state?.step?.['w-meet'];if(m===undefined)met=-1;else if(m!==met){met=m;remember(life)}
    const down=falling(p,life);if(!down){if(breach||digging)close()}else if(!breach&&!digging&&life.host.engine){digging=true;import('./breach.js').then(b=>{if(digging&&life.on)breach=new b.Breach(life)}).catch(e=>console.warn('[grain] the breach',e))}
    const id=step(life);
    if(!id||id==='evening'){if(night)end();return}
    // The city's own voices have nothing to say on this night.
    // Nor does his body ask for a bed.
    if(life.mine){const m=life.mine('hud');(m.told??={}).tired=life.s.slot}
    const v=life.host.xp?.street;if(v)v.rest=Math.max(v.rest,v.now()+6);
    if(!night&&!asked&&life.host.engine){asked=true;import('./night.js').then(m=>{if(life.on&&step(life))night=new m.Night(life)}).catch(e=>console.warn('[grain] the night',e))}
    night?.notice(p,id);
  },
  update(dt,life){night?.update(dt);breach?.update(dt)},
  stop(){end();close()},
  get breach(){return breach},
};
export const works=Object.fromEntries(['g-caulk','g-measure','g-haul','g-lamp','w-ration','w-chorus','w-lever'].map(k=>[k,()=>import('./works/'+k.slice(2)+'.js').then(m=>m.default)]));
