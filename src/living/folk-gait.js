// How each person walks. One recording of a walk exists for each body. These
// numbers bend it to a height, an age, a load and a temper, so that nobody in
// the street moves like his neighbour. src/living/folk-feet.js takes the steps,
// src/living/folk-pose.js bends the body.
//
// Measures of healthy walking, rounded: steps grow with the square root of
// speed, because length and rate rise together and their ratio stays the same
// at all but extreme speeds (the walk ratio: Sekiya and Nagasaki, Gait and
// Posture 7, 1998). The body goes about 5 cm up and down and 5 cm from side to
// side (Lin, Gfoehler and Pandy, J. Biomechanics 47, 2014). Given from memory
// of the textbooks, not looked up: a walk ratio of .0063 m for each step a
// minute in grown people, less in children and in the old; the hip of the
// swinging leg drops 4 to 5 degrees and the shoulders turn against the hips by
// as much. The size of each habit below is our own choice near these.
//
// What Athenians thought of a walk: hurrying and loud talk were a slave's or a
// climber's manners, a slow step and a level voice those of a man of weight
// (Demosthenes 37.52 and 55; Aristotle, Nic. Eth. 1125a12-16; Plato, Charm.
// 159b). Speakers of the old school kept an arm inside the mantle (Aeschines
// 1.25); that a man in a mantle walked so as well is our inference.
export const GAIT=/walk|carry|shoulder|^run/;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

export const PLAIN={ratio:.0063,sway:.021,drop:.052,turn:.025,chest:.050,bob:1,lean:.012,flex:-.008,arm:[1.12,1.05],elbow:[.05,.05],clear:.026,
  lift:1,tip:1,wide:0,out:0,head:0,nod:.010,breath:1,uneven:0,still:.5};

// Five dials, on top of age, dress and load. weight: how heavily he comes down
// on each foot. stride: long slow steps against short quick ones, at the same
// speed. swing: arms and shoulders. lean: the trunk. loose: hips, elbows and
// evenness. Trades and moods turn them, each a little. The sizes are our own.
// head: down is more than nothing.
const TRADE={
  porter:{weight:.35,stride:.97,swing:1.22,lean:.035,loose:.40},           // the load is off, the back is still bent
  country:{weight:.30,stride:1.09,swing:.92,lean:.020,loose:.35,wide:.010}, // long even steps, as behind a plough
  sailor:{weight:.10,stride:.94,swing:1.12,lean:-.005,loose:.75,wide:.022}, // feet apart, as on a deck
  archer:{weight:.10,stride:1.05,swing:.72,lean:-.020,loose:-.45},          // on his round, upright
  bench:{weight:.10,stride:.95,swing:.85,lean:.028,loose:.05},              // bent over work all day
};
const MOOD={
  glad:{weight:-.45,stride:1.05,swing:1.28,lean:-.008,loose:.25,head:-.030},
  low:{weight:.42,stride:.90,swing:.60,lean:.028,loose:.10,head:.12},
  stern:{weight:.25,stride:1.06,swing:.80,lean:.012,loose:-.50},
  tired:{weight:.55,stride:.90,swing:.70,lean:.035,loose:.50,head:.08},
  proud:{weight:-.05,stride:1.07,swing:.82,lean:-.022,loose:-.30,head:-.045},
};
function dial(m,d,much=1){
  if(!d)return m;const w=(d.weight??0)*much,l=(d.loose??0)*much,s=1+((d.swing??1)-1)*much;
  m.flex+=.007*w;m.bob*=1-.16*w;m.lift*=1-.22*w;m.tip*=1-.14*w;m.drop*=1+.20*w+.18*l;m.sway*=1+.12*w+.25*l;
  m.ratio*=1+((d.stride??1)-1)*much;m.chest*=s*(1+.12*l);m.turn*=s;m.lean+=(d.lean??0)*much;m.head+=(d.head??0)*much;m.wide+=(d.wide??0)*much;
  for(const i of [0,1]){m.arm[i]*=s;if(m.arm[i])m.elbow[i]+=.06*l*(i?1:.7)}
  m.uneven+=.12*l*(m.uneven<0?-1:1);m.still*=1+.3*l;return m;
}
/** A face {worry,knit,smile,lids} says how he goes: see cast.js and talk.js. */
export function gaitOfFace({worry=0,knit=0,smile=0,lids=0}={}){
  const on=(v,a,b)=>clamp((v-a)/(b-a),0,1),glad=on(smile,.22,.6);return {glad,low:on(worry,.5,.95)*(1-glad),stern:on(knit,.2,.75),tired:on(lids,.13,.34)*(1-glad)};
}
/** seed: any number that belongs to the person. load: head, shoulder, hand or null. trade, mood: a name from the lists above; mood also {name: how much}. dials: his own. */
export function mannerOf(look,{seed=0,load=null,hurry=0,staff=false,trade=null,mood=null,dials=null}={}){
  const h=k=>{const v=Math.sin(seed*91.7+k*47.3)*43758.5453;return v-Math.floor(v)},near=k=>.86+.28*h(k),m={...PLAIN,arm:[...PLAIN.arm],elbow:[...PLAIN.elbow]};
  const woman=look.sex==='women',child=look.age==='child',elder=look.age==='elder',robe=look.dress==='himation';
  if(woman)Object.assign(m,{ratio:.0058,sway:.017,drop:.058,turn:-.045,chest:.030,arm:[.80,.80],wide:.008,lean:.004,clear:.034});
  if(look.age==='youth')Object.assign(m,{bob:1.12,arm:[1.3,1.25],drop:.045,lean:.02});
  // Dignity: longer, slower steps, a straight back, one arm in the mantle.
  if(robe)Object.assign(m,{ratio:.0067,sway:.023,arm:[.55,.85],lean:-.012,bob:.95});
  if(child)Object.assign(m,{ratio:.0060,sway:.016,bob:1.45,arm:[1.5,1.45],lift:1.25,lean:.02,elbow:[.18,.18],drop:.04});
  if(elder)Object.assign(m,{ratio:.0052,sway:.029,drop:.034,turn:-.02,chest:.018,bob:.8,arm:[.55,.6],lift:.72,tip:.70,wide:.022,out:.09,flex:.014,lean:.03,head:-.05,uneven:(h(9)-.5)*.9,still:.9});
  // Under a load the steps grow shorter and quicker and the trunk keeps still; a jar on the head hardly rises and falls.
  if(load==='head')Object.assign(m,{ratio:m.ratio*.86,sway:.010,drop:.034,chest:.006,bob:.42,arm:[.70,0],lean:-.015,nod:0});
  if(load==='shoulder')Object.assign(m,{ratio:m.ratio*.81,sway:.025,drop:.042,chest:.014,bob:.72,arm:[.85,0],elbow:[.12,0],flex:.013,wide:.018,lean:.085,breath:1.7});
  if(load==='hand')Object.assign(m,{arm:[1.25,.30],elbow:[.08,-.12],sway:m.sway*1.1});
  if(staff)Object.assign(m,{arm:[m.arm[0],0]});
  // Haste is quick short steps, not long ones.
  if(hurry>0){m.ratio*=1-.13*hurry;m.lean+=.055*hurry;for(const i of [0,1]){if(m.arm[i])m.arm[i]*=1+.30*hurry;m.elbow[i]+=.32*hurry*(m.arm[i]>0)}m.chest*=1+.4*hurry}
  dial(m,TRADE[trade]);dial(m,dials);for(const [k,much] of typeof mood==='string'?[[mood,1]]:Object.entries(mood??{}))dial(m,MOOD[k],much);
  for(const k of ['sway','drop','chest','bob','lift'])m[k]*=near(k.length*7+k.charCodeAt(0));
  m.ratio*=.95+.10*h(1);m.arm[0]*=near(2);m.arm[1]*=near(3);m.out+=.10*(h(4)-.35);m.wide+=.014*(h(5)-.4);m.uneven+=(h(6)-.5)*.16;m.lean+=(h(7)-.5)*.02;
  // However much comes together, it stays a walk.
  for(const i of [0,1])m.arm[i]=Math.min(m.arm[i],child?2.1:1.8);m.lean=Math.min(m.lean,.14);m.ratio=clamp(m.ratio,.0040,.0078);m.uneven=clamp(m.uneven,-.6,.6);
  return m;
}

/** Another load or another mood: his walk goes over to it within half a second, in mid-stride. */
export function change(p,m){if(p.manner&&p.feet)p.turns=m;else{p.manner=m;p.turns=null}}
export function settle(p,dt){
  const w=p.turns,m=p.manner,e=1-Math.exp(-7*dt);let far=0;if(!w)return;
  const go=(a,b,k)=>{const d=b[k]-a[k];a[k]+=d*e;far=Math.max(far,Math.abs(d)/(.05+Math.abs(b[k])))};
  for(const k in w)if(typeof w[k]==='number')go(m,w,k);else for(const i in w[k])go(m[k],w[k],i);
  if(far<.004)p.turns=null;
}

/** The foot of a walking stick over one stride, held in the right hand: down a
 * little before the left heel, up again with the left toes, so that it bears
 * with the leg on the other side. phi: from 0 to 1, on: when the left heel
 * lands, k: length of the stride, span: ground covered in it. Conjectural only
 * in its size; old men with a stick are everywhere on Attic vases. */
export function stick(phi,on,k,span){
  const s=((phi-on+.03)%1+1)%1,ahead=.19+.30*k,down=.54;
  if(s<down)return [-.36,0,ahead-span*s];
  const e=(s-down)/(1-down),t=e*e*(3-2*e);
  return [-.36-.02*Math.sin(Math.PI*e),.012+.052*Math.sin(Math.PI*Math.min(1,e*1.08))**1.3,ahead-span*down*(1-t)];
}
/** From the side of a basket, where the drawn movement puts the hand, to where this load is held. */
export function graspOf(names){
  const n=(names??[]).find(n=>typeof n==='string'&&n.startsWith('head-'));
  return /ydria/.test(n??'')?[.052,.012,-.012]:/brushwood/.test(n??'')?[-.030,-.095,.062]:null;
}

/** How long a stride is against the recorded one at speed v, in metres a second. S: one body with speed and clips. */
export function strideAt(v,tall,S,manner=PLAIN){
  // The same shape for every size: length by leg^3/4 (Froude).
  return clamp(Math.sqrt(60*manner.ratio*Math.max(.12,v))*tall**.75/(S.speed*S.clips.walk.seconds*.5*tall),.34,1.42);
}
/** Pace on a slope as a share of that on the level: slower uphill, slower down
 * a steep one (the shape of Tobler's hiking function, 1993, made milder for a
 * street). grade: rise over run in the way he goes. */
export const climb=grade=>clamp(Math.exp(.10-2*Math.abs(grade+.05)),.5,1);
/** Move the walk on by the ground covered. The feet keep time with the ground at any speed. */
export function tread(p,way,dt,S){
  // On stairs a step is as long as a tread.
  const b=p.move,stairs=b?.step>.15,v=way/Math.max(dt,1e-4),r=p.run??0;let want=stairs?clamp(2*b.step/(S.speed*S.clips.walk.seconds*p.look.tall)*(1+clamp(1.6*b.snap,-.3,.3)),.3,1.4):strideAt(v,p.look.tall,S,p.manner);
  // A runner takes some 160 to 175 steps a minute at any speed and grows them
  // longer; short legs are quicker. Between walk and run the rates mix.
  if(r>0&&v>.4){const own=S.speed*S.clips.walk.seconds*p.look.tall,slow=v/(own*want),fast=runRate(v,p.look.tall);want=v/(own*(slow+(fast-slow)*r))}
  p.stride=p.stride?p.stride+(want-p.stride)*(1-Math.exp(-7*dt)):want;
  p.time=(p.time+way*(b?.rate??1)/(S.speed*p.look.tall*p.stride))%S.clips.walk.seconds;
  return p.time;
}

/** Strides in a second at speed v. Runners measured on the road took 73 to 95 a minute from
 * 1.6 to 4.7 m/s ("Inter-individual differences in stride frequencies during running obtained
 * from wearable data", 2019, PubMed 31079578, abstract); this line lies between. */
export const runRate=(v,tall)=>{const q=Math.sqrt(tall);return (1.225+.05*Math.min(6,v/q))/q};
/** How far the ground goes back under a foot that bears, in body lengths of 1.8 m. */
export const runReach=(v,tall)=>clamp(.60+.055*(v/Math.sqrt(tall)-2),.50,.80);
/** The share of the run in his gait. Whoever is simply told to run, by code that knows no shares, runs in full. */
export const ran=p=>p.run??+/^run/.test(p.act);
/** The value that ease() turns into y. */
const uneased=y=>.5-Math.sin(Math.asin(clamp(1-2*y,-1,1))/3);
/** When a walk begins: the foot that is behind, or bears less, swings first. Returns the time in the clip. */
export function setOff(p,S,gait='walk'){
  const C=S.feet?.gaits[gait]??S.feet?.gaits.walk,F=p.feet;let i=typeof p.id==='number'?p.id&1:0;
  if(!C)return p.stop??0;
  if(F){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),d=(F[0].x-F[1].x)*s+(F[0].z-F[1].z)*c;i=Math.abs(d)>.05?+(d>0):(p.move?.load??0)>.5?1:0}
  return (C.off[i]+.012)%1*S.clips.walk.seconds;
}
/** One frame of going, for people who may also run: want is the pace they would
 * have now, in metres a second. Returns the metres to go. Nothing switches.
 * Speed changes as fast as legs allow, and the push itself comes and goes by
 * degrees. Walk and run overlap from 1.7 to 2.2 m/s (for a man of 1.8 m) and
 * keep one clock, in which the left foot lands at the same moment; the share of
 * the run grows and shrinks through about one stride and may turn back anywhere.
 * (The principle is that of T. Kleanthous on the horses of Red Dead Redemption
 * II, GDC 2021: gait as effort, changes carried through the stride.) */
export function go(p,want,dt,S,run='run'){
  const b=p.feet?p.move:null,q=Math.sqrt(p.look.tall),can=!!S.clips[run]&&!!S.feet?.gaits?.[run],steep=!!b&&(b.step>.15||Math.abs(b.grade)>.28);
  if(b)want*=climb(Math.abs(b.fore)>Math.abs(b.grade)?b.fore:b.grade);
  if(!GAIT.test(p.act)){
    if(!(want>0)){p.speed=p.push=p.ready=0;return 0}
    // The weight goes over to the other foot before the first step.
    p.ready=(p.ready??0)+dt;if(b){b.over=b.load>.5?1:-1;b.wait=1.2}
    if(p.ready<.16&&b){p.speed=p.push=0;return 0}
    p.ready=p.run=p.rush=p.onto=0;p.speed=p.push=0;p.rest=NaN;p.runs=false;p.was=p.act;p.wasTime=p.time;p.mix=1;p.fade=.45;p.act='walk';p.rate=0;p.time=b?setOff(p,S):p.time%S.clips.walk.seconds;
  }
  const v=p.speed??0,far=want>2.2*q,aim=want>0||!b?clamp((want-v)*6,v>1.9*q?-3.2:-2.2,v<.5?2:far?2.7:1.3):-brakes(p,v>1.9*q?2.6:1.7,3.2,.25,p.push??0);
  p.push=(p.push??0)+clamp(aim-(p.push??0),-14*dt,14*dt);p.speed=Math.max(0,v+p.push*dt);
  // He who means to go fast breaks into a run sooner, he who slows leaves it later.
  const effort=(p.speed+clamp(.3*(want-p.speed),-.5,.5))/q;p.runs=can&&!steep&&(p.runs?effort>1.72:effort>2.12&&!(p.mix>0&&!(p.run>0)));
  let r=p.run??0;
  if(p.runs||r>0){
    const w=8,goal=+p.runs,e=p.onto=(p.onto??0)+clamp(goal-(p.onto??0),-dt/.14,dt/.14);p.rush=(p.rush??0)+(w*w*(e-r)-2*w*(p.rush??0))*dt;r=clamp(r+p.rush*dt,0,1);if(e===goal&&Math.abs(goal-r)<.003){r=goal;p.rush=0}
    p.run=r;p.wasTime=p.time;[p.act,p.was,p.mix]=r>=1?[run,run,0]:r>.5?[run,'walk',uneased(1-r)]:r>0?['walk',run,uneased(r)]:['walk','walk',0];
  }
  const way=p.speed*dt;if(p.rest>=0)p.rest=Math.max(0,p.rest-way);tread(p,way,dt,S);if(r>0)p.wasTime=p.time;p.phase=p.time/S.clips.walk.seconds;return way;
}
/** Where the feet of someone who stands are: a little behind his middle, as a share of his height. */
export const UNDER=.035;
/** How hard he brakes to come to rest, in metres a second squared. Nobody stops
 * between two steps. He stops over a foot: the one before him if that can still
 * be done, else the next one, which he then sets down where he means to stand,
 * and the other closes up to it. p.rest: metres to that place, given by whoever
 * knows it (the end of a way) or found here; folk-feet.js lets no foot land
 * beyond it. usual, most: what he likes and what he can; give: how far from the
 * place he may stand instead; push: how hard he pushes now, if that changes only by degrees. */
export function brakes(p,usual=1.6,most=usual+1.3,give=.25,push=NaN){
  const v=p.speed??0,k=p.look.tall;if(!(p.rest>=0)){p.rest=v*v/(2*usual);p.slows=false;p.mine=true}
  if(p.feet){
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);let near=give*k,at=NaN;
    for(const f of p.feet){
      const d=(f.x-p.x)*s+(f.z-p.z)*c+UNDER*k,off=Math.abs(d-p.rest);
      if(!f.mode){if(d>0&&off<near&&v*v<=2*most*d){near=off;at=d}}
      else if(p.mine&&f.mode===1&&d>p.rest-.05*k)p.rest=d+.05*k; // no place was given, and this foot is already there: he stops over it
    }
    if(at===at)p.rest=at;
  }
  // Far from the place he goes on for a moment. He does not creep up to it.
  let need=v*v/(2*Math.max(.004,p.rest));if(push===push)need=v*v/(2*Math.max(.004,p.rest-v*Math.max(0,need+push)/28));
  if(!p.slows&&need<.6*usual&&p.rest>.03)return 0;
  p.slows=true;return clamp(need,p.rest>.03?.3*usual:.6*usual,most);
}
/** One moment of a stop: his speed after it. */
export function halt(p,dt,usual,most,give){
  const v=p.speed??0;if(!(v>0)){p.rest=NaN;return 0}
  const n=v-brakes(p,usual,most,give)*dt;p.rest=Math.max(0,p.rest-n*dt);if(n>(p.rest>.002?.02:.05))return n;
  p.rest=NaN;p.mine=false;return 0;
}
/** The pace that still lets him stop after so many metres. */
export const slowing=(rest,pace)=>Math.max(.28,Math.min(pace,rest>0?Math.sqrt(2*(pace>2.2?2.3:1.4)*rest):0));
