// Lykos himself in the scenes in which he sits on the hill, on a bench or a chair, pours at the altar, works, or
// watches through a night. A townsman of the cast played him there, with another face, another hair and another tunic.
//
// The cast keeps its `lykos` (living/cast.js): it says where he is, which way he is turned, what he does and since
// when, and everybody who asks for him there (the lens, the others' eyes, the crowd that makes room) gets an answer as
// before. Only nobody draws him. The hero stands in his place and does what he does: his skeleton is the very one that
// the crowd's movements were made for, joint for joint, so they are read out of the crowd's table and put on him as
// they are. His face, his voice, his eyes, his clothes and what he carries stay his own (hero-acting.js, hero-cloth.js).
// Where he only stands there, he stands as he always does, with his own hands (hero-stand.js, hero-hands-talk.js).
//
//   hero.plays(cast)      from now on he does what the cast's `lykos` does; false: he has no body here, or is not seen
//                         (first person): then the townsman is drawn, as ever
//   hero.plays(null)      the scene is over: he is back where the walker is
//
// If the view goes into his eyes in the middle of a scene the townsman is drawn for as long as that lasts.
import {Euler,Matrix4,Quaternion,Vector3} from 'three';
import {FOOT,clamp,mix,smooth} from './hero-gait.js';
import {axes} from './hero-pose.js';
import {SHAPES,SIZE} from '../living/hands.js';

const {X,Y}=axes,V=()=>new Vector3(),Q=()=>new Quaternion(),ID='lykos';
/** For these he needs nobody's movements. */
const STANDS=/^(idle|talk|listen|stand|standR|standBag|breath)$/;
const SITS=/^sit/,GROUND=/^ground/;
/** Here he looks at what his hands do. */
const HANDS=/^(turnOver|draw|tip|pour|scoop|libate)$/;
/** How long one attitude takes to become another; sitting down; how far before the seat he stands when it begins (RISE.ahead in folk-clips.js). */
const TURN=.6,DOWN=1.75;
export const BEFORE=.27;
const JOINTS=['Pelvis','Spine','L_Thigh','L_Calf','L_Foot','L_Toe0','R_Thigh','R_Calf','R_Foot','R_Toe0','Spine1','Spine2','Neck','Head','L_Clavicle','L_UpperArm','L_Forearm','L_Hand','R_Clavicle','R_UpperArm','R_Forearm','R_Hand'];
const go=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10);

const v=V(),w=V(),goal=V(),pole=V(),foot=V(),q=Q(),q2=Q(),m4=new Matrix4(),SIDES=[['L',1],['R',-1]];

/** The crowd's table of movements, read for one body: the turn of every joint and the place of the hips, between two of its pictures. */
export class Clips{
  constructor(S,pose){
    this.S=S;this.data=S.texture.image.data;this.width=S.texture.image.width;
    this.joints=JOINTS.map(n=>({n,at:3*S.rig.index[n],i:pose.at[n],Q0:pose.Q0(n).clone()})).sort((a,b)=>a.i-b.i);this.hip0=pose.list[pose.at.Pelvis].P0.clone();
    const P=pose.list[pose.at.Pelvis];this.under=pose.list[P.parent].Q0.clone();
  }
  has(name){return !!this.S.clips[name]}
  seconds(name){return this.S.clips[name]?.seconds??0}
  /** The two pictures around a moment and how far it is from the first. */
  _row(name,t){const k=this.S.clips[name]??this.S.clips.idle,u=t/k.seconds,f=k.loop?(u-Math.floor(u))*k.frames:clamp(u,0,1)*k.frames,a=Math.min(Math.floor(f),k.frames);return [k.row+a,k.row+Math.min(a+1,k.frames),f-a]}
  _turn(row,at,out){const d=this.data,o=4*(row*this.width+at);m4.set(d[o],d[o+1],d[o+2],0,d[o+4],d[o+5],d[o+6],0,d[o+8],d[o+9],d[o+10],0,0,0,0,1);return out.setFromRotationMatrix(m4)}
  _point(row,at,p,out){const d=this.data,o=4*(row*this.width+at);return out.set(d[o]*p.x+d[o+1]*p.y+d[o+2]*p.z+d[o+3],d[o+4]*p.x+d[o+5]*p.y+d[o+6]*p.z+d[o+7],d[o+8]*p.x+d[o+9]*p.y+d[o+10]*p.z+d[o+11])}
  /** to: {q: the turns of the joints under their parents, hip, hands}. */
  read(name,t,to){
    const [a,b,u]=this._row(name,t),{S,joints}=this,all=this._all??=new Map();
    for(const j of joints){this._turn(a,j.at,q);if(u>0)q.slerp(this._turn(b,j.at,q2),u);let Qj=all.get(j.i);if(!Qj)all.set(j.i,Qj=Q());Qj.copy(q).multiply(j.Q0)}
    for(const j of joints){const up=to.pose.list[j.i].parent;to.q[j.i].copy(all.get(up)??this.under).invert().multiply(all.get(j.i)).normalize()}
    this._point(a,joints[0].at,this.hip0,to.hip);if(u>0)to.hip.lerp(this._point(b,joints[0].at,this.hip0,v),u);
    if(S.shapes)for(let s=0;s<2;s++){const o=SIZE*(2*a+s),o2=SIZE*(2*b+s);for(let i=0;i<SIZE;i++)to.hands[s][i]=mix(S.shapes[o+i],S.shapes[o2+i],u)}
    return to;
  }
}
const heldBy=pose=>({pose,q:pose.list.map(()=>Q()),hip:V(),hands:[new Float32Array(SIZE),new Float32Array(SIZE)]});

export class HeroScene{
  constructor(hero,cast,{works=false}={}){
    this.hero=hero;this.cast=cast;this.t=0;this.act=null;this.own=null;this.w=1;this.down=null;this.at=[NaN,0,NaN];this.staff=null;this.fresh=true;this.eye=V();this.eyed=false;
    const {pose}=hero.body;this.a=heldBy(pose);this.b=heldBy(pose);this.from=heldBy(pose);this.last=heldBy(pose);cast.played=ID;
    const gear=hero.body.part('gear');if(works&&gear?.carries?.()){gear.bag(false);this.bag=gear}
  }
  get entry(){return this.cast.people.get(ID)}
  /** Is there something to do? Not before the scene has put him somewhere, and not without the crowd's table. */
  get on(){return !!this.entry&&!!this.cast.folk?.sexes?.men}
  get clips(){return this._clips??=new Clips(this.cast.folk.sexes.men,this.hero.body.pose)}
  /** The townsman in his place is drawn, or he is not. */
  _double(shown){
    const p=this.entry?.p;this.cast.played=shown?null:ID;if(!p)return;
    // What he works with is the town's own: it goes with the movement, and so with his hands, which make the same one.
    p.shown=shown;p.only=shown||!p.own?.length?null:p.things.filter(t=>!p.look.things.includes(t));
  }
  /** The view is in his eyes: then the picture of the scene needs somebody else. */
  aside(){this._double(true);this.act=null;this.own=null;this.fresh=true}
  /** Where the cast has him. */
  _place(){const s=this.entry,p=s.p,x=p?.x??s.x,z=p?.z??s.z;return {x,z,y:p?.y??s.fixedY??this.cast.ground(x,z),yaw:p?.yaw??s.yaw,act:p?.act??(s.want==='idle'?'idle':s.want),time:p?.time??1,was:p?.was,wasTime:p?.wasTime??0,mix:p?.mix??0}}
  /** Told to face somewhere else at once (story-work.js: from the well to her jar) he turns there, and what he holds with him. */
  _turns(dt){
    const p=this.entry.p;if(!p)return;const far=x=>Math.atan2(Math.sin(x),Math.cos(x));
    if(this.fresh||this.yaw===undefined||Math.hypot(p.x-this.at[0],p.z-this.at[2])>.05){this.yaw=p.yaw;this.toYaw=null;return}
    if(Math.abs(far(p.yaw-this.yaw))>.12){this.toYaw=p.yaw;this.fromYaw=this.yaw;this.turnT=0}
    if(this.toYaw!=null){this.turnT+=dt/TURN;const u=Math.min(1,this.turnT);p.yaw=this.fromYaw+far(this.toYaw-this.fromYaw)*go(u);if(u>=1)this.toYaw=null}
    this.yaw=p.yaw;
  }
  /** One picture of him. */
  draw(m,dt){
    this._double(false);this._turns(dt);const o=this._place(),{hero}=this,cut=Math.hypot(o.x-this.at[0],o.z-this.at[2]);this.t+=dt;
    const holds=!!this.entry.p?.only?.length,own=STANDS.test(o.act)&&!holds||!this.clips.has(o.act),act=own?'own':o.act,was=this.act;
    // Somewhere else than a moment ago: a new picture begins. Only from standing before a seat he goes on to sitting on it.
    const sits=was==='own'&&SITS.test(act)&&cut<.8&&!this.fresh,moved=!(cut<.05)&&!sits,begins=this.fresh||moved;
    if(begins){const y=hero.walker._groundYAt(o.x,o.z),up=o.y-y;this.up=up>.12&&up<.40?o.y:null}
    if(act!==was||begins){
      if(!begins)this._keep(m);
      this.w=begins||holds&&was!=='own'?1:0;this.with=holds;this.act=act;this.down=sits&&this.clips.has('rise')?{t:0,x:m.x,z:m.z}:null;
      if(own&&(begins||was!=='own')){m.place(o.x,o.y,o.z,o.yaw,this.ground);if(!begins)m.soft.forget()}
    }
    this.at[0]=o.x;this.at[1]=o.y;this.at[2]=o.z;this._wear(m,o.act);
    this._watch(m,o.act);if(own)this._stands(m,dt,o);else this._does(m,dt,o);
    m.pose.list.forEach((b,i)=>this.last.q[i].copy(b.q));this.last.hip.copy(m.pose.P('Pelvis'));
    if(begins){hero.body.part('cloth')?.reset?.();this.settle=true}
    this.fresh=false;
  }
  /** The ground; on a step that the walker does not know of, that. */
  ground=(x,z)=>this.up??this.hero.walker._groundYAt(x,z);
  /** He stands there as he does everywhere. */
  _stands(m,dt,o){
    this.holds=null;
    m.update(dt,{x:o.x,y:o.y,z:o.z,vx:0,vz:0,vy:0,ramp:o.y,grounded:true,crouch:0,grade:0,aim:null,face:o.yaw,vault:null,held:!!this.hero.held,ground:this.level??this.ground,look:[o.yaw,0],wading:0});
    if(this.w<1)this._blend(m,dt,TURN);
  }
  /** The attitude of the last picture, from which the next one comes: as it was before the acting (hero-acting.js), which would else turn his head and trunk twice. */
  _keep(m){const {from,last}=this;from.q.forEach((q,i)=>q.copy(last.q[i]));from.hip.copy(last.hip);from.x=m.x;from.y=m.y;from.z=m.z;from.yaw=m.yaw}
  _blend(m,dt,T){
    const {pose}=m;this.w=Math.min(1,this.w+dt/T);const k=go(this.w);if(k>=1)return;
    v.copy(pose.P('Pelvis'));for(let i=1;i<pose.n;i++)pose.list[i].q.copy(q.copy(this.from.q[i]).slerp(pose.list[i].q,k));
    pose.refresh();
    // Where the hips were, seen from where he is now.
    m.toLocal(w.set(this.from.x,this.from.y,this.from.z),goal);goal.add(this.from.hip);goal.lerp(v,k);pose.move('Pelvis',goal);
  }
  /** What the cast's man does, on his own joints. */
  _does(m,dt,o){
    const {pose}=m,{a,b,clips}=this;
    m.stand?.away();m.time+=dt;m.ground=this.ground;m.x=o.x;m.y=m.level=o.y;m.z=o.z;m.yaw=o.yaw;m.speed=m.vx=m.vz=0;m.moving=false;m.spin=0;m.air=m.crouch=0;m.go=(m.go??0)*Math.exp(-12*dt);m.talking=0;m.gesture=null;
    let back=0;
    if(this.down){ // the seat is behind him: the way up from it, backwards
      const d=this.down;d.t=Math.min(DOWN,d.t+dt);const u=d.t/DOWN,T=clips.seconds('rise');clips.read('rise',T*(1-u),a);
      // He stands where he stood, whatever the recording says, and is on the seat when it ends.
      m.toLocal(v.set(d.x,m.y,d.z),w);clips.read('rise',T,b);back=1-smooth(u,0,.55);a.hip.x+=(w.x-b.hip.x)*back;a.hip.z+=(w.z-b.hip.z)*back;
      if(d.t>=DOWN){this.down=null;this._keep(m);this.w=0}
    }else{
      clips.read(o.act,o.time,a);
      // A recording that has come to its end begins again, and the cast fades it over. With something in his hands he goes from one movement to the next
      // exactly as the thing does. Otherwise he finds his own way from one attitude to another (_blend).
      if(o.mix>0&&(o.was===o.act||this.with&&this.w>=1&&clips.has(o.was))){const k=smooth(o.mix);clips.read(o.was,o.wasTime,b);for(const j of clips.joints)a.q[j.i].slerp(b.q[j.i],k);a.hip.lerp(b.hip,k);for(const s of [0,1])for(let i=0;i<SIZE;i++)a.hands[s][i]=mix(a.hands[s][i],b.hands[s][i],k)}
    }
    pose.rest();for(const j of clips.joints)pose.list[j.i].q.copy(a.q[j.i]);pose.refresh();pose.move('Pelvis',a.hip);
    if(this.w<1)this._blend(m,dt,TURN);
    this.work?.body(pose,m);if(this.toYaw!=null)this._steps(m);
    // Hands stay on what they lie on: on the shins and thighs as these come to lie on this ground, or where they were.
    const hold=SIDES.map(([s])=>this._bears(pose,s));
    m.stand?.breathe?.(pose,GROUND.test(o.act)?.7:1);
    for(const [side,sign] of SIDES)this._sole(m,side,sign,o);
    this.holds=hold;SIDES.forEach(([side],i)=>{this._hand(pose,side,hold[i]);const h=pose[side+'hand'];h.want.set(a.hands[i]);h.asked=true});this._carries(pose);
    pose.list.forEach((b,i)=>m.a[i].copy(b.q));m.hip.copy(pose.P('Pelvis'));
  }
  /** While he turns on the spot one foot goes round after the other; neither is dragged over the ground. */
  _steps(m){
    const {pose}=m,all=Math.atan2(Math.sin(this.toYaw-this.fromYaw),Math.cos(this.toYaw-this.fromYaw)),u=this.turnT,first=all>0?0:1;
    SIDES.forEach(([s],i)=>{
      const e=go(i===first?u/.55:(u-.45)/.55),a=this.fromYaw+all*e-m.yaw,F=pose.P(s+'_Foot');q2.setFromAxisAngle(Y,Math.atan2(Math.sin(a),Math.cos(a)));goal.copy(F).applyQuaternion(q2);goal.y+=.075*Math.sin(Math.PI*e);
      q.copy(q2).multiply(pose.Q(s+'_Foot'));pole.copy(pose.P(s+'_Calf')).sub(pose.P(s+'_Thigh'));pole.z+=.2;pole.applyAxisAngle(Y,Math.atan2(Math.sin(a),Math.cos(a))*.6);pose.limb(s+'_Thigh',s+'_Calf',s+'_Foot',goal,pole);pose.setQ(s+'_Foot',q);
    });
  }
  /** What the hand of this side lies on: the leg nearest to it, and how much. */
  _bears(pose,side){
    const H=pose.P(side+'_Hand'),out=this['bear'+side]??={at:V(),Q:Q(),elbow:V(),goal:V(),leg:null,k:0,u:0,P:V()};out.at.copy(H);out.elbow.copy(pose.P(side+'_Forearm'));out.Q.copy(pose.Q(side+'_Hand'));out.k=0;
    for(const [s] of SIDES)for(const [A,B] of [['_Thigh','_Calf'],['_Calf','_Foot']]){
      const a=pose.P(s+A),b=pose.P(s+B);v.copy(b).sub(a);const u=clamp(w.copy(H).sub(a).dot(v)/v.lengthSq()),d=w.copy(a).addScaledVector(v,u).distanceTo(H),k=1-smooth(d,.20,.30);
      if(k>out.k){out.k=k;out.leg=[s+A,s+B];out.u=u;out.P.copy(w)}
    }
    return out;
  }
  /** The acting has turned his trunk (hero-acting.js): the hands go back to where they were. */
  hands(pose){
    const o=this.holds;if(!o)return;SIDES.forEach(([side],i)=>this._hand(pose,side,o[i]));this._carries(pose);
    // Folded round his knees they stay together: where one shoulder has gone too far back, the other hand goes with it.
    if(o[0].at.distanceTo(o[1].at)>.30)return;const miss=SIDES.map(([side],i)=>o[i].goal.distanceTo(pose.P(side+'_Hand'))),i=miss[0]>miss[1]?0:1;
    if(miss[i]>.008){const by=(this._by??=V()).copy(pose.P(SIDES[i][0]+'_Hand')).sub(o[i].goal);this._hand(pose,SIDES[1-i][0],o[1-i],by)}
  }
  /** A dish as he would hold it at an altar: it lies on the fingers of his right hand, the palm under it (`dish`: {at, up} in his own measures; story-pour.js). */
  _carries(pose){
    this.work?.hands(pose,this.hero.motion); // a bucket, a basket: story-tools.js
    const d=this.dish;if(!d)return;const f=(this._f??=V()).set(.42,0,.90),n=d.up;f.addScaledVector(n,-f.dot(n)).normalize();const k=(this._k??=V()).crossVectors(f,n);
    goal.copy(d.at).addScaledVector(n,.001).addScaledVector(f,-.046);pose.reach('R',goal,{elbow:pole.set(-.75,-.62,-.10),fingers:f,thumb:k});
    const h=pose.Rhand;h.want.set(SHAPES.flat);h.asked=true;
  }
  _hand(pose,side,o,by=null){
    goal.copy(o.at);if(o.k>0){v.copy(pose.P(o.leg[0])).lerp(pose.P(o.leg[1]),o.u).sub(o.P);goal.addScaledVector(v,o.k)}if(by)goal.add(by);o.goal.copy(goal);
    if(goal.distanceToSquared(pose.P(side+'_Hand'))<1e-7)return;
    const S=pose.P(side+'_UpperArm');pole.copy(o.elbow).sub(S);pose.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',goal,pole);pose.setQ(side+'_Hand',o.Q);
  }
  /** A foot that is near the ground stands on it, with its whole sole, wherever the ground is under it. */
  _sole(m,side,sign,o){
    const {pose}=m,A=pose.P(side+'_Foot'),B=pose.P(side+'_Toe0'),dx=B.x-A.x,dz=B.z-A.z,flat=Math.hypot(dx,dz),toes=FOOT.pitch-Math.atan2(B.y-A.y,flat);
    const under=far=>{m.toWorld(A.x+dx/(flat||1)*far,A.z+dz/(flat||1)*far,w);return clamp((this.floor(w.x,w.z,o)-m.y)/m.scale,-.34,.34)},y=under(FOOT.ball),tilt=clamp(Math.atan2(under(-FOOT.heel)-y,FOOT.ball+FOOT.heel),-.35,.35);
    const low=Math.min(A.y-FOOT.ankle,B.y),k=(1-smooth(low-y,.05,.13))*(flat>.05?1:0);if(k<=.001)return;
    // The heel comes down too, unless he kneels or stands on his toes.
    const e=toes-tilt,p=tilt+e*(e>0?smooth(e,.30,.55):smooth(-e,.60,.90)),psi=Math.atan2(dx,dz),s=Math.sin(psi),c=Math.cos(psi),l=FOOT.ankle*Math.sin(p)-FOOT.ball*Math.cos(p),h=FOOT.ankle*Math.cos(p)+FOOT.ball*Math.sin(p);
    foot.set(A.x+dx/(flat||1)*FOOT.ball*Math.cos(toes),y,A.z+dz/(flat||1)*FOOT.ball*Math.cos(toes));goal.set(foot.x+l*s,y+h,foot.z+l*c);goal.lerp(v.copy(A),1-k);
    const H=pose.P(side+'_Thigh');pole.copy(pose.P(side+'_Calf')).sub(H);q2.copy(pose.Q(side+'_Foot'));pose.limb(side+'_Thigh',side+'_Calf',side+'_Foot',goal,pole);
    q.setFromAxisAngle(Y,psi-sign*m.splay);v.set(Math.cos(psi),0,-Math.sin(psi));q.premultiply(_r.setFromAxisAngle(v,p)).multiply(m.restFoot[side]);pose.setQ(side+'_Foot',q2.slerp(q,k));
  }
  /** The ground under a foot: where the scene has put him up on something, that. */
  floor(x,z,o){const y=this.ground(x,z);return Math.abs(y-o.y)>.40?o.y:y}
  /** Where his hands are, for his eyes; when he has done with it he looks at whom he looked at before. */
  _watch(m,act){
    const eyes=this.hero.body.face?.act;if(!eyes?.look)return;const on=this.work?this.work.watch:HANDS.test(act);if(on===!!this.eyes)return;
    if(on){const at=V(),{pose}=m,see=()=>{if(this.work?.sees)return this.work.sees(at);v.copy(pose.P('L_Hand')).add(pose.P('R_Hand')).multiplyScalar(.5);m.toWorld(v.x,v.z,at);at.y=m.y+m.scale*(v.y-.04);return at};this.saw=eyes.looks??null;eyes.look(see);this.eyes=see}
    else{if(eyes.looks===this.eyes)eyes.look(this.saw);this.eyes=this.saw=null}
  }
  /** How his cloak is worn and where his staff is while he does this. Whoever set them before gets them back in end(). */
  _wear(m,act){
    const ground=GROUND.test(act),sits=SITS.test(act)&&!this.down;
    m.wraps=ground||sits?'gathered':STANDS.test(act)?null:'girt';
    // On the ground the bag comes off his shoulder.
    const gear=this.hero.body.part('gear');if(ground&&!this.bag&&gear?.carries?.()){gear.bag(false);this.bag=gear}this.lays=ground&&!!this.bag;
    const S=this.hero.body.parts.staff?.userData.staff;if(!S)return;this.S=S;
    if(!sits)this.top=null;S.by=ground?this._laid:sits?this._leans:null;if(!S.by)S.want=STANDS.test(act)?null:'back';
  }
  /** Beside him on the ground, along the way he looks and not into the wall at his back; foot and top each on the ground as it is there. */
  _laid=(dt,m,S)=>{
    const [f,t]=[this._f??=V(),this._t??=V()],lie=(z,out)=>{m.toWorld(-.40,z,w);return out.set(-.40,clamp((this.ground(w.x,w.z)-m.y)/m.scale,-.4,.4)+.018,z)};
    lie(-.20,f);lie(1.05,t);S.set(f,t.sub(f).normalize());
  };
  /** Its foot before the seat, past the edge of a bench and the outside of his knee; above it lies against his shoulder, wherever that is now. */
  _leans=(dt,m,S)=>{
    const f=this._f??=V(),t=this._t??=V(),h=(this._h??=V()).copy(m.pose.P('R_UpperArm'));h.x-=.045;h.y-=.03;h.z+=.075;
    // His breath and small turns do not shake it: it follows slowly.
    if(!this.top||this.top.distanceTo(h)>.3)this.top=h.clone();else this.top.lerp(h,1-Math.exp(-6*dt));
    f.set(-.275,.012,.57);S.set(f,t.copy(this.top).sub(f).normalize());
  };
  /** After the first picture of a new place his clothes have come to rest before anybody sees them. */
  rest(m){
    if(this.lays)this._lies(m);
    if(!this.settle)return;this.settle=false;const c=this.hero.body.part('cloth');if(!c?.follow)return;
    // It is put on him standing, as it is made, and goes down with him: put on a man who sits and turns it would begin inside him.
    const {pose}=m,a=this.warm??=heldBy(pose),b=this.cold??=heldBy(pose),hold=o=>{pose.list.forEach((j,i)=>o.q[i].copy(j.q));o.hip.copy(pose.P('Pelvis'))};
    hold(a);const at=pose.list.map(j=>j.p.clone());pose.rest();pose.refresh();hold(b);c.reset?.();
    // On the way down in the long steps that it takes far off; the last of it, where it comes to rest, as finely as ever.
    const nets=[c.tunic?.solver,c.mantle?.h?.solver].filter(Boolean),fine=nets.map(n=>n.coarse);nets.forEach(n=>{n.coarse=2});
    for(let i=0;i<=WARM;i++){if(i===WARM-LAST)nets.forEach((n,j)=>{n.coarse=fine[j]});const k=smooth(i/(WARM-8));pose.list.forEach((j,n)=>j.q.copy(b.q[n]).slerp(a.q[n],k));pose.refresh();pose.move('Pelvis',v.copy(b.hip).lerp(a.hip,k));c.follow(1/30,m)}
    pose.list.forEach((j,n)=>{j.q.copy(a.q[n]);j.p.copy(at[n])});pose.refresh();
  }
  /** The bag beside him on the ground, on the side where the staff is not. */
  _lies(m){
    const {bag,far}=this.hero.body.parts;if(!bag)return;bag.visible=!far?.visible;m.toWorld(.36,-.10,w);
    bag.position.set(.36,clamp((this.ground(w.x,w.z)-m.y)/m.scale,-.4,.4)+(this.flat??=lowest(bag)),-.10);bag.quaternion.copy(LIES);
  }
  /** The scene is over. He is where the walker is, on his feet. */
  end(){
    const {hero}=this,m=hero.motion;this.cast.played=null;const p=this.entry?.p;if(p){p.shown=true;p.only=null}if(this.S){this.S.by=null;this.S.want=null}m.wraps=null;this._watch(m,'');
    // The bag he left lying for the work; if he has been given other things to wear meanwhile, these.
    if(this.bag)hero.body.part('gear')?.bag?.(true);
    const w=hero.walker,at=w.worldPos;m.place(at.x,w._feetY,at.z,hero.heading,this.ground);hero.face=null;hero.body.reset?.();
  }
}
const WARM=32,LAST=9,_r=Q(),LIES=Q().setFromEuler(new Euler(0,-1.05,1.48,'YXZ'));
/** How high its middle is when it lies so. */
const lowest=mesh=>{const p=mesh.geometry.attributes.position,a=V();let y=0;for(let i=0;i<p.count;i+=3)y=Math.min(y,a.fromBufferAttribute(p,i).applyQuaternion(LIES).y);return -y-.012};
void X;
