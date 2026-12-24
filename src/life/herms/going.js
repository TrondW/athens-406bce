// Going back to a herm from the map. First the plan: which way, how long, what
// the light will be, whether a gate will be shut before he gets there. Then
// the going: the line runs along the streets on the open sheet, and behind it
// the place is brought and looked at from every side, so that nothing is
// missing and nothing stands still when the sheet is lifted.
import {way,long,Along,PACE} from './ways.js';
import {herms} from '../../data/herms.js';
import {met,called,cap} from './found.js';
import {gates,cityside} from '../../city/gate-leaves.js';
import {gateNames} from '../gates/words.js';
import {dusk} from '../hud/gates.js';
import {Unseen} from '../../game/story-unseen.js';
import {session} from '../../core/session.js';
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
export const LEAST=1.5,MOST=6,LIFT=.5,THERE=9;
/** The hours of the city's clock that a way of so many metres takes: as long as it takes to walk. */
export const hoursFor=m=>m/PACE/3600;
/** Where the light will be. No numbers: nobody had them. */
export function light(h){h=((h%24)+24)%24;
  for(const [to,t] of [[4.4,'in the dead of night'],[5.4,'before first light'],[7,'at first light'],[8.6,'early in the morning'],[10,'by mid-morning'],[11.6,'by late morning'],[12.8,'by noon'],[15,'soon after noon'],[17,'by late afternoon'],[18.8,'before the light goes'],[20.6,'after dark']])if(h<to)return t;
  return 'late in the night'}
/** 'About 9 minutes on foot' */
export function lasts(hours,ridden=false){const m=hours*60,by=ridden?'':' on foot',n=Math.round(m);return m<1.5?'A minute or two'+by:m<50?'About '+n+' minutes'+by:m<75?'About an hour'+by:m<105?'An hour and a half'+by:'About two hours'+by}

/** Why he cannot go by the map now, in one short line; null if he can. */
export function why(xp,at=null){
  const g=xp?.game?.on?xp.game:null,p=xp?.walker?.worldPos;
  if(at&&p&&Math.hypot(at[0]-p.x,at[1]-p.z)<THERE)return 'You are standing in front of it.';
  if(!g)return null;const Q=g.quests,step=id=>Q.step(id);
  if(g.holds?.size||g.film||g.ride||g.talk?.open||g.life?.busy)return 'Not now. You are in the middle of something.';
  if(!Q.done('ashore'))return 'Not now. There is something to do here first.';
  if(g.chase)return 'Not now. Somebody is getting away.';
  if(g.trailing)return 'Not now. You would lose sight of them.';
  if(g.bier)return 'Not now. Nobody leaves a bier in the street.';
  if(g.ember)return 'Not with fire in your hands. That has to be walked, and slowly.';
  if(g.rope)return 'Not now. The rope is behind you.';
  if(g.life?.byId?.get('book')?.tours?.on)return 'Not now. You are showing somebody the city.';
  const o=g.hero?.horse;if(o?.busy)return 'Not now. One foot is in the air.';
  if(o?.state==='led')return 'Not with a horse on the halter. That has to be walked.';
  const steps=Q.active().map(q=>[q,step(q)]);
  if(steps.some(([,s])=>s?.do==='ride')&&o?.ridden)return 'Not now. The horse is being tried, and so are you.';
  if(steps.some(([,s])=>s?.lead==='goat')&&g.sideLife?.led?.(steps.find(([,s])=>s?.lead==='goat')[1]))return 'Not with a goat. She does not read maps.';
  return null;
}
/** What he would be late for: the task of a step that waits only until a certain hour. */
export function late(quests,from,hours){
  for(const q of quests?.active?.()??[]){const s=quests.step(q);if(!s?.comes)continue;const [a,b]=s.comes,h=((from-a)%24+24)%24,end=b-a;if(h<end&&h+hours>=end)return q.title+' will not wait that long.'}
  return '';
}

/** The front of a stone: 1.5 m before its face, on ground where he can stand, looking along the street. */
export function stand(h,xp,room=1.5){
  const w=xp?.walker,c=xp?.collision,g=(x,z)=>w?._groundYAt?.(x,z)??0,s=Math.sin(h.yaw),k=Math.cos(h.yaw);let at=null;const base=g(h.x+s*room,h.z+k*room);
  const clear=(x,z,y=g(x,z))=>Math.abs(y-base)<.7&&!c?.resolveCapsule?.(x,z,y,.36,1.6,null)?.hitCount;
  for(const d of [room,room+.4,room-.3,room+.9])for(const u of [0,.5,-.5,1,-1])if(!at){const x=h.x+s*d+k*u,z=h.z+k*d-s*u;if(clear(x,z))at=[x,z]}
  at??=[h.x+s*room,h.z+k*room];
  // The free length of a look from his eyes, in metres.
  const y=g(...at)+1.55,see=(a,n)=>{const f=c?.raycastCameraArm?.(at[0],y,at[1],at[0]-Math.sin(a)*n,y,at[1]-Math.cos(a)*n,.2);return (Number.isFinite(f)?f:1)*n};
  // Along the street, with the stone at his shoulder: the side with the longer view, and room for the lens behind him.
  let best=null;for(const [turn,like] of [[Math.PI/2,8],[-Math.PI/2,8],[Math.PI,2],[Math.PI*.75,5],[-Math.PI*.75,5]]){const a=h.yaw+turn,n=see(a,36)+5*see(a+Math.PI,3.6)+like;if(!best||n>best.n+.5)best={n,a}}
  return [...at,Math.atan2(Math.sin(best.a),Math.cos(best.a)),-.03];
}

/** The gate in the wall that is nearest to a point. */
const gateAt=(x,z)=>gates.reduce((a,g)=>{const d=Math.hypot(g.x-x,g.z-z);return d<a[0]?[d,g]:a},[1e9,null])[1];
/** Before a shut gate, on the side from which he comes. */
export function before(g,inside){const o=g.openings[0],[x,z]=g.world(o.mid,o.z+(inside?1:-1)*3.4);return {x,z,yaw:Math.atan2(x-g.x,z-g.z)}}

/** A generator that works out how he gets to herm h. shut(hour): do the gates stand shut then? */
export function* plan({from,hour,h,own,shut=()=>false,quests=null,stones=herms}){
  let pts=yield* way(from,[h.x,h.z]),line=new Along(pts),hours=hoursFor(line.length),to=h,bar=null;
  for(const c of line.crossings()){
    if(!shut((hour+hours*c.u)%24))continue;
    const g=gateAt(c.x,c.z),side=!c.inward,name=gateNames[g.id]??'the gate';
    // The herm of that gate, if there is one on his side that he knows. Otherwise the gate itself.
    const near=stones.filter(s=>met(own,s.id)&&s.id!==h.id&&cityside(s.x,s.z)===side&&Math.hypot(s.x-g.x,s.z-g.z)<130).sort((a,b)=>Math.hypot(a.x-g.x,a.z-g.z)-Math.hypot(b.x-g.x,b.z-g.z))[0]??null;
    bar={gate:g,name,now:shut(hour),herm:near,at:near?null:before(g,side)};to=near??bar.at;
    pts=yield* way(from,[to.x,to.z]);line=new Along(pts);hours=hoursFor(line.length);break;
  }
  return {h,to,bar,pts,line,length:line.length,hours,from:hour,till:(hour+hours)%24,late:late(quests,hour,hours),here:!!bar&&far(from,[to.x,to.z])<THERE};
}
export function planNow(o){const g=plan(o);for(;;){const r=g.next();if(r.done)return r.value}}
/** The plan in words, for the card on the map. */
export function words(p,ridden=false){
  const gate=p.bar&&(p.bar.now?'The gates are shut. ':'The gates will be shut before you get there. ')+(p.here?'You are as near as you can get tonight.':'As far as '+(p.bar.herm?.name??p.bar.name)+', then. ');
  return [(gate||'')+(p.here?'':lasts(p.hours,ridden)+'; you will be there '+light(p.till)+'.'),p.late].filter(Boolean);
}

/** The going itself. One at a time; the sheet stays open until it is over. */
export class Trip{
  constructor(xp,p,{done=()=>{}}={}){
    Object.assign(this,{xp,p,done});this.t=0;this.phase='run';this.jumped=false;this.told=0;this.still=xp.settings?.motion==='off';this.at={x:p.pts[0][0],z:p.pts[0][1]};
    this.dir={x:0,z:-1};this.runs=clamp(1.4+p.length/3200,LEAST,3);this.u=0;this.rides=!!xp.game?.on&&!!xp.game.hero?.horse?.ridden;
    // Inside the walls nobody rides: there he gets down before he sets out, as he would at the gate.
    this.zone=null;if(this.rides)import('../../game/horse.js').then(k=>{this.zone=k.groundFor});
    xp.hourGoal=null;const m=xp.map;m.sheet?.classList.add('going');
    const x=p.pts.map(q=>q[0]),z=p.pts.map(q=>q[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...z),d=Math.max(...z);
    m._show?.({x:(a+b)/2,z:(c+d)/2,span:Math.max(420,(b-a)*1.35,(d-c)*2)});
  }
  /** Behind the sheet he is there already. */
  _jump(){
    const xp=this.xp,w=xp.walker,to=this.p.to;this.jumped=true;
    xp.moments?.stand?.();xp.moments?.closeObject?.();xp.closeLabel?.();xp.stopStroll?.();xp.trail=null;xp.here=null;xp.bound=null;
    const o=this.rides&&xp.game.hero.horse,down=o&&this.zone(to.x,to.z)!=='ride';if(down)o.dismount?.(true);
    this.view=stand(to,xp,o&&!down?2.3:1.5);w.enterAt(...this.view,true);if(xp.tour?.state==='going')xp._route?.();
    const lens=turn=>()=>{const {eye,d,fov}=xp._ownLens(),c=Math.cos(turn),s=Math.sin(turn);return {eye,aim:[eye[0]+(d.x*c+d.z*s)*30,eye[1]+d.y*30,eye[2]+(d.z*c-d.x*s)*30],fov}};
    this.unseen=new Unseen([0,1.2,-1.2,2.5,-2.5,0].map(lens),{place:(a,b,f)=>xp._place(a,b,f),waiting:()=>this.waits()});
  }
  /** How much of the place is still to come. */
  waits(){const e=this.xp.engine,w=this.xp.walker;return (e?.lateShaders?.stats.waiting??0)+(e?.streams?.pending??0)+(session.ready?0:1)+(this.xp.settings.view!=='first'&&w.callHero&&w.showAvatar!==false&&!w.hero?.ready?1:0)}
  /** A horse he sat on comes too. Where nobody rides, he has it by the halter. */
  _horse(){
    const o=this.rides&&this.xp.game?.hero?.horse;if(!o||o.ridden||o.busy||this.brought)return;this.brought=true;
    o.state='led';if(!o._brought?.(this.xp.walker.worldPos)){o.state='stand'}else o.out=o.out||!!o.home;
  }
  /** The clock goes on with him, and whatever hangs on the hour hears of it in the ordinary way. */
  _clock(u){
    const n=Math.max(5,Math.ceil(this.p.hours/.12)),k=Math.min(n,Math.floor(u*n+1e-6));if(k<=this.told)return;this.told=k;
    const hour=(this.p.from+this.p.hours*k/n)%24;this.xp.setTime(hour);
    // The horn from the wall sounds while he is on the way.
    const g=this.xp.game?.on?this.xp.game:null,end=dusk();if(g?.life&&hour>end-.45&&hour<end+.15)g.life.byId.get('gates')?.notice?.({x:this.at.x,z:this.at.z,hour});
  }
  update(dt){
    this.t+=dt;const m=this.xp.map;
    if(this.phase==='run'){
      const u=Math.min(1,Math.max(0,this.t-.12)/this.runs);this.u=this.still?1:ease(u);const o=this.p.line.to(this.u);this.at.x=o.x;this.at.z=o.z;this.dir.x=o.dx;this.dir.z=o.dz;m.dirty=true;
      this._clock(u);
      if(!this.jumped){if(this.t>.12&&(!this.rides||this.zone))this._jump();return}
      this._horse();this.unseen.update();
      this.ready=this.unseen.done&&!this.waits();
      if(u>=1&&(this.ready&&this.t>=LEAST||this.t>=MOST)){this.phase='lift';this.held=this.t;this.t=0;m.sheet?.classList.add('lift')}
      return;
    }
    if(this.t<(this.still?.12:LIFT))return;
    m.sheet?.classList.remove('going','lift');this.phase='over';this.done(this);
  }
}
/** In words, at the end. */
export const arrived=p=>p.bar?p.bar.herm?cap(called(p.bar.herm))+'. The gates are shut.':cap(p.bar.name)+'. It is shut.':'';
