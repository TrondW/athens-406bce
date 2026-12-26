// The joints between his joints. A skin that hangs on two bones only grows thin where they bend and wrings where they
// turn, as wet cloth does. So his body (hero-skin.js) has bones more: at shoulder, elbow, wrist, hip, knee, ankle, ball
// of the foot and at every joint of the fingers one that goes half the way of the next, in the upper arm two that take
// up its turn bit by bit, and in the forearm two that turn with the hand. How a hand closes round a thing is
// not said here but in living/hands.js.
//
//   const between=helpers(ctx, list) → {bones: Map name → Bone, inverse(name) → Matrix4, follow()}
// list: `helpers` of generated/people/hero-body.bin, written by pipeline/build_hero_body.py:
//   {name, kind, parent, at?, to?, part?}   parent, at, to: names of the skeleton without Bip01_
//   half    hangs on `parent` at the place of `at` and turns half as far as `at` does; finger: the same for a finger.
//           A knee or an elbow is a hinge: half of its own angle, 0 to 155 degrees, not half of the shortest way round
//   swing   the same for the shoulder, without the turn of the arm about itself
//   up      hangs on the upper arm and gives back its turn about itself but for `part` of it
//   turn    hangs on the forearm and has `part` of the turn of the hand
//   wrist   half the bend of the hand, on a forearm that has all of its turn
// A turn about itself goes on from where it was and never springs from +180 to -180 degrees. And no helper moves more
// in a picture than the joint it helps, and SLACK more: a limb that is thrown about does not make the skin jump.
//
// follow() is called by pose.write(), after everybody has said what they want of him, so the fingers are those of this picture.
import * as T from 'three';

const X=new T.Quaternion(),Y=new T.Quaternion(),Z=new T.Quaternion(),one=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3(),PI2=2*Math.PI,SLACK=.07,HINGE=2.7;
/** The turn of q about axis, -π to π. */
const turnOf=(q,axis)=>{let a=2*Math.atan2(q.x*axis.x+q.y*axis.y+q.z*axis.z,q.w);if(a>Math.PI)a-=PI2;else if(a<-Math.PI)a+=PI2;return a};
/** The same, going on from the turn it had; past 250 degrees it gives in. */
const onward=(o,a)=>{a+=PI2*Math.round((o.a-a)/PI2);if(Math.abs(a)>4.4)a-=PI2*Math.round(a/PI2);return o.a=a};
/** The hinge angle of a knee or an elbow, bent from how it lies at rest: q from its parent, axis there too. */
export const hingeOf=(q,axis)=>{const a=turnOf(q,axis);return a<-.9?a+PI2:a};

export function helpers(ctx,list){
  const {pose}=ctx,bones=new Map(),inverses=new Map(),moves=[],long=[],hinges={},joint=n=>pose.list[pose.at[n]];
  const digit=n=>{const m=/([LR])_Finger(\d)(\d?)/.exec(n);return pose.fingers.find(f=>f.side===m[1]&&f.n===+m[2]&&f.joint===(m[3]?+m[3]:0))};
  // The axis of each elbow and knee, as its parent sees it.
  for(const s of ['L','R'])for(const [up,at,end] of [['UpperArm','Forearm','Hand'],['Thigh','Calf','Foot']]){
    const a=joint(s+'_'+up),b=joint(s+'_'+at),c=joint(s+'_'+end),axis=at==='Calf'?new T.Vector3(1,0,0):b.P0.clone().sub(a.P0).cross(v.copy(c.P0).sub(b.P0)).normalize();
    hinges[s+'_'+at]=axis.applyQuaternion(X.copy(a.Q0).invert()).clone();
  }
  /** b goes to q, as far as its own joint (now) lets it. */
  const go=(o,now,want)=>{
    const {b,was,last}=o;if(o.fresh){o.fresh=false;b.quaternion.copy(want)}
    else{const far=last.angleTo(want),may=was.angleTo(now)+SLACK;b.quaternion.copy(last);if(far>may)b.quaternion.slerp(want,may/far);else b.quaternion.copy(want)}
    was.copy(now);last.copy(b.quaternion);
  };
  for(const h of list){
    const on=ctx.bone(h.parent),b=new T.Bone(),part=h.part??.5;b.name=h.name;
    const f=h.kind==='finger'?digit(h.at):null,to=h.to?joint(h.to):null,at=f?null:h.at?joint(h.at):null,place=f?f.o.position:at?at.p0??at.p:null;
    if(place)b.position.copy(place);
    on.add(b);bones.set(h.name,b);inverses.set(h.name,(place?new T.Matrix4().makeTranslation(-place.x,-place.y,-place.z):new T.Matrix4()).multiply(ctx.inverse(on)));
    const q=new T.Quaternion(),o={b,fresh:true,a:0,was:new T.Quaternion(),last:new T.Quaternion()};
    if(h.kind==='finger')moves.push(()=>{q.copy(f.q).multiply(X.copy(f.q0).invert()).slerp(one,.5);b.quaternion.copy(q)});
    else if(h.kind==='half'){
      const axis=hinges[h.at],hip=h.at.endsWith('Thigh');
      moves.push(()=>{
        q.copy(at.q).multiply(X.copy(at.q0).invert());if(hip)b.position.copy(at.p);
        if(axis){const a=hingeOf(q,axis);X.setFromAxisAngle(axis,-a).multiply(q).slerp(one,.5);if(X.w<0)X.set(-X.x,-X.y,-X.z,-X.w);q.setFromAxisAngle(axis,Math.min(HINGE,a)/2).multiply(X)}else q.slerp(one,.5);
        go(o,at.q,q);
      });
    }
    else if(h.kind==='up'){const arm=joint(h.parent),axis=to.p0.clone().normalize();moves.push(()=>{X.copy(arm.q0).invert().multiply(arm.q);q.setFromAxisAngle(axis,-(1-part)*onward(o,turnOf(X,axis)));go(o,arm.q,q)})}
    else if(h.kind==='swing'){
      // Half of the shortest way of the arm from where it lies at rest.
      const from=joint(h.at.replace('UpperArm','Forearm')).p0.clone().normalize().applyQuaternion(at.q0);
      moves.push(()=>{w.copy(from).applyQuaternion(X.copy(at.q).multiply(Y.copy(at.q0).invert()));q.setFromUnitVectors(from,w).slerp(one,.5);go(o,at.q,q)});
    }
    else if(h.kind==='wrist'){const axis=at.p0.clone().normalize();moves.push(()=>{X.copy(at.q).multiply(Y.copy(at.q0).invert());const a=onward(o,turnOf(X,axis));q.setFromAxisAngle(axis,a);if(q.dot(X)<0)X.set(-X.x,-X.y,-X.z,-X.w);q.slerp(X,.5);go(o,at.q,q)})}
    else if(h.kind==='turn'){
      const side=h.parent[0],hand=joint(h.to),axis=hand.p0.clone().normalize();let l=long.find(l=>l.side===side);
      if(!l)long.push(l={side,fore:pose.at[h.parent],hand:pose.at[h.to],axis:hand.P0.clone().sub(joint(h.parent).P0).normalize(),bones:[]});l.bones.push(b);
      moves.push(()=>{X.copy(hand.q).multiply(Y.copy(hand.q0).invert());q.setFromAxisAngle(axis,part*onward(o,turnOf(X,axis)));go(o,hand.q,q)});
    }else throw Error('hero-hands: '+h.kind);
  }
  pose.long=long;
  return {bones,hinges,inverse:n=>inverses.get(n),follow(){for(const m of moves)m()}};
}

/**
 * How the flesh lies at shoulder, elbow and knee (pipeline/hero_flesh.py): for each a few poses were worked out, and what
 * the bones do not carry of them was kept as shapes. Here they are mixed by how the joint stands now, into the points and
 * slopes of the mesh itself, so shadow, tests and tools see the same skin.
 *   H: hero-body.bin   g: the geometry   hinges: from helpers()   base(): {p, n}, the skin at rest as it is now
 * → {move(most)}: most: only points below it are drawn. Returns whether anything has changed.
 */
export function flesh(pose,H,g,hinges,base){
  const {fleshAt:at,fleshP:P,fleshN:N}=H.a,scale=H.fleshScale/32767,joint=n=>pose.list[pose.at[n]],pos=g.attributes.position,nor=g.attributes.normal;let begin=0,known=0;
  const parts=H.flesh.map(f=>{
    const o={...f,first:begin,now:new Float32Array(f.shapes),was:new Float32Array(f.shapes).fill(9),near:new Float32Array(f.shapes+1),j:joint(f.joint)};begin+=f.points*f.shapes*3;
    if(f.ways){o.ways=f.ways.map(w=>new T.Vector3(...w));o.end=joint(f.joint.replace('UpperArm','Forearm'));o.root=joint(f.joint.replace('UpperArm','Clavicle'))}else o.axis=hinges[f.joint];
    return o;
  });
  const all=[...new Set(at)].sort((a,b)=>a-b),weigh=o=>{
    const {now,near}=o;
    if(o.ways){
      // Which way the arm points, seen from the collarbone.
      v.copy(o.end.P).sub(o.j.P).normalize().applyQuaternion(X.copy(o.root.Q).multiply(Y.copy(o.root.Q0).invert()).invert());let sum=0;
      for(let k=0;k<near.length;k++){const a=Math.acos(clamp(v.dot(o.ways[k]),-1,1))/.62;sum+=near[k]=Math.exp(-a*a)}
      for(let k=0;k<now.length;k++){let s=0;for(let i=0;i<near.length;i++)s+=near[i]*o.mix[i][k+1];s/=sum;now[k]=Math.abs(s)<.012?0:clamp(s,-.15,1.1)}
    }else{
      const a=Math.max(0,hingeOf(X.copy(o.j.q).multiply(Y.copy(o.j.q0).invert()),o.axis));
      for(let k=0;k<now.length;k++){const lo=k?o.bends[k-1]:0,mid=o.bends[k],hi=o.bends[k+1];now[k]=a<=mid?Math.max(0,(a-lo)/(mid-lo)):hi?Math.max(0,1-(a-mid)/(hi-mid)):1}
    }
  };
  let last=0;
  return {parts,move(most,anew=false){
    let changed=anew||most>last;for(const o of parts){weigh(o);for(let k=0;k<o.shapes;k++)if(Math.abs(o.now[k]-o.was[k])>.003)changed=true}
    if(!changed)return false;last=most;known++;
    const p=pos.array,n=nor.array,{p:p0,n:n0}=base();for(const i of all){if(i>=most)break;const c=3*i;p[c]=p0[c];p[c+1]=p0[c+1];p[c+2]=p0[c+2];n[c]=n0[c];n[c+1]=n0[c+1];n[c+2]=n0[c+2]}
    for(const o of parts){
      o.was.set(o.now);
      for(let k=0;k<o.shapes;k++){const s=o.now[k];if(!s)continue;const a=s*scale,b=s*2/127;let c=o.first+k*o.points*3;
        for(let m=o.at,e=o.at+o.points;m<e;m++,c+=3){const i=at[m];if(i>=most)break;const d=3*i;p[d]+=P[c]*a;p[d+1]+=P[c+1]*a;p[d+2]+=P[c+2]*a;n[d]+=N[c]*b;n[d+1]+=N[c+1]*b;n[d+2]+=N[c+2]*b}}
    }
    pos.clearUpdateRanges();nor.clearUpdateRanges();pos.addUpdateRange(0,3*most);nor.addUpdateRange(0,3*most);pos.needsUpdate=nor.needsUpdate=true;return true;
  }};
}

const clamp=(x,a,b)=>x<a?a:x>b?b:x,ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const bent=j=>2*Math.acos(Math.min(1,Math.abs(j.q0.x*j.q.x+j.q0.y*j.q.y+j.q0.z*j.q.z+j.q0.w*j.q.w)));
/**
 * How hard each muscle works, 0 to 1, read off his pose: nobody has to tell him that he lifts. names: `muscles` of
 * hero-body.bin, out: numbers in the same order, one place later (the first is always 0). arms: how tight the two forearms are.
 */
export function muscles(pose,names,out,arms){
  const joint=n=>pose.list[pose.at[n]],now=names.map(()=>0),was={},sides=['L','R'].map(s=>({s,up:joint(s+'_UpperArm'),el:joint(s+'_Forearm'),hand:joint(s+'_Hand'),hip:joint(s+'_Thigh'),knee:joint(s+'_Calf'),foot:joint(s+'_Foot'),toe:joint(s+'_Toe0'),shut:pose.fingers.filter(f=>f.side===s&&f.n===2&&f.joint<2)}));
  const at=Object.fromEntries(names.map((n,i)=>[n,i])),want=new Float32Array(names.length);
  for(const o of sides){o.lift=o.foot.P0.y-o.toe.P0.y;was[o.s]={el:0,knee:0}}
  let known=false;
  return function(dt,speed=0){
    const low=Math.min(sides[0].toe.P.y,sides[1].toe.P.y),run=ramp(speed,1.5,5.5);
    for(let k=0;k<2;k++){
      const o=sides[k],S=o.s+'_',w=was[o.s],e=bent(o.el),n=bent(o.knee),de=dt>0&&known?(e-w.el)/dt:0,dn=dt>0&&known?(n-w.knee)/dt:0;w.el=e;w.knee=n;
      let fist=0;for(const f of o.shut)fist+=bent(f)/2;fist=ramp(fist,.55,1.25);
      const busy=pose[o.s+'hand']?.busy??0,held=fist*busy,out_=v.copy(o.el.P).sub(o.up.P).normalize(),raised=ramp(out_.y,-.80,.15),above=ramp(o.hand.P.y-o.up.P.y,-.05,.25)*busy;
      want[at[S+'biceps']]=.62*ramp(e,.7,2.0)+.40*held*ramp(e,.3,1.1)+.45*above+.18*ramp(de,1,7)+.75*held*(1-ramp(e,.3,1.1)); // a weight at a straight arm pulls on all of it
      want[at[S+'triceps']]=.12+.45*ramp(-de,1,7)+.45*busy*(1-ramp(e,.25,.9))+.2*run;
      want[at[S+'deltoid']]=.9*raised+.85*held*(1-raised);
      want[at[S+'grasp']]=.10*fist+1.05*held+.3*above;
      want[at[S+'lift']]=.06+.95*held+.30*ramp(bent(o.hand),.35,1.0)+.15*run;
      // What of his weight stands on this leg.
      const load=ramp(low+.05-o.toe.P.y,-.02,.045),heel=o.foot.P.y-o.toe.P.y-o.lift;
      want[at[S+'thigh']]=load*(.25+.75*ramp(n,.12,.95)+.25*run)+.35*ramp(-dn,1.5,8);
      want[at[S+'ham']]=(1-load)*.7*ramp(n,.5,1.5)+.3*load*run;
      want[at[S+'calf']]=load*(.22+.85*ramp(heel,.01,.085)+.25*run);
      want[at[S+'shin']]=(1-load)*.45+.35*load*(1-ramp(heel,-.02,.03));
    }
    known=true;const e=dt>0?1-Math.exp(-14*dt):1;
    for(let i=0;i<names.length;i++){now[i]+=(clamp(want[i],0,1)-now[i])*e;out[i+1]=now[i]}
    arms.x=Math.max(now[at.L_grasp],now[at.L_lift]);arms.y=Math.max(now[at.R_grasp],now[at.R_lift]);
  };
}
