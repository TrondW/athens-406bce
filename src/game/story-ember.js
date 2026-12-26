// A pot of live coals, carried through the city itself. He has it in both
// hands and cannot run. Where a lane opens beside him the wind comes out of
// it; with left or right he turns his back to it. Standing still he breathes
// on the coals. What he does badly shows in the pot, on his hands and on his
// face. If it goes grey right through, he is back at the hearth that gave it:
// that costs time and a sentence, not the errand.
import * as T from 'three';
import {fires} from '../materials/fire-kit.js';
import {play} from './story-sounds.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=(k,dt)=>1-Math.exp(-k*dt),grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
/** How fast one goes with a full cup, and how fast with the wind at one's back. */
export const PACE=2.4,BACKED=1.7;

/** The fire and the wind, without a city: for the tests as well. */
export class Coals{
  constructor({calm=false,seed=0}={}){Object.assign(this,{calm,heat:.8,gust:null,n:seed,far:0,air:0,open:[9,9]})}
  /** far: metres gone since the last look; open: how far one sees to his left and right. True if the wind has just begun. */
  corner(far,open){
    this.far+=far;const was=this.open;this.open=open;if(this.gust)return false;
    const mouth=[0,1].map(i=>open[i]>=6.5&&was[i]<5),due=this.far>9&&(mouth[0]||mouth[1])||this.far>25;if(!due)return false;
    const side=mouth[0]!==mouth[1]?(mouth[0]?-1:1):Math.abs(open[0]-open[1])>1?(open[0]>open[1]?-1:1):grain(this.n,7)<.5?-1:1;
    this.far=0;this.gust={from:side,t:0,long:2.2+1.0*grain(this.n++,3)};return true;
  }
  /** back: -1 his back is to the left, 1 to the right, 0 neither. False once it is out. */
  step(dt,{back=0,still=false,rough=false}={}){
    let k=0;const g=this.gust,lead=this.calm?1.5:.95;
    if(g){g.t+=dt;k=Math.sin(Math.PI*clamp((g.t-lead)/g.long));this.air=g.from*Math.max(k,.35*clamp(g.t/lead)*(g.t<lead));if(g.t>lead+g.long){this.gust=null;this.air=0}}
    const safe=g&&back===g.from;this.safe=!!safe;
    let d=-.004;if(k>0)d-=.20*k*(safe?.05:1);else if(!g)d+=still?.11:.012;
    if(rough)d-=.22;
    this.heat=Math.min(1,this.heat+d*dt*(this.calm&&d<0?.6:1));return this.heat>0;
  }
}

export class Ember{
  constructor(story,step){
    const xp=story.xp,s=xp.settings??{};this.story=story;this.step=step;this.xp=xp;this.w=xp.walker;this.still=s.motion==='off';
    // Whoever has asked for a gentler game has a gentler wind; so has whoever has been back once.
    this.mild=()=>!!s.calm||['gentle','off'].includes(s.pressure)||(story.state.flags['b2:out']??0)>0;
    this.coals=new Coals({calm:this.mild(),seed:Math.floor(Math.abs(this.w.worldPos.x)*3)});this.t=0;this.look=0;this.side=0;this.back=0;this.carry={turn:0,bow:0};
    this.lamp=[0,0,0,0];this.open=[9,9];this.at=null;this.said=0;
    this.fire=fires([['coals',{bowl:.082,height:.05}]],'story ember');this.fire.position.y=.012;this.fire.userData.fireLean=[0,0];this.fire.userData.fireSmoke=.6;
    this.w.laden=(want,side)=>this.laden(want,side);
    this.leaves=this.still?null:leaves();if(this.leaves)xp.engine.addWorld(this.leaves);
  }
  /** Every step he takes asks here first. */
  laden(want,side){
    want.run=want.sprint=false;want.slow=Math.min(want.slow||9,PACE);
    this.side=side>.35?1:side<-.35?-1:0;
    if(this.coals.gust&&this.side){
      // Left and right are for his back now; his feet keep to the way he was going.
      const y=this.w.yaw,fx=-Math.sin(y),fz=-Math.cos(y),f=(want.x*fx+want.z*fz)*want.amount;
      want.x=Math.sign(f)*fx;want.z=Math.sign(f)*fz;want.amount=Math.abs(f)>.2?1:0;want.slow=Math.min(want.slow,BACKED);
    }
    return true;
  }
  _say(from){
    const S=this.story,xp=this.xp,key=from<0?(xp.touch?.on?'the stick to the left':xp.walker.activeInputDevice==='gamepad'?'the stick to the left':'A'):(xp.touch?.on||xp.walker.activeInputDevice==='gamepad'?'the stick to the right':'D'),way=from<0?'left':'right';
    S.aside(this.said++<2?'Wind from the '+way+'. Your back to it: '+key+'.':'From the '+way+'.',this.said<3?3.4:1.8);
  }
  update(dt){
    const w=this.w,p=w.worldPos,hero=this.story.hero,held=hero?.held?.id==='coals'?hero.held.mesh:null;this.t+=dt;
    if(held&&this.fire.parent!==held)held.add(this.fire);
    // At the kiln he has brought them: there the wind takes nothing from him any more.
    const there=this.story.quests?.step('b2-fire')?.id==='light',free=!there&&!this.story.holds.size&&!this.xp.modal&&!this.xp.map?.isOpen,c=this.coals;
    if(free){
      const d=this.at?Math.hypot(p.x-this.at[0],p.z-this.at[1]):0;this.gone=(this.gone??0)+(d<2?d:0);(this.at??=[0,0])[0]=p.x;this.at[1]=p.z;
      const pace=dt>0?d/dt:0,moving=pace>.3;
      if((this.look-=dt)<0){
        this.look=.25;const C=this.xp.collision,y=p.y-.4,cx=Math.cos(w.yaw),cz=-Math.sin(w.yaw),ray=s=>C?.raycastCameraArm?9*C.raycastCameraArm(p.x,y,p.z,p.x+cx*9*s,y,p.z+cz*9*s,.05):9;
        c.calm=this.mild();if(c.corner(this.gone,[ray(-1),ray(1)])){this._say(c.gust.from);play(this.xp.audio,'gust')}this.gone=0;
      }
      this.back=c.gust?this.side:0;
      if(!c.step(dt,{back:this.back,still:!moving,rough:pace>3.4||!w._isGrounded||!!hero?.vault}))return this.out();
      if(c.heat<.3&&!c.gust&&!this.warned&&moving){this.warned=true;this.story.aside('It is going grey. Stand still, and he breathes on it.',3.6)}if(c.heat>.5)this.warned=false;
      this.carry.bow+=(((!moving&&!c.gust&&c.heat<.97?1:0)+(this.back?.55:0))-this.carry.bow)*ease(5,dt);
    }
    this.carry.turn+=(-this.back*1.05-this.carry.turn)*ease(8,dt);if(hero)hero.bending=this.carry;
    // The glow: in the pot by its size, on his hands and face by the lamp that the city lends.
    const f=this.still?1:1+.06*Math.sin(this.t*9.7)+.04*Math.sin(this.t*17.1),k=c.heat,s=.35+.75*k;this.fire.scale.set(s,s*f,s);this.fire.visible=k>.05&&!!held;
    const yaw=hero?.motion?.yaw??w.yaw+Math.PI,a=yaw-this.carry.turn*.8,L=this.lamp;L[0]=p.x+Math.sin(a)*.40;L[1]=(w._feetY??p.y-1.62)+1.30;L[2]=p.z+Math.cos(a)*.40;L[3]=.06+.95*k*k*f;this.story.lampAt('ember',L);
    const cx=Math.cos(w.yaw)*c.air,cz=-Math.sin(w.yaw)*c.air,lean=this.fire.userData.fireLean;lean[0]=-cx*.8;lean[1]=-cz*.8;
    this._leaves(dt,p,cx,cz,c.air);
  }
  // Dry leaves show which way it blows, for whoever plays without sound.
  _leaves(dt,p,cx,cz,air){
    const m=this.leaves;if(!m)return;const on=Math.abs(air)>.04;if(on&&!m.visible)m.userData.t=0;m.visible=on;if(!on)return;
    const y=(this.w._feetY??p.y-1.62),W=this.w.yaw,fx=-Math.sin(W),fz=-Math.cos(W),l=Math.hypot(cx,cz)||1;m.userData.t+=dt*(2+5*Math.abs(air));
    for(let i=0;i<m.count;i++){const u=((m.userData.t*(.8+.4*grain(i,2))+9*grain(i,3))%9)-4.5,v=.5+3.4*grain(i,4),h=.12+1.5*grain(i,5)**2+.18*Math.sin(m.userData.t*2+i);
      // The wind comes from c, so the leaves go away from it.
      o.position.set(p.x-cx/l*u+fx*v,y+h,p.z-cz/l*u+fz*v);o.rotation.set(m.userData.t*(1+grain(i,6)),i,m.userData.t*.7);o.scale.setScalar(Math.min(1,(4.5-Math.abs(u))*1.2)*(.7+.6*grain(i,8)));o.updateMatrix();m.setMatrixAt(i,o.matrix)}
    m.instanceMatrix.needsUpdate=true;
  }
  /** Grey right through. */
  out(){
    const S=this.story,s=this.step,f=S.state.flags;f['b2:out']=(f['b2:out']??0)+1;this.coals=new Coals({calm:true,seed:f['b2:out']*5});this.at=null;this.gone=0;
    S._leap({card:s.again,to:s.hearth,hour:(this.xp.getHour()+.4)%24});
  }
  end(){this.w.laden=null;const h=this.story.hero;if(h)h.bending=null;this.story.lamps?.delete('ember');this.fire.removeFromParent();this.fire.geometry.dispose();if(this.leaves){this.leaves.removeFromParent();this.leaves.geometry.dispose();this.leaves.material.dispose();this.leaves.dispose()}}
}
const o=new T.Object3D();
function leaves(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.045, .018,.004,0, 0,0,.045, -.018,.004,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x8a6a34,roughness:.95,side:T.DoubleSide}),22);m.name='story ember:leaves';m.frustumCulled=false;m.visible=false;m.castShadow=m.userData.castShadow=false;m.userData.t=0;return m;
}
