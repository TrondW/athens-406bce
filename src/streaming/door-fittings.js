import {BoxGeometry,CylinderGeometry,ExtrudeGeometry,LatheGeometry,Shape,TorusGeometry,Vector2,Vector3,Quaternion} from 'three/webgpu';
import {wickFlame} from './attic-ware.js';
import {doorway,leafProgress} from './workshop-layout.js';
import {timberBoard} from './timber-fittings.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// x,z are measured from the centre of the threshold. Project the walker
// onto each actual moving rectangle, including its free end.
function leafClearance(x,z,side,t){
  const {width,inset,hinge,leaf,left,right,halfDepth}=doorway;
  const dx=x-side*(width/2-hinge),dz=z+inset;
  const a=t*(side<0?left:right),c=Math.cos(a),s=Math.sin(a);
  const u=-side*(dx*c-dz*s),v=dx*s+dz*c;
  return Math.max(0,-u,u-leaf)**2+Math.max(0,Math.abs(v)-halfDepth)**2;
}

// Match the 42 cm radius used by the walking controller. A closing
// request can wait for the full arc, so that a person passing between
// the leaves still has enough room to complete the step.
const walkerRadius=.42;
function inSweep(x,z){
  const {width,hinge,inset,leaf,halfDepth,left,right}=doorway;
  for(const side of [-1,1]){
    const u=width/2-hinge-side*x,v=-z-inset;
    const a=Math.atan2(v,u);
    if(a>=0&&a<=(side<0?left:-right)&&Math.hypot(u,v)<Math.hypot(leaf,halfDepth)+walkerRadius)
      return true;
    if(Math.min(leafClearance(x,z,side,0),leafClearance(x,z,side,1))<walkerRadius**2)
      return true;
  }
  return false;
}

export function poseDoor(entry,t,velocity=0){
  entry.doorOpenT=t;
  entry.doorVelocity=velocity;
  if(t===1||(!t&&!entry.forceOpen))entry.pushedLeaf=0;
  entry.shell.leftDoor.rotation.y=leafProgress(entry,-1,t)*doorway.left;
  entry.shell.rightDoor.rotation.y=leafProgress(entry,1,t)*doorway.right;
}

// Exact critically damped motion, including a reversal before the leaf
// reaches its stop. Retain the player's clearance through the swing so a
// low frame rate can't push the walker through the threshold.
export function swingDoor(entry,dt,x,z){
  const t=entry.doorOpenT,target=entry.forceOpen?1:0;
  if(t===target&&!entry.doorVelocity){
    // A second press can cancel during the approach, before any swing.
    if(entry.pushedLeaf)entry.pushedLeaf=0;
    return;
  }
  if(t===1&&!target&&inSweep(x,z))return;
  const rate=entry.forceOpen?8:6.4,damping=Math.exp(-rate*dt);
  const v=entry.doorVelocity??0,change=(v+rate*(t-target))*dt;
  let next=target+(t-target+change)*damping,speed=(v-rate*change)*damping;
  if(Math.abs(target-next)<.0006||next<0||next>1){
    next=Math.max(0,Math.min(1,Math.round(next)));
    speed=0;
  }
  if(Math.abs(x)<1.5&&z<.5&&z>-1.6){
    // The following leaf can move at 1.5 times the leading speed.
    const n=Math.ceil(Math.abs(next-t)*(entry.pushedLeaf?1.5:1)/.032);
    for(let i=1;i<=n;i++){
      const a=t+(next-t)*i/n;
      for(const side of [-1,1]){
        const gap=leafClearance(x,z,side,leafProgress(entry,side,a));
        if(gap<walkerRadius**2&&gap<leafClearance(x,z,side,leafProgress(entry,side,t)))
          return poseDoor(entry,t+(next-t)*(i-1)/n);
      }
    }
  }
  poseDoor(entry,next,speed);
}

// In the plane of the exterior wall, +Z faces the street. Swing each
// half clear of the stone sill and the projecting lintel brackets. The
// fixed pin and its foot stay on the jamb as the strap turns with the leaf.
export function windowShutter(w,h,side,swing){
  const pivot=side*(w/2-.04),depth=.055;
  const width=Math.abs(pivot)-.004,reach=width-.014;
  const height=h-.173,centre=-.036;
  const wood=[],hinges=[],pins=[];
  const mount=g=>g.rotateY(-side*swing).translate(pivot,centre,depth);
  const n=Math.ceil(reach/.146),unit=reach/n;
  for(let j=0;j<n;j++){
    // Bevel the long edges of the upright planks on both faces.
    const plank=new BoxGeometry(unit,height,.035,3,1,1),p=plank.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(Math.abs(x)>unit*.49)p.setZ(i,z-Math.sign(z)*.003);
      else p.setX(i,Math.sign(x)*(unit/2-.003));
    }
    plank.computeVertexNormals();
    wood.push(mount(plank.translate(side*(.014+(j+.5)*unit),0,0)));
  }
  const strip=width*.66;
  const wing=new Shape();
  wing.moveTo(.006,-.017);
  wing.lineTo(strip,-.013);
  wing.absarc(strip,0,.013,-Math.PI/2,Math.PI/2);
  wing.lineTo(.006,.017);
  wing.closePath();
  for(const y of [height*.348,-height*.348]){
    wood.push(mount(new BoxGeometry(reach,.065,.024)
      .translate(side*(.014+reach*.5),y,-.0295)));
    // A horizontal tenon carries the socket below the swinging eye.
    pins.push(new BoxGeometry(.028,.029,.056).translate(pivot,centre+y-.034,.031),
      new CylinderGeometry(.009,.01,.093,8).translate(pivot,centre+y,depth));
    const tongue=new ExtrudeGeometry(wing,{depth:.007,bevelEnabled:false,curveSegments:3});
    if(side<0)tongue.rotateZ(Math.PI);
    hinges.push(mount(tongue.translate(0,y,.0175)),
      mount(new CylinderGeometry(.018,.018,.038,10).translate(0,y,0)),
      mount(new BoxGeometry(.016,.034,.022).translate(side*.011,y,.013)));
    for(const x of [.043,strip])hinges.push(mount(new CylinderGeometry(.006,.009,.005,8)
      .rotateX(Math.PI/2).translate(side*x,y,.027)));
  }
  return {wood,pins,hinges};
}

// In the moving leaf's coordinates, with the latch stile towards the
// street centre. Rails meet the two stiles without overlapping front faces.
export function panelledLeaf(cx,width,height,house,seed=0){
  const stile=.13,inner=width-2*stile;
  // Follow each board through the swing. Grain runs up the stiles and
  // across the rails, with a different cut for each door in the street.
  const oak=(w,h,d,x,y,r)=>timberBoard(w,h,d,x,y,0,r,seed);
  const frame=[],boards=[];
  for(const side of [-1,1])frame.push(oak(stile,height,.115,cx+side*(width-stile)/2,height*.5,.005));
  for(const [h,y] of [[.16,height-.08],[.16,height*.48],[.22,.11]])
    frame.push(oak(inner,h,.115,cx,y,.004));
  // The chamfer on the edges reveals the individual boards, including
  // when their faces have the same weathered cedar texture.
  const n=house?4:3,pitch=inner/n;
  for(let i=0;i<n;i++)boards.push(oak(pitch,height-.28,.055,cx+pitch*(i-(n-1)/2),height*.5,.003));
  if(house)boards.push(oak(.044,height-.28,.071,cx,height*.5,.004));
  return {frame,boards};
}

// Shape each bronze strap in the plane of its rail. Its folded end
// wraps the edge of the hinge stile and its tongue carries the last pin.
export function railFittings(spec,side,width,y){
  const rich=spec.archetype==='andron_courtyard';
  const tongue=width*(rich?.506:.454),rad=rich?.038:.029;
  const outline=new Shape();
  outline.moveTo(0,-.031);
  outline.bezierCurveTo(.10,-.031,tongue-.134,-.016,tongue-.067,-.016);
  outline.quadraticCurveTo(tongue-.043,-.016,tongue-rad*.68,-rad*.733);
  outline.absarc(tongue,0,rad,-2.318,2.318,false);
  outline.quadraticCurveTo(tongue-.043,.016,tongue-.067,.016);
  outline.bezierCurveTo(tongue-.134,.016,.10,.031,0,.031);
  outline.closePath();
  const strip=new ExtrudeGeometry(outline,{depth:.009,bevelSegments:1,bevelSize:.001,
    bevelThickness:.001,curveSegments:6});
  const cap=new RoundedBoxGeometry(.011,.064,.136,1,.002).translate(side*.001,y,0);
  const straps=[],bosses=[];
  const head=new LatheGeometry([[0,-.002],[1,-.002],[1,.081],[.94,.137],[.84,.16],
    [.784,.345],[.606,.542],[.336,.656],[0,.685]].map(p=>new Vector2(...p)),12)
    .rotateX(Math.PI/2);
  const pins=[.068,tongue*.552,tongue,width-.067];
  if(rich)pins.splice(-1,0,width*.727);
  for(const face of [-1,1]){
    const mount=(g,x,z)=>{
      if(face<0)g.rotateX(Math.PI);
      if(side>0)g.rotateZ(Math.PI);
      return g.translate(-side*x,y,face*z);
    };
    straps.push(mount(strip.clone(),0,.058));
    for(const x of pins){
      const size=(x===tongue?rad*.657:x>tongue?.021:.017)*(rich?1:.90);
      bosses.push(mount(head.clone().scale(size,size,size),x,x>tongue?.0575:.068));
    }
  }
  return {straps,cap,bosses};
}

// The leaves turn about a common axis through the two end sockets.
export function hingePins(height){
  return [0,height].map(y=>new CylinderGeometry(.026,.026,.088,14).translate(0,y,0));
}

// A stop rests behind the open leaf. The last stud of the lower rail
// meets it as the door comes to rest, clear of the central passage.
export function doorStop(hd){
  const {width,inset,hinge,left,leaf}=doorway;
  return new BoxGeometry(.22,.20,.24).translate(leaf-.10,.10,-.192)
    .rotateY(left).translate(hinge-width/2,0,hd-inset);
}

export function doorLining(side,hd){
  const {width,hinge,inset}=doorway;
  const pivot=side*(width/2-hinge);
  const strips=[];
  // The retaining boards meet each of the two plinth steps, then
  // continue up the reveal to the underside of the stone lintel.
  for(const [bottom,top,cut] of [[.024,.10,.06],[.10,.26,.03],[.26,2.58,0]]){
    const outer=width/2-cut,span=hinge-cut+.03;
    strips.push(new RoundedBoxGeometry(span,top-bottom,.059,1,.002)
      .translate(side*(outer-span/2),(top+bottom)*.5,hd-.017));
  }
  const sockets=[.028,2.583].map(y=>new CylinderGeometry(.047,.052,.018,18)
    .translate(pivot,y,hd-inset));
  return {strips,sockets};
}

// One horizontal ring section passes through the eye in the perpendicular
// plane. Move its centre down until the bronze rests on the bottom of the
// eye, leaving the lower part of the ring clear of the cross rail.
export function ringPull(spec,x,face){
  const rich=spec.archetype==='andron_courtyard',sponsor=spec.id==='choragos-house-south';
  const wire=rich?.0135:.012;
  const radius=(rich?.085:spec.archetype==='weaver_oikia'?.072:.077)-(face<0?.006:0);
  const disc=rich?.084:.061, y=sponsor?1.445:rich?1.429:1.413;
  const eyeR=.024,eyeWire=.006,depth=.093;
  const turn=g=>{
    if(face<0)g.rotateY(Math.PI);
    return g.translate(x,y,0);
  };
  const profile=[[0,.027],[disc-.004,.027],[disc,.031],[disc,.035],[disc-.005,.039],
    [disc-.010,.039],[disc-.013,.036],[disc-.017,.037],[.026,.041],[.017,.048],[0,.048]];
  if(rich)profile.splice(8,0,[.051,.038],[.038,.039]);
  const plateGeo=new LatheGeometry(profile.map(p=>new Vector2(...p)),rich?48:32);
  if(rich){
    const p=plateGeo.attributes.position;
    for(let i=0;i<p.count;i++){
      const j=i%profile.length;
      if(j<8||j>9)continue;
      const a=Math.atan2(p.getX(i),p.getZ(i));
      p.setY(i,p.getY(i)+.0037*Math.cos((sponsor?8:6)*a));
    }
    plateGeo.computeVertexNormals();
  }
  const plate=turn(plateGeo.rotateX(Math.PI/2));
  const stem=turn(new CylinderGeometry(.009,.015,.024,12).rotateX(Math.PI/2).translate(0,0,.054));
  const eye=turn(new TorusGeometry(eyeR,eyeWire,6,18).rotateY(Math.PI/2).translate(0,0,depth));
  const ring=turn(new TorusGeometry(radius,wire,10,40).translate(0,-radius-eyeR+eyeWire+wire,depth));
  const rivets=[];
  const count=sponsor?8:rich?6:3;
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count+.3,r=disc-.019;
    rivets.push(turn(new CylinderGeometry(.003,.006,.008,7).rotateX(Math.PI/2)
      .translate(r*Math.cos(angle),r*Math.sin(angle),.04)));
  }
  return {plate,stem,eye,ring,rivets};
}

// The leaves open into the building. Suspend the vestibule lamp from
// the projecting lintel outside their sweep, even with the doors shut.
export function hangingLamp(doorH,hd){
  const z=hd+.166, y=doorH-.419, hook=doorH+.023;
  const boss=new CylinderGeometry(.033,.023,.05,12).translate(0,hook-.025,z);
  const eye=new TorusGeometry(.032,.008,7,16).translate(0,hook-.069,z);
  const bowl=new LatheGeometry([[0,0],[.041,.001],[.088,.016],[.112,.033],
    [.133,.056],[.146,.078],[.152,.084],[.151,.091],[.142,.094],
    [.136,.09],[.127,.075],[.109,.05],[.078,.032],[.042,.022],[0,.021]]
    .map(pt=>new Vector2(...pt)),32).translate(0,y,z);
  const flames=[],spouts=[],chains=[];
  for(const side of [-1,1]){
    spouts.push(new CylinderGeometry(.018,.026,.075,10)
      .rotateZ(-side*Math.PI*.44).translate(side*.145,y+.068,z));
    flames.push(wickFlame().scale(1.5,1.46,1.5).translate(side*.172,y+.088,z));
  }
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3+.69;
    const rim=new Vector3(.142*Math.cos(a),y+.087,z+.142*Math.sin(a));
    const pin=new Vector3(0,hook-.098,z);
    const axis=pin.clone().sub(rim);
    const shaft=new CylinderGeometry(.0065,.0075,axis.length(),7);
    shaft.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()));
    const centre=rim.clone().lerp(pin,.5);
    chains.push(shaft.translate(...centre.toArray()));
    for(const t of [.02,.11,.87]){
      const p=rim.clone().lerp(pin,t);
      chains.push(new CylinderGeometry(.011,.011,.018,7).translate(...p.toArray()));
    }
  }
  return {boss,eye,bowl,chains,flames,spouts,y,z};
}
