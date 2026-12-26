// What goes on in his face: where he looks, blinking, breath, feelings, speech, and what the world does to him. It has no
// mesh. It drives `face` of hero-head.js and knows nothing of how the head is made; to the neck it gives a little of its own.
//
//   buildActing(ctx, {face}) → {follow(dt,motion), reset()}, and puts itself on the face: body.face.act
//   act.say(text, {how, seconds, mood})   he says this now. how: speak, mutter, sing, call (hero-speech.js). Returns the seconds it takes
//   act.hush()                            and stops
//   act.speaking                          seconds left of what he says, or 0
//   act.feel(mood, seconds)               a name of MOODS (hero-feelings.js), {worry,knit,smile,lids}, or null; stays until the next one, or so long
//   act.react(name, strength)             a name of REACTIONS: wince, startle, land …
//   act.base(mood)                        what lies under it as long as a scene lasts, at two thirds of its strength
//   act.look(target)                      () => {x,y,z} in the city, an eye to look into, or null: his own choice
//   act.hears(text, mood)                 somebody says this to him, and feels so: a third of it is seen in his face
//   act.breath                            0..1, out and in; act.inhale -1..1, how the air goes; act.air 0..1, where in a breath he is
//
// The eyes go first, in one jump; the head follows at its own pace while they rest on the thing they found (the
// vestibulo-ocular reflex); a big jump takes a blink with it. How fast an eye jumps: Bahill, Clark and Stark, "The main sequence",
// Mathematical Biosciences 24 (1975). How often people look at each other in talk: Kendon, "Some functions of gaze-direction in
// social interaction", Acta Psychologica 26 (1967): less while speaking than while listening, away at the beginning, back at the end.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {on} from './bus.js';
import {lineOf,BABBLE,MUTTERS} from './hero-speech.js';
import {CALM,MOODS,REACTIONS,STRAIN,LETGO,SUN,PANT,HABITS,ofFour,moodOf,politeAt,sides} from './hero-feelings.js';
import {turnOf} from './hero-moods.js';
import {ballCast} from './hero-camera.js';
import {faceLines} from './hero-lines.js';

const {X,Y,Z}=axes,TAU=2*Math.PI,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(v,a=0,b=1)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,ease=(k,dt)=>1-Math.exp(-k*dt),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const EYES=new Vector3(0,1.686,.094),WIDE=.50,LOW=.42,HIGH=.34,LID=.08,HANG=.19,ROLL=.135; // the middle between his eyes at rest; how far an eye turns, radians; HANG: a lid never hangs lower than this but in a blink, so that iris and pupil are seen in every mood; ROLL: how far his head lies on one side for long
const EXTRA=['lids','tilt','drop','lean','lift','chest','hands','eyes','away','quick'];
const table=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,sides(v)])),MOOD=table(MOODS),HIT=Object.fromEntries(Object.entries({...REACTIONS,...HABITS}).map(([k,r])=>[k,{...r,face:sides(r.face)}])),calm=sides(CALM),strain=sides(STRAIN),letgo=sides(LETGO),sun=sides(SUN),pant=sides(PANT);
// No face is the same on both sides.
const UNEVEN={browOuterUpLeft:1.10,browOuterUpRight:.90,mouthSmileLeft:1.07,mouthSmileRight:.93,browDownLeft:.95,browDownRight:1.05,eyeSquintLeft:1.05,eyeSquintRight:.95};
const SPOKEN=/^(mouth(Smile|Frown|Press|Stretch|Dimple|Shrug|Funnel|Pucker|Roll|Lower|Upper|Close)|jaw|tongue)/;
const PEOPLE=/^(person|resident|crowd)/;
const ZERO=[0,0],axis=new Vector3(),along=new Vector3(),v=new Vector3(),w=new Vector3(),q=new Quaternion(),q1=new Quaternion();

export function buildActing(ctx,{face}){
  // A row of numbers that looks like chance and is the same every time.
  let s=20411;const chance=()=>(s=s*16807%2147483647)/2147483647,between=(a,b)=>a+(b-a)*chance(),swing=()=>chance()+chance()-1;
  const want={},shown={},mood={},lines=faceLines(ctx.root?.getObjectByName?.('hero-head'));let clock=0,tier=0,seen=null,held=null;
  // ---- feelings ----
  let feels=null,ground=null,until=Infinity,passing=null,passes=0,polite=null,stare=0,habit=between(3,6),last='';const hits=[],QUIET=Object.keys(HABITS);
  const part=(m,k)=>m&&Object.fromEntries(Object.entries(m).map(([n,x])=>[n,n==='away'||n==='quick'?1+(x-1)*k:x*k]));
  const named=m=>m==null?null:typeof m==='string'?MOOD[m]??null:sides('worry' in m||'smile' in m||'knit' in m?ofFour(m):m);
  const mixed=(a,b)=>{if(!a)return b;const o={...a};for(const k in b)o[k]=k==='away'||k==='quick'?(o[k]??1)*b[k]:Math.max(o[k]??0,b[k]);return o};
  // ---- speech ----
  let line=null,said=0,voice=0,beat=0,rest=0,sign=0,brows=0,lift=0;const mouth={},NOD={x:0,v:0},TURN={x:0,v:0};let shake=9;
  // ---- eyes ----
  let asides=0,target=null,mode='',next=0,dy=0,dp=0,point=null,spotAt=0,jump=1,jumpT=.05,ox=0,oy=0,ex=0,ey=0,mx=0,my=0,tiny=0,gx=9,gy=9;
  const turned={x:0,v:0},bent={x:0,v:0},trunk={x:0,v:0};let side=1;
  // ---- lids ----
  let blink=9,blinks=between(1,3),twice=false,force=1;
  // ---- body ----
  let own_awe=0,limit=ROLL,phase=0,squint=0,dazzled=0,shaded=false,ray=0,toil=0,low=null,wide=0,marvel=0,wasY=0,gone=null,tilt=0,drop=0,lean=0,shrug=0,spent=0,behind=0,after=null,nodIn=between(2,5),again=0,wasUp=null,mutters=70,muttered=0,run=0,blown=0,pull=0,loose=0,eased=1,chest=0,hands=0,cock=0,cockIn=2,lasts=0,was=null;

  const spring=(o,to,k,dt,give=1)=>{const n=Math.max(1,Math.ceil(dt*90)),d=dt/n;for(let i=0;i<n;i++){o.v+=(k*k*(to-o.x)-2*give*k*o.v)*d;o.x+=o.v*d}return o.x};
  // Slow wandering without a beat of its own, -1..1.
  const drift=(t,n)=>.5*Math.sin(t*.73+n*1.7)+.3*Math.sin(t*1.37+n*2.9)+.2*Math.sin(t*2.41+n*4.1);
  const wink=(hard=1,least=1.1)=>{if(blink>least&&stare<=0){blink=0;force=hard}};

  /** A courtesy: half the face of somebody who is really glad, for as long as its sentence lasts. */
  const courtesy=(text,l)=>{const n=politeAt(text),ends=l.rests.filter(r=>r.end),a=n>0?ends[n-1]:null,b=ends[n];return {face:part(MOOD.warm,.5),from:clock+(a?a.t:0),to:clock+(b?b.t+.15:l.seconds+.5)}};

  const act={
    get speaking(){return line?Math.max(0,line.seconds-said):0},get breath(){return .5-.5*Math.cos(phase)},get inhale(){return Math.sin(phase)},
    /** Where in a breath he is, 0 to 1: in until .36, then out. The chest goes by it too (hero-stand.js), so that mouth and breast draw one breath. */
    get air(){const p=((phase%TAU)+TAU)%TAU;return p<Math.PI?.36*p/Math.PI:.36+.64*(p/Math.PI-1)},get mood(){return feels},
    say(text,{how='speak',seconds=null,mood=null}={}){
      const l=lineOf(text,{how,seconds});if(!l.seconds)return 0;
      line=l;said=0;beat=rest=sign=0;let m=mood??turnOf(text);polite=null;if(!m&&!feels&&!ground){m=moodOf(text);if(m==='warm'){polite=courtesy(text,l);m=l.asks?'curious':null}}passing=named(m);passes=l.seconds+.9;next=0;mode='';return l.seconds;
    },
    hush(){if(line)line={...line,seconds:Math.min(line.seconds,said+.12)}},
    feel(m,seconds=Infinity){feels=named(m);until=clock+seconds;passing=polite=null},
    base(m){ground=part(named(m),.66)},
    react(name,k=1){const r=HIT[name];if(!r)return;if(hits.length>5)hits.shift();hits.push({r,t:0,k});habit=Math.max(habit,4);if(r.face.eyeBlinkLeft)blink=9;if(r.open){stare=r.open;blink=9;blinks=Math.max(blinks,r.open+.15)}},
    look(t){target=t??null;mode='';next=0},get looks(){return target},
    hears(text,mood=null){if(!text)return;const t=String(text);
      if(mood&&MOOD[mood]){passing=mixed(feels??ground,part(MOOD[mood],.34));passes=clamp(t.length/15,1.6,6)}
      else if(!feels&&!ground){passing=/\?\s*$/.test(t)?part(MOOD.curious,.6):/!/.test(t)?named({browOuterUp_:.30,eyeWide_:.18}):null;passes=1.6}nodIn=clamp(String(text).length/15.5,1.2,7)+between(-.3,.6)}};
  face.act=act;
  on('bump',e=>{act.react(e.force==='brush'?'brush':'wince',e.force==='run'?1:e.force==='walk'?.72:1);if(e.x!==undefined&&seen)glance(e.x,e.z,e.force==='brush'?.5:1.1)});
  on('knock',e=>{if(e.force==='rub')return;act.react('startle',e.by==='body'?.9:.5);if(e.by==='body'&&e.force!=='rock'&&seen){const l=Math.hypot(e.x,e.z)||1;after={t:.45,x:seen.x+e.x/l*1.1,y:seen.y+.1,z:seen.z+e.z/l*1.1}}});
  // What breaks he looks at, as soon as he has taken it in.
  on('jar',e=>{if(e.what!=='broken'||!seen||Math.hypot(e.x-seen.x,e.z-seen.z)>4)return;act.react('startle',1);after={t:.45,x:e.x,y:e.y,z:e.z}});
  on('land',e=>{const h=e.height??0;if(h>.35)act.react('land',clamp(.35+.5*h))});
  on('jump',e=>act.react('up',e.height>.6?.9:.5));on('climb',()=>act.react('up',1));
  on('climbed',()=>{passing=null;act.react('puff',1)});on('barred',()=>act.react('well',1));on('swim',e=>{if(e.what==='in')act.react('startle',.45)});
  /** He looks at what he ran into: (x,z) from him to it. */
  function glance(x,z,seconds){const m=seen,l=Math.hypot(x,z)||1,px=m.x+x/l*.7,pz=m.z+z/l*.7,h=m.y+1.55;point=()=>({x:px,y:h,z:pz});mode='thing';next=clock+seconds;leap()}
  /** The eyes start for another place: what they lack is made up within the time of the jump. */
  function leap(){jump=0}

  /** Who he talks with, if anybody. */
  function partner(hero){
    if(target)return target();const t=hero?.talks?.at?.(-1);return t&&!t.over&&!t.other.still?t.other.at():null;
  }
  const near=[];
  function someone(hero,m){
    const world=hero?.world;if(!world?._collect)return null;near.length=0;const R=7;
    for(const c of world._collect(m.x-R,m.x+R,m.z-R,m.z+R)){if(!PEOPLE.test(c.tag??''))continue;const x=c.cx-m.x,z=c.cz-m.z,d=Math.hypot(x,z);if(d>.8&&d<R&&Math.abs(wrap(Math.atan2(x,z)-m.yaw))<1.0&&Math.abs((c.maxY??0)-m.y-1.7)<1.2)near.push(c)}
    if(!near.length)return null;const c=near[Math.floor(chance()*near.length)],y=c.maxY-.13;return ()=>({x:c.cx,y,z:c.cz});
  }
  /** Where to look next. */
  function choose(hero,m,you,go){
    const speaks=voice>.4,f=(passing??feels)?.away??1,lively=(feels?.quick??1);point=null;leap();
    if(you){
      // At one eye, at the other, at the mouth; and away, more while he speaks: to begin with, and to find the word.
      const away=mode==='you'&&chance()<(speaks?.34:.10)*f;
      const low=(want.eyes??0)>.04;if(away){mode='away';dy=(chance()<.5?-1:1)*(low?between(.20,.40):between(.14,.34));dp=low?between(.05,.15)+2.4*Math.max(0,want.eyes-.10):between(-.10,.14);next=clock+between(.45,1.15)/lively}
      else{mode='you';const n=chance();dy=n<.42?.030:n<.84?-.030:0;dp=n<.84?0:.062;next=clock+between(.55,f>2?1.1:speaks?1.6:2.4)/lively}
      return;
    }
    const n=chance();
    if(marvel>0||own_awe>0&&own_awe<4){mode='view';if(marvel>6.8||marvel<=0){dy=dp=0;next=clock+(marvel>0?marvel-6.7:4-own_awe)}else{dy=between(-.55,.55);dp=between(-.06,.05);next=clock+between(1.3,2.6)}return} // first he only stands and sees it
    if(n<.30&&(point=someone(hero,m))){mode='thing';next=clock+between(.7,1.9);return}
    mode='way';
    // On his way he minds the way, and steps; standing he lets his eyes go round.
    if(go>.4){dy=swing()*.20/(1+.3*go);dp=chance()<.26?between(.10,.20):between(-.03,.05);next=clock+between(.5,1.9)}
    else if(n<.58){dy+=swing()*.10;dp=clamp(dp+swing()*.05,-.06,.10);next=clock+between(.35,1.7)}
    else{const far=(dy>0?-1:1)*between(.30,.72);dy=far;dp=between(-.09,.12);next=clock+between(1.1,2.8)}
    dy=clamp(dy,-.72,.72);
  }
  /** What the light does: how much of the sun falls into his eyes. */
  function glare(hero,m,dt,H){
    const e=hero?.walker?.engine,d=e?.sunDir,high=e?.skyState?.sun?.altitudeDeg;
    if(!d||!(high>.5)||hero.indoors){squint+=(0-squint)*ease(2.5,dt);return}
    if((ray-=dt)<0){ray=.4+.2*chance();const a=[m.x,m.y+1.68,m.z];shaded=hero.world?ballCast(hero.world,a,[a[0]+d.x*14,a[1]+d.y*14,a[2]+d.z*14],.05)<1:false}
    v.set(0,0,1).applyQuaternion(H);const c=Math.cos(m.yaw),n=Math.sin(m.yaw),x=v.x*c+v.z*n,z=-v.x*n+v.z*c,dot=x*d.x+v.y*d.y+z*d.z,flat=(x*d.x+z*d.z)/((Math.hypot(x,z)*Math.hypot(d.x,d.z))||1);
    // Straight into it, or with a bright sky before him. Of a high sun the brow keeps the most from him.
    const into=smooth(flat,.15,.92)*(1-.74*smooth(high,38,62))*smooth(high,.5,5),to=shaded?.04:clamp(.10+.90*into+.10*smooth(dot,.6,.95));dazzled=to>.3?Math.min(6,dazzled+dt):Math.max(0,dazzled-dt);const used=to*(1-.6*smooth(dazzled,1.2,4)); // after two seconds his eyes are used to it
    squint+=(used-squint)*ease(used>squint?5:1.2,dt);
  }
  const add=(from,k)=>{if(k>.002)for(const n in from){const a=from[n]*k*(UNEVEN[n]??1),b=want[n]??0;want[n]=EXTRA.includes(n)?b+a:b>0&&a>0?1-(1-Math.min(1,b))*(1-Math.min(1,a)):b+a}};
  const plus=(n,a)=>{want[n]=(want[n]??0)+a},both=(n,a)=>{plus(n+'Left',a);plus(n+'Right',a)};

  /**
   * Talking and listening are two recordings of a whole man, and the body holds one or the other. From one to the other he goes over in half a
   * second: whoever was in the middle of a word would else be somebody else in the next picture. Both are read only while he is on the way.
   */
  let way=0,wayAt=0,wayTo=0,read=0,row=null,both_talk=null;
  function both_(m){
    if(!m.talk||!m.listen||m.talk===both_talk)return;const {talk,listen}=m;
    both_talk=(time,out)=>{
      const to=m.act==='listen'?1:m.act==='talk'?0:wayTo;if(!((m.talking??0)>.03)){way=wayTo=to;wayAt=1}
      const dt=clamp(time-read,0,.1);read=time;if(to!==wayTo){wayTo=to;wayAt=1-wayAt}wayAt=Math.min(1,wayAt+dt/.55);way=wayTo?smooth(wayAt):1-smooth(wayAt);
      if(way<=0)return talk(time,out);if(way>=1)return listen(time,out);
      row??=out.map(()=>new Quaternion());talk(time,out);listen(time,row);for(let i=0;i<out.length;i++)out[i].slerp(row[i],way);
    };
    m.talk=m.listen=both_talk;
  }

  function follow(dt,m){
    if(!m||!(dt>0))return;const {pose}=ctx,hero=m.jolt?.hero??null;seen=m;clock+=dt;dt=Math.min(dt,.1);
    both_(m);const effort=m.effort??0,go=m.speed??0,you=partner(hero);if(clock>until){feels=null;until=Infinity}
    // Told only that he talks, not what: then something.
    const talks=m.act==='talk'&&(m.talking??0)>.5;if(talks&&!line&&gone!=='babble'){act.say(BABBLE);passing=null;gone='babble'}else if(!talks&&gone==='babble'){act.hush();gone=null}
    // On a long way by himself he goes over his accounts, now and then.
    if(go>.5&&go<2.4&&!you&&!line&&effort<.25&&!hero?.vault&&!hero?.horse?.ridden&&!hero?.swim?.on&&(mutters-=dt)<0){mutters=between(70,150);act.say(MUTTERS[muttered++%MUTTERS.length],{how:'mutter'});passing=null}
    if(you&&line?.how==='mutter')act.hush();

    // ---- breath: slow at rest, deep and quick after a run ----
    // What he has lost of it shows for ten seconds after he stands again.
    const lost=clamp(1-(hero?.breath??1));spent=Math.max(lost,spent-dt/(go>2?40:11));
    // Three seconds of a sprint part his lips, eight take all he has; when he stands it takes him as long to have it back.
    run=clamp(run+(go>4.9?dt:-dt*(go>2?.45:.8)),0,8.5);const hard=Math.max(.7*smooth(effort,.10,.75),smooth(spent,.24,.90),smooth(run,1.4,6.6));
    if(hard>.6)blown=1;else if(blown&&hard<.10&&!line){blown=0;act.react('swallow',1.3)}
    // Before a wide view the air goes in once, slowly, and out again.
    phase+=own_awe>0&&own_awe<4.6?wrap(TAU*own_awe/4.6-phase)*ease(5,dt):TAU*dt*(.24+.60*hard)*(Math.sin(phase)>0?.5/.36:.5/.64);const air=act.inhale,full=act.breath;

    // ---- a wide view after a climb ----
    if(low===null||Math.abs(m.y-wasY)>6)low=m.y;wasY=m.y;low=Math.min(m.y,low+.03*dt);
    wide=m.y-low>22&&go<.2&&!you&&!hero?.indoors&&!hero?.vault&&!hero?.horse?.ridden?wide+dt:0;if(wide>.7){marvel=10;low=m.y;wide=0;next=0}
    if(marvel>0)marvel-=dt;

    // ---- speech ----
    for(const k in want)want[k]=0;
    let speak=0;
    if(line){
      said+=dt;const l=line;while(beat<l.beats.length&&l.beats[beat].t<=said){const b=l.beats[beat++];NOD.v+=(b.w>.9?1.15:.55)*(.75+.5*chance());if(b.w>.9||chance()<.35)lift=Math.max(lift,(b.w>.9?.30:.18)*(.6+.8*chance()));if(chance()<.4)TURN.v+=swing()*.7}
      while(sign<l.signs.length&&l.signs[sign].t<=said){if(l.signs[sign].what==='no')shake=0;else NOD.v+=1.5;sign++}
      while(rest<l.rests.length&&l.rests[rest].t<=said){if(l.rests[rest].end||chance()<.5)wink();if(l.rests[rest].end)next=0;rest++}
      if(l.asks&&l.seconds-said<.8)lift=Math.max(lift,.34);if(said>=l.seconds)line=null;
      speak=smooth(said,0,.10)*(1-smooth(said,l.seconds-.10,l.seconds));l.at(said,mouth);
    }
    voice+=((line?1:0)-voice)*ease(line?14:5,dt);lift*=Math.exp(-4.2*dt);brows+=(lift-brows)*ease(16,dt);

    // ---- what he feels ----
    if(passing&&(passes-=dt)<=0)passing=null;
    if(polite&&clock>polite.to)polite=null;const kind=polite&&clock>=polite.from?polite.face:null;let own=kind??passing??(marvel>.8?MOOD.awe:feels??ground);lasts=own===was?lasts+dt:0;if(own===MOOD.awe&&own!==was)next=0;was=own;own_awe=own===MOOD.awe?lasts+1e-3:0;const slow=own===MOOD.awe;if(slow){if(lasts<2.7)stare=Math.max(stare,.12);if(lasts>3.1)own=MOOD.awed}
    const quick=ease(slow?1.5:passing||polite?5:3.2,dt);
    for(const k in own)if(!(k in mood))mood[k]=k==='away'||k==='quick'?1:0;
    for(const k in mood){const to=own?.[k]??(k==='away'||k==='quick'?1:0);mood[k]+=(to-mood[k])*quick;if(Math.abs(mood[k])<.002&&!to)mood[k]=0}
    add(calm,1-clamp(1.6*(mood.mouthSmileLeft??0)));add(mood,1);
    // A quiet face is not a still one.
    plus('browInnerUp',.03+.03*drift(clock*.31,1));both('mouthPress',.05*Math.max(0,drift(clock*.23,5)));both('browDown',.04*Math.max(0,drift(clock*.27,3)));
    if(brows>.01){plus('browInnerUp',brows*.8);both('browOuterUp',brows)}

    // ---- what is hard for him ----
    const up=hero?.vault,climbs=up?.climb||up?.ladder,moves=Math.abs(m.y-(wasUp??m.y))/dt+.4*go;wasUp=m.y;
    // On a wall every pull has its own face, and between two of them he lets the air go.
    const pulls=climbs?smooth(moves,.10,.55):0;if(pull>.55&&pulls<.35&&climbs)loose=Math.max(loose,.9);loose=Math.max(0,loose-dt/.75);pull+=(pulls-pull)*ease(pulls>pull?14:6,dt);
    toil+=((climbs?.18+.82*pull:up?.6:hero?.held?.20:0)-toil)*ease(climbs?12:4,dt);add(strain,toil);if(loose>0)add(letgo,smooth(loose,0,.5)*(1-toil*.8));
    const blows=hard;if(blows>.01)add(pant,blows);want.lift=(want.lift??0)+(.075*blows+.010)*(full-.5);
    const swims=hero?.swim?.on?1:0;
    // ---- the light ----
    const H=q.copy(pose.Q('Head')).multiply(q1.copy(pose.list[pose.at.Head].Q0).invert());glare(hero,m,dt,H);eased+=((you?.5:1)-eased)*ease(2.6,dt);add(sun,squint*eased*(1-2.2*clamp(want.lids??0,0,.3)));
    // ---- what happens to him ----
    // Beside his way something takes his eye (hero-motion.js, glance): the eyes go there first, and farther than the head that follows them.
    const aside=m.glance??0;if(aside&&!asides&&!you&&!line&&mode!=='view'){point=()=>{const a=m.yaw+1.35*aside;return {x:m.x+6*Math.sin(a),y:m.y+1.45,z:m.z+6*Math.cos(a)}};mode='thing';next=clock+.85;leap()}asides=aside;
    if(stare>0)stare-=dt;if(after&&(after.t-=dt)<=0){const g=after;after=null;point=()=>g;mode='thing';next=clock+1.7;leap()}
    // Nothing for ten seconds is a mask: every now and then a small thing, never the same twice.
    if(line||toil>.2||blows>.3||hits.length)habit=Math.max(habit,1.5);else if((habit-=dt*(mood.quick||1)*(feels?.6:1))<0){let n;do n=QUIET[Math.floor(chance()*QUIET.length)];while(n===last);last=n;habit=between(6,11.5);act.react(n,between(.8,1.1)*(feels?.55:1));if(HIT[n].look){next=0}}
    let shut=0;for(let i=hits.length;i--;){const h=hits[i],{r}=h;h.t+=dt;const k=h.k*smooth(h.t,0,r.up)*(1-smooth(h.t,r.up+r.hold,r.up+r.hold+r.down));if(h.t>r.up+r.hold+r.down){hits.splice(i,1);continue}add(r.face,k)}
    shut=want.eyeBlinkLeft??0;want.eyeBlinkLeft=want.eyeBlinkRight=0;

    // ---- the mouth: feeling, breath and words share it ----
    if(speak>.001){
      // The corners hang between two words and not in them: what stays there through a whole sentence is a mask.
      const word=clamp(3.2*mouth.jawOpen+mouth.mouthFunnel+mouth.mouthStretch);
      for(const k in want)if(SPOKEN.test(k))want[k]*=1-speak*(/Smile/.test(k)?.55:/Frown/.test(k)?.30+.62*word:/Press|Shrug|Roll|Close/.test(k)?.92:/Stretch/.test(k)?.45:.6);
      const far=speak*(1-.25*toil);
      plus('jawOpen',mouth.jawOpen*far);plus('mouthClose',mouth.mouthClose*far);plus('mouthFunnel',mouth.mouthFunnel*far);plus('mouthPucker',mouth.mouthPucker*far);plus('mouthRollLower',mouth.mouthRollLower*far);plus('tongueOut',mouth.tongueOut*far);
      both('mouthStretch',mouth.mouthStretch*far);both('mouthSmile',mouth.mouthSmile*far);{const bare=far*(1-.6*(want.mouthSmileLeft??0));both('mouthLowerDown',mouth.mouthLowerDown*bare);both('mouthUpperUp',mouth.mouthUpperUp*bare)};both('mouthPress',mouth.mouthPress*far);
    }
    const still=1-speak,gasp=still*Math.max(blows,.55*swims)*(1-toil*.7);
    // Through the nose while it is enough; then the mouth opens, wider as the air goes in, rounder as it goes out.
    both('noseSneer',Math.max(0,air)*(.12+.30*blows));
    if(gasp>.01){plus('jawOpen',gasp*(.30+.40*(.5+.5*air)));plus('mouthFunnel',gasp*(.10+.18*Math.max(0,-air)));both('mouthPress',-(want.mouthPressLeft??0)*gasp)}
    else plus('jawOpen',still*.012*full);

    // ---- the lids ----
    // Who looks up lifts the lower lid with the eye, and the brow a little.
    {const u=clamp(-ey/HIGH);if(u>.15){both('eyeSquint',.34*u);both('browOuterUp',.22*u);plus('browInnerUp',.16*u)}}
    if((blinks-=dt*(line?1.25:1)*(1+.8*squint))<=0){wink(chance()<.12?.72:1,twice?.29:.8);twice=chance()<.13;blinks=twice?.30:Math.exp(mix(.45,1.95,chance()))*(1+.7*clamp(1-(mood.quick||1)))}
    blink+=dt;const at=blink/(1+.6*clamp(1-(mood.quick||1))),lid=at<.075?smooth(at,0,.075):at<.10?1:1-smooth(at,.10,.29);shut=Math.max(shut,lid*force);
    // Awake the lid hangs a little over the iris; what frightens or amazes him lifts it off.
    {const x=Math.round(100*LID*clamp(1+4*Math.min(0,want.lids??0)-.75*(want.eyeWideLeft??0)))/100;if(face.rest)face.rest.eyeBlinkLeft=face.rest.eyeBlinkRight=x}
    const hang=clamp((want.lids??0)+.03*drift(clock*.4,7)*(1-squint),-.1,HANG*(1-.35*squint*eased));want.eyeBlinkLeft=want.eyeBlinkRight=clamp(hang+(1-hang)*shut);
    if(shut>.01)for(const n of ['eyeWideLeft','eyeWideRight'])want[n]=(want[n]??0)*(1-shut);both('browDown',.05*lid);both('cheekSquint',.05*lid);

    // ---- the head ----
    if(shake<1)shake+=dt/.95;const no=shake<1?.085*Math.sin(shake*TAU*1.75)*Math.sin(Math.PI*shake):0;
    if(you&&!line&&(nodIn-=dt)<0){NOD.v+=.95;nodIn=between(2.6,6.5);if(chance()<.4)again=.34}
    if(again>0&&(again-=dt)<=0)NOD.v+=.8;
    const nod=spring(NOD,0,11,dt,.62)*clamp(mood.quick||1,.55,1.25),sway=spring(TURN,0,7,dt,.8),lively=.25+.75*voice;
    if((cockIn-=dt)<0){cock=between(.9,1.6);cockIn=cock+between(1.8,4.5)}cock=Math.max(0,cock-dt); // a head goes to one side with a word and comes back; it does not stay there
    tilt+=((want.tilt??0)*(cock>0?1.15:.30)+(line?.asks&&line.seconds-said<1.1?.05:0)-tilt)*ease(6,dt);lean+=((want.lean??0)-lean)*ease(5,dt);shrug+=((want.lift??0)-shrug)*ease(7,dt);drop+=((want.drop??0)+(want.eyes??0)*.3-drop)*ease(3,dt);
    // Out of breath he hangs his head and it goes with the chest.
    const free=climbs||hero?.bed||swims?.3:1,p0=free*(nod*.9+drop+.018*lively*drift(clock*1.1,2)-.070*blows*air+.012*air),y0=free*(sway+no+.030*lively*drift(clock*.9,4)),r0=free*(tilt+.026*lively*drift(clock*.7,6));

    // ---- the trunk: at three metres a mood is read there ----
    {const s=climbs||hero?.bed||swims||up||hero?.horse?.ridden?0:go<.3?1:.35,held=hero?.held?0:1;chest+=((want.chest??0)*s-chest)*ease(3.2,dt);hands+=((want.hands??0)*s*held-hands)*ease(4,dt);const c=chest+.35*drop*s;
      if(Math.abs(c)>.002){pose.bend('Spine1',X,c*.5);pose.bend('Spine2',X,c*.5);pose.bend('Neck',X,-c*.6);if(held)for(const n of ['L_UpperArm','R_UpperArm'])pose.bend(n,X,-c*.8)}
      if(hands>.01){pose.bend('L_UpperArm',X,-hands*.35);pose.bend('R_UpperArm',X,-hands*.30);pose.bend('L_Forearm',X,-hands);pose.bend('R_Forearm',X,-hands*.85)}}

    // ---- where he looks ----
    if(clock>=next)choose(hero,m,you,go);
    const Q0=pose.list[pose.at.Head].Q0,P0=pose.list[pose.at.Head].P0,look=m.look??ZERO;
    /** The way to what he looks at, in the level space he stands in, whatever his neck does. */
    const toward=()=>{
      const t=mode==='thing'&&point?point():you&&mode!=='way'?you:null;
      if(!t){const a=look[0]+dy,b=-clamp(look[1]*.35,-.2,.25)-dp-(want.eyes??0)*.6,r=Math.cos(b);return v.set(Math.sin(a)*r,Math.sin(b),Math.cos(a)*r)} // along his way, or where the view goes; how low the lens behind him looks is no business of his
      q.copy(pose.Q('Head')).multiply(q1.copy(Q0).invert());w.copy(EYES).sub(P0).applyQuaternion(q).add(pose.P('Head'));
      const k=1/(ctx.root?.scale?.x||1),c=Math.cos(m.yaw),n=Math.sin(m.yaw),x=(t.x-m.x)*k,z=(t.z-m.z)*k;
      v.set(x*c-z*n,(t.y-m.y)*k,x*n+z*c).sub(w);if(v.lengthSq()<.02)v.set(0,0,1);
      if(mode==='you'){const l=Math.max(v.length(),.5),s=v.x,f=v.z,h=Math.hypot(s,f)||1;v.x+=dy*f/h*(v.length()/l);v.z-=dy*s/h*(v.length()/l);v.y-=dp*v.length()/l}
      const a=Math.atan2(v.x,v.z)+(mode==='away'?dy:0),b=Math.atan2(v.y,Math.hypot(v.x,v.z))-(mode==='away'?dp:0),r=Math.cos(b);return v.set(Math.sin(a)*r,Math.sin(b),Math.cos(a)*r);
    };
    let d=toward(),A=Math.atan2(d.x,d.z),B=-Math.asin(clamp(d.y,-1,1));
    // Behind him both sides are as near: he stays with the one he has begun with. The head goes as far as a neck goes, a shoulder comes along,
    // and how high the thing stands counts less the farther behind him it is.
    if(Math.abs(A)<2.4)side=A<0?-1:1;else if(A*side<0)A=side*Math.PI;
    const f=w.set(0,0,1).applyQuaternion(q.copy(pose.Q('Head')).multiply(q1.copy(Q0).invert())),fell=smooth(Math.abs(f.y),.75,.95)*-f.y,
      // Bent so low that his face looks straight at the ground, the crown of his head says which way he faces.
      crown=axis.set(0,1,0).applyQuaternion(q),ay=Math.atan2(f.x+fell*crown.x,f.z+fell*crown.z),ab=-Math.asin(clamp(f.y,-1,1)),back=behind+=((you||point?smooth(Math.abs(A),1.35,1.95):0)-behind)*ease(3,dt);
    // What the eyes would have to do for long the head takes from them.
    const lead=(n,dead)=>Math.sign(n)*Math.max(0,Math.abs(n)-dead);
    let under=0;
    if(free===1){
      const stands=you&&go<.3&&!hero?.held?1:0;spring(trunk,stands*clamp(lead(A,.75)*.5,-.34,.34),3,dt);
      spring(turned,clamp(clamp((you?.86:.52)*lead(A-ay,.05),-1.0,1.0)+ay,-1.22,1.22)-ay-trunk.x,mode==='away'?2.2:4.2,dt);
      // The clip hangs his head by itself: level is where it goes when there is nothing to look at behind him.
      const high=lead(B-ab,.03);spring(bent,clamp((high<-.25?.94:you?.80:high<0?.85:.62)*high,-.74,.42),3.6,dt);
      // He had lifted his head because his trunk was bent low. Coming up faster than that spring he would look at the sky: the head, not the neck his shoulders hang on, stays no higher than what he looks at.
      under=Math.max(0,Math.min(0,B-.05-ab)-bent.x);
    }else{spring(turned,0,4,dt);spring(bent,0,4,dt);spring(trunk,0,4,dt)}
    if(Math.abs(trunk.x)>.001){pose.bend('Spine1',Y,trunk.x*.45);pose.bend('Spine2',Y,trunk.x*.55)}
    // First where he turns, then how he carries it: from under his brows he still sees whom he looks at.
    const y=turned.x,p=mix(bent.x,free===1?-ab:0,back),P=p0*(1-back),to=ay+trunk.x+y;pose.bend('Neck',Y,y*.42+y0*.4);pose.bend('Head',Y,y*.58+y0*.6);
    const across=axis.set(Math.cos(to),0,-Math.sin(to));pose.bend('Neck',across,(p+P)*.4+lean*1.5);pose.bend('Head',across,(p+P)*.6-lean*1.5+under*(1-back));
    along.set(Math.sin(to),0,Math.cos(to));pose.bend('Neck',along,-r0*.4);pose.bend('Head',along,-r0*.6);
    if(free===1&&Math.abs(shrug)>.002&&!hero?.held){pose.bend('L_Clavicle',Z,shrug);pose.bend('R_Clavicle',Z,-shrug)}
    hero?.scene?.hands(pose); // where he sits or works his hands stay on his knees, or on the work, whichever way he turns to look (hero-scene.js)
    // Talk, mood and chance each put it a little to one side: together never far.
    if(free===1){const l=axis.set(1,0,0).applyQuaternion(q.copy(pose.Q('Head')).multiply(q1.copy(Q0).invert())),r=-Math.asin(clamp(l.y,-1,1)),lim=ROLL+(cock>0?.045:0);limit+=(lim-limit)*ease(4,dt);const over=r-limit*Math.tanh(r/limit);if(Math.abs(over)>.002){pose.bend('Neck',along,over*.4);pose.bend('Head',along,over*.6)}}
    hero?.gesture?.hands?.(pose); // and what he holds up before him he holds where it is, wherever he looks (life/wear/hold.js)
    d=toward().applyQuaternion(q.copy(pose.Q('Head')).multiply(q1.copy(Q0).invert()).invert());let a=Math.atan2(d.x,d.z),b=-Math.atan2(d.y,Math.hypot(d.x,d.z));
    // What stands behind him the eyes do not reach: they go to that corner, and level.
    if(Math.abs(a)>1.2){a=side*WIDE;b*=1-smooth(Math.abs(A),1.6,2.2)}
    a=clamp(a,-WIDE,WIDE);b=clamp(b,-HIGH,LOW);
    if(jump===0){ox=ex-a;oy=ey-b;const far=Math.hypot(ox,oy);jumpT=.024+.13*far;jump=1e-6;if(far>.30&&chance()<.65)wink(.9)}
    if(jump<1){jump=Math.min(1,jump+dt/jumpT);const k=1-smooth(jump);ex=a+ox*k;ey=b+oy*k}else{ex=a;ey=b}
    // Even at rest an eye is never quite still.
    if((tiny-=dt)<0){tiny=between(.22,.9);mx=swing()*.010;my=swing()*.007}
    if(face.hold!==held){held=face.hold;lines.set(held??shown)}if(held){face.gaze(gx=0,gy=0);return} // the studio wants one face, and that from straight ahead
    if(tier<2){const x=ex+mx,y=ey+my+.05*lid;if(Math.abs(x-gx)+Math.abs(y-gy)>.004){gx=x;gy=y;face.gaze(x,y)}show()}
  }
  const out={};let kept=0;
  /** Only what has changed enough to be seen, and only names that this file uses: the rest is anybody's. */
  function show(){
    // The skin is written anew for every change (.3 ms): what is too little to see waits for up to three pictures.
    let most=0;for(const k in want)if(!EXTRA.includes(k))most=Math.max(most,Math.abs(clamp(want[k])-(shown[k]??0)));if((most<.012&&kept<3)||(tier>0&&kept<1)){kept++;return}kept=0; // from two metres on every second picture is enough
    let any=false;for(const k in want){if(EXTRA.includes(k))continue;const x=clamp(Math.round(want[k]*200)/200),was=shown[k];if(x===was||was===undefined&&!x)continue;shown[k]=out[k]=x;any=true}
    if(any){face.set(out);lines.set(shown);for(const k in out)delete out[k]}
  }
  return {meshes:[],follow,detail(n){tier=n},
    reset(){run=blown=pull=loose=chest=hands=cock=lasts=own_awe=0;was=null;eased=1;limit=ROLL;cockIn=2;behind=stare=spent=lean=shrug=0;after=null;habit=5;for(const o of [NOD,TURN,turned,bent,trunk])o.x=o.v=0;s=20411;clock=0;mutters=70;phase=0;mode='';blink=9;blinks=1.6;tiny=0;nodIn=3;again=0;shake=9;jump=1;low=null;next=0;dy=dp=0;marvel=wide=toil=squint=dazzled=tilt=drop=lift=brows=0;hits.length=0;ex=ey=mx=my=0;wasUp=null;if(until<Infinity){feels=null;until=Infinity}}};
}
