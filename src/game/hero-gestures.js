// What his hands and his whole body do when he is not simply walking: to greet, to
// give, to take, to pay, to knock, to drink, to pick a thing up; and the small habits
// of a man who waits. How such a thing is made is in hero-perform.js: eyes, weight,
// hand, in that order. draw(pose,u,w,m): u runs from 0 to 1, w is how much of it shows.
//
// Who starts one may say what for: aimAt(hero.motion, {x,y,z}) before hero.play('pickup' | 'reach' | 'give' |
// 'receive' | 'point' | 'knock' | 'drink'), and the hand goes there, as far as an arm and two knees allow.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {bag,beat,go,hand,hold,look,mirrored,on,perform,shoulder,stoop,thing,took,trunk} from './hero-perform.js';
import {clamp,mix} from './hero-gait.js';
import {listen,talk} from './hero-hands-talk.js';
import {CUP,LEANS} from './hero-hold.js';
export {aimAt} from './hero-perform.js';
const {Y}=axes,v=new Vector3(),q=new Quaternion(),_i=new Quaternion(),TAU=Math.PI*2;
const at=(pose,x,y,z)=>v.set(x,y,z).applyQuaternion(q.copy(pose.Q('Spine2')).multiply(_i.copy(pose.list[pose.at.Spine2].Q0).invert())).add(pose.P('Spine2')).clone();

/** A pot in both arms, before the belly. Puts its middle into `out`. */
export function embrace(pose,out){
  for(const [side,s] of [['L',1],['R',-1]]){
    const e=new Vector3(s*.57,-.77,-.29);pose.reach(side,at(pose,s*.108,-.165,.262),{elbow:e,fingers:new Vector3(-s*.34,-.12,1),thumb:new Vector3(0,1,.1)});pose.grip(side,.16);
  }
  return out.copy(at(pose,0,-.165,.272));
}
/** What he was told to reach, if he can: in the body's own space, or null. */
const near=(c,x,y,z)=>{const g=c.goal;return g&&Math.hypot(g.x,g.z)<1.15&&g.z>.05&&g.y>-.3&&g.y<2.1?[g.x,g.y,g.z]:[x,y,z]};
// Follow the timber plane under the right fist. Do not override an
// authored story mark or pull a distant door into reach. The walking
// box includes the fittings, while the latch stile is 115 mm thick.
function knockPoint(c){
  const m=c.m,h=m?.jolt?.hero;
  if(c.goal||!h?.embodied||!h.world?._collect)return near(c,-.15,1.47,.54);
  const x=-.078,cs=Math.cos(m.yaw),sn=Math.sin(m.yaw);
  const ox=m.x+x*m.scale*cs,oz=m.z-x*m.scale*sn;
  let depth=Infinity;
  for(const ob of h.world._collect(ox-1,ox+1,oz-1,oz+1)){
    if(!ob.tag?.startsWith('door:')||ob.kind!=='obb'||m.y+1.5>ob.maxY||m.y+1.5<ob.minY)continue;
    const dot=sn*ob.sinR+cs*ob.cosR;
    if(Math.abs(dot)<.88)continue;
    const a=ox-ob.cx,b=oz-ob.cz;
    const d=(-Math.sign(dot)*.0575-a*ob.sinR-b*ob.cosR)/dot;
    if(d<.38||d>.62||Math.abs((a+sn*d)*ob.cosR-(b+cs*d)*ob.sinR)>ob.halfW)continue;
    depth=Math.min(depth,d);
  }
  return [x,1.575,Number.isFinite(depth)?depth/m.scale+.005:.54];
}
const wob=(t,a,b=0)=>a*Math.sin(t*1.9+b)+a*.6*Math.sin(t*3.1+b*2); // nobody holds his hand quite still
/** He takes a stand for it: the feet as asked, from the second picture on; at the end he may stand as he likes. */
const stands=(c,spots,o)=>{const s=c.m?.stand;if(!s||c.w<.5)return;if(!c.m.moving&&c.t<c.T*.6){if(!s.asked)s.ask(spots,o)}else if(c.t>c.T*.8)s.free()};

export const THROW={time:1.15,grab:.24,go:.58};
const UP={f:[.04,.02,1],k:[-1,.12,0]};
// What stands on a foot is held upright, the thumb on its near side; bread and a bundle lie on the open hand, money in its hollow.
const stands_=w=>/cup|flask/.test(w),fine=w=>/^(bit|sherd|coin|bite)$/.test(w),grip=w=>/^(loaf|bundle|cup|flask|bit|sherd|coin|bite)$/.test(w)?w:'cupped';
/** The hand on a cup that is to stand upright along U, its fingers going round it by way of h. */
const upright=(h,U=[0,1,0])=>({f:h.map((v,i)=>v*Math.cos(LEANS)+U[i]*Math.sin(LEANS)),k:U.map((v,i)=>v*Math.cos(LEANS)-h[i]*Math.sin(LEANS))});
const CY=Math.cos(.5),SY=Math.sin(.5);
const offered=w=>stands_(w)?upright([.62,0,.78]):fine(w)?{f:[.12,-.22,1],k:[.85,.55,0]}:UP;

// The mouth of his bag. It hangs at the left hip, where the right hand would have to go through him to get at it: the left
// one draws it round to the front, he turns to it, and the right one goes in from before him, the elbow well out.
const BAG={on:'Spine',at:[.125,1.055,.262],f:[.30,-.93,.10],k:[.12,.10,1],e:[-.62,-.45,.64]},IN={...BAG,at:[.135,1.012,.252]};
const BAGL={on:'Spine',at:[.232,.895,.225],f:[-.36,-.12,.92],k:[.72,.49,.32],g:'slack',e:[.85,-.45,-.25]};
/** The bag comes round between a and b and goes back between d and e. */
const draws=(c,a,b,d,e)=>{const {t}=c,k=hold(t,a,b,d,e);bag(c,k);stoop(c,{turn:.16*k,bow:.05*k});trunk(c,{turn:.20*k,bow:.05*k});look(c,.16*hold(t,a-.12,b-.1,d-.1,e-.15),.36*hold(t,a-.12,b-.1,d-.1,e-.15));hand(c,'L',[{t:a-.10},{t:a+.20,on:'Spine',at:[.262,.905,.02],f:[-.25,-.35,.90],k:[.72,.49,.32],g:'slack',e:[.9,-.3,-.3]},{t:b,...BAGL},{t:d,...BAGL},{t:e+.15}])};
/** A hand that lies somewhere is not nailed to it: every two or three seconds it shifts a little. */
export const shifts=(t,a=.006)=>[a*(go(t,2.1,2.6)-1.7*go(t,4.7,5.3)+1.2*go(t,7.0,7.5)),a*(.8*go(t,2.2,2.7)-1.1*go(t,4.8,5.3)+.6*go(t,7.1,7.6))];

/**
 * Down on one knee to what lies on the ground: the left foot goes before him and stays flat, the right knee sinks beside
 * it, the back stays up, the free hand is on the front thigh; and up again out of the front leg. What lies higher he takes with less of it.
 */
function pick(c){
  const eyes=c.m?.jolt?.hero?.embodied;
  const {t}=c,[x,y,z]=near(c,eyes ? -.204 : -.09,.035,eyes ? .54 : .40),low=clamp((.95-y)/.92),deep=low*low*(3-2*low),d=hold(t,.16,1.00,1.22,2.25),b=hold(t,.10,.95,1.20,2.15);
  stands(c,{L:{x:.105,z:.02+.17*deep,yaw:.10},R:{x:-.125,z:-.08-.17*deep,yaw:.20}},{took:.30});
  look(c,-.10*hold(t,0,.22,1.30,1.7)+x*.3*b,(.34-.10*deep)*hold(t,0,.24,1.22,1.7));
  stoop(c,{down:.500*deep*d,fore:(.03-.015*deep)*d,side:-.015*d,bow:(.42+.31*deep)*b,turn:.22*b,roll:.03*deep*b,heel:{R:.98*deep*d}});
  trunk(c,{side:.10*deep*b});
  if(deep>.35){const T={on:'L_Thigh',at:[.125,.575,.112],f:[-.62,-.72,.10],k:[-.55,.62,.45],g:.16,e:[.95,-.1,-.15]};hand(c,'L',[{t:.22},{t:.86,...T,arc:[.08,.02,.115]},{t:1.62,...T},{t:2.10,arc:[.08,.02,.085]}])}
  const f=[.10,-.92+.55*(1-low),.36+.5*(1-low)],k=[.95,.1,.1],what=c.what??'bit',shut=grip(what),pads=fine(what)?{pads:what}:{};
  if(t>1.02)took(c);if(t>1.02&&t<2.86)thing(c,'R',what);draws(c,1.96,2.56,2.90,3.40);
  hand(c,'R',[{t:.26},{t:.96,on:'body',at:[x,y+.004-.014*(1-low),z],...pads,f,k,g:t<.90?.06:shut,e:[-.75,-.1,-.45],arc:[-.105,.02,.08]},{t:1.14,on:'body',at:[x,y+.006-.014*(1-low),z],...pads,f,k,g:shut},{t:2.06,at:[-.10,1.20,.33],f:[.35,-.10,.9],k:[.3,.95,0],g:shut,e:[-.6,-.8,-.05],arc:[-.05,0,.05]},{t:2.62,...BAG,g:shut,arc:[0,.03,.04]},{t:2.84,...IN,g:shut},{t:2.96,...IN,g:.2},{t:3.55,arc:[-.02,.03,.14]}]);
  look(c,0,.16*hold(t,1.75,2.0,2.1,2.4));
}

export const gestures={
  // ---- the head ----
  nod:perform(.95,c=>{const {t}=c,a=-.035*beat(t,0,.24)+.24*beat(t,.10,.52)+.12*beat(t,.46,.90);look(c,0,a);trunk(c,{bow:.18*a})}),
  shake:perform(1.25,c=>{const {t}=c;look(c,.30*beat(t,.02,.42)-.32*beat(t,.24,.74)+.20*beat(t,.58,1.02)-.09*beat(t,.88,1.22),.05*hold(t,0,.3,.8,1.2));trunk(c,{turn:.05*beat(t,.02,.42)-.05*beat(t,.24,.74)})}),
  bow:perform(1.9,c=>{const {t}=c,d=hold(t,.08,.62,.92,1.72);look(c,0,.10*hold(t,0,.4,1.0,1.8));stoop(c,{bow:.50*d,fore:-.055*d,down:.012*d});trunk(c,{bow:.10*d})}),
  // ---- to somebody ----
  // The greeting: right hand raised, palm forward; the forearm swings, the hand comes after it.
  wave:perform(2.3,c=>{
    const {t}=c,s=Math.sin((t-.52)*TAU*1.75)*hold(t,.50,.72,1.42,1.75),l=Math.sin((t-.59)*TAU*1.75)*hold(t,.55,.77,1.45,1.8);
    look(c,0,-.07*hold(t,0,.30,1.1,1.7),-.05*hold(t,.1,.5,1.2,1.7));trunk(c,{turn:-.06*hold(t,.08,.45,1.3,1.8),side:.05*hold(t,.08,.45,1.3,1.8),bow:-.03*hold(t,.1,.5,1.2,1.7)});shoulder(c,'R',.12*hold(t,.10,.5,1.35,1.8));
    hand(c,'R',[{t:.05},{t:.66,at:()=>[-.335+.095*s,1.735-.012*Math.abs(s),.215],f:()=>[.30*s-.20*l,1,.12],k:[1,0,.1],g:'open',arc:[-.04,0,.10],e:[-.62,-.75,-.05]},{t:1.60,at:()=>[-.335+.095*s,1.735-.012*Math.abs(s),.215],f:()=>[.30*s-.20*l,1,.12],k:[1,0,.1],g:'open'},{t:2.27}]);
  }),
  // To somebody one knows: half as high, with the head.
  greet:perform(1.75,c=>{
    const {t}=c;look(c,0,-.05*beat(t,0,.4)+.15*beat(t,.42,1.0),-.04*hold(t,.1,.5,.9,1.4));trunk(c,{bow:.05*hold(t,.1,.5,.9,1.4),turn:-.04*hold(t,.1,.5,.9,1.4)});
    hand(c,'R',[{t:.04},{t:.60,at:[-.27,1.50,.27],f:[.05,1,.22],k:[1,0,.1],g:'open',e:[-.55,-.8,-.1],arc:[-.02,0,.07]},{t:1.05,at:[-.285,1.515,.265],f:[-.05,1,.24],k:[1,0,.1],g:'open'},{t:1.72}]);
  }),
  // The right hand given, as on the grave reliefs.
  clasp:perform(2.3,c=>{
    const {t}=c,d=hold(t,.05,.50,1.55,2.1),shake=.022*Math.sin((t-.85)*TAU*1.9)*hold(t,.76,.95,1.3,1.6);stands(c,{L:{x:.10,z:.12,yaw:.10},R:{x:-.12,z:-.06,yaw:.3}});
    look(c,0,.08*beat(t,.7,1.4));stoop(c,{fore:.035*d,bow:.10*d,turn:.10*d});shoulder(c,'R',.05*d);
    hand(c,'R',[{t:.10},{t:.76,at:()=>[-.075,1.17+shake,.47],f:[.12,-.06,1],k:[.12,1,0],g:.40,arc:[-.02,-.03,.02],e:[-.5,-.85,-.2]},{t:1.62,at:()=>[-.075,1.17+shake,.47],f:[.12,-.06,1],k:[.12,1,0],g:.46},{t:2.26}]);
  }),
  point:perform(1.9,c=>{
    const {t,p,goal}=c,d=hold(t,.14,.62,1.20,1.75),s=p.P('R_UpperArm');let x=-.20,y=1.46,z=.60,yaw=0;
    if(goal){const dx=goal.x-s.x,dy=goal.y-s.y,dz=goal.z-s.z,n=Math.hypot(dx,dy,dz)||1,a=clamp(Math.atan2(dx,Math.max(.05,dz)),-1.3,.9);x=s.x+Math.sin(a)*.53;z=s.z+Math.cos(a)*.53;y=s.y+clamp(dy/n,-.5,.6)*.53;yaw=a*.6}
    look(c,(yaw||.10)*hold(t,0,.28,1.3,1.75),-.03*d);trunk(c,{turn:(yaw*.35+.16)*d,bow:.04*d});stoop(c,{fore:.02*d,side:.012*d});shoulder(c,'R',.06*d);
    const A=()=>[x+wob(t,.003),y+wob(t,.004,1),z];
    hand(c,'R',[{t:.12},{t:.66,on:goal?'body':'Spine2',at:A,f:[clamp((x+.2)*1.2,-.8,.8)+.04,.02,1],k:[.25,1,0],g:'point',arc:[-.03,-.06,-.04],e:[-.5,-.8,-.1]},{t:1.22,on:goal?'body':'Spine2',at:A,f:[clamp((x+.2)*1.2,-.8,.8)+.04,.02,1],k:[.25,1,0],g:'point'},{t:1.86}]);
  }),
  // The wall is not for him: a hand half up to it, taken back, and a shake of the head.
  barred:perform(1.35,c=>{
    const {t}=c;look(c,.22*beat(t,.42,.78)-.22*beat(t,.64,1.02)+.09*beat(t,.92,1.22),-.06*hold(t,0,.2,.4,.8));trunk(c,{bow:.06*beat(t,0,.5)-.08*hold(t,.35,.65,.8,1.2)});
    hand(c,'R',[{t:.02},{t:.44,at:[-.165,1.43,.385],f:[.05,.82,.58],k:[1,.2,0],g:'open',arc:[-.02,0,.02]},{t:.60,at:[-.185,1.40,.335],f:[.05,.86,.48],k:[1,.2,0],g:'open'},{t:1.32}]);
  }),
  // Higher than he can get hold of: up on his toes, both hands up its face, his eyes on the edge; and he lets it be.
  tooHigh:perform(2.7,c=>{
    const {t}=c,z=c.goal?clamp(c.goal.z,.24,.62):.45,k=hold(t,.10,.62,1.55,2.35),top=go(t,.50,1.02),slip=go(t,1.45,1.95),toes=hold(t,.55,1.02,1.32,1.70);
    look(c,0,-.62*hold(t,0,.34,1.42,1.85)+.16*beat(t,1.75,2.55));look(c,.20*beat(t,1.72,2.15)-.20*beat(t,2.0,2.45),0);trunk(c,{bow:-.10*k*top});stands(c,{L:{x:.11,z:.05,yaw:.10},R:{x:-.12,z:-.05,yaw:.18}});
    stoop(c,{down:.03*beat(t,.15,.60)-.064*toes,fore:clamp(z-.40,0,.12)*k,heel:{L:.66*toes,R:.72*toes}});
    for(const [side,s] of [['L',1],['R',-1]]){
      shoulder(c,side,.20*toes);const up=()=>[s*(.17-.02*top),1.34+(.65+(s<0?.035:0))*top-.42*slip,z-.022],o={on:'body',at:up,f:[-s*.08,1,.10],k:[-s,0,.02],g:.05,e:[s*.72,-.68,-.12]};
      hand(c,side,[{t:.06+.05*(s>0)},{t:.52+.04*(s>0),...o,arc:[0,.02,-.04]},{t:1.80,...o},{t:2.50}]);
    }
  }),
  reach:perform(1.5,c=>{
    const {t}=c,[x,y,z]=near(c,-.12,1.22,.50),d=hold(t,.05,.52,.86,1.4),low=clamp((1.0-y)/.9);look(c,x*.4*d,(.10+.3*low)*hold(t,0,.24,.95,1.35));stoop(c,{fore:.035*d,bow:(.10+.6*low)*d,turn:.13*d,down:.30*low*low*d});shoulder(c,'R',.03*d);
    hand(c,'R',[{t:.08},{t:.58,on:'body',at:[x,y,z],f:[.12,-.10-.5*low,1],k:[.6,.8,0],g:t<.56?.10:.42,e:[-.55,-.8,-.2],arc:[-.03,-.02,0]},{t:.84,on:'body',at:[x,y,z],f:[.12,-.10-.5*low,1],k:[.6,.8,0],g:.5},{t:1.45}]);
  }),
  // From a table or a wall into the bag.
  fetch:perform(3.2,c=>{
    const {t}=c,[x,y,z]=near(c,-.12,.98,.50),d=hold(t,.05,.55,.92,1.5),low=clamp((1.0-y)/.9),what=c.what??'loaf',r=grip(what),O=stands_(what)?upright([.62,-.1*low,.78]):{f:[.12,-.42-.4*low,1],k:[.9,.2,0]};
    look(c,x*.4*d,(.12+.3*low)*hold(t,0,.24,1.0,1.4));stoop(c,{fore:.045*d,bow:(.11+.6*low)*d,turn:.13*d,down:.30*low*low*d});shoulder(c,'R',.03*d);draws(c,1.42,2.05,2.50,3.0);
    if(t>.80)took(c);if(t>.80&&t<2.40)thing(c,'R',what);
    hand(c,'R',[{t:.08},{t:.66,on:'body',at:[x,y+.03,z],...O,g:t<.60?.04:r,e:[-.55,-.8,-.2],arc:[-.03,.05,0]},{t:.92,on:'body',at:[x,y+.03,z],...O,g:r},{t:1.50,at:[-.06,1.22,.35],f:[.5,-.1,.8],...(stands_(what)?upright([.62,0,.78]):{k:[-.35,.9,.1]}),g:r,e:[-.6,-.8,-.05]},{t:2.12,...BAG,g:r,arc:[0,.03,.04]},{t:2.40,...IN,g:r},{t:2.52,...IN,g:.2},{t:3.15,arc:[-.02,.03,.14]}]);
  }),
  // The thing on the open hand, held out; his eyes go from it to the other's face and back.
  give:perform(3.0,c=>{
    const {t}=c,[x,y,z]=near(c,-.06,1.17,.50),d=hold(t,.95,1.50,2.12,2.80),what=c.what??'bundle',r=grip(what),O=offered(what);stands(c,{L:{x:.10,z:.13,yaw:.10},R:{x:-.125,z:-.05,yaw:.34}});draws(c,.10,.62,.86,1.42);
    look(c,.03*d,.20*hold(t,.85,1.1,1.25,1.55)-.03*hold(t,1.5,1.75,2.2,2.6)+.12*beat(t,2.1,2.65));stoop(c,{fore:.05*d,bow:.13*d,turn:.16*d,down:.012*d});shoulder(c,'R',.03*d);
    if(t>.80&&t<2.02)thing(c,'R',what);
    // Approach above the waiting fingers and slide back as they take the weight.
    const passing=c.m?.jolt?.exchange?.open;
    const A=()=>[x+wob(t,.003),y+wob(t,.004,2)+(passing?.085*(1-go(t,1.62,1.97)):0),z-(passing?.10*go(t,1.93,2.19):0)];
    hand(c,'R',[{t:.04},{t:.60,...BAG,g:.12,arc:[-.02,.02,.14]},{t:.78,...IN,g:t<.68?.12:r},{t:.98,...BAG,g:r},{t:1.62,on:'body',at:A,...O,...(fine(what)&&{pads:what}),g:r,e:[-.45,-.85,-.05],arc:passing?[.034,.13,-.03]:[0,.03,.05]},{t:2.14,on:'body',at:A,...O,...(fine(what)&&{pads:what}),g:t>1.98?.08:r},{t:2.95}]);
  }),
  // He takes what is given: the hand open under it, then it closes, he brings it near and looks at it.
  receive:perform(3.55,c=>{
    const {t}=c,[x,y,z]=near(c,-.05,1.14,.48),d=hold(t,.05,.50,.95,1.45),n=hold(t,1.05,1.50,1.95,2.4),what=c.what??'coins',r=grip(what),O=offered(what),N=stands_(what)?upright([.78,0,.62]):{f:[.45,.06,.88],k:[-.80,.55,-.1]};
    look(c,-.05*n,.14*hold(t,0,.25,.7,1.1)+.30*n);stoop(c,{fore:.04*d,bow:.10*d,turn:.13*d});trunk(c,{bow:.07*n});draws(c,1.88,2.44,2.86,3.36);
    if(t>.78)took(c);if(t>.78&&t<2.78)thing(c,'R',what);
    hand(c,'R',[{t:.08},{t:.60,on:'body',at:[x,y,z],...O,g:.08,arc:[-.02,-.04,0],e:[-.45,-.85,-.2]},{t:.95,on:'body',at:[x,y-.006,z-.01],...O,g:t>.78?r:.08},{t:1.48,at:()=>[-.075+wob(t,.002),1.245,.290],...N,g:r,e:[-.6,-.8,-.05]},{t:1.90,at:()=>[-.075+wob(t,.002),1.25,.290],...N,g:r},{t:2.52,...BAG,g:r,arc:[0,.04,.04]},{t:2.76,...IN,g:r},{t:2.88,...IN,g:.2},{t:3.50,arc:[-.02,.03,.14]}]);
  }),
  // Coins: out of the fold at the belt, counted from the thumb into the other hand, given.
  pay:perform(4.0,c=>{
    const {t}=c,[x,y,z]=near(c,-.05,1.18,.50),n=hold(t,.75,1.10,1.95,2.25),d=hold(t,2.0,2.45,2.80,3.45),tick=beat(t,1.18,1.38)+beat(t,1.46,1.66)+beat(t,1.74,1.94);
    // Raise the counted coins into view. Both hands share the offset
    // until the right hand leaves with the payment.
    const eyes=c.m?.jolt?.hero?.embodied,dy=eyes ? .085 : 0,dz=eyes ? .126 : 0;
    look(c,.07*n,.20*hold(t,0,.25,.5,.8)+.36*n-.04*hold(t,2.2,2.5,2.8,3.3),.03*n);stoop(c,{fore:.045*d,bow:.12*d,turn:.16*d});trunk(c,{bow:.08*n});
    hand(c,'L',[{t:.42},{t:.95,at:[.070,1.170+dy,.290+dz],f:[-.52,.08,.85],k:[.82,.30,.45],g:'cupped',e:[.55,-.85,-.1]},{t:2.60,at:[.070,1.170+dy,.290+dz],f:[-.52,.08,.85],k:[.82,.30,.45],g:'cupped'},{t:3.45,on:'Spine',at:[.235,1.03,.06],f:[.05,-.95,.1],k:[-.5,.2,.8],g:t>3.3?.2:'cupped',e:[.8,-.5,-.2]},{t:3.9}]);
    // One coin after the other goes from the thumb into the palm; then all three lie in the hand that gives.
    const told=[1.28,1.56,1.84].filter(a=>t>a).length;if(told&&t<3.36)thing(c,'L',['one','two','coins'][told-1]);if(t>.62&&t<2.66)thing(c,'R','coin');
    const T=()=>[.060,1.246+dy-.030*tick,.292+dz];
    hand(c,'R',[{t:.04},{t:.46,at:[-.015,1.085,.222],f:[.66,-.68,-.12],k:[.45,.55,.6],g:.42,e:[-.8,-.5,-.25],arc:[-.03,0,.04]},{t:.68,at:[.0,1.07,.216],f:[.66,-.70,-.14],k:[.45,.55,.6],g:'coin'},{t:1.12,pads:'coin',at:T,f:[.80,-.42,.42],k:[.30,.80,.25],g:'coin',e:[-.70,-.6,.1]},{t:2.0,pads:'coin',at:T,f:[.80,-.42,.42],k:[.30,.80,.25],g:'coin'},{t:2.50,on:'body',pads:'coin',at:[x,y,z],f:[.12,-.18,1],k:[.80,.60,0],g:'coin',arc:[-.02,-.01,0],e:[-.5,-.85,-.1]},{t:2.69,on:'body',pads:'coin',at:[x,y-.006,z],f:[.12,-.18,1],k:[.80,.60,0],g:t>2.64?.06:'coin'},{t:3.01,on:'body',at:[x-.082,y+.066,z-.174],f:[.08,-.20,1],k:[.80,.60,0],g:.21,arc:[-.02,.015,0]},{t:3.55}]);
  }),
  // One hand on the breast, a word of thanks.
  thanks:perform(1.8,c=>{const {t}=c,d=hold(t,.12,.60,1.15,1.7);look(c,0,.18*hold(t,.30,.70,.95,1.45));trunk(c,{bow:.10*d});hand(c,'R',[{t:.05},{t:.54,at:[-.02,1.345,.158],f:[1,.18,.10],k:[0,1,.1],g:'flat',arc:[0,0,.05]},{t:1.16,at:[-.02,1.345,.156],f:[1,.18,.10],k:[0,1,.1],g:'flat'},{t:1.76}])}),
  // ---- with a thing ----
  // At a door: three knocks from the wrist, and then he listens.
  knock:perform(2.85,c=>{
    // Aim above the bronze fitting unless the story supplies a target.
    // One sound contains three strikes 200–260 ms apart (sound/things).
    // Each stroke loads from the previous rebound, without overlapping
    // bell curves or snapping the wrist to a new angle at impact.
    const {t}=c,[x,y,z]=knockPoint(c),ear=hold(t,1.45,1.80,2.30,2.75);
    const k=t<.74?go(t,.585,.74):
      t<.84?1-.73*go(t,.74,.84):
      t<.97?.27+.73*go(t,.84,.97):
      t<1.085?1-.87*go(t,.97,1.085):
      t<1.21?.13+.87*go(t,1.085,1.21):
      1-go(t,1.21,1.405);
    if(t>=.74)took(c);
    stoop(c,{fore:.05*hold(t,.02,.5,1.2,1.7),bow:.05*hold(t,.02,.5,1.2,1.7)+.07*ear,turn:.10*hold(t,.05,.5,1.2,1.6)-.05*ear});look(c,.42*ear,.03*ear,.10*ear);shoulder(c,'R',.05*hold(t,.1,.5,1.2,1.6));
    const back=.085*Math.max(0,1-k*1.0);hand(c,'R',[{t:.03},{t:.60,on:'body',at:()=>[x,y+.01,z-back],f:()=>[.06,.80+.45*(1-k),.62],k:[1,.05,-.05],g:'fist',e:[-.55,-.8,-.1]},{t:1.41,on:'body',at:()=>[x,y+.01,z-back],f:()=>[.06,.80+.45*(1-k),.62],k:[1,.05,-.05],g:'fist'},{t:2.05}]);
  }),
  // Out of both hands: little finger to little finger they make a bowl; down to the water, up with it, his face comes down to
  // them, and what runs out runs over his wrists. Then the wrist across the lips.
  drink:perform(5.4,c=>{
    const {t,p}=c,[x,y,z]=near(c,0,.84,.43),d=hold(t,.10,.95,1.40,2.05),up=hold(t,1.55,2.15,3.05,3.55),tip=go(t,2.20,2.95),low=clamp((1.05-y)/.6),far=clamp((z-.44)/.34),gulp=beat(t,2.20,2.52)+beat(t,2.55,2.88);
    stands(c,{L:{x:.115,z:.10+.10*far,yaw:.14},R:{x:-.13,z:-.08,yaw:.3}});
    stoop(c,{down:.17*low*d,fore:(-.05+.17*far)*d-.02*up,bow:Math.min(1.35,.20+1.15*low+.72*far)*d+.26*up});trunk(c,{bow:.10*up});look(c,0,.18*hold(t,0,.3,1.4,1.8)+(.36-.40*tip+.05*gulp)*up,0);
    p.toFace=up*c.w;if(t>.86)took(c);if(t>1.02&&t<3.12){thing(c,'both','water');p.water={full:t<1.34?go(t,1.0,1.2):1-.92*go(t,2.22,3.0),t}}
    for(const [side,s] of [['L',1],['R',-1]]){
      const lip=()=>{on(p,'Head',0,1.612,.120,v);return [v.x+s*.047,v.y+.012-.006*tip,v.z+.036]},W=()=>[x+s*.047,y-.022+.012*Math.sin(t*9)*hold(t,.85,.95,1.15,1.3),z],cup={f:[-s*.035,-.02,1],k:[s,.30,-.05],g:'bowl'},mouth={f:()=>[-s*.057,.22+.50*tip,.97-.35*tip],k:[s,.34,.12],g:'bowl'};
      const keys=[{t:.16+.05*(s>0)},{t:.92,on:'body',at:W,...cup,e:[s*.6,-.75,-.2],arc:[s*.03,0,.02]},{t:1.30,on:'body',at:W,...cup},{t:2.10,on:'body',at:lip,...mouth,e:[s*.62,-.78,.02],arc:[0,-.02,.06]},{t:3.02,on:'body',at:lip,...mouth}];
      if(s>0)hand(c,'L',[...keys,{t:3.75}]);
      else{const M=(a,b)=>[a,1.604-.003*b,.150+.004*b],o={on:'Head',f:[.93,.10,.30],k:[.16,-.42,-.90],g:.24,e:[-1,-.10,.12]};hand(c,'R',[...keys,{t:3.36,at:[-.110,1.470,.285],f:[.72,.42,.55],k:[-.20,.30,-.93],g:.3,e:[-.8,-.6,.08],arc:[0,0,0]},{t:3.78,...o,at:M(.098,0)},{t:4.20,...o,at:M(.006,1)},{t:5.05}])}
    }
  }),
  // Out of a cup, in two draughts, and he looks into it to see what is left. The rim comes to the lip first; then head and cup go back
  // together, the one a third of the way and the other the rest, and the head is level again before the cup leaves it. The hand goes round the body of it, the thumb at the rim; the elbow stays low.
  sip:perform(5.0,c=>{
    const {t}=c,n=hold(t,.05,.6,3.6,4.6),up=hold(t,1.05,1.55,2.75,3.2),tip=hold(t,1.46,1.92,2.44,2.84)*(1-.30*beat(t,2.02,2.34)),back=hold(t,1.52,1.98,2.40,2.78),gulp=beat(t,1.98,2.20)+beat(t,2.30,2.52),a=.10+.54*tip,g='cup';
    look(c,0,.16*hold(t,0,.35,.95,1.35)+.06*up-.36*back+.035*gulp+.26*hold(t,3.15,3.5,3.9,4.4));trunk(c,{bow:.05*n-.07*back});if(t>.30&&t<4.45)thing(c,'R','wine');
    // At the mouth the rim stays on the lips while the foot comes up: from there the palm is counted back.
    const U=[0,Math.cos(a),-Math.sin(a)],w=[0,Math.sin(a),Math.cos(a)],f=w.map((v,i)=>CY*v+(i?0:SY)),y=[CY,-SY*w[1],-SY*w[2]],M=()=>[0,1,2].map(i=>[0,1.614,.119][i]+.046*w[i]-(CUP.rim-.004)*U[i]-CUP.at[1]*y[i]-CUP.at[2]*H.f[i]);
    const low=()=>[-.105+wob(t,.002),1.185,.315],C={...upright([.74,0,.67],[-.04,.99,-.08]),g},H=upright(f,U),D={f:()=>H.f,k:()=>H.k,g,on:'Head'},E=[-.42,-.86,-.12];
    hand(c,'R',[{t:.04},{t:.62,at:low,...C,e:[-.52,-.85,-.05]},{t:.98,at:low,...C},{t:1.52,at:M,...D,e:E,arc:[0,0,.05]},{t:2.86,at:M,...D,e:E},{t:3.46,at:low,...C,e:[-.52,-.85,-.05],arc:[0,0,.05]},{t:3.95,at:low,...C},{t:4.9}]);
  }),
  // A piece torn from a loaf, into the mouth, and chewed. The loaf lies flat on the left hand, and is less by the piece.
  eat:perform(5.4,c=>{
    const {t}=c,n=hold(t,.10,.7,4.2,5.0),pull=beat(t,.98,1.42),chew=Math.sin(t*TAU*1.55)*hold(t,2.45,2.7,4.3,4.8);
    look(c,.04*n,.30*hold(t,.1,.5,1.5,1.9)-.03*hold(t,1.8,2.1,2.5,2.9)+.022*chew+.10*hold(t,3.0,3.4,3.9,4.4));trunk(c,{bow:.07*n,turn:.04*pull});
    if(t>.40&&t<4.66)thing(c,'L',t>1.24?'torn':'loaf');if(t>1.24&&t<2.44)thing(c,'R','bite');
    const L={at:()=>[.112+.012*pull,1.150-.006*pull,.262],f:[-.55,.10,.85],k:[.80,.42,.42],g:'loaf',e:[.6,-.8,-.05]};hand(c,'L',[{t:.10},{t:.72,...L},{t:4.2,...L},{t:4.80,on:'Spine',at:[.262,1.02,.03],f:[.05,-.98,.12],k:[-.35,.1,.9],g:t>4.64?.2:'loaf',e:[.8,-.5,-.2]},{t:5.35}]);
    const P={pads:'bite',f:[.72,-.34,.45],k:[.35,.82,.25],g:'bite',e:[-.72,-.62,.05]},O={on:'Head',pads:'bite',f:[.22,.94,-.15],k:[-.92,.28,-.12],g:'bite',e:[-.66,-.72,.16]};
    hand(c,'R',[{t:.22},{t:.94,...P,at:()=>[.066+.010*pull,1.160,.326],g:t<.86?.2:'bite'},{t:1.16,...P,at:()=>[.066+.010*pull,1.160,.326]},{t:1.50,...P,at:[-.050,1.225,.365]},{t:2.12,...O,at:[.003,1.609,.142],arc:[0,0,.05]},{t:2.44,...O,at:[.003,1.611,.122],g:t>2.4?.2:'bite'},{t:2.90,at:[-.17,1.33,.36],f:[.45,.45,.75],k:[.45,.75,-.45],g:.3,e:[-.7,-.7,.05]},{t:3.55}]);
  }),
  // A sleeve across a wall, to and fro.
  wipe:perform(2.8,c=>{
    const {t}=c,k=hold(t,.05,.45,2.3,2.75),s=Math.sin((t-.3)*6.1)*hold(t,.35,.7,2.2,2.5),A=()=>[-.05+.20*s,1.34+.07*Math.sin(t*2.6),.42],f=()=>[.75,.45-.12*s,.45];look(c,.12*s,.08*k);trunk(c,{turn:.13*s});stoop(c,{fore:.03*k,bow:.06*k,side:.014*s});
    hand(c,'R',[{t:.02},{t:.60,at:A,f,k:[-.2,1,-.2],g:.30},{t:2.28,at:A,f,k:[-.2,1,-.2],g:.30},{t:2.76}]);
  }),
  // Both hands against something heavy; the weight does it, not the arms.
  push:perform(2.6,c=>{
    const {t}=c,k=hold(t,.05,.62,1.95,2.5),y=c.goal?clamp(c.goal.y,.9,1.4):1.20,z=c.goal?clamp(c.goal.z,.35,.78):.66,heave=beat(t,.6,1.5)+beat(t,1.25,2.05);stands(c,{L:{x:.10,z:.12,yaw:.08},R:{x:-.12,z:-.16,yaw:.26}});
    stoop(c,{down:.075*k+.02*heave,fore:.075*k+.035*heave,bow:.24*k+.07*heave,heel:{R:.42*k+.2*heave}});look(c,0,-.10*k+.14*heave);shoulder(c,'L',.05*k);shoulder(c,'R',.05*k);
    for(const [side,s] of [['L',1],['R',-1]])hand(c,side,[{t:.06+.05*(s>0)},{t:.62,on:'body',at:[s*.17,y,z],f:[-s*.10,.86,.42],k:[-s,.05,.05],g:.05,e:[s*.75,-.65,-.15]},{t:1.98,on:'body',at:[s*.17,y,z],f:[-s*.10,.86,.42],k:[-s,.05,.05],g:.05},{t:2.55}]);
  }),
  pickup:perform(3.6,pick),
  // One billet: down to the heap at his right, up, and an underhand throw into the mouth before him.
  throw:perform(THROW.time,c=>{
    const {t}=c,T=THROW.time,down=hold(t,.02*T,.22*T,.27*T,.46*T),back=hold(t,.27*T,.44*T,.46*T,.60*T),out=go(t,.46*T,.60*T),end=1-go(t,.7*T,T);
    stoop(c,{down:.33*down,fore:-.03*down+.05*out*end,side:-.03*down+.02*out*end,bow:.72*down+.12*out*end,turn:-.24*down-.22*back+.26*out*end});look(c,-.20*down+.05*out*end,.22*down);
    // As he bends over his raised knee the other arm opens for balance.
    c.p.bend('L_UpperArm',axes.Z,.19*c.w*hold(t,0,.16*T,.35*T,.52*T));
    hand(c,'R',[{t:0},{t:.23*T,on:'body',at:[-.33,.46,.24],f:[.15,-.85,.5],k:[.8,.2,.2],g:t>.2*T?.85:.12,e:[-.8,-.2,-.5],arc:[-.03,0,.03]},{t:.29*T,on:'body',at:[-.33,.47,.24],f:[.15,-.85,.5],k:[.8,.2,.2],g:.85},
      {t:.45*T,at:[-.25,.97,-.10],f:[0,-.85,.5],k:[.95,.1,.1],g:.85,arc:[-.02,-.06,0]},{t:.60*T,at:[-.13,1.27,.56],f:[0,.35,.9],k:[.8,.5,-.1],g:t<THROW.go*T?.85:.1,arc:[0,-.16,.02]},{t:.70*T,at:[-.12,1.36,.52],f:[0,.6,.8],k:[.8,.5,-.1],g:.1},{t:T}]);
  }),

  // ---- left alone ----
  // Over one shoulder, then the other, and a glance up at the roofs.
  about:perform(4.8,c=>{
    const {t}=c,s=go(t,.05,.95)-2*go(t,1.75,2.85)+go(t,3.75,4.7),l=go(t,.22,1.25)-2*go(t,2.0,3.1)+go(t,3.85,4.75);
    look(c,.62*s,-.13*hold(t,2.8,3.2,3.6,4.2)+.03*s);trunk(c,{turn:.20*l});stoop(c,{turn:.05*l,side:-.012*l});
  },{often:1.2}),
  // Something far off holds his eye; he straightens, and lets go again.
  far:perform(4.2,c=>{const {t}=c,k=hold(t,.05,.60,3.0,3.9),l=hold(t,.25,1.0,3.0,4.0);look(c,.34*k+.10*beat(t,1.6,2.9),-.13*k);trunk(c,{turn:.08*l,bow:-.05*l});shoulder(c,'L',.03*l);shoulder(c,'R',.03*l)}),
  // The strap has slipped: a hand under it, a shrug, and it sits again.
  bag:perform(2.5,c=>{
    const {t}=c,k=hold(t,.05,.6,1.6,2.3),lift=hold(t,.86,1.12,1.28,1.6);shoulder(c,'R',.16*lift);trunk(c,{side:.06*lift,bow:.04*k});look(c,-.16*hold(t,0,.35,.9,1.5),.17*hold(t,0,.35,.9,1.5),.04*lift);
    // Curl the fingers before bringing the hand all the way to the strap.
    // With the palm already there, they closed through the wool of his shirt.
    // The hand takes some of the weight before the shoulder rises.
    c.p.strapGrip=c.w*hold(t,.54,.79,1.55,1.68);
    c.p.strapLift=lift;
    c.p.strapTake=hold(t,.73,.97,1.10,1.26);
    const A=()=>[-.085,1.366+.045*lift,.181+.004*go(t,1.12,1.45)+.030*(1-go(t,.54,.84))];
    hand(c,'R',[{t:0},{t:.66,at:A,f:[1,.3,-.15],k:[-.2,1,-.14],g:.2+.66*go(t,.42,.64),arc:[-.093,0,.137]},{t:1.60,at:A,f:[1,.3,-.15],k:[-.2,1,-.14],g:()=>.86-.54*go(t,1.58,1.96)},{t:2.45,arc:[-.077,0,.137]}]);
    // Oppose the thumb as he takes the weight, opening its middle joint
    // so it rests on the leather instead of folding against his fingers.
    const pad=c.p[c.flip?'Lhand':'Rhand'].want,press=c.w*lift;
    pad[16]-=press;pad[17]+=8*press;pad[19]-=9*press;
  }),
  // The back of the hand across a hot forehead.
  brow:perform(2.7,c=>{
    const {t}=c,k=hold(t,.05,.7,1.6,2.4),s=go(t,.80,1.55);look(c,.05*k-.06*s*k,.13*k,-.05*k);trunk(c,{bow:.04*k});shoulder(c,'R',.08*k);
    hand(c,'R',[{t:.06},{t:.78,on:'Head',at:[.055,1.728,.158],f:[1,.15,.05],k:[0,.1,-1],g:.24,e:[-.8,-.3,.2]},{t:1.58,on:'Head',at:[-.10,1.728,.120],f:[1,.10,-.20],k:[0,.1,-1],g:.24},{t:2.64}]);
  },{often:1.3,down:1.58,when:s=>s.hot}),
  // Eyes shaded, over the whole width of what lies before him. The hand goes up and down outside his cheek, not across his face.
  shade:perform(4.4,c=>{
    const {t}=c,k=hold(t,.05,.75,3.3,4.2),s=.34*go(t,.85,1.7)-.62*go(t,1.9,3.1);look(c,s*k,-.05*k);trunk(c,{turn:.30*s*k,bow:-.02*k});shoulder(c,'R',.10*k);
    const A=()=>[-.045,1.738+wob(t,.0015),.168];// Upright on the way, flat over his eyes.
    const up=t=>1-go(t,.46,.90)+go(t,3.34,3.72),f=t=>{const r=up(t);return [mix(.93,.22,r),mix(.12,1,r),mix(.20,.05,r)]},thumb=t=>{const r=up(t);return [mix(.18,-.62,r),mix(.22,.20,r),mix(-1,-.75,r)]},g=t=>up(t)>.5?.14:'flat',o={on:'Head',at:A,f,k:thumb,g};
    hand(c,'R',[{t:.05},{t:.95,...o,e:[-.85,-.15,.25],arc:[-.17,-.02,-.02]},{t:3.30,...o},{t:4.36,arc:[-.17,-.02,-.02]}]);
  },{often:1.2,down:3.30,when:s=>s.sun}),
  // The beard itches. It is not three days old.
  stubble:perform(3.3,c=>{
    const {t}=c,k=hold(t,.08,.65,2.3,3.0),r=Math.sin((t-.7)*TAU*2.6)*hold(t,.70,.85,1.35,1.5)+.8*Math.sin((t-1.7)*TAU*2.2)*hold(t,1.68,1.8,2.15,2.3),m=go(t,1.35,1.7);look(c,-.08*k+.10*m*k,-.07*k,-.09*k);trunk(c,{side:-.02*k});
    const A=()=>[-.050+.030*m,1.634-.018*m+.011*r,.082+.022*m];hand(c,'R',[{t:.10},{t:.70,on:'Head',at:A,tip:true,f:[.42,.88,-.10],k:[-.66,.25,-.70],g:.42,e:[-.55,-.82,.15],arc:[0,0,.05]},{t:2.30,on:'Head',at:A,tip:true,f:[.42,.88,-.10],k:[-.66,.25,-.70],g:.42},{t:3.2}]);
  },{often:1.4,down:2.30}),
  // The hand at the back of the neck, the head bowed under it.
  nape:perform(3.4,c=>{
    const {t}=c,k=hold(t,.05,.80,2.2,3.0),r=Math.sin((t-.9)*TAU*1.1)*hold(t,.95,1.15,2.0,2.25);look(c,-.10*k,.20*k+.03*r,.05*k);trunk(c,{side:.03*k});shoulder(c,'R',.16*k);
    const A=()=>[-.066,1.548+.016*r,-.074];hand(c,'R',[{t:.04},{t:.60,at:[-.255,1.47,.135],f:[.35,.92,.05],k:[-.80,.25,-.5],g:.3,e:[-.75,-.6,.3],arc:[-.05,.03,.02]},{t:1.0,on:'Neck',at:A,f:[.80,.12,-.52],k:[-.25,-.95,-.1],g:.34,e:[-.82,.30,.42],arc:[-.05,.05,0]},{t:2.22,on:'Neck',at:A,f:[.80,.12,-.52],k:[-.25,-.95,-.1],g:.34},{t:2.72,at:[-.235,1.50,.135],f:[.35,.92,.05],k:[-.80,.25,-.5],g:.3,e:[-.75,-.6,.3],arc:[-.05,.03,.02]},{t:3.38}]);
  },{down:2.22}),
  // The thumb behind the belt, the fingers over it. So he stands longest.
  belt:perform(9.5,c=>{
    const {t}=c,k=hold(t,.05,.8,8.4,9.3);look(c,-.05*hold(t,0,.3,.7,1.1),.14*hold(t,0,.3,.7,1.1));trunk(c,{side:-.012*k});
    const A=()=>{const [a,b]=shifts(t);return [-.120+a,1.078+b,.162]},o={at:A,on:'Spine',f:[.68,-.70,.10],k:[.66,.66,-.20],g:s=>.46+.10*beat(s,3.0,3.5)+.08*beat(s,5.6,6.1),e:[-.80,-.42,-.40]};hand(c,'R',[{t:.08},{t:.78,...o,arc:[-.05,.02,.05]},{t:8.45,...o},{t:9.4}]);
  },{often:1.4,steady:true}),
  // A hand on the hip, over the leg that carries him.
  hip:perform(8.0,c=>{
    const {t}=c,k=hold(t,.05,.8,6.9,7.8);trunk(c,{side:-.02*k});shoulder(c,'R',.05*k);
    const o={on:'Spine',at:()=>{const [a,b]=shifts(t,.005);return [-.176,1.078+b,.052+a]},f:[.56,-.30,.77],k:[.62,.46,-.32],g:s=>.30+.10*beat(s,2.4,3.0),e:[-1,-.10,-.30]};hand(c,'R',[{t:.08},{t:.80,...o,arc:[-.08,.02,.03]},{t:6.95,...o},{t:7.9}]);
  },{often:1.0,steady:true}),
  // One hand holds the other wrist before him.
  wrist:perform(8.6,c=>{
    const {t,p,s}=c,k=hold(t,.05,.9,7.5,8.4);if(!(t>=s.at))s.one=!!(p.Lhand.lent||p.Lhand.holds);s.at=t;trunk(c,{bow:.03*k});const L={at:[.045,1.005,.240],on:'Spine',f:[-.62,-.74,.10],k:[-.62,.62,.42],g:.40,e:[.75,-.6,-.2]};
    if(!s.one||c.flip)hand(c,'L',[{t:.05},{t:.80,...L},{t:7.6,...L},{t:8.5}]);const W=()=>{const P=p.P(c.flip?'R_Hand':'L_Hand');return [(c.flip?-P.x:P.x)+.004,P.y+.004,P.z+.026]},R={at:W,on:'body',f:[.72,-.62,-.05],k:[.55,.66,.45],g:.56,e:[-.75,-.6,-.2]};
    hand(c,'R',[{t:.22},{t:1.05,...R,arc:[-.065,.015,.105]},{t:7.3,...R},{t:8.3,arc:[-.08,.015,.09]}]);
  },{steady:true,when:s=>!s.holds}),
  // Dust off the hands.
  dust:perform(2.6,c=>{
    const {t}=c,k=hold(t,.05,.55,1.8,2.4),r=Math.sin((t-.5)*TAU*2.4)*hold(t,.5,.65,1.7,1.9);look(c,0,.30*hold(t,0,.35,1.6,2.1));trunk(c,{bow:.06*k});
    for(const [side,s] of [['L',1],['R',-1]]){const A=()=>[s*.016,1.150+s*.018*r,.340+s*.030*r],o={at:A,f:[-s*.12,.10,1],k:[-s*.05,1,-.1],g:.10,e:[s*.75,-.65,-.15]};hand(c,side,[{t:.05+.04*(s>0)},{t:.56,...o},{t:1.80,...o},{t:2.5}])}
  },{when:s=>!s.keeps}),
  // A small stone in the sandal: he looks, and rolls the foot out of the heel.
  sandal:perform(3.2,c=>{
    const {t,m}=c,free=(m?.stand?.carry??1)>0?'R':'L',a=.55*beat(t,.55,1.35)+.75*beat(t,1.25,2.35);look(c,(free==='R'?-.22:.22)*hold(t,0,.35,2.1,2.7),.36*hold(t,0,.35,2.1,2.7));trunk(c,{bow:.08*hold(t,.1,.6,2.1,2.8)});
    stoop(c,{down:.004,side:(free==='R'?1:-1)*.012*hold(t,.2,.6,2.2,2.9),heel:{[free]:a}});
  }),
  // The shoulders up, back and down, and the neck from side to side.
  loosen:perform(3.6,c=>{
    const {t}=c,up=beat(t,.10,1.5),b=beat(t,.55,1.9);for(const s of ['L','R']){shoulder(c,s,.17*up);c.p.bend(s+'_Clavicle',Y,(s==='L'?-1:1)*-.16*b*c.w)}trunk(c,{bow:-.10*b});look(c,0,-.07*b+.06*hold(t,1.6,2.0,2.9,3.4),.20*hold(t,1.55,2.0,2.25,2.65)-.20*hold(t,2.35,2.8,2.95,3.5));
  }),
  // The mantle has slid: pulled up again on the left shoulder.
  mantle:perform(2.9,c=>{
    const {t}=c,k=hold(t,.05,.65,1.8,2.6),pull=hold(t,.80,1.15,1.4,1.8);shoulder(c,'L',.14*pull);trunk(c,{turn:.08*k,side:-.05*pull});look(c,.26*hold(t,0,.35,1.0,1.6),.14*hold(t,0,.35,1.0,1.6));
    const A=()=>[.095+.028*pull,1.452+.030*pull,.128-.012*pull];hand(c,'R',[{t:.08},{t:.74,at:A,f:[.86,.46,.02],k:[-.35,.85,.25],g:t>.68?.82:.25,e:[-.35,-.85,.35],arc:[-.03,0,.13]},{t:1.82,at:A,f:[.86,.46,.02],k:[-.35,.85,.25],g:.82},{t:2.84}]);
  },{often:2.4,when:s=>!!s.on.mantle}),
  // As old men stand on the vases: both hands on the stick, the weight on it.
  staff:perform(9.5,c=>{
    const {t}=c,k=hold(t,.05,1.0,8.2,9.3);stoop(c,{fore:.045*k,bow:.13*k,down:.008*k});look(c,0,-.07*k);
    // The left one has it already and brings it before him (hero-staff.js); the right one comes to it, on its end.
    c.p.prop=hold(t,.05,1.0,8.3,9.3)*Math.min(1,c.w*1.2);const top=c.p.stick;
    const u={on:'body',at:()=>top?[top.x,top.y+.012,top.z+.004]:[.112,1.235,.405],f:[.80,-.28,.10],k:[.10,.95,.12],g:.35,e:[-.7,-.65,-.1]};hand(c,'R',[{t:.35},{t:1.2,...u},{t:8.0,...u},{t:9.0}]);
  },{often:2.4,steady:true,when:s=>!!s.on.hand}),
  // Drawn by hero-stand.js; here only so long as a line lasts.
  talk,listen,
};
gestures.take=gestures.pickup; // the word the story uses
// Down at the ground, or with his hands on something that stands there: told to go, he lets go of it at once (hero-stand.js).
for(const n of ['pickup','fetch','sip','eat','reach','give','receive','clasp','knock','drink','push','wipe','bow','staff','tooHigh'])gestures[n].halts=true;
// Either hand does it. The strap, the mantle and the staff have their side.
for(const n of ['belt','hip','brow','shade','stubble','nape','wrist'])gestures[n+'L']=mirrored(gestures[n]);
/** What he may do when he is left alone. fits(): now, here, in these clothes, with a rope in the hand? */
export const HABITS=['about','far','bag','brow','shade','stubble','nape','belt','hip','wrist','dust','sandal','loosen','mantle','staff'];
export const fits=(n,s)=>(!s.led||/^(about|far|loosen)$/.test(n))&&(gestures[n].when?.(s)??true);
