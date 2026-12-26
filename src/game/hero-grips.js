// What Lykos carries lies in his hands, not beside them. Everybody else says what he carries and where his arms are
// (hero.js, hero-carry.js); here the last centimetres are settled: how the thing hangs in the hand, how each finger lies on
// it, and where two palms rest on a pot. The numbers in FIT are worked out by pipeline/fit_hero_grips.mjs, his own skin
// against the very thing (living/film-loads.js); nothing here is guessed twice.
//
//   const {settle,hang}=grips(pose, root)   settle(): once a picture, after the arms, before the fingers move (skin.follow);
//                                           hang(): last of all (pose.write)
//
// LOADS  kind 'hang': on a handle in the right hand. line: the handle's own direction where it is held, towards the thumb;
//        down: which way it hangs; from: the middle of the place where it is held; r: half its thickness; stiff: it does not
//        swing about the handle but keeps its place in the fist
//        kind 'both': two palms on the belly. at: [radius, height, how far the belly there looks down]; fall: how much the fingers point down
//        kind 'rod': a shaft for pose.clasp(side, r). Any other thickness is mixed from the two beside it
// The water jar's two handles and the cord of the wood are hero-gear.js's.
import {Quaternion,Vector3} from 'three';
import {bend,mix} from '../living/hands.js';

// From the bones of the palm to a shaft that lies on its flesh, metres; pose.hold() takes 28 mm to the middle of any shaft.
export const SEAT=.0207;
const shaft=r=>({kind:'rod',r,line:[0,1,0],down:[1,0,0],from:[0,0,0],draw:k=>k.rod([0,-.3,0],[0,.3,0],r,null,60)});
export const LOADS={
  bucket:{kind:'hang',r:.0075,line:[0,0,1],down:[0,-1,0],from:[0,0,0]},
  basket:{kind:'hang',r:.0075,line:[0,0,1],down:[0,-1,0],from:[0,0,0]},
  olives:{kind:'hang',r:.0075,line:[0,0,1],down:[0,-1,0],from:[0,0,0]},
  wood:{kind:'hang',r:.007,line:[0,0,1],down:[0,-1,0],from:[0,0,0]},
  jug:{kind:'hang',r:.0085,line:[0,1,.06],down:[0,0,1],from:[0,-.040,-.0385],stiff:true,tilt:.0},
  billet:{kind:'hang',r:.021,line:[.026,1,.017],down:[1,0,0],from:[.0045,-.045,.003],stiff:true,tilt:.16},
  leeks:{kind:'hang',r:.036,line:[0,1,0],down:[1,0,0],from:[0,-.03,0],stiff:true,tilt:.16},
  coals:{kind:'both',at:[.1045,-.034,.42]},
  lump:{kind:'both',at:[.098,-.022,.28]},
  oil:{kind:'both',at:[.1235,-.082,.36]},
  pot:{kind:'both',at:[.1045,-.077,.22]},
  rod5:shaft(.005),rod8:shaft(.008),rod11:shaft(.0115),rod15:shaft(.015),rod20:shaft(.020),
};
// <fit>
export const FIT={
"bucket":{"R":{"shape":[1.9,46.4,86.3,51.4,-0.1,74.7,80.6,46.5,-3,63.2,75.7,42.1,-6.8,41.9,68.7,40.2,22.3,35.2,14.3,8.2,20.8],"at":[-0.02343,-0.07373,0.02681],"turn":[-0.06603,-0.01159,-0.33798,0.93876]}},
"basket":{"R":{"shape":[1.9,43.3,85.6,51.4,-0.1,73.1,79.8,48.1,-3,60.2,76.4,40.6,-6.6,38.5,67.8,39.1,25.6,42.6,36.2,22.9,9.9],"at":[-0.02442,-0.07577,0.02731],"turn":[-0.06251,-0.01286,-0.33794,0.939]}},
"olives":{"R":{"shape":[1.9,47.8,86.2,51.1,0,75.8,80.1,44.3,-2.9,67,73.5,41.8,-6.8,41.5,69.1,41.1,24.5,43.5,38.3,22.9,8.1],"at":[-0.02248,-0.07261,0.02651],"turn":[-0.06251,-0.01286,-0.33794,0.939]}},
"wood":{"R":{"shape":[1.9,55.8,87.1,46.3,0,79.6,79.1,46.3,-3,74.6,71,41,-6.7,64.4,69.6,39.8,30.1,32.9,11.6,6.3,19.9],"at":[-0.02208,-0.07136,0.02622],"turn":[-0.06074,-0.0135,-0.33791,0.93912]}},
"jug":{"R":{"shape":[-1.2,15.1,78.4,47.7,0.1,69.4,81.1,48.9,-3.2,46.8,83.5,50.1,-6.4,54.8,67.3,39.1,6.1,49.4,40.9,28.5,4.6],"at":[-0.04969,-0.10182,0.07059],"turn":[0.62817,-0.25077,-0.22689,0.70074]}},
"billet":{"R":{"shape":[2.9,32.7,59.1,34.9,0.3,51.4,59.8,32.8,-3.6,56.8,50.1,24,-7.9,62.8,32.6,18.4,12.5,62,20.3,7,25.7],"at":[-0.0113,-0.08106,0.07318],"turn":[-0.31711,0.65127,0.62642,-0.28788]}},
"leeks":{"R":{"shape":[3.7,21.6,40.5,21.6,0,22.8,60.6,23.2,-3.7,32.1,37.9,20.1,-8.5,28.7,28.4,6.8,52.8,62,45.8,-6,3.8],"at":[-0.0008,-0.09396,0.05953],"turn":[-0.28834,0.67086,0.60678,-0.31403]}},
"coals":{"L":{"shape":[1.9,19.4,32.4,12.2,-1.5,15.8,39.3,12.6,-2.9,21.2,28.2,8.1,-7.1,17.1,30.6,3.8,51.4,28.4,33.2,11.4,19.1],"at":[-0.05217,-0.14035,0.01476],"turn":[0.54299,0.09158,0.41522,0.72413]},"R":{"shape":[2.3,18.6,32.8,12.2,-1.1,15,40,11.9,-2.5,13.6,41.1,9.1,-7.1,17.5,28.7,3.8,51.4,28.4,30.2,7.3,18.8],"at":[0.05146,-0.1414,0.01503],"turn":[0.54262,-0.09555,-0.41854,0.72198]}},
"lump":{"L":{"shape":[2.1,22.4,35.6,15.8,-0.1,28.3,28.7,14.6,-2,26,33.2,12,-7.3,46.1,1.9,0,30.8,15.4,14.1,14.6,20.5],"at":[-0.04626,-0.131,0.01909],"turn":[0.53192,0.12338,0.36027,0.75634]},"R":{"shape":[2.3,22,36.4,15.6,0,29,28.1,12.4,-2.4,26.4,33,11.4,-7.1,40,107.3,67,34.5,16.8,11.9,14,20.4],"at":[0.04627,-0.131,0.01906],"turn":[0.53321,-0.12359,-0.35985,0.75559]}},
"oil":{"L":{"shape":[3.3,25.3,4.5,5.1,-0.1,26,12.4,7.5,-2.9,17.9,24.6,10.6,-6.9,15.2,23.9,6.4,44.1,5.2,44.6,-6,21.4],"at":[-0.08742,-0.148,0.05844],"turn":[0.53735,0.11284,0.39854,0.73463]},"R":{"shape":[3.3,25.3,4.5,3.6,0.3,26,12.8,7.5,-2.9,16.8,27.4,9.1,-6.9,15.2,23.9,6.4,40,4.4,42.8,-6,20.6],"at":[0.08742,-0.148,0.05844],"turn":[0.53735,-0.11283,-0.39854,0.73463]}},
"pot":{"L":{"shape":[2.7,14.5,34.8,13.5,-0.9,11.8,47.3,11.1,-2,16,45.9,6.2,-5.6,26,36,2.6,46.4,12.3,60,-6,24],"at":[-0.07295,-0.12608,0.0743],"turn":[0.5247,0.14942,0.34728,0.76273]},"R":{"shape":[3.1,19.8,27,13.3,-0.6,18.2,37.2,11.1,-3.1,34.6,11.6,5.3,-7.1,38.1,99.3,65.3,58,0,16.9,56.5,24.3],"at":[0.07392,-0.12447,0.07389],"turn":[0.52571,-0.14422,-0.34255,0.76517]}},
"rod5":{"L":{"shape":[1.9,50.4,94.9,57,-0.1,70.9,93.8,56.4,-3,74.4,80,48.5,-7,80,73.7,42.8,18.5,14,56.6,5,33],"at":[0.02897,-0.0771,0.02795],"turn":[0.61831,-0.29068,-0.3137,0.65939]},"R":{"shape":[1.9,49.3,95.5,57.4,-0.1,70.9,93.8,56.4,-3,74.4,80,48.5,-6.9,80.2,74.1,43.1,18.1,13.3,57.6,6.7,28.9],"at":[-0.02897,-0.0771,0.02795],"turn":[-0.3137,0.65939,0.61831,-0.29068]}},
"rod8":{"L":{"shape":[1.9,40,90.7,52.4,-0.1,66.8,87.3,51.9,-2.9,70.7,73.9,44.3,-7,73.9,67,38.5,25.3,33.1,9.8,10.6,27.4],"at":[0.02843,-0.07754,0.02799],"turn":[0.61831,-0.29068,-0.3137,0.65939]},"R":{"shape":[1.9,40,90.4,52.1,0,67.4,86.7,52.2,-2.9,70.7,73.9,44.3,-7,74.1,67,38.7,24.1,32.6,6,10.3,25.5],"at":[-0.02843,-0.07754,0.02799],"turn":[-0.3137,0.65939,0.61831,-0.29068]}},
"rod11":{"L":{"shape":[1.9,35.7,80.5,47.1,-0.1,61.1,77.1,46.2,-2.9,65.5,64.3,37.7,-6.8,65.1,57.4,32.4,3.9,48.9,25.9,53.4,57.9],"at":[0.02573,-0.07976,0.02822],"turn":[0.61831,-0.29068,-0.3137,0.65939]},"R":{"shape":[1.9,35.8,79.9,47.3,-0.1,61.1,77.1,46.2,-2.9,65.5,64.3,37.7,-6.8,65.9,56.6,32.1,3.7,48.3,24.8,53.3,57.1],"at":[-0.02573,-0.07976,0.02822],"turn":[-0.3137,0.65939,0.61831,-0.29068]}},
"rod15":{"L":{"shape":[2.3,32.2,72,42.6,-0.1,56.1,69.5,41.2,-3.2,58,59.6,34.3,-7.3,60.9,47.3,27.9,2,50,25.7,6.3,25.1],"at":[0.02303,-0.08197,0.02846],"turn":[0.61831,-0.29068,-0.3137,0.65939]},"R":{"shape":[2.3,32.4,71.5,42.8,-0.1,56.1,69.5,40.8,-3.2,58,59.6,34.3,-7.3,60.9,47.6,27.2,9.5,52,19,15,22.3],"at":[-0.02303,-0.08197,0.02846],"turn":[-0.3137,0.65939,0.61831,-0.29068]}},
"rod20":{"L":{"shape":[2.8,28.5,61.9,37.2,-0.1,50.4,60.3,36.1,-3.2,47.1,59.6,27.6,-7.8,51.7,43.1,24,10.3,62,22.8,17.8,19.6],"at":[0.01917,-0.08514,0.02879],"turn":[0.61831,-0.29068,-0.3137,0.65939]},"R":{"shape":[2.8,27.9,62.5,37.4,-0.1,48.9,61.9,36.4,-3.2,47.1,59.6,27.6,-7.8,51.3,44.3,22.9,10.4,60.9,26.3,14.4,21.5],"at":[-0.01917,-0.08514,0.02879],"turn":[-0.3137,0.65939,0.61831,-0.29068]}}
};
// </fit>

const D=new Vector3(0,-1,0),a=new Vector3(),b=new Vector3(),c=new Vector3(),g=new Vector3(),h=new Vector3(),q=new Quaternion(),r=new Quaternion(),t=new Quaternion(),u=new Quaternion(),SIDES=[['L',1],['R',-1]];
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export function grips(pose,root){
  const fit={};for(const [id,sides] of Object.entries(FIT)){fit[id]={};for(const [side,f] of Object.entries(sides))fit[id][side]={shape:Float32Array.from(f.shape),at:new Vector3(...f.at),turn:new Quaternion(...f.turn)}}
  const fitted={L:0,R:0},round={L:0,R:0},shut=(side,shape)=>{const h=pose[side+'hand'];h.want.set(shape);h.asked=true;fitted[side]=2};
  // pose.clasp(side, r) finds here what his own skin needs round a shaft r thick, instead of the townspeople's guess.
  const rods=Object.entries(LOADS).filter(([id,l])=>l.kind==='rod'&&fit[id]).sort((x,y)=>x[1].r-y[1].r);
  if(rods.length)for(const s of ['L','R']){
    const made=new Map();pose[s+'hand'].fits=new Proxy({},{set:()=>true,get:(_,key)=>{
      if(typeof key!=='string'||!(+key>0))return undefined;if(made.has(key)){fitted[s]=2;round[s]=+key;return made.get(key)}
      const x=+key;let i=1;while(i<rods.length-1&&x>rods[i][1].r)i++;const [A,B]=[rods[i-1],rods[i]],k=(x-A[1].r)/(B[1].r-A[1].r);if(k<-.8||k>1.9)return undefined;
      const shape=mix(fit[A[0]][s].shape,fit[B[0]][s].shape,Math.min(1.15,Math.max(0,k)));made.set(key,shape);fitted[s]=2;round[s]=x;return shape;
    }});
  }
  const line={},from={},down={};for(const [id,l] of Object.entries(LOADS))if(l.kind==='hang'){line[id]=new Vector3(...l.line).normalize();from[id]=new Vector3(...l.from);down[id]=new Vector3(...l.down)}
  const joint=n=>pose.list[pose.at[n]],palm=Object.fromEntries(['L','R'].map(s=>[s,joint(s+'_Hand')])),breast=joint('Spine2'),hip=joint('Pelvis');
  let held=null;
  const find=()=>{if(held?.parent!==root){held=null;for(const m of root.children)if(m.name==='hero-held'){held=m;break}}return held?.userData.load};
  // Bent fingers draw together towards the ball of the thumb; seen from the front a fist is one block, not four rods. The
  // joints of hands.js bend each finger straight down, so that is added here (DRAW, degrees), and a hand that hangs has its fingers side by side (LEAN), unless a shape was fitted to a thing.
  const DRAW=[0,-2,4.5,14,23],LEAN=[0,-6,-1,4,10],near=['L','R'].map(s=>{const o=pose[s+'hand'];return {s,o,k:0,axis:o.palm.clone().cross(o.across).normalize().applyQuaternion(palm[s].Q0.clone().invert()),side:o.along.clone().cross(o.across).normalize().applyQuaternion(palm[s].Q0.clone().invert()),all:o.own.map(f=>({f,root:!f.joint,base:new Quaternion(),out:new Quaternion(9)}))}}),W=new Float64Array(60),X=new Float64Array(60);
  function gather(){
    for(const n of near){
      if(fitted[n.s]>0)fitted[n.s]--;n.k+=((fitted[n.s]?0:1)-n.k)*.2;
      // hero-pose.js never lets fingers be quite still. Those that hold a thing are: they lie as they were fitted.
      const still=(1-n.k)*n.o.busy;if(still>.01)bend(n.o.model,n.o.now,W,X);
      for(const e of n.all){
        if(e.f.q.equals(e.out))e.f.q.copy(e.base);else e.base.copy(e.f.q);
        if(still>.01){const o=12*e.f.n+4*e.f.joint;if(e.f.up)q.set(W[o-4],W[o-3],W[o-2],W[o-1]).multiply(e.f.up.Q0);else q.copy(palm[n.s].Q0);e.f.q.slerp(r.copy(q).invert().multiply(u.set(W[o],W[o+1],W[o+2],W[o+3]).multiply(e.f.Q0)),still)}
        if(!e.f.n||!e.root){e.out.copy(e.f.q);continue}
        const bent=smooth(n.o.now[4*e.f.n-3],22,72);e.f.q.premultiply(r.setFromAxisAngle(n.side,LEAN[e.f.n]*Math.PI/180*(1-bent)*(1-n.o.busy)*n.k)).premultiply(r.setFromAxisAngle(n.axis,DRAW[e.f.n]*Math.PI/180*bent*n.k));e.out.copy(e.f.q);
      }
    }
  }
  /** Last of all, just before the bones are written: a thing with a handle goes where the hand is now. */
  function hang(){
    gather();
    // A thick shaft needs room in the palm: the hand goes back from it.
    for(const [side,s] of SIDES){const off=round[side]+SEAT-.028;round[side]=0;if(off<5e-4)continue;const p=palm[side];t.copy(p.Q);g.copy(pose[side+'hand'].palm).applyQuaternion(u.copy(p.Q).multiply(r.copy(p.Q0).invert())).multiplyScalar(-off*pose[side+'hand'].busy).add(p.P);h.copy(joint(side+'_Forearm').P).sub(joint(side+'_UpperArm').P).lerp(a.copy(joint(side+'_Forearm').P).sub(p.P),.5);pose.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',g,h);pose.setQ(side+'_Hand',t)}
    const id=find(),l=LOADS[id],m=fit[id]?.R;if(l?.kind!=='hang'||!m)return;
    const p=palm.R;t.copy(p.Q).multiply(u.copy(p.Q0).invert());held.quaternion.copy(t).multiply(m.turn);held.position.copy(m.at).applyQuaternion(t).add(p.P);if(l.stiff)return;
    // It hangs from the fingers: turned about its handle until its weight is under it.
    a.copy(line[id]).applyQuaternion(held.quaternion);b.copy(down[id]).applyQuaternion(held.quaternion);c.copy(D).addScaledVector(a,-D.dot(a));if(c.lengthSq()<.02)return;c.normalize();b.addScaledVector(a,-b.dot(a)).normalize();
    g.copy(from[id]).applyQuaternion(held.quaternion).add(held.position);held.quaternion.premultiply(r.setFromAxisAngle(a,Math.atan2(h.copy(b).cross(c).dot(a),b.dot(c))));held.position.copy(g).sub(h.copy(from[id]).applyQuaternion(held.quaternion));
  }
  /** An arm that nobody needs hangs with the thumb forward and the palm to the thigh, not with the back of the hand to the front. */
  function loose(){
    for(const [side,s] of SIDES){
      const hand=pose[side+'hand'];if(hand.asked)continue;const F=joint(side+'_Forearm'),H=palm[side],w=(1-hand.busy)*smooth(-a.copy(H.P).sub(F.P).normalize().y,.78,.96);if(w<=0)continue;
      b.copy(hand.palm).applyQuaternion(q.copy(H.Q).multiply(r.copy(H.Q0).invert()));b.addScaledVector(a,-b.dot(a)).normalize();
      c.set(-s*.90,0,-.42).applyQuaternion(q.copy(hip.Q).multiply(r.copy(hip.Q0).invert()));c.addScaledVector(a,-c.dot(a)).normalize();
      const now=pose.wrist(side).turn,off=Math.atan2(h.copy(b).cross(c).dot(a),b.dot(c)),to=Math.min(1,Math.max(-1,now+Math.min(1.1,Math.max(-1.1,off))*w));pose.bend(side+'_Hand',a,to-now);
    }
  }
  /** After the arms are where others want them. */
  function settle(){
    loose();
    const id=find(),l=LOADS[id],f=fit[id];if(!l||!f)return;
    if(l.kind==='hang'){
      if(id==='jug'){
        // By its upright handle a jug is carried before him, or it would pour.
        q.copy(hip.Q).multiply(r.copy(hip.Q0).invert());pose.reach('R',g.set(-.255,.075,.265).applyQuaternion(q).add(hip.P),{elbow:h.set(-.25,-.9,-.35).applyQuaternion(q),fingers:a.set(.10,.10,1).applyQuaternion(q),thumb:b.set(.02,1,-.10).applyQuaternion(q)});
      }
      shut('R',f.R.shape);return;
    }
    let near=0;
    for(const [side] of SIDES){const m=f[side];t.copy(held.quaternion).multiply(u.copy(m.turn).invert());g.copy(m.at).applyQuaternion(t).negate().add(held.position);near=Math.max(near,g.distanceTo(palm[side].P))}
    // Someone else has his hands just now: a gesture, or he is setting it down.
    const w=1-smooth(near,.10,.18);if(w<=0)return;
    for(const [side,s] of SIDES)lay(f,side,s,w);
  }
  /** A palm on the belly of the thing, as it was fitted; w: 0 it stays as it is. */
  function lay(f,side,s,w=1){
    const m=f[side],p=palm[side];t.copy(held.quaternion).multiply(u.copy(m.turn).invert());g.copy(m.at).applyQuaternion(t).negate().add(held.position);
    if(w<1){g.lerp(p.P,1-w);r.copy(p.Q);t.multiply(p.Q0).slerp(r,1-w)}else t.multiply(p.Q0);
    q.copy(breast.Q).multiply(r.copy(breast.Q0).invert());pose.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',g,h.set(s*.55,-.85,-.25).applyQuaternion(q));pose.setQ(side+'_Hand',t);pose.share(side);if(w>.5)shut(side,m.shape);
  }
  // hero-gear.js moves a thing that he holds a little and calls the palms back to it: pose.lay('L').
  pose.lay=side=>{const f=fit[find()];if(f?.[side])lay(f,side,side==='L'?1:-1)};
  return {settle,hang};
}
