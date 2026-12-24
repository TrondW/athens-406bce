// The quest engine. Quests are plain data; this file knows nothing about the
// city, the page or the story. It holds one state object (see save.js), is
// told what the player did, and says what changed.
//
// quest: {id, act, title, needs:[quest ids], steps:[step…]}
// step:  {do, task, …}
//   go      {at:[x,z], r}            stand there
//   talk    {scene}                  hear a conversation to its end
//   find    {thing, at}              look closely at something
//   carry   {item, at, thing}        bring an item and leave it there
//   choose  {key, options:[…]}       decide; the answer is kept as a flag
//   wait    {hour, span}             be there at that hour (span hours long)
//   catch   {who, at, r}             come within reach of somebody running
//   stay    {at, r, seconds}         be there for a while
//   trail   {who, at, path}          follow somebody to where he goes
//   life    {want}                   until his life meets this: money, goods,
//                                    a roof, a day (see src/life/life.js)
//   work    {work, at, need}         do a piece of work well enough (0 to 1)
//   ride    {from, least, at}        on horseback at least so far from there,
//                                    until he turns back or gets down
// Any step may have: at, note (a journal line when done), gives, takes (item
// ids), set (flags), only ({flag:value}: skipped otherwise), hour (the light
// when it begins), reward (what life.give takes; also on the quest itself),
// lesson (an id in the pack's lessons). A quest may have when: it is not
// offered before his life meets that, and days: so many days to finish it,
// after which late (a reward, usually a loss) is given. sky on a quest or a step:
// the weather of the day it was written for (kinds in src/life/weather/days.js).
export const kinds=['go','talk','find','carry','choose','wait','catch','stay','trail','life','work','ride'];
const holds=(flags,only)=>!only||Object.entries(only).every(([k,v])=>Array.isArray(v)?v.includes(flags[k]):flags[k]===v);
export {holds};

export class Quests{
  // told(event, detail): begin, step, done — for the page and for the bus.
  // ready(quest): false holds a quest back that would be possible, until begin() is called again.
  constructor(list,state,told=()=>{},meets=()=>true,ready=()=>true){
    this.meets=meets;this.ready=ready;this.list=list;this.byId=new Map(list.map(q=>[q.id,q]));this.state=state;this.told=told;
    // A save from an older telling may name things that are gone.
    state.done=state.done.filter(id=>this.byId.has(id));
    for(const id of Object.keys(state.step))if(!this.byId.has(id))delete state.step[id];else state.step[id]=Math.min(state.step[id],this.byId.get(id).steps.length-1);
    if(!this.byId.has(state.tracked))state.tracked=null;
  }
  done(id){return this.state.done.includes(id)}
  // What has been begun stays open, whatever the day.
  open(q){return !this.done(q.id)&&(this.state.step[q.id]!==undefined||(q.needs??[]).every(id=>this.done(id))&&(!q.when||this.meets(q.when)))}
  active(){return this.list.filter(q=>this.open(q)&&this.state.step[q.id]!==undefined)}
  step(q){if(typeof q==='string')q=this.byId.get(q);return q&&this.open(q)?q.steps[this.state.step[q.id]??0]:null}
  get tracked(){const q=this.byId.get(this.state.tracked);return q&&this.open(q)?q:this.active()[0]??null}
  track(id){if(this.byId.has(id)&&this.open(this.byId.get(id))){this.state.tracked=id;this.told('track',{quest:this.byId.get(id)})}}

  // Start whatever has become possible. A side task waits to be asked for.
  begin(){
    for(const q of this.list)if(!q.side&&this.ready(q)&&this.open(q)&&this.state.step[q.id]===undefined){
      this.state.step[q.id]=0;this.told('begin',{quest:q});this._settle(q);
    }
  }
  start(id){const q=this.byId.get(id);if(!q||!this.open(q)||this.state.step[id]!==undefined)return false;this.state.step[id]=0;this.told('begin',{quest:q});this._settle(q);return true}
  // Put a side task down again. What was given for it goes back.
  drop(id){
    const q=this.byId.get(id);if(!q?.side||this.state.step[id]===undefined)return false;
    const got=q.steps.flatMap(s=>[s.gives??[]].flat());this.state.items=this.state.items.filter(i=>!got.includes(i));
    this.state.notes=this.state.notes.filter(n=>!n.startsWith(id+'/'));delete this.state.step[id];if(this.state.tracked===id)this.state.tracked=null;
    this.told('drop',{quest:q});return true;
  }
  /** Somebody waited in vain. A side task is put down; anything else goes on, and is remembered as late. */
  late(id){
    const q=this.byId.get(id);if(!q||this.state.step[id]===undefined)return false;
    this.state.flags[id+':late']=true;this.told('late',{quest:q});if(q.side)this.drop(id);return true;
  }
  _settle(q){
    // Skip the steps that this player's choices have ruled out.
    let i=this.state.step[q.id];
    while(i<q.steps.length&&!holds(this.state.flags,q.steps[i].only))i++;
    if(i>=q.steps.length)return this._finish(q);
    this.state.step[q.id]=i;this.told('step',{quest:q,step:q.steps[i],index:i});
  }
  _finish(q){
    if(this.done(q.id))return;
    this.state.done.push(q.id);delete this.state.step[q.id];
    if(this.state.tracked===q.id)this.state.tracked=null;
    this.told('done',{quest:q});this.begin();
  }
  advance(q){
    if(typeof q==='string')q=this.byId.get(q);
    const s=this.step(q);if(!s)return false;
    for(const i of [s.gives??[]].flat())if(!this.state.items.includes(i))this.state.items.push(i);
    for(const i of [s.takes??[]].flat())this.state.items=this.state.items.filter(v=>v!==i);
    Object.assign(this.state.flags,s.set);
    if(s.note&&!this.state.notes.includes(q.id+'/'+s.id))this.state.notes.push(q.id+'/'+s.id);
    this.told('did',{quest:q,step:s});
    this.state.step[q.id]++;this._settle(q);return true;
  }
  // The player did something: talked to the end of a scene, found a thing,
  // left an item, or chose. True when a step was waiting for it.
  did(kind,id,value){
    for(const q of this.active()){
      const s=this.step(q);if(s.do!==kind)continue;
      if(kind==='talk'&&s.scene!==id||kind==='find'&&s.thing!==id||['catch','trail'].includes(kind)&&s.who!==id||kind==='carry'&&(s.thing!==id||!this.state.items.includes(s.item))||kind==='work'&&(s.work!==id||!(value>=(s.need??0))))continue;
      if(kind==='choose'){if(s.key!==id||!s.options.some(o=>o.value===value))continue;this.state.flags[id]=value}
      return this.advance(q);
    }
    return false;
  }
  // Where the player stands and what time it is.
  tick({x,z,hour,dt=0,led=true}){
    for(const q of this.active()){
      const s=this.step(q);
      if(s.do==='go'&&(!s.lead||(typeof led==='function'?led(s):led))&&Math.hypot(s.at[0]-x,s.at[1]-z)<=s.r)return this.advance(q);
      if(s.do==='ride'){
        const r=this.rode?.s===s?this.rode:this.rode={s,far:0,down:0,up:false},up=typeof led==='function'?led(s):led,d=Math.hypot(s.from[0]-x,s.from[1]-z);
        if(up){r.up=true;r.down=0;r.far=Math.max(r.far,d)}else r.down+=dt;
        if(r.up&&r.far>=s.least&&(d<r.far-45||r.down>=2.5))return this.advance(q);
      }
      if(s.do==='stay'&&Math.hypot(s.at[0]-x,s.at[1]-z)<=s.r){
        if(this.stay?.s!==s)this.stay={s,t:0};
        if((this.stay.t+=dt)>=s.seconds)return this.advance(q);
      }
      if(s.do==='life'&&(!s.at||Math.hypot(s.at[0]-x,s.at[1]-z)<=(s.r??12))&&this.meets(s.want))return this.advance(q);
      if(s.do==='wait'&&((hour-s.hour+48)%24)<(s.span??3)&&(!s.at||Math.hypot(s.at[0]-x,s.at[1]-z)<=(s.r??12)))return this.advance(q);
    }
    return false;
  }
}

/** Everything wrong with a set of quests and scenes, in words. For the tests. */
export function faults(list,scenes={}){
  const out=[],ids=new Set(),flags=new Map();
  for(const q of list){
    if(ids.has(q.id))out.push('two quests named '+q.id);ids.add(q.id);
    if(!q.title||!q.steps?.length)out.push(q.id+' has no title or no steps');
    const own=new Set();
    q.steps?.forEach((s,i)=>{
      const at=q.id+' step '+i;
      if(!kinds.includes(s.do))out.push(at+' does '+s.do);
      if(!s.id||own.has(s.id))out.push(at+' needs its own id');own.add(s.id);
      if(!s.task)out.push(at+' says nothing to the player');
      if(s.do==='go'&&!(s.at&&s.r>0))out.push(at+' goes nowhere');
      if(s.do==='ride'&&!(s.at&&s.from&&s.least>0))out.push(at+' rides nowhere');
      if(s.do==='talk'&&!scenes[s.scene])out.push(at+' has no scene '+s.scene);
      if(s.do==='find'&&!(s.thing&&s.at))out.push(at+' finds nothing');
      if(s.do==='carry'&&!(s.item&&s.thing&&s.at))out.push(at+' carries nothing anywhere');
      if(s.do==='trail'&&!(s.who&&s.path?.length))out.push(at+' follows nobody');
      if(s.do==='catch'&&!s.who)out.push(at+' catches nobody');
      if(s.do==='stay'&&!(s.at&&s.r>0&&s.seconds>0))out.push(at+' stays nowhere');
      if(s.do==='choose'&&!(s.key&&s.options?.length&&s.options.every(o=>o.at&&o.prompt)))out.push(at+' offers no choice');
      if(s.do==='life'&&!(s.want&&Object.keys(s.want).length))out.push(at+' waits for nothing');
      if(s.do==='work'&&!(s.work&&s.at&&s.prompt))out.push(at+' is no work');
      if(s.do==='wait'&&!Number.isFinite(s.hour))out.push(at+' waits for no hour');
    });
  }
  for(const q of list)for(const n of q.needs??[])if(!ids.has(n))out.push(q.id+' needs '+n+', which does not exist');
  // Every quest can be reached in some order.
  const got=new Set();let more=true;
  while(more){more=false;for(const q of list)if(!got.has(q.id)&&(q.needs??[]).every(n=>got.has(n))){got.add(q.id);more=true}}
  for(const q of list)if(!got.has(q.id))out.push(q.id+' can never begin');
  return out;
}
