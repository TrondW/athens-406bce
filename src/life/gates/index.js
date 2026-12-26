// The gates of the city close at dusk and open at first light. The hours are
// in ../hud/gates.js, the boards in src/city/gate-leaves.js, their turning in
// turn.js, the talk in scene.js and words.js. This file joins them to him: the
// horn on the wall, the guards at the leaves, what he can do before a shut
// gate, and the night by the fire with others who are late as well.
//
// For the rest of the game: life.byId.get('gates') has
//   bars(at, life)   the gate he has to go to, if a shut one lies between him
//                    and that place now; null if his way is open
//   told(step,life)  he hears that a step of an errand has to wait
// "What presses" decides: As it was, the guard wants a reason. Gentle, he lets
// him through with a remark. Nothing, and the gates stay open.
import {cityside,gates as all,gateOf} from '../../city/gate-leaves.js';
import {gateYard} from '../../city/gate-shelter.js';
import {THEMISTOCLEAN_WALL_RING as ring,HISTORIC_GATES} from '../../city/athens_master_plan.js';
import {DAWN,dusk,shut,toWall} from '../hud/gates.js';
import {cue} from '../hud/cues.js';
import {strip} from '../people/strip.js';
import {CLOSING,SIGHT,Turning,passageAt} from './turn.js';
import {circle,clean,company,fresh,guardOf,hearth,nightOf,scene} from './scene.js';
import {gateNames,guards,slept,told as words} from './words.js';
import {byId as neighbours} from '../people/neighbours.js';
const HORN=.27,REACH=6.2,far=(x,z,g)=>Math.hypot(x-g.x,z-g.z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Where a man at a leaf stands: on the city side, by the jamb, where no leaf can touch him. */
export const postOf=(o,l)=>[l.x+l.way*.75,o.z+l.length+1.1];
/** His way round with the closing leaf and back to his place. */
export const roundOf=(g,o,l)=>[...[.12,.4,.7,.95].map(a=>g.world(l.x+l.way*(l.length+.6)*Math.sin(a),l.z+(l.length+.6)*Math.cos(a))),g.world(...postOf(o,l))];
/** Do the gates stand shut at this hour, as he has chosen to play? */
export const closed=(life,hour=life.host.hour())=>life.on!==false&&life.open&&life.pressure!=='off'&&shut(hour,life.s.slot);

class Watch{
  constructor(life){
    this.life=life;this.men=new Map();this.last=null;this.hurried=null;this.me={x:0,z:0,move:(dx,dz)=>{const p=life.host.xp?.walker?.worldPos;if(p){p.x+=dx;p.z+=dz;this.me.x+=dx;this.me.z+=dz}}};
    this.turning=new Turning({bodies:g=>this.bodies(g),changed:()=>this.changed(),heard:(k,g)=>this.heard(k,g)});
  }
  get host(){return this.life.host}
  get own(){return this.life.mine('gates')}
  // Whoever could be in the way: the crowd, their beasts' leaders, the people of the story. Not the guards.
  bodies(g){
    const out=[],add=(x,z,r,p)=>{if(Math.abs(x-g.x)<13&&Math.abs(z-g.z)<13)out.push({x,z,r,move:(dx,dz)=>{p.x+=dx;p.z+=dz}})};
    for(const p of this.host.folk??[])if(!p.gone&&!String(p.id).startsWith('story:g-'))add(p.x,p.z,p.herd||p.mount?.9:.3,p);
    for(const [id,s] of this.host.cast?.people??[])if(s.ghost&&s.p&&!id.startsWith('g-'))add(s.p.x,s.p.z,.3,s.p);
    const h=this.host.hero?.horse;if(h?.out&&!h.ridden&&h.x!=null)add(h.x,h.z,1,h);
    return out;
  }
  // What is solid has changed: ways that were looked for before are no longer true.
  changed(){const xp=this.host.xp,w=xp?.wayfinder;if(w)w.known=null;this.stale=true}
  heard(kind,g){
    const p=this.host.at(),d=far(p.x,p.z,g);if(d>70)return;const a=this.host.audio;
    if(kind==='hinge')groan(a,1-d/80);else if(kind==='bar'||kind==='shut')thud(a,1-d/80);
  }
  stop(){this.turning.reset();for(const id of [...this.men.keys()])this.host.cast?.remove?.(id);this.men.clear();this.changed()}
  update(dt){
    if(!this.turning.busy.size)return;
    const p=this.host.at();this.me.x=p.x;this.me.z=p.z;this.me.r=this.host.hero?.horse?.ridden?.8:.3;this.turning.update(Math.min(dt,.1),this.me);
  }

  // ---- four times a second ----
  notice(p){
    const life=this.life,h=p.hour,slot=life.s.slot,want=closed(life,h),jump=this.last===null||Math.abs(h-this.last)>.2,me=this.own;this.last=h;
    const hop=!(Math.hypot(p.x-this.lx,p.z-this.lz)<14);this.lx=p.x;this.lz=p.z;let near=null,nd=1e9;
    for(const g of all){const d=far(p.x,p.z,g);if(g.shut!==want)this.turning.set(g,want,!jump&&!hop&&d<SIGHT);if(d<nd){nd=d;near=g}}
    this.near=nd<90?near:null;
    if(!life.open||life.pressure==='off'){if(this.men.size)this.leave(p,true);return}
    const end=dusk(slot);
    if(h>=end-HORN&&h<end&&me.heard!==slot&&!jump){me.heard=slot;this.horn(p)}
    this.guards(p,h,end,hop||jump);
    if(this.stale){this.stale=false;this.host.story?.again?.()}
    if(!want||!this.near)return;
    const g=near,o=this.passage(g,p),d=o?.d??99,night=nightOf(h,slot);
    if(d<11)life.learn('gate-keys');
    if(g.ajar)this.after(g,p);
    // Whoever has paid tonight, or is known, does not have to ask again: it opens when he comes.
    else if(me.pass?.night===night&&me.pass.gate===g.id){if(d>7.5)g.passed=false;else if(d<6&&!g.passed)this.open(g,o.o)}
  }
  /** The passage of this gate that is nearest to him, on whichever side he is. */
  passage(g,p){let best=null;const [u,v]=g.local(p.x,p.z);for(const o of g.openings){const du=Math.max(0,Math.abs(u-o.mid)-(o.b-o.a)/2),dv=v>o.z?Math.max(0,v-o.z):o.z-v,d=Math.hypot(du,dv);if(!best||d<best.d)best={o,d,side:v>o.z?1:-1}}return best}
  open(g,o){const p=this.host.at();g.passed=true;g.from=this.passage(g,p).side;this.turning.let(g,o,g.local(p.x,p.z)[0]);this.changed()}
  // It is pulled to again behind him, or when he has thought better of it.
  after(g,p){
    const [u,v]=g.local(p.x,p.z),in_=passageAt(g,u,v,.9),q=this.passage(g,p);g.from??=q.side;
    if(!in_&&(q.side!==g.from&&q.d>2.2||q.d>13)){if(q.side===g.from)g.passed=false;this.turning.unlet(g)}
  }
  horn(p){
    const d=toWall(p.x,p.z),k=clamp(1.25-d/900,.12,1);call(this.host.audio,k);
    // Far inside the city it is only a sound. Near the wall, and outside it, it is meant for him.
    if(d<420||!cityside(p.x,p.z))this.life.tell('gate',{id:'horn',small:'A horn on the wall',text:words.horn+'.'});
    const w=this.host.story;if(w?.warn)w.warn();
  }

  // ---- the men at the leaves ----
  look(g,k){const key=guardOf(g.id),n=guards[key];if(k)return {seed:4300+k*17+g.x%7,sex:'men',age:k%2?'adult':'youth',dress:'tunic',cloth:[0x7a6446,0x5c6b70,0x8a5a3c][k%3],border:0x3c4a55,pattern:1,shod:true,wears:['pilos'],tall:.97+.02*k};
    return n.neighbour?neighbours.get(n.neighbour).look:n.who}
  guards(p,h,end,jump){
    const cast=this.host.cast;if(!cast?.place)return;
    const g=this.near,on=h>=end-.55||h<DAWN+.25,here=g&&far(p.x,p.z,g)<72;
    if(!on||!here){if(this.men.size)this.leave(p,jump);return}
    if(this.at!==g.id){this.leave(p,true);this.at=g.id}
    if(!this.men.size&&(jump||!this.sees(p,g))){
      let k=0;for(const o of g.openings)for(const l of o.leaves){
        // The man with the bar stands at the big gate until late; then nobody has to look like him.
        const mine=k===0&&g.id==='dipylon'&&cast.has?.('p-daikrates'),id='g-'+k,[x,z]=g.world(...postOf(o,l));
        cast.place(id,{x,z,yaw:g.rotY+Math.PI-l.way*.5,clip:'guard',who:this.look(g,mine?4:k),things:['spear']});this.men.set(id,{o,l,k,gone:g.shut});k++;
      }
    }
    if(g.shut)for(const [id,m] of this.men)if(!m.gone){m.gone=true;if(g.sudden)continue;
      // He walks the leaf round, a pace beyond its edge, and steps back to the city side.
      const {l,o}=m,R=l.length+.6,pts=roundOf(g,o,l);
      cast.clip(id,'idle');cast.walk(id,pts,{pace:clamp(R*1.45/CLOSING,.75,1.35),then:()=>{cast.clip(id,'guard');const s=cast.people?.get(id);if(s)s.turnTo=g.rotY+Math.PI-l.way*.5}});
    }
    if(!g.shut)for(const m of this.men.values())m.gone=false;
    // Latecomers do not stroll.
    if(h>=end-HORN&&h<end&&this.hurried!==g.id){this.hurried=g.id;for(const w of this.host.folk??[])if(w.walker&&!w.mount&&!w.herd&&w.free&&far(w.x,w.z,g)<34)w.free=Math.min(1.95,w.free*1.45)}
    if(g.shut)this.hurried=null;
  }
  sees(p,g){const v=this.host.look?.(),dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz)||1;return d<12||!v||(dx*v.x+dz*v.z)/d/(Math.hypot(v.x,v.z)||1)>.2}
  leave(p,now){const g=this.at&&gateOf(this.at);if(!now&&g&&far(p.x,p.z,g)<60&&this.sees(p,g))return;for(const id of this.men.keys())this.host.cast?.remove?.(id);this.men.clear();this.at=null}

  // ---- what he can do before a shut gate ----
  offers(see){
    const life=this.life,g=this.near;if(!g?.shut||g.ajar||this.turning.busy.has(g)||life.busy)return;
    const p=this.host.at(),q=this.passage(g,p);if(!q||q.d>REACH)return;
    const at=g.world(clamp(g.local(p.x,p.z)[0],q.o.a+.5,q.o.b-.5),q.o.z+q.side*.6);
    see(at,REACH,()=>({id:'gate:'+g.id,text:q.side>0?'Speak to the guard':'Call up to the guard',name:'',act:()=>this.speak(g,q),more:[{text:'Wait until first light',skips:true,act:()=>this.wait(g,q)}]}),.45);
  }
  /** The step of an errand that lies on the other side, if there is one. */
  waiting(){return this.host.story?.barred?.()??null}
  speak(g,q){
    const life=this.life,host=this.host,key=guardOf(g.id),n=guards[key],id=[...this.men].find(([,m])=>m.o===q.o)?.[0];
    if(id&&q.side>0)host.cast.look?.(id,'player');
    if(life.pressure==='gentle'){host.aside('“'+n.gentle+'”',6);if(id)host.cast.say?.(id,n.gentle);return this.open(g,q.o)}
    const s=scene(life,g.id,{hour:host.hour(),slot:life.s.slot,barred:!!this.waiting(),through:()=>{this.open(g,q.o);host.save?.()},wait:()=>Promise.resolve().then(()=>this.wait(g,q))});
    if(s.beats.length===1){host.aside('“'+s.beats[0][1]+'”',5);return s.over()}
    strip(life,s,{names:{x:n.name,lykos:'Lykos'},with:id,done:()=>{if(id)host.cast.look?.(id,null);s.over()}});
  }
  /** Until first light: the errand's own words if it has some, else the fire, two others, and a short talk. */
  wait(g,q){
    const life=this.life,host=this.host,s=this.waiting();
    if(s?.night&&host.story?.dawnFor)return host.story.dawnFor(s);
    const me=this.own,night=nightOf(host.hour(),life.s.slot),l=company(me,night),spot=this.fire(g,q),cast=host.cast,rest=()=>{
      if(spot)host.travel?.([spot.x,spot.z,Math.atan2(spot.x-g.x,spot.z-g.z),0]); // he wakes with the gate before him
      const by=spot?.lit?slept:slept.slice(1);life.sleep({hour:DAWN-.04,text:by[((night%by.length)+by.length)%by.length]});for(const id of ['g-late-a','g-late-b'])setTimeout(()=>cast?.remove?.(id),1500)};
    if(spot&&cast?.place){
      host.travel?.([spot.x,spot.z,spot.yaw,-.24]);
      for(const [i,id] of ['g-late-a','g-late-b'].entries()){const [x,z]=spot.seats[i];cast.place(id,{x,z,yaw:Math.atan2(spot.fx-x,spot.fz-z),clip:'ground',who:(i?l.b:l.a)[1]})}
    }
    const say=spot?.lit?'Two others have come too late as well. They move up, so that he gets some of the fire.':'In the gate yard sit two others who have come too late as well.';
    // They sit down together, and one sees who is talking (game/talk.js).
    if(spot&&cast?.place&&host.story?.fireside){
      const id={a:'g-late-a',b:'g-late-b',lykos:'lykos'},c=host.collision,view=hearth(spot,{ground:host.ground,clear:(x,z,r)=>!c||!c.resolveCapsule(x,z,host.ground(x,z)+.5,r,1.2,null).hitCount,open:this.sees()});
      return host.story.fireside({who:[id.a,id.b,'lykos'],names:{[id.a]:l.a[0],[id.b]:l.b[0]},round:view,beats:[{pause:2.2,shot:'wide',say},...l.say.map(([w,text])=>[id[w],text]),{pause:1.6,shot:'wide'}]},rest);
    }
    strip(life,{who:['a','b','lykos'],beats:[{pause:1,say},...l.say]},{names:{a:l.a[0],b:l.b[0],lykos:'Lykos'},done:()=>Promise.resolve().then(rest)});
  }
  /** How much of the way from a to b is free, 0 to 1. The notice-board, the watchmen's bench and the stalls are in the way as well, the fire is not. */
  sees(){
    const c=this.host.collision,also=c=>c.tag!=='outwork:watchfire',ray=(a,b)=>c.raycastCameraArm(a.x,a.y,a.z,b.x,b.y,b.z,.08,also);
    // From both ends: a line that comes down behind a low wall meets it only from there.
    return (a,b)=>c?.raycastCameraArm?Math.min(ray(a,b),ray(b,a)):1;
  }
  /** Outside, the watch fire of this gate. Inside, the open front of its yard, or the foot of the tower. */
  fire(g,q){
    const host=this.host,c=host.collision,clear=(x,z,r=.4)=>{const y=host.ground(x,z);return !c||!c.resolveCapsule(x,z,y,r,1.6,null).hitCount};
    const plan=globalThis.__OUTWORKS?.userData?.plan??[],o=q.side<0&&plan.find(o=>o.kind==='watchfire'&&o.gate===g.id),out=o?1.75:1.3;let at=[];
    if(o)at=[[o.x,o.z]];
    else{if(q.side>0){const gate=HISTORIC_GATES.find(h=>h.id===g.id);
      // Before the open front of the yard, first near it and then further out.
      if(['dipylon','acharnian','diochares','phaleric','piraeus','sacred'].includes(g.id)){const y=gateYard(g.id,...ring[gate.idx]);at=[5.6,7.2,8.8].map(d=>[y.x+Math.sin(y.rotY)*d,y.z+Math.cos(y.rotY)*d])}}
      at.push(...[4.2,6,8].map(d=>g.world(q.o.b+1.6,q.o.z+q.side*(q.o.reach+d))))}
    // By the watch fire lie two blocks of stone (watchfire in src/world/outworks-kit.js): nobody's legs go into them.
    const stones=o?[[.85,-.2],[-.8,.1]].map(([u,v])=>[at[0][0]+u*Math.cos(o.yaw)+v*Math.sin(o.yaw),at[0][1]-u*Math.sin(o.yaw)+v*Math.cos(o.yaw)]):[];
    for(const met of [true,false])for(const p of at){const s=circle(p,{met,out,ground:host.ground,clear,open:this.sees(),road:(x,z)=>Math.abs(g.local(x,z)[0]-q.o.mid),free:(x,z)=>stones.every(s=>Math.hypot(s[0]-x,s[1]-z)>1.02)});if(s)return {...s,lit:!!o}}
    return null;
  }
}
// ---- the sounds: a horn of bronze, an old hinge, a beam that drops into its place ----
const at=k=>20*Math.log10(Math.min(1,k));
export function call(audio,k=1){if(k>0)audio?.thing?.('horn-call',{group:'voices',db:-25+at(k),tone:700+5200*k,wet:1.5,late:1})}
export function groan(audio,k=1){if(k>0)audio?.thing?.('gate-groan',{group:'voices',db:-27+at(k),tone:900+9000*k,wet:1.1,late:.6})}
export function thud(audio,k=1){if(k>0)audio?.thing?.('gate-shut',{group:'voices',db:-25+at(k),tone:900+9000*k,wet:1.2,late:.3})}

let watch=null;
export const gates={
  id:'gates',fresh,clean,
  start(life){this.stop();watch=new Watch(life)},
  stop(){watch?.stop();watch=null},
  update(dt){watch?.update(dt)},
  notice(p){watch?.notice(p)},
  offers(see){watch?.offers(see)},
  get watch(){return watch},
  /** The gate to go to when a shut one lies between him and `at`: {id, name, at:[x,z]}, on his own side of it. */
  bars(at,life,from=life.host.at()){
    if(!at||!closed(life))return null;const side=cityside(from.x,from.z);if(side===cityside(at[0],at[1]))return null;
    const me=life.mine('gates'),night=nightOf(life.host.hour(),life.s.slot);let best=null,bd=Infinity;
    for(const g of all){if(g.ajar)return null;const paid=me.pass?.night===night&&me.pass.gate===g.id,d=far(from.x,from.z,g)+far(at[0],at[1],g)-(paid?600:0);if(d<bd){bd=d;best=g}}
    const o=best.openings[0],spot=best.world(o.mid,o.z+(side?1:-1)*3.2);return {id:best.id,name:gateNames[best.id],at:spot,side:side?1:-1};
  },
  closed,
};
export {gateNames};
