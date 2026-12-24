// People who belong to one occasion: jurors on their benches, a line with
// buckets, a chorus. They are drawn by the city's own crowd (living/folk.js)
// and stand in no list of the town's, as on the Pnyx (story-assembly.js).
// They are made a few at a time, and changing their mood allocates nothing.
import {makeLook} from '../../living/folk-wardrobe.js';
import {graspOf,tread} from '../../living/folk-gait.js';
import {crowd as murmur} from '../../game/story-sounds.js';
const grain=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
export class Crowd{
  /** plan: [{x,z,y?,yaw,act,who?,things?,lift?,way?}]. way: where on `path`, a round of places, he sets out (0 to 1). moods: name → (person,random) => [act,turn]. clear: [x,z,r] where the town's own people keep away. */
  constructor(host,{id,plan,moods={},sound=0,clear=null}){
    Object.assign(this,{host,id,plan,moods,clear,men:[],t:0,loud:sound,now:[],ready:false,mood:null});this.air=sound?murmur(host.audio):null;this.air?.level(sound);
  }
  get folk(){return globalThis.__FOLK}
  raise(n){
    const life=this.folk?.life,folk=this.host.cast?.folk;if(!life?.everyone||!folk)return;
    if(!this.list){const old=this.old=life.everyone,men=this.men,c=this.clear,near=p=>Math.hypot(p.x-c[0],p.z-c[1])<c[2];
      this.list=life.everyone=eye=>{const all=old(eye);if(this.over)return all;const l=this.now;l.length=0;
        // They come first: the city draws no more than MAX people (folk.js), and a full theatre is that many.
        for(const m of men)if(m.shown)l.push(m);for(const p of all)if(!c||p.post?.story||!near(p))l.push(p);return l}}
    for(;n&&this.men.length<this.plan.length;n--){
      const i=this.men.length,a=this.plan[i],k=grain(i,1),s=grain(i,2),q=grain(i,3);
      const look=makeLook(folk,{seed:9100+(this.id.length*31+i)*7.3,sex:'men',age:k<.34?'elder':'adult',dress:s<.78?'himation':'tunic',...a.who});
      this.men.push({id:this.id+':'+i,look,x:a.x,z:a.z,y:a.y??this.host.ground(a.x,a.z),yaw:a.yaw,home:a.yaw,shown:true,act:a.act,was:a.act,base:a.act,time:q*9,wasTime:0,mix:0,walk:0,phase:q*6,pitch:0,lean:(s-.5)*.05,twist:0,gaze:(k-.5)*.4,sit:0,rest:0,lift:a.lift,
        wantGaze:0,wantPitch:0,eyes:0,watching:null,post:{story:true},own:[],grasp:a.things?.length?graspOf(a.things):undefined,things:[...look.things,...(a.things??[]).map(t=>folk.thing(t,look.sex)).filter(Boolean)],k,s,q,i,a});if(a.way!==undefined)this._along(this.men[i],a.way*this._round())
    }
    if(this.men.length===this.plan.length){this.ready=true;const m=this.mood;this.mood=null;this.set(m)}
  }
  _act(m,act,wait=0){if(m.next!==act){m.next=act;m.when=this.t+wait}}
  /** Everybody does something else, each in his own time. */
  set(mood,within=.9){
    if(mood===this.mood)return;this.mood=mood;const f=this.moods[mood];if(!f)return;let i=0;
    for(const m of this.men){const [act,turn=0]=f(m,grain(++i,this.t*.37+3));this._act(m,act,m.s*within);m.turn=m.home+turn}
  }
  /** The length of the round, and how far along it each corner lies. */
  _round(){if(!this.far){const p=this.path;this.far=[0];p.forEach((a,i)=>{const b=p[(i+1)%p.length];this.far.push(this.far[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))});this.high=p.map(a=>this.host.ground(...a))}return this.far.at(-1)}
  _along(m,s,k=1){
    const L=this._round(),p=this.path;m.along=s=((s%L)+L)%L;let i=0;while(this.far[i+1]<s)i++;const j=(i+1)%p.length,u=(s-this.far[i])/(this.far[i+1]-this.far[i]),a=p[i],b=p[j],off=(m.q-.5)*.5,yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
    let d=yaw-m.yaw;d-=Math.round(d/6.28318)*6.28318;m.yaw+=d*k;m.x=a[0]+(b[0]-a[0])*u+Math.cos(m.yaw)*off;m.z=a[1]+(b[1]-a[1])*u-Math.sin(m.yaw)*off;m.y=this.high[i]+(this.high[j]-this.high[i])*u;
  }
  /** Those on the round wait for whoever is in front of them: another of the file, or he himself. */
  _walk(m,dt){
    let gap=9;const L=this._round();for(const o of this.men)if(o!==m&&o.along!==undefined){const g=((o.along-m.along)%L+L)%L;if(g<gap)gap=g}
    const w=this.who;if(w){const x=w.x-m.x,z=w.z-m.z,f=x*Math.sin(m.yaw)+z*Math.cos(m.yaw);if(f>0&&Math.abs(x*Math.cos(m.yaw)-z*Math.sin(m.yaw))<.55&&f<gap+.5)gap=Math.min(gap,f-.2)}
    const want=gap<.9?0:(.86+.2*m.s)*Math.min(1,(gap-.9)/.8+.25);m.speed=(m.speed??want)+(want-(m.speed??want))*(1-Math.exp(-5*dt));if(m.speed<.03)m.speed=0;
    const stop=m.speed<.12,act=stop?'restLoad':m.a.act;if(act!==m.act&&m.mix<=0){m.was=m.act;m.wasTime=m.time;m.act=m.base=act;m.mix=1;if(stop)m.time=0}
    if(m.speed){this._along(m,m.along+m.speed*dt,1-Math.exp(-6*dt))}
    if(!stop&&m.act===m.a.act){tread(m,m.speed*dt,dt,this.host.cast.folk.sexes[m.look.sex]);m.phase=m.time/this.host.cast.folk.sexes[m.look.sex].clips.walk.seconds}else m.time+=dt;
  }
  /** Whom the file must not walk through. */
  shy(w){this.who=w}
  hear(level){this.air?.level(level)}
  update(dt){
    this.t+=dt;if(!this.ready)this.raise(3);const k=1-Math.exp(-dt*3.2);
    for(const m of this.men){
      if(m.along===undefined)m.time+=dt*(.85+.3*m.q);else if(this.ready)this._walk(m,dt);if(m.mix>0){m.wasTime+=dt;m.mix=Math.max(0,m.mix-dt/.5)}
      if(m.next&&this.t>m.when){const a=m.next;m.next=null;if(a!==m.act){m.was=m.act;m.wasTime=m.time;m.act=m.base=a;m.mix=1;m.time=m.q*3}}
      if(m.turn!==undefined&&m.along===undefined&&this.t>(m.when??0))m.yaw+=(m.turn-m.yaw)*k;
    }
  }
  end(){this.over=true;this.air?.stop();const life=this.folk?.life;if(life&&life.everyone===this.list)life.everyone=this.old;else if(this.list)this.men.length=0;this.men.length=0;this.plan=[];this.ready=true}
}
/** The jury: they listen, they talk to each other, they laugh. */
export const jury={
  still:(m,r)=>[r<.34?'sit':r<.62?'sitClasp':r<.86?'sitChin':'sitLean',0],
  murmur:(m,r)=>[r<.62?'sitTalk':r<.84?'sitPoint':'sit',(m.i%2?-1:1)*(.45+.55*r)],
  laugh:(m,r)=>[r<.52?'sitCheer':r<.80?'sitLean':'sitTalk',(r-.5)*.5],
};
export const loud={still:.012,murmur:.20,laugh:.42};
/** Many throats laughing: short breaths of noise, close together, that die away. */
export function laughter(audio,much=1){
  const a=audio?.ctx?.state==='running'&&!audio.isMuted?audio:null;if(!a)return;const c=a.ctx,t0=c.currentTime;
  for(let v=0;v<7;v++){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=a._pinkBuf??a._whiteBuf;s.loop=true;f.type='bandpass';f.frequency.value=420+v*170;f.Q.value=4;g.gain.value=0;s.connect(f).connect(g).connect(a._masterGain);
    const rate=.17+.012*v,at=t0+.05*v,n=6+v%3;for(let i=0;i<n;i++){const t=at+i*rate,l=.11*much*(1-i/n);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(l,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+rate*.85)}
    s.start(at,Math.random());s.stop(at+n*rate+.2)}
}
/** One pebble into a jar. */
export function pebble(audio,wood=false){
  const a=audio?.ctx?.state==='running'&&!audio.isMuted?audio:null;if(!a)return;const c=a.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='triangle';o.frequency.setValueAtTime(wood?620:1240,t);o.frequency.exponentialRampToValueAtTime(wood?380:980,t+.06);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(a._masterGain);o.start(t);o.stop(t+.1);
}
