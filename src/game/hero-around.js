// What stands about him, felt a few directions at a time: how far it is to the
// next wall all round, at the height of the lens and above the walls of a yard.
// The camera asks it two things: whether he is in a small room, and how much
// room there is on a side of him to look from.
export const N=24,FAR=9;
const TAU=Math.PI*2,OPEN=4.6,SECTOR=.5*Math.sin(TAU/N);
// Square metres in sight at which the view goes to his eyes, and at which it comes out again.
const SMALL=27,LARGE=33;

export class Around{
  /** cast(world,from,to,radius): how far a ball gets, 0 to 1 (hero-camera.js). */
  constructor(cast){this.cast=cast;this.low=new Float64Array(N);this.high=new Float64Array(N);this.flat=new Float64Array(N);this.o=[0,0,0];this.t=[0,0,0];this.reset()}
  reset(){this.low.fill(FAR);this.high.fill(FAR);this.i=this.due=0;this.small=false;this.sure=0;this.known=false}
  _ray(world,ring,i,x,y,z){
    const {o,t}=this,a=i*TAU/N;o[0]=x;o[1]=t[1]=y;o[2]=z;t[0]=x+Math.sin(a)*FAR;t[2]=z+Math.cos(a)*FAR;ring[i]=this.cast(world,o,t,.1)*FAR;
  }
  /** x,y,z: his feet, or where they will be in a moment. all: every direction at once, for the first picture after a cut. */
  feel(dt,world,x,y,z,all=false){
    if(!world)return;
    all||=!this.known;this.known=true;
    // So many a second, not so many a picture: a slow machine feels the same as a fast one.
    this.due=all?N:Math.min(N,this.due+dt*200);if(all)this.i=0;
    for(;this.due>=1;this.due--,this.i=(this.i+1)%N){this._ray(world,this.low,this.i,x,y+1.7,z);this._ray(world,this.high,this.i,x,y+2.55,z)}
    // Above the walls of a yard the sky is open on all sides. A room has walls all round but for a door; a lane is open at both ends.
    const {high,flat}=this;let open=0,through=false,most=0,from=0;
    for(let i=0;i<N;i++)if(high[i]>=OPEN){open++;const k=i+N/2;if(high[k%N]>=OPEN||high[(k+1)%N]>=OPEN||high[(k-1)%N]>=OPEN)through=true;
      if(high[(i+N-1)%N]<OPEN){let n=1;while(n<N&&high[(i+n)%N]>=OPEN)n++;if(n>most){most=n;from=i}}}
    // The widest opening may be the door he came in by: it is as far away as the wall beside it.
    let area=0;flat.set(high);const a=high[(from+N-1)%N],b=high[(from+most)%N];
    if(most&&a*a+b*b-2*a*b*Math.cos((most+1)*TAU/N)<4){for(let n=0;n<most;n++)flat[(from+n)%N]=a+(b-a)*(n+1)/(most+1)}
    for(let i=0;i<N;i++)area+=SECTOR*flat[i]*flat[(i+1)%N];
    this.open=open;this.area=area;
    const now=this.small?!(open>=10||area>LARGE):open<=7&&!through&&area<SMALL;
    if(all)this.small=now,this.sure=0;else if(now===this.small)this.sure=0;else if((this.sure+=dt)> .06){this.small=now;this.sure=0}
  }
  /** How far it is to a wall at the height of the lens, in the direction (sin a, cos a). */
  free(a){const u=((a/TAU*N)%N+N)%N,i=Math.floor(u),f=u-i;return this.low[i%N]*(1-f)+this.low[(i+1)%N]*f}
}

/** From where it is to where it should be in a given time, soft at both ends and also when it is sent back halfway. */
export class Glide{
  constructor(x=0){this.set(x)}
  set(x=0){this.x=this.goal=x;this.v=this.a=0;this.t=this.T=0;return this}
  go(goal,T){
    if(goal===this.goal)return;if(!(T>0)){this.set(goal);return}this._plan(goal,T);
  }
  /** Be there in T seconds at the latest. */
  within(T){if(this.T-this.t>T+.05)this._plan(this.goal,T)}
  _plan(goal,T){
    this.goal=goal;const {x,v,a}=this,d=goal-x,V=v*T,A=a*T*T;this.t=0;this.T=T;
    this.k=[x,V,A/2,10*d-6*V-1.5*A,-15*d+8*V+1.5*A,6*d-3*V-.5*A];
  }
  /** Where it will be in t seconds. */
  at(t){const u=(this.t+t)/this.T;if(!(u<1))return this.goal;const {k}=this;return k[0]+u*(k[1]+u*(k[2]+u*(k[3]+u*(k[4]+u*k[5]))))}
  get still(){return this.t>=this.T}
  step(dt){
    if(this.t>=this.T)return this.x;
    this.t+=dt;const {T,k}=this,u=this.t/T;if(u>=1-1e-9){const g=this.goal;this.x=g;this.v=this.a=0;this.t=T;return g}
    this.x=k[0]+u*(k[1]+u*(k[2]+u*(k[3]+u*(k[4]+u*k[5]))));
    this.v=(k[1]+u*(2*k[2]+u*(3*k[3]+u*(4*k[4]+u*5*k[5]))))/T;this.a=(2*k[2]+u*(6*k[3]+u*(12*k[4]+u*20*k[5])))/T/T;return this.x;
  }
}
