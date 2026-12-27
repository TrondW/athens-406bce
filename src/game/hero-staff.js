// His staff: olive wood, breast high, cut in winter and shaved with a knife. The thing itself, where a hand takes it, where it
// stands, and a plain driver that carries it through everything he does until the movement knows better.
//
//   await buildStaff(ctx, make, grain) → {mesh, meshes, follow(dt, motion), detail(n), reset(), resume(old), dispose(), and what follows}
// In its own space the staff stands at 0 and rises along +y; metres on the body of 1.0.
//   HIGH, GRIP {walk, trail, sling}   its length; how far from the foot the middle of the hand is in each way of holding it
//   radius(y)                         half its thickness there: pose.clasp(side, staff.radius(y))
//   mode                              'walk' it stands beside him at every second step and while he stands · 'trail' carried at its
//                                     middle, he runs · 'lean' on its own against his upper arm, the hand is wanted elsewhere ·
//                                     'back' laid into two slings on his back: one is sewn to the strap, one hangs in the belt
//   With the mantle on, the hand that carries the cloth has the staff too (pose.Lhand.lent, hero-mantle.js): the hand stays where the
//   mantle wants it, before the waist, and the staff goes through it to a foot out before his left one.
//   home                              0 in the hand or on the ground … 1 in the slings; between them his left hand carries it
//   want                              null: chosen here (choose()); or one of the four, by whoever knows better
//   by                                null: driven here. A function (dt, motion, staff) takes over: it calls set() and stroke() itself
//   set(foot, along)                  puts it: foot and direction (unit) in the space of root
//   rest                              function (foot, along) → fills in where the slings hold it now (hero-gear.js gives it)
//   foot, top, at(y, out)             where its ends and any point of it are now, in the space of root
//   laden                             both his hands have a load: it goes on his back at once (hero-gear.js says so)
//   down                              the foot stands on the ground; contact {x, y, z} in the world, valid while down
// On contact: bus 'staff' {x, y, z, strength 0..1}. Contact is computed with the ground of motion.ground(x, z) where that is given,
// else from the slope he goes on.
// pose.Lhand.holds says that it stands in his left hand: who only passes the time or talks leaves that hand where it is. A gesture that
// wants it before him, both hands on it, says so in pose.prop, 0 … 1, and finds its top in pose.stick. Who needs both hands for longer,
// to dress, says pose.both in every picture: 1, it goes on his back; 2, nobody sees him yet, and it hangs there.
// On its way to the back and from there his left hand does not let go of it, whoever wants that hand: the wall and the load
// get the right hand first and the left one a third of a second later.
import * as T from 'three';
import {emit} from './bus.js';
import {leather,contact,watched,stout,noShoe,WOOD,OVER} from './hero-leather.js';

const V=T.Vector3,Q=T.Quaternion,PI=Math.PI,UP=new V(0,1,0),clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/** From the middle of his arm to the middle of the wood that leans on it, sleeve and all. */
const TOUCH=.054;
export const HIGH=1.24,GRIP={walk:1.055,trail:.690,sling:.691},LAND=.48,LIFT=.03; // LAND, LIFT: phases of his walk (0 the left heel comes down)
// Knots where twigs were: height, way round, size.
const KNOTS=[[.115,.6,.8],[.262,3.4,1.1],[.418,1.7,.8],[.585,5.0,1.2],[.742,2.6,.75],[.868,.2,.6],[.965,4.1,.45]];
export const radius=y=>mix(.0096,.0122,clamp(y/HIGH,0,1))*(1-.06*Math.exp(-(((y-GRIP.walk)/.07)**2)));
const crook=(y,o)=>{o.set(.0034*Math.sin(y*4.1+.5)+.0008*Math.sin(y*13+2),y,.0028*Math.sin(y*3.4+2.1)+.0007*Math.sin(y*11));for(const [h,at,big] of KNOTS){const k=.0007*big*Math.atan((y-h)/.02);o.x-=k*Math.cos(at);o.z-=k*Math.sin(at)}return o};

/** Points as hero-leather.js wants them: dye, scars, the dark of the hand, the dust of the road. */
function wood(rows,sides,colour){
  const P=[],C=[],U=[],E=[],I=[],o=new V(),a0=new V();crook(GRIP.walk,a0);const base=new T.Color(colour).multiplyScalar(1.12),dark=new T.Color(0x2a1c12),oiled=new T.Color(0x4a2c17),frayed=new T.Color(0x8d7a5e),c=new T.Color(),end=.013,ys=[];
  for(let j=0;j<=rows;j++)ys.push(j/rows*HIGH);
  // The foot is beaten broad and its fibres stand out; the top is round from years of a palm on it.
  const all=[[-.0004,.0,.35],[.0002,.72,.45],[.0022,1.14,.62],[.0060,1.24,.8],[.0110,1.17,.95],[.0180,1.07,1],...ys.filter(y=>y>.024&&y<HIGH-.022).map(y=>[y,1,1]),[HIGH-end,1.03,1],[HIGH-end*.62,1.0,1],[HIGH-end*.32,.86,1],[HIGH-end*.10,.56,1],[HIGH,.0,1]];
  for(const [y,k,light] of all)for(let i=0;i<=sides;i++){
    const w=i/sides*2*PI;crook(y,o);o.x-=a0.x;o.z-=a0.z;let r=radius(y),scar=0;
    r+=.00055*Math.sin(3*w+y*4)+.00036*Math.cos(5*w-y*7); // facets of the knife
    for(const [h,at,big] of KNOTS){const d=Math.atan2(Math.sin(w-at),Math.cos(w-at))*.0110,e=(d*d+(y-h)**2*.40)/(.0068*.0068*big),b=Math.exp(-e);r+=.0030*Math.min(b,.72)*big-.0014*Math.exp(-e*9)*big+.0008*Math.exp(-(((y-h)/.018)**2));scar=Math.max(scar,Math.exp(-e*3.2)*big)}
    const low=smooth(y,.024,.002);r=r*k+low*k*.0011*Math.sin(9*w+1.3)*Math.sin(4*w);
    const hand=Math.max(smooth(Math.abs(y-GRIP.walk),.095,.040),smooth(y,HIGH-.045,HIGH-.012),.55*smooth(Math.abs(y-GRIP.trail),.085,.03)),dust=smooth(y,.11,.0)*.75;
    P.push(o.x+r*Math.cos(w),y,o.z+r*Math.sin(w));U.push(y/3,i/sides/10);
    c.copy(base).lerp(oiled,hand*.72).lerp(frayed,low*.55).lerp(dark,Math.min(1,scar*.85)*(1-.5*hand));C.push(c.r,c.g,c.b,0);E.push(0,WOOD,hand>dust?-hand*1.5:dust*.55,light);
  }
  const n=sides+1;for(let j=0;j<all.length-1;j++)for(let i=0;i<sides;i++){const p=j*n+i;I.push(p,p+n,p+1,p+1,p+n,p+n+1)}
  const g=new T.BufferGeometry();g.setIndex(I);for(const [name,a,k] of [['position',P,3],['uv',U,2],['color',C,4],['strap',E,4]])g.setAttribute(name,new T.Float32BufferAttribute(a,k));g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<all.length;j++){const a=j*n,b=a+sides;o.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,o.x,o.y,o.z);N.setXYZ(b,o.x,o.y,o.z)}
  return g;
}
/** A round of soft dark where it stands. */
function patch(){
  const P=[0,0,0],C=[0,0,0,1],I=[],n=20,rings=[[.30,.92],[.52,.46],[.76,.14],[1,0]];rings.forEach(([r,a],j)=>{for(let i=0;i<n;i++){const w=i/n*2*PI;P.push(r*Math.cos(w),0,r*Math.sin(w));C.push(0,0,0,a);const k=1+j*n+i,l=1+j*n+(i+1)%n;if(j)I.push(k-n,l-n,k,l-n,l,k);else I.push(0,l,k)}});
  const g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));
  const m=P.length/3;g.setAttribute('skinIndex',new T.Uint8BufferAttribute(new Uint8Array(4*m),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(Float32Array.from({length:4*m},(_,i)=>i%4?0:1),4));return g;
}
export async function buildStaff(ctx,make,grain){
  const {root,pose}=ctx,fine=wood(150,20,make.colour);await ctx.breath();const mid=wood(44,10,make.colour),low=wood(9,5,make.colour),mesh=watched(new T.Mesh(mid,leather(grain,{rough:.74,grain:1.1})));mesh.name='hero-staff';mesh.userData={casts:true,livingShadow:true,wet:[.66,-.22],levels:[fine,mid,low]};mesh.customDepthMaterial=stout();root.add(mesh);
  // On one bone, and so with the program that the dark under the strap has: a staff that he buys asks for nothing new.
  const print=new T.Bone();print.name='hero-staff-under';root.add(print);const one=new T.Skeleton([print],[new T.Matrix4()]),spot=ctx.put(noShoe(patch()),contact(.62),'hero-staff-contact',one);spot.renderOrder=1;
  const F=new V(),D=new V(0,1,0),H=new V(),a=new V(),b=new V(),c=new V(),g=new V(),q=new Q(),turn=new Q(),out={x:0,z:0};
  let blend=1,from=null,mode='walk',arm=0,grip=GRIP.walk,time=-1,first=true,swing=null,tip=null,quiet=0,still=0,pace=0,calm=9,rise=0,high=null,home=0,kept=null,fresh=1,busy=0,lies=false,far=false,borne=0,prop=0,both=0,leant=false;const BEFORE=new V(.115,1.165,.40),stick=new V();
  /** Somebody else than the mantle has his left hand. */
  const taken=()=>pose.Lhand.asked&&!pose.Lhand.lent;
  const show=()=>{mesh.visible=!lies&&!far;if(far)spot.visible=false};
  const S={mesh,meshes:[mesh,spot],HIGH,GRIP,radius,want:null,by:null,rest:null,laden:false,down:false,contact:{x:0,y:0,z:0},foot:F,get mode(){return mode},get arm(){return arm},get home(){return home},get grip(){return grip},
    get top(){return S.at(HIGH,new V())},at:(y,o)=>o.copy(D).multiplyScalar(y).add(F),
    set(foot,along){F.copy(foot);D.copy(along).normalize();mesh.position.copy(F);mesh.quaternion.setFromUnitVectors(UP,D)},
    /** It meets the ground at a point of the world. */
    stroke(x,y,z,strength=.5){S.down=true;Object.assign(S.contact,{x,y,z});emit('staff',{x,y,z,strength})},
    detail(n){far=n===2;if(!far)mesh.geometry=mesh.userData.levels[n];show()},
    /** He lies, and it is not drawn at all. At nine metres it is a part of the one mesh of hero-gear.js. */
    get lies(){return lies},
    /** He was set down somewhere: it is in his hand, whatever was before. */
    reset(){first=true;swing=null;tip=null;S.down=false;kept=null;from=null;mode='walk';home=0;still=0;busy=0;calm=9;high=null;time=-1},
    resume(old){mode=old.mode;arm=old.arm;home=old.home;first=false;S.want=old.want;S.by=old.by},
    dispose(){pose.Lhand.holds=false;pose.stick=null;one.dispose();print.removeFromParent();for(const l of [fine,mid,low])l.dispose();mesh.customDepthMaterial.dispose()},
    choose,follow};
  mesh.userData.staff=S;

  /** What he does with it now, from what his body does: no other part has to tell. */
  function choose(m){
    // Not on his own feet (on the ladder, on the horse, in bed), lying in the water, both hands on a wall that he climbs, or a jar in them.
    const up=a.set(0,1,0).applyQuaternion(q.copy(pose.Q('Pelvis')).multiply(turn.copy(pose.list[pose.at.Pelvis].Q0).invert())).y,over=m.move?.top!==undefined;
    if(both){calm=0;return 'back'}
    const climbs=taken()&&pose.Rhand.asked&&!over&&!(m.speed>0)&&rise>1e-4;
    lies=up<.35&&still>.05;if(still>.05||climbs||S.laden||up<.62&&!over){calm=0;return 'back'}
    // Over a wall on one hand, the right, and in a leap it goes along in the left.
    if((over||m.air>.5)&&!taken()&&mode!=='back')return 'trail';
    const has=taken();
    if(mode==='back'&&!S.want&&!first){
      // Once it hangs there it stays until he has stood or walked again for a moment, and as long as he works with both hands. A small
      // gesture of the left one does not keep it there: that hand goes for the staff. What it has held for longer than that it keeps.
      if(calm<.25||has&&(m.speed>.3||pose.Rhand.asked||busy>3))return 'back';
    }else if(has)return m.speed>.3?'back':'lean';
    return m.speed>(mode==='trail'?2.58:2.85)*m.scale?'trail':m.crouch>.6?'trail':'walk';
  }
  function world(m,p,o){m.toWorld(p.x,p.z,out);o.set(out.x,m.y+(p.y+.0095)*m.scale,out.z);return o}
  function local(m,p,o){const dx=p.x-m.x,dz=p.z-m.z,s=Math.sin(m.yaw),k=Math.cos(m.yaw);return o.set((dx*k-dz*s)/m.scale,(p.y-m.y)/m.scale-.0095,(dx*s+dz*k)/m.scale)}
  function floor(m,x,z){if(m.ground)return m.ground(x,z);const l=local(m,c.set(x,m.y,z),c);return m.y+(m.grade??0)*l.z*m.scale*smooth(m.speed,.2,.8)}
  /** Its foot on the road, as his walk asks for it: the point it stands on, or the way there. Gives how far he leans into it. */
  function walk(m,dt){
    const v=m.speed/m.scale,go=m.moving&&v>.25,L=pose.P('L_Foot'),ph=m.phase%1;
    // Standing: beside and a little before the left foot. Walking: as far ahead as the right foot will come down.
    const ahead=go?clamp(.10+.20*v,.12,.40)+.15*borne:.10+.12*borne,aim=g.set(go?.330:L.x+.215,0,(go?0:L.z)+ahead);if(prop>.05&&!go)aim.set(BEFORE.x+.02,0,BEFORE.z+.05);
    if(!tip){tip=new V();world(m,aim,tip);tip.y=floor(m,tip.x,tip.z);swing=null;S.down=true;Object.assign(S.contact,tip)}
    const here=local(m,tip,b);
    if(!swing){
      const off=Math.hypot(here.x-aim.x,here.z-aim.z);
      // Never left behind, never walked into.
      const lift=go?((ph>=LIFT&&ph<LAND-.08)&&here.z<.10||here.z<-.52+.42*borne||here.x<.17||off>.95):off>.11;
      // With the mantle over his elbow he runs out of reach sooner.
      // Unweight the tip while it is still just ahead of his hip.
      const release=go&&closeGrip===1&&borne>.9&&here.z<.08;
      if(lift||release){swing={from:tip.clone(),to:aim.clone(),t:0,go,p0:ph,time:go?0:.42};S.down=false}
    }
    if(swing){
      swing.t+=dt;const was=swing.u??0;let u;if(go){const span=(LAND-swing.p0+1)%1||.3,gone=(ph-swing.p0+1)%1;u=gone>.9?0:gone/span;if(swing.t>.9)u=1;}else u=swing.time?swing.t/swing.time:was+dt/.35;
      // Whether his step or the clock drives it may change on the way: it goes on from where it is, never back and never in a leap.
      swing.u=u=clamp(u,was,was+dt/.10);
      // Where it is bound for changes when he stops or turns: it is led there, not thrown.
      const to=swing.to.lerp(aim,1-Math.exp(-(u<.5?14:7)*dt)),A=local(m,swing.from,b),e=smooth(u,0,1),x=mix(A.x,to.x,e)+.030*Math.sin(PI*Math.min(1,u)),z=mix(A.z,to.z,e),w=world(m,c.set(x,0,z),new V());
      const ground=floor(m,w.x,w.z);
      let fl=mix(swing.from.y,ground,e);
      if(closeGrip>0&&u<1){
        // On a flight the tip crosses several risers in a single swing.
        // Lift before each edge, tapering the allowance towards landing.
        const end=world(m,to,a),dx=end.x-w.x,dz=end.z-w.z,left=Math.hypot(dx,dz);
        let clear=ground;
        for(let i=1;i<=4&&left>.001;i++){
          const reach=Math.min(left,.055*i),k=reach/left;
          const step=floor(m,w.x+dx*k,w.z+dz*k);
          if(step-ground<.27)clear=Math.max(clear,step-.85*reach);
          if(k===1)break;
        }
        const ahead=mix(ground,clear,smooth(u,0,.18));
        fl=mix(fl,Math.max(ahead,fl),closeGrip);
      }
      w.y=fl+(go?.085:.050)*m.scale*Math.sin(PI*Math.min(1,u))**.8;tip.copy(w);
      if(u>=1){tip.y=floor(m,tip.x,tip.z);swing=null;S.stroke(tip.x,tip.y,tip.z,clamp(.25+.30*v,.2,1))}
    }
    local(m,tip,F);F.y=Math.max(F.y,-.35);
    // The hand is a little before the shoulder and swings half as far as the foot of the staff does.
    const sway=clamp(F.z,-.55,.55);H.set(clamp(mix(.300,F.x,.35),.27,.36),0,.185+.40*sway*(go?1:.35));
    const flat=Math.hypot(H.x-F.x,H.z-F.z);H.y=F.y+Math.sqrt(Math.max(.4,GRIP.walk**2-flat*flat));
    if(borne<=0){lastGripY=null;if(prop>0){H.lerp(BEFORE,smooth(prop,0,1));D.copy(H).sub(F);const long=D.length();D.divideScalar(long);return Math.min(long,HIGH-.045)}D.copy(H).sub(F).normalize();aside();return GRIP.walk}
    // Under the mantle: the hand goes along a hand's breadth at most, and slides on the wood; never over its end.
    const e=smooth(borne,0,1);a.copy(M);a.z+=clamp(.22*(F.z-M.z+.16),-.07,.05)*(go?1:0);
    // With the tip high on a tread, sliding the grip keeps the wrist
    // off its lateral stop. Leave the planted foot of the staff alone.
    // Begin as the staff tip approaches the riser. Waiting until the
    // wrist bottoms out forced a ten-centimetre correction in one tick.
    const lift=.095*smooth(closeGrip,0,1)*smooth(a.distanceTo(F),1.20,1.02);
    // Keep supporting his weight as the tip clears the upper tread.
    a.y+=lift;
    if(lastGripY!=null&&dt>0&&closeGrip===1)a.y=clamp(a.y,lastGripY-1.70*dt,lastGripY+1.85*dt);
    lastGripY=a.y;
    H.lerp(a,e);if(prop>0)H.lerp(BEFORE,smooth(prop,0,1));a.copy(H);const most=HIGH-.100,much=H.distanceTo(F);
    if(much>most){const y=H.y-F.y,wide=Math.hypot(H.x-F.x,H.z-F.z),k=y<most?Math.sqrt(most*most-y*y)/wide:.05;H.x=mix(F.x,H.x,k);H.z=mix(F.z,H.z,k);if(y>=most)H.y=F.y+most*.998;
      // Down a flight its foot is bound for a tread that he does not reach yet: the hand gives a little, the foot hangs in the air till he is there.
      if(c.copy(H).sub(a).length()>.12){H.copy(a).addScaledVector(c.normalize(),.12);c.copy(H).sub(F);const over=c.length();if(over>most)F.addScaledVector(c.divideScalar(over),over-most)}}
    D.copy(H).sub(F);const long=D.length();D.divideScalar(long);aside();return long;
  }
  /** On a flight its foot stands a tread or two higher, and its end comes up before his face: there it leans away from him, 12 cm clear of his hair. */
  function aside(){
    const h=pose.list[pose.at.Head];c.set(0,.075,0).applyQuaternion(q.copy(h.Q0).invert()).applyQuaternion(h.Q).add(h.P);for(let k=0;k<2;k++){const t=clamp(b.copy(c).sub(F).dot(D),.1,HIGH);a.copy(D).multiplyScalar(t).add(F);const d=a.distanceTo(c),need=.245-d;if(need>0&&d>1e-4)D.multiplyScalar(t).addScaledVector(a.sub(c),need/d).normalize()}
  }
  function trail(m){
    // Carried where it balances, at the long arm beside his hip: its top before him and as high as his breast, its foot behind him over the ground.
    // Held level it looks like a spear. It goes against the leg with the arm, and as the hand comes forward the top comes up with the forearm.
    const s=m.moving?Math.sin(2*PI*((m.phase%1)-.10)):0,k=smooth(pace,.4,2.6),up=mix(.64-.10*s*k,.34,smooth(m.crouch??0,.4,.9));
    const sh=pose.P('L_UpperArm');H.set(sh.x+.080+.040*k,sh.y-.535+.030*Math.abs(s)*k,sh.z+.045-.165*s*k);D.set(-.07,Math.sin(up),Math.cos(up)).normalize();
    F.copy(D).multiplyScalar(-GRIP.trail).add(H);tip=null;swing=null;S.down=false;return GRIP.trail;
  }
  function lean(m,dt){
    // It lies against his arm from outside, wherever it meets that first: there one sees that it does not stand by itself.
    walk(m,dt);const s=pose.P('L_UpperArm'),e=pose.P('L_Forearm'),w=pose.P('L_Hand'),t=clamp((s.y-1.13)/Math.max(.05,s.y-e.y),.35,1);b.copy(s).lerp(e,t);const lay=o=>D.set(b.x+o-F.x,Math.max(.6,b.y-F.y),b.z+.030-F.z).normalize();
    let near=-.04,far_=.30;for(let i=0;i<9;i++){const o=(near+far_)/2;lay(o);if(Math.min(between(F,D,s,e),between(F,D,e,w))<TOUCH)near=o;else far_=o}lay(far_);return GRIP.walk;
  }
  const line=new V(),side=new V(),keep=['L_UpperArm','L_Forearm','L_Hand'].map(n=>pose.list[pose.at[n]]),was=keep.map(()=>new Q());
  // What it must not go through on its way: head, neck, the breadth of the shoulders, trunk, hips, thighs, the right arm. Radii with cloth.
  const posts=[['Neck','Head',.062],['Head','Head',.112,.085],['L_UpperArm','R_UpperArm',.070],['Spine','Spine2',.122],['L_Thigh','R_Thigh',.122],['L_Thigh','L_Calf',.088],['R_Thigh','R_Calf',.088],['R_UpperArm','R_Forearm',.052]];
  const A=new V(),B=new V(),E1=new V(),E2=new V(),W=new V();
  /** Nearest points of the staff (from its foot to its top) and of a post: E1 on the staff, E2 on the post. */
  function between(foot,along,p0,p1){
    line.copy(p1).sub(p0);W.copy(foot).sub(p0);const e=line.lengthSq(),f=line.dot(W),bb=along.dot(line)*HIGH,cc=along.dot(W)*HIGH,aa=HIGH*HIGH;let s0,t0;
    if(e<1e-8){t0=0;s0=clamp(-cc/aa,0,1)}else{const den=aa*e-bb*bb;s0=den>1e-9?clamp((bb*f-cc*e)/den,0,1):0;t0=clamp((bb*s0+f)/e,0,1);s0=clamp((bb*t0-cc)/aa,0,1)}
    E1.copy(along).multiplyScalar(HIGH*s0).add(foot);E2.copy(line).multiplyScalar(t0).add(p0);return E1.distanceTo(E2);
  }
  S.clear=()=>{let least=9;for(const [m,n,r,up=0] of posts){A.copy(pose.P(m));B.copy(pose.P(n));if(up){A.y+=up;B.copy(A)}least=Math.min(least,between(F,D,A,B)-r)}return least};
  function apart(foot,along,much){
    for(let k=0;k<3;k++)for(const [m,n,r,up=0] of posts){
      A.copy(pose.P(m));B.copy(pose.P(n));if(up){A.y+=up;B.copy(A)}const d=between(foot,along,A,B),need=(r+.014-d)*much;if(need<=0||d<1e-5)continue;
      foot.addScaledVector(side.copy(E1).sub(E2).divideScalar(d),need);
    }
  }
  const M=new V(),hF=new V(),hD=new V(),P1=new V(),P2=new V(),hN=new V(),hS=new V(),dir=[new Q(),new Q(),new Q()];
  /**
   * Between hand and slings, w 0…1: beside him, round the hip, top behind the shoulder, then down along itself into the slings. The
   * numbers are searched (reports/hero10/gear-r3.md): no post touched, hand 4 cm and wood 2 cm clear of the bag, the wrist never bent
   * more than 5 degrees beyond what the walk with the staff asks of it.
   */
  function carry(w,near,nearD,g0){
    const gS=GRIP.sling,g1=mix(g0,gS,smooth(w,.02,.40));hN.copy(nearD).multiplyScalar(g1).add(near);hS.copy(hD).multiplyScalar(gS).add(hF);
    const sh=pose.P('L_UpperArm');P1.set(sh.x+.114,mix(hN.y,hS.y,.55)+.07,sh.z-.422);P2.copy(hS).addScaledVector(hD,.060);P2.z-=.075;P2.x+=.020;
    // The hand on a smooth way through both.
    const leg=(x,p,r,t)=>x.multiplyScalar((1-t)**2).addScaledVector(p,2*t*(1-t)).addScaledVector(r,t*t),u=smooth(w,0,.86),h=H.copy(hN);leg(h,P1,P2,u);const wide=smooth(w,0,.42)*smooth(w,.50,.42);h.x+=.072*wide;h.y-=.060*wide;const drop=smooth(w,.84,1);h.lerp(hS,drop);
    dir[0].setFromUnitVectors(UP,nearD);dir[1].setFromUnitVectors(UP,c.set(-.10,.86,-.25).normalize());dir[2].setFromUnitVectors(UP,hD);
    const m=u<.38?dir[0].slerp(dir[1],smooth(u,0,.38)):dir[1].slerp(dir[2],smooth(u,.38,1));D.copy(UP).applyQuaternion(m);F.copy(D).multiplyScalar(-g1).add(h);
    apart(F,D,smooth(w,.0,.15)*smooth(1-w,.0,.10));return g1;
  }
  function slung(){if(S.rest)S.rest(hF,hD);else{const back=pose.list[pose.at.Spine2];q.copy(back.Q).multiply(turn.copy(back.Q0).invert());hF.set(-.27,.54,-.27).sub(back.P0).applyQuaternion(q).add(back.P);hD.set(.55,1.03,.05).normalize().applyQuaternion(q)}}
  // In the close view the hand can slide up to a palm higher on the
  // wood. Blend the change when switching cameras during a stride.
  let closeGrip=0,lastGripY=null;
  function follow(dt,m){
    const nearHand=m?.jolt?.hero?.embodied?1:0;
    closeGrip=first?nearHand:closeGrip+clamp(nearHand-closeGrip,-dt/.24,dt/.24);
    // He was moved by somebody else than his own walk: the ladder, the horse, the bed.
    still=m.time===time?still+dt:0;time=m.time;busy=taken()?busy+dt:0;calm=busy&&pose.Rhand.asked?0:calm+dt;rise=Math.abs(m.y-(high??m.y));high=m.y;
    pace+=(m.speed-pace)*(1-Math.exp(-6*dt));spot.visible=false;
    if(S.by){S.by(dt,m,S);under(m);return}
    prop=pose.prop??0;pose.prop=0;both=pose.both??0;pose.both=0;if(both>1&&home<1)first=true;const want=S.want??choose(m),asked=taken();show();
    // Where the mantle has his hand now: taken before anything here moves the arm.
    if(pose.Lhand.lent)pose.hold('L',M);borne=clamp(borne+(pose.Lhand.lent&&mode==='walk'?dt/.30:-dt/.22),0,1);
    if(first||mode!=='walk'||home>0||!nearHand)lastGripY=null;
    if(first){mode=want;blend=1;home=want==='back'?1:0;arm=want==='walk'||want==='trail'?1:0;borne=pose.Lhand.lent&&want==='walk'?1:0;first=false;kept=null;fresh=1}
    else if(want!==mode){
      quiet+=dt;
      if(quiet>.06||want==='back'){
        if(want==='back'){if(home<=0)kept={F:F.clone(),D:D.clone(),grip};quiet=0;mode=want;blend=1;from=null}
        else if(mode==='back'){if(home>=1)kept=null;fresh=kept?0:1;mode=want;tip=null;blend=1;from=null;quiet=0}
        else if(blend>=1){from={F:F.clone(),D:D.clone(),grip,y:0};local(m,_w,from.F);from.D.copy(_d).applyQuaternion(q.setFromAxisAngle(UP,-m.yaw));blend=0;leant=mode==='lean';mode=want;quiet=0;if(mode==='walk'&&!leant)tip=null}
      }
    }else quiet=0;
    let hold=grip;
    if(mode==='back'){
      slung();
      // First his hand is on it, then it goes; in its place, the hand lets go.
      if(home<1&&arm>.80)home=Math.min(1,home+dt/(asked||still?.38:.52)*(home>.17&&home<.60?home>.42&&home<.52?.55:.70:1.13)); // past the bag its foot has the longest way
      if(home>=1){F.copy(hF);D.copy(hD);tip=null;swing=null;S.down=false}
      else if(home>0)hold=carry(home,kept?kept.F:F,kept?kept.D:D,kept?.grip??grip),S.down=false,tip=null;
      else if(kept){F.copy(kept.F);D.copy(kept.D);hold=kept.grip}
    }else{
      if(home>=1){slung();F.copy(hF);D.copy(hD);hold=GRIP.sling;if(arm>.90)home=.999}
      else if(home>0&&(home=Math.max(0,home-dt/.62))===0&&mode==='walk'){walk(m,0);S.stroke(tip.x,tip.y,tip.z,.4)}
      if(home<1){
        hold=mode==='walk'?walk(m,dt):mode==='trail'?trail(m):lean(m,dt);
        if(kept&&fresh<1){fresh=Math.min(1,fresh+dt/.35);const e=smooth(fresh,0,1);hold=mix(kept.grip,hold,e);F.lerpVectors(kept.F,F,e);D.lerpVectors(kept.D,D,e).normalize();if(fresh>=1)kept=null}
        if(home>0){slung();a.copy(F);b.copy(D);hold=carry(home,a,b,hold);if(tip&&home>.12){swing=null;tip=null}S.down=S.down&&home<=0}
      }
    }
    if(blend<1&&from){
      // From his arm it goes away with the hand, not before that has it.
      blend=Math.min(1,blend+dt/(mode==='lean'?.26:.40)*(leant&&arm<.85?0:1));const e=smooth(blend,0,1);a.copy(F);b.copy(D);turn.setFromUnitVectors(UP,from.D);q.setFromUnitVectors(UP,b);
      const g0=from.grip,g1=hold;hold=mix(g0,g1,e);const h0=c.copy(from.D).multiplyScalar(g0).add(from.F).clone(),h1=a.clone().addScaledVector(b,g1);turn.slerp(q,e);D.copy(UP).applyQuaternion(turn);h0.lerp(h1,e);F.copy(D).multiplyScalar(-hold).add(h0);
      if(blend>=1)from=null;
    }
    grip=hold;S.set(F,D);mesh.material.userData.over.value=OVER*smooth(home,.55,1); // in a hand it must not show through the fingers
    // The hand: on it while it is carried, and until it lies in the slings. Nobody else gets it before that.
    // For a gesture in peace it leaves the wood as softly as the mantle lets it go, on one way to where it is wanted; a wall or a jar gets it at once.
    const calmly=!!m.gesture&&!(m.speed>.3);
    const leads=mode==='lean'&&calmly&&blend<.8,carries=mode==='back'?home<1:home>0||mode!=='lean'||leads,goal=carries&&(mode==='back'||home>0||leads||!asked)?1:0; // leads: he leans it there before he lets go
    
    arm=goal?Math.min(1,arm+dt/(mode==='back'?.10:home>=1||blend<1?.30:.16)):Math.max(0,arm-dt/(asked&&mode!=='back'?calmly?.34:.10:home>=1&&!asked?.32:.18));if(asked&&mode!=='back'&&home<=0&&!calmly)arm=Math.min(arm,Math.max(0,arm-dt/.10));
    if(arm>.002){
      const e=smooth(arm,0,1),back_=mode==='back'||home>0?smooth(home>=1?1:home,.23,.32):0,tr=mode==='trail'?blend:from&&mode!=='trail'&&from.grip<.8?1-blend:0;
      const l=pose.Lhand,asks=asked;keep.forEach((k,i)=>was[i].copy(k.q));if(arm<1&&asks)held.set(l.want);S.at(hold,H);
      // Fingers square to the wood, thumb towards its top. Behind him the back of the hand looks at his own back.
      const f=c.set(mix(-.55,-.10,tr),mix(-.62,-1,tr),mix(1,.10,tr)).normalize();if(borne>0)f.lerp(g.set(-.62,.02,.78),smooth(borne,0,1));f.lerp(g.set(-.617,-.15,.307),back_);f.addScaledVector(D,-f.dot(D)*mix(.35,1,Math.max(tr,back_))).normalize();
      // Let the wood cross the palm at the diagonal of the fitted
      // grip. The elbow moves with the mantle as the pole swings.
      const lineUp=mode==='walk'&&!asked&&home<=0?e*smooth(blend,0,1)*smooth(borne,0,1)*smooth(closeGrip,0,1):0;
      if(lineUp){
        a.copy(f).addScaledVector(D,-f.dot(D)).normalize().addScaledVector(D,.34).normalize();
        f.lerp(a,lineUp).normalize();
      }
      // With an empty hand behind him he goes round the bag and not through his hip.
      const bare=home>=1&&arm<1&&!asks;if(bare){pose.hold('L',P1);const s=pose.P('L_UpperArm');P2.set(Math.max(s.x+.215,P1.x),mix(P1.y,H.y,.40),s.z-.30);H.multiplyScalar(e*e).addScaledVector(P2,2*e*(1-e)).addScaledVector(P1,(1-e)**2)}
      pose.reach('L',H,{elbow:g.set(.26,-1,-.55).normalize().lerp(b.set(.508,.225,.525),back_),fingers:f.clone(),thumb:D.clone()});
      // A wrist at its lateral stop cannot turn any farther. Shift the
      // palm by at most 5.8 mm so the pinky and thumb share the load.
      if(lineUp){
        const wrist=pose.list[pose.at.L_Hand];
        q.copy(wrist.Q).multiply(turn.copy(wrist.Q0).invert());
        a.copy(l.palm).applyQuaternion(q);
        const tilt=clamp(a.dot(D),0,.2)*lineUp;
        if(tilt>.004){
          // As the wrist runs out of sideways travel on a stair, let
          // the wood roll across the palm instead of into the fingers.
          const roll=smooth(tilt,.085,.17);
          H.addScaledVector(a,-tilt*.022+.00065*roll)
            .addScaledVector(b.copy(l.along).applyQuaternion(q),tilt*.017+.001*roll);
          pose.reach('L',H,{elbow:g,fingers:f,thumb:D});
        }
      }
      if(e<1){const turned=bare?smooth(arm,0,.40):e;keep.forEach((k,i)=>k.q.copy(was[i].slerp(k.q,turned)));pose.refresh(pose.at.L_UpperArm)}
      // On its way over the back the arm may not reach quite as far as asked, one body more than another: then the wood is where the hand is.
      if(home>0&&home<1){const much=e*smooth(home,0,.10)*smooth(1-home,0,.14);pose.hold('L',a);S.at(hold,b);a.sub(b);if(much>0&&a.lengthSq()<.0225){F.addScaledVector(a,much);S.set(F,D)}}
      if(arm>.45||!asks)pose.clasp('L',radius(hold)*1.05);else if(asks)l.want.set(held);
      // Oppose the shaft with the thumb at its first joint.
      if(lineUp)l.want[19]=Math.min(58,l.want[19]+13*lineUp);
    }
    pose.Lhand.holds=mode==='walk'&&home<=0&&!asked;S.at(HIGH,stick);pose.stick=mode==='walk'&&home<=0?stick:null;
    // Kept in the world, so that a change of mode starts where it was.
    world(m,F,_w);_d.copy(D).applyQuaternion(q.setFromAxisAngle(UP,m.yaw));under(m);
  }
  const held=new Float32Array(pose.Lhand.want.length);
  /** Where it stands it is dark round its foot, the darker the nearer it is. */
  function under(m){
    if(home>=1||lies||far)return;world(m,F,a);const y=floor(m,a.x,a.z),h=(a.y-y)/m.scale;if(h>.07)return;
    const e=smooth(h,.07,-.002);a.y=y;local(m,a,print.position);print.position.y+=.0035;const s=.026+.030*(1-e);print.scale.setScalar(s/.52);spot.material.opacity=.72*e;spot.visible=true;const slope=(m.grade??0)*smooth(m.speed,.2,.8);print.quaternion.setFromUnitVectors(UP,b.set(0,1,-slope).normalize());
  }
  return S;
}
const _w=new V(),_d=new V();
