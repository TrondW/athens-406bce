// What of his own life lies on the map: his house, the shops he has dealt with
// or walked past, with their hours, the places where he can work, and the
// neighbours he knows, where they are at this time of day.
import {homeAt} from '../../world/home-site.js';
import {sellers,open} from '../market/sellers.js';
import {places} from '../trades/places.js';
import {neighbours} from '../people/neighbours.js';
const MOST=24,front=homeAt(0,1);
/** Hours as people said them: by the light and the market. */
export const from=h=>h<5.5?'before light':h<=7?'from first light':h<=9.5?'from early on':h<=12?'from when the market is full':'after noon';
export const until=h=>h<=12.5?'until noon':h<=15.5?'until after noon':h<=17.6?'until late in the day':h<=19?'until sunset':'until after dark';
export const hoursOf=([a,b])=>{const t=from(a)+' '+until(b);return t[0].toUpperCase()+t.slice(1)};
/** Where a neighbour is at this hour: {at:[x,z], line}. */
export function whereNow(n,h){const a=n.at.find(a=>h>=a[0]&&h<a[1]),b=a??n.at[0];return {at:[b[2],b[3]],line:a?'About now '+b[7]+'.':'At home until it is light. Then '+b[7]+'.'}}
export function marks(life,{knows=()=>true,at=life.host.at?.()??{x:0,z:0}}={}){
  const out=[],h=life.host.hour(),far=p=>Math.hypot(p[0]-at.x,p[1]-at.z),s=life.s.plug?.home??life.mine('home');
  if(life.flags['home:deed']||s?.stage>0)out.push({id:'home',kind:'home',name:'His house',at:front,line:s.stage>0?'Beside Myrto’s, in the potters’ lane.':'A ruin beside Myrto’s, and it is his.'});
  const own=life.mine('people'),market=life.mine('market'),people=[];
  for(const n of neighbours){
    const me=own?.nb?.[n.id];if(!(me?.met>=0))continue;
    people.push({id:'nb-'+n.id,kind:'person',name:n.name,...whereNow(n,h),met:me.met});
  }
  people.sort((a,b)=>b.met-a.met);
  const shops=[];
  for(const x of sellers){
    const dealt=market&&(market.times?.[x.id]||market.last?.[x.id]!=null||market.talk?.[x.id]);if(!dealt&&!knows(x.at[0],x.at[1]))continue;
    shops.push({id:'shop-'+x.id,kind:'seller',name:x.name+', '+x.what[0].toLowerCase()+x.what.slice(1),at:[x.at[0],x.at[1]],line:hoursOf(x.hours)+'. '+(open(x,h)?'He should be there now.':'Nobody there now.'),dealt:!!dealt,far:far(x.at)});
  }
  for(const x of places)if(knows(x.at[0],x.at[1])&&(x.until==null||life.s.slot<=x.until))shops.push({id:'work-'+x.id,kind:'seller',name:x.name+', work',at:x.at,line:x.wants+', for pay. '+hoursOf(x.hours)+'.',dealt:false,far:far(x.at)});
  shops.sort((a,b)=>b.dealt-a.dealt||a.far-b.far);
  // Both have room: half for the shops, and what is left for whoever is known.
  const n=Math.max(12,MOST-out.length-people.length);out.push(...shops.slice(0,n),...people.slice(0,MOST-out.length-Math.min(n,shops.length)));
  return out;
}
