// Does a tree have room here? The one rule that every planter asks before a
// root is final. A trunk may not stand in a wall, and no bough or leaf may grow
// through a wall, a roof or an awning. A crown may lean over a yard wall or a
// lane where the air is clear.
//
// The gardener measures the free distance round the trunk, at every height, and
// compares it with the reach of the real model (data/tree-reach.js). A tree
// without room is turned, moved a few steps in its own yard, trained flat along
// the wall or kept smaller. If all of that fails it is planted elsewhere.
//
// All that looking takes a second or more. So it is done beforehand by
// `node tools/tree-room.mjs`, and data/tree-places.js keeps what was decided.
// Where a tree or a house has changed since, the gardener looks again.
import {solvedLayout} from '../city/athens_neighborhoods.js';
import {wallTop,yardWalls} from '../city/planned-quarter.js';
import {kilnPlots} from '../city/kiln-plots.js';
import {burialFootprints,kerameikosFurnishings} from '../city/kerameikos-plots.js';
import {votiveColumns} from '../city/choregic-sites.js';
import {AthensCollisionWorld} from '../core/collision_world.js';
import {PORT_CIRCUIT,portTown} from '../geo/port-town.js';
import {houseSeat} from './port-town-model.js';
import {stoaBoxes} from './stoa-clearance.js';
import {atticaGround} from './attica-ground.js';
import {heightAt} from './athens_heightfield.js';
import {SECTORS,SLICE,STEP,treeReach} from '../data/tree-reach.js';
import {treePlaces} from '../data/tree-places.js';
import {checksum} from '../core/baked.js';

const TURN=2*Math.PI/SECTORS,CELL=8,SLACK=.06,FOOT=.34;
const key=(i,j)=>(i+4096)*8192+j+4096;

// ---- What is built ----------------------------------------------------------
// A house type as columns of filled cells, .2 m wide and .36 m high: 32 of them
// reach from the plinth to the roof of a tower house.
const WIDE=.2,HIGH=.36,LOW=.5;
function columns(shapes){
  const box=[1e9,1e9,-1e9,-1e9],list=shapes.filter(g=>g?.attributes?.position?.count);
  for(const g of list){g.boundingBox??g.computeBoundingBox();const {min,max}=g.boundingBox;box[0]=Math.min(box[0],min.x);box[1]=Math.min(box[1],min.z);box[2]=Math.max(box[2],max.x);box[3]=Math.max(box[3],max.z)}
  const x0=box[0]-WIDE,z0=box[1]-WIDE,nx=Math.ceil((box[2]-x0)/WIDE)+2,nz=Math.ceil((box[3]-z0)/WIDE)+2;let cells=null;
  const fill=()=>{
    cells=new Uint32Array(nx*nz);
    for(const g of list){
      const p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:p.length/3;
      for(let t=0;t<n;t+=3){
        const a=3*(ix?ix[t]:t),b=3*(ix?ix[t+1]:t+1),c=3*(ix?ix[t+2]:t+2);
        const e=Math.max(Math.hypot(p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]),Math.hypot(p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]),Math.hypot(p[c]-p[b],p[c+1]-p[b+1],p[c+2]-p[b+2])),m=Math.max(1,Math.ceil(e/.18));
        for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){
          const u=(m-i-j)/m,v=i/m,w=j/m,y=Math.floor((u*p[a+1]+v*p[b+1]+w*p[c+1]-LOW)/HIGH);if(y<0||y>31)continue;
          cells[Math.floor((u*p[a]+v*p[b]+w*p[c]-x0)/WIDE)*nz+Math.floor((u*p[a+2]+v*p[b+2]+w*p[c+2]-z0)/WIDE)]|=1<<y;
        }
      }
    }
    return cells;
  };
  // A house type is taken apart when a tree first stands beside one.
  return {x0,z0,nx,nz,get cells(){return cells??fill()},reach:Math.max(Math.hypot(box[0],box[1]),Math.hypot(box[2],box[1]),Math.hypot(box[0],box[3]),Math.hypot(box[2],box[3]))};
}
const cities=new WeakMap();
/** Houses with every wall and roof, and as plain solids all that stops the walker and is known before the trees. */
function built(){
  const layout=solvedLayout();
  if(cities.has(layout))return cities.get(layout);
  const houses=new Map(),solids=new AthensCollisionWorld();
  const forms=layout.archetypes.map(h=>columns([h.wall,h.roof,h.wood,h.cloth,h.oven]));
  const house=(form,x,y,z,yaw,sx,sy,sz)=>{
    const r=form.reach*Math.max(sx,sz),e={form,x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),sx,sy,sz,r};
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){const k=key(i,j),l=houses.get(k);l?l.push(e):houses.set(k,[e])}
  };
  layout.placements.forEach((list,i)=>{for(const p of list)house(forms[i],p.x,p.y,p.z,p.rotY,p.scaleX,p.scaleY,p.scaleZ)});
  const gates=[];
  for(const p of portTown().plots){const o=houseSeat(p,layout.archetypes[p.arch].wall,atticaGround);gates.push([p.at[0],p.at[1],p.yaw,o.o.door,p.depth/2+.55,1,.9,o.o.sill-.6,o.o.sill+2.1]);house(forms[p.arch],o.x,o.y,o.z,p.yaw,o.sx,o.sy,o.sz)}
  solids.populateMonumentsAndProps();solids.populateFortificationWalls();
  // The walker meets the port as walls without an end. Here their true height and the overhang of the coping count, and the houses are above.
  for(const list of solids.grid.values())for(const c of list)if(c.maxY===96){
    if(c.tag==='port:house')c.maxY=-1e4;else if(c.tag==='port:yard'){c.halfD=.34;c.maxY=Math.max(...[-1,1].map(e=>atticaGround(c.cx+e*c.halfW*c.cosR,c.cz-e*c.halfW*c.sinR)))+2.45}else c.maxY=c.tag==='port:circuit'?-1e4:atticaGround(c.cx,c.cz)+14;
  }
  for(const {pts} of PORT_CIRCUIT)for(let k=1;k<pts.length;k++){
    const [x,z]=pts[k-1],[u,v]=pts[k],l=Math.hypot(u-x,v-z),n=Math.ceil(l/6);
    for(let i=0;i<n;i++){const t=(i+.5)/n,a=x+(u-x)*t,b=z+(v-z)*t,y=atticaGround(a,b);solids.addOBB({cx:a,cz:b,halfW:l/n/2+.1,halfD:1.9,rotY:Math.atan2(z-v,u-x),minY:y-6,maxY:y+9.5})}
  }
  // A walker goes under the eaves of a stoa and up the stairs of the Odeion. A crown does not.
  for(const {x,z,...b} of stoaBoxes()){const y=heightAt(x,z);solids.addOBB({...b,minY:y-1,maxY:y+8.5})}
  const cheeks=[...new Set([...solids.grid.values()].flat().filter(c=>c.tag==='monument:odeion-stair-wall'))];
  for(const a of cheeks)for(const b of cheeks){
    const u=a.cosR*(b.cx-a.cx)-a.sinR*(b.cz-a.cz),v=a.sinR*(b.cx-a.cx)+a.cosR*(b.cz-a.cz);if(Math.abs(v)>.3||u<3||u>12)continue;
    solids.addOBB({cx:(a.cx+b.cx)/2,cz:(a.cz+b.cz)/2,halfW:u/2,halfD:a.halfD+.05,rotY:Math.atan2(a.sinR,a.cosR),minY:a.minY,maxY:Math.max(a.maxY,b.maxY)+2});
  }
  // Tomb precincts, tall votive columns and the seats on the way of the tombs.
  const stand=(cx,cz,rotY,halfW,halfD,h)=>{const y=heightAt(cx,cz);solids.addOBB({cx,cz,halfW,halfD,rotY,minY:y-1,maxY:y+h})};
  for(const b of burialFootprints())stand(b.cx,b.cz,b.rotY,b.halfW,b.halfD,1.1);
  for(const c of votiveColumns)stand(c.x,c.z,c.rotY,.8,.8,c.h+1.6);
  for(const [x,z,yaw] of kerameikosFurnishings.benches)stand(x,z,yaw,1.1,.45,.6);
  // Yard walls follow the ground, a few metres at a time.
  for(const w of yardWalls()){
    if(w.gone)continue;
    const top=wallTop(heightAt,w),n=Math.max(1,Math.ceil(w.length/2.5)),u=(w.c[0]-w.a[0])/w.length,v=(w.c[1]-w.a[1])/w.length;
    for(let i=0;i<n;i++){const m=(i+.5)*w.length/n,y=Math.max(top(i*w.length/n),top((i+1)*w.length/n))+.1;solids.addOBB({cx:w.a[0]+u*m,cz:w.a[1]+v*m,halfW:w.length/n/2+.05,halfD:.3,rotY:Math.atan2(-v,u),minY:y-4,maxY:y})}
  }
  for(const b of layout.siteBases){
    // Terraces are planted, and the fences of the open strips were set between the trees.
    if(/^(yard-wall|garden-terrace|open-ground)/.test(b.id)||b.maxY===undefined)continue;
    for(const p of b.collisionParts??[b])solids.addOBB(p);
  }
  // Nobody ducks under a bough at his own door, nor on the wooden steps to it.
  const before=(x,z,yaw,u,v,w,d,minY,maxY)=>{const c=Math.cos(yaw),s=Math.sin(yaw);solids.addOBB({cx:x+c*u+s*v,cz:z-s*u+c*v,halfW:w,halfD:d,rotY:yaw,minY,maxY})};
  for(const g of gates)before(...g);
  for(const d of layout.plannedDoors)before(d.x,d.z,d.yaw,0,.4,d.width/2+.1,.5,d.sill-.6,d.sill+2.1);
  for(const {x,y,z,yaw,width,side,run,fall} of layout.doorGalleries){const w=(width+.5+run)/2;before(x,z,yaw,side*run/2,.5,w,.6,y-fall,y+2.1)}
  for(const {x,z,k,c,s,rotY} of kilnPlots){const y=heightAt(x,z);solids.addOBB({cx:x+.8*k*s,cz:z+.8*k*c,halfW:2*k,halfD:2.9*k,rotY,minY:y-2,maxY:y+3.5*k})}
  const city={houses,solids};cities.set(layout,city);
  return city;
}

// ---- The room round a trunk ---------------------------------------------------
const seen=new Set(),masks=new Uint32Array(64);
/** Free distance from the trunk in each sector of each slice, up to `far`. False in the open, where `out` is not written.
 *  With `only` a list of solids is asked instead of the city. */
function roomAt(x,z,y,far,slices,out,only=null){
  const {houses,solids}=only??built(),rays=far>3.4?6:4;let any=false;
  const hit=(o,t)=>{if(!any){any=true;out.fill(far,0,slices*SECTORS)}if(t<out[o])out[o]=t};
  if(!only){
    seen.clear();
    for(let i=Math.floor((x-far)/CELL);i<=Math.floor((x+far)/CELL);i++)for(let j=Math.floor((z-far)/CELL);j<=Math.floor((z+far)/CELL);j++){
      const list=houses.get(key(i,j));if(!list)continue;
      for(const e of list){
        const dx=x-e.x,dz=z-e.z,f=e.form;if(dx*dx+dz*dz>(far+e.r)**2||seen.has(e))continue;seen.add(e);const cells=f.cells;let all=0;
        for(let j=0;j<slices;j++){
          const a=Math.max(0,Math.floor(((y+j*SLICE-e.y)/e.sy-LOW)/HIGH)),b=Math.min(31,Math.floor(((y+(j+1)*SLICE-e.y)/e.sy-LOW)/HIGH));let m=0;
          for(let k=a;k<=b;k++)m|=1<<k;masks[j]=m;all|=m;
        }
        const u0=(e.c*dx-e.s*dz)/e.sx-f.x0,v0=(e.s*dx+e.c*dz)/e.sz-f.z0,cu=Math.floor(u0/WIDE),cv=Math.floor(v0/WIDE);
        // Nothing grows indoors, however high the room: a roof overhead leaves no space at all.
        if(cu>=0&&cv>=0&&cu<f.nx&&cv<f.nz){const b=Math.max(0,Math.ceil(((y+1.6-e.y)/e.sy-LOW)/HIGH));if(b<32&&cells[cu*f.nz+cv]>>>b)for(let o=2*SECTORS;o<slices*SECTORS;o++)hit(o,0)}
        if(!all)continue;
        for(let i=0;i<SECTORS*rays;i++){
          const a=(i+.5)*TURN/rays,p=Math.cos(a),q=Math.sin(a),du=(e.c*p-e.s*q)/e.sx/WIDE,dv=(e.s*p+e.c*q)/e.sz/WIDE,at=i/rays|0;let left=all;
          for(let t=0;t<far&&left;t+=.14){
            const iu=Math.floor(u0/WIDE+du*t),iv=Math.floor(v0/WIDE+dv*t);if(iu<0||iv<0||iu>=f.nx||iv>=f.nz)continue;
            const m=cells[iu*f.nz+iv]&left;if(!m)continue;left&=~m;
            for(let j=0;j<slices;j++)if(masks[j]&m)hit(j*SECTORS+at,t);
          }
        }
      }
    }
  }
  for(const e of only??solids._collect(x-far,x+far,z-far,z+far)){
    const j0=Math.max(0,Math.floor((e.minY-y)/SLICE)),j1=Math.min(slices-1,Math.floor((e.maxY-y)/SLICE));if(j1<j0)continue;
    const dx=x-e.cx,dz=z-e.cz,round=e.kind==='cyl',u=round?dx:e.cosR*dx-e.sinR*dz,v=round?dz:e.sinR*dx+e.cosR*dz;
    if(round?Math.hypot(u,v)-e.radius>=far:Math.hypot(Math.max(0,Math.abs(u)-e.halfW),Math.max(0,Math.abs(v)-e.halfD))>=far)continue;
    for(let i=0;i<SECTORS*rays;i++){
      const a=(i+.5)*TURN/rays,p=Math.cos(a),q=Math.sin(a),at=i/rays|0;let t0,t1;
      if(round){const b=u*p+v*q,d=b*b-(u*u+v*v-e.radius**2);if(d<0)continue;t0=Math.max(0,-b-Math.sqrt(d));t1=-b+Math.sqrt(d);if(t1<0)continue}
      else{
        const du=e.cosR*p-e.sinR*q,dv=e.sinR*p+e.cosR*q,ua=(-e.halfW-u)/du,ub=(e.halfW-u)/du,va=(-e.halfD-v)/dv,vb=(e.halfD-v)/dv;
        t0=Math.max(Math.min(ua,ub),Math.min(va,vb),0);t1=Math.min(Math.max(ua,ub),Math.max(va,vb));
      }
      if(!(t1>=t0)||t0>=far)continue;
      for(let j=j0;j<=j1;j++)hit(j*SECTORS+at,t0);
    }
  }
  return any;
}

// ---- The tree -------------------------------------------------------------------
const forms=new Map();
/** Reach of a model whose z is `flat` times its x. */
function reachOf(kind,flat=1){
  const f=Math.round(flat*16)/16,id=kind+f;if(forms.has(id))return forms.get(id);
  const raw=Uint8Array.from(atob(treeReach[kind]),c=>c.charCodeAt(0)),n=raw.length/SECTORS,r=new Float32Array(raw.length);let far=0;
  for(let j=0;j<n;j++)for(let i=0;i<SECTORS;i++){
    const d=raw[j*SECTORS+i]*STEP;if(!d)continue;far=Math.max(far,d*Math.max(1,f));
    if(f===1){r[j*SECTORS+i]=d;continue}
    for(const e of [.02,.5,.98]){const a=(i+e)*TURN,x=d*Math.cos(a),z=d*f*Math.sin(a),o=j*SECTORS+Math.floor((Math.atan2(z,x)/TURN+SECTORS))%SECTORS;r[o]=Math.max(r[o],Math.hypot(x,z))}
  }
  const form={r,n,far};forms.set(id,form);return form;
}
const room=new Float32Array(SECTORS*64);
const slicesOf=(form,sy)=>Math.min(64,Math.ceil(form.n*sy)+1);
let snag=0; // the place that stopped the last try is the first to look at in the next
/** Does the tree at this scale stand clear? `turn` counts sectors, a fraction covers both neighbours. */
function clear(form,sx,sy,turn,foot,lean=0){
  const k=Math.floor(turn),part=turn-k>.02,m=form.n*SECTORS;if(snag>=m)snag=0;
  for(let q=0,o=snag;q<m;q++,o=o+1===m?0:o+1){
    const i=o%SECTORS,j=(o-i)/SECTORS;let r=form.r[o-i+(i+k)%SECTORS];if(part)r=Math.max(r,form.r[o-i+(i+k+1)%SECTORS]);
    const low=j*SLICE*sy,high=low+SLICE*sy;if(!r||high<foot)continue;
    r=r*sx-SLACK+lean*high;if(r<=0)continue;
    for(let s=Math.floor(Math.max(low,foot)/SLICE),b=Math.floor((high-.001)/SLICE);s<=b;s++)if(room[s*SECTORS+i]<r){snag=o;return false}
  }
  return true;
}
const turnOf=yaw=>((yaw/TURN)%SECTORS+SECTORS)%SECTORS;
const leanOf=t=>Math.hypot(t.tiltX??0,t.tiltZ??0);
/** True when no wall, roof or awning stands in the tree. `t` is a spot as the planters write them. */
export function hasRoom(kind,t,only){
  const form=reachOf(kind,(t.sz??t.sx)/t.sx),n=slicesOf(form,t.sy),lean=leanOf(t);
  return !roomAt(t.x,t.z,t.y,form.far*t.sx+lean*form.n*SLICE*t.sy,n,room,only)||clear(form,t.sx,t.sy,turnOf(t.yaw??0),only?0:footOf(t),lean);
}
// Below this height above the root only earth, steps and plinths are met.
const footOf=t=>t.court!==undefined?.06+FOOT:Math.max(0,(Math.abs(t.x)<1000&&Math.abs(t.z)<1000?heightAt:atticaGround)(t.x,t.z)-t.y)+FOOT;

const KEEP=31,SIZES=[1,.92,.85,.78,.71,.64,.58],FLAT=[[1,1],[.8,.95],[.64,.88],[.52,.8]];
/** Best way for the tree to grow at x, z: turned, trained flat or smaller. Null if it cannot. */
export function training(kind,t,x,z,y,least=.55){
  const own=(t.sz??t.sx)/t.sx,form=reachOf(kind,own),foot=footOf(t),n=slicesOf(form,t.sy);
  const turn=turnOf(t.yaw??0);
  if(!roomAt(x,z,y,form.far*t.sx,n,room)||clear(form,t.sx,t.sy,turn,foot))return {score:1,size:0,flat:0,turn:KEEP};
  const first=Math.round(turn);
  for(let i=0;i<SECTORS;i++)if(room[2*SECTORS+i]<.22)return null; // no space for the trunk itself
  let best=null;
  for(const [n,[flat,worth]] of FLAT.entries()){
    const f=reachOf(kind,own*flat);
    // Try each way round at the smallest size that would be an improvement, and let it grow from there.
    for(let k=0;k<SECTORS;k++){
      const w=(first+(k%2?(k+1)/2:SECTORS-k/2))%SECTORS;
      let i=SIZES.length-1;while(i>=0&&SIZES[i]*worth<=(best?.score??least-.001))i--;
      for(;i>=0&&clear(f,t.sx*SIZES[i],t.sy*Math.sqrt(SIZES[i]),w,foot);i--)best={score:SIZES[i]*worth,size:i,flat:n,turn:w};
      if(i<0)break;
    }
  }
  return best;
}
/** Lets the tree grow as `training` found, whose size, flat and turn are numbers in the lists above. */
export function train(t,way){
  const size=SIZES[way.size],sz=t.sz??t.sx;t.sx*=size;t.sy*=Math.sqrt(size);t.sz=sz*size*FLAT[way.flat][0];if(way.turn!==KEEP)t.yaw=way.turn*TURN;if(t.scale)t.scale*=size;if(t.tiltX)t.tiltX=0;if(t.tiltZ)t.tiltZ=0;return t;
}

const COST=.035; // a metre from its old place is worth so much of the crown
/** The way out of the walls that the last look at `room` found in the crown, [x,z] in metres. */
function stepBack(kind,t){
  const form=reachOf(kind,(t.sz??t.sx)/t.sx),k=Math.round(turnOf(t.yaw??0)),foot=footOf(t),n=slicesOf(form,t.sy);let x=0,z=0,far=0;
  for(let i=0;i<SECTORS;i++){
    let lack=0;for(let j=0;j<form.n;j++){const y=(j+.5)*SLICE*t.sy;if(y<foot)continue;const r=form.r[j*SECTORS+(i+k)%SECTORS]*t.sx,s=Math.min(n-1,Math.floor(y/SLICE));lack=Math.max(lack,r-room[s*SECTORS+i])}
    if(lack<=0)continue;const a=(i+.5)*TURN;x-=lack*Math.cos(a);z-=lack*Math.sin(a);far=Math.max(far,lack);
  }
  const l=Math.hypot(x,z);return l<.01?[0,0]:[x/l*(far+.05),z/l*(far+.05)];
}

// ---- What was decided beforehand ----------------------------------------------
// The country is looked over in squares of 256 m. A square with the same houses and
// trees as in data/tree-places.js is planted as written there. Browsers do not agree
// on the last digit of a sine, so a plot or a shrub here and there may differ from
// what was written: only the trees beside it are looked at again.
/** For tools/tree-room.mjs: `on` looks at every tree again, `made` keeps the answers. */
export const afresh={on:false,made:{}};
const BIG=256,EDGE=24,big=(x,z)=>(Math.floor(x/BIG)+256)*512+Math.floor(z/BIG)+256;
/** Adds what stands at (x,z) to the checksum of its square. The order does not matter. */
function add(squares,...v){
  let h=0x2c1b3c6d;for(const n of v){h=Math.imul(h^Math.round((n??0)*50+.137),0x9e3779b1);h^=h>>>15}
  const k=big(v[0],v[1]);squares.set(k,(squares.get(k)??0)+h|0);
}
let city=null;
/** The checksums of all houses, walls and doors. */
function citySquares(){
  const L=solvedLayout();if(city?.L===L)return new Map(city.squares);
  const squares=new Map(),size=L.archetypes.map(h=>h.wall.attributes.position.count*31+(h.roof?.attributes.position.count??0));
  L.placements.forEach((list,i)=>{for(const p of list)add(squares,p.x,p.z,size[i],p.y,p.rotY,p.scaleX,p.scaleY,p.scaleZ)});
  for(const b of L.siteBases)add(squares,b.cx,b.cz,b.halfW,b.halfD,b.maxY);
  for(const d of L.plannedDoors)add(squares,d.x,d.z,d.sill);
  for(const w of yardWalls())if(!w.gone){add(squares,...w.a,...w.c);add(squares,...w.c,...w.a)}
  for(const p of portTown().plots)add(squares,...p.at,p.width,p.depth,p.yaw);
  for(const k of kilnPlots)add(squares,k.x,k.z);
  city={L,squares};return new Map(squares);
}
const packed=rows=>{let t='';for(const b of new Uint8Array(rows.buffer))t+=String.fromCharCode(b);return btoa(t)};
const unpacked=(text,As)=>new As(Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer);
const shapes=checksum(Object.values(treeReach).join(' ')),sorted=squares=>[...squares].sort((a,b)=>a[0]-b[0]);
const record=(squares,rows)=>({shapes,squares:packed(Int32Array.from(sorted(squares).flat())),rows:packed(rows)});
/** What is written under `name`, and whether anything has `changed` near a place since. */
function written(name,squares){
  const had=afresh.on?null:treePlaces[name];if(had?.shapes!==shapes)return null;
  const q=unpacked(had.squares,Int32Array),keys=[],odd=new Set(squares.keys());
  for(let i=0;i<q.length;i+=2){keys.push(q[i]);if(squares.get(q[i])===q[i+1])odd.delete(q[i]);else odd.add(q[i])}
  return {rows:had.rows,keys,changed:(x,z)=>odd.size>0&&(odd.has(big(x-EDGE,z-EDGE))||odd.has(big(x+EDGE,z-EDGE))||odd.has(big(x-EDGE,z+EDGE))||odd.has(big(x+EDGE,z+EDGE)))};
}
/** One answer after another, each a whole number: next(x,z,ask) asks only if none was kept for the place. */
export function answers(name){
  const squares=citySquares(),had=written(name,squares),kept=new Map(),rows=[],count=new Map();
  if(had){const r=unpacked(had.rows,Uint32Array);for(let i=0;i<r.length;i+=2)kept.set(r[i],r[i+1])}
  return {next(x,z,ask){
    const k=big(x,z),n=count.get(k)??0,at=k*4096+n;count.set(k,n+1);
    if(kept.has(at)&&!had.changed(x,z))return kept.get(at);
    const v=ask();rows.push(at,v);return v;
  },done(){if(!had)afresh.made[name]=record(squares,Uint32Array.from(rows))}};
}

const cm=v=>Math.round(v*100)/100,ACTS=['trained','moved','replanted','left'];
/** Gives every tree of `stands` ([model, spots]) room. `open(x,z)` says where a root may go. */
export function giveRoom(name,stands,open,ground,{gap=3.44}={}){
  // A tree is found by its square, its stand and its number there.
  const squares=citySquares(),groups=new Map(),number=stands.map(()=>[]),group=(square,stand)=>square*64+stand;
  stands.forEach(([,spots],s)=>spots.forEach((t,i)=>{
    add(squares,t.x,t.z,s,t.y,t.yaw,t.sx,t.sy,t.sz);const k=group(big(t.x,t.z),s),l=groups.get(k);
    if(l)number[s].push(l.push(i)-1);else{groups.set(k,[i]);number[s].push(0)}
  }));
  const had=written(name,squares),count={kept:0,trained:0,moved:0,replanted:0,left:0},left=new Map(),old=stands.map(([,spots])=>spots.slice());
  const act=(stand,t,dx,dz,way,what)=>{
    count[ACTS[what]]++;if(what===3){left.set(t,stand);return}
    if(what){const sunk=ground(t.x,t.z)-t.y;t.x=(Math.round(t.x*100)+dx)/100;t.z=(Math.round(t.z*100)+dz)/100;t.y=ground(t.x,t.z)-sunk}
    train(t,{size:way&15,flat:way>>4&15,turn:way>>8});
  };
  let again=null;
  if(had){
    again=new Set();for(const spots of old)for(const t of spots)if(had.changed(t.x,t.z))again.add(t);
    // A row: which square, which stand and what was done, which tree, the way it went in cm, how it grows.
    const rows=unpacked(had.rows,Int16Array);
    for(let i=0;i<rows.length;i+=6){
      const s=rows[i+1]&255,t=old[s]?.[groups.get(group(had.keys[rows[i]],s))?.[rows[i+2]]];
      if(t&&!again.has(t))act(s,t,rows[i+3],rows[i+4],rows[i+5],rows[i+1]>>8);
    }
  }
  if(!had||again.size){
    const rows=lookRound(stands,open,ground,gap,again);
    if(!had){
      const order=new Map(sorted(squares).map(([k],i)=>[k,i])),out=[];
      for(let i=0;i<rows.length;i+=6){const [s,at,dx,dz,way,what]=rows.slice(i,i+6),t=old[s][at];out.push(order.get(big(t.x,t.z)),s|what<<8,number[s][at],dx,dz,way)}
      afresh.made[name]=record(squares,Int16Array.from(out));
    }
    for(let i=0;i<rows.length;i+=6)act(rows[i],old[rows[i]][rows[i+1]],...rows.slice(i+2,i+6));
  }
  for(const s of new Set(left.values())){const spots=stands[s][1],stay=spots.filter(t=>!left.has(t));spots.length=0;for(const t of stay)spots.push(t)}
  for(const [kind,spots] of stands)for(const t of spots){count.kept++;const k=key(Math.floor(t.x/4),Math.floor(t.z/4)),l=planted.get(k);l?l.push([kind,t]):planted.set(k,[[kind,t]])}
  count.kept-=count.trained+count.moved+count.replanted;return {...count,known:!!had&&!again.size,again:again?.size??old.flat().length};
}
/** The gardener's round itself, of all trees or those in `only`. Changes no tree and gives back the rows for `act`. */
function lookRound(stands,open,ground,apart,only){
  const roots=new Map(),cell=v=>Math.floor(v/4),rows=[];
  const note=t=>{const k=key(cell(t.x),cell(t.z)),l=roots.get(k);l?l.push(t):roots.set(k,[t])};
  // How well the distance to the neighbours is kept: 1 is enough. Low scrub may stand closer.
  const LOW=/lentisk|kermes|myrtle/,scrub=new Set(),near=(x,z,but,low,of=scrub)=>{let d=1;for(let i=cell(x-apart);i<=cell(x+apart);i++)for(let j=cell(z-apart);j<=cell(z+apart);j++)for(const t of roots.get(key(i,j))??[])if(t!==but&&(of===scrub||!scrub.has(t)))d=Math.min(d,Math.hypot(t.x-x,t.z-z)/(low||scrub.has(t)?apart*.4:apart));return d};
  for(const [kind,spots] of stands)for(const t of spots){note(t);if(LOW.test(kind))scrub.add(t)}
  for(const [stand,[kind,spots]] of stands.entries())for(let i=spots.length-1;i>=0;i--){
    const t=spots[i];if(only&&!only.has(t)||t.court!==undefined||hasRoom(kind,t))continue;
    const {x,z}=t,sunk=ground(x,z)-t.y,low=LOW.test(kind),gap=near(x,z,t,low),trees=near(x,z,t,low,null);
    const row=(what,way,u=x,v=z)=>{rows.push(stand,i,Math.round(u*100)-Math.round(x*100),Math.round(v*100)-Math.round(z*100),way?way.size|way.flat<<4|way.turn<<8:0,what);if(what){const n={x:u,z:v};note(n);if(low)scrub.add(n)}};
    // The first look also tells how far the gardener can walk in his own yard,
    // and which way to step back from the wall.
    let best=training(kind,t,x,z,t.y),at=null,[px,pz]=stepBack(kind,t);
    roomAt(x,z,ground(x,z),6,4,room)||room.fill(9);const walk=room.slice(2*SECTORS,3*SECTORS),stuck=Math.max(...walk)<.3;
    const look=(u,v)=>{
      u=cm(u);v=cm(v);const d=Math.hypot(u-x,v-z),w=Math.atan2(v-z,u-x)+2*Math.PI;
      if(d>5||best&&best.score>=1-COST*d||!stuck&&walk[Math.floor(w/TURN)%SECTORS]<d+.2||!open(u,v)||near(u,v,t,low)<gap||near(u,v,t,low,null)<trees)return null;
      const y=ground(u,v)-sunk,next=training(kind,{...t,x:u,z:v,y},u,v,y);if(!next)return null;
      const push=stepBack(kind,t);next.score-=COST*d;if(!best||next.score>best.score){best=next;at=[u,v]}
      return push;
    };
    for(let n=0,u=x,v=z;n<4&&(px||pz)&&!(best?.score>=.9);n++){u+=px;v+=pz;const next=look(u,v);if(!next){u-=px/2;v-=pz/2;[px,pz]=look(u,v)??[0,0]}else [px,pz]=next}
    if(!(best?.score>=.9))for(const d of [.8,1.6,2.6,3.8]){if(best?.score>=.94-COST*d)break;for(let a=0;a<8;a++)look(x+Math.cos(a*Math.PI/4+d)*d,z+Math.sin(a*Math.PI/4+d)*d)}
    if(best){at?row(1,best,...at):row(0,best);continue}
    let done=false;
    for(let n=1;n<900&&!done;n++){
      const a=(t.yaw??0)+2.399963*n,d=2.5+Math.sqrt(n)*1.2,u=cm(x+Math.cos(a)*d),v=cm(z+Math.sin(a)*d);
      if(!open(u,v)||near(u,v,t,low)<1)continue;
      const y=ground(u,v)-sunk,next=training(kind,{...t,x:u,z:v,y},u,v,y,.8);if(!next)continue;
      row(2,next,u,v);done=true;
    }
    if(!done)row(3);
  }
  return rows;
}
const planted=new Map();
/** For what is set up after the trees: is a tree or its crown in this box ({cx,cz,halfW,halfD,rotY,minY,maxY})? */
export function treeIn({cx,cz,halfW,halfD,rotY=0,minY,maxY}){
  const box=[{cx,cz,halfW,halfD,cosR:Math.cos(rotY),sinR:Math.sin(rotY),minY,maxY}],i=Math.floor(cx/4),j=Math.floor(cz/4);
  for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)for(const [kind,t] of planted.get(key(i+a,j+b))??[])if(!hasRoom(kind,t,box))return true;
  return false;
}
