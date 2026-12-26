// The night the Paralos came in (Xenophon, Hellenika 2.2.3). Somewhere on the
// road between the Long Walls there is a front: behind it everybody knows,
// before it nobody does. It is heard before it is seen. As it passes, people
// come out with lamps, and so it climbs toward the city as two lines of light.
//
// Front is pure and is tested; Night puts it into the city: a few hundred small
// lights in one draw, the voices, a hut with a clay lamp in it. Nothing is allocated
// while it runs. Everything that is heard is also said, for those who play
// without sound.
import * as THREE from 'three/webgpu';
import {corridors} from '../../geo/port-roads.js';
import {kit,boxC,cylinder} from '../../world/port-kit.js';
import {spots} from '../../game/pack-four.js';
import {Front,Turn,line,at as along} from './front.js';
import {hutAt,hutYaw,stone as corner} from './hut.js';
import {lamp} from '../../game/story-props.js';
import {fires} from '../../materials/fire-kit.js';

const LAMPS=640,road=line(corridors.protected.slice().reverse()),hash=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3();
// So many metres of lamps go on again while he looks back at them, in so many seconds.
const SWEEP=1700,SEEN=6;
// Once he has looked back they come this far before the voices, but never up to him.
const AHEAD=260;
const says={
  far:'There was a dog barking, down towards the harbour. Then there was another one.',breath:'It wasn’t the wind. The wind doesn’t stop to breathe in.',near:'He could hear voices in it now. They were passing it on, from one to the next.',
  lamps:'Behind him people were coming out with lamps, one after another, all along both walls.',over:'It went past him. Nobody was running, and it still got up to the city before he did.',
};
export class Night{
  constructor(life){
    this.life=life;this.host=life.host;this.front=new Front(road.total);this.said=new Set();this.root=new THREE.Group();this.root.name='grain:night';
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'#fff6dc');r.addColorStop(.09,'#ffcf86');r.addColorStop(.26,'#e0792466');r.addColorStop(1,'#c9651800');g.fillStyle=r;g.fillRect(0,0,64,64);
    this.map=new THREE.CanvasTexture(c);this.map.colorSpace=THREE.SRGBColorSpace;
    this.mat=new THREE.MeshBasicMaterial({map:this.map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});this.mat.color.setRGB(1.6,1.5,1.35);
    this.mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),this.mat,LAMPS+1);this.mesh.frustumCulled=false;this.mesh.name='grain:lamps';
    // Lamps stand where people live: along the foot of either wall, some nearer the road. Each has a post under it.
    const wood=kit(({timber})=>{boxC(timber,0,.53,0,.07,1.06,.07,.008);boxC(timber,0,1.07,0,.17,.025,.17,.004);cylinder(timber,.034,.048,1.08,1.12,10)})[0];
    this.posts=new THREE.InstancedMesh(wood.geometry,wood.material,60);this.posts.frustumCulled=false;this.posts.name='grain:posts';this.posts.count=0;
    this.lamps=new Float32Array(LAMPS*4);const p=[0,0,0,0];
    for(let i=0;i<LAMPS;i++){const u=(i+hash(i,3))/LAMPS*road.total;along(road,u,p);const side=i%2?1:-1,off=side*(12+hash(i,5)**1.6*44),x=p[0]-p[3]*off,z=p[1]+p[2]*off;this.lamps.set([x,this.host.ground(x,z)+1.15,z,u],i*4)}
    this.root.add(this.posts,this.mesh);this.host.engine.addWorld(this.root);
    // The hut, its lamp on a stone in the corner, and a ring of stones for a fire, which is lit once he has come back to it.
    const [bx,bz]=hutAt(0,0),y=this.host.ground(bx,bz),hut=this.hut=new THREE.Group();hut.position.set(bx,y,bz);hut.rotation.y=hutYaw;this.root.add(hut);
    for(const part of shelter()){const m=new THREE.Mesh(part.geometry,part.material);m.castShadow=m.receiveShadow=true;hut.add(m)}
    // Their light is not the two lamps of the story but a guest among the lamps of the city's night.
    const lend={lampAt(){}};
    lamp(lend,'grain-hut',hut,corner.u,corner.h,corner.v);
    this.blaze=fires([['hearth',{x:-1.0,y:.08,z:2.3,bowl:.2}]],'grain fire');this.blaze.visible=false;hut.add(this.blaze);
    // Myrto's lamp stands on the ground beside her.
    const [mx,mz]=[spots.hers[0]+.25,spots.hers[1]+.75],hers=new THREE.Group();hers.position.set(mx,this.host.ground(mx,mz),mz);hers.rotation.y=-1.27;this.root.add(hers);
    for(const part of kit(({stone})=>boxC(stone,0,.09,0,.3,.18,.24,.012))){const m=new THREE.Mesh(part.geometry,part.material);m.receiveShadow=true;hers.add(m)}
    lamp(lend,'grain-hers',hers,0,.18,0);
    // Where their light hangs: a little above the flame.
    const [lx,lz]=hutAt(corner.u+.08,corner.v+.1),[fx,fz]=hutAt(-1.0,2.3);
    this.lights=[{x:lx,y:y+corner.h+.2,z:lz,power:.8},{x:fx,y:y+.45,z:fz,power:1.5,warm:true},{x:mx,y:this.host.ground(mx,mz)+.4,z:mz,power:1}].map(l=>({...l,own:true,story:'grain'}));
    this.flame=[...hutAt(corner.u+.09,corner.v),y+corner.h+.05];
    this.voices=voices(this.host.audio);
  }
  tell(id,sec=5.5){if(this.said.has(id)||this.host.story?.holds?.size)return;this.said.add(id);this.host.aside(says[id],sec)}
  notice(p,id){
    const me=nearest(p.x,p.z),f=this.front;f.phase(id,me);this.me=me;this.yaw=this.host.at().yaw;
    if(id==='still'){if(f.t>1.5)this.tell('far',4.5);if(f.t>8.5)this.tell('breath',6)}
    if(id==='ran'&&f.gap(me)<420)this.tell('near',6);if((id==='old'||id==='well'||id==='child'||id==='names')&&f.gap(me)<-25)this.tell('over',6);
    // He looks back once, when he stands still and nobody is talking to him.
    const v=this.host.xp?.walker?.velocity,still=v?Math.hypot(v.x,v.z)<.25:true;this.stood=still?(this.stood??0)+1:0;
    if(!this.back&&!this.said.has('lamps')&&behind.includes(id)&&f.gap(me)<330&&this.stood>4&&!this.host.story?.holds?.size&&!this.host.xp?.modal){
      this.tell('lamps',8);if(this.said.has('lamps')&&!(this.host.xp?.walker?.reducedMotion??matchMedia('(prefers-reduced-motion: reduce)').matches)){along(road,me,near4);this.back=new Turn(this.host.xp.walker.yaw,Math.atan2(near4[2],near4[3]));this.unlit=SWEEP}
    }
    this.blaze.visible=warm.includes(id);this.light();
    this.draw();
  }
/** The city's lamps are made anew now and then: ours are put back among them. */
  light(on=true){
    const n=this.host.engine?.nightLights,want=on?this.blaze.visible?3:2:0;if(!n?.guests||this.lent===n&&this.count===want)return;
    n.guests=n.guests.filter(l=>l.story!=='grain');if(on)n.guests.push(...this.lights.filter(l=>!l.warm||this.blaze.visible));this.lent=n;this.count=want;
  }
  /** Small lights, turned to the eye. A far one is never smaller than a point of light is. */
  draw(){
    const e=this.host.engine.camera.position,m=this.mesh,L=this.lamps,f=(this.back?Math.min(this.front.at+AHEAD,Math.max(this.front.at,(this.me??0)-60)):this.front.at)-(this.unlit??0);Q.copy(this.host.engine.camera.quaternion);let n=0,q=0;const o=this.root.parent?.position;
    const ex=e.x-(o?.x??0),ey=e.y-(o?.y??0),ez=e.z-(o?.z??0);
    for(let i=0;i<LAMPS;i++){const k=i*4,on=Math.min(1,(f-L[k+3])/40),d=Math.hypot(L[k]-ex,L[k+1]-ey,L[k+2]-ez);
      if(d<130&&q<60)this.posts.setMatrixAt(q++,M.makeTranslation(L[k],L[k+1]-1.13,L[k+2]));
      if(on<=0||d>2600)continue;P.set(L[k],L[k+1],L[k+2]);S.setScalar(Math.max(HAND,d*.0125)*on);m.setMatrixAt(n++,M.compose(P,Q,S))}
    this.posts.count=q;this.posts.instanceMatrix.needsUpdate=true;
    {const [x,z,y]=this.flame,d=Math.hypot(x-ex,y-ey,z-ez);if(d<2600){P.set(x,y,z);S.setScalar(Math.max(HAND,d*.0125));m.setMatrixAt(n++,M.compose(P,Q,S))}}
    m.count=n;m.instanceMatrix.needsUpdate=true;
  }
  update(dt){
    this.front.update(dt,this.me??0);
    const b=this.back;if(b&&!b.over){const w=this.host.xp.walker,v=w.velocity;if(this.host.story?.holds?.size||this.host.xp.modal||v&&Math.hypot(v.x,v.z)>.4)b.over=true;else w.yaw=b.step(dt,w.yaw)}
    // They go on while he looks, from the harbour upward.
    if(this.unlit>0&&(b.over||b.t>2.6)){this.unlit=Math.max(0,this.unlit-dt*(b.over?4:1)*SWEEP/SEEN);this.draw()}
    if((this.vt=(this.vt??0)-dt)<=0){this.vt=.12;this.voices.set(this.front.level(this.me??0),this.front.near(this.me??0),this.front.side(this.me??0,this.yaw??0,road))}
  }
  end(){this.voices.stop();this.light(false);this.root.removeFromParent();this.root.traverse(o=>o.geometry?.dispose());this.mat.dispose();this.map.dispose()}
}
function nearest(x,z){let best=0,d=1e12;for(let u=0;u<=road.total;u+=20){along(road,u,near4);const q=(near4[0]-x)**2+(near4[1]-z)**2;if(q<d){d=q;best=u}}return best}
const near4=[0,0,0,0],behind=['old','well','child','names'],warm=['child','names','dawn3'];
// The glow of a near flame is no larger than a hand.
const HAND=.11;
// Four posts, a roof of old boards, and a door that keeps nothing out.
const shelter=()=>kit(({timber,rubble})=>{
  for(const [x,z,h] of [[-1.5,-1,1.9],[1.5,-1,1.9],[-1.5,1,2.3],[1.5,1,2.3]])boxC(timber,x,h/2,z,.12,h,.12,.01);
  for(let i=0;i<9;i++){timber.push().translate(-1.6+i*.4,2.16,0);timber.rotateX?.(-.2);boxC(timber,0,0,0,.37,.04,2.7,.01);timber.pop()}
  for(let i=0;i<5;i++){boxC(timber,0,.2+i*.36,-1.06,3.1,.33,.04,.01);boxC(timber,1.56,.2+i*.36,0,.04,.33,2,.01)}
  // Old planks to stand on, above the grass.
  for(let i=0;i<6;i++)boxC(timber,0,.06,-.86+i*.34,2.94,.05,.31,.01);
  boxC(rubble,corner.u,corner.h/2,corner.v,.46,corner.h,.36,.02);
  for(let i=0;i<9;i++){const a=i*.698;boxC(rubble,-1.0+.33*Math.cos(a),.04,2.3+.33*Math.sin(a),.13+.05*hash(i,8),.11+.05*hash(i,9),.12,.03)}
});

// ---- what is heard ----
// Many throats behind a hill, and single voices over them that begin one after
// the other. No words. The sounds are in src/sound/people.js.
export function voices(audio){
  if(!audio?.sustain||!audio.ctx)return {set(){},stop(){}};
  const rand=(a,b)=>a+Math.random()*(b-a),far=audio.sustain('murmur',{group:'voices',wide:.55,wet:1}),many=audio.sustain('assembly',{group:'voices',wide:.7,wet:1});let next=audio.ctx.currentTime+2;
  return {
    set(k,close,side){
      const db=k>.01?20*Math.log10(k):-99,tone=420+6000*close*close,t=audio.ctx.currentTime;far.set(db>-90?-33+db:-99,{tone,tc:.8});many.set(db>-90?-35+db:-99,{tone:tone*.8,tc:.9});
      if(k>.05&&t>next){next=t+.9+(1-k)*3.4*Math.random()+1.4*Math.random();audio.thing('wail',{group:'voices',db:-33+db*.8+rand(-6,2),side:Math.max(-.85,Math.min(.85,side+rand(-.5,.5))),tone:tone*1.4,rate:rand(.92,1.08),wet:1.6,late:.6})}
    },
    stop(){far.stop(1.6);many.stop(1.6)},
  };
}
