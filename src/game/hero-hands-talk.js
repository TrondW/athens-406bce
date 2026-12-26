// What his hands say while he speaks, and what he does with himself while he listens.
//
// He speaks with one hand, from the belt to the shoulder and as far out as the arm goes without being stretched, now and then with
// both; the other one hangs in the belt. With the mantle on, the left one has the cloth and the staff and keeps them (pose.Lhand.lent):
// then the right hand says everything, and whoever listens lays it on the other wrist or into the belt. Every movement has its three parts: the hand is drawn back, it goes fast, is held for a third of a second, and
// comes slowly home; there are small, common and large ones. Which movements
// there are and in what order is drawn anew for every line. The breast and the head go with the hand.
// A listener gives one hand to the other, or hooks a thumb into the belt; he shifts his weight,
// lays his head over, and nods where a sentence ends: a small one, a small one, a large one.
import {beat,go,hand,hold,look,perform,shoulder,stoop,trunk} from './hero-perform.js';
import {clamp,mix} from './hero-gait.js';

const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const rand=random(4061);
// ---- the words of his hand: from, to; f fingers, k thumb, as the right hand has it ----
const READY={at:[-.165,1.120,.270],f:[.30,.04,.95],k:[.30,.92,.10],g:.34,e:[-.66,-.72,-.25]},WIDE=[-.92,-.42,-.22];
const SAY={
  // What he puts before the other on the open hand.
  offer:{from:{at:[-.125,1.150,.250],f:[.35,.10,.93],k:[-.20,.95,0],g:.36},to:{at:[-.215,1.225,.480],f:[-.06,.22,1],k:[-.92,.38,0],g:.12},bow:.055,nod:.05},
  // The edge of the hand comes down: so it is.
  chop:{from:{at:[-.165,1.390,.285],f:[.12,.62,.78],k:[.25,.62,-.55],g:.18},to:{at:[-.130,1.150,.435],f:[.10,-.08,1],k:[.22,.97,.05],g:.14},bow:.05,nod:.10,quick:true},
  // Put aside with the back of the hand.
  aside:{from:{at:[.015,1.215,.300],f:[.80,.02,.60],k:[.30,.85,-.42],g:.28},to:{at:[-.430,1.215,.300],f:[-.62,.06,.78],k:[.62,.72,.22],g:.14},bow:.01,turn:-.12,nod:.02,e:WIDE},
  // I myself.
  self:{from:{at:[-.120,1.250,.270],f:[.60,.42,.62],k:[-.20,.85,-.30],g:.30},to:{at:[-.020,1.318,.172],f:[.96,.26,.05],k:[-.22,.95,.10],g:'flat'},bow:.02,nod:.07},
  // Held fine between finger and thumb, and set down twice.
  fine:{from:{at:[-.100,1.215,.330],f:[.18,.36,.90],k:[.45,.82,-.20],g:'pinch'},to:{at:[-.115,1.205,.400],f:[.10,.10,.98],k:[.42,.90,-.05],g:'pinch'},bow:.03,nod:.06,twice:true},
  // Who knows: the palm turns up beside him and the shoulder with it.
  doubt:{from:{at:[-.170,1.120,.270],f:[.25,-.05,.95],k:[.10,.98,0],g:.30},to:{at:[-.395,1.245,.300],f:[-.58,.22,.80],k:[-.76,.40,-.50],g:.10},bow:-.03,lift:.15,tilt:-.10,nod:-.03,e:WIDE},
  // So large; or: this, and that.
  both:{from:{at:[-.070,1.170,.310],f:[.10,.06,1],k:[.05,1,-.05],g:.20},to:{at:[-.300,1.215,.385],f:[.02,.10,1],k:[-.12,.99,-.05],g:.14},bow:.035,nod:.05,two:true,e:WIDE},
  // That one there, or over there: the whole arm, two fingers, off to the side.
  there:{from:{at:[-.140,1.235,.300],f:[.30,.42,.85],k:[.35,.85,-.20],g:.40},to:{at:[-.420,1.360,.395],f:[-.55,.16,.82],k:[.62,.78,.10],g:'point'},bow:.01,turn:-.13,nod:.04,looks:-.20,e:WIDE},
  // All of it: from before the breast out to the side, the palm opening as it goes.
  sweep:{from:{at:[.060,1.290,.330],f:[.86,.10,.50],k:[.15,.95,.20],g:.24},to:{at:[-.470,1.270,.270],f:[-.74,.12,.64],k:[-.40,.88,-.20],g:.10},bow:-.01,turn:-.17,nod:.03,looks:-.10,e:WIDE},
  // One against the other: the open hand weighs it, twice.
  weigh:{from:{at:[-.250,1.110,.350],f:[-.10,-.02,1],k:[-.97,.20,0],g:.22},to:{at:[-.290,1.215,.390],f:[-.16,.10,.98],k:[-.95,.30,0],g:.18},bow:.02,nod:.03,twice:true},
  // Counted off on the palm of the left hand.
  count:{from:{at:[-.040,1.290,.320],f:[.66,-.30,.60],k:[.30,.85,.10],g:'point'},to:{at:[-.012,1.222,.330],f:[.66,-.52,.55],k:[.35,.80,.30],g:'point'},bow:.03,nod:.07,twice:true,palm:true},
};
const ONE=['offer','chop','aside','self','fine','doubt','there','weigh'],GREAT=['offer','chop','doubt','sweep','there','sweep'],TWO=['both','count'];
const mean=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u)),neg=a=>[-a[0],a[1],a[2]];

/**
 * Three sizes, by the weight of what is said: a small one down by the belt, mostly out of the wrist; the common one before the breast;
 * and once in a speech a large one, with the shoulder and his weight in it.
 */
const SIZES={small:{k:.50,y:-.075,z:-.030,wind:[.26,.34],stroke:[.15,.19],stay:[.26,.34],back:[.50,.70],trunk:.45},common:{k:.98,y:0,z:0,wind:[.32,.42],stroke:[.18,.24],stay:[.28,.40],back:[.60,.85],trunk:1},large:{k:1.26,y:.060,z:.035,wind:[.42,.50],stroke:[.24,.29],stay:[.36,.50],back:[.80,1.05],trunk:1.75}};
/** Where the hand goes in between: it hangs, its thumb hooks into the belt, it lies in the other one, or it waits half open for what comes next. */
const RESTS={
  hang:null,
  belt:{on:'Spine',at:[-.120,1.078,.162],f:[.68,-.70,.10],k:[.66,.66,-.20],g:.46,e:[-.80,-.42,-.40]},
  ready:{...READY,at:[-.165,1.070,.255],g:.40},
};
/** What is said in this line: two to four movements, none of those used last. */
const last=[],rests=[];
function plan(T,one){
  const out=[],pick=([a,b])=>mix(a,b,rand());let t=mix(.06,.20,rand()),flip=!one&&rand()<.22;
  // The heaviest word comes in the middle or at the end; a short line has none, and so has every third.
  const heavy=T>3.4&&rand()<.72?Math.floor(mix(1,2.99,rand())):-1;
  while(t<T-1.35){
    const i=out.length,how=i===heavy?'large':rand()<(out.at(-1)?.how==='small'?.25:.48)?'small':'common',z=SIZES[how];
    let n;const pool=!one&&rand()<(how==='large'?.4:how==='small'?.08:.27)?TWO:how==='large'?GREAT:ONE;let k=0;do n=pool[Math.floor(rand()*pool.length)];while((last.includes(n)||how!=='common'&&n==='count')&&++k<9);if(how!=='common'&&n==='count')n='both';if(how==='small'&&(n==='there'||n==='sweep'))n='weigh';last.push(n);if(last.length>4)last.shift();
    const w=SAY[n],wind=pick(z.wind),stroke=pick(z.stroke)*(w.quick?.85:1),stay=pick(z.stay)+(w.twice?.18:0),back=pick(z.back),y=how==='small'&&(n==='self'||n==='count')?0:z.y;
    let r;do r=Object.keys(RESTS)[Math.floor(rand()*3)];while(r===rests.at(-1)&&rand()<.85);rests.push(r);if(rests.length>3)rests.shift();
    out.push({n,w,how,z,t,a:t+wind,b:t+wind+stroke,c:t+wind+stroke+stay,d:t+wind+stroke+stay+back,rest:r,size:Math.min(z.k*mix(.92,1.08,rand()),w.e?1.12:9),x:mix(-.020,.020,rand()),y:y+mix(-.015,.020,rand()),dz:z.z});
    // Now and then he says something with his hands still.
    t=out.at(-1).d+(rand()<.5?mix(.35,1.05,rand()):.02);
  }
  return {out,flip,end:out.length?out.at(-1).d:0};
}
/** He speaks on as he goes, but his arms go with his legs then; how they get there is for hero-ease.js. */
const going=(c,fresh)=>{const {m,s}=c,v=m?.speed??0;if(fresh)s.gone=v>.3;else if(!s.gone&&v>.12){s.gone=true;if(m.stand)m.stand.doing=null}return s.gone};

export const talk=perform(6,c=>{
  const {t,s,T}=c;const fresh=!s.say||t<(s.at??9);if(fresh){s.one=!!(c.p.Lhand.lent||c.p.Lhand.holds);s.say=plan(T,s.one)}s.at=t;const {out,flip,end}=s.say;c.flip=flip;if(going(c,fresh)||!out.length||c.w<.01)return;
  const drift=(x,y,z)=>[x+.006*Math.sin(t*2.3)+.003*Math.sin(t*5.1),y+.007*Math.sin(t*1.9+1)+.003*Math.sin(t*4.3),z+.006*Math.sin(t*1.6+2)];
  const keys=[{t:Math.max(0,out[0].t-.05)}],other=[],e=READY.e;let hasTwo=false;
  for(const [i,m] of out.entries()){
    const {w}=m,big=v=>mean(READY.at,v,m.size),A=w.from,B=w.to,put=p=>()=>drift(p[0]+m.x,p[1]+m.y,p[2]+m.dz),far=w.e?mean(e,w.e,m.how==='small'?.35:1):e;
    keys.push({t:m.a,at:put(big(A.at)),f:A.f,k:A.k,g:A.g,e,arc:[-.012,.012,-.015]},{t:m.b,at:put(big(B.at)),f:B.f,k:B.k,g:B.g,e:far,arc:w.quick?[0,.01,.03]:[-.01,-.03,.02]});
    // Set down once more, a little lower and less far.
    if(w.twice){const u=(m.c-m.b)*.45;keys.push({t:m.b+u,at:put(mean(big(B.at),big(A.at),.5)),f:mean(B.f,A.f,.5),k:B.k,g:B.g,e},{t:m.c,at:put(big(B.at)),f:B.f,k:B.k,g:B.g,e})}
    else{const p=big(B.at);keys.push({t:m.c,at:put([p[0],p[1]-.012,p[2]-.006]),f:B.f,k:B.k,g:B.g,e:far})}
    if(i<out.length-1){
      // Straight on into the next one, or home for a while.
      const next=out[i+1].t,r=next-m.d<.2?RESTS.ready:RESTS[m.rest];
      if(!r)keys.push({t:m.d+.05},...next>m.d+.2?[{t:next}]:[]);else{const o={...r,at:()=>drift(...r.at)};keys.push({t:m.d,...o,arc:[-.02,-.02,.03]},...next>m.d+.2?[{t:next,...o}]:[])}
    }
    if(w.two||w.palm)hasTwo=true;
    const u=hold(t,m.t,m.b,m.c,m.d),hit=beat(t,m.a,m.b+.28)+(w.twice?.7*beat(t,m.b+(m.c-m.b)*.35,m.c+.25):0);
    const z=m.z.trunk,large=m.how==='large';trunk(c,{bow:(w.bow??0)*u*z,turn:(w.turn??.05)*u*z});look(c,(w.looks??0)*hold(t,m.a,m.b,m.b+.10,m.c+.35)*Math.min(1,z),((w.nod??0)*hit-.02*u)*Math.min(1.3,z),(w.tilt??0)*u);if(w.lift){shoulder(c,'R',w.lift*u*z);shoulder(c,'L',w.lift*.5*u*z)}
    // With the large one his weight goes over onto the front foot, and the shoulder goes with the arm.
    if(large){stoop(c,{fore:.045*u,side:.022*u,down:.010*u,turn:.06*u});if(!w.lift)shoulder(c,'R',.09*u)}
  }
  keys.push({t:Math.min(T-.05,end+.25)});hand(c,'R',keys);
  // The other hand: in the belt, unless it is wanted.
  const B=()=>[.120+.003*Math.sin(t*1.1),1.078+.004*Math.sin(t*.8),.162],lies={on:'Spine',at:B,f:[-.68,-.70,.10],k:[-.66,.66,-.20],g:.46,e:[.80,-.42,-.40]};
  if(s.one)return;
  if(!hasTwo){hand(c,'L',[{t:.12},{t:.85,...lies,arc:[.05,.02,.05]},{t:Math.max(1.2,end-.2),...lies},{t:Math.min(T-.02,end+.6)}]);return}
  const L=[{t:.05}];
  for(const m of out){
    if(m.w.two){const A=m.w.from,Z=m.w.to,big=v=>neg(mean(READY.at,v,m.size));L.push({t:m.a+.03,at:()=>big(A.at),f:neg(A.f),k:neg(A.k),g:A.g,e:[.6,-.8,-.25]},{t:m.b+.02,at:()=>big(Z.at),f:neg(Z.f),k:neg(Z.k),g:Z.g,e:[.6,-.8,-.25],arc:[.01,-.03,.02]},{t:m.c,at:()=>{const p=big(Z.at);return [p[0],p[1]-.010,p[2]]},f:neg(Z.f),k:neg(Z.k),g:Z.g,e:[.6,-.8,-.25]},{t:m.d+.12})}
    else if(m.w.palm){const o={at:()=>[.052,1.165+.004*Math.sin(t*3),.300],f:[-.62,.04,.78],k:[.72,.42,.42],g:.16,e:[.6,-.8,-.2]};L.push({t:m.a-.06,...o,arc:[.03,0,.03]},{t:m.c+.05,...o},{t:m.d+.10})}
  }
  // Between two such he lets it hang.
  const L2=[];for(const k of L){if(L2.length&&k.t<=L2.at(-1).t+.05){if(k.at)L2[L2.length-1]={...k,t:L2.at(-1).t+.05}}else L2.push(k)}hand(c,'L',L2);
});

const WAYS=['wrist','belt','low','wrist','belt'];let way=0;
export const listen=perform(9,c=>{
  const {t,s,p,T}=c;
  const fresh=!s.nods||t<(s.at??9);if(fresh){
    way=(way+1+Math.floor(rand()*2))%WAYS.length;s.way=WAYS[way];s.one=!!(c.p.Lhand.lent||c.p.Lhand.holds);s.flip=!s.one&&rand()<.5;if(s.one&&s.way==='low')s.way='wrist';if(c.p.Lhand.holds)s.way='belt'; // the staff stands too far aside for the other hand to lie on that wrist: it would draw him over
    s.lay=(rand()<.5?-1:1)*mix(.05,.10,rand());s.nods=[];s.first=rand()<.5?-1:1;
    // A sentence is two to three seconds long.
    // At once he shows that he listens: his head comes round and he nods, before the hands have found their place.
    s.nods.push([mix(.22,.42,rand()),.44,mix(.12,.16,rand())]);let a=mix(1.6,2.4,rand()),i=0;while(a<T-1){const large=++i%3===0;s.nods.push([a,large?mix(.62,.75,rand()):mix(.36,.46,rand()),large?mix(.17,.22,rand()):mix(.045,.09,rand())]);if(!large&&rand()<.45)s.nods.push([a+.40,.36,mix(.03,.06,rand())]);a+=mix(1.7,3.0,rand())}
    if(c.m?.stand){const q=c.m.stand;if(!q.asked)q.changes=Math.min(q.changes,mix(.15,.6,rand()))}
  }
  s.at=t;c.flip=s.flip;if(going(c,fresh)||c.w<.01)return;
  const k=hold(t,.05,.9,T-1.2,T-.1);let nod=0;for(const [a,d,h] of s.nods)nod+=h*(beat(t,a,a+d)-.16*beat(t,a-.16,a+.10));
  look(c,.04*Math.sin(t*.55)*k+s.first*.09*beat(t,.02,.9),nod+.02*k,s.lay*go(t,.04,.62)*Math.min(1,(T-t)/1.2)+.03*Math.sin(t*.42+1)*k);trunk(c,{bow:.035*k+.18*nod,side:-.02*k});
  // The brows go up with the large nod (hero-acting.js may read it).
  if(c.m)c.m.brow=clamp(nod*4);
  if(s.way==='belt'){const A=()=>[-.120+.004*Math.sin(t*.9),1.078+.004*Math.sin(t*.7),.162],o={on:'Spine',at:A,f:[.68,-.70,.10],k:[.66,.66,-.20],g:.46,e:[-.80,-.42,-.40]};hand(c,'R',[{t:.04},{t:.70,...o,arc:[-.05,.02,.05]},{t:T-.9,...o},{t:T-.05}])}
  else{
    // One hand holds the wrist of the other; now and then the grasp is taken anew.
    const slip=.012*go(t,3.0,3.5)-.012*go(t,5.8,6.4),low=s.way==='low'?-.075:0,L={at:()=>[.040-.02*low/.075,1.010+low+.003*Math.sin(t*1.1),.222],on:'Spine',f:[-.62,-.74,.10],k:[-.62,.62,.42],g:.40,e:[.75,-.6,-.2]};
    // Under the mantle that hand is where the cloth and the staff want it: the other one comes to it.
    if(!s.one)hand(c,'L',[{t:.03},{t:.68,...L},{t:T-.8,...L},{t:T-.04}]);const W=()=>{const P=p.P(c.flip?'R_Hand':'L_Hand'),x=c.flip?-P.x:P.x;return [x+.004+slip,P.y+.004,P.z+.026]},R={at:W,on:'body',f:[.72,-.62,-.05],k:[.55,.66,.45],g:()=>.56-.2*(beat(t,3.0,3.5)+beat(t,5.8,6.4)),e:[-.75,-.6,-.2]};
    hand(c,'R',[{t:.10},{t:.92,...R,arc:[0,0,.06]},{t:T-1.0,...R},{t:T-.1}]);
  }
});
