// Planting over the Agora and the Acropolis summit, from the same chart as
// the soil. Tiles are planned when the walker comes near, then all plants in
// sight share one instanced draw per species.
import {greenness} from './green-ground.js';
import {solidWithin} from './solid-ground.js';
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {frameShare} from '../core/frame-share.js';
import {DoubleSide,Group,InstancedMesh,Matrix4,MeshStandardMaterial,Object3D,StreamDrawUsage,Color,Vector3} from 'three';
import {southTread,terraceTread,agoraCover,summitCover,civicCharts,drift,wallDistance} from './civic-ground.js';
import {strawClump,strawFar,sward,trampledMat,pellitory,mallow,thistle,mullein,cucumber,cushion,asphodel,barley} from './civic-plants.js';
import {caperBush} from './field-flowers.js';
import {RNG} from '../core/rng.js';
import {chicory,cyclamen,dryFennel,planeLitter,seaSquill,waterMint} from '../plants/waste-ground.js';
import {hills,planHillTile,planWasteTile,waste} from './hill-herbs.js';
import {nearPlanes,planSmallTile} from './small-herbs.js';
import {nearBanks,planBankTile} from './hill-banks.js';
import {placeFloors} from '../city/public-places.js';
import {placeAt} from '../city/place-index.js';
import {cityPlan} from '../city/city-plan.js';
import {underRoof} from '../city/roofed-rooms.js';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {openChannel} from './eridanos-bed.js';

export const TILE=16,REACH=58;
const CELL=.40;
// [shape, most instances drawn, footprint radius, reach in metres]
export const species={
  // Fine blades near the walker, a light stand-in for the rest.
  straw:[strawClump,1500,.09,19],strawFar:[strawFar,7000,.09,REACH],sward:[sward,3200,.05,17],mat:[trampledMat,4200,.05,30],
  pellitory:[pellitory,700,.12,46],mallow:[mallow,260,.17,50],thistle:[thistle,420,.13,REACH],
  mullein:[mullein,200,.16,REACH],cucumber:[cucumber,130,.24,REACH],cushion:[cushion,700,.13,46],
  caper:[caperBush,110,.22,REACH],asphodel:[asphodel,420,.10,REACH],barley:[barley,1300,.10,26],
  litter:[planeLitter,900,.05,34],cyclamen:[cyclamen,160,.06,18],chicory:[chicory,180,.08,30],mint:[waterMint,420,.12,34],
  squill:[seaSquill,90,.10,14],squillFar:[()=>seaSquill(true),320,.10,REACH],fennel:[dryFennel,70,.09,14],fennelFar:[()=>dryFennel(true),260,.09,REACH],
};
const farForm={straw:['strawFar',17],squill:['squillFar',13],fennel:['fennelFar',13]};
// Places where the fountain spill and the drain keep the soil damp.
const damp=[[-369.3,-482,7],[-400,-430,4],[-389,-372,5]];

// Four or five kinds share open ground, but each in its own drifts. Between
// the drifts the turf is low and the soil shows. `draw` picks inside a drift.
function standing(x,z,draw,growth,summit){
  // On the summit a crack holds a low cushion or a few blades. Taller stalks
  // and capers keep to the strip under the circuit wall, where nobody walks.
  if(summit){
    if(growth<.34)return draw<.34?'cushion':draw<.62?'barley':null;
    const knot=drift(x*3.1,z*3.1,7);
    if(knot>.62)return draw<.07?'caper':draw<.20?'asphodel':draw<.62?'barley':null;
    return draw<.30+.3*growth?'straw':draw<.9?'barley':draw<.95?'cushion':null;
  }
  const tall=drift(x,z,1),herb=drift(x,z,2),dead=drift(x,z,3),low=drift(x,z,4);
  if(herb>.60)return draw<.17?'thistle':draw<.36?'barley':draw<.6?'mat':null;
  if(herb<.36)return draw<.10?'mullein':draw<.20?'cucumber':draw<.5?'mat':null;
  if(dead>.58)return draw<.24?'asphodel':draw<.62?'barley':null;
  if(tall>.47)return draw<.80*Math.min(1,(tall-.44)*9)*growth?'straw':draw<.9?'barley':null;
  return low>.52?(draw<.72?'mat':null):draw<.42?'barley':null;
}

// Gravel, squares, dug beds and streets are swept.
let swept;
const floors=()=>swept??=placeAt(placeFloors().concat(cityPlan().streets.map(({pts:[a,b],width})=>{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,yaw:Math.atan2(a[1]-b[1],b[0]-a[0]),w:l/2,d:width/2};
})));
// The herbs of the hills keep off the lanes laid across them, and a broad
// rosette stands back by the width of its leaves.
export const offLane=p=>!floors()(p.x,p.z,/cucumber|mullein|thistle|mallow/.test(p.kind)?.75:.1).length;
// Nor does a meadow plant stand in the walled bed of the Eridanos or on its coping.
let channel;
function inChannel(x,z){
  channel??=openChannel([ANCIENT_STREAMS.eridanos.pts]);
  const reach=ANCIENT_STREAMS.eridanos.width/2+.9;
  return channel.some(run=>run.some(([c,d],i)=>{
    if(!i)return false;
    const [a,b]=run[i-1],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    return Math.hypot(x-a-t*u,z-b-t*v)<reach;
  }));
}
export function planCivicTile(ix,iz){
  const cx=(ix+.5)*TILE,cz=(iz+.5)*TILE,out=[];
  const entry=Object.entries(civicCharts).find(([,c])=>cx>c.x-TILE&&cz>c.z-TILE&&cx<c.x+c.w+TILE&&cz<c.z+c.d+TILE);
  if(!entry)return out;
  const [place,c]=entry,cover=place==='summit'?summitCover:agoraCover;
  const rng=new RNG('civic/'+ix+'/'+iz),n=Math.floor(TILE/CELL);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=ix*TILE+(i+rng.random())*TILE/n,z=iz*TILE+(j+rng.random())*TILE/n;
    const chance=rng.random(),draw=rng.random(),size=rng.range(.68,1.32),yaw=rng.range(0,2*Math.PI),tone=rng.range(.78,1.16);
    if(x<c.x+4||z<c.z+4||x>c.x+c.w-4||z>c.z+c.d-4)continue;
    const [growth,second]=cover(x,z);
    if(growth<.14||chance>.05+.78*growth*growth)continue;
    const wall=wallDistance(x,z),wet=damp.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
    let kind;
    if(wall<-.05||floors()(x,z,.1).length||inChannel(x,z))continue;
    if(wall<1.3)kind=draw<.45?'pellitory':draw<.84?place==='summit'?'cushion':'straw':draw<.91?'mallow':draw<.96?'caper':'thistle';
    else if(wet)kind=draw<.16?'mallow':draw<.86?'mat':'pellitory';
    // Trodden edges keep only what lies flat.
    else if(place!=='summit'&&(growth<.55||second>.3))kind=draw<.8?'mat':'barley';
    else kind=standing(x,z,draw,growth,place==='summit');
    // Straw stands only where the turf chart is dry.
    if(kind==='straw'&&place!=='summit'&&draw*13%1<1.15*greenness(x,z))kind=draw*7%1<.06?'mallow':draw*7%1<.55?'mat':null;
    // A broad mound keeps clear of the trodden line, for its leaves reach half a metre.
    if((kind==='cucumber'||kind==='mullein')&&[[.6,0],[-.6,0],[0,.6],[0,-.6]].some(([a,b])=>cover(x+a,z+b)[1]>.4))kind='mat';
    const grown=size*(kind==='straw'?.42+.66*growth:.8+.25*growth);
    // Turf stays green only where water reaches it.
    if(wall>.2&&draw*7%1<.72*(kind?1:.55))out.push({kind:'sward',x:x+.17,z:z-.13,size:.7+.6*growth,yaw:yaw+1,tone,wet});
    if(kind)out.push({wet,kind,x,z,size:kind==='caper'?1.9*grown*size:grown,yaw,tone});
  }
  return out;
}

export function createCivicGrowth({root,soil,heightAt,walkableHeightAt=heightAt,collisionWorld,contacts}){
  const group=new Group(),pose=new Object3D(),tint=new Color(),toCamera=new Matrix4(),point=new Vector3();
  group.name='civic-summer-growth';pose.rotation.order='ZXY';
  declareRole(group,{mirrored:false});
  root.add(group);
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.94});
  material.name='Athens street grass';grows(declareFinish(material,{kind:'leaf'}),'grass');
  material.userData.groundFlora=material.userData.meadowWind=true;
  const meshes={};
  for(const [kind,[shape,count]] of Object.entries(species)){
    const mesh=meshes[kind]=new InstancedMesh(shape(),material,count);
    mesh.name='civic-'+kind;
    declareRole(mesh,{mirrored:false,...(kind==='sward'?{whole:true}:{})});
    mesh.instanceMatrix.setUsage(StreamDrawUsage);
    mesh.setColorAt(0,tint.set(1,1,1));
    mesh.instanceColor.setUsage(StreamDrawUsage);
    mesh.setMatrixAt(0,new Matrix4().makeScale(0,0,0));
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.frustumCulled=false;
    mesh.count=1;
    group.add(mesh);
  }
  const tiles=new Map(),queue=[],shaded=new Set();
  function seated(p){
    // Nothing grows on the floors of roofed rooms.
    if(underRoof(p.x,p.z)||p.kind!=='litter'&&solidWithin(p.x,p.z,.06)||Math.max(southTread(p.x,p.z),terraceTread(p.x,p.z))>.6)return false;
    const [, ,foot]=species[p.kind],radius=foot*p.size,y=soil(p.x,p.z),ground=heightAt(p.x,p.z);
    // Refuse stairs, paving and anything built above the bare soil.
    const floor=walkableHeightAt(p.x,p.z,'wheel');
    if(!(y>0&&(Math.abs(floor-y)<.035||Math.abs(ground-y)<.18&&Math.abs(ground-floor)<.035)))return false;
    const a=soil(p.x+.15,p.z)-soil(p.x-.15,p.z),b=soil(p.x,p.z+.15)-soil(p.x,p.z-.15);
    const lean=Math.hypot(a,b);if(!(lean<(p.bank?.5:.2)))return false;
    const hit=collisionWorld?.resolveCapsule(p.x,p.z,y,radius,.4);
    if(hit?.hitCount&&!/^(traffic|resident):/.test(hit.hitTag??''))return false;
    p.y=y-.008;
    // On a bank the downhill side of a tuft goes into the earth, and a cushion lies on the slope.
    if(p.bank){if(p.kind==='cushion'){p.tx=.8*Math.atan(a/.3);p.tz=.8*Math.atan(b/.3)}else p.y-=.22*radius*lean/.3}
    // Fallen leaves lie on the slope, not level.
    if(p.kind==='litter'){p.tx=Math.atan((soil(p.x+.45,p.z)-soil(p.x-.45,p.z))/.9);p.tz=Math.atan((soil(p.x,p.z+.45)-soil(p.x,p.z-.45))/.9)}
    return true;
  }
  const spot={x:Infinity,z:Infinity,yaw:Infinity};
  let dirty=true,job=null;
  function update(camera){
    const x=camera.position.x-root.position.x,y=camera.position.y-root.position.y,z=camera.position.z-root.position.z;
    const near=Object.values(civicCharts).some(c=>x>c.x-REACH&&z>c.z-REACH&&x<c.x+c.w+REACH&&z<c.z+c.d+REACH)||hills.some(h=>Math.abs(x-h.x)<h.rx+REACH&&Math.abs(z-h.z)<h.rz+REACH)||waste(x,z,REACH)||nearPlanes(x,z)||nearBanks(x,z);
    group.visible=near&&y-heightAt(x,z)<30;
    if(!group.visible)return;
    const moved=Math.hypot(x-spot.x,z-spot.z);
    // Drawing refreshes within a metre. Track the planning window by
    // tile instead, so small walking steps cannot starve the next row.
    const cx=Math.floor(x/TILE),cz=Math.floor(z/TILE);
    if(cx!==spot.tileX||cz!==spot.tileZ){
      spot.tileX=cx;spot.tileZ=cz;queue.length=0;
      const r=Math.ceil(REACH/TILE);
      for(let i=cx-r;i<=cx+r;i++)for(let j=cz-r;j<=cz+r;j++)if(!tiles.has(i+','+j)){
        queue.push([Math.hypot((i+.5)*TILE-x,(j+.5)*TILE-z),i,j]);
      }
      queue.sort((a,b)=>b[0]-a[0]);
    }
    // Plan and seat within about two milliseconds a frame. A dense tile
    // holds over two thousand plants, so it carries on over several frames.
    if(job||queue.length)frameShare.give('growth',2,ms=>{const start=performance.now();
    while((job||queue.length)&&performance.now()-start<ms){
      if(!job){
        const [,i,j]=queue.pop(),key=i+','+j;
        if(tiles.has(key))continue;
        job={key,list:planCivicTile(i,j).concat(planHillTile(i,j,TILE,soil).filter(offLane),planWasteTile(i,j,TILE,soil).filter(offLane),planSmallTile(i,j,TILE),planBankTile(i,j,TILE,soil)),next:0,plants:[]};
        continue;
      }
      const end=Math.min(job.list.length,job.next+24);
      while(job.next<end){const p=job.list[job.next++];if(seated(p))job.plants.push(p)}
      if(job.next<job.list.length)continue;
      tiles.set(job.key,job.plants);
      // A tile planned again after a long walk already has its contacts.
      if(!shaded.has(job.key))contacts?.plant?.(job.plants.map(p=>[p.x,p.z,(species[p.kind][2]+.07)*p.size]));
      shaded.add(job.key);
      dirty||=job.plants.length>0;
      job=null;
    }},true);
    if(tiles.size>220)for(const [key,list] of tiles){
      const [i,j]=key.split(',');
      if(Math.hypot((+i+.5)*TILE-x,(+j+.5)*TILE-z)>140)tiles.delete(key);
    }
    const e=camera.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]);
    const turned=Math.abs(Math.atan2(Math.sin(yaw-spot.yaw),Math.cos(yaw-spot.yaw)));
    if(!dirty&&moved<.8&&turned<.09)return;
    Object.assign(spot,{x,z,yaw});
    dirty=false;
    // Cull to the view with a margin wide enough for the next small turn.
    toCamera.copy(camera.matrixWorld).invert();
    const side=Math.tan(camera.fov*Math.PI/360)*camera.aspect*1.22+.12;
    const used={};
    for(const kind in meshes)used[kind]=0;
    for(const [key,list] of tiles){
      const [i,j]=key.split(',');
      if(Math.hypot((+i+.5)*TILE-x,(+j+.5)*TILE-z)>REACH+12)continue;
      for(const p of list){
        const d=Math.hypot(p.x-x,p.z-z),light=farForm[p.kind],kind=light&&d>light[1]?light[0]:p.kind;
        const [,limit,,reach]=species[kind];
        if(d>reach||used[kind]>=limit)continue;
        point.set(p.x+root.position.x,p.y+root.position.y,p.z+root.position.z).applyMatrix4(toCamera);
        if(d>3&&(point.z>1||Math.abs(point.x)>-point.z*side+1.2))continue;
        // Shrink into the soil over the last quarter, so none pops.
        const fade=farForm[kind]?1:Math.min(1,(reach-d)/(reach*.25)),mesh=meshes[kind],k=used[kind]++;
        pose.position.set(p.x,p.y,p.z);
        pose.rotation.set(-(p.tz??0),p.yaw,p.tx??0);
        pose.scale.setScalar(p.size*(.15+.85*fade));
        pose.updateMatrix();
        mesh.setMatrixAt(k,pose.matrix);
        mesh.setColorAt(k,p.wet?tint.setRGB(.34*p.tone,.68*p.tone,.42*p.tone):tint.setRGB(p.tone,p.tone*.985,p.tone*.94));
      }
    }
    for(const kind in meshes){
      const mesh=meshes[kind],n=used[kind];
      mesh.count=n;mesh.visible=n>0;
      for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
        a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,n)*a.itemSize);a.needsUpdate=true;
      }
    }
    group.userData.drawn=used;
  }
  return {group,update,tiles,dispose(){
    root.remove(group);
    for(const mesh of Object.values(meshes)){mesh.geometry.dispose();mesh.dispose()}
    material.dispose();
  }};
}
