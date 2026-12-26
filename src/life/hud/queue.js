// What the game has to say while he walks: one thing at a time, never into a
// conversation, and nothing that is no longer true.
const KEEP=6,AIR=.6,STALE=75;
const over=(a,b)=>!!a.danger!==!!b.danger?!!a.danger:a.weight>b.weight;
/** Long enough to read: sixty milliseconds a letter, and at least the time for its kind. */
export const reading=n=>n.seconds??Math.max({coin:2.6,thread:4.5}[n.kind]??4,(n.text?.length??0)*.06+(n.small?.length??0)*.03+(n.why?.length??0)*.06);
/** Letters: as much as one takes in at a glance under a sum. */
const GLANCE=60;
/** Two sums in one. What they were for is named for all of them or for none: 32 drachmas are not the price of a staff. None is named
 *  if one of them has no name, if there are too many to be read, or if some of it was paid and some of it was earned. */
function added(a,b){
  const parts=[...a.parts??[a],...b.parts??[b]].map(({by,why})=>({by,why})),by=a.by+b.by,names=[...new Set(parts.map(p=>p.why))],all=names.join(', ');
  return {by,parts,why:names.every(Boolean)&&all.length<=GLANCE&&parts.every(p=>p.by>0===by>0)?all:''};
}
export class Queue{
  /** show(note), hide(note); quiet(note) is true while it may not be said. */
  constructor({show,hide,quiet=()=>false}){Object.assign(this,{show,hide,quiet});this.waiting=[];this.now=null;this.left=0;this.air=0}
  /** {kind,key?,text,small?,weight?,by?}. The same key replaces what still waits; sums are added up (added). */
  push(note){
    const n={weight:1,age:0,...note},i=n.key?this.waiting.findIndex(w=>w.key===n.key):-1;
    if(i>=0){const w=this.waiting[i];if(n.by!=null&&w.by!=null)Object.assign(n,added(w,n));this.waiting.splice(i,1)}
    if(n.by===0)return;
    // The thread he is on is always the last one that was told.
    if(n.kind==='thread'&&this.now?.kind==='thread')this._end();
    // What presses does not wait for what is only good to know.
    if(n.danger&&this.now&&!this.now.danger){const w=this.now;this._end();this.waiting.push(w)}
    this.waiting.push(n);
    while(this.waiting.length>KEEP){let k=0;this.waiting.forEach((w,j)=>{if(w.weight<this.waiting[k].weight)k=j});this.waiting.splice(k,1)}
  }
  drop(key){this.waiting=this.waiting.filter(w=>w.key!==key);if(this.now?.key===key)this._end()}
  clear(){this.waiting.length=0;if(this.now)this._end()}
  _end(){const n=this.now;this.now=null;this.air=AIR;this.hide(n)}
  update(dt){
    if(!this.now&&!this.waiting.length)return;
    let k=0;this.waiting.forEach((w,j)=>{if(over(w,this.waiting[k]))k=j});
    const hush=this.quiet(this.now??this.waiting[k]);
    // After a talk a moment passes: what it changed is said, not what it ended.
    if(hush&&!this.now)this.air=AIR;
    if(this.now){
      // Interrupted by a talk before it could be read, it is said again afterwards.
      if(hush){const n=this.now,most=this.left>reading(n)*.5;this._end();if(most)this.waiting.unshift(n);return}
      if((this.left-=dt)<=0)this._end();return;
    }
    if(this.air>0&&!hush)this.air-=dt;
    for(let i=this.waiting.length-1;i>=0;i--)if((this.waiting[i].age+=dt)>STALE&&this.waiting[i].weight<3)this.waiting.splice(i,1);
    if(hush||this.air>0||!this.waiting.length)return;
    k=0;this.waiting.forEach((w,j)=>{if(over(w,this.waiting[k]))k=j});
    this.now=this.waiting.splice(k,1)[0];this.left=reading(this.now);this.show(this.now);
  }
}
