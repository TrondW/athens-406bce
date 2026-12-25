// The story at any step, without a page: everybody belongs where the story puts him, and has walked two metres away
// from there. For test/signs.test.mjs and whoever wants to look at a step from outside.
import {Story} from '../../src/game/story-mode.js';
import {Quests,holds} from '../../src/game/quests.js';
import {all,stepAside} from '../../src/game/packs.js';
import {hillScenes} from '../../src/game/story-speech.js';
import {quests as main,cast} from '../../src/game/story-acts.js';
import {fresh} from '../../src/game/save.js';
import {byId as forty} from '../../src/life/people/neighbours.js';
export const scenes={...hillScenes,...all.scenes},roster=[...cast,...all.cast],quests=[...main,...all.quests],byId=new Map(quests.map(q=>[q.id,q])),P=Story.prototype;
const before=q=>{const out=new Set(),go=id=>{for(const n of byId.get(id)?.needs??[])if(!out.has(n)){out.add(n);go(n)}};go(q.id);return [...out]};
export const ways=o=>Object.entries(o??{}).reduce((a,[k,v])=>a.flatMap(f=>[v].flat().map(x=>({...f,[k]:x}))),[{}]);
/** The story at this step. Everybody has walked two metres away from where he was put. */
export function at(q,i,flags={},{gone=[],me=null,tracked=true}={}){
  const s=q.steps[i],st=fresh();st.act=q.act??5;st.done=before(q);st.step={[q.id]:i};if(tracked)st.tracked=q.id;Object.assign(st.flags,flags);
  const meets=w=>Object.entries(w).every(([k,v])=>k==='done'?[v].flat().every(d=>st.done.includes(d)):k==='not'?!meets(v):k==='flag'?holds(st.flags,v):k==='either'?v.some(meets):true);
  const spot=me??(Array.isArray(s.near)?s.near:null),p=spot?{x:spot[0],z:spot[1]}:{x:(s.at?.[0]??0)+30,z:s.at?.[1]??0};
  const G=Object.assign(Object.create(P),{on:true,state:st,quests:new Quests(quests,st),dark:false,moving:[],xp:{getHour:()=>s.comes?s.comes[0]+.1:s.hour??12,walker:{worldPos:p}},life:{meets,open:false,byId:new Map()}});
  const now=stepAside(new Map([...new Set(roster.map(c=>c.id))].map(id=>[id,P._entry.call(G,id)])),c=>c.task&&st.step[c.task]!==undefined);
  const body=new Map();for(const [id,c] of now)if(c&&!gone.includes(id))body.set(id,c.roams?[p.x+1,p.z+1]:[c.at[0]+1.6,c.at[1]-1.2]);
  // The boy goes where he goes.
  body.set('mikon',body.get('mikon')??[p.x-1,p.z+1.4]);
  // One of the forty stands where the step wants him (Bodies.wanted), and has walked as well.
  const p0=s.do==='talk'&&scenes[s.scene].who[0];if(p0&&forty.has(p0.slice(2))&&!gone.includes(p0))body.set(p0,[s.at[0]+1.6,s.at[1]-1.2]);
  // The Assembly seats its own people (story-assembly.js).
  if(p0==='neighbour'||p0==='stranger')body.set(p0,[s.at[0]+1,s.at[1]]);
  if(['catch','trail'].includes(s.do))body.set(s.who,[s.at[0]+40,s.at[1]-25]);
  G.cast={has:id=>body.has(id),head:id=>({x:body.get(id)?.[0],z:body.get(id)?.[1],y:1.6})};G.body=body;return G;
}
export {forty};
export const steps=function*(){for(const q of quests)for(let i=0;i<q.steps.length;i++){const s=q.steps[i];yield {q,i,s,id:q.id+'/'+s.id}}};
