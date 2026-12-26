// Lykos in a film (tools/film.mjs, `?film=1`): a shot may carry
//   "ride":{"path":[[x,z],…],"gait":"canter"}   on Korax, or
//   "walk":{"path":[[x,z],…],"gait":"brisk"}    on foot ("stroll", "brisk", "run").
//   "wear":"picture" or {"tunic":"t-cream",…} beside the path: what he has on. Without it he has what he begins with.
// With "with":true in the shot the camera goes along with him: "pos" and "target" of its keys are
// metres to his right, above his soles and ahead of him.
// He goes with his ordinary motion, solid ground, people and all, while the
// shot's own camera looks on. He is at the first point when the shot begins:
// he sets out before it and comes in at full speed.
import {lookAway} from './hero-fade.js';
import {order} from './horse-gait.js';

const KEYS={stroll:'AltLeft',run:'ShiftLeft'};

/** A line of points as a way: at(s) is the point s metres on; before the start and after the end it goes straight on. */
export function way(path){
  const far=[0];for(let i=1;i<path.length;i++)far.push(far[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  return {length:far.at(-1),at(s){let i=1;while(i<path.length-1&&far[i]<s)i++;const t=(s-far[i-1])/(far[i]-far[i-1]),a=path[i-1],b=path[i];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}};
}

export class FilmLykos{
  constructor(walker,hero,{ride,walk}){
    const plan=ride??walk;this.walker=walker;this.hero=hero;this.rides=!!ride;this.gait=plan.gait??(ride?'canter':'brisk');this.way=way(plan.path);
    this.before=plan.before??(ride?[4,9,18,40][order.indexOf(this.gait)]:3);this.gone=-this.before;this.going=false;
    const [x,z]=this.way.at(this.gone),[u,v]=this.way.at(this.gone+1),yaw=Math.atan2(u-x,v-z);
    walker.enterAt(x,z,yaw+Math.PI,-.08);walker.setThirdPerson(true);hero.release('game');
    if(ride){const k=hero.horse;k.away();k.put(x,z,yaw,'Korax');k.state='ridden';k.u=1;k.seenShift=walker._shiftAt;k.seenAlt=walker._altAt;hero.kind='horse'}
    else hero.horse?.away();
    this.eye=null;lookAway(true);
  }
  /** He has come to the first point of the path. */
  get there(){return this.gone>=0}
  go(){this.going=true;if(!this.rides&&KEYS[this.gait])this.walker._codes.add(KEYS[this.gait])}
  /** Beside him: [right, up, ahead] become places in the city. Steps under his feet and bends of his way reach the camera softly. */
  beside(dt,...points){
    const m=this.hero.motion,[ax,az]=this.way.at(this.gone-1.5),[bx,bz]=this.way.at(this.gone+2.5),d=Math.hypot(bx-ax,bz-az)||1,e=this.eye??={y:m.y,u:(bx-ax)/d,v:(bz-az)/d},k=1-Math.exp(-dt*3);
    e.y+=(m.y-e.y)*k;e.u+=((bx-ax)/d-e.u)*k;e.v+=((bz-az)/d-e.v)*k;const n=Math.hypot(e.u,e.v)||1,u=e.u/n,v=e.v/n;
    for(const p of points){const [r,up,f]=p;p[0]=m.x+u*f-v*r;p[1]=e.y+up;p[2]=m.z+v*f+u*r}
  }
  step(dt){
    const w=this.walker,n=Math.max(1,Math.ceil(dt/(1/30)-1e-6));
    for(let i=0;i<n;i++){
      const p=w.worldPos;
      while(this.going){const [x,z]=this.way.at(this.gone),[u,v]=this.way.at(this.gone+.05);if((p.x-x)*(u-x)+(p.z-z)*(v-z)<=0)break;this.gone+=.05}
      const [x,z]=this.way.at(this.gone+(this.rides?5:1.4)),d=Math.hypot(x-p.x,z-p.z)||1;
      w.autoWalk=this.going?{x:(x-p.x)/d,z:(z-p.z)/d,pace:1}:null;w.yaw=Math.atan2(p.x-x,p.z-z);w.pitch=-.08;w._recenterTargetYaw=null;
      if(this.rides&&this.going)this.hero.horse.want=Math.max(0,order.indexOf(this.gait));
      w.update(Math.max(dt/n,1e-4));
    }
    // Hidden only when his own camera is inside his head, and that one is not filming.
    this.hero.body.root.visible=true;
    if(this.points)this.beside(dt,...this.points);
  }
  done(){
    const w=this.walker,k=this.hero.horse;w.autoWalk=null;w._codes.delete(KEYS[this.gait]);if(k?.ridden)k.dismount(true);k?.away();this.hero.kind='foot';lookAway();w.exitToOrbit();
  }
}

export async function filmLykos({walker,engine},shot){
  const {loadHero}=await import('./hero.js'),hero=await loadHero({walker,engine});if(shot.ride)await hero.horse.load();
  const {wear}=shot.ride??shot.walk;if(wear)await hero.body.dress(wear==='picture'?(await import('../life/wear/catalogue.js')).PICTURE:wear);
  return new FilmLykos(walker,hero,shot);
}
