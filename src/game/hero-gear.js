// What he carries on him: goatskin bag with its strap, the bronze strigil on a thong of its own, the felt cap on his
// belt, footwear, and the staff (hero-staff.js) with two leather slings for it on his back. The bag is one shape with the one
// that is taken from him (living/goatskin-bag.js), its strap is hero-strap.js, the cap hero-cap.js.
//
//   gearFiles() → files
//   buildGear(ctx, files, {wear, surface}) → promise of a part {meshes, parts:{shoes,strap,bag,strigil,cap,staff}, over(surface), bag(on), missing}
// wear: {feet, head, hand}, the numbers of life/wear/catalogue.js (make) with the id, or null
// surface: hero-cloth.js. surface.side −1: the bag hangs on his right hip and its strap runs over the left shoulder. Without it:
//   left hip, right shoulder. What strap, cap and staff lie on is the mesh 'chiton' itself, where it is in each picture.
// over(surface): another tunic is about to lie on him. Promise of a function that lays all of it on that one, called in
//   the moment in which the cloth changes
// bag(on): bag and strap, or neither: once a boy runs off with it
// Under a mantle there is no cap on his belt: it is in the bag then.
// Hung things: mesh.userData {at: where the loop is at rest, length: of the pendulum}
import {loads} from './hero-carry.js';
import * as T from 'three';
import {sewnBag,sewnStrigil,RINGS,TURN} from '../living/goatskin-bag.js';
import {hide,wood,felt,level,leather,contact,watched,stout,joined,Leather,Shell,OVER} from './hero-leather.js';
import {Drape,Strap,tunicOf,LOOP} from './hero-strap.js';
import {buildCap} from './hero-cap.js';
import {footwear,easeToes} from './hero-sandals.js';
import {buildStaff,HIGH} from './hero-staff.js';
import {Press,BELLIES} from './hero-press.js';

const V=T.Vector3,TWIST=Math.PI/2-.35,Y=new V(0,1,0),clamp=T.MathUtils.clamp;
export async function gearFiles(){const [map,grain,hair]=await Promise.all([hide(),wood(),felt()]);return {map,grain,hair}}

export async function buildGear(ctx,{map,grain,hair},{wear,surface}){
  const v=new V(),q=new T.Quaternion(),tilt=new T.Quaternion(),spun=new T.Quaternion(),e=new T.Euler(),low=new V(),on=new V();
  const {root,pose,put,breath,look}=ctx,{height}=look,missing=[],meshes=[],parts={shoes:null},feet=wear.feet,hides=leather(map,{over:OVER});let near=1,yields=0,wide=0,shod=null;
  if(feet&&feet.kind!=='bare'){
    shod=await footwear(ctx,map,feet);parts.shoes=shod.mesh;meshes.push(parts.shoes);await breath();
  }
  const press=new Press(root);
  if(wear.head&&wear.head.kind!=='pilos')missing.push(wear.head.id);

  // ---- bag and strap ----
  const hinge={},G=new Leather(new Shell(),()=>[[0,1]]);sewnBag(G,{strigil:false,hinge});await breath();
  const bag=watched(new T.Mesh(rigid(G.done()).rotateY(TWIST),hides));bag.name='hero-bag';bag.userData={at:new V(),length:.16,casts:true,livingShadow:true,wet:[.62,-.25]}
  // Bag and cap need no thicker shadow. They have the shader of it from the first picture on, plain and with bones, so that neither
  // the staff he buys nor the one mesh at nine metres has to wait for it in the middle of a step: linkMeshes leaves shadows out.
  const liftFlap=makeFlap(bag,hinge);
  bag.customDepthMaterial=stout();root.add(bag);await breath();
  // The strigil hangs from the ring in front, outside the bag.
  const B=new Leather(new Shell(),()=>[[0,1]]);sewnStrigil(B);const strigil=watched(new T.Mesh(rigid(B.done()),hides));strigil.name='hero-strigil';strigil.userData={at:new V(),length:.13,wet:[.80,-.10]};root.add(strigil);
  const strider=wear.hand?.kind==='staff',place=sideOf(surface);hang(place);await breath();
  const band=new Strap(ctx,leather(map,{over:OVER}),contact(.62,OVER-.001),{side:place.side,slings:strider}),strap=band.mesh,dark=band.dark,ends=[new V(),new V()],face=[new V(),new V()];let carried=true,rise=0,mantled=false;strap.userData={wet:[.62,-.25]};
  tabs();await breath();band.settle(ends,face);await breath();
  Object.assign(parts,{strap,bag,strigil});meshes.push(strap,dark,bag,strigil);

  // ---- the cap ----
  const hat=wear.head?.kind==='pilos'?await buildCap(ctx,wear.head.colour,hair,hides):null,cap=hat?.mesh??null,loop=hat?.loop??null;
  if(hat){meshes.push(cap,loop);hat.settle(tunicOf(root));await breath()}
  parts.cap=cap;
  const staff=strider?await buildStaff(ctx,wear.hand,grain):null,lane=staff?new Lane(ctx,band):null;if(staff){staff.rest=lane.held;lane.staff=staff;lane.settle(tunicOf(root))}parts.staff=staff?.mesh??null;if(staff)meshes.push(...staff.meshes);else if(wear.hand)missing.push(wear.hand.id);

  // ---- all of it as one, from nine metres on ----
  // The strap is made once for all garments, so this is too.
  await breath();const one=joined([...staff?[[staff.mesh,'staff',staff.mesh.userData.levels[2]]]:[],...parts.shoes?[[parts.shoes,'body']]:[],...cap?[[cap,'body'],[loop,'body']]:[],[strap,'bag'],[bag,'bag'],[strigil,'bag']]);
  const far=watched(put(one.geometry,leather(map,{over:OVER}),'hero-far',one.skeleton));far.userData={wet:[.62,-.25]};far.customDepthMaterial=stout();parts.far=far;
  const single=meshes.filter(m=>!staff?.meshes.includes(m)),borne=[bag,strap,dark,strigil];meshes.push(far);
  /** What is drawn follows from how far away he is, whether he has the bag, and whether the staff is away. */
  function show(){
    for(const m of single)m.visible=near<2&&(carried||!borne.includes(m))&&!(mantled&&(m===cap||m===loop));staff?.detail(near);far.visible=far.castShadow=far.userData.castShadow=near===2;reach();
  }
  function reach(){const {staff:s=[0,0],bag:b}=one.geometry.userData.groups,from=staff?.lies?s[1]:0;one.geometry.setDrawRange(from,(carried?b[0]+b[1]:b[0])-from)}

  // How each hangs: `calm` damps it, `wide` is as far as it can go outwards and to the sides, `from` another thing that it hangs on.
  const hung=[{m:bag,thick:.034,calm:9,wide:[.7,.5]},{m:strigil,thick:.014,calm:5,wide:[.8,.6],from:bag,ring:new V()},...cap?[{m:cap,thick:.012,calm:16,wide:[.35,.20],still:true}]:[]].map(w=>({a:[0,0],s:[0,0],get at(){return this.m.userData.at},get out(){return this.m.userData.out},get turn(){return this.m.userData.turn??0},p:new V(),v:new V(),old:null,push:-.04,...w}));
  let carrySpeed=0,carryLevel=null;
  const part={meshes,parts,missing,hung,band,
    detail(n){near=n;if(n<2)for(const m of [parts.shoes,bag,strap,strigil,cap,loop])if(m?.geometry.userData.levels)level(m.geometry,n);show()},
    /** Before the clothes are laid on him: all that moves his bones. His toes in the shoe, his hands on what he carries and on the staff,
     *  his arm round the bag where it hung in the last picture. Later, an arm would leave its sleeve. */
    before(dt,motion){
      if(shod){easeToes(pose,feet.kind==='boot'?.70:.88,shod.feet);shod.follow(dt,motion)}else easeToes(pose,9)
      if(motion?.jolt?.hero?.embodied&&loads[motion.jolt.hero.held?.id]){
        const y=pose.P('Spine2').y;
        carryLevel=carryLevel==null?y:carryLevel+(y-carryLevel)*(1-Math.exp(-9*dt));
        carrySpeed+=(Math.min(1,motion.speed/1.8)-carrySpeed)*(1-Math.exp(-7*dt));
      }else{carrySpeed=0;carryLevel=null}
      {const way=root.children.find(m=>m.userData.way);if(way)way.userData.way(seat);else seat()} // while he lifts it or sets it down: hero-lift.js
      if(lane)lane.over=mantled?.017:0;lane?.look(dt);staff?.follow(dt,motion);if(carried)roundTheBag(dt);
    },
    follow(dt,motion){
      press.free();band._free();const pel=pose.list[pose.at.Pelvis];q.copy(pel.Q).multiply(tilt.copy(pel.Q0).invert());if(near===2)reach();
      for(const w of hung)swing(w,dt,motion,pel);
      const wool=root.children.find(m=>m.name==='hero-mantle'&&m.visible),under=!!wool;if(under!==mantled){mantled=under;show()}if(lane)lane.bare=!wool?.userData.back;band.wool=!!wool?.userData.back;
      if(hat&&!mantled)hat.lie(dt,hung.at(-1).a,near);
      band.calm=!(motion.speed>2.2*motion.scale);tabs();if(carried)pull(dt);if(near<2&&!mantled&&hat)hat.hold(press);if(lane){lane.lie(dt,near<2?[press.net('chiton'),mantled&&press.net('hero-mantle')].filter(Boolean):[]);lane.slings(dt,carried)}
      const action=motion.jolt?.hero?.gesture;
      const t=action?.piece?action.t:0;
      liftFlap(T.MathUtils.smoothstep(t,2.18,2.72)*(1-T.MathUtils.smoothstep(t,2.99,3.44)));
      if(near<2&&mantled)giveWay();
    },
    reset(){liftFlap(0);wide=0;rise=0;for(const w of hung){w.old=null;w.a=[0,0];w.s=[0,0];w.v.set(0,0,0)}staff?.reset();shod?.reset();band.reset();hat?.reset();lane?.reset()},
    resume(old){for(const w of hung){const o=old.hung?.find(o=>o.m.name===w.m.name);if(o){w.a=o.a.slice();w.s=o.s.slice();w.v.copy(o.v);w.old=o.old?.clone()??null}}part.bag(old.carries());if(staff&&old.staff)staff.resume(old.staff)},
    bag(on){carried=!!on;band.reset();show()},carries:()=>carried,staff,
    async over(next){
      const to=sideOf(next);
      return ()=>{if(to.side!==bag.userData.side){hang(to);band.side=to.side}
        const at=bag.position.clone(),turned=bag.quaternion.clone();bag.position.copy(to.at);bag.quaternion.setFromAxisAngle(Y,to.turn);tabs();band.settle(ends,face);bag.position.copy(at);bag.quaternion.copy(turned);
        const mesh=tunicOf(root);hat?.settle(mesh);lane?.settle(mesh)};
    },
    dispose(){band.dispose();one.skeleton.dispose();for(const m of [far,bag,cap])m?.customDepthMaterial.dispose();cap?.skeleton.dispose();staff?.dispose();shod?.dispose()}};
  strap.userData.strap=band;bag.userData.spun=spun;part.detail(1);return part;

  /** Where the two tabs of the bag hold the rings now, the front one first, and which way they look. */
  function tabs(){
    spun.copy(bag.quaternion).multiply(_q.setFromAxisAngle(Y,TWIST));
    // The tab goes with the pull of the ring a little: it is hide too.
    const k=place.first;RINGS.forEach((r,i)=>{const n=i===k?0:1;ends[n].fromArray(r).applyQuaternion(spun).add(bag.position);face[n].set(Math.sign(r[0])*Math.sin(TURN),0,Math.cos(TURN)).applyQuaternion(spun)});
  }
  /** The strap is as long as it is. What its way over him grows by, when he stoops, the bag comes up by. */
  function pull(dt){
    const was=band.fresh;if(!band.pull(dt,ends,face,near===2?2:near))return;
    const more=(band.length-band.rest)*.5;if(was)rise=0;else rise=clamp(rise+more*(1-Math.exp(-(more>0?22:9)*dt)),-.035,.10);
  }

  /**
   * What hero.js has put in his hands (hold(id)) and does not sit there yet. Whatever has handles is held by them: the water jar
   * and the oil jar by the two at their sides, before the belly. The jug lies in his left hand, that has it from
   * below, and his right hand has its handle.
   * The bowl of coals and the clay lie in both hands, from the sides and from below. All of it stays level.
   */
  // Both hands follow the same vessel. The elbows absorb some chest
  // bounce and the load comes in towards the ribs as he picks up speed.
  function seat(){
    const thing=root.children.find(m=>m.name==='hero-held'),load=thing?.userData.load;if(staff)staff.laden=!!load&&load!=='wood'&&load!=='billet';if(!load)return;
    if(load==='wood')return hanging(thing);
    const chest=pose.list[pose.at.Spine2];tilt.copy(chest.Q).multiply(spun.copy(chest.Q0).invert());
    // Over the mantle he holds it farther from him, by as much as that is thick.
    if(mantled&&load in BELLIES)thing.position.add(low.set(0,0,FOLDS).applyQuaternion(tilt));const out=mantled?FOLDS:0;
    const profile=loads[load];
    let lift=0,draw=0;
    if(profile&&carryLevel!=null){
      lift=carrySpeed*(profile.up+clamp((carryLevel-chest.P.y)*profile.absorb,-.024,.024));
      draw=carrySpeed*profile.inward;
    }
    if(load==='hydria'){
      for(const [side,s] of [['R',-1],['L',1]]){
        if(side==='L'&&pose.Lhand.asked&&!pose.Lhand.lent)continue; // a gesture has that hand
        low.set(s*.194,-.345+lift,.315+out).applyQuaternion(tilt).add(chest.P);
        pose.reach(side,low,{elbow:v.set(s*.80,-.70,-.45).applyQuaternion(tilt),fingers:on.set(-s*.30,-.10,1).applyQuaternion(tilt),thumb:_t.set(-s*.12,1,.05).applyQuaternion(tilt)});pose.clasp(side,.0115);
      }
      // It stays upright: water is in it. Its middle is under the handles, 30 cm over its foot.
      thing.position.set(0,-.345+lift,.315+out).applyQuaternion(tilt).add(chest.P);thing.quaternion.setFromAxisAngle(Y,yawOf(tilt)+Math.PI); // its third handle, for pouring, away from him
      thing.position.sub(low.set(-.10,-.012,-.155).applyQuaternion(thing.quaternion)); // where film-loads.js has hung it for one hand
    }else if(load==='pot'){
      // A gesture has taken one of the hands away from it: then it stays as it is.
      if(pose.hold('L',low).distanceTo(thing.position)>.17+out||pose.hold('R',low).distanceTo(thing.position)>.17+out)return;
      const yaw=yawOf(tilt);thing.position.set(.010,-.190,.285+out).applyQuaternion(tilt).add(chest.P);thing.quaternion.setFromAxisAngle(Y,yaw);
      if(carryLevel!=null){
        thing.position.y+=lift;
        thing.position.z-=draw;
      }
      pose.lay('L');
      grasp(thing,'R',{at:[-.1335,.094,.004],elbow:[-.85,-.55,-.25],fingers:[.40,-.12,1],thumb:[.12,1,.05],r:.0112});
      thing.quaternion.setFromAxisAngle(Y,yaw-Math.PI/2); // its handle to his right
    }else if(load==='oil'){
      thing.position.add(low.set(0,-.120+lift,.030-draw).applyQuaternion(tilt));
      for(const [side,s] of [['R',-1],['L',1]])grasp(thing,side,{at:[s*.1175,.150,0],elbow:[s*.80,-.70,-.45],fingers:[-s*.30,-.10,1],thumb:[-s*.18,1,.05],r:.0115});
      thing.quaternion.multiply(_q.setFromAxisAngle(Y,Math.PI/2));
    }else if((mantled||lift||draw)&&(load==='coals'||load==='lump')){
      thing.position.y+=lift;thing.position.z-=draw;
      pose.lay('L');pose.lay('R');
    }
  }
  /** A hand to a place on the thing it holds, all in the space of the thing: the middle of the fist, fingers, thumb, how thick it is there. */
  function grasp(thing,side,{at,elbow,fingers,thumb,r}){
    const Q=thing.quaternion;low.fromArray(at).applyQuaternion(Q).add(thing.position);
    pose.reach(side,low,{elbow:v.fromArray(elbow).applyQuaternion(Q),fingers:on.fromArray(fingers).applyQuaternion(Q),thumb:_t.fromArray(thumb).applyQuaternion(Q)});pose.clasp(side,r);
    if(r>.05)pose[side+'hand'].want.set(WIDE,16); // nobody's thumb goes round a belly: it lies up along the wall
  }
  /**
   * The arm on the side of the bag swings past it, not through it: as much farther out from the shoulder as bag and strigil need.
   * It goes out before the hand is there and comes back slowly, so while he walks it stays out. A hand that has something to do
   * goes its own way.
   */
  function roundTheBag(dt){
    const side=bag.userData.side,s=side<0?'R':'L',[ox,oz]=bag.userData.out,busy=s==='L'?staff?.arm??0:0,free=!pose[s+'hand'].asked&&busy<.5;let need=0;
    if(free){
      const top=pose.P(s+'_UpperArm'),fist=pose.hold(s,low),wrist=pose.P(s+'_Hand'),elbow=pose.P(s+'_Forearm');spun.copy(bag.quaternion).multiply(_q.setFromAxisAngle(Y,TWIST));const sign=Math.sign(v.set(0,0,1).applyQuaternion(spun).dot(on.set(ox,0,oz)))||1;tilt.copy(spun).invert();
      for(let k=0;k<4;k++){
        if(k===0)v.copy(fist);else if(k===1)v.copy(fist).sub(wrist).multiplyScalar(.9).add(fist);else if(k===2)v.copy(wrist);else v.copy(wrist).lerp(elbow,.35);
        const lever=Math.max(.2,top.y-v.y);v.sub(bag.position).applyQuaternion(tilt);
        // The pouch, and before it the strigil, that hangs lower.
        const f=Math.max(1-(v.x/.135)**2-((v.y+.10)/.170)**2,1-((v.x+.100)/.075)**2-((v.y+.15)/.200)**2);if(f<=0)continue;
        need=Math.max(need,(ROOM*Math.min(1,Math.sqrt(1.9*f))-v.z*sign)/lever);
      }
    }
    need=Math.min(need,.34);wide+=(need-wide)*(dt>0?1-Math.exp(-(need>wide?26:free?.8:14)*dt):0);
    if(wide>.002)pose.bend(s+'_UpperArm',on.set(-oz,0,ox).normalize(),wide*(1-busy));
  }
  /** Mantle and things in one place: the cloth gives way, behind what he holds and under what lies on it. */
  function giveWay(){
    const net=press.net('hero-mantle');if(!net)return;const thing=root.children.find(m=>m.name==='hero-held'),load=thing?.userData.load;
    if(load in BELLIES)press.behind(net,load,thing,pose.P('Spine1'));
    // The bag hangs under it on its strap, and it falls over the bag: flap, ring and strigil do not come through.
    if(carried){
      spun.copy(bag.quaternion).multiply(_q.setFromAxisAngle(Y,TWIST));const [ox,oz]=bag.userData.out,s=Math.sign(_f.set(0,0,1).applyQuaternion(spun).dot(_t.set(ox,0,oz)))||1;_x.set(1,0,0).applyQuaternion(spun);_y.set(0,1,0).applyQuaternion(spun);
      _x.multiplyScalar(_t.set(0,0,-1).applyQuaternion(q).dot(_x)<0?-1:1);press.round(net,bag.position,_f.multiplyScalar(s),_x,_y,[.060,.125],[-.225,.075],-.100);
    }
    // On his back the staff lies on it. Pressed in square to the wood: straight into him it would go farther the more the wood leans.
    if(staff&&staff.home>=1&&!staff.by)press.clear(net,lane.foot,lane.C,lane.along,_f.copy(lane.along).multiplyScalar(lane.O.dot(lane.along)).sub(lane.O).normalize(),[-.13,.13,0,HIGH],-.17,a=>.014-.6*Math.max(0,Math.abs(a)-.016));
  }
  /** The bundle hangs from his fist by its cord, a hand's breadth off the skirt: the arm is held out for that and swings less. */
  function hanging(thing){
    const pel=pose.list[pose.at.Pelvis];tilt.copy(pel.Q).multiply(spun.copy(pel.Q0).invert());
    pose.hold('R',low).sub(pel.P).applyQuaternion(spun.copy(tilt).invert());low.x=Math.min(low.x,-.410);low.z=.035+.40*(low.z-.035);low.y=Math.max(low.y,-.150);low.applyQuaternion(tilt).add(pel.P);low.x=Math.min(low.x,pose.P('R_Calf').x-.240); // nor against his knee when he stands bent
    
    pose.reach('R',low,{elbow:v.set(-.75,.05,-.65).applyQuaternion(tilt),fingers:on.set(.10,-1,.10).applyQuaternion(tilt),thumb:_t.set(.10,.10,1).applyQuaternion(tilt)});pose.clasp('R',.008);
    pose.hold('R',thing.position);
  }
  function hang({side,at,turn}){
    Object.assign(bag.userData,{side,turn,out:[side*.94,.34]});bag.userData.at.copy(at);bag.position.copy(at);bag.quaternion.setFromAxisAngle(Y,turn);
    const r=RINGS.map(([x,y,z])=>new V(x*1.04,y-.012,z).applyQuaternion(_q.setFromAxisAngle(Y,TWIST+turn)));place.first=r[0].z>r[1].z?0:1;strigil.userData.ring=r[place.first];strigil.userData.at.copy(r[place.first]).add(at);Object.assign(strigil.userData,{out:[side*.94,.34],turn:side*-.35}); // its blade curls forward, not into the hand that hangs beside it
  }

  // Hung from one point: it lags when that point speeds up, and hip, thigh and cloth stop it.
  function swing(w,dt,motion,pel){
    const {length}=w.m.userData,[ox,oz]=w.out;
    if(w.from)v.copy(w.m.userData.ring).applyQuaternion(spun.copy(w.from.quaternion).multiply(tilt.setFromAxisAngle(Y,-(w.from.userData.turn??0)))).add(w.from.position);else{v.copy(w.at).sub(pel.P0).applyQuaternion(q).add(pel.P);if(w.m===bag)v.addScaledVector(_t.set(0,1,0).applyQuaternion(q),rise)}
    if(!w.still)w.m.position.copy(v);
    motion.toWorld(v.x,v.z,w.p);w.p.y=motion.y+v.y*height;
    if(w.old&&dt>0){
      const vx=(w.p.x-w.old.x)/dt,vy=(w.p.y-w.old.y)/dt,vz=(w.p.z-w.old.z)/dt,cl=x=>clamp(x,-45,45),ax=cl((vx-w.v.x)/dt),az=cl((vz-w.v.z)/dt),up=clamp((vy-w.v.y)/dt,-7,24);
      const s=Math.sin(motion.yaw),c=Math.cos(motion.yaw),side=ax*c-az*s,fore=ax*s+az*c,g=(9.8+up)/length;
            for(let n=0;n<3;n++){
        const h=dt/3;
        w.s[0]+=(-g*w.a[0]+fore/length*.6-w.calm*w.s[0])*h;w.s[1]+=(-g*w.a[1]-side/length*.6-w.calm*w.s[1])*h;
        w.a[0]+=w.s[0]*h;w.a[1]+=w.s[1]*h;
        // The hip stops it on the inner side, and the cloth over it. +a[1] takes it to +x, +a[0] to −z.
        const lift=w.a[1]*ox-w.a[0]*oz;if(lift<w.push){const by=w.push-lift,sp=w.s[1]*ox-w.s[0]*oz;w.a[1]+=by*ox;w.a[0]-=by*oz;if(sp<0){w.s[1]-=1.2*sp*ox;w.s[0]+=1.2*sp*oz}}
        // No farther than such a thing goes: outwards, and to either side.
        const o=w.a[1]*ox-w.a[0]*oz,t=w.a[1]*oz+w.a[0]*ox,o1=Math.min(o,Math.max(w.wide[0],w.push)),t1=clamp(t,-w.wide[1],w.wide[1]);
        if(o1!==o||t1!==t){w.a[1]=o1*ox+t1*oz;w.a[0]=-o1*oz+t1*ox;w.s[0]*=.3;w.s[1]*=.3}
      }
      w.v.set(vx,vy,vz);
    }
    // The thigh comes up against it: a post with cloth round it, from the hip to the knee.
    if(!w.still){
      const A=pose.P((w.at.x>0?'L':'R')+'_Thigh'),B=pose.P((w.at.x>0?'L':'R')+'_Calf');
      low.set(Math.sin(w.a[1]),-1,-Math.sin(w.a[0])).multiplyScalar(length*.8).add(v);on.copy(B).sub(A);const t=clamp(low.clone().sub(A).dot(on)/on.lengthSq(),0,1);on.multiplyScalar(t).add(A);low.sub(on);low.y=0;
      const far=low.length(),need=.112-.030*t+w.thick;
      if(far<need&&far>1e-4){const by=Math.min(.6,(need-far)/(length*.8)),dx=low.x/far,dz=low.z/far,sp=w.s[1]*dx-w.s[0]*dz;w.a[1]+=by*dx;w.a[0]-=by*dz;if(sp<0){w.s[1]-=sp*dx;w.s[0]+=sp*dz}}
    }
    (w.old??=new V()).copy(w.p);if(w.still)return;
    w.m.quaternion.setFromEuler(e.set(w.a[0],0,w.a[1])).multiply(tilt.setFromAxisAngle(Y,yawOf(q)));if(w.turn)w.m.quaternion.multiply(spun.setFromAxisAngle(Y,w.turn));
  }

}
/**
 * Where the staff lies on his back: its foot behind his right knee, its top behind his left shoulder and well off his head, on
 * whatever the cloth does there in this picture. Two slings hold it, one on the strap and one on the belt; empty they lie flat.
 * (Conjecture: nothing of the kind is attested; travellers are drawn with the staff in hand.)
 */
class Lane{
  constructor(ctx,band){
    Object.assign(this,{ctx,band,staff:null,a:0,b:0,over:0,fresh:true,inn:0});this.B=new V();this.D=new V(0,1,0);this.O=new V(0,0,-1);this.C=new V(1,0,0);this.low=0;this.lift=.012;
    this.held=(foot,along)=>{along.copy(this.along);foot.copy(this.foot)};this.along=new V(0,1,0);this.foot=new V();
  }
  settle(mesh){
    // Its line at rest: across the strap between the shoulder blades, over the belt right of the spine.
    const {band}=this,s=band.side,at=new V();this.lean=s>0?.60:.46;let best=9;for(let k=band.top+4;k<band.p.length/3-12;k++){const d=Math.abs(band.stand[3*k+1]-(s>0?1.235:1.300));if(d<best){best=d;this.node=k;at.fromArray(band.stand,3*k)}}
    const x=y=>at.x+.006+(y-at.y)*this.lean;this.A0=new V(x(1.28),1.28,-.12);this.B0=new V(x(1.045),1.045,-.12);this.deep=HIGH-(1.545-1.045)*Math.hypot(1,this.lean);
    const lane=p=>{lane.high=-p.z;const c=(p.x-x(p.y))/Math.hypot(1,this.lean);return p.z>-.02||p.y<.62||p.y>1.53||Math.abs(c)>.046?-1:Math.floor((p.y-.6)/.021)*8+Math.floor((c+.046)/.0155)};
    this.drape=new Drape(mesh,this.ctx.pose,lane);this.fresh=true;
  }
  reset(){this.fresh=true;this.inn=0;this.seen=null}
  /** Before the staff moves: what line the slings would have it on now. */
  look(dt){
    const {pose}=this.ctx,{A0,B0,B,D,O,C,drape}=this,up=pose.list[pose.at.Spine1],pel=pose.list[pose.at.Pelvis];
    carry(up,A0,_a);carry(pel,B0,B);D.copy(_a).sub(B).normalize();O.set(0,0,-1).applyQuaternion(_q.copy(up.Q0).invert()).applyQuaternion(up.Q).add(_f.set(0,0,-1).applyQuaternion(_q.copy(pel.Q0).invert()).applyQuaternion(pel.Q));O.addScaledVector(D,-O.dot(D)).normalize();C.crossVectors(D,O);
    const of=this.fresh?1:this.staff?.home>0?2:4,P=drape.now(this.turn=((this.turn??0)+1)%of,of),n=drape.n;let m=0;this.low=-.2;
    for(let k=0;k<n;k++){const X=P[3*k]-B.x,Y=P[3*k+1]-B.y,Z=P[3*k+2]-B.z,c=X*C.x+Y*C.y+Z*C.z;if(Math.abs(c)>.024)continue;const s=X*D.x+Y*D.y+Z*D.z,h=X*O.x+Y*O.y+Z*O.z-c*c*14;if(s<-this.deep-.02||s>.6)continue;_s[m]=s;_h[m++]=h;if(Math.abs(s-this.lift)<.030)this.low=Math.max(this.low,h)}
    let a=0,b=0,best=9;for(let t=-.30;t<=.241;t+=.03){let z=-9;for(let i=0;i<m;i++)z=Math.max(z,_h[i]-t*_s[i]);const cost=z+t*.10+Math.abs(t)*.055;if(cost<best){best=cost;a=z;b=t}}
    if(m<4){a=.02;b=0}
    if(this.fresh){this.a=a;this.b=b;this.fresh=false}else if(!this.laid){this.a+=(a-this.a)*(1-Math.exp(-(a>this.a?45:10)*dt));this.b+=(b-this.b)*(1-Math.exp(-16*dt))}
    this.line(this.a+(this.laid?0:this.over));
  }
  /** On what the cloth does in this very picture, tunic and mantle, now that it is laid: he bends in a climb, and the mantle is thick here and thin there.
   *  Sinks in it does not at all, what gives way under it it follows in a few pictures. */
  lie(dt,nets){
    const {staff,B,D,O,C}=this;if(!nets.length||staff.by||!(staff.home>0)){this.laid=false;return}
    const aside=this.along.dot(C)/Math.max(.5,this.along.dot(D)),bins=this.bins??=new Float64Array(64);bins.fill(-9);
    for(const {data} of nets)for(let i=0;i<data.length;i+=4){
      const Y=data[i+1];if(Y<.05)continue;const x=data[i]-B.x,y=Y-B.y,z=data[i+2]-B.z,s=x*D.x+y*D.y+z*D.z;if(s<-this.deep-.01||s>HIGH-this.deep+.01)continue;
      const c=x*C.x+y*C.y+z*C.z-aside*s;if(c>.020||c<-.020)continue;const h=x*O.x+y*O.y+z*O.z-c*c*28;if(h<-.16)continue;const k=Math.floor((s+this.deep+.02)/.021);if(h>bins[k])bins[k]=h}
    const at=k=>(k+.5)*.021-this.deep-.02,top=t=>{let z=-9;for(let k=0;k<64;k++)if(bins[k]>-9)z=Math.max(z,bins[k]-t*at(k));return z};
    let b=0,best=9;for(let t=-.30;t<=.241;t+=.03){const z=top(t);if(z<-8)return;const cost=z+t*.10+Math.abs(t)*.055;if(cost<best){best=cost;b=t}}
    if(!this.laid){this.laid=true;this.a+=this.over}this.b+=(b-this.b)*(1-Math.exp(-16*dt));this.line(this.a);
    // His head may have turned it out of that line: it bears where it is now.
    const a=top(this.along.dot(O)/this.along.dot(D));this.a=staff.home>=1&&a>this.a?a:this.a+(a-this.a)*(1-Math.exp(-50*dt));if(staff.home>=1)this.a=Math.min(this.a,a+.01);this.line(this.a);
    if(staff.home>=1)staff.set(this.foot,this.along);
  }
  line(a){
    const {pose}=this.ctx,{B,D,O}=this;this.along.copy(D).addScaledVector(O,this.b).normalize();this.mid=_o.copy(B).addScaledVector(O,a+.0125);
    // Twelve centimetres of air between it and his hair: it leans out over the left shoulder for that.
    const skull=_c.copy(pose.P('Head'));skull.addScaledVector(_f.set(0,1,0).applyQuaternion(_q.copy(pose.list[pose.at.Head].Q0).invert()).applyQuaternion(pose.Q('Head')),.075);
    for(let k=0;k<2;k++){const t=clamp(_f.copy(skull).sub(this.mid).dot(this.along),.1,HIGH-this.deep);_t.copy(this.mid).addScaledVector(this.along,t);const d=_t.distanceTo(skull),need=.235-d;if(need>0){_f.copy(_t).sub(skull).multiplyScalar(need/d);this.along.multiplyScalar(t).add(_f).normalize()}}
    this.foot.copy(this.along).multiplyScalar(-this.deep).add(this.mid);
  }
  /** How far above its foot on the skirt the belt runs that he has on now: asked once for each belt, when it has come to lie. */
  height(){
    if(this.belt?.parent&&--this.wait)return;const {root}=this.ctx;if(!this.belt?.parent){this.belt=root.getObjectByName('hero-belt')??root;this.wait=12;return}const {belt}=this;if(!belt.isMesh)return;root.updateMatrixWorld(true);belt.skeleton?.update();const p=belt.geometry.attributes.position,{B,C,D,O}=this;let lo=9,hi=-9;
    for(let i=0;i<p.count;i++){root.worldToLocal(belt.getVertexPosition(i,_f).applyMatrix4(belt.matrixWorld)).sub(B);if(Math.abs(_f.dot(C))>.02||_f.dot(O)<-.09)continue;const s=_f.dot(D);if(Math.abs(s)<.07){lo=Math.min(lo,s);hi=Math.max(hi,s)}}
    if(hi>lo)this.lift=(lo+hi)/2;
  }
  /** After the strap is pulled: both slings, round the staff if it is there. */
  slings(dt,carried){
    const {band,staff,along}=this,{pose}=this.ctx,full=staff.home>=1&&!staff.by;this.height();this.inn+=((full?1:0)-this.inn)*(1-Math.exp(-(full?30:14)*dt));
    // Under a mantle an empty loop is only a lump: there it is not drawn. It goes and comes while the wool moves over it.
    const lies=this.bare===false;this.seen=Math.max(0,Math.min(1,(this.seen??(lies?0:1))+(lies?-dt:dt)/.15));
    for(const k of [0,1]){
      const p=_p[k],out=_t;
      if(k===0){band.at(this.node,p,_c,out);p.addScaledVector(out,.0030)}else{const pel=pose.list[pose.at.Pelvis];p.copy(this.B).addScaledVector(this.D,this.lift).addScaledVector(this.O,this.low+.0015);out.copy(this.O);_c.set(1,0,0).applyQuaternion(_q.copy(pel.Q0).invert()).applyQuaternion(pel.Q)}
      // Its face from the cloth, its length along the wood; empty it lies flat along the strap and along the belt that it is sewn to.
      _y.copy(along).addScaledVector(out,-along.dot(out)).normalize();_x.crossVectors(_y,out);let high=.30,wide=1;
      // It reaches for the wood as far as a loop of hide does. What his hand takes out of it goes without it: drawn after it, it stood off him like a spike.
      const far=staff.at(_f.copy(p).sub(staff.foot).dot(along),_a).distanceTo(p),e=this.inn*(1-clamp((far-.07)/.03,0,1));
      if(e<.99){_c.addScaledVector(out,-_c.dot(out)).normalize();if(_c.dot(_x)<0)_c.negate();_x.lerp(_c,1-e).normalize();_y.crossVectors(out,_x)}
      if(e>.01){const s=_f.copy(p).sub(staff.foot).dot(along);staff.at(s,_a);_f.copy(_a).sub(p);const h=Math.max(.012,_f.dot(out)),side=clamp(_f.dot(_x),-.05,.05);p.addScaledVector(_x,side*e);high+=(h/LOOP-high)*e;wide+=(1-wide)*e}
      const M=band.slings[k].matrix.elements,on=k||carried?Math.max(e,this.seen):0;M[0]=_x.x*wide*on;M[1]=_x.y*wide*on;M[2]=_x.z*wide*on;M[4]=_y.x*on;M[5]=_y.y*on;M[6]=_y.z*on;M[8]=out.x*high*on;M[9]=out.y*high*on;M[10]=out.z*high*on;M[12]=p.x;M[13]=p.y;M[14]=p.z;band.slings[k].matrixWorldNeedsUpdate=true;
    }
  }
}
/** A place that goes with one bone, where the pose has it now. */
const carry=(b,p,out)=>out.copy(p).sub(b.P0).applyQuaternion(_q.copy(b.Q0).invert()).applyQuaternion(b.Q).add(b.P);
const ROOM=.076,FOLDS=.035,WIDE=[40,16,2,6,5],_q=new T.Quaternion(),_t=new V(),_f=new V(),_a=new V(),_c=new V(),_o=new V(),_x=new V(),_y=new V(),_p=[new V(),new V()],_s=new Float64Array(512),_h=new Float64Array(512),yawOf=q=>{_f.set(0,0,1).applyQuaternion(q);return Math.atan2(_f.x,_f.z)};
const sideOf=s=>{const side=s?.side===-1?-1:1;return {side,at:new V(.222*side,.945,-.062),turn:side>0?0:-2*TWIST,first:0}};
/** Such a geometry for a mesh without bones. */
const rigid=g=>{g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');return g};


// Rotate just the sewn cover, its lining, hem and loose loop. The
// toggle stays on the pouch. Always read the closed shape so the
// leather returns exactly to its rest position, even after a cut.
function makeFlap(bag,{face,edge,loop,end}){
  const {position,normal}=bag.geometry.attributes;
  const axis=new V(1,0,0).applyAxisAngle(Y,TWIST);
  const pivot=new V(0,-.003,-.018).applyAxisAngle(Y,TWIST);
  const v=new V(),q=new T.Quaternion();
  let last=0,rest;
  const tab=bag.userData.coverTab=new V();
  const tip=new V(0,-.120,.046).applyAxisAngle(Y,TWIST);
  tab.copy(tip);
  return amount=>{
    if(amount===last)return;
    if(!rest){
      rest=[];
      for(let i=face;i<end;i++){
        if(i===edge)i=loop;
        rest.push([i,new V().fromBufferAttribute(position,i),new V().fromBufferAttribute(normal,i)]);
      }
    }
    q.setFromAxisAngle(axis,-2.28*amount);
    tab.copy(tip).sub(pivot).applyQuaternion(q).add(pivot);
    for(const [i,p,n] of rest){
      v.copy(p).sub(pivot).applyQuaternion(q).add(pivot);
      position.setXYZ(i,v.x,v.y,v.z);
      v.copy(n).applyQuaternion(q);
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    position.needsUpdate=normal.needsUpdate=true;
    last=amount;
  };
}
