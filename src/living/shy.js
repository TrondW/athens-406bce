// Animals make way for whoever comes at them: hens and pigeons scatter, a dog,
// a goat or a donkey goes a step to the side and looks at him. They walk there
// themselves (beasts.js), only quicker than when they please.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const HASTE={dog:1.7,goat:1.4,sheep:1.4,donkey:.85,ox:.6,horse:.9};
export function createShyness({ground,hit,avoid,roll}){
  let lx=NaN,lz=NaN,vx=0,vz=0;
  /** Is the way to (x,z) open to an animal this wide? */
  function open(b,x,z,r){
    const n=Math.max(1,Math.ceil(Math.hypot(x-b.x,z-b.z)/.3));
    for(let i=1;i<=n;i++){const X=b.x+(x-b.x)*i/n,Z=b.z+(z-b.z)*i/n;if(hit(X,Z,b.y??0,r,.6).hitCount||Math.abs(ground(X,Z)-(b.y??0))>.05+.22*.3*i)return false}
    return !avoid(x,z);
  }
  return {
    move(eye,dt){const x=(eye.x-lx)/dt,z=(eye.z-lz)/dt,k=1-Math.exp(-dt/.06);lx=eye.x;lz=eye.z;if(!(Math.hypot(x,z)<12)){vx=vz=0;return}vx+=(x-vx)*k;vz+=(z-vz)*k},
    /** d: how far he is. True if it goes now. */
    mind(b,eye,d,dt){
      b.fright=Math.max(0,(b.fright??0)-dt);const v=Math.hypot(vx,vz);
      if(b.fright>0||v<.4||d>3.4||b.yoked||b.lies||b.drinks||b.k.rest||Math.abs((b.y??0)-eye.y+1)>2)return false;
      const dx=(b.x-eye.x)/(d||1),dz=(b.z-eye.z)/(d||1),on=(dx*vx+dz*vz)/v,side=dx*vz-dz*vx<0?-1:1;
      if(b.k.birds){
        if(on<.35||d>.95+.32*v)return false;
        // Each its own way, but none towards him.
        for(let i=0;i<5;i++){const a=Math.atan2(dx,dz)+side*(.25+.35*i)*(i&1?-1:1)+(roll()-.5)*.7,far=.9+.35*v+.8*roll(),x=b.x+Math.sin(a)*far,z=b.z+Math.cos(a)*far;
          if(Math.hypot(x-b.home[0],z-b.home[1])<5.5&&open(b,x,z,.1)){b.goal=[x,z];b.walked=0;b.peck=0;b.haste=Math.min(3,1.1+.45*v+.5*roll());b.fright=.5+.5*roll();b.rest=.8+1.2*roll();return true}}
        b.fright=.3;return false;
      }
      if(on<.55||d>b.k.half*b.size*.55+.95+.12*v)return false;
      const ux=vz/v*side,uz=-vx/v*side;b.wantTurn=Math.max(-.7,Math.min(.7,wrap(Math.atan2(-dx,-dz)-b.yaw)))*b.k.look;b.wantPitch=-.08;b.rest=2.5;
      for(const s of [1,-1])for(const far of [.95,.6]){const x=b.x+ux*s*far+dx*.35,z=b.z+uz*s*far+dz*.35;if(Math.hypot(x-b.home[0],z-b.home[1])<4&&open(b,x,z,.26)){b.goal=[x,z];b.walked=0;b.haste=HASTE[b.id.split('_')[0]]??1;b.fright=1.4;return true}}
      b.fright=.8;return false;
    }};
}
