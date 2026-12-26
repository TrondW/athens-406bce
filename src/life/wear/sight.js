// What stands in the picture. What he runs into (game/hero-camera.js, ballCast) is not all that one sees: a roll of wool on a counter,
// a cloth on a line and a table top are nothing to bump into, and hide him all the same. So what is really drawn within a few metres
// of him is sorted into small cells once, in portions, and from every place where the lens could stand rays go to his shoulders, his
// waist and his feet. People are not in it: they step aside (room.js) or are asked after by name (mirror.js).
//   const s=new Sight(engine,[x,y,z],{skip})     his feet, in the city's coordinates; null of it without a drawn city
//   s.work(ms)                                   true when all is sorted in
//                                              reach, mid: how far round which place; else REACH metres round his feet
//   s.hidden(E,part='all',tall,at)               0 to 1: how much of this part of him is hidden from E. part: all tunic belt feet head …;
//                                              room: as far to either side as his arms go. at: if he stood there, [x,y,z]
//   s.sees(E,P)                                  is there nothing between two points?
//   s.free(x,z,r,y)                              is there room for a man there, r metres round him, from his shins to his head? y: the ground there
//   Sight.ahead(engine,[x,y,z],{skip,mid})       begun while he reads the counter: Sight.of() goes on with it if he stands where he stood
import {Matrix4,Sphere,Vector3} from 'three';
import {allPlacements} from '../../world/tree-batches.js';
import {finishOf} from '../../materials/finish.js';
import {roleOf} from '../../core/roles.js';
/** Metres: how far round him, how high above and from where above his feet, and the size of a cell. */
export const REACH=5,HIGH=2.7,LOW=.09,CELL=.07;
/** Nearer than this to him nothing is asked: there are his own clothes. */
const HIM=.30;
const H=Math.ceil((HIGH-LOW)/CELL),SHARE=6000,FACES=1500,PIECES=12000;
/** Heights above his feet and how far to either side, for a man of ordinary height. */
const SPOTS={shoulders:[1.42,.19],chest:[1.18,.20],waist:[1.0,.17],lap:[.74,.17],knees:[.48,.14],feet:[.11,.14],head:[1.64,.05],arms:[1.3,.55],sweep:[.7,.48],floor:[.13,.46]},ALL=['shoulders','chest','waist','lap','knees','feet'];
export const BANDS={all:ALL,tunic:['shoulders','chest','waist','lap'],mantle:ALL,hem:['lap','knees'],belt:['waist'],feet:['feet'],head:['head'],hand:ALL,room:['arms','sweep','floor']};
const THIN=new Set(['smoke','flame','wick','ember','dust','rain','bird','plume','decal','shadow','basic']);
/** Milliseconds for which what was seen holds good, if he has not moved. */
const KEEPS=6e4;let begun=null;
const drawn=new WeakMap();
/** Does it hide anything, as far as it can be said without looking where it is? */
function hides(o){
  const m=[o.material].flat()[0],was=drawn.get(o);if(was&&was[0]===m)return was[1];
  let v=!!m&&!o.isSkinnedMesh&&!m.userData?.citizen&&!m.isSpriteMaterial&&m.visible!==false&&m.colorWrite!==false&&!(m.transparent&&(m.opacity<.45||m.depthWrite===false));
  if(v){const r=roleOf(o),k=finishOf(m,o)?.kind;v=!(r.ground||r.water||r.fires||r.moves&&r.moves!=='door')&&!THIN.has(k)}
  drawn.set(o,[m,v]);return v;
}
export class Sight{
  constructor(engine,[x,y,z],{skip=[],reach=REACH,mid=null}={}){
    this.at=[x,y,z];this.mid=mid??this.at;this.reach=reach;const N=this.N=Math.ceil(2*reach/CELL);this.cells=new Uint8Array(N*N*H);this.done=false;this.n=0;this.pieces=0;this.faces=0;
    const root=engine.worldRoot??engine.scene;this.go=root?this._fill(root,engine,new Set(skip)):null;if(!this.go)this.done=true;
  }
  static of(engine,at,o){
    if(!engine?.worldRoot||!engine.floatingOrigin)return null;
    const s=begun;if(s&&s.engine===engine&&performance.now()-s.since<KEEPS&&Math.hypot(...s.at.map((v,i)=>v-at[i]))<.05)return s;
    const n=new Sight(engine,at,o);n.engine=engine;n.since=performance.now();return begun=n;
  }
  static ahead(engine,at,o){
    const s=Sight.of(engine,at,o);if(!s||s.done||s.goes)return s;s.goes=true;const on=()=>{if(begun===s&&!s.work(3))setTimeout(on,16)};setTimeout(on,0);return s;
  }
  work(ms=4){
    if(this.done)return true;const till=performance.now()+ms;
    while(performance.now()<till)if(this.go.next().done){this.done=true;this.go=null;break}
    return this.done;
  }
  *_fill(root,engine,skip){
    const [x,z]=engine.floatingOrigin.worldToLocalXZ(this.mid[0],this.mid[2]),y=this.at[1]+(root.position?.y??0),list=[],open=[root],c=new Vector3(),ball=new Sphere(),far=this.reach*1.42;let k=0;
    while(open.length){
      const o=open.pop();if(!o.visible||skip.has(o))continue;for(const q of o.children)open.push(q);
      if(o.isMesh&&o.geometry?.attributes?.position&&(o.layers.mask&1)&&hides(o)){
        const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
        if(o.isInstancedMesh)list.push(o);else{ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);if(Math.hypot(ball.center.x-x,ball.center.z-z)<far+ball.radius&&Math.abs(ball.center.y-y-1)<2+ball.radius)list.push(o)}
      }
      if(!(++k%400))yield;
    }
    const m=new Matrix4(),to=new Matrix4().makeTranslation(-x,-y,-z),base=new Matrix4();
    for(const o of list){
      const g=o.geometry;base.multiplyMatrices(to,o.matrixWorld);
      if(!o.isInstancedMesh){yield* this._faces(g,base);continue}
      const all=allPlacements.get(o),a=all?.matrices??o.instanceMatrix.array,n=all?.count??o.count,b=base.elements,s=g.boundingSphere,wide=Math.hypot(s.center.x,s.center.y,s.center.z)+s.radius,big=Math.max(Math.hypot(b[0],b[1],b[2]),Math.hypot(b[4],b[5],b[6]),Math.hypot(b[8],b[9],b[10]));
      for(let i=0;i<n;i++){
        if(!(i%SHARE)&&i)yield;const j=16*i,X=a[j+12],Y=a[j+13],Z=a[j+14],u=b[0]*X+b[4]*Y+b[8]*Z+b[12],w=b[2]*X+b[6]*Y+b[10]*Z+b[14];if(u>40||u<-40||w>40||w<-40)continue;
        const r=wide*big*Math.max(Math.hypot(a[j],a[j+1],a[j+2]),Math.hypot(a[j+4],a[j+5],a[j+6]),Math.hypot(a[j+8],a[j+9],a[j+10]));if(!(r>0)||Math.hypot(u,w)>far+r)continue;
        yield* this._faces(g,m.fromArray(a,j).premultiply(base));
      }
      yield;
    }
  }
  *_faces(g,m){
    const REACH=this.reach,p=g.attributes.position,ix=g.index,e=m.elements,from=g.drawRange.start,to=Math.min(ix?ix.count:p.count,from+g.drawRange.count);if(!(p.array??p.data?.array)?.length)return;
    const t=[0,0,0,0,0,0,0,0,0];this.n++;
    for(let k=from,n=0;k+2<to;k+=3){
      if(!(++n%FACES)||this.pieces>PIECES){this.pieces=0;yield}let low=1e9,high=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      for(let q=0;q<3;q++){const i=ix?ix.getX(k+q):k+q,x=p.getX(i),y=p.getY(i),z=p.getZ(i),X=t[3*q]=e[0]*x+e[4]*y+e[8]*z+e[12],Y=t[3*q+1]=e[1]*x+e[5]*y+e[9]*z+e[13],Z=t[3*q+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        if(Y<low)low=Y;if(Y>high)high=Y;if(X<x0)x0=X;if(X>x1)x1=X;if(Z<z0)z0=Z;if(Z>z1)z1=Z}
      if(high<LOW||low>HIGH||x0>REACH||x1<-REACH||z0>REACH||z1<-REACH)continue;this.faces++;this._put(...t,0);
    }
  }
  /** A face that is larger than a cell goes in piece by piece. */
  _put(ax,ay,az,bx,by,bz,cx,cy,cz,deep){
    this.pieces++;const REACH=this.reach;
    if(Math.max(ay,by,cy)<LOW||Math.min(ay,by,cy)>HIGH||Math.min(ax,bx,cx)>REACH||Math.max(ax,bx,cx)<-REACH||Math.min(az,bz,cz)>REACH||Math.max(az,bz,cz)<-REACH)return;
    const ab=(ax-bx)**2+(ay-by)**2+(az-bz)**2,bc=(bx-cx)**2+(by-cy)**2+(bz-cz)**2,ca=(cx-ax)**2+(cy-ay)**2+(cz-az)**2,most=Math.max(ab,bc,ca);
    if(most<CELL*CELL*.8||deep>22){this._mark((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3);if(most>CELL*CELL*.2){this._mark(ax,ay,az);this._mark(bx,by,bz);this._mark(cx,cy,cz)}return}
    if(most===ab){const x=(ax+bx)/2,y=(ay+by)/2,z=(az+bz)/2;this._put(ax,ay,az,x,y,z,cx,cy,cz,deep+1);this._put(x,y,z,bx,by,bz,cx,cy,cz,deep+1)}
    else if(most===bc){const x=(bx+cx)/2,y=(by+cy)/2,z=(bz+cz)/2;this._put(ax,ay,az,bx,by,bz,x,y,z,deep+1);this._put(ax,ay,az,x,y,z,cx,cy,cz,deep+1)}
    else{const x=(ax+cx)/2,y=(ay+cy)/2,z=(az+cz)/2;this._put(ax,ay,az,bx,by,bz,x,y,z,deep+1);this._put(x,y,z,bx,by,bz,cx,cy,cz,deep+1)}
  }
  _mark(x,y,z){const {N,reach:REACH}=this,i=Math.floor((x+REACH)/CELL),j=Math.floor((y-LOW)/CELL),k=Math.floor((z+REACH)/CELL);if(i>=0&&j>=0&&k>=0&&i<N&&k<N&&j<H)this.cells[(k*N+i)*H+j]=1}
  /** From one point to the other, both in the city's coordinates. Near him, by the way he goes round himself, nothing is asked. */
  sees(E,P,near=HIM){
    const {N,reach:REACH}=this,Y=this.at[1],ax=E[0]-this.mid[0],ay=E[1]-Y,az=E[2]-this.mid[2],dx=P[0]-E[0],dy=P[1]-E[1],dz=P[2]-E[2],l=Math.hypot(dx,dy,dz),n=Math.ceil(l/(CELL*.6)),flat=Math.hypot(dx,dz)||1,last=1-near/flat;
    for(let q=0;q<=n*last;q++){const t=q/n,i=Math.floor((ax+dx*t+REACH)/CELL),j=Math.floor((ay+dy*t-LOW)/CELL),k=Math.floor((az+dz*t+REACH)/CELL);if(i>=0&&j>=0&&k>=0&&i<N&&k<N&&j<H&&this.cells[(k*N+i)*H+j])return false}
    return true;
  }
  /** Three rays to each height: to his middle and to either side of him, as the lens sees him. */
  hidden(E,part='all',tall=1,at=this.at){
    const [X,Y,Z]=at,x=E[0]-X,z=E[2]-Z,l=Math.hypot(x,z)||1,sx=z/l,sz=-x/l;let n=0,shut=0;
    for(const b of BANDS[part]??ALL){const [h,w]=SPOTS[b];for(const s of [-1,0,1]){n++;if(!this.sees(E,[X+sx*w*s,Y+h*tall,Z+sz*w*s]))shut++}}
    return shut/n;
  }
  /** Room for him to stand: no board, no basket and no cloth that hangs down. */
  free(x,z,r=.3,y=this.at[1]){
    const {N,reach,cells}=this,u=x-this.mid[0]+reach,v=z-this.mid[2]+reach,R=Math.ceil(r/CELL),a=Math.floor(u/CELL),b=Math.floor(v/CELL),up=y-this.at[1]-LOW,from=Math.max(0,Math.ceil((up+.22)/CELL)),to=Math.min(H,Math.floor((up+1.72)/CELL));
    for(let i=a-R;i<=a+R;i++)for(let k=b-R;k<=b+R;k++){if(i<0||k<0||i>=N||k>=N||Math.hypot((i+.5)*CELL-u,(k+.5)*CELL-v)>r)continue;const o=(k*N+i)*H;for(let j=from;j<to;j++)if(cells[o+j])return false}return true;
  }
}
