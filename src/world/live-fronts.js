// The dressed house walls of the highlight film, in the city people walk.
// The ground is divided into yards of 24 m. As the walker comes near, each
// yard's walls are read and laid out a few milliseconds at a time, once, and
// then only shown or hidden. Everything dissolves before its yard is dropped.
//
// All goods share one BatchedMesh and all wear on the plaster one
// InstancedMesh, so a street costs two draws and their shadows.
import {partBefore} from '../game/hero-fade.js';
import * as T from 'three';
import {goodsMaterial,wearMaterial,modelBook,layout,soup,sort} from './house-fronts.js';
import {standing} from './house-front-kit.js';
import {fronts,frontPart} from './street-front-kit.js';
import {openingMaterial} from './open-doors.js';
import {RectIndex} from '../core/rect-index.js';
import {indoors} from '../city/roofed-rooms.js';
import {yardBases} from '../city/planned-quarter.js';
import {gardenBeds} from '../city/public-places.js';
import {stoneHerms,hermShaft} from '../arch/stone-herm.js';
import {allPlacements} from './tree-batches.js';
import {declareRole,within} from '../core/roles.js';
import {shadeBatch} from '../core/shade-form.js';
import {frameShare} from '../core/frame-share.js';
import {LOOSE} from './jars/jar-parts.js';
import {hermHead as hurtHead,setCarver,setHermHead,setNiche} from './small-places.js';

export const YARD=24;
const REACH=50,SHOW=56,FAR=84,PLAN=96,DOORS=1200,PARTS=1400,MARGIN=7,VERSIONS=2,MAX=3600,MARKS=9000,CORNERS=1100000;
// The rock of the Acropolis and the city wall keep to their own dressing.
const summit=(x,z)=>(x/178)**2+(z/92)**2<1;

// The herm of the crossroads at doorstep size, with the same carved head; those struck or mended since 415 get theirs from small-places.js.
const S=.70;
export function doorHerm(head,face=true){
  const type=stoneHerms.roadside,at=[],normal=[],color=[],v=new T.Vector3(),stone=new T.Color(0xdacbb2);
  for(const [g,scale,lift] of [[hermShaft(type),1,0],...face?[[head,type.faceScale,type.seat]]:[]]){
    const q=g.index?g.toNonIndexed():g,p=q.attributes.position,n=q.attributes.normal,c=q.attributes.color;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).multiplyScalar(scale*S);at.push(v.x,v.y+lift*S,v.z+.27);
      normal.push(n.getX(i),n.getY(i),n.getZ(i));
      const k=c?c.getY(i):1;color.push(stone.r*k,stone.g*k,stone.b*k);
    }
  }
  const out=new T.BufferGeometry();
  for(const [name,list] of [['position',at],['normal',normal],['color',color]])out.setAttribute(name,new T.Float32BufferAttribute(list,3));
  return out;
}

export function createLiveFronts({hermHead=null,root,heightAt,walkableHeightAt,collisionWorld,houses=[],doors:streetDoors=[],covered=[]}){
  const group=new T.Group();group.name='front:live';
  const doorstep=hermHead&&doorHerm(hermHead),headless=hermHead&&doorHerm(hermHead,false),model=modelBook(),yards=new Map(),index=new Map(),taken=[...covered],used=[];
  const goods=new T.BatchedMesh(MAX,CORNERS,0,partBefore(goodsMaterial(REACH)));
  goods.name='front:goods';goods.frustumCulled=false;goods.sortObjects=false;
  goods.castShadow=goods.receiveShadow=goods.userData.castShadow=true;
  // Pots beyond this throw a shadow of a few pixels. The sun's map reaches further.
  const nearSun=new T.OrthographicCamera(),goodsShade=shadeBatch(goods);
  goods.onBeforeShadow=(renderer,_object,_camera,sun,geometry,depth)=>{
    if(!sun.isOrthographicCamera){goods.onBeforeRender(renderer,null,sun,geometry,depth);return goodsShade.draw()}
    const half=Math.min(34,sun.right);nearSun.left=nearSun.bottom=-half;nearSun.right=nearSun.top=half;
    nearSun.near=sun.near;nearSun.far=sun.far;nearSun.coordinateSystem=sun.coordinateSystem;nearSun.updateProjectionMatrix();
    nearSun.matrixWorld.copy(sun.matrixWorld);nearSun.matrixWorldInverse.copy(sun.matrixWorldInverse);
    goods.onBeforeRender(renderer,null,nearSun,geometry,depth);goodsShade.draw();
  };
  const card=new T.PlaneGeometry(1,1),kinds=new T.InstancedBufferAttribute(new Float32Array(MARKS),1);
  kinds.setUsage(T.DynamicDrawUsage);card.setAttribute('mark',kinds);
  const wear=new T.InstancedMesh(card,wearMaterial(REACH),MARKS);
  wear.name='front:wear';wear.frustumCulled=false;wear.receiveShadow=true;wear.castShadow=false;wear.renderOrder=2;wear.count=0;
  wear.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Doors, shops, upper rooms and stairs: seen from further off than goods.
  const parts=new T.BatchedMesh(PARTS,380000,0,goodsMaterial(FAR-4));
  parts.name='front:parts';parts.frustumCulled=false;parts.sortObjects=false;parts.castShadow=parts.receiveShadow=parts.userData.castShadow=true;
  const partShade=shadeBatch(parts);
  parts.onBeforeShadow=(renderer,_object,_camera,sun,geometry,depth)=>{parts.onBeforeRender(renderer,null,sun,geometry,depth);partShade.draw()};
  const sheet=new T.PlaneGeometry(1,1),seeds=new T.InstancedBufferAttribute(new Float32Array(3*DOORS),3);
  seeds.setUsage(T.DynamicDrawUsage);sheet.setAttribute('opening',seeds);
  const doors=new T.InstancedMesh(sheet,openingMaterial(FAR-4),DOORS);
  doors.name='front:openings';doors.frustumCulled=false;doors.castShadow=doors.receiveShadow=doors.userData.castShadow=false;doors.count=0;doors.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(const mesh of [goods,wear,parts,doors])declareRole(mesh,{whole:true});
  group.add(goods,wear,parts,doors);root.add(group);
  // Only ordinary houses and their yards are given openings of our own making.
  // The excavated houses keep the doors their excavators found.
  const plots=new RectIndex(),point=(x,z)=>plots.overlaps(x,z,.05,.05,0);
  for(const b of houses)plots.add(b.cx,b.cz,b.halfW+.15,b.halfD+.15,b.rotY);
  for(const b of yardBases(heightAt))if(b.maxY-b.minY>2.1)plots.add(b.cx,b.cz,b.halfW,b.halfD+.25,b.rotY);
  // Nobody opens a door onto a walled bed: a stride and a half stays free.
  const beds=new RectIndex();for(const b of gardenBeds(heightAt))beds.add(b.x,b.z,b.w+1.5,b.d+1.5,b.yaw);
  const dug=(x,z)=>beds.overlaps(x,z,.05,.05,0);
  const stats=group.userData.stats={yards:0,goods:0,shown:0,parts:0,doors:0,marks:0,meshes:0,indexMs:0,layMs:0,worst:0};

  const cells=[],surveyed=new WeakSet(),nearCells=yard=>cells.filter(c=>Math.hypot(Math.max(0,Math.abs(c.x-(yard.i+.5)*YARD)-YARD/2-MARGIN),Math.max(0,Math.abs(c.z-(yard.j+.5)*YARD)-YARD/2-MARGIN))<c.r);
  // One pass over the drawn city: which pieces stand in which yard.
  const key=(i,j)=>i*4096+j;
  function* survey(){
    root.updateMatrixWorld(true);
    const home=root.matrixWorld.clone().invert(),M=new T.Matrix4(),s=new T.Sphere(),list=[];
    // Yard walls are built and freed as the walker moves. Their owner lists them.
    root.traverse(o=>{for(const c of o.userData.stream?.cells??[])if(c.detail)cells.push(c);if(o!==group&&o.parent!==group){const f=sort(o);if(f&&!within(o,'front','own'))list.push([o,f])}});
    let n=0;
    for(const [o,f] of list){
      const base=new T.Matrix4().multiplyMatrices(home,o.matrixWorld),all=allPlacements.get(o);
      const count=o.isInstancedMesh?all?.count??o.count:1,item={g:(surveyed.add(o.geometry),o.geometry),...f,base,all:all?.matrices??(o.isInstancedMesh?o.instanceMatrix.array.slice(0,16*count):null)};
      for(let i=0;i<count;i++){
        if(item.all)M.fromArray(item.all,16*i).premultiply(base);else M.copy(base);
        s.copy(item.g.boundingSphere).applyMatrix4(M);
        if(!(s.radius<400))continue;
        const r=s.radius+MARGIN,a=Math.floor((s.center.x-r)/YARD),b=Math.floor((s.center.x+r)/YARD),c=Math.floor((s.center.z-r)/YARD),d=Math.floor((s.center.z+r)/YARD);
        for(let u=a;u<=b;u++)for(let w=c;w<=d;w++){const k=key(u,w);let l=index.get(k);if(!l)index.set(k,l=[]);l.push(item,i)}
        if((++n&255)===0)yield;
      }
    }
    stats.meshes=list.length;
  }

  // Large geometries, and above all those merged across the whole city, are
  // bounded once in runs of RUN triangles. A yard reads only the runs near it.
  const RUN=96,runs=new Map(),spot=new T.Vector3();
  function* bounds(g){
    const p=g.attributes.position,ix=g.index?.array,n=ix?ix.length:p.count,all=new Float32Array(4*Math.ceil(n/(3*RUN))),box=new T.Box3(),v=new T.Vector3(),ball=new T.Sphere();
    for(let c=0,i=0;i<n;c++){
      box.makeEmpty();for(const end=Math.min(n,i+3*RUN);i<end;i++)box.expandByPoint(v.fromBufferAttribute(p,ix?ix[i]:i));
      box.getBoundingSphere(ball);all.set([ball.center.x,ball.center.y,ball.center.z,ball.radius],4*c);if((c&15)===15)yield;
    }
    runs.set(g,all);
  }

  const ids=new Map();
  function geometry(name,seed){
    const k=name+seed;
    if(!ids.has(k)){
      const g=name==='herm'?(seed?headless:doorstep):model(name,seed);
      if(!g){ids.set(k,-1);return -1}
      const n=g.attributes.position.count;
      let id=-1;try{id=goods.addGeometry(g,n);goodsShade.add(id,g)}catch(e){console.warn('[fronts] no room for '+k)}
      ids.set(k,id);
    }
    return ids.get(k);
  }
  const made=new Map();
  function part(name,version){
    const k=name+version;let q=made.get(k);
    if(!q){const {geometry:g,holes}=frontPart(name,version);made.set(k,q={holes,id:parts.addGeometry(g)});partShade.add(q.id,g);names.set(q.id,name)}
    return q;
  }
  const names=new Map(),loose=[];
  function* lay(yard){
    const x0=yard.i*YARD,z0=yard.j*YARD,lo=[x0-MARGIN,z0-MARGIN],hi=[x0+YARD+MARGIN,z0+YARD+MARGIN];
    const near=(x,z,r)=>x+r>lo[0]&&x-r<hi[0]&&z+r>lo[1]&&z-r<hi[1],all=soup(lo,hi,near,heightAt),M=new T.Matrix4();
    const items=[...index.get(key(yard.i,yard.j))??[]];
    for(const c of nearCells(yard))for(const o of c.made??[]){
      const f=sort(o);if(!f)continue;
      o.updateMatrixWorld(true);
      items.push({g:o.geometry,...f,all:null,base:new T.Matrix4().multiplyMatrices(root.matrixWorld.clone().invert(),o.matrixWorld)},0);
    }
    let read=0;
    for(let q=0;q<items.length;q+=2){
      const f=items[q];
      if(f.all)M.fromArray(f.all,16*items[q+1]).premultiply(f.base);else M.copy(f.base);
      if((f.g.index?.count??f.g.attributes.position.count)>6*RUN){
        if(!runs.has(f.g))yield* bounds(f.g);
        const b=runs.get(f.g),scale=M.getMaxScaleOnAxis();
        for(let c=0;c<b.length;c+=4){
          spot.set(b[c],b[c+1],b[c+2]).applyMatrix4(M);
          if(near(spot.x,spot.z,b[c+3]*scale)){all.add(f.g,M,f.k,f.civic,.75*RUN*c,.75*RUN*(c+4));if((++read&1)===0)yield}
          else if((c&1023)===1020)yield
        }
      }else all.add(f.g,M,f.k,f.civic);
      yield;
    }
    const put=new Map(),marks=[],images=[],open=(name,v)=>part(name,v).holes;open.cards=yard.cards;
    const inside=(x,z,f)=>x>=x0&&x<x0+YARD&&z>=z0&&z<z0+YARD&&!summit(x,z)&&!(f&&indoors(x+f.nx*.55,z+f.nz*.55));
    yield* layout(all,{inside,walkableHeightAt,earth:heightAt,taken,used,live:true,put,marks,home:point,dug,open,
      doors:streetDoors.filter(d=>d.x>lo[0]&&d.x<hi[0]&&d.z>lo[1]&&d.z<hi[1])});all.done();
    for(const [k,poses] of put){
      const [name,seed]=k.split('|');
      if(fronts[name]){
        const {id}=part(name,+seed),q=fronts[name].solid;yield;
        for(const m of poses){
          yard.parts.push([id,m]);if(name==='shrine')images.push(()=>setNiche(m));if(!q||!collisionWorld)continue;
          const e=m.elements,r=Math.min(q[1]*.5,.4),n=Math.max(1,Math.ceil(q[0]/r/1.3));
          for(let i=0;i<n;i++){const u=n===1?0:(2*i/(n-1)-1)*(q[0]-r);
            collisionWorld.addCylinder({cx:e[12]+e[0]*u+e[8]*q[1]*.5,cz:e[14]+e[2]*u+e[10]*q[1]*.5,radius:r,minY:e[13]-.1,maxY:e[13]+.9,tag:'house:front',blocksCamera:false})}
        }
        continue;
      }
      const id=geometry(name,name==='herm'?0:+seed%VERSIONS);
      yield;
      if(id<0)continue;
      for(const m of poses){
        if(name==='marbleWork')images.push(()=>setCarver(m));
        const hurt=name==='herm'&&headless&&hurtHead(m.elements[12],m.elements[14]);
        if(hurt){const {seat,faceScale}=stoneHerms.roadside,e=m.elements,u=seat*S;images.push(()=>setHermHead(hurt,{x:e[12]+e[4]*u+e[8]*.27,y:e[13]+e[5]*u+e[9]*.27,z:e[14]+e[6]*u+e[10]*.27,ry:Math.atan2(e[8],e[10]),scale:faceScale*S*Math.hypot(e[4],e[5],e[6])}))}
        // A set with jars that he can knock over: jars/jars.js draws it itself from then on.
        const free=LOOSE[name]&&{name,seed:+seed%VERSIONS,base:m,yard,open:false,near:false,n:-1};if(free)loose.push(free);
        (name==='litter'?yard.litter:yard.goods).push([hurt?geometry('herm',1):id,m,free]);
        const q=name==='herm'?[.2,.5]:standing[name];
        if(q&&collisionWorld){
          const e=m.elements,h=q[1]*.5,r=Math.min(q[0],q[1])*.62;
          for(const s of q[0]>q[1]*1.25?[-1,1]:[0]){
            const u=s*(q[0]-r);
            collisionWorld.addCylinder({cx:e[12]+e[0]*u+e[8]*h,cz:e[14]+e[2]*u+e[10]*h,radius:r,minY:e[13]-.1,maxY:e[13]+.8,tag:'house:front',blocksCamera:false,isPassable:name==='jars'?()=>free.near||free.open:null});
          }
        }
      }
    }
    // The carved images come with their niches, blocks and shafts, never before them:
    // a yard whose models are still being made shows nothing yet, so a goddess would hang on the bare wall.
    for(const set of images)set();
    yard.marks=marks;stats.goods+=yard.goods.length;stats.yards++;yard.done=true;
  }

  // Show what is near. Written only when the set of yards changes.
  let shown='',seen='';
  function show(x,z){
    const on=[],wide=[];
    for(const y of yards.values())if(y.done){
      const d=Math.hypot(Math.max(0,Math.abs(x-(y.i+.5)*YARD)-YARD/2),Math.max(0,Math.abs(z-(y.j+.5)*YARD)-YARD/2)),want=d<(y.on?SHOW:SHOW-3);
      y.on=want;
      // Stones and straws at the foot of a wall are lost beyond a few paces.
      for(const [list,live,now] of [[y.goods,y.live,want],[y.litter,y.bits,d<(y.bits.length?24:21)]])if(now!==!!live.length&&list.length){
        // Only what is shown takes a place in the batch.
        if(now)for(const [id,m,free] of list){if(stats.shown>=MAX)break;const n=goods.addInstance(id);goods.setMatrixAt(n,m);live.push(n);stats.shown++;if(free){free.n=n;goods.setVisibleAt(n,!free.open)}}
        else{for(const n of live)goods.deleteInstance(n);for(const o of list)if(o[2])o[2].n=-1;stats.shown-=live.length;live.length=0}
      }
      if(want)on.push(y);
      const far=d<(y.far?FAR:FAR-3);if(far)wide.push(y);
      if(far!==y.far){y.far=far;
        if(far)for(const [id,m] of y.parts){if(stats.parts>=PARTS)break;const n=parts.addInstance(id);parts.setMatrixAt(n,m);y.stood.push(n);stats.parts++}
        else{for(const n of y.stood)parts.deleteInstance(n);stats.parts-=y.stood.length;y.stood.length=0}
      }
    }
    const outer=wide.map(y=>y.i+'/'+y.j).join();
    if(outer!==seen){seen=outer;let n=0;
      for(const y of wide)for(const [kind,seed,low,m] of y.cards)if(n<DOORS){m.toArray(doors.instanceMatrix.array,16*n);seeds.setXYZ(n++,kind,seed,low)}
      doors.count=stats.doors=n;
      for(const [a,k] of [[doors.instanceMatrix,16],[seeds,3]]){a.clearUpdateRanges();a.addUpdateRange(0,k*n);a.needsUpdate=true}
    }
    const now=on.map(y=>y.i+'/'+y.j).join();if(now===shown)return;shown=now;
    // Broken plaster lies over streaks and splashes.
    let n=0;for(const first of [false,true])for(const y of on)for(const [kind,m] of y.marks)if((kind===0)===first&&n<MARKS){m.toArray(wear.instanceMatrix.array,16*n);kinds.array[n++]=kind}
    wear.count=n;stats.marks=n;
    wear.instanceMatrix.clearUpdateRanges();wear.instanceMatrix.addUpdateRange(0,16*n);wear.instanceMatrix.needsUpdate=true;
    kinds.clearUpdateRanges();kinds.addUpdateRange(0,n);kinds.needsUpdate=true;
  }

  let job=null,last=null,hurry=0;const surveying=survey();let ready=false;
  function next(x,z){
    let best=null,far=PLAN;const a=Math.floor(x/YARD),b=Math.floor(z/YARD);
    for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){
      const k=key(i,j);if(yards.has(k)||!index.has(k)&&!nearCells({i,j}).length)continue;
      const d=Math.hypot((i+.5)*YARD-x,(j+.5)*YARD-z);if(d<far&&nearCells({i,j}).every(c=>c.made)){far=d;best={i,j,k}}
    }
    if(!best)return null;
    const yard={i:best.i,j:best.j,goods:[],live:[],litter:[],bits:[],marks:[],parts:[],stood:[],cards:[],on:false,far:false,done:false};yards.set(best.k,yard);return lay(yard);
  }
  function work(x,z,ms){
    const start=performance.now();
    while(performance.now()-start<ms){
      if(!ready){ready=surveying.next().done;continue}
      job??=next(x,z);if(!job)break;
      if(job.next().done)job=null;
    }
    const spent=performance.now()-start;if(ready)stats.layMs+=spent;else stats.indexMs+=spent;return spent;
  }
  function update(x,z,night=0){
    wear.material.userData.night.value=doors.material.userData.night.value=night;
    // The first view is dressed at once. After a jump a dark veil covers the
    // first moments. Work a little more each frame than usual until the street
    // is dressed, nearest yards first. In play frame-share.js caps all of it.
    const first=!last,jump=first||Math.hypot(x-last[0],z-last[1])>30;last=[x,z];
    if(jump)hurry=420;
    const spent=first?work(x,z,450):frameShare.give('fronts',hurry>396?20:hurry>0?6:2,ms=>work(x,z,ms),true)??0;if(hurry>0)hurry--;
    if(!jump&&hurry<=0)stats.worst=Math.max(stats.worst,spent);
    show(x,z);
  }
  return {group,update,stats,loose,
    /** Somebody else draws this set from now on, or no longer. */
    lend(free,open){free.open=open;if(free.n>=0)goods.setVisibleAt(free.n,!open)},
    /** Whether a yard may ask where this mesh's triangles lie. */
    reads:o=>surveyed.has(o.geometry)||!!sort(o),
    // What is on show, by kind, for tests and surveys.
    kinds(){const goodsName=new Map([...ids].map(([k,i])=>[i,k])),n={};for(const y of yards.values())if(y.on){for(const [id] of y.goods)n[goodsName.get(id)]=(n[goodsName.get(id)]??0)+1;for(const [id] of y.parts)n[names.get(id)]=(n[names.get(id)]??0)+1}return n},
    /** Where the goods of the yards on show stand: name, place and the way each faces. */
    goodsList(){const of=new Map([...ids].map(([k,i])=>[i,k])),l=[];for(const y of yards.values())if(y.on)for(const [id,m] of y.goods){const e=m.elements;l.push({name:of.get(id),x:e[12],y:e[13],z:e[14],nx:e[8],nz:e[10]})}return l},
    partList(){const l=[];for(const y of yards.values())if(y.far)for(const [id,m] of y.parts){const e=m.elements;l.push({name:names.get(id),x:e[12],y:e[13],z:e[14],nx:e[8],nz:e[10]})}return l},
    pending(x,z){return !ready||!!job||!!(job=next(x,z))},finishSurvey(){const t=performance.now();while(!surveying.next().done);ready=true;stats.indexMs+=performance.now()-t}};
}
