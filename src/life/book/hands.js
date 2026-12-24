// Something small for the hands or the eyes, in front of the thing itself.
// No score, no failure, no hurry. Each kind is a little machine without a
// page: it takes keys and time and says what is to be seen now, so that the
// tests can play all of them.
//   count   {n,word,to:[x,z],h2}       the eye goes from one to the next; every press is one
//   follow  {stops:[[x,z,h,fov,words]…]}  the eye goes along something
//   feel    {n,word}                   the hand goes over ridges, left or right
//   hold    {word,secs,during,pic}     hold until it is done: pull, pour, lift, light, push
//   listen  {secs,hear:[words…]}       stand still and it comes to him
//   choose  {options:[{say,then}]}     one of two or three; none is wrong
//   read    {lines:[{greek,says,lv}]}  a finger along the letters; what he reads grows with his reading
//   pace    {to:[x,z],unit}            walk it, and count the steps. This one is walked in the city.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const numbers=['none','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty','twenty-one','twenty-two','twenty-three','twenty-four'];
export const number=n=>numbers[n]??String(n);
const cap=t=>t[0].toUpperCase()+t.slice(1);

class Hand{
  constructor(spec,ctx={}){this.spec=spec;this.ctx=ctx;this.done=false;this.p=0;this.text='';this.fresh=null;this.setup?.()}
  sound(k){this.ctx.sound?.(k)}
  tick(){}
  press(){}
  move(){}
  end(){if(this.done)return;this.done=true;this.ctx.done?.()}
}
class Count extends Hand{
  setup(){this.i=0;this.text=this.spec.start??'One by one, from the bottom.'}
  get label(){return this.i?'Next':'Begin'}
  press(){if(this.done||this.rest!=null)return;this.i++;this.sound(this.spec.sound??'touch');this.p=this.i/this.spec.n;this.text=cap(number(this.i))+'.';if(this.i>=this.spec.n)this.rest=.9}
  tick(dt){if(this.rest!=null&&(this.rest-=dt)<=0)this.end()}
  /** Where the eye is, as a share of the way. */
  get at(){return this.spec.n<2?0:Math.max(0,this.i-1)/(this.spec.n-1)}
}
class Follow extends Hand{
  setup(){this.i=0;this.text=this.spec.stops[0][4]}
  get label(){return this.i<this.spec.stops.length-1?'Follow it':'There'}
  press(){if(this.done)return;if(this.i>=this.spec.stops.length-1)return this.end();this.i++;this.sound('cloth');this.p=this.i/(this.spec.stops.length-1);this.text=this.spec.stops[this.i][4]}
}
class Feel extends Hand{
  setup(){this.x=0;this.i=0;this.dir=0;this.text=this.spec.start??'Let the hand go round.'}
  get label(){return 'Move the hand'}
  move(d){this.dir=d}
  press(){this.shove=.5}
  tick(dt){
    if(this.done)return;if(this.rest!=null){if((this.rest-=dt)<=0)this.end();return}
    const v=this.dir||(this.shove>0?1:0);if(this.shove>0)this.shove-=dt;if(!v)return;
    this.x=clamp(this.x+Math.abs(v)*dt*(this.spec.pace??3.4),0,this.spec.n);const i=Math.floor(this.x);
    if(i!==this.i){this.i=i;this.p=i/this.spec.n;this.sound(this.spec.sound??'touch');this.ctx.knock?.();this.text=cap(number(i))+(i===1?' '+this.spec.word:'')+'.'}
    if(this.i>=this.spec.n)this.rest=.9;
  }
}
class Hold extends Hand{
  setup(){this.on=false;this.text=this.spec.start??''}
  get label(){return this.spec.word}
  down(v){if(this.done)return;if(v&&!this.on)this.sound(this.spec.sound??'touch');this.on=v}
  press(){this.down(true);this.once=true}
  tick(dt){
    if(this.done)return;if(this.rest!=null){if((this.rest-=dt)<=0)this.end();return}
    // One press is enough where holding is not wanted; it only takes its time.
    if(this.on)this.p=clamp(this.p+dt/(this.spec.secs??2));else if(this.spec.back)this.p=clamp(this.p-dt*.6);
    const say=this.spec.during??[];if(say.length&&this.p>0)this.text=say[Math.min(say.length-1,Math.floor(this.p*say.length*.999))];
    if(this.p>=1){this.sound(this.spec.end??'wood');this.rest=.7}
  }
}
class Listen extends Hand{
  setup(){this.t=0;this.text=this.spec.start??'Stand still.'}
  get label(){return null}
  press(){this.t+=1}
  tick(dt){if(this.done)return;this.t+=dt;const n=this.spec.hear.length,each=(this.spec.secs??6)/n,i=Math.floor(this.t/each)-0;this.p=clamp(this.t/(this.spec.secs??6));if(this.t>.8)this.text=this.spec.hear[Math.min(n-1,i)];if(this.t>(this.spec.secs??6)+.4)this.end()}
}
class Choose extends Hand{
  setup(){this.text=this.spec.start??''}
  get options(){return this.done||this.rest!=null?null:this.spec.options}
  get label(){return this.rest!=null?'Go on':null}
  pick(i){const o=this.spec.options[i];if(!o||this.rest!=null)return;this.picked=i;this.sound(o.sound??this.spec.sound??'touch');this.text=o.then;this.p=1;this.rest=true}
  press(){if(this.rest)this.end()}
}
// He learnt his letters as a child and has not needed them since. A line
// that is too hard stays a row of shapes until he has read more elsewhere.
class Read extends Hand{
  setup(){this.lv=this.ctx.level??0;this.i=0;this.x=0;this.dir=0;this.on=false;this.text=this.spec.start??'A finger along the letters.';this.read=this.spec.lines.map(l=>(l.lv??0)<=this.lv+(this.ctx.again?1:0));this.missed=this.read.filter(r=>!r).length}
  get label(){return 'Run a finger along'}
  move(d){this.dir=d>0?1:0}
  down(v){this.on=v}
  press(){this.shove=.6}
  /** How clear a line is, 0 to 1 along its letters. */
  clear(i){return i<this.i?1:i>this.i?0:this.x}
  tick(dt){
    if(this.done)return;if(this.rest!=null){if((this.rest-=dt)<=0)this.end();return}
    const go=this.on||this.dir||this.shove>0;if(this.shove>0)this.shove-=dt;if(!go)return;
    const l=this.spec.lines[this.i],was=Math.floor(this.x*l.greek.length);
    this.x+=dt*(4.5+1.6*this.lv)/Math.max(4,l.greek.length);if(Math.floor(this.x*l.greek.length)!==was)this.sound('pen');
    if(this.x>=1){this.text=this.read[this.i]?l.says:'He knows the letters. What they say together, he can’t make out yet.';this.i++;this.x=0;this.p=this.i/this.spec.lines.length;if(this.i>=this.spec.lines.length)this.rest=1.6}
  }
}
export const kinds={count:Count,follow:Follow,feel:Feel,hold:Hold,listen:Listen,choose:Choose,read:Read};
export const make=(spec,ctx)=>new kinds[spec.kind](spec,ctx);

/** Walked in the city itself: from here to there, counting. */
export class Pace{
  constructor(life,spot,done){this.life=life;this.spot=spot;this.done=done;this.n=0;this.way=0;this.t=0;const p=life.host.at();this.x=p.x;this.z=p.z;this.el=life.host.h('p.book-pace',{'aria-live':'off'},'');life.host.root.append?.(this.el);this.show()}
  show(){const s=this.spot.do;this.el.textContent=(this.n?cap(number(this.n))+(this.n===1?' step. ':' steps. '):'')+s.line}
  update(dt){
    this.t+=dt;const p=this.life.host.at(),d=Math.hypot(p.x-this.x,p.z-this.z);this.x=p.x;this.z=p.z;if(d<3)this.way+=d;
    const n=Math.floor(this.way/.74);if(n!==this.n){this.n=n;this.show()}
    const left=Math.hypot(this.spot.do.to[0]-p.x,this.spot.do.to[1]-p.z);if(left<(this.spot.do.r??2.2))return this.end(true);
    const [a,b]=this.spot.from;if(this.t>150||Math.hypot(a-p.x,b-p.z)>Math.hypot(a-this.spot.do.to[0],b-this.spot.do.to[1])+35)this.end(false);
  }
  end(ok){this.el.remove();this.done(ok,this.n)}
}
