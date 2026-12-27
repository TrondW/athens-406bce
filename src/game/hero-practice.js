// Optional movement practice. No changes to story possessions or NPCs.
// The blade, grip and fitting sizes are conjectural, in metres.
import {Group,Mesh,MeshStandardMaterial,CylinderGeometry,BufferGeometry,Float32BufferAttribute,Vector3,Quaternion} from 'three';
import {FIT} from './hero-grips.js';
import {smooth} from './hero-gait.js';
import {wrapHandle} from './hero-handcraft.js';

function blade(short){
  const group=new Group(),bronze=new MeshStandardMaterial({color:0xae783b,metalness:.72,roughness:.43});
  const iron=new MeshStandardMaterial({color:0x8c9091,metalness:.79,roughness:.32});
  const leather=new MeshStandardMaterial({color:0x512b1e,roughness:.78});
  function put(g,m){
    m.userData.keepShader=true;
    const part=new Mesh(g,m);part.castShadow=true;part.receiveShadow=true;group.add(part);
    return part;
  }
  function ring(y,r,h,m){
    put(new CylinderGeometry(r,r,h,16).translate(0,y,0),m);
  }
  ring(0,.015,.128,leather);
  for(let i=-7;i<=7;i++)ring(i*.0075,.0157,.0017,leather);
  ring(-.066,.022,.013,bronze);ring(-.073,.019,.003,bronze);
  ring(.06,.019,.01,bronze);
  const guard=put(new CylinderGeometry(.009,.009,short?.072:.109,10).rotateZ(Math.PI/2).translate(0,.072,0),bronze);
  guard.scale.z=1.4;
  const vertices=[],indices=[];
  for(const [height,width,ridge] of [[0,.019,.004],[.08,.018,.004],[.42,.017,.0037],[.70,.022,.003],[.86,.017,.002],[1,.0003,.0002]]){
    const y=.077+height*(short?.21:.515),w=width*(short?.69:1),base=vertices.length/3;
    vertices.push(-w,y,0,0,y,ridge,w,y,0,0,y,-ridge);
    if(base)for(let j=0;j<4;j++){
      const a=base+j,b=base+(j+1)%4;
      indices.push(a-4,b-4,b,a-4,b,a);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
  const flat=geometry.toNonIndexed();flat.computeVertexNormals();put(flat,iron);geometry.dispose();
  group.name=short?'practice-knife':'practice-sword';group.visible=false;
  return group;
}

const down=new Vector3(),reach=new Vector3(),pole=new Vector3(),fingers=new Vector3(),thumb=new Vector3();
const upAxis=new Vector3(0,1,0),rest=new Quaternion(),shaftTurn=new Quaternion();
// Ask for clear space before winding up. The camera query includes
// solid walls and open doors in exactly the same world as the walker.
function freeReach(hero){
  const {motion:m,world}=hero;
  if(!world?.raycastCameraArm)return 1;
  const x=m.x,y=m.y+(1.40-.43*m.crouch)*m.scale,z=m.z;
  const dx=Math.sin(m.yaw),dz=Math.cos(m.yaw);
  return world.raycastCameraArm(x,y,z,x+dx*m.scale,y,z+dz*m.scale,.135);
}
const durations={draw:.69,lower:.54,light:.54,returnCut:.61,heavy:.94,guard:.24,counter:.51,hit:.56,recover:.32};
const beats=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));

// The fitted 30 mm handle has a measured centre and a direction
// in the rest hand. Take both through the final wrist transform.
function seatShaft(pose,side,object){
  const fit=FIT.rod15[side],b=pose.list[pose.at[side+'_Hand']];
  rest.copy(b.Q0).invert().premultiply(b.Q);
  object.position.fromArray(fit.at).applyQuaternion(rest).add(b.P);
  object.quaternion.copy(rest).multiply(shaftTurn.fromArray(fit.turn)).normalize();
}

export class Practice{
  constructor(hero){
    this.hero=hero;this.items={sword:blade(false),knife:blade(true)};
    for(const item of Object.values(this.items))hero.body.root.add(item);
    this.kind='sword';this.state='rest';this.t=0;this.weight=0;this.block=false;
  }
  start(state){this.state=state;this.t=0;this.fired=false}
  request(action){
    const h=this.hero;
    if(h.doorReach||!h.embodied||h.locked||h.held||h.vault||h.swim.on||h.bed||h.inspection)return false;
    if(action==='pickup'){
      if(this.state!=='rest'||h.now>.12||(h.gesture&&!h.gesture.idle)||!h.walker._isGrounded||freeReach(h)<.57)return false;
      const m=h.motion,target=m.toWorld(-.194,.398,new Vector3());
      target.y=h.walker._groundYAt(target.x,target.z);
      if(Math.abs(m.y-target.y)>.025||!h.hands('pickup',[],{again:true}))return false;
      m.jolt.props.load();h.gesture.piece=target;
      return true;
    }
    if(action==='sword'||action==='knife'){
      if(this.state==='rest'){this.kind=action;this.start('draw')}
      else if(this.state==='ready'||this.state==='guard'){
        this.next=this.kind===action?null:action;this.block=false;this.start('lower');
      }else return false;
    }else if(action==='release'){
      this.block=false;if(this.state==='guard')this.start('recover');
    }else if(this.state==='rest'||this.state==='lower')return false;
    else if(action==='guard'){this.block=true;if(this.state==='ready')this.start('guard')}
    else if(action==='hit'){this.start('hit')}
    else if(action==='light'||action==='heavy'){
      if(freeReach(h)<.77)return false;
      if(this.state==='guard')this.start('counter');
      else if(this.state==='ready')this.start(action);
      else if(this.t>durations[this.state]*.38)this.nextAttack=action==='light'&&this.state==='light'?'returnCut':action;
      else return false;
    }else return false;
    return true;
  }
  afterWrite(p){
    // The final grip pass runs in pose.write(). Seat
    // the hilt once on the final wrist, after every such correction.
    const item=this.items[this.kind];
    if(item.visible)seatShaft(p,'R',item);
  }
  update(dt){
    const h=this.hero,w=h.walker,m=h.motion,p=m.pose;
    if(this.state==='rest')return;
    if(h.doorReach||!h.embodied||h.locked||h.held||h.vault||h.bed||h.swim.on||h.gesture||h.horse?.ridden||m.jolt?.lift?.off){
      this.items[this.kind].visible=false;this.start('rest');this.weight=0;this.guard=0;this.nextAttack=null;this.next=null;this.block=false;return;
    }
    this.t+=dt;
    if(this.t>=durations[this.state]&&this.state!=='guard'){
      if(this.state==='lower'){
        this.items[this.kind].visible=false;this.start('rest');this.weight=0;
        if(this.next){this.kind=this.next;this.next=null;this.start('draw')}
        return;
      }
      this.start(this.nextAttack??(this.block?'guard':'ready'));this.nextAttack=null;
    }
    const s=this.state,u=Math.min(1,this.t/(durations[s]??1));
    const ready=s==='draw'?smooth(u,.14,1):s==='lower'?1-smooth(u,0,.84):1;
    this.weight=s==='draw'?smooth(u,0,.4):s==='lower'?1-smooth(u,.66,1):1;
    // Releasing a partly raised guard must not finish raising it first.
    const raised=s==='guard'?1:s==='counter'?1-smooth(u,0,.50):0;
    const guard=this.guard=(this.guard??0)+(raised-(this.guard??0))*(1-Math.exp(-18*dt));
    const heavy=s==='heavy',cut=heavy||s==='light'||s==='returnCut'||s==='counter',sign=s==='returnCut'?-1:1;
    const wind=cut&&s!=='counter'?beats(u,0,heavy?.36:.19,heavy?.41:.22,heavy?.63:.52):0;
    const thru=s==='counter'?beats(u,.04,.49,.55,1):cut?beats(u,heavy?.39:.18,heavy?.63:.53,heavy?.72:.61,1):0;
    const hit=s==='hit'?beats(u,0,.17,.25,1):0;
    const running=smooth(h.now,.3,4.6),phase=m.phase*Math.PI*2;
    const sway=.013*Math.sin(m.time*2.1)+.028*running*Math.sin(phase);
    const crouch=.39*m.crouch;
    const back=s==='returnCut',short=this.kind==='knife';
    const thrust=short&&cut?beats(u,.22,.46,.56,.92):0;
    const room=freeReach(h),close=1-smooth(room,.33,.89);
    // His elbow gives way immediately on approach. Relax back into
    // guard more slowly when he turns away from a wall.
    this.fold=Math.max(close,(this.fold??0)*Math.exp(-9*dt));
    const fold=this.fold;
    const x=-.202+.067*guard+sign*((back?.164:.292)*thru-(back?.222:.103)*wind)*(short?.55:1)+sway;
    const y=1.467-crouch+.033*guard+(heavy?.19:.054)*wind-.133*thru-.078*hit+.014*Math.sin(m.time*2.43)+.022*running*Math.cos(phase*2);
    const z=(short?.461:.535)+(short?.165:.09)*thru-(back?.044:.103)*wind-.075*hit-.013*guard+.064*thrust;
    reach.set(x,y,z).lerp(down.set(-.18,1.19-crouch,.193),fold);
    down.set(-.265,.90-crouch,.17);
    reach.lerp(down,1-ready);
    reach.lerp(p.hold('R',down),1-this.weight);
    pole.set(-.63+.36*guard+.26*sign*thru,-.68+.74*wind+.11*guard,-.51-.12*guard);
    if(cut){
      // The shoulder follows the cut. The opposite shoulder gives
      // way, while the camera remains independent of this movement.
      const roll=sign*(.19*thru-.11*wind)*(short?.68:1);
      p.bend('R_Clavicle',upAxis,roll);
      p.bend('L_Clavicle',upAxis,roll*.48);
    }
    fingers.set(.24+.04*guard+.44*sign*thru,-.32+.49*wind-.23*thru+.26*guard,.94);
    fingers.lerp(down.set(.32,.14,.9),fold);
    thumb.set(.023+.56*guard-.58*sign*wind+.79*sign*thru,1,.52+.39*thru);
    if(short)thumb.lerp(down.set(.10,.47,1),.38+.50*thrust);
    thumb.lerp(down.set(.31,1,-.48),fold);
    p.reach('R',reach,{elbow:pole,fingers,thumb,turn:this.weight,brace:this.weight*(.85+.15*guard)});
    const hand=p.Rhand,fit=hand.fits[.015];
    if(fit)wrapHandle(p,'R',fit,.65+.35*this.weight,s==='lower');
    else p.clasp('R',.015);
    const item=this.items[this.kind];item.visible=this.weight>.68;

    if(cut&&room>=.77&&!this.fired&&u>=(heavy?.57:.46)){this.fired=true;this.onStrike?.(this.kind,s)}
  }
}

export function practice(hero){
  if(hero.practice)return hero.practice;
  const layer=hero.practice=new Practice(hero);
  const keys={Digit1:'sword',Digit2:'knife',Digit3:'light',Digit4:'heavy',Digit5:'guard',Digit6:'hit',Digit7:'pickup'};
  addEventListener('keydown',event=>{
    if(event.repeat||event.metaKey||event.ctrlKey||event.altKey||!keys[event.code]||hero.walker.isModalOpen?.())return;
    layer.request(keys[event.code]);
  });
  addEventListener('keyup',event=>{if(event.code==='Digit5')layer.request('release')});
  addEventListener('blur',()=>layer.request('release'));
  return layer;
}
