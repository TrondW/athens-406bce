// What the townspeople do. Everyone within a hundred metres of the visitor is
// a person with a place to go or something to do. Walkers follow the streets
// and steer: they turn at a human rate, look ahead, step aside for each other
// and never slide or jump. People at work, talking or resting keep to a spot
// that was tested against the city's walls and goods before they took it.
//
// The daily round (full streets in the morning, a rest after noon, a second
// life before supper) follows the market hours of the comic poets, e.g.
// Aristophanes, Eccl. 372ff. and Xenophon, Mem. 1.1.10. How many people stand
// where is conjecture.
import {footing,refuge} from './footing.js';
import {setLens} from './lens.js';
import {makeLook,random} from './folk-wardrobe.js';
import {stepFeet,seedOf} from './folk-feet.js';
import {createJostle,untouched} from './jostle.js';
import {seemly} from './folk-pose.js';
import {landing} from './beach-folk.js';
import {outdoors,abroad,inSeason,turnout,wrapUp} from './outdoors.js';
import {RISE} from './folk-clips.js';
import {GAIT,mannerOf,change,tread,graspOf,climb,setOff,halt,go} from './folk-gait.js';

const REACH=96,LEAVE=112;
const wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const table=(rows)=>h=>{h=((h%24)+24)%24;const i=rows.findIndex(r=>r[0]>h),[a,b]=[rows[i-1],rows[i]];return a[1]+(b[1]-a[1])*(h-a[0])/(b[0]-a[0])};
const ashore=table([[0,0],[4.9,0],[5.5,.35],[9,.40],[12,.2],[16,.35],[18.4,.3],[19.4,0],[24.01,0]]);
export const bustle={
  street:table([[0,.03],[4.8,.06],[6,.45],[7.5,.95],[11,1],[12.5,.72],[14,.42],[15.4,.55],[16.8,1],[18.4,.9],[19.6,.45],[21.5,.12],[24.01,.03]]),
  work:table([[0,0],[5.4,.05],[6.8,.85],[11.4,1],[12.8,.4],[14.6,.35],[15.8,.9],[18,.75],[19.3,.12],[20.5,0],[24.01,0]]),
  rest:table([[0,0],[6,.15],[8,.6],[11,.75],[14,.9],[17,1],[19,.95],[20.4,.35],[22,.04],[24.01,0]]),
  watch:()=>1,
  // Whoever minds a shut market goes his round from dusk to first light.
  nightwatch:table([[0,1],[5,1],[5.7,0],[19.2,0],[19.9,1],[24.01,1]]),
  // The Assembly met at dawn and was over by the heat of the day; see assembly.js.
  assembly:table([[0,0],[5.7,0],[6.8,1],[12.1,1],[12.9,0],[24.01,0]]),
  quiet:table([[0,0],[6,.1],[6.8,0],[12.4,0],[13.4,.5],[17,1],[19,.9],[20.4,.3],[22,0],[24.01,0]]),
  noon:table([[0,0],[11.1,0],[11.8,1],[15,1],[15.7,0],[24.01,0]]),
  // Households: talk before noon, work by daylight, wine after dark, sleep.
  forenoon:table([[0,0],[7.4,0],[8,1],[12,1],[12.8,0],[24.01,0]]),
  daylight:table([[0,0],[6.2,0],[6.8,1],[18,1],[18.8,0],[24.01,0]]),
  evening:table([[0,0],[17.8,0],[18.5,1],[22.8,1],[23.5,0],[24.01,0]]),
  // The women of the houses fetch water in the cool of the morning and again before supper, and are home by dusk.
  water:table([[0,0],[5.4,0],[6.4,1],[10.8,1],[12.4,.6],[15,.5],[16.4,1],[18.4,.8],[19.2,0],[24.01,0]]),
  // A wine shop has guests from the morning until late.
  tavern:table([[0,0],[7.2,0],[7.8,1],[22.4,1],[23.2,0],[24.01,0]]),
  abed:table([[0,1],[9,1],[9.6,0],[21.8,0],[22.6,1],[24.01,1]]),
  // The beach at Zea: everybody on the morning the ships come home, a third of them on another day.
  landing:h=>landing.on?1:ashore(h),
  show:table([[0,0],[5.8,0],[7,1],[18.6,1],[19.8,0],[24.01,0]]),
};

/** The streets as walkable lines that know their neighbours. */
export function streetNet(list){
  const streets=list.filter(s=>s.pts?.length>1).map((s,i)=>{
    const cum=[0];for(let k=1;k<s.pts.length;k++)cum.push(cum[k-1]+Math.hypot(s.pts[k][0]-s.pts[k-1][0],s.pts[k][1]-s.pts[k-1][1]));
    return {id:s.id,i,pts:s.pts,width:s.width??4,cum,total:cum.at(-1),weight:s.weight??1,style:s.style,basis:s.basis,joins:null};
  }).filter(s=>s.total>4);
  const at=(s,d,out={})=>{
    d=clamp(d,0,s.total);let k=1;while(k<s.cum.length-1&&s.cum[k]<d)k++;
    const a=s.pts[k-1],b=s.pts[k],n=s.cum[k]-s.cum[k-1]||1,t=(d-s.cum[k-1])/n;
    out.x=a[0]+(b[0]-a[0])*t;out.z=a[1]+(b[1]-a[1])*t;out.tx=(b[0]-a[0])/n;out.tz=(b[1]-a[1])/n;return out;
  };
  // Points every twelve metres, in cells of fifty.
  const grid=new Map(),samples=[],key=(x,z)=>Math.floor(x/50)*4096+Math.floor(z/50);
  for(const s of streets)for(let d=Math.min(6,s.total/2);d<s.total;d+=12){
    const p=at(s,d);p.s=s;p.d=d;p.id=samples.length;samples.push(p);
    const k=key(p.x,p.z);(grid.get(k)??grid.set(k,[]).get(k)).push(p);
  }
  const near=(x,z,r,visit)=>{for(let i=Math.floor((x-r)/50);i<=Math.floor((x+r)/50);i++)for(let j=Math.floor((z-r)/50);j<=Math.floor((z+r)/50);j++)
    for(const p of grid.get(i*4096+j)??[])if((p.x-x)**2+(p.z-z)**2<r*r)visit(p)};
  /** Streets that can be entered from one end of this one. */
  const joins=(s,end)=>{
    s.joins??=[null,null];
    return s.joins[end]??=(()=>{
      const p=at(s,end?s.total:0),best=new Map();
      near(p.x,p.z,26,q=>{
        if(q.s===s)return;
        for(let d=Math.max(0,q.d-12);d<=Math.min(q.s.total,q.d+12);d+=1.5){
          const r=at(q.s,d),n=Math.hypot(r.x-p.x,r.z-p.z);
          if(n<(best.get(q.s)?.n??(q.s.width+s.width)/2+1.6))best.set(q.s,{s:q.s,d,n});
        }
      });
      return [...best.values()];
    })();
  };
  return {streets,samples,at,near,joins};
}

/** How people stand about, by what they wear or hold. */
export const ways={robe:['clasp','stand','folded','standR','behind','chin'],tunic:['hip','stand','standR','folded','behind','clasp'],women:['folded','clasp','standR','stand','chin','hip'],laden:['stand','standR','hip']};
/** The ground under the lower foot of somebody who squats or sits on a slope: his legs are not planted one by one (folk-feet.js). */
export const lowest=(p,ground)=>{
  const k=p.look.tall,s=Math.sin(p.yaw),c=Math.cos(p.yaw),front=/^squat/.test(p.act)?.13:.60;
  return Math.min(ground(p.x,p.z),...[[.19,front],[-.19,front],[.15,-.03],[-.15,-.03]].map(([u,v])=>ground(p.x+k*(c*u+s*v),p.z+k*(c*v-s*u))));
};
export function createTownLife(folk,{net,posts,residents=[],collision,ground,hour,player,camera,herds=null,seed=406,throng=1,bump=null}){
  let dice=random(seed),rolls=0;const roll=()=>dice(++rolls%99991+.37);
  const people=[],walkers=new Set(),cells=new Map(),q={},r={};
  const stats={walkers:0,posts:0,refused:{}};
  let probing=false,refresh=0,lastX=NaN,lastZ=NaN,lastHour=NaN,serial=0;
  const asks={x:0,z:0},hit=(x,z,y,radius,height=1.6)=>{probing=true;asks.x=x;asks.z=z;collision.crowd=asks;try{return collision.resolveCapsule(x,z,y,radius,height)}finally{probing=false;collision.crowd=null}};

  function person(look,extra){
    const p={id:serial++,look,x:0,y:0,z:0,yaw:0,shown:true,act:'idle',was:'idle',time:0,wasTime:0,mix:0,walk:0,phase:0,
      pitch:0,lean:0,twist:0,gaze:0,sit:0,rise:0,things:look.things,rest:0,wantGaze:0,wantPitch:0,eyes:0,watching:null,
      // What he comes to need later is named here at once: with everybody made alike the engine finds each value without a search,
      // which is a good part of the cost of a crowd. The numbers are what the code takes for a missing one.
      grasp:null,manner:null,base:null,drift:0,dip:0,gazeV:0,pitchV:0,lead:0,planted:false,feet:null,move:undefined,hang:undefined,hem:undefined,fade:.5,next:null,walker:false,s:null,dir:0,d:0,lane:0,home:0,dodge:0,speed:0,wait:0,think:0,
      n:0,mount:null,herd:null,girth:.36,gait:undefined,pace:0,merry:false,how:null,bears:null,kind:null,hand:-1,free:0,going:false,fresh:false,stride:1,toward:0,spin:0,trod:1,floor:undefined,slows:false,mine:false,stop:0,ready:0,hasty:false,
      hailing:0,hailed:0,high:0,telling:0,yes:0,deep:0,nod:0,near:false,tight:false,toLane:undefined,say:0,beat:undefined,rests:undefined,stuck:0,with:null,role:undefined,off:0,back:0,offNow:undefined,backNow:0,ahead:0,file:false,mates:null,
      word:undefined,halts:undefined,speaks:null,post:null,member:0,seat:false,sits:undefined,fidget:undefined,up:null,rate:1,hold:0,exact:false,ease:undefined,lull:0,way:0,faced:null,past:0,spell:undefined,stops:null,stood:0,skipping:false,
      heed:0,soft:0,round:null,resident:null,answers:false,step:null,moved:false,
      ...extra};
    // By a shoulder (jostle.js). Put here and not above: the engine gives up on a literal of 128 names and then searches for each,
    // which makes everybody half as dear again. Any further name belongs down here as well.
    p.struck=untouched();return p;
  }
  const clips=p=>folk.sexes[p.look.sex].clips;
  // One movement goes over into the next. A change of stance takes longer than
  // a gesture. Whoever changes his mind on the way goes back the way he came.
  function setAct(p,act,time=null){
    if(!clips(p)[act])act=/^sit/.test(act)?'sit':'idle'; // the women have one way of sitting: nobody stands up in her bench for want of another
    act=seemly(p.look,act,p.id*.37,p.grasp&&p.post?.people?.[p.member]?.things?.[0]);
    if(p.act===act&&time===null)return;
    const gait=GAIT.test(act),fade=gait||GAIT.test(p.act)?.45:p.seat?1.1:/^(talk|listen)$/.test(act)?.8:p.base==='idle'?1.35:.6;
    if(p.mix>.12&&act===p.was&&(time===null||gait)){
      const t=p.time;p.was=p.act;p.act=act;p.time=gait&&time!==null?time:p.wasTime;p.wasTime=t;p.mix=1-p.mix;p.fade=fade;return;
    }
    if(p.mix>.12&&!gait&&time===null&&!GAIT.test(p.act)){p.next=act;return}
    p.was=p.act;p.wasTime=p.time;p.mix=1;p.fade=fade;p.next=null;p.act=act;p.time=time??roll()*clips(p)[act].seconds*.8;
  }
  /** Between two movements. Returns true when one is waiting to follow. */
  function blend(p,dt){
    if(p.run>0&&GAIT.test(p.act))return; // go() in folk-gait.js moves the share of the run
    if(p.mix>0){if(!GAIT.test(p.was))p.wasTime+=dt*(p.rate??1);p.mix=Math.max(0,p.mix-dt/(p.next||p.hasty?.3:p.fade??.5))}
    if(!p.mix&&p.next){const act=p.next;p.next=null;setAct(p,act)}
  }
  /** Going, standing and all between. want: the speed he would have now; brake: how hard he may stop. */
  function pace(p,want,dt,brake=1.6){
    if(p.going&&p.move){const {grade,fore}=p.move;want*=climb(Math.abs(fore)>Math.abs(grade)?fore:grade)}
    if(!p.going){
      if(p.speed>0)return p.speed=halt(p,dt,brake,brake+1.3,p.round?.08:.25); // he is coming to rest
      p.speed=0;
      if(!(want>0)){p.ready=0;p.hasty=false;return 0}
      // Before the first step the weight goes over to the other foot.
      p.hasty=true;p.ready=(p.ready??0)+dt;const b=p.move;if(b){b.over=b.load>.5?1:-1;b.wait=1.2}
      if(p.ready<(p.manner?.pause??.24)||p.mix>.02)return 0;
      p.ready=0;p.going=true;p.hasty=false;setAct(p,p.gait,setOff(p,folk.sexes[p.look.sex],p.gait));
    }
    if(want>0){p.rest=NaN;p.speed+=clamp(want-p.speed,-brake*dt,(p.speed<.5?1.9:1.2)*(p.manner?.push??1)*dt);return p.speed}
    // The last few centimetres he already stands: the free foot closes up to the other.
    p.speed=halt(p,dt,brake,brake+1.3,p.round?.08:.25); // whoever has work there stands where it is
    if(p.speed<.32&&!(p.was==='skip'&&p.mix>.05)){
      p.going=false;p.stop=p.time;setAct(p,p.gait==='carry'?'balance':p.gait==='shoulder'?'restLoad':p.gait==='shoulderPole'?'restPole':p.gait==='walkStaff'?'standStaff':(p.move?.load??0)>.5?'stand':'standR');
    }
    return p.speed;
  }

  // ---------------------------------------------------------------- walkers
  // The three hundred Scythian archers, public slaves who kept order
  // (Andocides 3.5, Aristophanes Ach. 54, Eccl. 143).
  const archer=u=>({age:'adult',dress:'tunic',cloth:[0x7d5a30,0x6e3a26,0x8a7440][Math.floor(u*3)],border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true});
  // Nobody meets his double: the same hair and beard on nearly the same face within sight of each other.
  const kinship=([a,b,s],[c,d,t])=>(a===c?Math.min(1-s,1-t):a===d?Math.min(1-s,t):0)+(b===c?Math.min(s,1-t):b===d?Math.min(s,t):0);
  const alike=(L,M)=>L.sex===M.sex&&L.age===M.age&&L.kin?.[3]===M.kin?.[3]&&!!L.kin&&!!M.kin&&kinship(L.kin,M.kin)>.72;
  function lookBeside(who,near){
    let L=makeLook(folk,who);
    for(let k=1;k<5&&near.some(M=>alike(L,M));k++)L=makeLook(folk,{...who,seed:who.seed+k*.6180339});
    return L;
  }
  function dressWalker(p,x,z,role=null){
    const n=p.n=(!role&&again?.(x,z,people))||serial*7.13+1,h=random(n),agora=Math.hypot(x+355,z+420)<210,who={seed:n},hold=[],L0=p.with?.look;
    const kind=h(1);let act='walk';
    const pnyx=Math.hypot(x+639,z+7)<170,port=x<-5400;
    p.herd=p.mount=null;p.girth=.36;
    if(kind<(port?.14:.30)&&!(pnyx&&bustle.assembly(hour())>.3))who.sex='women';else who.sex='men';
    if(role){
      who.sex=role==='maid'||role==='friend'&&L0.sex==='women'?'women':'men';
      if(role==='archer')Object.assign(who,archer(h(3)));
      else if(role==='child')who.age='child';
      else if(role==='tutor')Object.assign(who,{age:'elder',dress:'himation'});
      else if(role==='slave'){
        Object.assign(who,{dress:'tunic',bare:h(4)<.8,age:h(5)<.6?'youth':'adult',dark:h(47)<.12});
        if(h(2)<.8)hold.push(['hand-basket','hand-jug','hand-skin','hand-oilFlask','hand-fish','hand-leeks'][Math.floor(h(3)*6)]);
      }else if(role==='maid'){if(h(2)<.85)hold.push(['hand-basket','hand-jug','head-linen','head-loaves','hand-olives'][Math.floor(h(3)*5)])}
      else if(L0.sex==='women'){if(p.with.bears?.startsWith('head-'))hold.push(p.with.bears);else if(h(2)<.35)hold.push(h(3)<.5?'hand-basket':'hand-jug');else if(h(45)<.6)who.wears=['veil']}
      else Object.assign(who,{dress:L0.dress,bare:L0.garment==='exomis'&&h(4)<.8,age:L0.age==='youth'?'youth':L0.age==='elder'?h(5)<.6?'elder':'adult':h(5)<.15?'youth':'adult'});
    }else if(herds&&p.s.width>=4.2&&h(40)<(p.s.width>5.5?.075:.05)&&!agora){
      // People from the country with their animals. The rich man rides, as on
      // the Parthenon frieze: broad hat, cloak, no stirrups.
      const k=h(41);who.sex='men';
      if(k<.22&&p.s.width>5.5&&!p.s.open){Object.assign(who,{age:h(42)<.4?'youth':'adult',dress:'tunic',rich:true,shod:true,wears:h(43)<.6?['petasos']:[]});p.mount='horse';p.girth=.75;act='ride'}
      else{Object.assign(who,{dress:'tunic',bare:h(42)<.5,wears:h(43)<.4?['pilos']:h(43)<.7?['petasos']:[],age:h(44)<.2?'youth':h(44)<.8?'adult':'elder'});
        p.herd=k<.62?['pack']:k<.78?['mule']:k<.90?['goat','goat','goat','goat']:['sheep','sheep','sheep','sheep','sheep']}
    }else if(who.sex==='women'){
      const l=h(2);
      // Respectable women drew the mantle over the head out of doors.
      if(l>.42&&h(45)<.62)who.wears=['veil'];else if(l>.42&&h(46)<.1)who.dark=true;
      if(l<.26)hold.push(l<.19?'head-hydria':'head-darkHydria');
      else if(l<.42)hold.push(['head-loaves','head-linen','head-figs'][Math.floor(h(3)*3)]);
      else if(l<.60)hold.push(['hand-basket','hand-olives','hand-jug'][Math.floor(h(3)*3)]);
    }else if((agora||pnyx)&&kind<(pnyx?.37:.345)){
      Object.assign(who,archer(h(3)));
    }else if(kind<(port?.62:.44)&&h(2)<(port?.72:.55)){
      // Porters, most of them slaves, some from Thrace or Africa.
      Object.assign(who,{dress:'tunic',bare:h(4)<.75,age:h(5)<.25?'youth':'adult',dark:h(47)<.14,wears:h(6)<.25?['pilos']:[]});hold.push(h(3)<.40?'sack':h(3)<.72||p.s.width<2.6?'amphora':'yoke');
    }else if(kind<.62){
      Object.assign(who,{dress:'tunic',bare:h(4)<.55,age:h(5)<.35?'youth':h(5)<.9?'adult':'elder'});
      const hat=h(6);who.wears=hat<.18?['pilos']:hat<.30?['petasos']:[];
      const l=h(2);
      if(l<.24&&!who.wears.length)hold.push(['head-brushwood','head-figs','head-loaves'][Math.floor(h(3)*3)]);
      else if(l<.66)hold.push(['hand-basket','hand-olives','hand-jug','hand-bucket','hand-fish','hand-leeks','hand-skin'][Math.floor(h(3)*7)]);
    }else if(kind<.68)Object.assign(who,{age:'child'});
    else if(h(2)<.12)hold.push('hand-oilFlask');
    // One in nine of those who need not carry is stout. How many is a guess; comedy knows the
    // type, the rich man fat and thick in the leg (Aristophanes, Wealth 559-561, from memory).
    if(!who.age?.match(/child|youth/)&&!who.trousers&&!/^(sack|amphora|yoke)$/.test(hold[0])&&h(61)<.11)who.broad=1.115+.045*h(62);
    if(outdoors.cold)wrapUp(who,h,{load:/^(sack|amphora|yoke)$/.test(hold[0]),head:!!hold[0]?.startsWith('head')});
    p.look=lookBeside(who,people.filter(o=>o!==p&&o.look&&Math.hypot(o.x-x,o.z-z)<40).map(o=>o.look));
    p.things=[...p.look.things,...hold.map(n=>folk.thing(n,p.look.sex)).filter(Boolean)];
    p.gait=hold[0]?.startsWith('head')?'carry':/^(sack|amphora)$/.test(hold[0])?'shoulder':hold[0]==='yoke'?'shoulderPole':'walk';p.grasp=graspOf(hold);
    // The old lean on a stick, and many a man of leisure carries one.
    if(!hold.length&&!p.mount&&!p.herd&&p.look.sex==='men'&&h(53)<(p.look.age==='elder'?.85:p.look.dress==='himation'&&p.look.age==='adult'?.24:0)){const s=folk.thing('staff','men');if(s){p.things.push(s);p.gait='walkStaff'}}
    // Metres a second. A man of standing takes his time; a slave on an errand
    // hurries (Demosthenes 37.52, Aristotle, Nic. Eth. 1125a12-16).
    const L=p.look,hurry=!role&&L.sex==='men'&&L.dress==='tunic'&&L.age!=='elder'&&L.age!=='child'&&p.gait==='walk'&&!who.trousers&&!p.herd&&h(51)<.17?.6+.4*h(52):0;
    p.pace=(L.age==='elder'?.66:L.age==='child'?.98:p.gait==='shoulder'?.98:p.gait==='shoulderPole'?1.02:L.sex==='women'?p.gait==='carry'?.86:.94:L.dress==='himation'?.92:who.trousers?.90:1.10)+.24*h(7)+.42*hurry-(who.broad?.10:0);
    if(p.herd)p.pace=.74+.1*h(7);else if(outdoors.rain>.2)p.pace+=.22*h(9); // home before it comes down
    // What he does all day shows in his walk, and so does his mood. Towards evening more are tired.
    const hand=/^shoulder/.test(p.gait)||/^head-(sack|brush)/.test(hold[0]),trade=who.trousers?'archer':p.herd||who.wears?.some(w=>w==='pilos'||w==='petasos')&&h(55)<.7?'country':port&&L.sex==='men'&&h(55)<.55?'sailor':!hand&&who.bare&&L.age!=='child'&&h(55)<.5?['porter','bench','bench'][Math.floor(h(56)*3)]:null;
    const late=clamp((hour()-15.5)/3,0,1),k=h(57),toil=L.sex==='men'&&L.dress==='tunic'&&!who.trousers,merry=L.age==='youth'?.32:.14,worn=merry+.08+(toil?.46:.18)*late;
    const mood=who.trousers||hurry?null:L.age==='child'?k<.8?'glad':null:k<merry?'glad':k<worn?'tired':k<worn+.08+.05*late?'low':k>(L.dress==='himation'&&L.sex==='men'?.72:.94)?'proud':null;
    // Friends out for a stroll have their minds on the talk.
    p.merry=mood==='glad'&&L.age==='child'&&!hold.length;p.how={seed:n,hurry,trade:trade??(role==='friend'?'talk':null),mood,staff:p.gait==='walkStaff',load:p.gait==='carry'?'head':p.gait==='shoulder'?'shoulder':p.gait==='shoulderPole'?'yoke':hold[0]?.startsWith('hand')&&hold[0]!=='hand-oilFlask'?'hand':null};p.manner=mannerOf(L,p.how);
    p.act=p.was=p.base=p.mount?'ride':p.gait;if(!p.mount)p.base=null;p.sit=p.mount?1:0;
    // The hand he speaks with: the right one, the left if that holds something and is not under the cloak.
    p.bears=hold[0]??null;p.kind=who.trousers?'archer':hurry?'hurry':null;p.hand=p.gait==='walk'&&!hold.length?1:L.dress==='himation'?-1:0;
  }
  // ---------------------------------------------------------------- company
  // Most people in a busy street do not go alone. Two or three walk abreast and
  // talk, slower than one by himself, and fall in behind one another where it is
  // narrow (Moussaid and others 2010, PLoS ONE 5, e10047: up to 70 in 100). In
  // Athens a man of means had a slave behind him (Theophrastos, Characters 18,
  // where one who trusts nobody makes him go in front), a wife a girl (22, where
  // a mean husband hires one for the day), a boy the old slave who took him to
  // school (Plato, Lysis 208c and 223a). How many of each is conjectural.
  function companyOf(p){
    const L=p.look,u=random(seedOf(p)*5.31+2)(1),of=(...list)=>{let t=0;for(const [share,...who] of list)if(u<(t+=share))return who;return []};
    if(p.mount||p.herd||/^shoulder/.test(p.gait)||p.kind==='hurry')return [];
    if(p.kind==='archer')return of([.6,'archer']);
    if(L.age==='child')return of([.35,'tutor'],[.35,'child']);
    if(L.sex==='women')return p.gait==='carry'?of([.42,'friend']):of([.32,'friend'],[.26,'maid'],[.10,'child'],[.07,'friend','maid']);
    if(L.dress==='himation')return of([.34,'friend'],[.20,'slave'],[.10,'friend','slave'],[.07,'friend','friend'],[.05,'child']);
    return of([.36,'friend'],[.05,'friend','friend']);
  }
  const TALKS=/friend|child/,FOLLOWS=/slave|maid|tutor/;
  /** Is o one of those p goes with? */
  const mine=(p,o)=>{const l=p.with??p;return o===l||o.with===l};
  function joinIn(l,role,sudden){
    const p=person({things:[]},{walker:true,with:l,role,s:l.s,dir:l.dir,d:l.d,lane:l.lane,home:l.home,dodge:0,speed:0,wait:0,think:roll()*.3}),first=l.mates?.find(m=>TALKS.test(m.role)||m.role==='archer');
    // Beside him, towards the middle of the street, the third on his other side; or behind.
    if(FOLLOWS.test(role)){p.off=(roll()-.5)*.5;p.back=1.10+.35*roll()}
    else{p.off=(first?-Math.sign(first.off):-Math.sign(l.lane)||1)*(role==='child'?.50:.62)+(roll()-.5)*.08;p.back=(role==='child'?.12:0)+(roll()-.5)*.24}
    const fx=Math.sin(l.yaw),fz=Math.cos(l.yaw);
    for(const [off,back] of [[p.off,p.back],[0,1.2]]){
      p.x=l.x-fx*back-fz*off;p.z=l.z-fz*back+fx*off;p.y=ground(p.x,p.z);
      if(Math.abs(p.y-l.y)<.5&&!crowded(p,.44)&&!hit(p.x,p.z,p.y,.30).hitCount){p.offNow=off;p.backNow=back;break}
    }
    if(p.offNow===undefined)return;
    p.yaw=l.yaw;dressWalker(p,p.x,p.z,role);(l.mates??=[]).push(p);
    // All go at the pace of the slowest, and a little below it.
    p.free=p.pace*Math.sqrt(p.look.tall);const slow=Math.min(p.free,l.free)*.97;for(const m of [l,...l.mates])m.free=m.speed=slow;
    p.going=true;p.time=roll()*clips(p).walk.seconds;p.walk=1;p.fresh=sudden;p.stride=0;people.push(p);walkers.add(p);file(p);late(p);
  }
  /** The one he went with is gone. He goes on by himself. */
  function alone(p){
    const l=p.with;p.with=null;p.s=l.s;p.dir=l.dir;p.d=l.d;for(let i=0;i<2;i++){net.at(p.s,p.d,q);p.d=clamp(p.d+(p.x-q.x)*q.tx+(p.z-q.z)*q.tz,1,p.s.total-1)}
    p.lane=p.toLane=((p.z-q.z)*q.tx-(p.x-q.x)*q.tz)*p.dir;p.home=Math.max(.2,Math.abs(p.lane));
  }
  /** Who has the word on the way. p leads. */
  function chat(p,dt){
    if((p.word=(p.word??2*roll())-dt)<0){
      const all=[p,...p.mates.filter(m=>m.with===p&&!m.gone&&TALKS.test(m.role))];p.word=2.6+5*roll();
      if(all.length<2)p.speaks=null;
      else{const next=all.filter(m=>m!==p.speaks);p.speaks=roll()<.2?null:next[Math.floor(roll()*next.length)];
        // They look up one after the other.
        for(const m of all)m.eyes=Math.min(m.eyes,.1+.7*roll())}
    }
    tell(p,p.speaks===p,dt);for(const m of p.mates)if(m.with===p)tell(m,p.speaks===m,dt);
    // Now and then a point is worth standing still for. They stop, half turn to each other, and go on. How often is a guess.
    if(p.lull>0){if((p.lull-=dt)<=0||p.near){p.lull=0;p.halts=16+30*roll()}}
    else if((p.halts=(p.halts??6+24*roll())-dt)<0){
      p.halts=2;if(!p.near&&!p.tight&&!p.herd&&p.going&&p.s.width>3&&!(p.move?.step>.15)&&Math.abs(p.toward??0)<.2&&p.mates.some(m=>m.with===p&&!m.gone&&m.role==='friend')){p.lull=3.2+4.5*roll();p.way=p.yaw;p.speaks??=p}
    }
  }
  /** While friends stand and talk: how far this one turns to the other, from the way they were going. */
  function halfTurn(p,l){
    const o=p===l?l.mates.find(m=>m.with===l&&m.role==='friend'):l;if(!o)return wrap(l.way-p.yaw);
    return wrap(l.way+clamp(wrap(Math.atan2(o.x-p.x,o.z-p.z)-l.way),-1.35,1.35)*.55-p.yaw);
  }
  /** Some know each other: a nod and a raised right hand from a few steps off, once and for a moment. Not quite half of them stop for it, two
   * steps apart, and go on, each in his own time. How many, and that women and men who are
   * not kin pass without one: conjectural. That a man hails another from afar is what Theophrastos makes fun of when overdone (Characters 5). */
  function hail(p,o){
    const sex=q=>q.look?.sex,busy=q=>q.hailed>0||q.kind||q.mount||q.herd||q.look.age==='child'||FOLLOWS.test(q.role??'');
    if(sex(p)!==sex(o)||busy(p)||busy(o)||roll()>.08)return;const alone=q=>!q.with&&!q.mates?.some(m=>m.with===q&&!m.gone),stop=roll()<.45&&alone(p)&&alone(o); // friends would walk into his back
    for(const [a,b,late] of [[p,o,0],[o,p,.35]]){a.watching=b;a.eyes=stop?4.6:1.5+late;a.hailed=1;a.hailing=stop?0:1.0+late;a.yes=1;a.deep=.12;if(stop){a.stops=b;a.stood=-late}}
  }
  /** He underlines what he says with a hand, for a moment at a time. */
  function tell(p,speaks,dt){
    p.hailing=Math.max(0,(p.hailing??0)-dt);p.high=clamp((p.high??0)+(p.hailing>0?dt:-dt)/.4,0,1);
    if(speaks){if(p.telling>0)p.telling-=dt;else if((p.rests=(p.rests??roll())-dt)<0){p.telling=1.1+2.6*roll();p.rests=.7+2.4*roll()}}else p.telling=0;
    const on=(p.telling>0||p.hailing>0&&p.hailing<1)&&p.hand>=0&&(p.speed>.3||!!p.stops||(p.with??p).lull>0);if(on||p.say>0){p.say=clamp((p.say??0)+(on?dt:-dt)/.45,0,1);p.beat=(p.beat??9*roll())+dt}
  }
  function addWalker(sample,{sudden}){
    const s=sample.s,p=person({things:[]},{walker:true,s,dir:roll()<.5?-1:1,d:sample.d+(roll()-.5)*11,lane:0,dodge:0,speed:0,wait:0,think:roll()*.3});
    const half=Math.max(.35,s.width/2-.75);
    p.lane=p.home=half*(.12+.8*roll());p.d=clamp(p.d,1,s.total-1);
    net.at(s,p.d,q);p.x=q.x-q.tz*p.dir*p.lane;p.z=q.z+q.tx*p.dir*p.lane;p.y=ground(p.x,p.z);
    const eye=player();
    if(Math.hypot(p.x-eye.x,p.z-eye.z)<3.4||crowded(p,1.7)||hit(p.x,p.z,p.y,.38).hitCount)return false;
    p.yaw=Math.atan2(q.tx*p.dir,q.tz*p.dir);dressWalker(p,p.x,p.z);
    const c=folk.sexes[p.look.sex];p.speed=p.free=p.pace*Math.sqrt(p.look.tall);p.going=true;
    if(p.mount)p.speed=p.free=1.5+.2*roll();
    p.time=roll()*c.clips.walk.seconds;p.walk=p.mount?0:1;p.fresh=sudden;p.stride=0;
    if(p.mount||p.herd){if(p.mount)p.saddle=c.feet.seat*p.look.tall-.085;herds.join(p)}
    people.push(p);walkers.add(p);file(p);late(p);
    // Whoever goes in company keeps enough room on the side of the others.
    for(const role of companyOf(p))joinIn(p,role,sudden);
    if(p.mates?.some(m=>m.role==='friend')&&!p.how.trade){p.how.trade='talk';p.manner=mannerOf(p.look,p.how)}
    return true;
  }
  const cell=(x,z)=>Math.floor(x/2.5)*8192+Math.floor(z/2.5);
  const file=p=>{const k=cell(p.x,p.z);(cells.get(k)??cells.set(k,[]).get(k)).push(p)};
  function around(x,z,radius,visit){
    for(let i=Math.floor((x-radius)/2.5);i<=Math.floor((x+radius)/2.5);i++)for(let j=Math.floor((z-radius)/2.5);j<=Math.floor((z+radius)/2.5);j++)
      for(const o of cells.get(i*8192+j)??[])visit(o);
  }
  function crowded(p,radius){let bad=false;around(p.x,p.z,radius,o=>{if(o!==p&&(o.x-p.x)**2+(o.z-p.z)**2<radius*radius)bad=true});return bad}

  // ------------------------------------------------------------- the lens
  // While people of the story talk, the wedge between the lens and the one
  // who speaks belongs to the picture. Whoever is on the way there takes
  // another lane, waits, or turns back before its edge. Who stands in it when
  // the picture changes is left out until the next change, never in between.
  let frame=null,again=null;
  const inFrame=(x,z,pad=0)=>{
    if(!frame)return false;const dx=x-frame.x,dz=z-frame.z,on=dx*frame.ux+dz*frame.uz,off=Math.abs(dx*frame.uz-dz*frame.ux);
    return on>-.7-pad&&on<frame.far+.45+pad&&off<.45+pad+frame.wide*Math.max(0,on);
  };
  /** eye, focus: {x,z}. keep: people who belong in it. Returns those left out. */
  function shoot(eye,focus,{keep=new Set(),fov=36,aspect=1.78,out=[]}={}){
    const dx=focus.x-eye.x,dz=focus.z-eye.z,d=Math.hypot(dx,dz)||1;
    frame={x:eye.x,z:eye.z,ux:dx/d,uz:dz/d,far:Math.min(d,7.5),wide:Math.min(.75,Math.tan(fov*Math.PI/360)*aspect),out,keep};setLens(inFrame);
    for(const p of people)if(p.shown&&!keep.has(p)&&!p.post?.story&&inFrame(p.x,p.z)){p.shown=false;out.push(p)}
    if(herds)for(const b of [...herds.herd,...herds.led])if(b.shown!==false&&inFrame(b.x,b.z,.35)){b.shown=false;out.push(b)}
    return out;
  }
  const late=p=>{if(frame&&!frame.keep.has(p)&&!p.post?.story&&inFrame(p.x,p.z)){p.shown=false;frame.out.push(p)}};
  /** May p go on? Not if that brings him into the picture. */
  const outside=p=>{
    if(!frame||!p.shown)return true;const x=Math.sin(p.yaw),z=Math.cos(p.yaw);
    return !inFrame(p.x+x*.35,p.z+z*.35)&&(inFrame(p.x,p.z,.35)||!inFrame(p.x+x*.75,p.z+z*.75,.35));
  };
  const clear=(s,d,dir,lane,y,girth=.36)=>{net.at(s,d,r);const x=r.x-r.tz*dir*lane,z=r.z+r.tx*dir*lane;return !inFrame(x,z,.4)&&!hit(x,z,y,girth).hitCount};
  function turnBack(p){if(p.mates)for(const m of p.mates){m.off*=-1;m.offNow*=-1}p.dir*=-1;p.lane=-p.lane;p.home=Math.abs(p.home);p.wait=0;p.stuck=(p.stuck??0)+1}
  /** Which street he takes and which line in it. False when he has just changed his way. */
  function ownWay(p,left,dt,eye){
    const s=p.s;
    if(left<1.6){
      const list=net.joins(s,p.dir>0?1:0).filter(j=>!(p.mount||p.herd)||j.s.width>=4.2);
      if(list.length&&!(p.stuck>2)){
        const j=list[Math.floor(roll()*list.length)];
        p.s=j.s;p.d=j.d;p.dir=j.d<4?1:j.d>j.s.total-4?-1:roll()<.5?-1:1;
        p.home=Math.max(.3,j.s.width/2-.75)*(.12+.8*roll());p.lane=p.home;p.stuck=0;
      }else turnBack(p);
      return false;
    }
    p.think-=dt;
    if(p.think<0){
      p.think=.28+.12*roll();
      // He sees who comes towards him five metres off, the visitor from eight, and goes a little to one side in good time.
      const half=s.width/2-.35,ahead=p.d+p.dir*1.9,sx=Math.sin(p.yaw),sz=Math.cos(p.yaw),met=[],v=p.speed>0||p.lull>0||p.stops?p.speed:.8*p.free;let found=null,spare=null;p.near=false; // who stands before somebody looks for a way round him
      const see=(o,same,far)=>{
        const on=(o.x-p.x)*sx+(o.z-p.z)*sz;if(on<.5||on>far||v-(o.speed??0)*same<.25)return 0;
        met.push(((o.z-q.z)*q.tx-(o.x-q.x)*q.tz)*p.dir);if(on<2.4)p.near=true;return on;
      };
      if(!p.herd)around(p.x,p.z,5.4,o=>{if(o!==p&&o.owner!==p&&!mine(p,o)){const same=Math.cos((o.yaw??p.yaw)-p.yaw);if(see(o,same,5.4)>2.4&&same<-.7&&o.walker)hail(p,o)}});
      if(!p.herd&&Math.abs(eye.y-p.y)<3&&(eye.x-p.x)**2+(eye.z-p.z)**2<64)see(eye,0,8);
      const beside=(p.mates??[]).filter(m=>m.with===p&&m.back<.6),free=o=>!met.some(m=>Math.abs(m-o)<.8||beside.some(w=>Math.abs(m-o-w.off)<.7));
      p.tight=met.length>0&&s.width<4.4;
      for(const o of [v>p.speed?p.toLane??p.home:p.home,p.home,p.lane,p.lane+.6,p.lane-.6,p.lane+1.2,p.lane-1.2,p.lane+1.9,p.lane-1.9,p.lane+2.7,p.lane-2.7]){
        if(Math.abs(o)>half||!clear(s,ahead,p.dir,o,p.y,p.girth)||!clear(s,p.d+p.dir*1.0,p.dir,o,p.y,p.girth))continue;
        if(!free(o)){spare??=o;continue}
        found=o;break;
      }
      found??=spare;if(found===null){p.near=true;p.wait+=.4;if(p.wait>.9)turnBack(p)}else{p.toLane=found;if(p.speed>0)p.wait=Math.max(0,p.wait-.2)}
    }
    const quick=p.near?.75:.36;p.lane+=clamp((p.toLane??p.lane)-p.lane,-quick*dt,quick*dt); // not p.aim: that turns the head
    return true;
  }
  const to={x:0,z:0,ux:0,uz:0};
  /** Where one who goes along wants to be: beside l or behind him, on the way l means to go. `to` is a point a little farther on. */
  function goAlong(p,l,dt){
    const a=l.lull>0?l.way:l.yaw+(l.toward??0),s=Math.sin(a),c=Math.cos(a),ux=-c,uz=s;
    if((p.think-=dt)<0){
      p.think=.25+.15*roll();
      p.file=p.back<.6&&(!!l.tight||[0,1.2].some(k=>{const x=l.x+s*k+ux*p.off,z=l.z+c*k+uz*p.off;return inFrame(x,z,.4)||hit(x,z,p.y,.32).hitCount}));
      if(p.file)p.think=1.4;
    }
    p.offNow+=clamp((p.file?p.off*.2:p.off)-p.offNow,-.45*dt,.45*dt);p.backNow+=clamp((p.file?1.15:p.back)-p.backNow,-.5*dt,.5*dt);
    const x=l.x-s*p.backNow+ux*p.offNow,z=l.z-c*p.backNow+uz*p.offNow;
    p.ahead=(x-p.x)*s+(z-p.z)*c;to.x=x+s*1.6;to.z=z+c*1.6;to.ux=ux;to.uz=uz;
  }
  // Somebody is spoken to (src/life/people sets p.heed, in seconds): he comes to
  // rest, turns round, listens, and afterwards does what he was doing.
  function attend(p,dt,eye){
    const moves=p.walker||p.round;p.heed-=dt;p.watching='visitor';p.eyes=.6;p.wait=0;if(moves){const l=p.with??p;l.lull=0;l.halts=12+20*roll()}
    if(moves&&(p.speed>0||p.going)){
      pace(p,0,dt,2.4);const step=p.speed*dt,nx=p.x+Math.sin(p.yaw)*step,nz=p.z+Math.cos(p.yaw)*step;
      if(step>1e-5&&!hit(nx,nz,p.y,.25).hitCount){p.x=nx;p.z=nz;p.y+=clamp(ground(nx,nz)-p.y,-1.4*dt,1.4*dt)}
      if(GAIT.test(p.act)){tread(p,step,dt,folk.sexes[p.look.sex]);p.phase=p.time/clips(p).walk.seconds}
      return;
    }
    if(p.seat||p.base&&/squat|sleep|ground|tread|pick|hoe|setStone|draw|pound|chisel|knead|wheel|spin|lyre|rope/.test(p.base)){if(!p.up)p.hold=Math.max(p.hold??0,.2);return}
    const a=wrap(Math.atan2(eye.x-p.x,eye.z-p.z)-p.yaw);if(!moves)p.faced??=p.yaw;
    p.spin=clamp(clamp(a*3,-1.9,1.9),(p.spin??0)-7*dt,(p.spin??0)+7*dt);if(Math.abs(a)>.12||Math.abs(p.spin)>.1)p.yaw=wrap(p.yaw+p.spin*dt);
    if(p.answers&&p.mix<.02&&!p.bears&&!p.grasp&&!(p.things.length>p.look.things.length)){p.answers=false;setAct(p,'talk')}
  }
  /** Back to where he was looking, when he is left alone again. */
  function turnFrom(p,dt){const a=wrap(p.faced-p.yaw);p.yaw=wrap(p.yaw+clamp(a*2.4,-1.5,1.5)*dt);if(Math.abs(a)<.03)p.faced=null}
  // A glad child skips a stretch and walks a stretch. Two of them do it together, one a moment after the other. The change comes
  // when the left foot has just landed, which it does at the same time in both. On stairs, round a corner and among people they walk.
  function skips(p,want,turn,dt){
    const S=folk.sexes[p.look.sex];if(!S.clips.skip||!S.feet)return want;
    if((p.spell=(p.spell??1+9*roll())-dt)<0){p.skipping=!p.skipping;p.spell=p.skipping?4+5*roll():6+9*roll()}
    const l=p.with?.merry?p.with:null,b=p.move,on=p.act==='skip',wish=l?l.act==='skip'||l.skipping&&on:p.skipping,q=Math.sqrt(p.look.tall);
    const fine=wish&&p.going&&p.planted&&want>.72*p.free&&Math.abs(turn)<.45&&!p.near&&!(b?.step>.15)&&Math.abs(b?.grade??0)<.10;
    if(fine&&!p.with&&!p.mates?.some(m=>m.with===p&&!m.merry))want*=1.5;
    const s=p.time/S.clips.walk.seconds-S.feet.gaits.walk.on[0],landed=s-Math.floor(s);
    if(landed<.055||on&&!(want>0)){if(on!==fine&&(on||p.speed>.95*q)&&!(p.mix>.02))setAct(p,on?p.gait:'skip',p.time)}
    return want;
  }
  /**
   * The last word between two people: nobody steps into anybody. What would carry him in is taken from the step and turned
   * along the other's shoulder, the way he is already going, or to his right when they meet face to face, as the other does too.
   * Whoever stands too near all the same goes apart slowly. The step (x,z) comes back in `by`; true if it was changed.
   */
  const by={x:0,z:0},ELBOW=.52;
  function roundOthers(p,x,z,dt){
    by.x=x;by.z=z;let changed=false;const right=-Math.cos(p.yaw),ahead=Math.sin(p.yaw),most=Math.hypot(x,z);
    around(p.x,p.z,ELBOW,o=>{
      if(o===p||o.owner||o.shown===false||o.gone||Math.abs((o.y??p.y)-p.y)>1)return;
      const own=mine(p,o);if(own&&!p.with)return; // his company keeps clear of him, not he of them
      const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),room=own?.40:ELBOW;if(d>=room||d<1e-4)return;
      const ux=dx/d,uz=dz/d,into=-(by.x*ux+by.z*uz);changed=true;
      if(into>0){
        by.x+=ux*into;by.z+=uz*into;const along=by.z*ux-by.x*uz,to=Math.abs(along)>.35*into?Math.sign(along):Math.sign(ahead*ux-right*uz)||1;
        by.x-=uz*to*into*.8;by.z+=ux*to*into*.8;
      }
      const lack=Math.min(room-d,.45*dt);by.x+=ux*lack;by.z+=uz*lack;
    });
    if(changed){ // a step to the side is a small one: nobody glides
      const n=Math.hypot(by.x,by.z),cap=by.x*ahead-by.z*right>.8*n?most+.1*dt:.45*dt;if(n>cap){by.x*=cap/n;by.z*=cap/n}
    }
    return changed;
  }
  function stepWalker(p,dt,eye){
    if(p.with&&(p.with.gone||(p.with.x-p.x)**2+(p.with.z-p.z)**2>81))alone(p);
    const l=p.with,c=clips(p);let left=9;
    if(!l){
      // Where along the street am I?
      net.at(p.s,p.d,q);p.d+=((p.x-q.x)*q.tx+(p.z-q.z)*q.tz);left=p.dir>0?p.s.total-p.d:p.d;
      if(!ownWay(p,left,dt,eye)){ // he has just taken another street, and goes straight on for this one frame
        const on=p.speed*dt;p.x+=Math.sin(p.yaw)*on;p.z+=Math.cos(p.yaw)*on;if(!p.mount&&GAIT.test(p.act)){tread(p,on,dt,folk.sexes[p.look.sex]);p.phase=p.time/c.walk.seconds}return;
      }
    }
    // Others on foot, and the visitor.
    let push=0,slow=1;const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);
    const meet=(x,z,room,mover,id)=>{
      const dx=x-p.x,dz=z-p.z,ahead=dx*fx+dz*fz,side=-dx*fz+dz*fx;
      if(ahead<-.2||ahead>2.8||Math.abs(side)>room+.25)return;
      const close=1-ahead/2.8,away=Math.abs(side)<.12?1:-Math.sign(side);
      push+=away*close*1.1*(1-Math.max(0,Math.abs(side)-.3)/(room+.2));
      if(ahead<room+.22&&Math.abs(side)<room*(p.past>0?.60:.72))slow=Math.min(slow,mover&&id>p.id?.55:0);
      else if(ahead>0&&Math.abs(side)<room*.45)slow=Math.min(slow,.5+.5*clamp((ahead-room-.22)/1.1,0,1)); // he sees it coming
    };
    around(p.x,p.z,2.8,o=>{
      if(o===p||o.owner===p)return;if(!mine(p,o))return meet(o.x,o.z,.62,o.walker,o.id);
      // Friends go close, but nobody walks on another's heels, and nobody loses the others.
      const dx=o.x-p.x,dz=o.z-p.z,on=dx*fx+dz*fz,off=dz*fx-dx*fz;
      // Whoever follows stops half a metre behind the other's back. (Not the leader: two would wait for each other.)
      if(on>0&&on<.75&&Math.abs(off)<.36)slow=Math.min(slow,p.with?clamp((on-.46)/.29,0,1)*.6:.4);if(on*on+off*off<.18)push+=off>0?-.5:.5;
    });
    if(p.mates){chat(p,dt);for(const m of p.mates)if(m.with===p&&m.ahead>.9)slow=Math.min(slow,.7)}
    else if(!l&&(p.say>0||p.hailing>0))tell(p,false,dt);
    if(Math.abs(eye.y-p.y)<3)meet(eye.x,eye.z,.74,false,0);
    // A horse: off his line in good time, and nobody steps out before him.
    const h=eye.horse;
    if(h&&Math.abs(h.y-p.y)<3){
      const dx=p.x-h.x,dz=p.z-h.z,on=dx*h.fx+dz*h.fz,off=dx*h.fz-dz*h.fx,wide=Math.abs(off),to=off<0?-1:1;
      if(on>-1.6&&on<h.far&&wide<1.75){
        const along=to*(-h.fz*fz-h.fx*fx),into=-to*(fx*h.fz-fz*h.fx);
        push+=along*1.6*(1-Math.max(0,wide-.9)/.85);
        if(wide>.95&&into>.35)slow=0;
      }
    }
    // A gallop on the open road (h.wide): right to the verge, briskly, and there let it pass.
    let verge=0,vx=0,vz=0;
    if(h?.wide&&Math.abs(h.y-p.y)<3){
      const dx=p.x-h.x,dz=p.z-h.z,on=dx*h.fx+dz*h.fz,off=dx*h.fz-dz*h.fx,room=h.wide-Math.abs(off);
      if(on>-2&&on<h.far){const to=off<0?-1:1;p.stops=null;vx=to*h.fz;vz=-to*h.fx;if(room>0)verge=Math.min(2,.5+room);else if(room>-.8){const s=vx*fx+vz*fz;if(s<-.2)slow=0}}
    }
    // He meets somebody he knows and stops for a moment.
    if(p.stops){
      const o=p.stops,n=Math.hypot(o.x-p.x,o.z-p.z),on=(o.x-p.x)*fx+(o.z-p.z)*fz;
      if(o.gone||on<.3||n>7.5||p.stood>2.4)p.stops=null;
      else if(n<2.4){if(p.stood<=.1&&p.stood+dt>.1)p.hailing=1.6;p.stood+=dt;slow=0;p.wait=0}
    }
    const talk=(l??p).lull>0&&TALKS.test(p.role??'friend');if(!l&&talk){slow=0;p.wait=0}
    if(!outside(p)||p.struck?.stagger>0)slow=0;
    p.dodge+=(clamp(push,-1,1)-p.dodge)*(1-Math.exp(-5*dt));
    // Steer for a point a little way down the street.
    let tx,tz;if(l){goAlong(p,l,dt);tx=to.x+to.ux*p.dodge*.7-p.x;tz=to.z+to.uz*p.dodge*.7-p.z}
    else{ // whoever stands before somebody turns on the spot until he can go past
      if(!p.speed&&p.wait>.1&&slow===0)p.past=1.5;else if(p.past>0)p.past-=dt;
      const look=Math.min(p.past>0?.75:1.5,left),lane=p.lane+p.dodge*.95;net.at(p.s,p.d+p.dir*look,r);tx=r.x-r.tz*p.dir*lane-p.x;tz=r.z+r.tx*p.dir*lane-p.z}
    if(verge&&slow){const n=Math.hypot(tx,tz)||1,q=.7/n;tx=tx*q+vx*verge;tz=tz*q+vz*verge}
    const still=talk&&!p.going&&!p.speed,turn=p.toward=still?halfTurn(p,l??p):wrap(Math.atan2(tx,tz)-p.yaw),most=still?1.2:p.speed<.4?2.1:1.55,rate=p.spin=(p.spin??0)+clamp(clamp(turn*3.2,-most,most)-(p.spin??0),-7*dt,7*dt);
    p.yaw=wrap(p.yaw+rate*dt);p.lean+=(clamp(Math.abs(rate)*.01,0,.02)-p.lean)*Math.min(1,dt*4);
    // Face the way before setting off. Nobody creeps along.
    let want=(l?clamp(l.speed+1.1*p.ahead,0,(p.merry&&l.skipping?1.9:1.4)*p.free):p.free)*slow*(Math.abs(turn)>1.0?0:Math.abs(turn)>.6?.6:1);if(want<p.free*(l?.3:.45)||l&&!(l.speed>0)&&p.ahead<.3)want=0;
    if(p.merry)want=skips(p,want,turn,dt);
    if(verge&&slow&&!p.mount)want=1.75*slow*(Math.abs(turn)>1.4?.25:1);
    if(p.mount){p.speed+=clamp(want-p.speed,-2.8*dt,1.5*dt);if(want===0&&p.speed<.30)p.speed=0;else if(want>0&&p.speed<.30)p.speed=.30}
    else pace(p,want*(1+.05*Math.sin((p.move?.air??0)*.13+p.id)),dt,slow===0?2.8:1.6);
    if(slow===0&&p.speed<.35){p.wait+=dt;if(p.wait>(l?1:2.6)){p.wait=0;if(l){p.file=true;p.think=2}else{turnBack(p);p.dodge=0}}}
    let step=p.speed*dt;const slid=!p.mount&&step>1e-5&&roundOthers(p,Math.sin(p.yaw)*step,Math.cos(p.yaw)*step,dt);let nx=p.x+(slid?by.x:Math.sin(p.yaw)*step),nz=p.z+(slid?by.z:Math.cos(p.yaw)*step);
    if(step>1e-5){
      p.trod=(p.trod??1)+step;if(slid)step=Math.max(0,by.x*Math.sin(p.yaw)+by.z*Math.cos(p.yaw)); // the feet go as far as he does
      if(p.trod>.2||slid){
        // The last word belongs to the walls.
        p.trod=0;const w=hit(nx,nz,p.y,p.mount?.5:.27);
        if(w.hitCount){nx+=clamp(w.x-nx,-.03,.03);nz+=clamp(w.z-nz,-.03,.03)}
        p.floor=ground(nx+Math.sin(p.yaw)*.12,nz+Math.cos(p.yaw)*.12);
      }
      p.x=nx;p.z=nz;
    }
    const rise=(p.floor??p.y)-p.y;p.y+=clamp(rise*Math.min(1,dt*9),-1.4*dt,1.4*dt);
    // The feet keep time with the ground.
    if(p.mount){p.phase=0;return}
    if(GAIT.test(p.act)){tread(p,step,dt,folk.sexes[p.look.sex]);if(p.mix>0&&GAIT.test(p.was))p.wasTime=p.time}
    p.phase=(GAIT.test(p.act)?p.time:p.stop??0)/c.walk.seconds;
  }

  // ------------------------------------------------------------------ posts
  // A post is one or more people who stay put. Its people are made when the
  // visitor comes near and forgotten when they leave.
  for(const [i,g] of posts.entries()){g.i=i;g.live=null;g.dead=false;g.dice=g.sure?.5:random(i*3.7+11)(1);g.when??='rest'}
  const postGrid=new Map();
  for(const g of posts){const k=Math.floor(g.x/50)*4096+Math.floor(g.z/50);(postGrid.get(k)??postGrid.set(k,[]).get(k)).push(g)}
  // Nobody stands with their nose to a wall.
  const away=(m,y)=>[0,1.2,-1.2,2.2,-2.2,3.1].find(a=>!hit(m.x+Math.sin(m.yaw+a)*1.3,m.z+Math.cos(m.yaw+a)*1.3,y,.3).hitCount)??0;
  // Nobody stands, sits or stops closer than 45 cm to a statue base, a stele, an altar or a basin. Who stands there takes a step away from it;
  // who sits on a bench that somebody set into a base (it happened before the Stoa of Zeus) stays away.
  const APART=.45,apart=m=>{
    for(let i=0;i<4;i++){const s=collision.stoneNear?.(m.x,m.z,APART);if(!s)return m;if(m.sit||s.d<-.5)return null;m={...m,x:m.x+s.nx*(APART-s.d+.01),z:m.z+s.nz*(APART-s.d+.01)}}
    return null;
  };
  function open(g){
    const live=[];
    for(let [n,m] of g.people.entries()){
      // Beside something: take the first free side of it.
      if(m.around){
        const t=g.dice*6.28+n*2.2,a=[0,1,2,3,4,5,6,7].map(i=>t+i*.785).find(a=>!hit(m.x+Math.sin(a)*m.around,m.z+Math.cos(a)*m.around,m.y,.3).hitCount);
        if(a===undefined)continue;m={...m,x:m.x+Math.sin(a)*m.around,z:m.z+Math.cos(a)*m.around,yaw:a+Math.PI};
      }
      if(m.round&&!m.round.clear){m.round.clear=true;for(let i=m.round.length;i--;){const s=m.round[i],a=apart(s);if(a){s.x=a.x;s.z=a.z}}}
      const free=apart(m);if(!free){stats.refused.stone=(stats.refused.stone??0)+1;if(g.whole){g.dead=true;return}continue}
      m=free;let y=m.y??ground(m.x,m.z);
      if(m.trusted){const own=g.people[n],place=footing(m,y,hit,ground)??(own.moved===undefined?own.moved=refuge(m,y,hit,ground):own.moved);if(!place){stats.refused.walls=(stats.refused.walls??0)+1;if(g.whole){g.dead=true;return}continue}m=place;y=m.y??y}
      let bad=m.trusted?null:hit(m.x,m.z,y,m.room??.34);
      // A child or a friend beside somebody goes round to the other side of the stone.
      if(bad?.hitCount&&m.beside){const own=g.people[n];own.moved===undefined&&(own.moved=refuge(m,y,hit,ground,1.4));if(own.moved){m=own.moved;y=m.y;bad=null}}
      if(bad?.hitCount){stats.refused[bad.hitTag??bad.tag??'?']=(stats.refused[bad.hitTag??bad.tag??'?']??0)+1;if(g.whole){g.dead=true;return}continue}
      if(!m.trusted&&!m.front&&!/work|watch/.test(g.when)&&shuts(m,y)){stats.refused.lane=(stats.refused.lane??0)+1;continue}
      if(m.front&&hit(m.x+Math.sin(m.yaw)*m.front,m.z+Math.cos(m.yaw)*m.front,y,m.span??.3).hitCount){if(g.whole){g.dead=true;return}continue}
      // Uneven ground would float a trough or a stool.
      if(m.front&&Math.abs(ground(m.x+Math.sin(m.yaw)*m.front,m.z+Math.cos(m.yaw)*m.front)-y)>.10){g.dead=true;return}
      const probe={x:m.x,z:m.z};if(!m.sit&&crowded(probe,m.trusted?.45:.62)||people.some(o=>o.post?.story&&!o.gone&&Math.hypot(o.x-m.x,o.z-m.z)<1.05))continue; // somebody of the story has the place
      const p=person(lookBeside(outdoors.cold&&!g.show&&!g.story?wrapUp({seed:g.i*31.7+n*7.9+3,...m.who},random(g.i*31.7+n*7.9+3),{seated:!!m.sit||/sit|squat|ground|sleep/.test(m.act),busy:g.when==='work'||!!m.front,load:(m.things?.length??0)>0}):{seed:g.i*31.7+n*7.9+3,...m.who},live.map(o=>o.look)),{x:m.x,y,z:m.z,yaw:m.yaw+(m.open?away(m,y):0),post:g,member:n,act:m.act,was:m.act,base:m.act,sit:m.sit?1:0,seat:!!m.sit});
      if(/^(squat|ground|sleep)/.test(m.act)&&!m.sit&&m.y===undefined)p.y=lowest(p,ground);
      p.y+=m.lift??0;p.grasp=graspOf(m.things);p.act=p.was=p.base=seemly(p.look,m.act,p.id*.37,m.things?.[0]);p.things=[...p.look.things,...(m.things??[]).map(t=>folk.thing(t,p.look.sex)).filter(Boolean)];
      if(m.act==='sit'&&g.when!=='work'){const u=random(g.i*2.3+n*1.7);if(p.look.sex==='men'&&u(4)<.09)p.things=[...p.things,folk.thing('bread','men')].filter(Boolean);const a=attitude(p,u(5));if(clips(p)[a])p.act=p.was=a}
      if(m.act==='idle'){const a=stance(p,random(g.i*3.3+n*1.9)(6));if(clips(p)[a])p.act=p.was=a}
      if(m.round){
        const R=p.round={stops:m.round,i:m.from??Math.floor(random(g.i*4.1+n)(2)*m.round.length),path:null,fresh:false},S=R.stops[R.i];
        R.bears=S.freight||null;const at=burden(R,S);
        R.left=S.wait[1]*(S.trade==='rite'?.5:random(g.i+n)(8));p.x=S.x;p.z=S.z;p.yaw=S.yaw;p.y=ground(p.x,p.z);p.act=p.was=p.base=seemly(p.look,at.act,p.id*.37,at.things?.[0]);carry(p,at.things);p.free=(p.look.sex==='women'?.98:1.08)*(m.pace??.88)*Math.sqrt(p.look.tall);p.speed=0;
        if(m.herd&&herds){p.herd=m.herd;herds.join(p)}
        if(m.mount&&herds){p.mount='horse';p.act=p.was=p.base='ride';p.sit=1;p.walk=0;p.free=1.08*m.pace;p.saddle=folk.sexes[p.look.sex].feet.seat*p.look.tall-.085;herds.join(p)}
      }
      p.manner=mannerOf(p.look,{seed:g.i*3.1+n*1.7});if(!p.seat||g.when==='work')p.rate=.89+.22*random(g.i*6.7+n)(5);
      p.time=random(g.i*5.1+n)(3)*clips(p)[p.act].seconds*.9;live.push(p);people.push(p);file(p);late(p);
    }
    if(!live.length){g.dead=true;return}
    g.live=live;g.turn=0;g.speaker=null;
  }
  function close(g){for(const p of g.live)p.gone=true;g.live=null}
  // Nobody waits with hanging arms. The way to stand changes now and then.
  function stance(p,u){
    if(p.act==='idle'&&p.base!=='idle')return p.base;
    const first=p.post?.people?.[p.member]?.things?.[0];if(first==='sack'||first==='amphora')return 'restLoad'; // a hand stays on the load
    const held=(p.post?.people?.[p.member]?.things??[]).length,list=ways[held?'laden':p.look.sex==='women'?'women':p.look.dress==='tunic'?'tunic':'robe'];
    if(held&&!/^hand-/.test(p.post.people[p.member].things[0]))return p.base;
    return seemly(p.look,list[Math.floor(u*list.length)%list.length],p.id*.37,held);
  }
  function shift(p,dt){
    p.ease=(p.ease??9*roll())-dt;if(p.ease>0)return;
    p.ease=9+17*roll();if(!/^(talk|listen)$/.test(p.act))setAct(p,stance(p,roll()));
  }
  // People with a round: some work here, a walk, some work there. Their stops
  // come from the plan of the place, so the way is known to be free.
  function carry(p,names){p.grasp=graspOf(names);p.things=[...p.look.things,...(names??[]).map(t=>folk.thing(t,p.look.sex)).filter(Boolean)]}
  // A stop with `freight` hands out a load, or takes it when that is false. The
  // change is made while nobody looks: under the visitor's eyes he goes on as he came.
  const burden=(R,S)=>S.freight===undefined?S:R.bears?{...S,act:'restLoad',gait:'shoulder',things:[R.bears],take:[R.bears]}:{...S,gait:'walk',things:[],take:[]};
  // A horseman rides his round, reins in at each stop and turns in a wide arc.
  function stepRide(p,dt,eye){
    const R=p.round;let want=0;
    if(!R.path){if((R.left-=dt)<=0){const S=R.stops[R.i];R.i=(R.i+1)%R.stops.length;R.path=[...(S.via??[]),[R.stops[R.i].x,R.stops[R.i].z]]}}
    if(R.path){
      const [x,z]=R.path[0],last=R.path.length===1,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),turn=wrap(Math.atan2(dx,dz)-p.yaw);
      if(d<(last?.7:1.5)){R.path.shift();if(!R.path.length){R.path=null;const T=R.stops[R.i];R.left=T.wait[0]+(T.wait[1]-T.wait[0])*roll()}}
      else{
        p.spin=(p.spin??0)+clamp(clamp(turn*1.8,-1,1)-(p.spin??0),-2.4*dt,2.4*dt);p.yaw=wrap(p.yaw+p.spin*Math.min(1,p.speed)*dt);p.toward=turn;
        const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),ex=eye.x-p.x,ez=eye.z-p.z,ahead=ex*fx+ez*fz;let clear=!(ahead>0&&ahead<4&&Math.abs(ex*fz-ez*fx)<1.1&&Math.abs(eye.y-p.y)<3);
        around(p.x,p.z,4.4,o=>{if(o===p||o.owner===p)return;const a=(o.x-p.x)*fx+(o.z-p.z)*fz;if(a>.4&&a<4.2&&Math.abs((o.x-p.x)*fz-(o.z-p.z)*fx)<.9)clear=false});
        want=clear?Math.min(p.free*(Math.abs(turn)>.6?.6:1),last?.5+.7*d:9):0;
      }
    }
    p.speed+=clamp(want-p.speed,-2.8*dt,1.5*dt);if(want===0&&p.speed<.3)p.speed=0;else if(want>0&&p.speed<.3)p.speed=.3;
    const step=p.speed*dt;p.x+=Math.sin(p.yaw)*step;p.z+=Math.cos(p.yaw)*step;p.phase=0;
    p.trod=(p.trod??1)+step;if(p.trod>.2){p.trod=0;p.floor=ground(p.x,p.z)}p.y+=clamp(((p.floor??p.y)-p.y)*Math.min(1,dt*9),-1.4*dt,1.4*dt);
  }
  let pouring=null; // who tips grain at this moment
  function stepRound(p,dt,eye){
    if(p.mount)return stepRide(p,dt,eye);
    const R=p.round;let S=burden(R,R.stops[R.i]);
    const steer=(turn,most)=>{p.spin=(p.spin??0)+clamp(clamp(turn*3.2,-most,most)-(p.spin??0),-8*dt,8*dt);p.yaw=wrap(p.yaw+p.spin*dt)};
    if(!R.path){
      // The last centimetres, then the turn to the work.
      if(p.gait==='run'&&p.speed>0){const step=go(p,0,dt,folk.sexes[p.look.sex]);p.x+=Math.sin(p.yaw)*step;p.z+=Math.cos(p.yaw)*step;return}
      if(p.going||p.speed>0){pace(p,0,dt,2.4);p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;if(GAIT.test(p.act)){tread(p,p.speed*dt,dt,folk.sexes[p.look.sex]);p.phase=p.time/clips(p).walk.seconds}}
      const a=wrap(S.yaw-p.yaw);steer(a,1.9);
      if(!R.fresh&&S.grain&&p.act===S.act)pouring=p;
      if(R.fresh&&!p.going&&Math.abs(a)<.5&&p.mix<.4){R.fresh=false;carry(p,S.things);p.base=S.act;setAct(p,S.act)}
      if((R.left-=dt)>0||R.fresh)return;
      if(S.freight!==undefined&&!(p.shown&&Math.hypot(p.x-eye.x,p.z-eye.z)<40&&inView(p.x,p.z,eye))){R.bears=S.freight||null;S=burden(R,R.stops[R.i])}
      const n=(R.i+1)%R.stops.length,to=R.stops[n];R.path=[...(S.via??[]),[to.x,to.z]];R.i=n;p.gait=S.gait??'walk';p.base='walk';carry(p,S.take);
      change(p,mannerOf(p.look,{seed:p.post.i*3.1+p.member*1.7,trade:S.trade??(p.herd?'country':'bench'),load:p.gait==='carry'?'head':p.gait==='shoulder'?'shoulder':S.take?.length?'hand':null}));
    }
    let [x,z]=R.path[0];const last=R.path.length===1;let slow=1;
    if(S.freight!==undefined){
      // Among people and animals he goes a little to one side, and waits for those right before him.
      const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw),l=Math.hypot(x-p.x,z-p.z);let push=0;
      around(p.x,p.z,2.4,o=>{
        if(o===p)return;const ox=o.x-p.x,oz=o.z-p.z,on=ox*sx+oz*sz,off=oz*sx-ox*sz;if(on<-.1||on>2.4||Math.abs(off)>.85)return;
        push+=(off>0?-1:1)*(1-on/2.4)*(1-Math.max(0,Math.abs(off)-.3)/.55);if(on<.75&&Math.abs(off)<.4)slow=0;
      });
      R.dodge=(R.dodge??0)+(clamp(push,-1,1)*.75-(R.dodge??0))*(1-Math.exp(-4*dt));
      R.held=slow?0:(R.held??0)+dt;if(R.held>5)slow=1; // nobody waits for ever
      if(l>1.6){const k=1.5/l;x=p.x+(x-p.x)*k;z=p.z+(z-p.z)*k;const s=R.dodge/1.5,X=x-(z-p.z)*s,Z=z+(x-p.x)*s;
        if(Math.abs(s)>.01&&!hit(X,Z,p.y,.25).hitCount&&Math.abs(ground(X,Z)-p.y)<.3){x=X;z=Z}}
    }
    if(S.trade==='rite'){
      // In a procession each keeps his distance from the back before him.
      const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw);let gap=9;for(const o of p.post.live){const on=(o.x-p.x)*sx+(o.z-p.z)*sz;if(o!==p&&on>.1&&on<gap&&Math.abs((o.x-p.x)*sz-(o.z-p.z)*sx)<.7)gap=on}
      slow=gap<2.6?clamp((gap-.70)/.55,0,1.2):1;if(slow<.35)slow=0;
    }
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(R.path[0][0]-p.x,R.path[0][1]-p.z);
    if(d<(last?.10:.45)){
      R.path.shift();if(R.path.length)return;
      R.path=null;R.fresh=true;const T=R.stops[R.i];R.left=T.wait[0]+(T.wait[1]-T.wait[0])*roll();return;
    }
    const turn=wrap(Math.atan2(dx,dz)-p.yaw),fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),ex=eye.x-p.x,ez=eye.z-p.z,ahead=ex*fx+ez*fz;
    steer(turn,1.9);p.toward=turn;
    const blocked=ahead>0&&ahead<1.1&&Math.abs(ex*fz-ez*fx)<.55&&Math.abs(eye.y-p.y)<3;
    const want=blocked||p.struck?.stagger>0||!slow||!outside(p)||Math.abs(turn)>1.1?0:Math.min(p.free*slow*(last||Math.abs(turn)<.5?1:.7),last?.16+Math.sqrt(2.2*Math.max(0,d-.08)):9),runner=p.gait==='run',way=runner?go(p,want,dt,folk.sexes[p.look.sex]):pace(p,want,dt,blocked?2.8:1.7);if(last&&want>0&&d<1.2){p.rest=d;p.mine=false}
    let step=Math.min(d,runner?way:p.speed*dt);
    if(step>1e-5&&!(last&&d<.7)&&!runner&&roundOthers(p,Math.sin(p.yaw)*step,Math.cos(p.yaw)*step,dt)&&!hit(p.x+by.x,p.z+by.z,p.y,.25).hitCount){p.x+=by.x;p.z+=by.z;step=Math.max(0,by.x*Math.sin(p.yaw)+by.z*Math.cos(p.yaw))}
    else{p.x+=Math.sin(p.yaw)*step;p.z+=Math.cos(p.yaw)*step}
    p.trod=(p.trod??1)+step;if(p.trod>.2){p.trod=0;p.floor=ground(p.x+fx*.12,p.z+fz*.12)}
    p.y+=clamp(((p.floor??p.y)-p.y)*Math.min(1,dt*9),-1.4*dt,1.4*dt);
    if(!runner&&GAIT.test(p.act)){tread(p,step,dt,folk.sexes[p.look.sex]);p.phase=p.time/clips(p).walk.seconds}
  }
  function stepPost(g,dt){
    // In company one speaks and the others attend.
    if(!g.talk||g.live.length<2)return;
    for(const p of g.live)if(p.up?.at>1)p.soon=0;else if(p.soon>0&&(p.soon-=dt)<=0)setAct(p,p.then);
    g.turn-=dt;
    if(g.turn>0)return;
    g.turn=3.5+6*roll();
    const next=g.live.filter(p=>p!==g.speaker&&p.base!=='squat');g.speaker=next[Math.floor(roll()*next.length)]??g.live[0];
    // Each notices in his own time who speaks now, looks up, and only some shift their stance for it.
    for(const p of g.live){
      const speaks=p===g.speaker;if(!speaks)p.eyes=Math.min(p.eyes,.2+.8*roll());
      if(p.seat||p.up?.at>1||p.base==='squat'||p.base==='lean'||!speaks&&p.act!=='talk'&&roll()<.5)continue;
      p.then=speaks?'talk':roll()<.42?'listen':stance(p,roll());p.soon=speaks?.05+.3*roll():.3+1.6*roll();
    }
  }

  // Nobody sits for long in one attitude.
  const attitudes=[['sit',.18],['sitClasp',.20],['sitChin',.16],['sitLean',.12],['sitTalk',.18],['sitPoint',.08],['sitCheer',.08]];
  function attitude(p,u){
    if(p.things.some(t=>t===folk.thing('bread',p.look.sex)&&t))return 'sitEat';
    for(const [a,w] of attitudes){u-=w;if(u<0)return a==='sitLean'&&!p.post.show||a==='sitCheer'&&!p.post.show?'sitClasp':a}
    return 'sit';
  }
  function fidget(p,dt){
    if(p.base!=='sit'||p.post.when==='work')return;
    p.fidget=(p.fidget??5+20*roll())-dt;if(p.fidget>0)return;
    p.fidget=/Cheer|Point/.test(p.act)?9+16*roll():/Talk/.test(p.act)?5+7*roll():8+22*roll();
    const next=attitude(p,roll());if(next!==p.act)setAct(p,next);
    if(/Cheer|Point/.test(p.act))p.fidget=2.5+3*roll();
  }

  // Now and then one of those who sit gets up, stands for a while and sits down again: the only way anybody sees weight leave a bench.
  // p.up.at: 0 he rises, 1 he stands, 2 he steps back to his place, 3 he sits down. How often is a guess.
  const places=(u,p)=>{const k=RISE.ahead*p.look.tall*p.look.broad;return [u.x+Math.sin(u.yaw)*k,u.z+Math.cos(u.yaw)*k]};
  function mayRise(p,eye){
    const g=p.post,m=g.people?.[p.member];
    if(p.base!=='sit'||g.when==='work'||g.show||g.story||p.resident||p.mix>.02||p.heed>0||!m||m.lift||m.front||!clips(p).rise||p.things.length>p.look.things.length||g.live.some(o=>o.up)||Math.hypot(p.x-eye.x,p.z-eye.z)>26)return false;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw),[x,z]=places(p,p);
    return [0,.18,.4].every(k=>Math.abs(ground(x+s*k,z+c*k)-p.y)<.035)&&!hit(x,z,p.y,.10).hitCount&&!hit(x+s*.2,z+c*.2,p.y,.22).hitCount&&!crowdedAt(x+s*.15,z+c*.15,p,.5)&&Math.hypot(x-eye.x,z-eye.z)>1.1&&!inFrame(x,z,.2);
  }
  function rises(p,dt,eye){
    let u=p.up;const c=clips(p).rise;
    if(!u){
      if((p.sits=(p.sits??4+40*roll())-dt)>0)return;p.sits=20+40*roll();if(!mayRise(p,eye))return;
      u=p.up={at:0,x:p.x,z:p.z,yaw:p.yaw,rate:p.rate};p.rate=p.look.age==='elder'?.70:p.look.age==='youth'?1.15:.92+.12*roll();
      p.was=p.act;p.wasTime=p.time;p.act='sitRise';p.time=0;p.mix=1;p.fade=.6;p.next=null;p.hold=0;return;
    }
    if(u.at===0||u.at===3){
      const back=u.at===3,own=p.act==='rise'||p.act==='sitRise';if(back)p.time=Math.max(0,p.time-dt*p.rate*.85);else p.time=Math.min(p.time,c.seconds-1e-3);
      // The cloth of the seat gives way to that of one who stands while the seat lifts.
      if(back?p.act==='rise'&&p.time<(RISE.cloth+.12)*c.seconds:p.act==='sitRise'&&p.time>RISE.cloth*c.seconds){p.was=p.act;p.act=back?'sitRise':'rise';p.mix=1;p.fade=.8}
      if(own&&/^(rise|sitRise)$/.test(p.was))p.wasTime=p.time;
      if(!back&&p.time>=c.seconds-1e-3){
        [p.x,p.z]=places(u,p);p.act=p.was='idle';p.time=p.mix=0;p.seat=false;p.sit=0;p.base='idle';p.rate=u.rate;p.exact=true;p.feet=p.move=null;p.ease=1.2+3*roll();u.at=1;u.left=8+16*roll();
      }else if(back&&!(p.time>0)){p.up=null;p.rate=u.rate;p.sits=25+45*roll();p.base='sit';setAct(p,attitude(p,roll()))}
      return;
    }
    if(u.at===1){if(p.feet&&u.left<7)p.exact=false;if((u.left-=dt)>0||p.heed>0||p.mix>.02||p.step||p.next||p.soon>0||pressed.has(p))return;u.at=2;u.wait=0}
    if(p.heed>0||pressed.has(p)){u.at=1;u.left=2;p.exact=false;return}
    // Back to where he stood up, facing as he did, and then exactly into that attitude.
    const [x,z]=places(u,p),a=wrap(u.yaw-p.yaw);p.faced=null;p.exact=true;if(p.move){p.move.over=0;p.move.wait=1}p.yaw=wrap(p.yaw+clamp(a*4,-1.4,1.4)*dt);
    if(Math.hypot(x-p.x,z-p.z)>.013){p.step??=[x,z];return}
    if(Math.abs(a)>.004||p.step)return;
    if(p.act!=='idle'||!u.set){u.set=true;setAct(p,'idle',0)}p.time=0;p.hold=.2;
    if(p.mix>0||(u.wait+=dt)<.25||p.feet?.some(f=>f.mode||f.need>.014)&&u.wait<2)return;
    p.x=u.x;p.z=u.z;p.yaw=u.yaw;p.act=p.was='rise';p.time=c.seconds-1e-3;p.mix=0;p.seat=true;p.sit=1;p.base='sit';p.rate=p.look.age==='elder'?.72:.95+.15*roll();p.exact=false;u.at=3;
  }

  // Work goes now faster, now slower. With the tool down he stops for breath.
  const PAUSE=/^(pound|chisel|hoe|knead|draw|sweep)$/;
  function work(p,dt,c){
    if(p.hold>0){p.hold-=dt;return}
    const was=p.time;p.time+=dt*(p.rate??1)*(1+.07*Math.sin((p.move?.air??p.time)*.31+seedOf(p)));
    if(PAUSE.test(p.act)&&Math.floor(was/c.seconds)<Math.floor(p.time/c.seconds)&&(p.blows=(p.blows??6*roll())-1)<0){
      p.blows=(6+14*roll())/Math.sqrt(c.seconds);p.hold=.5+1.9*roll();p.time=Math.floor(p.time/c.seconds)*c.seconds;p.eyes=.15;
    }
  }

  // ---------------------------------------------------------------- looking
  /** Somebody or some animal going by, to follow with the eyes for a while. */
  function passer(p){
    let best=64;
    around(p.x,p.z,8,o=>{if(o===p||o.post===p.post&&p.post||!(o.speed>.1||o.owner))return;const n=(o.x-p.x)**2+(o.z-p.z)**2;if(n<best&&n>1.5&&Math.abs(wrap(Math.atan2(o.x-p.x,o.z-p.z)-p.yaw))<1.25){best=n;p.watching=o}});
    return !!p.watching;
  }
  function look(p,dt,eye){
    p.eyes-=dt;
    const dx=eye.x-p.x,dz=eye.z-p.z,d=Math.hypot(dx,dz),to=Math.abs(wrap(Math.atan2(dx,dz)-p.yaw));
    if(p.base==='sleep'){p.wantGaze=p.wantPitch=p.twist=p.gaze=p.pitch=p.gazeV=p.pitchV=0;return}
    if(p.eyes<0){
      p.eyes=1.4+3.4*roll();p.watching=null;p.drift=(roll()-.5)*(p.walker?.5:1.0);p.dip=(roll()-.35)*.16;
      const busy=!(p.hold>0)&&/pound|chisel|knead|wheel|sweep|squat|spin|pick|tread|hoe|setStone|draw|turnOver|scoop|tip|pour|libate|lyre|rope/.test(p.base??'');
      const lead=p.with??p,says=lead.mates?lead.speaks:null,talks=!!lead.mates&&(p===lead||TALKS.test(p.role));
      if(d<4.2&&to<1.7&&roll()<(busy?.35:talks?.25:p.walker?.55:.62))p.watching='visitor';
      // On the way the one who listens looks at the other more than the one who speaks. Both mind the road.
      else if(talks&&roll()<(lead.lull>0?.9:says===p?.45:says?.68:.2)){
        p.watching=says&&says!==p?says:p===lead?lead.mates.find(m=>m.with===p&&TALKS.test(m.role))??null:lead;p.eyes=says===p?.7+1.1*roll():1+2*roll();
        if(says&&says!==p&&roll()<.35){p.yes=1;p.deep=.05+.07*roll()}
      }
      else if(p.post&&!busy&&!p.post.show&&roll()<(p.post.talk?.16:.5)&&passer(p)){}
      else if(p.post?.talk&&p.post.speaker&&p.post.speaker!==p){p.watching=p.post.speaker;if(roll()<.3){p.yes=1;p.deep=.05+.07*roll()}}
      else if(p.post?.talk&&p.post.live?.length>1){const o=p.post.live.filter(o=>o!==p);p.watching=o[Math.floor(roll()*o.length)]}
      else if(p.walker&&d<16){let best=9;around(p.x,p.z,3,o=>{const n=(o.x-p.x)**2+(o.z-p.z)**2;if(o!==p&&n<best&&Math.abs(wrap(Math.atan2(o.x-p.x,o.z-p.z)-p.yaw))<1){best=n;p.watching=o}})}
      if(busy&&!p.watching){p.drift=0;p.dip=0}
    }
    let a=p.drift??0,b=p.dip??0;
    // The head goes round before the body does.
    if((p.walker||p.round?.path)&&Math.abs(p.toward??0)>.25)a=clamp(a*.3+p.toward*.75,-1.1,1.1);
    if(p.watching){
      const v=p.watching,mx=v==='visitor'?eye.x:v.x,mz=v==='visitor'?eye.z:v.z,my=v==='visitor'?eye.y:v.y+(v.seat?1.18:/squat|ground/.test(v.base)?.85:1.62)*v.look.tall;
      const n=Math.hypot(mx-p.x,mz-p.z),h=p.y+(p.seat?1.18:/squat|ground/.test(p.base)?.85:1.62)*p.look.tall;
      a=wrap(Math.atan2(mx-p.x,mz-p.z)-p.yaw);b=Math.atan2(h-my,Math.max(.5,n));
      if(Math.abs(a)>2){a=0;b=0;p.watching=null}else if(p.walker&&v!=='visitor'&&mine(p,v))a=clamp(a,-.98,.98); // the eyes do the rest
    }
    a=clamp(a,-1.25,1.25);b=clamp(b,-.45,.55);
    if(/carry|balance|shoulder|restLoad/.test(p.act)){a*=.45;b*=.3}
    // A head is heavy: it begins to turn softly and comes to rest softly, within some half a second.
    const W=7.5,X=Math.exp(-W*dt);let e=p.wantGaze-a,v=(p.gazeV??0)+W*e;p.wantGaze=a+(e+v*dt)*X;p.gazeV=((p.gazeV??0)-W*v*dt)*X;
    e=p.wantPitch-b;v=(p.pitchV??0)+W*e;p.wantPitch=b+(e+v*dt)*X;p.pitchV=((p.pitchV??0)-W*v*dt)*X;
    // Whoever listens nods now and then.
    if(p.yes>0){p.yes=Math.max(0,p.yes-dt/.9);const u=1-p.yes;p.nod=p.deep*Math.sin(u*Math.PI*2)**2*(1-.45*u)}
    // Into a turn the shoulders go with the head, and the hips come after.
    const lead_=p.walker?clamp((Math.abs(p.toward??0)-.12)/.6,0,1):0;p.lead=(p.lead??0)+(lead_-(p.lead??0))*(1-Math.exp(-5*dt));
    p.twist=p.wantGaze*(p.walker?.12+.22*p.lead:.26);p.gaze=p.wantGaze-p.twist;p.pitch=p.wantPitch;
  }

  // ------------------------------------------------------------------- turn
  // ------------------------------------------------------------ making room
  // Nobody can shut the visitor in. Whoever he presses against looks up, goes
  // half a step aside if there is room, and can be slipped past after a
  // second. That goes for the seated, for animals and for a led horse too.
  const solidR=p=>p.radius??(p.mount?.5:p.seat?.30:.24),slim=p=>solidR(p)*(1-.8*(p.soft??0));
  const pressed=new Set(),STILL=/squat|sleep|ground|tread|pick|hoe|setStone|draw|turnOver|scoop|tip|pour|libate|pound|chisel|knead|wheel|spin|lyre|lean/;
  function aside(p,wx,wz,eye){
    const side=(p.x-eye.x)*wz-(p.z-eye.z)*wx,first=side<0?-1:1;
    for(const k of [first,-first])for(const l of [.46,.32]){
      const x=p.x+wz*k*l,z=p.z-wx*k*l;
      if(!inFrame(x,z,.1)&&!hit(x,z,p.y,.25).hitCount&&Math.abs(ground(x,z)-p.y)<.2&&!crowdedAt(x,z,p,.42))return p.step=[x,z];
    }
  }
  function crowdedAt(x,z,p,r){let bad=false;around(x,z,r,o=>{if(o!==p&&(o.x-x)**2+(o.z-z)**2<r*r)bad=true});return bad}
  // Struck by his shoulder, or by the whole of him: jostle.js. Whoever sits, works, rides or plays a part leans and looks, and keeps his place; whoever is spoken to does so when he is only brushed.
  const keeps=(p,force)=>p.seat||p.mount||p.resident||p.up||p.heed>0&&force==='brush'||p.post?.story||p.post?.show||STILL.test(p.base)||p.round&&!p.round.path||!!(m=>m&&(m.lift||m.front||m.sit||m.court||m.y!=null||m.trusted&&Math.abs(ground(p.x,p.z)-p.y)>.06))(p.round?null:p.post?.people?.[p.member]);
  const jostle=createJostle({hit,ground,frame:inFrame,around,radius:solidR,fixed:keeps,bump});
  function makeRoom(dt,eye){
    const w=eye.wish,h=eye.horse,press=(p,x,z,reach)=>{
      const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
      return d<solidR(p)+reach&&(d<.05||(dx*w[0]+dz*w[1])/d>.2);
    };
    if(w)around(eye.x,eye.z,3.4,p=>{
      if(Math.abs(p.y-eye.y)>2.6)return;
      if(press(p,eye.x,eye.z,.62)||h&&(press(p,h.x,h.z,.95)||press(p,h.x+h.fx,h.z+h.fz,.6))){p.press=Math.min(2,(p.press??0)+2*dt);pressed.add(p)}
    });
    for(const p of pressed){
      p.press-=dt;const near=Math.min(Math.hypot(p.x-eye.x,p.z-eye.z)-.42,h?Math.min(...[-.8,0,.8].map(k=>Math.hypot(p.x-h.x-h.fx*k,p.z-h.z-h.fz*k)))-.45:9)<solidR(p)+.12;
      if(p.press<=0&&!near||p.gone||Math.hypot(p.x-eye.x,p.z-eye.z)>6){p.press=0;p.soft=Math.max(0,(p.soft??0)-3*dt);if(!p.soft||p.gone)pressed.delete(p);continue}
      p.press=Math.max(0,p.press);
      if(p.press>.15&&p.look?.sex&&p.base!=='sleep'){p.watching='visitor';p.eyes=Math.max(p.eyes??0,1.5)}
      if(p.press>.35&&w&&!p.step&&!p.moved&&p.post&&!p.post.story&&!p.resident&&!p.round&&!p.walker&&!p.seat&&!STILL.test(p.base)&&!p.post.people?.[p.member]?.trusted&&!aside(p,w[0],w[1],eye))p.moved=true;else if(p.step&&p.post&&!p.walker&&!p.round)jostle.leaves(p);
      if(p.press>.42)p.soft=Math.min(1,(p.soft??0)+2.8*dt);
    }
    for(const p of people)if(p.step){
      const dx=p.step[0]-p.x,dz=p.step[1]-p.z,d=Math.hypot(dx,dz),l=Math.min(d,(.18+1.1*Math.min(d,.3))*dt);
      if(d<.012){p.step=null;p.moved=true;p.rested=4;continue}
      p.x+=dx/d*l;p.z+=dz/d*l;p.y+=clamp(ground(p.x,p.z)-p.y,-dt,dt);
    }else if(p.moved&&(p.rested-=dt)<0&&!pressed.has(p))p.moved=false;
  }
  /** Would somebody at m shut a lane or a doorway? Walls close on both sides, and a way through. */
  function shuts(m,y){
    if(!hit(m.x,m.z,y,1.05).hitCount)return false;
    const open=(x,z,s,c,far)=>{for(let k=.3;k<=far;k+=.25)if(hit(x+s*k,z+c*k,y,.10).hitCount)return k;return 9};
    for(let i=0;i<8;i++){
      const a=i*Math.PI/8,s=Math.sin(a),c=Math.cos(a);
      for(const o of [0,.55,-.55]){
        const x=m.x+c*o,z=m.z-s*o;if(o&&hit(x,z,y,.10).hitCount)continue;
        const l=open(x,z,s,c,1.0),r=open(x,z,-s,-c,1.0);
        if(l<2&&r<2&&open(x,z,c,-s,1.4)>8&&open(x,z,-c,s,1.4)>8)return true;
      }
    }
    return false;
  }

  const forward={x:0,z:-1};
  function inView(x,z,eye){
    const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);
    return d<5||(dx*forward.x+dz*forward.z)/d>.42;
  }
  function populate(eye,sudden){
    const h=hour(),street=bustle.street(h)*abroad(),out=g=>!inSeason(g.days)?-1:bustle[g.when](h)*(g.story||g.show?1:turnout(g.when,g.under??=!!outdoors.under?.(g.x,g.z)));
    const jump=sudden;let budget=jump?1e9:10;
    // Posts first, so walkers find them standing.
    for(let i=Math.floor((eye.x-REACH)/50);i<=Math.floor((eye.x+REACH)/50);i++)for(let j=Math.floor((eye.z-REACH)/50);j<=Math.floor((eye.z+REACH)/50);j++)
      for(const g of postGrid.get(i*4096+j)??[]){
        if(g.live||g.dead||budget<=0)continue;
        const d=Math.hypot(g.x-eye.x,g.z-eye.z);
        if(d>(g.reach??REACH)||g.dice>out(g))continue;
        if(!jump&&d<52&&inView(g.x,g.z,eye))continue;
        budget-=g.show?.1:1;open(g);
      }
    for(const g of posts)if(g.live){
      const d=Math.hypot(g.x-eye.x,g.z-eye.z);
      if(d>(g.reach?g.reach+8:LEAVE)||g.dice>out(g)&&(jump||d>60||!inView(g.x,g.z,eye)&&d>9))close(g);
    }
    // Then the streets.
    let want=0;const near=[];
    net.near(eye.x,eye.z,REACH,p=>{const w=Math.min(1.25,.22+p.s.width*.075)*p.s.weight;want+=w;near.push([p,w*(throng>1&&inView(p.x,p.z,eye)?3:1)])});
    // `throng` fills the streets for the film, which need not run in real time.
    want=Math.min(118,want*street)*throng;
    for(const p of walkers){
      const d=Math.hypot(p.x-eye.x,p.z-eye.z);
      // Nobody walks into the lens of the film.
      if(throng>1&&d<6&&p.s){const to=(eye.x-p.x)*Math.sin(p.yaw)+(eye.z-p.z)*Math.cos(p.yaw);if(d<2.6||!inView(p.x,p.z,eye)){p.gone=true;walkers.delete(p);continue}if(to>d*.8&&!p.shied&&!p.with){p.shied=true;turnBack(p)}}
      if(d>LEAVE||(walkers.size>want*1.12+1&&(jump||d>62||!inView(p.x,p.z,eye)&&d>8))||p.stuck>3&&!inView(p.x,p.z,eye)){p.gone=true;walkers.delete(p)}
    }
    const total=near.reduce((n,[,w])=>n+w,0);let tries=jump?900:8;
    while(walkers.size<want-.5&&tries-->0&&total>0){
      let t=roll()*total,pick=null;for(const [p,w] of near){t-=w;if(t<=0){pick=p;break}}
      if(!pick)continue;
      const d=Math.hypot(pick.x-eye.x,pick.z-eye.z);
      if(!jump&&(d<20||d<58&&inView(pick.x,pick.z,eye)))continue;
      addWalker(pick,{sudden:jump});
    }
    for(let i=people.length-1;i>=0;i--)if(people[i].gone===true)people.splice(i,1);
  }

  function plant(p,dt,eye){
    p.planted=!!folk.sexes[p.look.sex].feet&&!p.seat&&!p.mount&&!p.resident?.fleet&&!/squat|sleep|tread|ground|^swim|^float/.test(p.base)&&Math.hypot(p.x-eye.x,p.z-eye.z)<34;
    if(p.planted)stepFeet(p,dt,folk.sexes[p.look.sex],ground);else p.feet=null;
  }
  function update(dt){
    const eye=player(),cam=camera();
    forward.x=cam.x;forward.z=cam.z;
    const h=hour(),moved=Math.hypot(eye.x-lastX,eye.z-lastZ),sudden=!(moved<18)||!(Math.abs(wrap((h-lastHour)*Math.PI/12))<.12);
    lastX=eye.x;lastZ=eye.z;lastHour=h;
    if(!Number.isFinite(moved))for(const p of people.splice(0))p.gone=true;
    refresh-=dt;
    cells.clear();for(const p of people)file(p);
    if(herds)for(const o of herds.solid())file(o);
    if(sudden||refresh<0){refresh=.2;populate(eye,sudden);cells.clear();for(const p of people)file(p);if(herds)for(const o of herds.solid())file(o)}
    dt=Math.min(dt,.1);makeRoom(dt,eye);jostle.update(dt,eye,!eye.busy);
    for(const g of posts)if(g.live)stepPost(g,dt);
    for(const p of people){
      if(p.heed>0){attend(p,dt,eye);if(p.heed<=0&&!p.walker&&!p.round&&!p.seat&&p.act==='talk')setAct(p,p.base)}
      else if(p.walker)stepWalker(p,dt,eye);
      else if(p.faced!=null&&p.post&&!p.round)turnFrom(p,dt);
      if(p.heed>0){}else if(p.round)stepRound(p,dt,eye);else if(p.post&&p.base==='idle'&&!p.resident&&!p.post.story&&!(p.up?.at>1))shift(p,dt);
      const c=clips(p)[p.act];
      if((!(p.walker||p.round)||!GAIT.test(p.act))&&!(p.up?.at===3))work(p,dt,c);
      blend(p,dt);
      if(p.up||p.seat&&p.post)rises(p,dt,eye);if(p.seat&&p.post&&!p.up)fidget(p,dt);
      if(!c.loop&&!p.up&&p.time>c.seconds-.55&&p.mix<.02)setAct(p,p.act,.02);
      const cloth=GAIT.test(p.act)?1:0;p.walk+=clamp(cloth-p.walk,-dt/.6,dt/.45);
      if(p.resident)followResident(p,dt);else look(p,dt,eye);
      plant(p,dt,eye);
    }
    stats.walkers=walkers.size;stats.posts=people.length-walkers.size;
  }

  // The named people keep their own places and their own turns of speech.
  const enlist=r=>{
    const p=person(makeLook(folk,r.who),{resident:r,x:r.x,y:r.y,z:r.z,yaw:r.yaw,post:{talk:false},act:r.act??'idle',was:r.act??'idle',base:r.act??'idle',sit:r.sit?1:0,seat:!!r.sit});
    p.things=[...p.look.things,...(r.things??[]).map(t=>folk.thing(t,p.look.sex)).filter(Boolean)];p.time=2+r.x%5;p.lag=p.time;r.person=p;
  };
  residents.forEach(enlist);
  function keepUp(p){const s=p.resident.from;if(s){p.x=s.x;p.y=s.y;p.z=s.z;p.yaw=s.yaw}
    // Aboard a boat the movement keeps the time of the boat, near and far: an oar cannot stand still.
    const f=p.resident.fleet;if(f&&clips(p)[p.act].loop)p.time=s.time??f.t+p.lag}
  function followResident(p,dt){
    const r=p.resident,s=r.from,eye=player();
    keepUp(p);
    if(s){
      setAct(p,s.voice>.3?'talk':s.attention>.3?'listen':p.base);
      if(s.attention>.15){p.watching='visitor';p.eyes=1}
    }
    look(p,dt,eye);
  }
  const all=[];
  /** Everyone to draw, the named included. */
  function everyone(eye){
    const h=hour(),night=h<4.6||h>20.4;
    all.length=0;for(const r of residents){
      if(r.fleet?.hidden)continue;if(r.far)keepUp(r.person);const d=Math.hypot(r.person.x-eye.x,r.person.z-eye.z);if(!(d<(r.far??LEAVE)))continue;
      // At night who mends and sweeps aboard has gone home; nobody goes while he is looked at.
      if(r.fleet){if(r.ashore===undefined||d>60)r.ashore=night&&!/^(row|helm|sleep)/.test(r.act);if(r.ashore)continue}
      all.push(r.person);
    }
    for(const p of people)all.push(p);
    // Beyond the table's size the furthest go undrawn.
    if(all.length>1000)all.sort((a,b)=>(a.x-eye.x)**2+(a.z-eye.z)**2-(b.x-eye.x)**2-(b.z-eye.z)**2);
    return all;
  }
  return {people,walkers,stats,posts,shoot,inFrame,jostle,
    /** f(x,z,people) → the seed of somebody who comes by here again, or nothing. */
    set again(f){again=f},
    /** Who tips grain, once a frame. */
    pouring(){const p=pouring;pouring=null;return p?.shown?p:null},
    /** People who come aboard a ship later, and go again with it. */
    board(list){for(const r of list){enlist(r);residents.push(r)}},leave(list){for(const r of list){const i=residents.indexOf(r);if(i>=0)residents.splice(i,1)}},
    cut(){frame=null;setLens(null)},update(dt){update(dt);const eye=player();for(const r of residents)if(Math.hypot(r.person.x-eye.x,r.person.z-eye.z)<60){
      const p=r.person;p.time+=dt;blend(p,dt);const c=clips(p)[p.act];if(!c.loop&&p.time>c.seconds-.55)setAct(p,p.act,.02);followResident(p,dt);plant(p,dt,eye)}},everyone,
    /** Solid bodies for the visitor. The walkers' own tests must not find themselves. */
    colliders(){
      if(probing)return [];
      const eye=player(),out=[];
      around(eye.x,eye.z,2.5,p=>{if(p.soft>.95)return;if(Math.abs(p.y-eye.y)<3)out.push({kind:'cyl',cx:p.x,cz:p.z,radius:slim(p),minY:p.y,maxY:p.y+1.7*p.look.tall,tag:'person',blocksCamera:false,isPassable:null});
        // The mortar, wheel or trough someone works at is in the way too.
        const m=p.post?.people?.[p.member];if(m?.front)out.push({kind:'cyl',cx:p.x+Math.sin(p.yaw)*m.front,cz:p.z+Math.cos(p.yaw)*m.front,radius:Math.min(.32,m.span??.22),minY:p.y,maxY:p.y+.62,tag:'person:work',blocksCamera:false,isPassable:null})});
      return out;
    },
    /** Who is within r metres, for a rider who must see them in good time. The same person is the same `who`. */
    near(x,z,r,visit){around(x,z,r,p=>{if(p.soft>.95)return;visit(p,p.x,p.y,p.z,slim(p));
      const m=p.post?.people?.[p.member];if(m?.front)visit(m,p.x+Math.sin(p.yaw)*m.front,p.y,p.z+Math.cos(p.yaw)*m.front,Math.min(.32,m.span??.22))})},
    movers(visit){for(const p of people)if((p.walker||p.round)&&p.speed>.05)visit(p,p.x,p.y,p.z,.50,1.95,.5)}};
}
