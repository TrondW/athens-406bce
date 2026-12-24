// Where the forty are. Each has three places a day. Whoever has to go to
// another place, or comes out in the morning, walks: from a corner that the
// visitor does not see, and away behind one. Only somebody far off, or after
// a jump across the map, is simply there.
import {neighbours,byId,body,anchorAt} from './neighbours.js';
const FAR=95,SEEN=46,PACE=1.2;
export class Bodies{
  constructor(life){this.life=life;this.now=new Map();this.not=new Map();this.turn=0;this.lx=this.lz=NaN}
  get host(){return this.life.host}
  get cast(){return this.host.cast}
  /** A quest wants him somewhere at this step: there he is, whatever the hour. */
  wanted(){
    const Q=this.host.quests,out=new Map();
    for(const q of Q?.active?.()??[]){const s=Q.step(q);if(s?.do!=='talk'||!s.at)continue;const who=this.who?.(s.scene);if(who?.startsWith('p-')&&byId.has(who.slice(2)))out.set(who.slice(2),[0,24,s.at[0],s.at[1],s.yaw??null,s.clip??'idle',[], '']) }
    return out;
  }
  free(x,z,r=.36){const c=this.host.collision;if(!c)return true;const y=this.host.ground(x,z);return y>.12&&!c.resolveCapsule(x,z,y,r,1.7,null).hitCount}
  open(a,b,r){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.6);let y=this.host.ground(a[0],a[1]);for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,h=this.host.ground(x,z);if(Math.abs(h-y)>.4||!this.free(x,z,r))return false;y=h}return true}
  /** Would the visitor see somebody standing there? */
  sees(p,x,z){
    const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz);if(r>SEEN)return false;if(r<5)return true;
    const l=this.host.look?.()??{x:0,z:-1};if((dx*l.x+dz*l.z)/(r*(Math.hypot(l.x,l.z)||1))<.25)return false;
    const c=this.host.collision;if(!c)return true;
    // A wall in between hides him, if it is higher than a man.
    for(let k=1.2;k<r-.6;k+=.55){const X=p.x+dx*k/r,Z=p.z+dz*k/r,y=this.host.ground(X,Z);if(c.resolveCapsule(X,Z,y+1.45,.04,.35,null).hitCount)return false}
    return true;
  }
  /** A hidden spot from which one can walk straight to him; a bend of one corner is allowed. */
  corner(p,x,z){
    const a0=Math.atan2(x-p.x,z-p.z);
    for(const r of [14,19,25])for(let k=0;k<12;k++){
      const a=a0+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/6,A=[x+Math.sin(a)*r,z+Math.cos(a)*r];
      if(!this.free(...A)||this.sees(p,...A))continue;
      if(this.open(A,[x,z]))return [A];
      for(const b of [a+.9,a-.9]){const B=[x+Math.sin(b)*r*.55,z+Math.cos(b)*r*.55];if(this.open(A,B)&&this.open(B,[x,z]))return [A,B]}
    }
    return null;
  }
  /** Where one of the forty stands. cast.head() also asks for the ground under him, which is dear for forty. */
  spot(id){const s=this.cast.people?.get(body(id));return s?s.p??s:this.cast.head(body(id))}
  put(n,a,x=a[2],z=a[3]){this.cast.place(body(n.id),{x,z,yaw:a[4]??0,clip:a[5],who:n.look,things:a[6]});this.now.set(n.id,{a,going:null,since:this.life.t})}
  drop(id){this.cast.remove(body(id));this.now.delete(id)}
  settle(id){const s=this.now.get(id);if(!s)return;const b=body(id);this.cast.clip(b,s.a[5]);const c=this.cast.people?.get(b);if(c&&s.a[4]!=null)c.turnTo=s.a[4];this.cast.look?.(b,null)}
  /** Four times a second; each time a part of the forty, so that no moment is dearer than another. */
  notice(p){
    const cast=this.cast;if(!cast?.place)return;
    // Every second time is enough; after a jump at once.
    if((this.odd=!this.odd)===false&&Math.hypot(p.x-this.lx,p.z-this.lz)<18)return;
    const jump=!(Math.hypot(p.x-this.lx,p.z-this.lz)<18);this.lx=p.x;this.lz=p.z;
    const want=this.wanted(),part=jump?neighbours:neighbours.slice(this.turn*8,this.turn*8+8);this.turn=(this.turn+1)%5;
    let sought=0;
    for(const n of part){
      const s=this.now.get(n.id),a=want.get(n.id)??anchorAt(n,p.hour),b=body(n.id);
      // Another part of the story has the body: hands off.
      if(!s&&cast.has(b))continue;
      if(s&&s.a[2]===a?.[2]&&s.a[3]===a?.[3]&&!s.leaving)continue;
      const h=s&&this.spot(n.id),hd=s?Math.hypot(h.x-p.x,h.z-p.z):0,ad=a?Math.hypot(a[2]-p.x,a[3]-p.z):0;
      if(s){
        if(jump||hd>FAR||hd>9&&!this.sees(p,h.x,h.z)){this.drop(n.id);if(a&&(jump||ad>FAR||ad>9&&!this.sees(p,a[2],a[3])))this.put(n,a);continue}
        if(s.leaving||s.not>this.life.t||sought++)continue;
        // He goes while the visitor looks on: over there, if it is near, else out of sight.
        if(a&&Math.hypot(a[2]-h.x,a[3]-h.z)<30&&this.open([h.x,h.z],[a[2],a[3]])){s.a=a;cast.clip(b,'idle');cast.walk(b,[[a[2],a[3]]],{pace:PACE,then:()=>this.settle(n.id)});continue}
        const way=this.corner(p,h.x,h.z);if(way){s.leaving=true;cast.walk(b,way.reverse(),{pace:PACE,then:()=>{if(this.now.get(n.id)===s)this.drop(n.id)}})}else s.not=this.life.t+6;
      }else if(a){
        if(jump||ad>FAR||ad>9&&!this.sees(p,a[2],a[3])){this.put(n,a);continue}
        // Looking for a way out of sight is dear: whoever finds none asks again later.
        if(this.not.get(n.id)>this.life.t||sought++)continue;
        const way=this.corner(p,a[2],a[3]);if(!way){this.not.set(n.id,this.life.t+6);continue}
        this.put(n,a,way[0][0],way[0][1]);cast.clip(b,'idle');cast.walk(b,[...way.slice(1),[a[2],a[3]]],{pace:PACE,then:()=>this.settle(n.id)});
      }
    }
  }
  clear(){for(const id of [...this.now.keys()])this.drop(id)}
}
