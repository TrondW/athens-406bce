// Behind the cards the place is drawn before he sees it. The lens goes to each
// spot from which he will soon look, and stays there until the picture comes at
// its ordinary speed: then every shader is linked, every texture is up, and
// the picture that opens does not stand still.
export const QUICK=90,CALM=3,PATIENCE=45000,EACH=6000;
export class Unseen{
  /** views: [() => ({eye,aim,fov[,near]})]. waiting(): how much is still to come: meshes held back for the driver, his own body. */
  constructor(views,{place,soft=()=>{},waiting=()=>0,clock=()=>performance.now()}){
    Object.assign(this,{views,place,soft,waiting,clock});this.i=this.calm=this.round=0;this.rough=false;this.done=!views.length;this.last=this.since=this.began=null;this.halts=0;
  }
  /** One frame behind the card. */
  update(){
    const now=this.clock(),d=this.last===null?0:now-this.last;this.last=now;this.began??=now;this.since??=now;
    if(!this.done&&d){
      const held=this.waiting();
      if(d>QUICK){this.halts++;this.rough=true}
      this.calm=d<=QUICK&&!held?this.calm+1:0;
      // A slow machine never gets quick. It is not kept in the dark for that.
      if(this.calm>=(this.round?2:CALM)||!held&&now-this.since>EACH)this._next(now);
      if(now-this.began>PATIENCE)this.done=true;
    }
    // Ready: the lens waits where the picture will open.
    const v=this.views[this.done?0:this.i]?.();if(v){this.place(v.eye,v.aim,v.fov);this.soft(this.done?null:v)}
  }
  _next(now){
    this.calm=0;this.since=now;if(++this.i<this.views.length)return;
    // Once more round, until nothing holds it up any longer.
    this.i=0;this.round++;if(this.round>1&&!this.rough)this.done=true;this.rough=false;
  }
}
