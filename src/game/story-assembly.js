// The Assembly on the Pnyx, for Act 5: some seven hundred of the six thousand,
// sitting on the bare hillside, who grow quiet, shout and put up their hands.
// They are drawn by the crowd's own table (folk.js) and stand in no list of
// the town's, so they cost its clock nothing. The hill's shape follows
// src/arch/pnyx.js; sitting on the ground, the herald's question, the show of
// hands and the presidents' bench are attested (Aristophanes, Acharnians
// 17-59; Xenophon, Hellenika 1.7). Who sits where is invented.
import {makeLook} from '../living/folk-wardrobe.js';
import {hill,toward,bema,centre} from './hill-frame.js';
import {people as names} from './story-text.js';
import {crowd} from './story-sounds.js';
const random=seed=>{let t=seed>>>0;return ()=>{t=t+0x6D2B79F5|0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return ((r^r>>>14)>>>0)/4294967296}};

export const seat=[-2.2,8];
// Who has a place of his own: [u, v, attitude, looks at u, v, on the platform].
const own={
  neighbour:[-1.15,7.75,'ground',0,18],stick:[-2.5,6.85,'ground',0,18],
  'cloak-1':[4.6,10.4,'ground',0,18],'cloak-2':[5.7,10.5,'ground',0,18],
  herald:[1.85,18.75,'idle',0,6,true],sokrates:[-5.90,19.585,'sit',0,8],
  'president-1':[-5.12,19.48,'sit',0,8],'president-2':[-4.42,19.39,'sit',0,8],'president-3':[4.18,19.79,'sit',0,8],
  'general-1':[10.2,17.2,'idle',0,6],diomedon:[11.3,17.5,'idle',0,6],'general-3':[12.4,17.1,'idle',0,6],
  'general-4':[13.5,17.6,'idle',0,6],'general-5':[14.5,17.2,'idle',0,6],'general-6':[15.6,17.6,'idle',0,6],
};
const speakers=new Set(['stranger','euryptolemos','menekles']);
// Lens, target, angle, in the hill's frame; heights above the ground there.
const lenses={
  hill:[[-15,5.2,-12],[3,.4,16],50],crowd:[[-1.9,2.5,20.4],[1.6,.9,4],56],platform:[[2.6,1.45,10.8],[.35,1.75,17.98],27],
  presidents:[[-1.7,1.5,13.6],[-4.75,1.02,19.4],32],hands:[[9.5,3.3,16.6],[-3,.7,3.5],50],generals:[[-1.6,1.55,9.4],[12.6,1.35,17.4],21],
  'cloak-1':[[2.7,1.1,13.4],[4.75,.92,10.4],27],'cloak-2':[[2.7,1.1,13.4],[4.95,.92,10.4],27],sokrates:[[-7.6,1.15,15.7],[-5.5,1.02,19.4],36],beside:[[-4.4,1.15,10.4],[-1.8,.98,7.7],36],
  far:[[-1.7,1.5,5.6],[11.2,1.45,17.5],25],
};

// Where he sits, the lens is always down the slope from him, looking up.
const seated={two:[[-1.5,1.2,11.1],[-1.68,.80,7.9],33],neighbour:[[-2.0,1.0,9.35],[-1.15,.86,7.75],36],lykos:[[-1.35,.98,9.6],[-2.2,.86,8],36],over:[[-3.0,1.12,7.35],[-1.15,.84,7.75],40]};

export class Assembly{
  constructor(story){
    this.story=story;this.cast=story.cast;this.men=[];this.t=0;this.mood='low';this.dice=random(406);this.plan=this._plan();this.sitting=new Map([['neighbour','ground'],['stick','ground'],['cloak-1','ground'],['cloak-2','ground'],['sokrates','sit'],['president-1','sit'],['president-2','sit'],['president-3','sit']]);
    this.sound=crowd(story.xp.audio);this.sound.level(.10);
  }
  // The two benches can be stood on, so what is asked for behind the platform
  // is the floor they stand on, a step in front of them.
  ground(u,v){return this.cast.ground(...hill(u,v>18.8&&Math.abs(u)>2.4?18.3:v))}
  height(place){return place==='platform'?this.ground(3.6,17.6)+bema.high:null}
  spot(place){const [u,v]=place==='platform'?[-.1,bema.v]:seat;return [...hill(u,v),place==='platform'?toward(u,v,.6,4):toward(u,v,0,18)]}
  _plan(){
    const d=this.dice,out=[],clear=[seat,...Object.values(own)];
    for(let row=0,v=13;v>-19&&out.length<740;v-=1.24+.012*row,row++)for(let u=-26;u<=26;u+=.98){
      const U=u+(d()-.5)*.34+(row%2)*.45,V=v+(d()-.5)*.42,k=d();
      // One way through, up from the platform past his place.
      if(Math.abs(U+3.35)<.62||k>(v>4?.93:v>-6?.80:.62))continue;
      if(clear.some(p=>Math.hypot(p[0]-U,p[1]-V)<.92))continue;
      out.push([U,V,d(),d(),d()]);
    }
    return out;
  }
  _raise(n){
    const folk=this.cast.folk,life=this.cast.life;if(!folk||!life)return;
    if(!this.list){
      // The town's own idlers go home for the day.
      const all=this.old=life.everyone,men=this.men,near=p=>Math.hypot(p.x-centre[0],p.z-centre[1])<48;
      this.list=life.everyone=eye=>{const l=all(eye).filter(p=>p.post?.story||!near(p));for(const m of men)l.push(m);return l};
    }
    for(;n&&this.men.length<this.plan.length;n--){
      const i=this.men.length,[u,v,a,b,c]=this.plan[i],[x,z]=hill(u,v),stands=v<-9&&a<.24;
      const look=makeLook(folk,{seed:4060+i*7.3,sex:'men',age:b<.24?'elder':b<.44?'youth':'adult',dress:c<.60?'himation':'tunic'}),act=stands?'idle':a<.17?'squat':'ground';
      this.men.push({id:'hill:'+i,look,x,z,y:this.cast.ground(x,z),yaw:toward(u,v,(a-.5)*2,18)+(c-.5)*.35,shown:true,act,was:act,base:act,time:c*9,wasTime:0,mix:0,walk:0,phase:0,pitch:0,lean:(b-.5)*.06,twist:0,gaze:(a-.5)*.5,sit:0,rest:0,
        wantGaze:0,wantPitch:0,eyes:0,watching:null,post:{story:true},own:[],things:look.things,vote:b*.62+a*.38,slow:c,stands,v});
    }
  }
  /** Before a scene: he is put where it happens. */
  enter(place){
    if(!place)return;for(let i=1;i<8;i++)this.cast.remove('goer-'+i);const w=this.story.xp.walker,[x,z,yaw]=this.spot(place);w.enterAt(x,z,yaw+Math.PI,-.02);
    this._own();
  }
  _own(){
    for(const [id,[u,v,clip,U,V,up]] of Object.entries(own)){
      if(this.cast.has(id)||this.gone?.has(id))continue;const [x,z]=hill(u,v);
      this.cast.place(id,{x,z,y:up?this.height('platform'):clip==='sit'?this.ground(u,v):null,yaw:toward(u,v,U,V),clip,who:names[id].who,ghost:true});
    }
  }
  speaks(who){
    if(who!==this.up&&speakers.has(who)){
      if(this.up)this.cast.remove(this.up);this.up=who;const [x,z]=hill(-.15,bema.v);
      this.cast.place(who,{x,z,y:this.height('platform'),yaw:toward(-.15,bema.v,0,5),clip:'talk',who:names[who].who,ghost:true});
    }
  }
  _act(m,act,wait=0){if(m.want!==act){m.want=act;m.when=this.t+wait}}
  stage(name){
    const d=this.dice,C=this.cast;this.mood=name;
    this.sound.level({silent:0,still:.012,low:.10,roar:.62,hands1:.10,hands2:.07,yield:.5,leave:.05,gone:0}[name]??.08);
    for(const m of this.men){
      const calm=m.stands?'idle':'ground',k=d();
      if(name==='roar')this._act(m,k<.17?'shout':k<.40?(m.stands?'handUp':'groundHand'):k<.48?'talk':calm,1.5*d()+Math.max(0,m.v+18)*.02);
      else if(name==='yield')this._act(m,k<.10?'shout':k<.25?'groundHand':calm,d());
      else if(name==='hands1'||name==='hands2'){const share=name==='hands1'?.575:.485;this._act(m,m.vote<share?(m.stands?'handUp':'groundHand'):calm,.1+1.0*m.slow+(m.vote>share-.09?.7:0))}
      else this._act(m,m.act==='squat'?'squat':calm,(name==='silent'?.6:1.6)*d());
      if(name==='silent'||name==='leave'||name==='gone')m.look2=.6;
    }
    this.gone??=new Set();
    // One after another they get up and stand a step before the bench. Whoever
    // reads fast finds them standing: only one man still sits.
    const rise=(id,cut)=>{
      if(!C.has(id)||this.over||this.gone.has(id))return;this.gone.add(id);this.sitting.delete(id);C.clip(id,'idle');(this.rising??=[]).push({id,t:cut?1:0});
    };
    if(name==='yield')this.yielded=true;
    if(name==='yield')['president-3','president-2','president-1'].forEach((id,i)=>setTimeout(()=>rise(id),350+i*1100));
    if(name==='still'&&this.yielded)for(const id of ['president-1','president-2','president-3'])rise(id,true);
    if(name==='leave')['general-6','general-5','general-4','general-3','general-1'].forEach((id,i)=>{C.walk(id,[hill(19+(4-i)*1.1,17.4),hill(31,14.5),hill(40,18)],{pace:.72})});
    if(name==='gone'){this.gone.add('diomedon');C.walk('diomedon',[hill(19,17.4),hill(31,14.5),hill(40,18)],{pace:.72})}
  }
  view(kind,place){
    // The man with the stick sits, Lykos stands before him: from whichever side
    // his hip is not in the picture.
    if(kind==='stick'&&this.cast.has('stick')&&this.cast.has('lykos')||kind==='stick'&&this.story.xp?.walker){
      const S=this.cast.head('stick'),w=this.story.xp.walker.worldPos,L=this.cast.has('lykos')?this.cast.head('lykos'):w,front=toward(...own.stick.slice(0,2),0,18),y=this.ground(...own.stick);let best=null;
      for(const a of [-1.25,-.95,-.65,-.35,.35,.65,.95,1.25]){const x=S.x+Math.sin(front+a)*2.1,z=S.z+Math.cos(front+a)*2.1,k=Math.max(0,Math.min(1,((L.x-x)*(S.x-x)+(L.z-z)*(S.z-z))/4.41)),d=Math.hypot(x+(S.x-x)*k-L.x,z+(S.z-z)*k-L.z);const v=Math.min(1.3,d)-.12*Math.abs(a);if(!best||v>best.v)best={v,x,z}}
      const aim={x:S.x,y:y+.80,z:S.z};return {eye:{x:best.x,y:y+1.02,z:best.z},aim,focus:aim,fov:33,soft:true};
    }
    const near=place==='seat'?seated[kind]:null,l=near??lenses[kind];if(!l)return null;const at=([u,h,v])=>{const [x,z]=hill(u,v);return {x,y:this.ground(u,v)+h,z}};
    if(kind==='platform'&&this.upright)return null;
    const eye=at(l[0]),aim=at(l[1]);if(kind==='crowd')eye.y=this.height('platform')+2.15;
    return {eye,aim,focus:aim,fov:l[2],soft:!!near};
  }
  // Nobody of the seven hundred may sit in front of the lens.
  clear(a,b){
    for(const m of this.hid??[])m.shown=true;this.hid=[];const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,far=Math.sqrt(l);
    for(const m of this.men){
      const t=Math.max(0,Math.min(1,((m.x-a.x)*dx+(m.z-a.z)*dz)/l)),d=Math.hypot(a.x+dx*t-m.x,a.z+dz*t-m.z),line=a.y+(b.y-a.y)*t,top=m.y+(/^(ground|squat)/.test(m.act)?1.15:1.85);
      // Close to the lens, nor anywhere in the near half of the picture.
      const mx=m.x-a.x,mz=m.z-a.z,r=Math.hypot(mx,mz),wide=r<2.2&&far<4.5&&(mx*dx+mz*dz)/(r*far||1)>.78;
      if(r<1.05&&top>a.y-.5||wide||d<Math.min(.62,.4+.03*far)&&top>line-.25&&t<.97){m.shown=false;this.hid.push(m)}
    }
  }
  update(dt){
    this.t+=dt;if(!this.set&&this.cast.life){this.set=true;this._own()}if(this.men.length<this.plan.length)this._raise(24);
    for(const m of this.men){
      m.time+=dt*(.85+.3*m.slow);if(m.mix>0){m.wasTime+=dt;m.mix=Math.max(0,m.mix-dt/.55)}
      if(m.want&&this.t>m.when){const a=m.want;m.want=null;if(a!==m.act){m.was=m.act;m.wasTime=m.time;m.act=m.base=a;m.mix=1;m.time=m.slow*4}}
    }
    // Up from the bench: the weight comes forward over the feet.
    for(const r of this.rising??[]){
      r.t=Math.min(1,r.t+dt/.9);const [u,v]=own[r.id],k=r.t*r.t*(3-2*r.t),[x,z]=hill(u,v-.62*k);
      this.cast.place(r.id,{x,z,y:this.ground(u,v),yaw:toward(u,v,0,8),clip:'idle',who:names[r.id].who,ghost:true});
    }
    this.rising=this.rising?.filter(r=>r.t<1);
    this.sound.update?.(dt);
  }
  end(){
    if(this.over)return;this.over=true;this.sound.stop();const life=this.cast.life;if(life&&life.everyone===this.list)life.everyone=this.old;
    for(const id of [...Object.keys(own),...speakers])this.cast.remove(id);this.men.length=0;
  }
}
