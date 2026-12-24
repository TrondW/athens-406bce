// Ways to sit on the bare ground, each also the other way round. The Athenians had no benches on the
// Pnyx: they sat on the rock itself (Aristophanes, Knights 754 and 783, where
// a cushion is a politician's gift). The postures are our own, after men
// seated on the ground on Attic vases. Measures are for the 1.8 m bodies.
import {Vector3} from 'three';
const V=(x,y,z)=>new Vector3(x,y,z),up=V(0,1,0),X=V(1,0,0),TAU=Math.PI*2;
const wave=(u,k=1,p=0)=>Math.sin(TAU*(u*k+p));
// These bodies hang the thighs from the lowest joint of the back, so the legs are set again after it bends.
const stoop=(r,a)=>{for(const n of ['Spine','Spine1','Spine2'])r.bend(n,X,a/3);r.bend('Neck',X,-a*.2);r.legs?.();r.legs=null};
const look=(r,p,y=0)=>{r.bend('Neck',X,p*.4);r.bend('Head',X,p*.6);if(y)r.bend('Head',up,y)};

/** Hips on the ground, each foot at its place, each knee out along its pole. */
function down(r,u,roll,left,right,shift=0){
  const pelvis=r.bones.Pelvis,toes=['L','R'].map(s=>r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')));
  pelvis.position.copy(pelvis.parent.worldToLocal(V((r.sign??1)*(shift+.004*wave(u)),.150,-.10)));pelvis.updateMatrixWorld(true);
  r.bend('Pelvis',X,-roll);
  r.legs=()=>{for(const [i,[s,[foot,pole,pitch=0]]] of [['L',left],['R',right]].entries()){
    r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(...foot),V(...pole));
    const t=toes[i].clone().applyAxisAngle(X,-pitch);t.applyAxisAngle(up,(s==='L'?1:-1)*.22);
    r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),t);
  }};
  r.legs();
}
const flat=.095;
/** The same posture the other way round: left is right and right is left. */
const swap=n=>n.replace(/^[LR](?=_|$)/,s=>s==='L'?'R':'L'),flip=v=>v&&V(-v.x,v.y,v.z);
const mirrored=([from,seconds,frames,pose])=>[from,seconds+1.7,frames,(r,u)=>pose({sign:-1,bones:r.bones,woman:r.woman,
  pos:n=>flip(r.pos(swap(n))),bend:(n,a,k)=>r.bend(swap(n),V(a.x,-a.y,-a.z),k),swing:(n,a,b)=>r.swing(swap(n),flip(a),flip(b)),
  limb:(a,b,c,goal,pole)=>r.limb(swap(a),swap(b),swap(c),flip(goal),flip(pole)),
  reach:(s,goal,o)=>r.reach(swap(s),flip(goal),{...o,elbow:flip(o.elbow),fingers:flip(o.fingers),thumb:flip(o.thumb)})},u)];

const seats={
  // Arms round the knees, the feet drawn in.
  groundHug:['idle',11,60,(r,u)=>{
    down(r,u,.40,[[.105,flat,.355],[.10,1,.25]],[[-.095,flat,.385],[-.12,1,.25]]);
    stoop(r,1.02+.02*wave(u));look(r,-.50);
    r.reach('R',V(-.045,.345,.300),{fingers:V(.9,-.2,.2),thumb:V(.1,.9,.3),elbow:V(-1,.25,-.1),close:.6});
    r.reach('L',V(.055,.315,.310),{fingers:V(-.9,-.2,.2),thumb:V(-.1,.9,.3),elbow:V(1,.25,-.1),close:.7});
  }],
  // Elbows on parted knees, the hands met between them.
  groundKnees:['idle',12,60,(r,u)=>{
    down(r,u,.36,[[.20,flat,.35],[.42,1,.2]],[[-.19,flat,.40],[-.45,1,.2]],.01);
    stoop(r,.86+.03*wave(u,1,.2));look(r,-.40);
    r.reach('R',V(-.040,.405,.345),{fingers:V(.75,-.45,.4),thumb:V(.2,.8,.4),elbow:V(-1,.05,-.1),close:.45});
    r.reach('L',V(.045,.385,.355),{fingers:V(-.75,-.40,.4),thumb:V(-.2,.8,.4),elbow:V(1,.05,-.1),close:.5});
  }],
  // Drawn into himself, the forearms one over the other before the belly, as men wait in a cool morning.
  groundFold:['idle',14,60,(r,u)=>{
    down(r,u,.26,[[-.10,.075,.27],[1,.30,.25],.35],[[.12,.085,.36],[-1,.36,.25],.35]);
    stoop(r,.62+.02*wave(u,1,.4));look(r,-.24);const h=r.pos('Spine2');
    r.reach('R',V(.115,h.y-.105,h.z+.175),{fingers:V(1,.1,-.1),thumb:V(0,1,.2),elbow:V(-1,-.6,-.3),close:.35});
    r.reach('L',V(-.115,h.y-.150,h.z+.205),{fingers:V(-1,.05,-.1),thumb:V(0,1,.2),elbow:V(1,-.6,-.3),close:.35});
  }],
  // Chin on the hand, the elbow on the raised knee, the other arm round the shin.
  groundChin:['idle',13,60,(r,u)=>{
    down(r,u,.34,[[.12,.085,.30],[1,.42,.25],.3],[[-.12,flat,.33],[-.12,1,.2]]);
    stoop(r,.86+.02*wave(u,1,.1));look(r,-.30,-.10);const h=r.pos('Head');
    r.reach('R',V(h.x-.035,h.y-.045,h.z+.120),{fingers:V(.45,.80,-.1),thumb:V(.5,.3,.7),elbow:V(-.35,-1,.35),close:.85});
    r.reach('L',V(-.020,.275,.270),{fingers:V(-.95,-.1,.2),thumb:V(-.1,.9,.3),elbow:V(1,-.1,-.2),close:.4});
  }],
  // Ankles crossed, hands in the lap of the cloak.
  groundCross:['idle',13,60,(r,u)=>{
    down(r,u,.20,[[-.10,.075,.27],[1,.30,.25],.35],[[.12,.085,.36],[-1,.36,.25],.35]);
    stoop(r,.42+.02*wave(u));look(r,-.14);
    r.reach('R',V(-.040,.295,.200),{fingers:V(.9,-.1,.3),thumb:V(.1,.8,.4),elbow:V(-1,-.35,-.2),close:.35});
    r.reach('L',V(.040,.275,.215),{fingers:V(-.9,-.1,.3),thumb:V(-.1,.8,.4),elbow:V(1,-.35,-.2),close:.35});
  }],
  // Weight back on the left hand, one knee drawn up.
  groundLean:['idle',12,60,(r,u)=>{
    down(r,u,.30,[[.24,.080,.52],[1,.55,.1],.2],[[-.12,flat,.40],[-.15,1,.2]]);
    stoop(r,.10+.02*wave(u));look(r,.10,-.12);r.bend('Spine1',V(0,0,1),-.10);
    r.reach('L',V(.34,.085,-.27),{fingers:V(.55,-.35,-.55),thumb:V(-.2,.3,1),elbow:V(.6,.1,-1),close:.05});
    r.reach('R',V(-.115,.485,.305),{fingers:V(.25,-.65,.7),thumb:V(.8,.2,.3),elbow:V(-1,-.1,-.1),close:.3});
  }],
  // The same seat as groundCross, making a point to a neighbour.
  groundTalk:['idle',6,60,(r,u)=>{
    down(r,u,.20,[[-.10,.075,.27],[1,.30,.25],.35],[[.12,.085,.36],[-1,.36,.25],.35]);
    stoop(r,.30);look(r,-.10,.30);r.bend('Spine2',up,.16);
    const w=wave(u,2),h=r.pos('Spine2');
    r.reach('R',V(h.x-.13+.05*w,h.y+.03+.06*wave(u,3,.2),h.z+.36),{fingers:V(.30,.35+.2*w,.85),thumb:V(.1,1,-.2),elbow:V(-.8,-1,-.1),close:.2});
    r.reach('L',V(.17,.30,.20),{fingers:V(-.5,-.1,.8),thumb:V(-.6,.6,.1),elbow:V(1,-.3,-.3),close:.3});
  }],
  // Clapping and calling out: the uproar speakers complain of
  // (Demosthenes 5.15; Xenophon, Hellenika 1.7.12).
  groundCheer:['idle',2.4,36,(r,u)=>{
    down(r,u,.24,[[.20,flat,.41],[.42,1,.2]],[[-.19,flat,.45],[-.45,1,.2]]);
    stoop(r,.34);look(r,-.22);const k=Math.abs(wave(u,2)),h=r.pos('Spine2');
    for(const [side,x] of [['L',1],['R',-1]])
      r.reach(side,V(x*(.03+.12*k),h.y+.10,h.z+.34),{fingers:V(-x*.15,.7,.7),thumb:V(-x*.2,.4,-.7),elbow:V(x,-.8,0),close:.05});
  }],
};
export const groundSeats={...seats,
  ...Object.fromEntries(['groundHug','groundKnees','groundCross','groundLean','groundFold','groundChin','groundTalk'].map(k=>[k+'Left',mirrored(seats[k])])),
  // An archer with one end of the red rope: the outer arm holds it away from him.
  ropeL:['idle',9,60,(r,u)=>{
    r.bend('Spine2',up,.12);look(r,.05,.3);
    r.reach('L',V(.40,.98+.01*wave(u,2),.12),{fingers:V(.3,-.5,.8),thumb:V(-.6,.5,.4),elbow:V(1,-.6,-.5),close:.9});
    r.reach('R',V(-.19,1.0,.10),{fingers:V(.3,-.5,.8),thumb:V(.6,.6,.3),elbow:V(-1,-.3,-.6),close:.7});
  }],
  ropeR:['idle',9,60,(r,u)=>{
    r.bend('Spine2',up,-.12);look(r,.05,-.3);
    r.reach('R',V(-.40,.98+.01*wave(u,2),.12),{fingers:V(-.3,-.5,.8),thumb:V(.6,.5,.4),elbow:V(-1,-.6,-.5),close:.9});
    r.reach('L',V(.19,1.0,.10),{fingers:V(-.3,-.5,.8),thumb:V(-.6,.6,.3),elbow:V(1,-.3,-.6),close:.7});
  }],
};
