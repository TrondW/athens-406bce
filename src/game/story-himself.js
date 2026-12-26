// A scene of Lykos is played by Lykos.
//
// Whoever sees the city through his eyes, and whoever comes to a scene before his body is loaded, got a man out of the
// crowd in his place. Now every scene in which he is seen asks here first:
//   he is there                 it begins at once;
//   the view is in his eyes     he steps out of them for the scene, and the view goes back when the story lets go;
//   he is still being fetched   the picture is dark until he has come, WAIT seconds at most, and then it begins with him;
//   he cannot be had at all     the figure of living/lykos.js plays him: his hair, his sack, his bag, no beard.
export const WAIT=2;

export class Himself{
  constructor(game,clock=()=>performance.now()){this.game=game;this.clock=clock;this.eyes=false;this.wait=null}
  /** Seen from outside from now on, if he has a body. */
  _here(){
    const g=this.game,h=g.hero,w=g.xp.walker;if(!h?.ready||!h.motion||h.vault)return false;
    if(w.thirdPerson)return true;
    // Whoever only waited for his body to be loaded has not chosen his eyes: that view stays.
    const chosen=!w._wantsThird;w.setThirdPerson?.(true);if(!w.thirdPerson)return false;
    this.eyes=chosen;h.body.root.visible=true;return true;
  }
  /** He is not here, but he will be: over the wall in a moment, or on the way from the server. */
  _soon(){const g=this.game,h=g.hero,w=g.xp.walker;return h?.ready?!!h.vault:!!w.callHero&&w.showAvatar!==false&&!this.none}
  /** then() begins the scene: at once if that can be, else as soon as he is there. */
  call(then){
    this.none=false;if(this._here()||!this._soon())return then();
    const {game:g}=this,w=g.xp.walker,dark=!g.hero?.ready;g.busy('himself');this.wait={then,since:this.clock(),dark};
    if(dark){this._dark();Promise.resolve(w.callHero()).catch(()=>{}).then(()=>{if(!g.hero?.ready)this.none=true})}
  }
  _dark(){const x=this.game.xp;if(!x.veil)return;x.veil.hidden=false;x.veil.classList.remove('lift');x.veilTime=0;x.steady=0}
  update(){
    const q=this.wait,g=this.game;
    if(q){
      if(!this._here()&&this._soon()&&this.clock()-q.since<WAIT*1000){if(q.dark)this._dark();return}
      this.wait=null;try{q.then()}finally{g.free('himself')}return; // the veil lifts by itself when the scene has been drawn
    }
    // The view changed in the middle of a scene that he plays: it holds good when the scene is over.
    if((g.talk?.open||g.hands||g.vigil)&&!g.xp.walker.thirdPerson&&(g.hero?.scene||!g.cast.people?.has('lykos')))this._here();
  }
  /** The story lets go: back into his eyes. */
  leave(){if(!this.eyes)return;this.eyes=false;this.game.xp.walker.setThirdPerson(false)}
}
