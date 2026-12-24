// How the leaves of the gates turn: six seconds, begun and ended softly. They
// never go on while somebody is in their way. Whoever only stands there is
// moved gently to the side he came from. Nothing here is asked for by day.
import {gates,show} from '../../city/gate-leaves.js';
export const CLOSING=6,OPENING=4.6,SIGHT=140;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/** Inside the sweep of the leaves of this passage, r metres wide himself? (u,v) in the frame of the gate. */
export const inWay=(o,u,v,r=.3)=>u>o.a-.35-r&&u<o.b+.35+r&&v>o.z-.3-r&&v<o.z+o.reach+.18+r;
/** Would this leaf touch him on its way? */
export const swept=(l,u,v,r=.3)=>v>l.z-.12-r&&Math.hypot(u-l.x,v-l.z)<l.length+r+.06&&(u-l.x)*l.way>-.2-r;
export const passageAt=(g,u,v,r)=>g.openings.find(o=>inWay(o,u,v,r))??null;

export class Turning{
  /** bodies(gate): everybody but the player who could be in the way, as {x,z,r,move?(dx,dz)}. changed(gate): what is solid has changed. */
  constructor({bodies=()=>[],changed=()=>{},heard=()=>{}}={}){Object.assign(this,{bodies,changed,heard});this.busy=new Set();this.side=new Map();this.still=0;this.lx=this.lz=NaN}
  /** Shut or open this gate from now on. near: somebody could see it. */
  set(g,shut,near){
    if(g.shut===shut)return false;g.shut=shut;g.at=0;this.busy.add(g);g.sudden=!near;this.changed(g);if(near)this.step(g,0,null);return true;
  }
  /** One leaf of this passage stands open for him, whatever the hour: the one that is farther from u. */
  let(g,o,u=o.mid){g.ajar=Math.abs(u-o.a)<Math.abs(u-o.b)?o.leaves[1]:o.leaves[0];g.at=0;g.sudden=false;this.busy.add(g)}
  unlet(g){if(!g.ajar)return;g.ajar=null;this.busy.add(g)}
  /** Everything as by day, at once. */
  reset(){for(const g of gates){g.shut=false;g.ajar=null;g.cart=0;for(const l of g.leaves)Object.assign(l,{p:0,rate:0,solid:false});for(const o of g.openings)o.bar=o.fall=0;show(g)}this.busy.clear()}
  /** Which side he came from: 1 the city, -1 the country. Kept while he is in the passage. */
  _side(g,me){
    const [u,v]=g.local(me.x,me.z),o=passageAt(g,u,v,me.r??.3);
    if(!o)this.side.set(g,v>1.5?1:-1);return {u,v,o};
  }
  update(dt,me){
    if(!this.busy.size)return;
    // He stands if he hardly moves by himself; what the push adds is not his own.
    const own=me&&dt>0?Math.hypot(me.x-this.lx,me.z-this.lz)/dt:0;this.still=own<.35?this.still+dt:0;
    for(const g of [...this.busy])this.step(g,dt,me);
    if(me){this.lx=me.x;this.lz=me.z}
  }
  // A leaf that opens comes towards the city: whoever stands there is moved out of its reach, and it waits for him.
  _before(g,l,mine,others,me,dt){
    let any=false;const go=(u,v,r,who)=>{if(!swept(l,u,v,r))return;any=true;const a=u-l.x,b=Math.max(.2,v-l.z),n=Math.hypot(a,b),k=1.05*dt;who.move?.((a*g.cos+b*g.sin)/n*k,(-a*g.sin+b*g.cos)/n*k)};
    if(mine){if(this.still>.25)go(mine.u,mine.v,me.r??.3,me);else if(swept(l,mine.u,mine.v,me.r??.3))any=true}
    for(const p of others){const [u,v]=g.local(p.x,p.z);go(u,v,p.r??.3,p)}
    return any;
  }
  step(g,dt,me){
    const mine=me?this._side(g,me):null,others=this.bodies(g),away=[];g.at=(g.at??0)+dt;g.cart=Math.max(0,(g.cart??0)-dt);
    let done=true,solid=false;
    for(const o of g.openings){
      const [a,b]=o.leaves,want=l=>g.shut&&l!==g.ajar?1:0;
      let held=!!mine?.o&&mine.o===o||g.cart>0;
      for(const p of others){const [u,v]=g.local(p.x,p.z);if(inWay(o,u,v,p.r??.3)){held=true;away.push([p,u,v,o])}}
      const goal=[a,b].map(want),opening=goal[0]<a.p||goal[1]<b.p;
      // First the bar, then the leaf; and the other way round.
      if(opening&&o.bar>0){
        if(o.bar===1)this.heard('bar',g,o);
        o.bar=g.sudden?0:Math.max(0,o.bar-dt/1.1);done=false;
      }else for(const [i,l] of [a,b].entries()){
        const to=goal[i];if(l.p===to){l.rate=0;continue}
        if(g.sudden&&!held){l.p=to;l.rate=0;continue}
        const up=to>l.p,full=up?1/CLOSING:-1/OPENING,block=!up&&!g.sudden&&this._before(g,l,mine,others,me,dt),aim=up&&held||block?0:full;
        if(l.rate===0&&aim)this.heard('hinge',g,o);
        l.rate+=(aim-l.rate)*Math.min(1,dt*4.5);if(aim===0&&Math.abs(l.rate)<.004)l.rate=0;
        l.p=clamp(l.p+l.rate*dt,0,1);if(l.p===to)l.rate=0;else done=false;
      }
      // Shut far enough that nobody squeezes through, and nobody is there.
      for(const [i,l] of [a,b].entries()){const now=goal[i]===1?(l.solid||l.p>.42&&!held||l.p===1):l.p>.42;if(now!==l.solid){l.solid=now;solid=true}}
      const shut=a.p===1&&b.p===1&&goal[0]===1&&goal[1]===1;
      if(shut&&o.bar<1){const was=o.bar;o.bar=g.sudden?1:Math.min(1,o.bar+dt/1.3);if(o.bar===1&&was<1&&!g.sudden)this.heard('shut',g,o);if(o.bar<1)done=false}
      if(goal.some((v,i)=>v!==o.leaves[i].p)||opening&&o.bar>0)done=false;
    }
    if(solid)this.changed(g);
    // Whoever does not go by himself is helped on, never faster than a slow walk.
    if(g.shut&&!g.ajar&&dt>0&&!g.sudden){
      if(mine?.o&&this.still>.9){const s=mine.o.leaves.some(l=>l.solid)?1:this.side.get(g)??1,k=Math.min(1,(this.still-.9)*1.4)*1.05*dt;me.move?.(s*g.sin*k,s*g.cos*k)}
      if(g.at>4.5)for(const [p,,v,o] of away){const s=o.leaves.some(l=>l.solid)||v>o.z+o.reach*.4?1:-1,k=.9*dt;p.move?.(s*g.sin*k,s*g.cos*k)}
    }
    show(g);
    if(done){g.sudden=false;this.busy.delete(g)}
  }
}
