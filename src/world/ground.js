// The ground under everything that stands, walks or rolls.
//
// Three heights share one place on the map and must not be confused:
//   terrain(x,z)   what the survey measured
//   drawn(x,z)     the earth as the picture shows it (coarser far out, cut away
//                  where a road or a cellar was dug)
//   support(x,z)   what carries a foot, a wheel or a post
//
// Whoever builds something to stand on registers it here:
//   deck    complete in itself, such as a harbour mole or a temple floor.
//           It carries unless the earth beside it is higher
//   cut     takes the place of the earth, such as the floor of a dug cellar
//   paving  lies on the earth, such as the cobbles of a street
//   mesh    any drawn surface that faces up
import {Box3,Matrix4} from 'three';
import {finishOf} from '../materials/finish.js';

const CELL=8,LAP=4096;   // metres; triangles in one stretch of memory
const FULL=96;           // a cell with more faces is divided by the metre once it has been asked a few times
const MEMORY=2**17;      // answers remembered before starting afresh
const cellKey=(i,j)=>(i+32768)*65536+j+32768;
export const LOW=1.55;  // reach over the earth of steps and plinths
export const HIGH=4.8;  // of stairs, terraces and ramps
export const HEAD=2.1;  // from the ground to a floor under which one can walk
const feet=[[.20,0],[-.20,0],[0,.20],[0,-.20],[.14,.14],[-.14,.14],[.14,-.14],[-.14,-.14]];

/** Declare a mesh as something to stand on, `reach` metres above the earth at most. */
export const standable=(mesh,reach=LOW)=>(Object.assign(mesh.userData,{walkable:true,walkableMaxLift:reach}),mesh);
/** Declare a span, such as the deck of a bridge, that people can also walk beneath. */
export const openBelow=mesh=>(mesh.userData.openBelow=true,mesh);

const soles={earth:'clay',wood:'wood',street:null,road:null,leaf:null};
/** What a walkable mesh sounds like underfoot: 'stone', 'wood', 'clay', 'gravel',
 *  or null for a road, whose own rules hold. The maker may say so in
 *  userData.tread; otherwise the finish of its material does. */
export function treadOf(mesh){
  if(mesh.userData.tread!==undefined)return mesh.userData.tread;
  const material=[mesh.material].flat()[0],finish=material?.userData?finishOf(material,mesh):{};
  if(finish.variant==='precinctFill')return 'clay';
  return finish.kind in soles?soles[finish.kind]:'stone';
}

export class Ground {
  constructor({terrain,drawn=terrain}){
    Object.assign(this,{terrain,drawn});
    this.decks=[];this.cuts=[];this.pavings=[];this.meshes=[];
    // Over a million triangles: nine numbers and a class each, in stretches
    // that never move. Each cell of the grid leads to a chain of [face, next].
    this.faces=0;this.corners=[];this.classes=[];this.kinds=[];
    this.grid=new Map();this.links=0;this.chain=[];this.cache=new Map();
    this.full=new Map(); // cell -> how often asked, then its square metres
  }

  /** at(x,z) gives a height, or null or undefined where this surface is not. */
  add(kind,id,at,{earth=this.drawn}={}){
    const list={deck:this.decks,cut:this.cuts,paving:this.pavings}[kind];
    if(!list)throw Error('Unknown kind of ground '+kind);
    if(list.some(s=>s.id===id))throw Error('Ground '+id+' is registered twice');
    list.push({id,at,earth});
    this.cache.clear();
    return this;
  }

  /** Earth, cellars and paving, without the meshes. */
  floor(x,z){
    let y;
    for(const s of this.cuts)if((y=s.at(x,z))!=null)break;
    y??=this.drawn(x,z);
    for(const s of this.pavings)y=Math.max(y,s.at(x,z)??-Infinity);
    return y;
  }

  /** The middle [x,z] of every face one can pass beneath: bridges and covered gates. */
  *spans(){
    for(let i=0;i<this.faces;i++){
      const block=Math.floor(i/LAP),k=i%LAP;
      if(!this.kinds[this.classes[block][k]].open)continue;
      const t=this.corners[block],b=9*k;
      yield [(t[b]+t[b+3]+t[b+6])/3,(t[b+2]+t[b+5]+t[b+8])/3];
    }
  }

  /** The faces of a full cell, one list for each square metre, in the order of its chain. */
  divide(key,i,j){
    const lists=Array(CELL*CELL).fill(null),into=(a,b,c,o)=>[Math.max(0,Math.floor(Math.min(a,b,c))-o),Math.min(CELL-1,Math.floor(Math.max(a,b,c))-o)];
    for(let at=this.grid.get(key)??-1;at>=0;){
      const link=this.chain[at>>>13],face=link[2*(at&8191)];at=link[2*(at&8191)+1];
      const t=this.corners[Math.floor(face/LAP)],b=9*(face%LAP);
      const [u0,u1]=into(t[b],t[b+3],t[b+6],i*CELL),[v0,v1]=into(t[b+2],t[b+5],t[b+8],j*CELL);
      for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++)(lists[u+CELL*v]??=[]).push(face);
    }
    const none=new Int32Array(0),out=lists.map(l=>l?Int32Array.from(l):none);
    this.full.set(key,out);return out;
  }

  /** The height at one point. `from` is where the feet are now. */
  point(x,z,from){
    let earth;
    for(const s of this.cuts)if((earth=s.at(x,z))!=null)break;
    earth??=this.drawn(x,z);
    let best=earth;this.on=null;
    for(const s of this.pavings)best=Math.max(best,s.at(x,z)??-Infinity);
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=cellKey(i,j),asked=this.full.size?this.full.get(key):undefined;
    const list=typeof asked==='object'?asked[Math.floor(x)-i*CELL+CELL*(Math.floor(z)-j*CELL)]:null;
    let at=list?-1:this.grid.get(key)??-1,n=0;
    for(;;){
      let face;
      if(list){if(n>=list.length)break;face=list[n++]}
      else{
        if(at<0)break;
        const link=this.chain[at>>>13];face=link[2*(at&8191)];at=link[2*(at&8191)+1];n++;
      }
      const t=this.corners[Math.floor(face/LAP)],b=9*(face%LAP);
      const x0=t[b],y0=t[b+1],z0=t[b+2],x1=t[b+3],z1=t[b+5],x2=t[b+6],z2=t[b+8];
      if(x<x0&&x<x1&&x<x2||x>x0&&x>x1&&x>x2||z<z0&&z<z1&&z<z2||z>z0&&z>z1&&z>z2)continue;
      const dx1=x1-x0,dz1=z1-z0,dx2=x2-x0,dz2=z2-z0;
      const det=dx1*dz2-dx2*dz1;
      if(Math.abs(det)<1e-8)continue;
      const px=x-x0,pz=z-z0,k=1/det;
      const u=(px*dz2-dx2*pz)*k;
      if(u<-1e-4||u>1.0001)continue;
      const v=(dx1*pz-px*dz1)*k;
      if(v<-1e-4||u+v>1.0001)continue;
      const y=y0+u*(t[b+4]-y0)+v*(t[b+7]-y0);
      // A floor buried in the hill is not one. One far above the hill counts
      // only if its maker says so. A span is a roof to who stands below it;
      // any other high floor is the top of something solid and bars the way.
      const kind=this.kinds[this.classes[Math.floor(face/LAP)][face%LAP]];
      if(y<earth-.15||y>earth+kind.reach)continue;
      if(kind.open&&y>from+HEAD){this.beneath=true;continue}
      if(y>best){best=y;this.on=kind}
    }
    if(!list&&n>FULL){if(asked>=4)this.divide(key,i,j);else this.full.set(key,(asked??0)+1)}
    return best;
  }

  /**
   * What carries at this place. `by` is 'sandal', 'sole' (one foot, bent to the
   * slope), 'wheel' or 'stall' (a post
   * bedded in the soil under the road). Give `from`, the present height of the
   * feet, where one can also walk beneath something: the way over a bridge and
   * the way under it are then two ways.
   */
  support(x,z,by='sandal',from=Infinity){
    for(const s of this.decks){
      const y=s.at(x,z);
      if(y!=null)return Math.max(s.earth(x,z),y);
    }
    if(by==='wheel'||by==='sole')return this.point(x,z,from); // both are laid to the slope by who asks
    const stall=by==='stall',key=((Math.round(x*10)+2097152)*4194304+Math.round(z*10)+2097152)*2+(stall?1:0);
    const known=this.cache.get(key);
    if(known!==undefined&&known<=from+HEAD)return known;
    const at=(x,z)=>stall?this.drawn(x,z):this.point(x,z,from);
    this.beneath=false;
    const y=at(x,z);
    let top=y,flat=true;
    for(const [u,v] of feet){
      const h=at(x+u,z+v);
      if(Math.abs(h-y)>=.04)flat=false;
      if(h>top&&h-y<.04)top=h;
    }
    // On a slope the sole meets the uphill side first.
    const height=y+Math.min(.014,Math.max(0,top-y)*.35);
    // One cell of the memory may straddle two treads. Keep level ground only,
    // and nothing that was found beneath a bridge.
    if(flat&&!this.beneath){if(this.cache.size>=MEMORY)this.cache.clear();this.cache.set(key,height)}
    return height;
  }

  /**
   * What the foot meets there, as treadOf says it. Null where the earth itself
   * or the paving of a street carries. `from` as in support().
   */
  underfoot(x,z,from=Infinity){
    for(const s of this.decks){const y=s.at(x,z);if(y!=null)return y>s.earth(x,z)+.05?'stone':null}
    this.point(x,z,from);
    return this.on?.tread??null;
  }

  /** Every upward face of a mesh whose maker declares it `walkable`. */
  addMesh(mesh,{reach=mesh.userData.walkable===true?mesh.userData.walkableMaxLift??HIGH:LOW}={}){
    const g=mesh.geometry;
    if(!g?.attributes.position)return false;
    if(mesh.isInstancedMesh){mesh.computeBoundingBox();mesh.computeBoundingSphere();}
    else if(!g.boundingBox)g.computeBoundingBox();
    const box=new Box3().copy(mesh.isInstancedMesh?mesh.boundingBox:g.boundingBox).applyMatrix4(mesh.matrixWorld);
    if(!isFinite(box.min.x)||!isFinite(box.max.x))return false;
    this.meshes.push({mesh,reach,box});
    if(mesh.isInstancedMesh)for(let i=0,m=new Matrix4(),w=new Matrix4();i<(mesh.count||0);i++){
      mesh.getMatrixAt(i,m);
      this.addFaces(mesh,w.multiplyMatrices(mesh.matrixWorld,m),reach);
    }else this.addFaces(mesh,mesh.matrixWorld,reach);
    this.cache.clear();
    return true;
  }

  addFaces(mesh,matrix,reach){
    const g=mesh.geometry,p=g.attributes.position.array,ix=g.index?.array,e=matrix.elements;
    // A shared mesh may begin with the floor and continue with fixtures.
    const count=mesh.userData.walkableTriangles??Math.floor((ix?g.index.count:g.attributes.position.count)/3);
    // How far a face may lean: 39 degrees, or 45 where the maker cut arrises.
    const lean=mesh.userData.walkableChamfers===true?.49:.6084;
    // Treads whose worn front edge is part of the step.
    const nosing=mesh.userData.walkableNosing===true;
    const sign=matrix.determinant()<0?-1:1,open=mesh.userData.openBelow===true,tread=treadOf(mesh),v=[0,0,0,0,0,0,0,0,0],own=[0,0,0];
    let kind=this.kinds.findIndex(k=>k.reach===reach&&k.open===open&&k.tread===tread);
    if(kind<0)kind=this.kinds.push({reach,open,tread})-1;
    if(kind>255)throw Error('Too many kinds of floor');
    for(let t=0;t<count;t++){
      for(let c=0;c<3;c++){
        const i=(ix?ix[t*3+c]:t*3+c)*3,x=p[i],y=p[i+1],z=p[i+2];
        v[3*c]=e[0]*x+e[4]*y+e[8]*z+e[12];v[3*c+1]=e[1]*x+e[5]*y+e[9]*z+e[13];v[3*c+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        own[c]=z;
      }
      const [x0,y0,z0,x1,y1,z1,x2,y2,z2]=v;
      const ax=x1-x0,ay=y1-y0,az=z1-z0,bx=x2-x0,by=y2-y0,bz=z2-z0;
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,area=nx*nx+ny*ny+nz*nz;
      if(area<1e-10||ny*sign<=0)continue; // the underside carries nobody
      const up=ny*ny/area;
      if(up<lean){
        // Not risers, cheeks or the underside, whatever their angle.
        if(!nosing||up<.49||Math.max(y0,y1,y2)-Math.min(y0,y1,y2)>.04||Math.max(...own)-Math.min(...own)>.04)continue;
      }
      const west=Math.min(x0,x1,x2),east=Math.max(x0,x1,x2),north=Math.min(z0,z1,z2),south=Math.max(z0,z1,z2);
      const i0=Math.floor(west/CELL),i1=Math.floor(east/CELL),j0=Math.floor(north/CELL),j1=Math.floor(south/CELL);
      if(i1-i0>40||j1-j0>40)continue; // a face as wide as a district is no floor
      const face=this.faces++,k=face%LAP;
      if(!k){this.corners.push(new Float64Array(9*LAP));this.classes.push(new Uint8Array(LAP))}
      const corners=this.corners[this.corners.length-1];for(let n=0;n<9;n++)corners[9*k+n]=v[n];this.classes[this.classes.length-1][k]=kind;
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
        const key=cellKey(i,j),link=this.links++;
        if(!(link&8191))this.chain.push(new Int32Array(16384));
        const chain=this.chain[this.chain.length-1],at=2*(link&8191);chain[at]=face;chain[at+1]=this.grid.get(key)??-1;this.grid.set(key,link);
        if(this.full.size)this.full.delete(key);
      }
    }
  }
}
