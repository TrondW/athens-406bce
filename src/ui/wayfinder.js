// Finds a way on foot. It asks the same ground and the same solid shapes that
// stop the walker, so a route it returns can be walked. It works in short
// slices, so a long search never holds up a frame.
const SQRT2=Math.SQRT2;
const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

class Heap{
  keys=[];values=[];
  get size(){return this.keys.length}
  push(k,v){const K=this.keys,V=this.values;let i=K.length;K.push(k);V.push(v);
    while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
  pop(){const K=this.keys,V=this.values,out=V[0],k=K.pop(),v=V.pop(),n=K.length;
    if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return out}
}

export class Wayfinder{
  // ground(x,z) → height. blocked(x,z,y) → whether a body cannot stand there.
  // begin(): called before each search.
  // haste above 1 trades the very shortest way for a much quicker answer.
  // favour(x,z) → cost of a metre there, 1 on a street and more off it.
  constructor({ground,blocked,favour=()=>1,cell=2,maxCells=90000,haste=1.3,begin=null}){Object.assign(this,{ground,blocked,favour,cell,maxCells,haste,begin,known:null})}

  // A generator: each step does a little work. Its return value is a list of
  // [x,z] from start to finish, or null when there is no way. A coarse net
  // slips past a narrow lane: if it brings nobody there, a fine one is cast.
  // near: how close is close enough, for a way asked in pieces.
  *search(from,to,{near=0}={}){
    this.begin?.();let best=null;
    for(const s of this.cell>1?[this.cell,1]:[this.cell]){
      const r=yield* this._net(from,to,s,near);if(r?.reached)return r;
      if(r&&(!best||r.short<best.short))best=r;
    }
    return best;
  }
  *_net([x0,z0],[x1,z1],s,near){
    // The net always lies in the same place, so that what one search has
    // learnt of the ground serves the next.
    if(this.known?.cell!==s||this.known.size>300000||this.known.until<performance.now()){this.known=new Map();this.known.cell=s;this.known.until=performance.now()+90000}
    // This search keeps its own net to the end, also if a gate turns meanwhile or another search begins a net of another step.
    const known=this.known;
    const at=(i,j)=>{
      const k=i*131072+j;let n=known.get(k);
      if(!n){const x=i*s,z=j*s,y=this.ground(x,z),open=!this.blocked(x,z,y);n={i,j,x,z,y,open,cost:open?this.favour(x,z):0};known.set(k,n)}
      return n;
    };
    const seen=new Map(),node=(i,j)=>{const k=i*131072+j;let n=seen.get(k);if(!n){n={at:at(i,j),i,j,g:Infinity,from:null,done:false};seen.set(k,n)}return n};
    const h=n=>Math.hypot(n.at.x-x1,n.at.z-z1)*this.haste,round=(x,z,r)=>{const out=[],m=Math.ceil(r/s),a=Math.round(x/s),b=Math.round(z/s);for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){const d=Math.hypot((a+i)*s-x,(b+j)*s-z);if(d<=r)out.push([d,a+i,b+j])}return out.sort((p,q)=>p[0]-q[0])};
    const step=(n,m,a,b)=>{const span=s*(a&&b?SQRT2:1);if(Math.abs(m.y-n.y)>.62*span)return 0;const mx=(n.x+m.x)/2,mz=(n.z+m.z)/2,my=this.ground(mx,mz);return Math.abs(my-n.y)>.62*span||this.blocked(mx,mz,my)?0:span};
    // Begin on open ground: whatever can be stepped to from here, and if
    // nothing can, the nearest free spot.
    const heap=new Heap();let any=null;
    for(const hard of [true,false]){for(const [d,i,j] of round(x0,z0,hard?s*1.6:s*3)){const n=node(i,j);if(!n.at.open||hard&&!this.clear([x0,z0],[n.at.x,n.at.z]))continue;n.g=d;heap.push(d+h(n),n);any??=n;if(!hard)break}if(any)break}
    if(!any)return null;
    // Does the goal stand in a corner of its own, behind a table or a rail?
    // Then beside it is there. Told by a small flood round it.
    let there=Math.max(s*1.6,near);
    {const first=round(x1,z1,s*4).find(([,i,j])=>at(i,j).open);
      if(!first)there=Math.max(there,12);
      else{const pool=[at(first[1],first[2])],met=new Set([pool[0]]);let open=false;
        for(let q=0;q<pool.length;q++){if(met.size>(s>1?120:420)){open=true;break}const n=pool[q];for(const [a,b] of around){const m=at(n.i+a,n.j+b);if(m.open&&!met.has(m)&&step(n,m,a,b)){met.add(m);pool.push(m)}}if(q%24===0)yield}
        const home=[...seen.values()].some(n=>met.has(n.at));
        there=Math.max(there,first[0]+s*.8);if(!open&&!home)there=Math.max(there,12)}}
    let best=any,close=h(any),work=0,visited=0;const start=close,most=this.maxCells*(s>1?1:2.5);
    while(heap.size){
      const n=heap.pop();if(n.done)continue;n.done=true;
      const d=h(n);if(d<close){close=d;best=n}
      if(d<there*this.haste)break;
      if(++visited>most)break;
      for(const [a,b] of around){
        const m=node(n.i+a,n.j+b);if(!m.at.open||m.done)continue;
        const g=n.g+s*(a&&b?SQRT2:1)*(n.at.cost+m.at.cost)/2;if(g>=m.g||!step(n.at,m.at,a,b))continue;
        m.g=g;m.from=n;heap.push(g+h(m),m);
      }
      if(++work%24===0)yield;
    }
    const path=[];for(let n=best;n;n=n.from)path.push([n.at.x,n.at.z]);path.push([x0,z0]);path.reverse();
    const reached=close<=Math.max(there,s*2.4)*this.haste;
    if(!reached&&close>start*.4)return null;
    const out=yield* this.straighten(path);
    out.reached=reached;out.short=close/this.haste;
    if(reached&&this.clear(out.at(-1),[x1,z1]))out.push([x1,z1]);
    return out;
  }

  clear([ax,az],[bx,bz]){
    const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.6));let y=this.ground(ax,az);
    for(let i=1;i<=n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,g=this.ground(x,z);
      if(Math.abs(g-y)>.62*d/n||this.blocked(x,z,g))return false;y=g}
    return true;
  }

  // Drop the corners that a walker would cut, without leaving the street.
  *straighten(path){
    if(path.length<3)return path;
    const out=[path[0]];let i=0;
    while(i<path.length-1){
      let j=i+1;
      for(let k=Math.min(path.length-1,i+14);k>i+1;k--){if(this.clear(path[i],path[k])){j=k;break}yield}
      out.push(path[j]);i=j;
    }
    return out;
  }
}

// Where along a route the walker is, and the point to walk towards.
export class Trail{
  constructor(points){this.points=points;this.leg=0;this.rest=[0];
    for(let i=points.length-2;i>=0;i--)this.rest.unshift(this.rest[0]+Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1]))}
  locate(x,z,ahead=7){
    const P=this.points;let best=Infinity,at=0;
    // Look a little way back and well forward, never at the whole line: a
    // route that passes the same corner twice must not jump.
    for(let i=Math.max(0,this.leg-1);i<Math.min(P.length-1,this.leg+5);i++){
      const [a,b]=P[i],[c,d]=P[i+1],l=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));
      const e=Math.hypot(a+(c-a)*t-x,b+(d-b)*t-z);if(e<best-.01){best=e;at=i+t}
    }
    this.leg=Math.min(Math.floor(at),P.length-2);
    let i=this.leg,t=at-i,left=ahead;
    for(;;){
      const [a,b]=P[i],[c,d]=P[i+1],l=Math.hypot(c-a,d-b),room=l*(1-t);
      if(room>=left||i===P.length-2){const u=l?Math.min(1,t+left/l):1;
        const l0=Math.hypot(P[this.leg+1][0]-P[this.leg][0],P[this.leg+1][1]-P[this.leg][1]);
        return {x:a+(c-a)*u,z:b+(d-b)*u,off:best,left:this.rest[this.leg]-(at-this.leg)*l0}}
      left-=room;i++;t=0;
    }
  }
}
