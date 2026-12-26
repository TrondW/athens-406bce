// Myrto's kiln stands cold until Lykos has carried the wood: no flame, no coals,
// no light, no smoke and no crackling. The neighbour's kiln burns all the while.
import {fires} from '../materials/fire-kit.js';
/** The middle of her kiln and of the neighbour's: kilns 1 and 2 of city/kerameikos-yard.js (the tests compare them). */
export const hers=[-641.4,-822.2],next=[-632.26,-826.34];
/** Has her kiln been fired? A save from the middle of the story knows it too. */
// In the wet month of the second book it goes out once more, until he has brought the coals (kindled: 2).
export const fired=(q,kindled=0)=>!q||(q.done('hinge')?kindled>1||!['cold','askS','askP','walk','walkS','light'].includes(q.step('b2-fire')?.id):['night','sleep','morning'].includes(q.step('hinge')?.id));
/** The mouth of her kiln, and where one stands before it. */
export const mouth={at:[-643.12,-820.47],out:-.78,lykos:[-644.32,-820.67,1.0],myrto:[-642.48,-819.62,-1.98],mikon:[-644.75,-821.95,1.12],stand:[-644.5,-819.1],bowl:[-643.69,-820.17]};
/** Straw and coals in the mouth: 1 it thinks, 2 it burns. The light comes from below. */
export class Kindling{
  constructor(story){this.story=story;this.t=0;this.n=0;this.k=0;const [x,z]=mouth.at,y=story.cast.ground(x,z);this.lamp=[x+Math.sin(mouth.out)*.55,y+.42,z+Math.cos(mouth.out)*.55,0];
    this.fire=fires([['coals',{bowl:.17,height:.10}]],'story kindling');this.fire.position.set(x+Math.sin(mouth.out)*.12,y+.20,z+Math.cos(mouth.out)*.12);
    this.blaze=fires([['hearth',{bowl:.19,height:.42,smoke:.3}]],'story kindling:flame');this.blaze.position.copy(this.fire.position);this.blaze.visible=false;
    story.xp.engine.addWorld(this.fire);story.xp.engine.addWorld(this.blaze)}
  /** The bowl he brought them in stands before the mouth from one picture to the next: this is a cut, not a movement (hero-lift.js). */
  empty(hero){
    const mesh=hero?.held?.id==='coals'?hero.held.mesh:null,lift=hero?.motion?.jolt?.lift;if(!mesh||!lift)return;hero.hold(null);const o=lift.off;if(o?.mesh!==mesh)return;
    const {bowl:[x,z]}=mouth,g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();
    o.place={x,y:this.story.cast.ground(x,z)+(.002-g.boundingBox.min.y)*(hero.motion?.scale??1),z,yaw:.6};lift._leave(o);
  }
  set(n){this.n=n;this.blaze.visible=n>1}
  update(dt){this.t+=dt;const goal=this.n>1?1.55:.42;this.k+=(goal-this.k)*(1-Math.exp(-1.6*dt));const f=this.story.xp.settings.motion==='off'?1:1+.07*Math.sin(this.t*8.3)+.05*Math.sin(this.t*19);this.lamp[3]=this.k*f;const s=this.n>1?Math.min(1,this.k/1.4):.001;this.blaze.scale.setScalar(Math.max(.05,s));this.story.lampAt('kindling',this.lamp)}
  end(){this.story.lamps?.delete('kindling');for(const m of [this.fire,this.blaze]){m.removeFromParent();m.geometry.dispose()}}
}
export class ColdKiln{
  constructor(engine,audio){Object.assign(this,{engine,audio,cold:false,parts:null,lamps:null,heard:null,next:0});this.at=hers}
  /** Asked now and then: the city, its lamps and its sounds each come when they are ready. */
  update(dt,cold){
    if(cold===this.cold&&(this.next-=dt)>0)return;this.next=1;this.cold=cold;
    if(!this.parts){
      const k=this.engine?.worldRoot?.getObjectByName?.('kerameikos-kiln-1');
      if(k)this.parts=k.children.filter(o=>/:fire$|-embers$/.test(o.name)).map(o=>[o,o.layers.mask]);
    }
    // The fires are gathered from whatever is visible, and look at no layers.
    for(const [o,mask] of this.parts??[]){o.layers.mask=cold?0:mask;o.visible=!cold}
    const n=this.engine?.nightLights;if(n?.quench&&(n!==this.lamps||this.lit!==cold)){n.quench(...this.at,2.6,cold);this.lamps=n;this.lit=cold}
    const f=this.heard??=this.audio?._scape?.fires?.find?.(f=>Math.hypot(f.at[0]-this.at[0],f.at[1]-this.at[1])<2.6)??null;
    if(f)f.when=()=>!this.cold;
  }
}
/** Where one sleeps warm: against her kiln once it has burned, before that against the neighbour's. */
export const warm=q=>fired(q)?{at:[-643.3,-820.2],where:'kiln',text:'Sleep by the warm kiln'}:{at:[-633.9,-823.6],where:'neighbour',text:'Sleep by the neighbour’s warm kiln'};
