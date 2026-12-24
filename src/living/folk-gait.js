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
// What age, build, load and mood do to a walk. Read as abstracts and in papers
// that cite them, December 2026; no film was looked at:
//  hips      they tip by 9.4 degrees in women and 7.4 in men over a stride
//            (Smith, Lelas and Kerrigan, Am. J. Phys. Med. Rehabil. 81, 2002).
//  the old   the hip opens 30 per cent less behind and bends 28 per cent more
//            in front (Anderson and Madigan, J. Biomechanics 47, 2014); shorter
//            steps, a weaker push of the ankle (Winter 1990; Judge 1996;
//            Kerrigan 1998, all as cited there).
//  the heavy at one speed 3 per cent longer on the foot and 5 per cent shorter
//            in the air, more upright, knee straighter (DeVita and Hortobagyi,
//            J. Biomechanics 36, 2003); feet farther apart (Browning and Kram,
//            Med. Sci. Sports Exerc. 39, 2007).
//  the sad   slow, small swing of the arms, little rise and fall, a slumped
//            back, more sway of the trunk; the glad the reverse (Michalak and
//            others, Psychosom. Med. 71, 2009).
//  a jar     on the head: the trunk upright, steps of 1.1 m a stride against
//            1.3 (women in India, "The influence of load carrying modes on
//            gait", Vidyasagar University).
//  a pole    that bends: two steps a second are preferred (Potwar and others,
//            Hum. Mov. Sci. 2015; Kram, J. Appl. Physiol. 71, 1991).
//  a skip    step, hop and a moment in the air twice in a stride (Minetti,
//            Proc. R. Soc. B 265, 1998); children do it from four or five.
// From memory, not looked up: a foot bears for 60 to 62 per cent of a stride,
// children of seven take some 145 steps a minute (Sutherland 1980).
//
// What Athenians thought of a walk: hurrying and loud talk were a slave's or a
// climber's manners, a slow step and a level voice those of a man of weight
// (Demosthenes 37.52 and 55; Aristotle, Nic. Eth. 1125a12-16; Plato, Charm.
// 159b). Speakers of the old school kept an arm inside the mantle (Aeschines
// 1.25); that a man in a mantle walked so as well is our inference.
export const GAIT=/walk|carry|shoulder|^run|^skip/;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// drop, turn, chest: how far the hips tip and turn and the breast turns against them, each to one side.
// rock: the trunk leans over the leg that bears. side: it leans to the left for good, away from a load. stay:
// longer on each foot, as a share of the stride. reach: both feet land and leave farther ahead of the body. bow:
// a round upper back, the face stays up. round, shrug: shoulders forward, up. hang: the arms hang forward.
// pause: seconds before the first step; push: how briskly he comes to his pace.
export const PLAIN={ratio:.0063,sway:.021,drop:.056,turn:.066,chest:.070,bob:1,lean:.012,flex:-.004,arm:[1.12,1.05],elbow:[.05,.05],clear:.026,
  lift:1,tip:1,wide:0,out:0,head:0,nod:.010,breath:1,uneven:0,still:.5,
  stay:0,reach:0,rock:.016,side:0,bow:0,round:0,shrug:0,hang:0,pause:.24,push:1};

// Five dials, on top of age, dress and load. weight: how heavily he comes down
// on each foot. stride: long slow steps against short quick ones, at the same
// speed. swing: arms and shoulders. lean: the trunk. loose: hips, elbows and
// evenness. Trades and moods turn them, each a little. The sizes are our own.
// head: down is more than nothing. What else stands there is added as it is.
const MORE=['stay','rock','bow','round','shrug','hang','pause','push'];
const TRADE={
  porter:{weight:.35,stride:.97,swing:1.22,lean:.030,loose:.40,bow:.05,rock:.008}, // the load is off, the back is still bent
  country:{weight:.30,stride:1.09,swing:.92,lean:.020,loose:.35,wide:.010}, // long even steps, as behind a plough
  sailor:{weight:.10,stride:.94,swing:1.12,lean:-.005,loose:.75,wide:.022}, // feet apart, as on a deck
  archer:{weight:.10,stride:1.05,swing:.72,lean:-.020,loose:-.45},          // on his round, upright
  bench:{weight:.10,stride:.95,swing:.85,lean:.020,loose:.05,bow:.07,round:.05}, // bent over work all day
  talk:{weight:.12,stride:1.02,swing:.62,lean:-.010,loose:.25,stay:.018,rock:.006,pause:.14,push:-.35}, // a stroll, his mind on the talk
  rite:{weight:-.10,stride:.86,swing:.30,lean:-.022,loose:-.55,stay:.030,rock:-.006,round:-.05,pause:.16,push:-.45}, // before the god: slow, upright, quiet hands
};
const MOOD={
  glad:{weight:-.60,stride:1.05,swing:1.30,lean:-.008,loose:.25,head:-.040,stay:-.010,rock:-.004,round:-.03,pause:-.09,push:.45},
  low:{weight:.45,stride:.88,swing:.50,lean:.016,loose:.10,head:.15,stay:.012,rock:.014,bow:.09,round:.09,shrug:-.03,pause:.12,push:-.30},
  stern:{weight:.25,stride:1.06,swing:.80,lean:.012,loose:-.50},
  tired:{weight:.75,stride:.86,swing:.62,lean:.030,loose:.40,head:.11,stay:.020,rock:.016,bow:.08,round:.12,shrug:-.06,hang:.05,pause:.14,push:-.35},
  proud:{weight:-.05,stride:1.07,swing:.82,lean:-.026,loose:-.20,head:-.045,rock:.010,round:-.07,bow:-.03,push:-.15},
};
function dial(m,d,much=1){
  if(!d)return m;const w=(d.weight??0)*much,l=(d.loose??0)*much,s=1+((d.swing??1)-1)*much;
  m.flex+=.007*w;m.bob*=1-.16*w;m.lift*=1-.22*w;m.tip*=1-.14*w;m.drop*=1+.20*w+.18*l;m.sway*=1+.12*w+.25*l;
  m.ratio*=1+((d.stride??1)-1)*much;m.chest*=s*(1+.12*l);m.turn*=s;m.lean+=(d.lean??0)*much;m.head+=(d.head??0)*much;m.wide+=(d.wide??0)*much;
  for(const i of [0,1]){m.arm[i]*=s;if(m.arm[i])m.elbow[i]+=.06*l*(i?1:.7)}
  for(const k of MORE)if(d[k])m[k]+=d[k]*much;
  m.uneven+=.12*l*(m.uneven<0?-1:1);m.still*=1+.3*l;return m;
}
/** A face {worry,knit,smile,lids} says how he goes: see cast.js and talk.js. */
export function gaitOfFace({worry=0,knit=0,smile=0,lids=0}={}){
  const on=(v,a,b)=>clamp((v-a)/(b-a),0,1),glad=on(smile,.22,.6);return {glad,low:on(worry,.5,.95)*(1-glad),stern:on(knit,.2,.75),tired:on(lids,.13,.34)*(1-glad)};
}
/** seed: any number that belongs to the person. load: head, shoulder, hand or null. trade, mood: a name from the lists above; mood also {name: how much}. dials: his own. */
export function mannerOf(look,{seed=0,load=null,hurry=0,staff=false,trade=null,mood=null,dials=null}={}){
  const h=k=>{const v=Math.sin(seed*91.7+k*47.3)*43758.5453;return v-Math.floor(v)},near=k=>.86+.28*h(k),m={...PLAIN,arm:[...PLAIN.arm],elbow:[...PLAIN.elbow]};
  const woman=look.sex==='women',child=look.age==='child',elder=look.age==='elder',robe=look.dress==='himation',stout=child?0:clamp(((look.broad??1)-1.06)/.08,0,1);
  if(woman)Object.assign(m,{ratio:.0058,sway:.019,drop:.076,turn:.056,chest:.040,arm:[.80,.80],wide:.008,lean:.004,clear:.034,rock:.007});
  if(look.age==='youth')Object.assign(m,{bob:1.05,arm:[1.3,1.25],drop:.052,turn:.074,lean:.02,rock:.012,pause:.20,push:1.15});
  // Dignity: longer, slower steps, a straight back, one arm in the mantle.
  if(robe)Object.assign(m,{ratio:.0067,sway:.023,turn:.056,chest:.045,arm:[.55,.85],lean:-.012,bob:.95});
  // Children: quick steps, high knees, loose arms, a big head that nods along.
  if(child)Object.assign(m,{ratio:.0054,sway:.015,bob:1.35,arm:[1.4,1.3],lift:1.22,lean:.03,elbow:[.34,.34],drop:.046,turn:.090,chest:.085,clear:.06,stay:-.012,nod:.022,rock:.010,pause:.12,push:1.5});
  // The old: short steps that land ahead of a body a little bent, quiet hips, both feet down for longer, bent arms before the hips.
  if(elder)Object.assign(m,{ratio:woman?.0045:.0048,sway:.030,drop:woman?.044:.034,turn:.032,chest:.024,bob:.72,arm:[.50,.55],elbow:[.24,.24],lift:.66,tip:.64,wide:.024,out:.11,flex:.016,lean:.022,head:-.05,
    uneven:(h(9)-.5)*.9,still:.9,stay:.026,reach:.022,rock:.026,bow:.13,round:.13,shrug:-.02,pause:.42,push:.55});
  // The heavy: feet apart, the whole trunk goes over each leg and leans back from the belly, arms clear of the sides.
  if(stout>0){const w=stout;m.ratio*=1-.10*w;m.sway+=.016*w;m.rock+=.032*w;m.drop+=.012*w;m.turn*=1+.15*w;m.chest*=1-.25*w;m.stay+=.022*w;m.reach+=.008*w;m.wide+=.052*w;m.out+=.09*w;m.lean-=.046*w;m.flex-=.004*w;
    m.bob*=1-.12*w;m.lift*=1-.16*w;m.tip*=1-.12*w;m.clear+=.105*w;for(const i of [0,1]){m.arm[i]*=1-.18*w;m.elbow[i]+=.14*w}m.pause+=.12*w;m.push*=1-.30*w}
  // Under a load the steps grow shorter and quicker and the trunk keeps still. Below a jar the hips do all the work: head and neck go as on a rail.
  if(load==='head')Object.assign(m,{ratio:m.ratio*.86,sway:.013,drop:elder?.046:.074,turn:elder?.03:.052,chest:.004,rock:0,bob:.42,arm:[.70,0],lean:-.020,bow:0,nod:0,stay:m.stay+.008,pause:m.pause+.08,push:m.push*.7});
  if(load==='shoulder')Object.assign(m,{ratio:m.ratio*.81,sway:.027,drop:.042,turn:.040,chest:.012,bob:.72,arm:[.85,0],elbow:[.12,0],flex:.013,wide:.020+.4*m.wide,lean:.085,breath:1.7,rock:.008,side:.050,stay:m.stay+.020,pause:m.pause+.12,push:m.push*.65});
  // A pole over the shoulder, a basket before and one behind: short springy steps on bent knees, two in a second.
  if(load==='yoke')Object.assign(m,{ratio:m.ratio*.76,sway:.017,drop:.050,turn:.036,chest:.008,bob:.80,arm:[1.0,0],elbow:[.16,0],flex:.018,wide:.012,lean:.045,breath:1.6,rock:.006,side:.022,tip:.85,pause:m.pause+.10,push:m.push*.7});
  if(load==='hand')Object.assign(m,{arm:[1.25,.22],elbow:[.08,-.12],sway:m.sway*1.1,side:.034});
  if(staff)Object.assign(m,{arm:[m.arm[0],0]});
  if(elder){const bent=.45+.75*h(8);m.bow*=bent;m.round*=bent;m.lean*=bent} // one is still upright, another is not
  // Haste is quick short steps, not long ones.
  if(hurry>0){m.ratio*=1-.13*hurry;m.bob*=1-.35*hurry;m.flex+=.008*hurry;m.lean+=.055*hurry;for(const i of [0,1]){if(m.arm[i])m.arm[i]*=1+.30*hurry;m.elbow[i]+=.32*hurry*(m.arm[i]>0)}m.chest*=1+.4*hurry}
  dial(m,TRADE[trade]);dial(m,dials);for(const [k,much] of typeof mood==='string'?[[mood,1]]:Object.entries(mood??{}))dial(m,MOOD[k],much);
  for(const k of ['sway','drop','chest','bob','lift'])m[k]*=near(k.length*7+k.charCodeAt(0));
  m.ratio*=.95+.10*h(1);m.arm[0]*=near(2);m.arm[1]*=near(3);m.out+=.10*(h(4)-.35);m.wide+=.014*(h(5)-.4);m.uneven+=(h(6)-.5)*.16;m.lean+=(h(7)-.5)*.02;
  // However much comes together, it stays a walk.
  for(const i of [0,1])m.arm[i]=Math.min(m.arm[i],child?2.1:1.8);m.lean=Math.min(m.lean,.14);m.ratio=clamp(m.ratio,.0040,.0078);m.uneven=clamp(m.uneven,-.6,.6);m.stay=clamp(m.stay,-.02,.05);m.pause=clamp(m.pause,.08,.7);m.push=clamp(m.push,.4,1.7);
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
export const STICK=[.71,.8,.8*1.012*1.2]; // the stick as folk-clips.js draws it: when, the length of the stride, ground covered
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
  if(p.act==='skip'&&v>.4)want=v/(S.speed*S.clips.walk.seconds*p.look.tall*skipRate(p.look.tall));
  p.stride=p.stride?p.stride+(want-p.stride)*(1-Math.exp(-7*dt)):want;
  p.time=(p.time+way*(b?.rate??1)/(S.speed*p.look.tall*p.stride))%S.clips.walk.seconds;
  return p.time;
}

/** Strides in a second at speed v. Runners measured on the road took 73 to 95 a minute from
 * 1.6 to 4.7 m/s ("Inter-individual differences in stride frequencies during running obtained
 * from wearable data", 2019, PubMed 31079578, abstract); this line lies between. */
export const runRate=(v,tall)=>{const q=Math.sqrt(tall);return (1.225+.05*Math.min(6,v/q))/q};
/** Strides in a second while skipping, each a step and a hop on the left and the same on the right. Our own choice: 1.25 for a child of 1.2 m, a seventh of a second in the air at every hop. */
export const skipRate=tall=>1.02/Math.sqrt(tall);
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
  return (C.off[i]+(p.manner?.stay??0)/2+.012)%1*S.clips.walk.seconds;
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
