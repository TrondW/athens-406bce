// The hands at work in the side tasks (story-side.js): a goat in the thorns,
// winnowing, a well sweep, treading grapes, a stump under a pile of wood.
// Every one shows Lykos at the work from outside. Nothing can be failed; it
// can only take longer. Everything heard is also said in words.
import * as THREE from 'three/webgpu';
import {Hands} from './story-hands.js';
export {Scrawl} from './story-scrawl.js';
import {play,bleat} from './story-sounds.js';
import {work as words,spots,asides} from './story-side.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {load} from '../living/film-loads.js';
import {AGAIN,Armful,LAID,Basket,Bucket,DONE,POURED,TURN,WELL} from './story-tools.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};

class Work extends Hands{
  // Lykos at the work: where, turned to what, doing what. angles: where the
  // lens would like to stand, measured from his face.
  // swap: whoever of the town does this work here makes room; act: and Lykos
  // stands exactly where that one stood, unless he has a place of his own.
  constructor(story,done,{at,to,clip,things=[],lift=0,act=null,mine=false,swap=0,r=3,height=1.25,angles=[.75,-.75,1.2,-1.2,.4,-.4,1.7,-1.7,2.3,-2.3],fov=42,aim=.95}){
    super(story,done);const c=story.cast,w=this.xp.walker,own=act&&c.life?.people?.filter(p=>p.post&&!p.post.story&&(p.base===act||p.act===act)&&Math.hypot(p.x-at[0],p.z-at[1])<3).sort((a,b)=>Math.hypot(a.x-at[0],a.z-at[1])-Math.hypot(b.x-at[0],b.z-at[1]))[0];
    let y=c.ground(...at)+lift,yaw=Math.atan2(to[0]-at[0],to[1]-at[1]);if(own&&!mine){at=[own.x,own.z];y=own.y;yaw=own.yaw}this.swap=swap;this.own=own;this.at=at;this.y=y;this.yaw=yaw;this.fov=fov;
    if(story.hero)story.hero.away=!story.hero.plays?.(c,{works:true}); // he works himself (hero-scene.js); without a body of his own a townsman does
    c.place('lykos',{x:at[0],z:at[1],y,yaw,clip,who:story.names.lykos.who,things,ghost:true});c.look('lykos',null);
    const room=(x,z)=>{const g=w._groundYAt(x,z);return Math.abs(g-c.ground(...at))<1.2&&!w.collisionWorld?.resolveCapsule(x,z,g,.4,1.5,null).hitCount};
    let eye=null;for(const k of [1,.8,.62]){for(const a of angles){const x=at[0]+Math.sin(yaw+a)*r*k,z=at[1]+Math.cos(yaw+a)*r*k;if(room(x,z)){eye=[x,w._groundYAt(x,z)+height,z];break}}if(eye)break}
    this.eye=eye??[at[0]+Math.sin(yaw+.9)*r,y+height,at[1]+Math.cos(yaw+.9)*r];if(story.hero)story.hero.film=()=>this.film??={eye:{x:this.eye[0],y:this.eye[1],z:this.eye[2]},fov};this.aim=[at[0]+Math.sin(yaw)*.35,y+aim,at[1]+Math.cos(yaw)*.35];
    // The boy looks on from the side, never from behind him.
    if(c.has?.('mikon')){
      const m=c.head('mikon'),dx=at[0]-this.eye[0],dz=at[1]-this.eye[2],l=Math.hypot(dx,dz)||1,u=-dz/l,v=dx/l,off=(m.x-at[0])*u+(m.z-at[1])*v;
      if(Math.hypot(m.x-at[0],m.z-at[1])<6&&Math.abs(off)<1.6)for(const k of [off<0?-1:1,off<0?1:-1]){
        const x=at[0]+u*k*1.75+dx/l*.7,z=at[1]+v*k*1.75+dz/l*.7;if(room(x,z)){c.stay?.('mikon');c.place('mikon',{x,z,yaw:Math.atan2(at[0]-x,at[1]-z),clip:'idle'});break}}
    }
    this.room();
    this.root=new THREE.Group();this.root.name='story work';story.xp.engine.addWorld(this.root);this.since=1;
  }
  // Nobody in the lens, and nobody in his place. People walk: ask again.
  room(){
    const c=this.story.cast,[x,z]=this.at,e=this.eye,keep=new Set([...c.people?.values()??[]].map(s=>s.p));c.clearView?.({x:e[0],y:e[1],z:e[2]},{x,y:this.y+.9,z},['lykos'],[]);
    for(const p of c.life?.people??[]){if(keep.has(p)||!p.shown)continue;const d=Math.hypot(p.x-x,p.z-z);if(p===this.own||d<this.swap||Math.hypot(p.x-e[0],p.z-e[2])<2.1){p.shown=false;c.hidden.push(p)}}
    this.roomAt=this.t+.4;
  }
  look(dt,push=.14){
    if(this.t>this.roomAt)this.room();
    const k=this.xp.settings.motion==='off'?0:ease(this.t/24)*push,e=this.eye,a=this.aim;this.xp._place(e.map((v,i)=>v+(a[i]-v)*k*(i===1?.3:1)),a,this.fov);
    const u=this.xp.engine.post?.uniforms;if(u?.focusBlend){u.focusDistance.value=Math.hypot(e[0]-a[0],e[1]-a[1],e[2]-a[2])*(1-k);u.focusBlend.value=1}
  }
  hero(clip,things){const c=this.story.cast,s=c.people?.get('lykos');if(things&&s?.p)s.p.own=things;c.clip('lykos',clip);if(s?.p&&!s.p.mix)s.p.time=.05}
  face(yaw){const s=this.story.cast.people?.get('lykos');if(s){s.yaw=yaw;if(s.p)s.p.yaw=yaw}}
  after(sec){this.over=this.t+sec;this.T.foot.classList.add('off')}
  close(){
    const s=this.story,c=s.cast;this.tool?.close();c.showAll?.();s.hero?.plays?.(null);c.remove('lykos');if(s.hero){s.hero.away=false;s.hero.film=null}
    this.root.removeFromParent();this.root.traverse(o=>{if(o.isMesh||o.isPoints){if(o.userData.own!==false)o.geometry.dispose();if(o.material!==this.goods&&!o.userData.lent)o.material.dispose()}});
    if(this.xp.engine.post?.uniforms?.inspectionLens)this.xp.engine.post.uniforms.inspectionLens.value=0;this.leave?.();
  }
  model(kind,id,x,y,z){const m=new THREE.Mesh(load(kind,id),this.goods??=goodsMaterial());m.userData.own=false;m.receiveShadow=true;m.position.set(x,y,z);this.root.add(m);return m}
  key(e){if(e.repeat)return;if(['KeyE','Space','Enter'].includes(e.code))this.act?.();else if(e.code==='Escape')this.end()}
  pad(act){if(act==='map_confirm')this.act?.();else if(act==='close_modal')this.end()}
}

// Dust, chaff, straw: a few hundred specks with a speed of their own.
class Specks{
  constructor(root,n,color,size){
    this.n=n;this.i=0;this.v=new Float32Array(n*3);this.life=new Float32Array(n);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-1e4),3));
    this.mesh=new THREE.Points(g,new THREE.PointsMaterial({color,size,sizeAttenuation:true,transparent:true,opacity:.8,depthWrite:false}));this.mesh.frustumCulled=false;root.add(this.mesh);
  }
  throw(o,n,speed,life){const p=this.mesh.geometry.attributes.position.array;for(let k=0;k<n;k++){const i=this.i++%this.n,s=speed();p.set([o[0]+(Math.random()-.5)*.4,o[1]+(Math.random()-.5)*.15,o[2]+(Math.random()-.5)*.4],i*3);this.v.set(s,i*3);this.life[i]=life*(.6+.6*Math.random())}}
  update(dt,wind,fall,floor){
    const a=this.mesh.geometry.attributes.position,p=a.array;for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;this.life[i]-=dt;const o=i*3;
      if(this.life[i]<=0){p[o+1]=-1e4;continue}
      this.v[o]+=(wind[0]-this.v[o])*dt*1.8;this.v[o+2]+=(wind[1]-this.v[o+2])*dt*1.8;this.v[o+1]-=fall*dt;p[o]+=this.v[o]*dt;p[o+2]+=this.v[o+2]*dt;p[o+1]=Math.max(floor+.015,p[o+1]+this.v[o+1]*dt);if(p[o+1]<=floor+.02){this.v[o]*=.9;this.v[o+2]*=.9}}
    a.needsUpdate=true;
  }
}

// ---- the goat with her horns in a thorn bush ----
export class Thorns extends Work{
  constructor(story,done){
    const g=story.sideLife?.goat,[x,z]=g?[g.x,g.z]:spots.goat,yaw=(g?.yaw??0)+1.35,at=[x+Math.sin(yaw)*.72,z+Math.cos(yaw)*.72];
    super(story,done,{at,to:[x,z],clip:'turnOver',r:2.7,height:1.0,aim:.62,fov:44});
    this.goat=g;this.n=0;this.still=true;this.turnAt=2.2;this.say(words.thorns.open);this.keys(['E','A','Free a branch',()=>this.act()]);
  }
  act(){
    if(this.over||this.since<1)return;this.since=0;
    if(!this.still){this.say(words.thorns.hurt);play(this.xp.audio,'snap');return}
    play(this.xp.audio,'snap');this.say(words.thorns.free[this.n++]);this.quiet=this.t+1.9;this.turnAt=this.t+.9;if(this.n>=4){this.freed=true;this.after(3.2)}
  }
  update(dt){
    this.t+=dt;this.since+=dt;const b=this.goat;
    if(!this.freed&&this.t>this.turnAt){this.still=!this.still;this.turnAt=this.t+(this.still?1.9:1.3)+Math.random()*.9;
      if(!this.still)bleat(this.xp.audio,.1,.10);if(this.t>(this.quiet??0))this.say(this.still?words.thorns.still:words.thorns.pull)}
    if(b){b.wantTurn=this.still?0:.5*Math.sin(this.t*9);b.wantPitch=this.still?.15:.35+.25*Math.sin(this.t*7);b.yaw+=((this.yaw0??=b.yaw)+(this.still?0:.09*Math.sin(this.t*11))-b.yaw)*Math.min(1,dt*14)}
    this.look(dt);if(this.over&&this.t>this.over)this.end();
  }
}

// ---- winnowing ----
export class Winnow extends Work{
  constructor(story,done){
    const [x,z]=spots.heap,at=[x-.35,z-1.15],off=[.93,-.36];
    super(story,done,{at,to:[x,z],clip:'tip',r:3.9,height:.95,aim:1.45,fov:48,swap:2.6,angles:[.5,-.5,.9,-.9,.1,1.5,-1.5]});
    this.wind=off;this.n=0;this.since=AGAIN;this.gustAt=3.4;this.blow=0;this.floor=this.y;this.chaff=new Specks(this.root,900,0xecd9a6,.042);this.grain=new Specks(this.root,420,0xc99a45,.032);this.straw=new Specks(this.root,120,0xe6cc8c,.05);
    this.tool=new Basket(this);this.say(words.winnow.open,'');this.keys(['E','A','Throw',()=>this.act()]);
  }
  act(){
    if(this.over||this.since<AGAIN||!this.tool.ready)return;this.since=0;const good=this.blow>.4;this.tool.throw();play(this.xp.audio,'toss');this.cast={good,t:this.t+.5};
  }
  _fly({good}){
    const o=[this.at[0]+Math.sin(this.yaw)*.46,this.y+1.12,this.at[1]+Math.cos(this.yaw)*.46],r=()=>Math.random()-.5;
    this.chaff.throw(o,170,()=>[r()*.9,1.1+Math.random()*1.2,r()*.9],good?3.2:1.6);this.grain.throw(o,80,()=>[r()*.45,1.9+Math.random()*.6,r()*.45],2.4);
    if(good){this.say(words.winnow.good[this.n++]);if(this.n>=words.winnow.good.length)this.after(3.6)}else this.say(words.winnow.bad[(this.bad=(this.bad??-1)+1)%2]);
  }
  update(dt){
    this.t+=dt;this.since+=dt;
    if(!this.over&&this.t>this.gustAt){this.gustAt=this.t+5.4+Math.random()*3;this.gust=this.t;play(this.xp.audio,'gust');this.told=false}
    // It comes from the edge: first the straw there, then the basket.
    const g=this.gust==null?-1:this.t-this.gust,was=this.blow;this.blow=g<0||g>3.6?0:ease((g-.7)/.6)*(1-ease((g-2.9)/.7));
    if(g>0&&g<2.6&&Math.random()<dt*38)this.straw.throw([this.at[0]-this.wind[0]*3.2+(Math.random()-.5)*2.4,this.floor+.06,this.at[1]-this.wind[1]*3.2+(Math.random()-.5)*2.4],1,()=>[2.2,.35+Math.random()*.4,-.8],2);
    if(g>.15&&!this.told){this.told=true;if(!this.over&&this.since>1.2)this.say(words.winnow.lift)}
    if(was>.05&&this.blow<=.05&&!this.over&&this.since>2.6)this.say(words.winnow.slack);
    if(this.cast&&this.t>this.cast.t){this._fly(this.cast);this.cast=null}
    this.tool.update(dt);
    const s=this.blow*3.1,w=[this.wind[0]*s,this.wind[1]*s];this.chaff.update(dt,w,this.blow>.2?1.9:4.6,this.floor);this.grain.update(dt,[w[0]*.06,w[1]*.06],7.5,this.floor);this.straw.update(dt,[2.6*this.wind[0]*clamp(g>0&&g<3?1:0),2.6*this.wind[1]*clamp(g>0&&g<3?1:0)],1.2,this.floor);
    this.look(dt);if(this.over&&this.t>this.over)this.end();
  }
}

// ---- the garden well: six measures, or not quite ----
export class Draw extends Work{
  constructor(story,done){
    const yard=story.xp.engine.scene?.getObjectByName?.('garden:yard-eridanos')?.position,[x,z]=yard?[yard.x,yard.z]:spots.well,out=spots.hermaios,l=Math.hypot(out[0]-x,out[1]-z),at=[x+(out[0]-x)/l*WELL.stands,z+(out[1]-z)/l*WELL.stands];
    super(story,done,{at,to:[x,z],clip:'tip',act:'draw',mine:true,swap:1.7,r:3.6,height:1.25,aim:.92,fov:46});
    // Her jar stands beside him, clear of the kerb: he turns to it with the bucket.
    const a=this.yaw+WELL.round,j=[at[0]+Math.sin(a)*WELL.jar,at[1]+Math.cos(a)*WELL.jar];this.jar=[j[0],story.cast.ground(...j),j[1]];
    this.model('head','hydria',this.jar[0],this.jar[1]-.05,this.jar[2]);
    this.water=new THREE.Mesh(new THREE.CircleGeometry(.047,20).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x1d2c30,roughness:.06,metalness:0}));this.root.add(this.water);this.drops=new Specks(this.root,160,0xcfe0e2,.018);
    this.stage='up';this.n=0;this.fill=0;this.tool=new Bucket(this);this.say(words.draw.open);this._keys();
  }
  _keys(){this.keys(['E','A',this.stage==='up'?'Pull the pole down':'Let it rise',()=>this.act()])}
  act(){
    if(this.over||this.since<.45||this.stage==='pour')return;this.since=0;
    if(this.stage==='up'){this.stage='down';this.depth=0;this.fill=0;this.say(words.draw.down);return this._keys()}
    const full=this.fill>.8;this.stage='pour';this.in=0;this.full=full;this.T.foot.classList.add('off');
  }
  update(dt){
    this.t+=dt;this.since+=dt;this.in=(this.in??0)+dt;const W=words.draw;
    if(this.stage==='down'){const d=this.depth;this.depth=Math.min(1,d+dt/1.5);if(d<1&&this.depth>=1){play(this.xp.audio,'dip');this.say(W.under)}
      if(this.depth>=1){const f=this.fill;this.fill=Math.min(1,f+dt/1.6);if(f<1&&this.fill>=1)this.say(W.full)}}
    if(this.stage==='pour'){
      if(this.in>POURED&&!this.poured){this.poured=true;
        if(!this.full)this.say(W.short);
        else{play(this.xp.audio,'pourin');this.n++;if(this.n<6)this.say(W.counts[this.n-1],this.n%2?'Hermaios':'Lysilla')}}
      if(this.poured&&this.n===6&&this.full&&this.in>POURED+1.2&&!this.ran){this.ran=true;this.say(W.over);play(this.xp.audio,'slop');this.after(4)}
      if(this.in>DONE&&!this.over){this.stage='up';this.poured=false;this.fill=0;this._keys()}
    }
    if(this.ran&&this.in<POURED+3.1&&Math.random()<dt*60)this.drops.throw([this.jar[0],this.jar[1]+.44,this.jar[2]],2,()=>[(Math.random()-.5)*.5,.1,(Math.random()-.5)*.5],1.1);
    this.drops.update(dt,[0,0],6,this.jar[1]);
    const turns=this.stage==='pour'&&this.in>TURN[0]&&this.in<TURN[1];if(turns!==!!this.turns){this.turns=turns;this.face(turns?this.yaw+WELL.round:this.yaw)}this.tool.update(dt);
    const h=Math.min(1,this.n/5.5);this.lvl=(this.lvl??0)+(h-(this.lvl??0))*Math.min(1,dt*1.2);this.water.visible=this.lvl>.86;this.water.position.set(this.jar[0],this.jar[1]+.31+.115*this.lvl,this.jar[2]);
    this.look(dt);if(this.over&&this.t>this.over)this.end();
  }
}

// ---- treading, to somebody else's tune ----
const tune=[0,3,1,4,2,4,1,3];
export class Tread extends Work{
  constructor(story,done){
    const [x,z]=spots.vat;
    super(story,done,{at:[x,z],to:[spots.euthykles[0],spots.euthykles[1]],clip:'tread',act:'tread',lift:.62,r:3.7,height:1.3,aim:.95,fov:47,angles:[.7,-.7,.3,-.3,1.2,-1.2,1.8,-1.8]});
    // Lykos has the rope of the man who made room for him. That man goes on, a
    // step further along, with his fists on his hips: three pairs of feet.
    const c=story.cast,mate=this.own&&c.life?.people?.find(p=>p!==this.own&&p.act==='tread'&&Math.hypot(p.x-this.own.x,p.z-this.own.z)<3);
    if(mate){const s=Math.sin(this.yaw),k=Math.cos(this.yaw),dx=mate.x-this.at[0],dz=mate.z-this.at[1],f=dx*s+dz*k;
      c.place('tread-3',{x:mate.x-s*(f+.1),z:mate.z-k*(f+.1),y:this.y,yaw:this.yaw,clip:'treadHips',who:{sex:'men',age:'adult',dress:'tunic',shod:false,cloth:0x8a7a55},ghost:true})}
    this._barefoot(story.hero);
    this.beat=.78;this.next=this.t+2.4;this.k=0;this.good=0;this.foot=null;this.say(words.tread.open);this.keys(['A','◀','Left foot',()=>this.step('L')],['D','▶','Right foot',()=>this.step('R')]);
  }
  /** Nobody treads grapes in sandals. They come off when bare feet are ready, a second after the first picture and behind the rim, and are on again at the cut. */
  _barefoot(hero){
    const body=hero?.scene&&hero.body,feet=body?.wardrobe?.wanted.feet;if(!feet||feet==='f-bare')return;let off,on;
    const bare=new Promise(r=>{off=r}),end=new Promise(r=>{on=r});this.shod=()=>{this.gone=true;on(true)};
    body.dress({feet:'f-bare'},{when:bare,ready:()=>off(!this.gone)}).then(done=>done&&body.dress({feet},{when:end}));
  }
  step(f){
    if(this.over)return;const near=Math.min(Math.abs(this.t-this.next),Math.abs(this.t-(this.last??-9))),ok=near<.24&&f!==this.foot&&this.t-(this.trod??-9)>.3;
    play(this.xp.audio,'squelch');this.trod=this.t;this.foot=f;
    if(ok){this.good++;this.miss=0;if(this.good%5===0){const i=this.good/5-1;if(i<words.tread.on.length)this.say(words.tread.on[i])}
      if(this.good>=28){this.after(3.4);this.say(words.tread.done)}}
    else if(++this.miss>=3){this.miss=0;this.say(words.tread.off)}
  }
  update(dt){
    this.t+=dt;if(this.t>=this.next){this.last=this.next;this.next+=this.beat;if(!this.over){this.xp.audio?.pluck?.(tune[this.k%8]);this.pulse=1}this.k++;if(this.k%8===0)this.beat=Math.max(.62,this.beat-.03)}
    // The beat can be seen as well as heard.
    this.pulse=(this.pulse??0)*Math.exp(-6*dt);this.T.foot.style.setProperty('opacity',(.62+.38*this.pulse).toFixed(2));
    const p=this.story.cast.people?.get('lykos')?.p;if(p)p.rate=1;
    this.look(dt,.1);if(this.over&&this.t>this.over)this.end();
  }
  leave(){this.shod?.();this.T.foot.style.removeProperty('opacity');this.story.cast.remove?.('tread-3')}
  key(e){if(e.repeat)return;if(['KeyA','ArrowLeft'].includes(e.code))this.step('L');else if(['KeyD','ArrowRight'].includes(e.code))this.step('R');else if(['KeyE','Space','Enter'].includes(e.code))this.step(this.foot==='L'?'R':'L');else if(e.code==='Escape')this.end()}
  pad(act){if(act==='map_prev')this.step('L');else if(act==='map_next')this.step('R');else if(act==='map_confirm')this.step(this.foot==='L'?'R':'L');else if(act==='close_modal')this.end()}
}

// ---- what is under the wood ----
export class Clear extends Work{
  constructor(story,done){
    const [x,z]=spots.stump,from=spots.archippos,l=Math.hypot(from[0]-x,from[1]-z),d=[(from[1]-z)/l,-(from[0]-x)/l],at=[x+d[0]*.95,z+d[1]*.95];
    super(story,done,{at,to:[x,z],clip:'turnOver',r:3.0,height:1.15,aim:.55,fov:44});
    this.n=0;this.brush=story.props.up.get('brush');
    const g=this.shoot=shoot(),e=[this.eye[0]-x,this.eye[2]-z],m=Math.hypot(...e)||1,r=edge(story.props.up.get('stump'),e[0]/m,e[1]/m)+.045,sx=x+e[0]/m*r,sz=z+e[1]/m*r;g.position.set(sx,story.cast.ground(sx,sz)-.004,sz);g.visible=false;this.root.add(g);
    this.tool=new Armful(this,this.brush,g);
    const c=words.clear;this.lines=[...c.wood,...c.earth];this.say(c.open);this.keys(['E','A','Lift the wood off',()=>this.act()]);
  }
  act(){
    if(this.over)return;const earth=this.n>=3;if(this.since<(earth?1.6:LAID)){if(earth&&this.since>.2)this.say(words.clear.slow);return}
    this.since=0;this.say(this.lines[this.n++]);play(this.xp.audio,earth?'hand':'wood');
    if(!earth)this.tool.lift(this.n-1);
    if(this.n===3)this.keys(['E','A','Brush the earth away',()=>this.act()]);
    if(this.n>=this.lines.length){this.tool.find();this.after(5.5)}
  }
  update(dt){
    this.t+=dt;this.since+=dt;this.tool.update(dt);
    if(this.over){const g=this.shoot.position,k=ease((this.t-this.over+5.5)/3);this.aim=[this.aim[0]+(g.x-this.aim[0])*k*dt*2,this.aim[1]+(g.y+.03-this.aim[1])*k*dt*2,this.aim[2]+(g.z-this.aim[2])*k*dt*2];this.fov+=(13-this.fov)*k*dt*1.6}
    this.look(dt);if(this.over&&this.t>this.over)this.end();
  }
  // Broken off with wood still on the stump, or an armful in the air: the rest is gone as well when he looks again.
  leave(){if(this.brush&&!(this.n>=3&&(this.n>3||this.since>LAID)))this.brush.aside=false}
}
// How far the stump's foot reaches in one direction.
function edge(group,dx,dz){
  let far=.40;const v=new THREE.Vector3();group?.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).multiply(o.scale);if(v.y<-.12||v.y>.22)continue;const c=Math.cos(group.rotation.y),s=Math.sin(group.rotation.y),x=v.x*c+v.z*s,z=v.z*c-v.x*s,r=x*dx+z*dz;if(r>0&&Math.abs(x*dz-z*dx)<.07)far=Math.max(far,r)}});
  return far;
}
// A shoot as long as a finger: a stem, two leaves, and a third half open.
export function shoot(){
  const g=new THREE.Group(),green=new THREE.MeshStandardMaterial({color:0x6f8a4a,roughness:.7,side:THREE.DoubleSide}),stem=new THREE.Mesh(new THREE.CylinderGeometry(.0028,.0042,.085,7),green);stem.position.y=.042;g.add(stem);
  const leaf=(y,a,tilt,s)=>{const p=[],idx=[],n=8;for(let i=0;i<=n;i++){const u=i/n,w=.0065*Math.sin(Math.PI*Math.pow(u,.8))*s;p.push(-w,u*.052*s,.004*Math.sin(u*2.6),0,u*.052*s,.0015,w,u*.052*s,.004*Math.sin(u*2.6));if(i)for(const k of [0,1]){const o=3*(i-1)+k;idx.push(o,o+1,o+3,o+1,o+4,o+3)}}
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setIndex(idx);b.computeVertexNormals();const m=new THREE.Mesh(b,green);m.position.y=y;m.rotation.set(tilt,a,0,'YXZ');g.add(m)};
  leaf(.058,.4,.85,1);leaf(.062,3.5,.8,.95);leaf(.082,1.9,.22,.62);return g;
}

// ---- what goes with him between the places: a goat behind, a jar in the hand ----
export class SideLife{
  constructor(story){this.story=story;this.callIn=2}
  led(s){return s.lead!=='goat'||!!this.goat&&this.near<7}
  _goat(want){
    const herds=globalThis.__FOLK?.herds;if(want&&!this.goat&&herds?.add){
      const S=this.story,p=S.xp.walker.worldPos,led=S.quests.step('goat')?.id==='lead',at=led&&Math.hypot(p.x-spots.goat[0],p.z-spots.goat[1])>30?[p.x-1.6,p.z-1.2]:spots.goat;
      this.goat=herds.add('goat_standing',at[0],at[1],.9,8.3,{coat:[.10,.055,.030,.80,0]});this.near=99;
    }else if(!want&&this.goat){
      // She stays with the others when she is home.
      if(!this.story.quests.done('goat')&&this.story.quests.step('goat')?.id!=='back'&&this.story.quests.step('goat')?.id!=='count'){const i=herds?.herd.indexOf(this.goat)??-1;if(i>=0)herds.herd.splice(i,1)}
      else{this.goat.home=[this.goat.x,this.goat.z]}
      this.goat=null;
    }
  }
  update(dt){
    const S=this.story,Q=S.quests,step=Q.step('goat')?.id,on=Q.state.step.goat!==undefined;this._goat(on&&(step==='seek'||step==='lead'));
    const w=S.xp.walker,p=w.worldPos,b=this.goat;
    if(b){
      const dx=p.x-b.x,dz=p.z-b.z,d=this.near=Math.hypot(dx,dz);
      if(step==='seek'&&!S.holds.size){
        this.callIn-=dt;if(this.callIn<0&&d<90){this.callIn=d<9?7:5.5;const a=Math.atan2(-dx,-dz),f=Math.atan2(w.lookDir.x,w.lookDir.z),o=Math.atan2(Math.sin(a-f),Math.cos(a-f));
          bleat(S.xp.audio,-Math.sin(o),.12*Math.min(1,9/Math.max(6,d))+.015);const B=asides.bleat,side=Math.abs(o)<.45?B.ahead:Math.abs(o)>2.4?B.behind:o>0?B.left:B.right;S.aside(d<6?B.near:(d<32?B.mid:B.far)+side,3)}
        if(d<14)b.wantTurn=.35*Math.sin(S.t*3);
      }
      if(step==='lead'&&!S.holds.size){
        const v=Math.hypot(w.velocity?.x??0,w.velocity?.z??0);if(v>2.9&&d<12)this.stop=S.t+2.6;
        if(this.stop>S.t){if(!this.saidRun||S.t-this.saidRun>14){this.saidRun=S.t;S.aside(asides.run,4)}}
        else if(d>13){if(d<45&&(!this.saidLost||S.t-this.saidLost>16)){this.saidLost=S.t;S.aside(asides.lost,4)}}
        else if(d>1.9){const pace=Math.min(2.3,.5+(d-1.7)*1.1),t=Math.atan2(Math.sin(Math.atan2(dx,dz)-b.yaw),Math.cos(Math.atan2(dx,dz)-b.yaw)),k=pace*Math.max(.12,Math.cos(Math.min(1.4,Math.abs(t))));b.goal=null;b.home=[b.x,b.z];b.yaw+=clamp(t*3,-2.4,2.4)*dt;b.speed=k+3*dt;b.x+=Math.sin(b.yaw)*k*dt;b.z+=Math.cos(b.yaw)*k*dt}
      }
    }
    // Water answers to every jerk of the hand.
    const F=S.state.flags;if(S.state.items.includes('hydria')&&!S.holds.size&&w.active){
      const vx=w.velocity?.x??0,vz=w.velocity?.z??0,v=Math.hypot(vx,vz),j=Math.min(40,Math.hypot(vx-(this.vx??vx),vz-(this.vz??vz))/Math.max(dt,.004));this.vx=vx;this.vz=vz;this.jerk=(this.jerk??0)+(j-(this.jerk??0))*Math.min(1,dt*7);
      const loss=(v>2.7?.055*(v-2.2):0)+(v>1&&this.jerk>9?.03*(this.jerk-9)/9:0);
      if(loss>0){F.jarLevel=Math.max(.12,(F.jarLevel??1)-loss*dt);this.lost=(this.lost??0)+loss*dt;if(this.lost>.06&&S.t>(this.slopAt??0)){this.lost=0;this.slopAt=S.t+7;play(S.xp.audio,'slop');S.aside(asides.slop[(this.slops=(this.slops??-1)+1)%3],3.5)}}
      F.jarFull=(F.jarLevel??1)>.82?'full':F.jarLevel>.45?'half':'low';
    }
  }
  clear(){const h=globalThis.__FOLK?.herds?.herd,i=h?.indexOf(this.goat)??-1;if(i>=0)h.splice(i,1);this.goat=null}
}
