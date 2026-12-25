// Lykos on the horse's back. No saddle and no stirrups: he sits deep, on the
// cloth, "not as on a chair, but like a man standing upright with his legs
// apart"; the thighs hold, the leg hangs loose from the knee (Xenophon, On
// Horsemanship 7.5-6). The back of the horse carries his hips at every moment;
// the pelvis rocks with each stride, forward as the horse sinks and back as he
// rises (measured at the trot: Bystroem et al. 2009), the belly gives, and
// chest and head stay above the hips. He
// leans forward when he drives, back when he pulls up, and into a turn; at a
// gallop he lies forward with a light seat, his knees closed, the lower leg back
// and his hands along the mane. Sent off or stopped short he is a moment late.
// Getting on is a leap with a hand in the mane (7.1-2).
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {clamp,mix,smooth} from './hero-gait.js';

const ROPE=.0075; // half as thick as the reins in his hand
const {X,Y,Z}=axes,ease=(k,dt)=>1-Math.exp(-k*dt),V=(...a)=>new Vector3(...a);
const q=new Quaternion(),q2=new Quaternion(),lay=new Quaternion(),v=V(),w=V(),u3=V();

/** m: a HeroMotion. horse.u: 0 on the ground beside him, 1 in his seat. look: [yaw, pitch] of the view. */
export function ride(m,dt,horse,look){
  const {pose}=m,k=m.scale,{body,gait}=horse,b=gait.body,u=horse.u,side=horse.side,g=(a,b)=>smooth(u,a,b);
  m.time+=dt;m.x=gait.x;m.y=gait.y;m.z=gait.z;m.yaw=gait.yaw;m.level=gait.y;m.speed=Math.max(0,gait.speed);m.moving=false;m.air=m.crouch=m.squash=m.squashSpeed=0;
  // The horse lies along the slope and leans into the turn; what is measured from the seat leans with him.
  const size=body.root.scale.x/k,lean=gait.cant??0,cl=Math.cos(lean),sl=Math.sin(lean),slope=q.setFromAxisAngle(X,gait.tilt);lay.copy(slope).multiply(q2.setFromAxisAngle(Z,lean));
  const at=(p,out,by=lay)=>out.copy(p).multiplyScalar(size).applyQuaternion(by),leaned=p=>p.set(p.x*cl-p.y*sl,p.x*sl+p.y*cl,p.z);
  const bit=at(v.copy(body.bits[0]).add(body.bits[1]).multiplyScalar(.5),V(),slope),seat=at(body.seat,V()),mane=at(body.withers,V()),{wT=0,wC=0,wG=0,drive=0,check=0}=gait;
  // How the back under him tilts, and how high it is against its middle.
  const back=b.pitch+gait.tilt,force=clamp(gait.press??0,-6,6),r=m.riding??={u:0};if(u<1||!r.u)Object.assign(r,{y:seat.y,z:seat.z,back,rocks:0,lie:.035,leaning:0,quick:force,slow:force});r.u=u;
  r.y+=(seat.y-r.y)*ease(1.6,dt);r.z+=(seat.z-r.z)*ease(1.6,dt);r.back+=(back-r.back)*ease(7,dt);
  const high=clamp(seat.y-r.y,-.07,.07),swing=b.roll??0;
  // Chest and head are held in space; between them and the hips the spine gives.
  // Where the hips go forward the chest comes back by as much, so the head stays.
  const canters=wC-wG,wish=.035-.015*wT+.045*canters+.47*wG+.10*drive+.07*(gait.coil??0)-.33*check+.25*gait.tilt;
  r.quick+=(force-r.quick)*ease(14,dt);r.slow+=(force-r.slow)*ease(4.5,dt);r.leaning+=((wish-r.lie)*70-12*r.leaning)*Math.min(dt,.05);r.lie+=r.leaning*Math.min(dt,.05);
  const lies=r.lie+(r.slow-r.quick)*.032,rocks=((back-gait.tilt)*.62-high*2)*(1+.45*canters-.15*wG);r.rocks+=(rocks-r.rocks)*ease(1.6,dt);
  const chest=lies-clamp(seat.z-r.z+(rocks-r.rocks)*.224,-.08,.08)*2.2,hips=.07+lies*.50+rocks+gait.tilt*.30;
  pose.rest();
  // Up: he turns to the horse, springs, lies with his belly across the back,
  // swings the hind leg over the croup and comes upright. Down: the same back.
  const stand=V(side*.62/k,.90,.10/k),across=V(side*.23,seat.y+.05,seat.z+.17),astride=V(side*.05,seat.y+.20,seat.z+.07),on=leaned(V(0,.114+(.020-high*.35)*wG,.015+.02*wG+(rocks-r.rocks)*.14*canters)).add(seat),hip=V();
  const dip=.13*g(.02,.12)*(1-g(.12,.22)),rise=g(.13,.38),belly=g(.18,.40)*(1-g(.54,.84)),toHorse=g(.0,.16)*(1-g(.50,.80)),sits=g(.8,1);
  if(u>=1)hip.copy(on);else{hip.copy(stand).lerp(across,rise).lerp(astride,g(.44,.70)).lerp(on,g(.72,.98));hip.y-=dip}
  pose.move('Pelvis',hip);
  const rolled=(lean+swing*.55+(b.hips??0)*.30)*sits,tilted=mix(.10+belly*1.02+dip*1.6,hips,sits);
  q.setFromAxisAngle(Y,-side*1.20*toHorse).multiply(q2.setFromAxisAngle(X,tilted)).multiply(q2.setFromAxisAngle(Z,rolled));pose.turn('Pelvis',q);
  const bend=(chest-hips)*sits,over=belly,upright=lean*.86-rolled;
  pose.bend('Spine',X,bend*.45);pose.bend('Spine1',X,bend*.35);pose.bend('Spine2',X,bend*.20+over*.16);
  if(sits>0){pose.bend('Spine',Z,upright*.5*sits);pose.bend('Spine1',Z,upright*.5*sits)}
  pose.bend('Neck',X,-(over*.5+chest*.42*sits));pose.bend('Head',X,-(over*.25+chest*.34*sits));
  if(Math.abs(gait.spin)>.02){const t=clamp(gait.spin*.16,-.2,.2);pose.bend('Spine1',Y,t);pose.bend('Spine2',Y,t);pose.bend('Head',Y,t);pose.bend('Head',Z,-lean*.5)}
  // Thigh and calf lie on the barrel and go with it when it rolls and tips; the
  // loose lower leg comes a little later. The toes fall and point ahead.
  const goal=V(),pole=V(),late=clamp((back-r.back)*.55,-.06,.06),wide=y=>(body.barrel?.(y/size)??.25)*size;
  for(const [s,x] of [['L',1],['R',-1]]){
    const own=x===side,down=.70,y=.118-down;
    leaned(goal.set(x*(wide(body.seat.y*size+y+.17)+.06)+down*swing,y+x*.3*swing+.105*wG,.07+late-.045*canters-.16*wG+.09*check-.03*drive)).add(seat);
    if(u<1){
      const foot=V(side*.62/k+(own?-.02:.03),.085,.10/k+(own?.10:-.10)),hang=V(side*.47,hip.y-.74,hip.z+(own?.06:-.14)),spring=g(.15,.36);
      foot.lerp(hang,spring);
      if(own)goal.lerpVectors(foot,goal.clone(),g(.52,.90));
      else{ // back, over the croup and down on the far side
        const pts=[foot,V(side*.40,seat.y-.12,-.66),V(side*.04,seat.y+.27,-.74),V(-side*.36,seat.y+.02,-.46),goal.clone()],t=clamp((u-.38)/.58)*4,i=Math.min(3,Math.floor(t));
        goal.lerpVectors(pts[i],pts[i+1],t-i);
      }
    }
    const seated=own?g(.55,.9):sits;
    leaned(pole.set(mix(-side*.9,x*(1.05-.60*wG),seated),mix(own?-.1:-.6,.22,seated),1));
    pose.limb(s+'_Thigh',s+'_Calf',s+'_Foot',goal,pole);
    const flat=1-g(.13,.2);w.copy(pose.P(s+'_Toe0')).sub(pose.P(s+'_Foot'));
    // In the air the toes trail; then the foot hangs loose, toes down and ahead, as on the riders of the Parthenon frieze.
    leaned(v.set(mix(mix(-side*.4,-side*.9,toHorse),-x*.10,seated),mix(mix(-1.5,-.50,flat),-1.15-.45*wG+back*.6+high*2,seated),mix(mix(.4,1,flat),1,seated)));pose.swing(s+'_Foot',w,v);
  }
  // Hands: into the mane for the leap, then to the reins. They go with the
  // mouth, forward when the neck stretches, and come back when he pulls up.
  const rein=g(.74,.98);
  m.bit??=bit.clone();m.bit.lerp(bit,ease(1.2,dt));const gz=clamp((bit.z-m.bit.z)*.75,-.10,.10),gy=clamp((bit.y-m.bit.y)*.40,-.06,.06),gx=clamp((bit.x-m.bit.x)*.35,-.06,.06);
  for(const [s,x] of [['L',1],['R',-1]]){
    leaned(goal.set(x*.05+gx,r.y-seat.y+.324+gy+high*.5+.05*check-.05*wG,.345+gz+.17*wG+.05*drive-.15*check)).add(seat);const fore=x===side,grip=V(mane.x+side*(fore?.03:.01),mane.y+(fore?.06:.05),mane.z+(fore?.12:-.20));
    if(u<1){const h=V(side*.62/k+x*.22,.95,.25);h.lerp(grip,g(.0,.13));goal.lerpVectors(h,goal.clone(),rein)}
    pose.reach(s,goal,{fingers:v.set(-x*.42,-.12,.9).clone(),thumb:w.set(0,1,.1).clone(),elbow:u3.set(x*.7,-1,-.3).clone()});pose.clasp(s,ROPE);
  }
  m._gaze(dt,{look});
}
