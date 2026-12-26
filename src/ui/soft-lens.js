// The lens is never snatched away and never snapped back. When a scene takes it
// from him, and when he gets it back, it goes from the one place to the other
// in less than a second. Cuts within a scene are the scene's own. If the scene
// wants another picture before it is there, the way is looked at anew. Behind a card
// or a veil, through a wall, over a long way, or with motion switched off, it
// changes places at once.
import {Quaternion,Vector3} from 'three/webgpu';
export const TAKES=.85,GIVES=.75,FAR=9;
const soft=u=>u*u*u*(u*(u*6-15)+10);
export class SoftLens{
  /** hidden(): is the city out of sight? open(a,b): is there nothing between two places of the lens? */
  constructor(engine,{hidden=()=>false,open=()=>true,still=()=>false}={}){
    Object.assign(this,{engine,hidden,open,still});this.film=null;this.u=1;this.T=1;
    this.from=new Vector3();this.was=new Vector3();this.now=new Vector3();this.to=new Vector3();this.turn=new Quaternion();this.wasTurn=new Quaternion();this.fov=this.wasFov=this.own=0;
  }
  /** After everybody has placed the lens. film: a scene holds it in this frame. */
  update(dt,film){
    const c=this.engine.camera,o=this.engine.floatingOrigin,[x,z]=o.localToWorldXZ(c.position.x,c.position.z),now=this.now.set(x,c.position.y,z);this.own=0;
    if(this.film!==null&&film!==this.film){
      const d=now.distanceTo(this.was);this.u=1;
      if(!this.hidden()&&!this.still()&&d<FAR&&(d>.02||Math.abs(c.quaternion.dot(this.wasTurn))<.9999)&&this.open(this.was,now)){this.to.copy(now);this.from.copy(this.was);this.turn.copy(this.wasTurn);this.fov=this.wasFov;this.u=0;this.T=film?TAKES:GIVES}
    }
    this.film=film;
    if(this.u<1){
      // He walks on: his own lens goes with him. Another picture: from here on to that one.
      const off=now.distanceTo(this.to);if(off>.05)this.to.copy(now);
      if(this.hidden()||off>.05&&!this.open(this.was,now))this.u=1;else{
        if(off>.6){this.from.copy(this.was);this.turn.copy(this.wasTurn);this.fov=this.wasFov;this.u=0}
        this.u=Math.min(1,this.u+dt/this.T);const k=soft(this.u);
        now.lerpVectors(this.from,now,k);const [lx,lz]=o.worldToLocalXZ(now.x,now.z);c.position.set(lx,now.y,lz);c.quaternion.slerpQuaternions(this.turn,c.quaternion,k);
        const own=c.fov,f=this.fov+(own-this.fov)*k;if(Math.abs(f-own)>.001){this.own=own;c.fov=f;c.updateProjectionMatrix()}
      }
    }
    this.was.copy(now);this.wasTurn.copy(c.quaternion);this.wasFov=c.fov;
  }
  /** The picture is drawn: whoever has the lens finds his own angle again. */
  after(){if(this.own){const c=this.engine.camera;c.fov=this.own;this.own=0;c.updateProjectionMatrix()}}
}
