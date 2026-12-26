// Green in the courts of the houses: a fig or a pomegranate in a corner, a
// vine over poles for shade, myrtle and bay in pots by the steps.
//
// Known: the court gave a house its light, air and working room. Soil and
// roots in Greek courts are rare finds, and many courts were paved
// (Carroll-Spillecke, Kepos, 1989). Figs, vines, myrtle and pomegranates close
// to the house are everyday things in comedy and in the farm speeches
// (Aristophanes, Peace 557-600; Acharnians 995-999; [Demosthenes] 53.15-16).
// Conjectural: every single plant here, and that two courts in three have
// one. The others stay bare for work.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {grows} from '../plants/year.js';
import {flowerContainer} from './flower-dressing.js';
import {solvedLayout} from './athens_neighborhoods.js';
import {promenadeReserves} from './road-sections.js';
import {distToPolylineWithTangent} from './athens_master_plan.js';
import {answers,train,training} from '../world/tree-room.js';

// The part of each house type that lies open to the sky, in its own metres:
// west, east, back, front. test/court-green.test.mjs holds them to the walls.
export const OPEN={0:[-2.75,4.5,.25,2.5],2:[-2.25,2,.25,2.25],3:[-3,4.75,-2.75,4.5],4:[-2.5,4.5,-1.25,2.75],5:[1.75,4,-1.5,2],
  6:[-5,-3,.25,2],9:[0,4.25,-2,4],10:[1,4.25,1.5,4.5],14:[.75,3.5,3,4.75],16:[2.25,4.25,-1.5,2.25],17:[-2.25,4.75,-1.75,5.25]};
export const COURT_FLOOR=.72;
// Level roofs in the sun, with their height. Women set out the gardens of
// Adonis, quick greens in pots, on the roofs of Athens in high summer
// (Aristophanes, Lysistrata 389-396; Plato, Phaedrus 276b). A vine led up to
// the roof from the court below is conjectural.
export const ROOF={16:[[-4.25,3,2.75,4.75,3.92],[-4.25,-1.25,-4.75,-2.5,4.92]],17:[[-5,-3,-1.75,2.5,4.11],[-5,-2.25,-5.25,-2.75,6.93]]};

// A few old houses by the Dipylon stand with a corner of their court on the
// swept edge of the way. Nothing is planted there.
const swept=(x,z)=>promenadeReserves.some(w=>distToPolylineWithTangent(x,z,w.pts).dist<w.width/2+.6);

// Slender kinds for a court where the first choice would grow into the walls.
const SLIM={fig:['pomegranate','laurel'],laurel:['pomegranate'],quince:['pomegranate','laurel'],pomegranate:['laurel']};
const PLACES=20,placeOf=(n,w,d)=>[.5+(w-1)*(n>>2)/5,.5+(d-1)*(n&3)/3];
/** Finds the place, the training and the kind that keep a tree inside its court: `at(u,v)` counts from the back corner. */
function settleIn(tree,[w,d],at,kept){
  const kinds=[tree.kind,...SLIM[tree.kind]];
  const way=kept.next(...at(w/2,d/2),()=>{
    let best=null;const first=[.95,Math.min(.95,d/2)];
    for(const [n,kind] of kinds.entries()){
      if(best?.worth>=.84-.12*n)break;
      for(let i=0;i<PLACES;i++){
        const [u,v]=placeOf(i,w,d),[x,z]=at(u,v),next=training(kind,tree,x,z,tree.y,.4);if(!next)continue;
        const worth=next.score-.12*n-.03*Math.hypot(u-first[0],v-first[1]);if(!best||worth>best.worth)best={...next,worth,n,i};
      }
    }
    return best?1|best.n<<1|best.i<<4|best.size<<9|best.flat<<13|best.turn<<16:0;
  });
  if(!way)return false;
  tree.kind=kinds[way>>1&7];[tree.x,tree.z]=at(...placeOf(way>>4&31,w,d));train(tree,{size:way>>9&15,flat:way>>13&7,turn:way>>16});return true;
}

let made=null;
/** Trees, arbours and pots of all courts, from the solved houses. */
export function courtSites(){
  const layout=solvedLayout();
  if(made?.layout===layout)return made;
  const kept=answers('court'),trees=[],arbors=[],pots=[],taken=new Set(layout.lots.filter(l=>l.water||l.activity).map(l=>l.house));
  for(const [arch,rect] of Object.entries(OPEN))for(const h of layout.placements[arch]){
    const rng=new RNG('court green/'+h.x.toFixed(1)+'/'+h.z.toFixed(1)),[x0,x1,z0,z1]=rect.map((v,k)=>v*(k<2?h.scaleX:h.scaleZ));
    const c=Math.cos(h.rotY),s=Math.sin(h.rotY),y=h.y+COURT_FLOOR*h.scaleY,at=(u,v)=>[h.x+c*u+s*v,h.z-s*u+c*v],w=x1-x0,d=z1-z0;
    const pick=rng.random(),working=taken.has(h),side=rng.sign(),mid=(x0+x1)/2;
    const pot=(u,v)=>{const [x,z]=at(u,v);pots.push({x,y,z,yaw:rng.range(0,6.28),scale:rng.range(.82,1.15),kind:rng.random()<.6?'myrtle':'pomegranate'})};
    // The back corners lie farthest from the street door. A trunk stands far
    // enough from the walls for its crown to stay inside them.
    const trunk=at(mid+side*Math.max(0,w/2-.95),z0+Math.min(.95,d/2));
    if(swept(...at(mid,(z0+z1)/2))||swept(...trunk))continue;
    if(!working&&pick<.27&&Math.min(w,d)>1.9){
      const kind=pick<.17?'fig':pick<.205?'pomegranate':pick<.24?'laurel':'quince',size=kind==='fig'?rng.range(.82,1.12):rng.range(.85,1.1);
      const [x,z]=trunk,girth=kind==='fig'?.62:.86;
      const tree={kind,x,z,y:y-.06,yaw:rng.range(0,6.28),scale:size,sx:size*girth,sy:size,sz:size*girth,cr:rng.range(.95,1.05),cg:rng.range(.98,1.06),cb:rng.range(.92,1.02),court:h.id};
      if(settleIn(tree,[w,d],(u,v)=>at(mid+side*(w/2-u),z0+v),kept))trees.push(tree);else pot(mid+side*(w/2-.4),z0+.4);
      if(rng.chance(.5))pot(mid-side*(w/2-.3),z0+.3);
    }else if(pick<(working?.40:.78)&&w>1.9){
      // Shade over the back of the court, or over all of a narrow one.
      const full=rng.chance(.4),wide=Math.min(w-.1,full?6.4:rng.range(3.1,4.6)),deep=Math.min(d-.1,full?4.2:rng.range(1.9,2.7)),[x,z]=at(mid+side*(w-wide)/2,z0+.05+deep/2);
      arbors.push({x,y,z,yaw:h.rotY+(side<0?0:Math.PI),wide:wide/3,deep:deep/2.2,high:rng.range(1.22,1.42),seed:rng.int(0,1),tone:rng.range(.88,1.1)});
      if(rng.chance(.4))pot(mid-side*(w/2-.3),z1-.35);
    }else if(rng.chance(.55)){pot(mid+side*(w/2-.3),z0+.3);if(w>3&&rng.chance(.5))pot(mid+side*(w/2-.95),z0+.28)}
  }
  for(const [arch,decks] of Object.entries(ROOF))for(const h of layout.placements[arch]){
    const rng=new RNG('roof green/'+h.x.toFixed(1)+'/'+h.z.toFixed(1)),c=Math.cos(h.rotY),s=Math.sin(h.rotY);
    decks.forEach((deck,n)=>{
      const [x0,x1,z0,z1]=deck.slice(0,4).map((v,k)=>v*(k<2?h.scaleX:h.scaleZ)),y=h.y+deck[4]*h.scaleY,w=x1-x0,d=z1-z0,at=(u,v)=>[h.x+c*u+s*v,h.z-s*u+c*v];
      if(rng.chance(n?.55:.74)){
        const along=w>=d,L=Math.max(w,d)-.3,D=Math.min(w,d)-.25,wide=Math.min(L,rng.range(3.2,6.2)),side=rng.sign(),off=side*(L-wide)/2;
        const [x,z]=at((x0+x1)/2+(along?off:0),(z0+z1)/2+(along?0:off));
        arbors.push({x,y,z,yaw:h.rotY+(along?0:Math.PI/2)+(rng.chance(.5)?Math.PI:0),wide:wide/3.1,deep:Math.min(2.4,D)/2.3,high:rng.range(.92,1.04),seed:rng.int(0,1),tone:rng.range(.9,1.12),roof:true});
      }
      if(rng.chance(.6))for(let k=0,m=rng.int(2,4);k<m;k++){
        const [x,z]=at(x1-.3-k*.62*Math.min(1,w/3),z1-.32);
        pots.push({x,y,z,yaw:rng.range(0,6.28),scale:rng.range(.7,1),kind:k%3?'myrtle':'mallow'});
      }
    });
  }
  // One pot at the edge of a broad landing, clear of whoever goes in.
  for(const l of layout.landings){
    const rng=new RNG('step pot/'+l.x.toFixed(1)+'/'+l.z.toFixed(1));
    if(l.width<1.7||rng.random()>.30)continue;
    const side=rng.sign()*(l.width/2-.20),x=l.x+Math.cos(l.rotY)*side,z=l.z-Math.sin(l.rotY)*side;
    pots.push({x,z,step:true,yaw:rng.range(0,6.28),scale:rng.range(.62,.82),kind:rng.random()<.7?'myrtle':'mallow'});
  }
  kept.done();
  return made={layout,trees,arbors,pots};
}
export const courtTrees=()=>courtSites().trees;

// Four rough posts and the poles they carry, for an arbour of 3 by 2.2 metres.
function poles(){
  const parts=[],rod=(a,b,r)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),l=p.distanceTo(q),g=new T.CylinderGeometry(r*.85,r,l,5,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize())).translate(...p.add(q).multiplyScalar(.5).toArray());parts.push(g)};
  for(const x of [-1.42,1.42])for(const z of [-1.02,1.02])rod([x,-.05,z],[x*.985,2.24,z],.047);
  for(const z of [-1.02,1.02])rod([-1.56,2.25,z],[1.56,2.27,z*.99],.04);
  // One old stock winds up a corner post.
  [[-1.40,-.05],[-1.48,.8],[-1.38,1.6],[-1.44,2.28]].forEach(([x,y],i,a)=>i&&rod([a[i-1][0],a[i-1][1],-.93],[x,y,-.93],.040-.005*i));
  for(let i=0;i<6;i++)rod([-1.4+i*.56,2.31,-1.2],[-1.38+i*.56,2.30,1.2],.022);
  return mergeGeometries(parts);
}

// The same roof of leaves from afar: closed, for cards with holes in them
// dissolve when a whole arbour is a dozen pixels wide. Its posts stay, for
// from the street an arbour on a roof terrace stands against the sky.
export function farArbor(){
  const rng=new RNG('far arbour'),U=6,V=4,pos=[],col=[],nor=[],ix=[],at=(i,j)=>i*(V+1)+j;
  for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
    const rim=i===0||j===0||i===U||j===V,k=rng.range(.62,1.25);
    pos.push((i/U-.5)*3.1+rng.range(-.2,.2),rim?rng.range(1.75,2.3):rng.range(2.32,2.62),(j/V-.5)*2.3+rng.range(-.18,.18));
    const x=i/U-.5,z=j/V-.5,l=Math.hypot(x,1,z);nor.push(x/l,1/l,z/l);
    col.push(.150*k,.232*k,.056*k*rng.range(.8,1.2));
    if(i&&j)ix.push(at(i-1,j-1),at(i-1,j),at(i,j-1),at(i-1,j),at(i,j),at(i,j-1));
  }
  for(const x of [-1.42,1.42])for(const z of [-1.02,1.02]){
    const n=pos.length/3;
    for(let k=0;k<3;k++){const w=k*Math.PI*2/3+.5,c=Math.cos(w),s=Math.sin(w);for(const y of [-.05,2.18]){pos.push(x+c*.062,y,z+s*.062);nor.push(c,0,s);col.push(.20,.145,.085)}}
    for(let k=0;k<3;k++){const p=n+2*k,q=n+2*((k+1)%3);ix.push(p,p+1,q,q,p+1,q+1)}
  }
  const g=new T.BufferGeometry();for(const [name,data] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.setIndex(ix);g.computeBoundingBox();return g;
}

const ROOF_AT=2.28;
/** Leaf sheets of 3 by 2.2 metres that cover an arbour: middle and scale of each. */
export function arborSheets({wide,deep}){
  const nx=Math.ceil(wide/1.2),nz=Math.ceil(deep/1.2),out=[];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push([3*wide*((i+.5)/nx-.5),2.2*deep*((j+.5)/nz-.5),wide/nx,deep/nz]);
  return out;
}
const TILE=240,CLOSE=58,HAND=30,FAR=1500;
export function growCourtGreen({engine,ground}){
  const {arbors,pots}=courtSites(),group=new T.Group();group.name='court-green';
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),tint=new T.Color();
  const leaf=climberMaterial('vine'),shapes=[0,1].map(k=>climberShape('vine','arbor',k)),wood=new T.MeshStandardMaterial({color:0x8a7354,roughness:.9});
  wood.name='arbor-poles';declareFinish(wood,{kind:'wood'});
  const matrix=(o,a,b,c)=>m.compose(p.set(o.x,o.y,o.z),q.setFromAxisAngle(up,o.yaw),s.set(a,b,c)).toArray();
  const tiles=new Map();
  for(const o of arbors){
    o.matrix=matrix(o,o.wide,o.high,o.deep);
    // Leaves are laid in sheets of about their own size, not stretched.
    o.sheets=arborSheets(o).map(([u,v,a,b])=>{const c=Math.cos(o.yaw),n=Math.sin(o.yaw);return matrix({x:o.x+c*u+n*v,y:o.y+ROOF_AT*(o.high-1),z:o.z-n*u+c*v,yaw:o.yaw},a,1,b)});
    const k=Math.floor(o.x/TILE)+','+Math.floor(o.z/TILE);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(o);
  }
  // The light form of every arbour, a tile of the town at a time. On foot the
  // houses hide all but the nearest tiles, except from a hill: a tile well
  // below the eye is always drawn.
  const far=[],roof=farArbor(),mass=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});
  mass.name='court-vines-far';grows(declareFinish(mass,{kind:'leaf'}),'vine');
  for(const list of tiles.values()){
    const mesh=new T.InstancedMesh(roof,mass,list.length);mesh.name='court-arbors:far';
    list.forEach((o,i)=>{o.tile=mesh;o.at=i;mesh.instanceMatrix.array.set(o.matrix,i*16);mesh.setColorAt(i,tint.setRGB(o.tone,o.tone,o.tone*.97))});
    mesh.computeBoundingSphere();mesh.castShadow=mesh.userData.castShadow=false;mesh.receiveShadow=true;mesh.visible=false;
    far.push(mesh);group.add(mesh);
  }
  const pool=(name,shape,material,cap,cast=true)=>{
    const mesh=new T.InstancedMesh(shape,material,cap);mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
    mesh.castShadow=mesh.userData.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  const near=shapes.map((g,k)=>pool('court-arbors:near-'+k,g.near,leaf,190)),frames=pool('court-arbors:poles',poles(),wood,72);
  const clay=new T.MeshStandardMaterial({color:0xb4734a,vertexColors:true,roughness:.85});clay.name='court-pots';declareFinish(clay,{kind:'pottery'});
  const bowls=pool('court-pots',flowerContainer('bowl').scale(1,1.35,1),clay,60),herbs={};
  for(const kind of ['myrtle','mallow','pomegranate'])herbs[kind]=pool('court-pots:'+kind,climberShape(kind,kind==='mallow'?'spire':'bush',0).near,climberMaterial(kind),40);
  const grid=new Map();
  for(const o of pots){const k=Math.floor(o.x/32)+','+Math.floor(o.z/32);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(o)}
  const pack=(mesh,list,of=o=>o.matrix)=>{
    const n=Math.min(list.length,mesh.instanceMatrix.count);mesh.count=n;mesh.visible=n>0;if(!n)return;
    for(let i=0;i<n;i++){mesh.instanceMatrix.array.set(of(list[i]),i*16);const t=list[i].tone??1;tint.setRGB(t,t,t*.97).toArray(mesh.instanceColor.array,i*3)}
    for(const a of [mesh.instanceMatrix,mesh.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  };
  const last=new T.Vector3(1e9,0,0),hidden=new Set();
  const update=()=>{
    const o=engine.worldRoot.position,c=engine.camera.position,x=c.x-o.x,y=c.y-o.y,z=c.z-o.z;
    if(Math.hypot(x-last.x,y-last.y,z-last.z)<.9)return;
    last.set(x,y,z);
    const lifted=y-ground(x,z)>5,reach=lifted?FAR:130;
    for(const mesh of far){const b=mesh.boundingSphere;mesh.visible=Math.hypot(b.center.x-x,b.center.z-z)<(y-b.center.y>10?FAR:reach)+b.radius}
    // Close by, each arbour is taken out of its tile and drawn in full.
    const close=[];
    for(let i=Math.floor((x-CLOSE)/TILE);i<=Math.floor((x+CLOSE)/TILE);i++)for(let j=Math.floor((z-CLOSE)/TILE);j<=Math.floor((z+CLOSE)/TILE);j++)
      for(const a of tiles.get(i+','+j)??[])if(Math.hypot(a.x-x,a.z-z,(a.y-y)*.8)<CLOSE)close.push(a);
    close.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));close.length=Math.min(close.length,72);
    const now=new Set(close),touched=new Set();
    const put=(a,shown)=>{const t=a.tile.instanceMatrix.array;for(let k=0;k<12;k++)t[a.at*16+k]=shown?a.matrix[k]:0;touched.add(a.tile)};
    for(const a of hidden)if(!now.has(a)){put(a,true);hidden.delete(a)}
    for(const a of now)if(!hidden.has(a)){put(a,false);hidden.add(a)}
    for(const t of touched)t.instanceMatrix.needsUpdate=true;
    for(const k of [0,1])pack(near[k],close.flatMap(a=>a.sheets.map((matrix,i)=>({matrix,tone:a.tone,form:(a.seed+i)%2}))).filter(s=>s.form===k));
    pack(frames,close);
    const hand=[];
    for(let i=Math.floor((x-HAND)/32);i<=Math.floor((x+HAND)/32);i++)for(let j=Math.floor((z-HAND)/32);j<=Math.floor((z+HAND)/32);j++)for(const a of grid.get(i+','+j)??[]){
      if(Math.hypot(a.x-x,a.z-z)>HAND||y-ground(x,z)>HAND)continue;
      if(!a.matrix){
        a.y??=ground(a.x,a.z);a.matrix=matrix(a,a.scale,a.scale,a.scale);
        const e={...a,y:a.y+.24*a.scale},k=a.scale*(a.kind==='mallow'?.42:.40);a.herb=matrix(e,k,k,k);
      }
      hand.push(a);
    }
    hand.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
    pack(bowls,hand);for(const kind in herbs)pack(herbs[kind],hand.filter(a=>a.kind===kind),a=>a.herb);
  };
  engine.addWorld(group,{outsideTemple:true});engine.onUpdate(update);
  return {group,update,arbors,pots};
}
