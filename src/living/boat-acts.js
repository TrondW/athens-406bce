// What men do aboard: row a pair of oars, steer, haul a line in, mend a net.
// Two oars to a man on thole pins is how the boatmen of the vases and models
// go; the measures are fitted to the hulls of city/ships.js (living/boat-crews.js
// says where on them each man stands or sits). All measures are for the 1.8 m
// body, feet on the deck. OURS: every movement here.
import {Vector3} from 'three';
const V=(x,y,z)=>new Vector3(x,y,z),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),TAU=Math.PI*2;
const wave=(u,k=1,p=0)=>Math.sin(TAU*(u*k+p)),mix=(a,b,k)=>a+(b-a)*k,ease=(v,a,b)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)};

/** How tall whoever holds an oar or a loom is, against the 1.8 m body: what he holds is made to fit. */
export const HAND=.955;
/** The oars: thole pin beside and before him, metres of oar inside and outside of it, how far under his feet the water is, and how long a stroke lasts. */
export const OAR={pin:[1.174,.482,.25],inside:1.0,outside:2.75,water:-.42,seconds:2.9,drive:.40};
/** Where the hand of a helmsman holds the tiller, standing and sitting. */
export const LOOM={stand:[-.30,.95,.20],sit:[-.32,.86,.24]};
/** The tiller, a bar let into the loom of the steering oar: from his hand to the loom. */
export const TILLER=[-.40,.03,-.24];
/** Height of a crate or a thwart to sit on. */
export const BENCH=.455;
/** Seat height of the townspeople's own ways to sit (folk-clips.js), feet on the floor or hanging. */
export const SEAT={sit:.487,sitLean:.487,sitTalk:.470,sitClasp:.446,sitChin:.448};

/** One oar at a moment: hand, and the way from it to the blade. side: 1 left, -1 right of the rower. */
export function oarAt(u,side,hand=V(),way=V()){
  u-=Math.floor(u);const k=u<OAR.drive?ease(u,0,OAR.drive):1-ease(u,OAR.drive,1),a=mix(.47,-.12,k),wet=ease(u,.0,.07)*(1-ease(u,OAR.drive-.05,OAR.drive+.03))+ease(u,.985,1)*.0,dip=mix(.245,.42,wet);
  const flat=Math.cos(Math.asin(dip)),[x,y,z]=OAR.pin;
  way.set(side*flat*Math.cos(a),-dip,-flat*Math.sin(a));return hand.set(side*x,y,z).addScaledVector(way,-OAR.inside);
}
/** His trunk goes with the oar: forward over his knees for the catch, back at the end. */
const leanAt=u=>{u-=Math.floor(u);const k=u<OAR.drive?ease(u,.02,OAR.drive):1-ease(u,OAR.drive+.04,.96);return mix(.58,-.24,k)};

/** Seated with the legs before him. feet: [out, height, ahead] of each ankle. */
const seated=(r,lean,feet,share=.45)=>{
  const toes=['L','R'].map(s=>r.pos(s+'_Toe0').sub(r.pos(s+'_Foot'))),p=r.bones.Pelvis;
  p.position.copy(p.parent.worldToLocal(V(0,BENCH+.09,-.06)));p.updateMatrixWorld(true);r.bend('Pelvis',X,lean*share);
  for(const n of ['Spine','Spine1','Spine2'])r.bend(n,X,lean*(1-share)/3);
  r.bend('Neck',X,-lean*.45);r.bend('Head',X,-lean*.40);
  for(const [i,[s,x]] of [['L',1],['R',-1]].entries()){
    const [out,y,z]=feet[i];r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*out,y,z),V(x*.22,1,.25));r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),toes[i].applyAxisAngle(X,-.30*ease(z,.42,.62)));
  }
};
const look=(r,p,y=0)=>{r.bend('Neck',X,p*.4);r.bend('Head',X,p*.6);if(y){r.bend('Neck',Y,y*.4);r.bend('Head',Y,y*.6)}};

const h=V(),w=V();
/** The palm over the bar, which goes out to the loom. */
const steer=(r,hand,elbow)=>{r.reach('R',h.set(...hand),{fingers:V(.05,-.30,1),thumb:V(1,.05,.05),elbow,close:.85});r.tool(0,h,w.set(...TILLER),Y)};
export const boatWork={
  // One stroke: over his knees, the blades in, back, the blades out.
  row:['idle',OAR.seconds,58,(r,u)=>{
    seated(r,leanAt(u),[[.13,.115,.60],[.13,.115,.60]]);
    for(const [i,[s,x]] of [['R',-1],['L',1]].entries()){
      oarAt(u,x,h,w);const back=ease(h.z,.5,.1);
      r.reach(s,h,{fingers:V(-x*.12,-.10-.25*back,1),thumb:V(-w.x,-w.y,-w.z),elbow:V(x*.55,-1,-.35),close:.85});r.tool(i,h,w,Z);
    }
  }],
  // At the steering oar, standing: one hand on the loom, the eyes ahead and now and then aside.
  helm:['idle',12,72,(r,u)=>{
    const s=wave(u);for(const n of ['Spine','Spine1','Spine2'])r.bend(n,Y,.05*s);look(r,-.02,.42*ease(wave(u,1,.3),.3,.9)-.30*ease(-wave(u,2,.1),.6,1));
    steer(r,LOOM.stand,V(-1,-.45,-.45));
    r.reach('L',V(.22,.90,.13+.01*s),{fingers:V(-.75,-.35,.45),thumb:V(-.2,.5,.8),elbow:V(1,-.2,-.5),close:.5});
  }],
  // The same from a crate in the stern of a small boat.
  helmSit:['idle',11,66,(r,u)=>{
    const s=wave(u);seated(r,.08+.03*s,[[.15,.095,.40],[.12,.095,.33]]);look(r,.0,.30*ease(wave(u,1,.2),.3,.9)-.25*ease(-wave(u,2),.6,1));
    steer(r,LOOM.sit,V(-1,-.7,-.4));
    r.reach('L',V(.12,.665,.30),{fingers:V(-.35,-.25,1),thumb:V(-1,.2,.1),elbow:V(1,-.3,-.4),close:.25});
  }],
  // A line out of the water, hand over hand. It runs along LINE and falls in a coil behind his hands.
  haul:['idle',2.3,46,(r,u)=>{
    const feet=['L','R'].map(s=>[s,r.pos(s+'_Foot'),r.pos(s+'_Toe0').sub(r.pos(s+'_Foot'))]),p=r.bones.Pelvis,s=wave(u);
    p.position.copy(p.parent.worldToLocal(r.pos('Pelvis').add(V(.015*s,-.075,-.05+.02*wave(u,2)))));p.updateMatrixWorld(true);
    for(const [n,f,toes] of feet){const x=n==='L'?1:-1;r.limb(n+'_Thigh',n+'_Calf',n+'_Foot',V(x*.15,f.y,f.z+(x>0?.13:-.12)),V(x*.2,.1,1));r.swing(n+'_Foot',r.pos(n+'_Toe0').sub(r.pos(n+'_Foot')),toes)}
    for(const n of ['Spine','Spine1','Spine2']){r.bend(n,X,(.42+.05*wave(u,2,.1))/3);r.bend(n,Y,-.10*s)}look(r,.22);
    for(const [n,x,q] of [['R',-1,u],['L',1,u+.5]]){
      const k=q-Math.floor(q),up=k<.58?ease(k,0,.58):1-ease(k,.58,1),off=k<.58?0:Math.sin(Math.PI*(k-.58)/.42);
      r.reach(n,at(mix(.31,-.02,up),h).add(V(x*(.008+.07*off),0,.03*off)),{fingers:V(-x*.75,-.05,.55),thumb:V(0,1,-.35),elbow:V(x*.9,-.7,-.45),close:.9-.55*off});
    }
    r.tool(0,at(0,h),line,X);
  }],
  // On a crate, the net over his knees: the left hand holds the torn place, the right ties and draws tight.
  mend:['idle',4.4,66,(r,u)=>{
    seated(r,.40+.02*wave(u),[[.19,.095,.36],[.17,.095,.42]]);look(r,.20);
    const pull=ease(u,.62,.76)*(1-ease(u,.84,.98)),a=TAU*3*u*(1-pull);
    r.reach('L',V(.085,.725+.008*wave(u,2),.345),{fingers:V(-.70,-.05,.65),thumb:V(-.2,.9,.3),elbow:V(1,-.55,-.3),close:.75});
    const to=V(-.03+.030*Math.cos(a)*(1-pull)-.24*pull,.745+.028*Math.sin(a)*(1-pull)+.10*pull,.350-.03*pull);
    r.reach('R',to,{fingers:V(.65,-.10,.70),thumb:V(.1,.9,.35),elbow:V(-1,-.5,-.25),close:.8});
    r.tool(0,r.hold('R'),V(.85,.25-.4*pull,.45),Y);
  }],
};
/** The line he hauls, from his upper hand down over the rail into the water. */
const top=[0,1.07,.31],line=V(0,-1.50,.32).normalize();
const at=(s,o)=>o.set(...top).addScaledVector(line,s);
export const LINE={top,way:line,length:1.62};
/** Women of the town never do these: their table needs no rows for them. */
export const MENS=new Set(['row','helm','helmSit','haul','mend','swim','float']);

// ---- the things ----
const oak=[.33,.21,.115],ash=[.46,.33,.19],wicker=[.40,.28,.14],flax=[.40,.33,.22],hemp=[.36,.29,.19];
const crate=(k,t)=>{for(let i=0;i<4;i++)k.box(.115,.016,.36,ash,[-.18+.12*i,t-.008,-.07]);for(const s of [-1,1]){for(let i=0;i<4;i++)k.box(.50,.085,.014,oak,[0,.05+i*.108,-.07+s*.178]);for(let i=0;i<4;i++)k.box(.014,.085,.34,oak,[s*.243,.05+i*.108,-.07]);for(const z of [-1,1])k.box(.03,t-.02,.03,ash,[s*.225,t/2,-.07+z*.155])}};
const oar=k=>{const {inside:a,outside:b}=OAR,L=a+b;k.rod([0,-.09,0],[0,.10,0],.017,ash,7,.019);k.rod([0,.10,0],[0,L-.62,0],.021,ash,8,.019);k.rod([0,L-.64,0],[0,L-.30,0],.019,ash,6,.010);k.box(.150,.56,.018,oak,[0,L-.27,0]);k.cord([[.02,a-.05,0],[.0,a,.026],[-.024,a+.02,0],[0,a,-.026],[.02,a-.05,0]],.007,[.20,.11,.05],10,4)};
export const boatProps={
  // name: [bone or tool, metres it is seen from, build]
  oarR:[0,320,oar],oarL:[1,320,oar],
  // His bench across the boat, the two pins and a board for his feet.
  thwart:[2,200,k=>{k.box(2.06,.04,.25,oak,[0,BENCH-.022,-.06]);for(const s of [-1,1]){k.box(.05,.42,.20,oak,[s*.62,.215,-.06]);k.rod([s*OAR.pin[0],.39,OAR.pin[2]+.03],[s*OAR.pin[0],.575,OAR.pin[2]+.03],.015,ash,6)}k.box(.62,.16,.03,oak,[0,.10,.735],[-.45,0,0])}],
  tiller:[0,140,k=>{const L=Math.hypot(...TILLER);k.rod([0,-.12,0],[0,L+.03,0],.015,ash,7,.021)}],
  // A fish crate turned over.
  crate:[2,120,k=>crate(k,BENCH-.004)],crateTall:[2,120,k=>crate(k,SEAT.sit-.006)],
  // The line with its bight in the water, and what is already aboard.
  handline:[0,90,k=>{k.cord([[0,-.03,0],[0,.4,.002],[0,LINE.length,0]],.0075,hemp,6,5)}],
  coil:[2,60,k=>{k.cord([[...top],[.10,.80,.28],[.20,.42,.25],[.26,.06,.24],[.30,.018,.20]],.0075,hemp,14,5);for(let i=0;i<5;i++){const r=.125+.017*(i%3),pts=[];for(let j=0;j<=12;j++){const a=TAU*j/12+i;pts.push([.30+r*Math.cos(a),.010+.014*i,.10+r*Math.sin(a)])}k.cord(pts,.0075,hemp,20,4)}}],
  // Meshes over the knees and down before his feet, a rope with corks along the edge.
  lapnet:[2,60,k=>{
    const n=13,m=15,P=(i,j)=>{const a=i/(n-1)*2-1,s=j/(m-1),x=a*(.24+.20*s)+.02*Math.sin(j*1.7+i),knee=Math.exp(-(((Math.abs(a)-.62)/.40)**2));
      const z=s<.42?mix(.13,.47,s/.42):mix(.47,.62+.05*Math.cos(3*a),Math.min(1,(s-.42)/.20)),y=s<.42?.615+.030*knee+.02*s:Math.max(.014,.635+.030*knee-(s-.42)*1.35);return [x,s<.42?y+.055*Math.exp(-((a*2.4)**2))*Math.exp(-(((s-.24)/.16)**2)):y,z+(y<.02?(s-.42-.46)*.9:0)]};
    for(let i=0;i<n;i++)k.cord(Array.from({length:m},(_,j)=>{const p=P(Math.min(n-1,Math.max(0,i+(j&1?.5:0))),j);return p}),.0030,flax,m-1,3);
    for(let j=0;j<m;j++)k.cord(Array.from({length:n},(_,i)=>P(i,j)),.0030,flax,n-1,3);
    k.cord(Array.from({length:n},(_,i)=>P(i,m-1)),.0075,hemp,n-1,4);for(let i=1;i<n;i+=2){const p=P(i,m-1);k.ball(.022,[.47,.32,.17],[p[0],p[1]+.012,p[2]],[1,.7,1],[],1)}
  }],
  needle:[0,14,k=>{k.box(.016,.17,.004,ash,[0,.03,0]);k.rod([0,.11,0],[0,.14,0],.006,ash,5,.001)}],
  basket:[2,90,k=>{k.turn([[.001,.0],[.15,.0],[.19,.10],[.205,.20],[.195,.205],[.17,.10],[.001,.06]],wicker,[.52,0,.12],[],14);for(let i=0;i<9;i++)k.ball(.045,[.50,.53,.55],[.52+.10*Math.cos(i*2.4),.10+.012*i,.12+.10*Math.sin(i*2.4)],[2.0,.35,.62],[0,i*1.3,0],1)}],
};
