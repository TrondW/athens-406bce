// Nobody goes to bed with his bag on his back. While he sits down the left hand takes the strap at his breast, lifts it over his head
// and lets the bag down on it beside the bed, the felt cap with it; there they stand all night, the strap fallen over the bag. When he
// has risen he looks at it, bends down, takes the strap where it lies on top of the bag, and only when his fingers have closed on it it
// goes up with the hand; the bag leaves the floor when the strap is taut.
//   new Laid(hero): before(dt,m) while the pose may still be changed, after(m) when bag and cap have been hung on him (hero-gear.js).
// Everything here is in his own space, as large as the skeleton: bag and cap stand in the root, which has his size.
import {CatmullRomCurve3,Mesh,MeshStandardMaterial,Quaternion,TubeGeometry,Vector3} from 'three';
import {clamp,mix} from './hero-gait.js';
import {beat,go,stoop,trunk} from './hero-perform.js';
const V=(...a)=>new Vector3(...a),X=V(1,0,0),Y=V(0,1,0),_a=V(),_b=V(),_c=V(),_d=V(),_q=new Quaternion(),DOWN=2.0,UP=1.35,LONG=.52,FREE=.82;
/** seconds: down to the strap, and that far of it the fingers are closed; in a hurry. */
export const TAKE={down:.90,quick:.16};
// Where the hand takes the fallen strap, from the bag.
const TOP=V(.02,.066,.0);
// The way of the hand, from the shoulder: strap at the breast, up before the face, out to the side, and down beside the bed.
const WAY=new CatmullRomCurve3([V(-.13,-.16,.20),V(-.09,.16,.27),V(.16,.20,.30),V(.30,-.10,.28),V(.30,-.42,.20)]);
const hand=u=>go(u,.16,.72);
/** What is over of the strap: from the bag up to where he holds it, one long; or fallen over the bag, as long as it is. show(f, long). */
function strapLoop(colour){
  const tube=(...p)=>new TubeGeometry(new CatmullRomCurve3(p.map(a=>V(...a))),30,.0052,6),g=tube([0,0,-.074],[0,.35,-.058],[0,.80,-.026],[0,1,0],[0,.80,.026],[0,.35,.058],[0,0,.074]);
  const lies=tube([0,0,-.074],[.012,.050,-.066],[.070,.052,-.040],[.128,-.030,-.004],[.074,.050,.042],[.012,.048,.066],[0,0,.074]),at=g.attributes.position,to=lies.attributes.position,from=at.array.slice(),n0=g.attributes.normal.array.slice(),n1=lies.attributes.normal.array;
  const mesh=new Mesh(g,new MeshStandardMaterial({color:colour,roughness:.75}));mesh.name='hero-strap-loop';mesh.castShadow=true;mesh.frustumCulled=false;let was=-1,had=-1;
  mesh.userData.show=(f,long)=>{if(Math.abs(f-was)<1e-4&&Math.abs(long-had)<1e-4)return;was=f;had=long;const N=g.attributes.normal;for(let i=0;i<from.length;i++){const u=i%3===1?long:1;at.array[i]=from[i]*u*(1-f)+to.array[i]*f;N.array[i]=n0[i]*(1-f)+n1[i]*f}at.needsUpdate=N.needsUpdate=true};
  return mesh;
}
export class Laid{
  constructor(hero){this.hero=hero;this.u=0;this.took=0}
  _low(g){if(!g)return 0;let y=g.userData.low;if(y===undefined){g.geometry.computeBoundingBox();y=g.geometry.boundingBox.min.y;for(const c of g.children)if(c.geometry){c.geometry.computeBoundingBox();y=Math.min(y,c.geometry.boundingBox.min.y+c.position.y)}g.userData.low=y}return y}
  before(dt,m){
    const b=this.hero.bed,body=this.hero.body,bag=body.parts?.bag;if(!bag)return;
    const off=!!b&&!b.flat&&!b.over&&(b.state==='sits'||b.state==='rises'&&b.u.x<.10);
    if(off&&b.morning&&!this.seen)this.u=1;this.seen=off;
    if(off&&!this.at){const p=b.place,s=Math.sin(p.yaw),c=Math.cos(p.yaw),k=m.scale;this.at={x:p.stand[0]+k*(.56*c-.05*s),z:p.stand[1]+k*(-.56*s-.05*c),y:p.floor}}
    // Up again he takes it as he laid it down, the other way round; but first he has to get hold of it.
    const quick=!off&&(m.moving||m.speed>.4);if(off){this.took=0;this.u=clamp(this.u+dt/DOWN)}else{if(this.u<FREE)this.took=1;if(this.took<1){this.u=Math.max(this.u,FREE);this.took=Math.min(1,this.took+dt/(quick?TAKE.quick:TAKE.down))}else this.u=clamp(Math.min(this.u,FREE)-dt/(quick?.62:UP*(this.u>.42?1.42:.90)))}
    if(!this.u){this.at=null;this.stoops=0;return}
    if(!this.at)return;const {pose}=m,u=this.u,takes=!off&&this.took>0;
    // Down to it with his knees and his back, eyes first; up again with the hand. Rising from the bed he is bent already: that counts.
    const d=takes?go(this.took,.0,.86)*go(u,.36,FREE-.02):0,low=clamp((pose.P('Pelvis').y-.50)/.36),N=pose.P('Neck'),H=pose.P('Pelvis'),leans=Math.max(0,Math.atan2(N.z-H.z,N.y-H.y)-.06),near=takes?clamp(1.5-1.2*Math.hypot(this.at.x-m.x,this.at.z-m.z)/m.scale+.4):0;
    if(takes){const more=mix(.45,.86,low)*d*near-leans*.9,e=clamp(this.took*2.6)*go(u,.40,.70);pose.bend('Neck',Y,.24*e*(1-d*.5));pose.bend('Head',Y,.34*e*(1-d*.5));pose.bend('Head',X,.24*e);stoop({p:pose,m,w:1,t:0},{down:.45*d*near*low,fore:-.07*d,side:.09*d,bow:.5*(more+Math.hypot(more,.30*d)),turn:.46*d,roll:-.12*d});trunk({p:pose,m,w:1,t:0},{side:-.34*d*near})}
    const w=takes?go(u,0,.16)*go(this.took,.08,.84):go(u,0,.16)*(1-go(u,FREE,1));if(w<.01)return;
    // The eyes go with the bag.
    const looks=w*go(u,.30,.62);pose.bend('Neck',Y,.16*looks);pose.bend('Head',Y,.26*looks);
    WAY.getPoint(hand(u),_a);_a.add(pose.P('L_UpperArm'));
    if(takes&&this.lies){const k=go(u,.50,FREE-.03);_b.copy(this.lies).add(TOP);_a.lerp(_b,k)}
    pose.reach('L',_c.copy(pose.hold('L')).lerp(_a,w),{elbow:V(.62,-.72,-.12),fingers:V(-.50,-.12,.82),thumb:V(-.1,1,.1),turn:w});pose.grip('L',takes&&this.took<1?.25+.60*go(this.took,.78,1):.85*w)
  }
  after(m){
    const {bag,cap,strap}=this.hero.body.parts??{};if(!bag)return;
    if(!this.u){if(this.hid){this.hid=false;if(strap)strap.visible=bag.visible;if(this.loop)this.loop.visible=false}return}
    if(!this.at)return;
    const u=this.u,{pose}=m,out=go(u,.30,.56),down=this.took>=1?go(u,.42,.66):go(u,.50,.80),takes=this.took>0,free=takes?0:clamp((u-FREE)/.14),floor=m.toLocal(_d.set(this.at.x,this.at.y,this.at.z),_d);
    // It hangs from his hand by the strap, and stands on the ground as soon as it has come so far.
    pose.hold('L',_a);_b.set(_a.x+.02,Math.max(_a.y-LONG,floor.y-this._low(bag)),_a.z);
    bag.position.lerp(_b,out);_b.copy(floor);_b.y=Math.max(floor.y-this._low(bag)+.002,bag.position.y*(1-down)+(floor.y-this._low(bag)+.002)*down);bag.position.x+=(_b.x-bag.position.x)*down;bag.position.z+=(_b.z-bag.position.z)*down;bag.position.y=_b.y;
    bag.quaternion.slerp(_q.identity(),out);
    if(cap){_c.copy(bag.position);_c.x+=.05;_c.z+=.20;_c.y+=this._low(bag)-this._low(cap);cap.position.lerp(_c,out);cap.position.z-=.16*beat(u,.30,.56);cap.quaternion.slerp(_q.identity(),out)}
    const worn=u<.17;if(strap)strap.visible=worn&&bag.visible;this.hid=true;
    const l=this.loop??=strapLoop(0x3a2418);if(l.parent!==bag.parent)bag.parent.add(l);l.visible=!worn&&bag.visible;if(worn)return;
    // Let go, the strap falls over the bag and lies there. Taken, it goes with the hand and is stretched before it lifts anything.
    l.position.copy(bag.position);_c.copy(bag.position).add(TOP);if(takes&&this.took<1)_a.copy(_c);else if(!takes)_a.lerp(_c,free*free);
    _a.sub(l.position);const long=_a.length(),f=takes?(this.took<1?1:1-go(long,TOP.y,LONG*.62)):free*free;l.userData.show(f,Math.max(.02,long));l.quaternion.setFromUnitVectors(Y,_a.normalize()).slerp(_q.identity(),f);
    (this.lies??=V()).copy(floor);this.lies.y=floor.y-this._low(bag)+.002;
  }
}
