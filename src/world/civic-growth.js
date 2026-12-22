// Planting over the Agora and the Acropolis summit, from the same chart as
// the soil. Tiles are planned when the walker comes near, then all plants in
// sight share one instanced draw per species.
import {DoubleSide,Group,InstancedMesh,Matrix4,MeshStandardMaterial,Object3D,StreamDrawUsage,Color,Vector3} from 'three';
import {agoraCover,summitCover,civicCharts,drift,wallDistance} from './civic-ground.js';
import {strawClump,strawFar,sward,trampledMat,pellitory,mallow,thistle,mullein,cucumber,cushion,asphodel,barley} from './civic-plants.js';
import {caperBush} from './field-flowers.js';
import {RNG} from '../core/rng.js';
import {placeFloors} from '../city/public-places.js';
import {placeAt} from '../city/place-index.js';
import {cityPlan} from '../city/city-plan.js';
import {underRoof} from '../city/roofed-rooms.js';

export const TILE=16,REACH=58;
const CELL=.40;
// [shape, most instances drawn, footprint radius, reach in metres]
export const species={
  // Fine blades near the walker, a light stand-in for the rest.
  straw:[strawClump,1500,.09,19],strawFar:[strawFar,7000,.09,REACH],sward:[sward,3200,.05,17],mat:[trampledMat,4200,.05,30],
  pellitory:[pellitory,700,.12,46],mallow:[mallow,260,.17,50],thistle:[thistle,420,.13,REACH],
  mullein:[mullein,200,.16,REACH],cucumber:[cucumber,130,.24,REACH],cushion:[cushion,700,.13,46],
  caper:[caperBush,110,.22,REACH],asphodel:[asphodel,420,.10,REACH],barley:[barley,1300,.10,26],
};
// Places where the fountain spill and the drain keep the soil damp.
const damp=[[-369.3,-482,7],[-400,-430,4],[-389,-372,5]];

// Four or five kinds share open ground, but each in its own drifts. Between
// the drifts the turf is low and the soil shows. `draw` picks inside a drift.
function standing(x,z,draw,growth,rocky,summit,second){
  // On the dry summit the turf is thin, low and tufted. Capers root in cracks at
  // the edge of an outcrop, a few together, and never march over open rock.
  if(summit){
    const knot=drift(x*3.1,z*3.1,7),tuft=drift(x*2.3,z*2.3,8),old=drift(x*1.7,z*1.7,9);
    if(rocky)return knot>.60&&second<.72?(draw<.24?'caper':draw<.6?'barley':null):tuft>.55?(draw<.5?'cushion':draw<.62?'barley':null):null;
    if(knot>.63)return draw<.30?'asphodel':draw<.44?'thistle':draw<.8?'barley':null;
    if(old<.33)return draw<.05?'mullein':draw<.13?'thistle':draw<.62?'straw':null;
    if(tuft>.50)return draw<.36+.5*growth?'straw':draw<.94?'barley':null;
    return draw<.16?'cushion':draw<.60?'barley':draw<.72?'straw':null;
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
export function planCivicTile(ix,iz){
  const cx=(ix+.5)*TILE,cz=(iz+.5)*TILE,out=[];
  const entry=Object.entries(civicCharts).find(([,c])=>cx>c.x-TILE&&cz>c.z-TILE&&cx<c.x+c.w+TILE&&cz<c.z+c.d+TILE);
  if(!entry)return out;
  const [place,c]=entry,cover=place==='agora'?agoraCover:summitCover;
  const rng=new RNG('civic/'+ix+'/'+iz),n=Math.floor(TILE/CELL);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=ix*TILE+(i+rng.random())*TILE/n,z=iz*TILE+(j+rng.random())*TILE/n;
    const chance=rng.random(),draw=rng.random(),size=rng.range(.68,1.32),yaw=rng.range(0,2*Math.PI),tone=rng.range(.78,1.16);
    if(x<c.x+4||z<c.z+4||x>c.x+c.w-4||z>c.z+c.d-4)continue;
    const [growth,second]=cover(x,z);
    if(growth<.14||chance>.05+.78*growth*growth)continue;
    const wall=wallDistance(x,z),wet=damp.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
    let kind;
    if(wall<-.05||floors()(x,z,.1).length)continue;
    if(wall<1.3)kind=draw<.45?'pellitory':draw<.84?'straw':draw<.91?'mallow':draw<.96?'caper':'thistle';
    else if(wet)kind=draw<.16?'mallow':draw<.86?'mat':'pellitory';
    // Trodden edges keep only what lies flat.
    else if(place==='agora'&&(growth<.55||second>.3))kind=draw<.8?'mat':'barley';
    else kind=standing(x,z,draw,growth,place==='summit'&&second>.25,place==='summit',second);
    const grown=size*(kind==='straw'?.42+.66*growth:.8+.25*growth);
    // Turf stays green only where water reaches it.
    if(wall>.2&&draw*7%1<.72*(kind?1:.55))out.push({kind:'sward',x:x+.17,z:z-.13,size:.7+.6*growth,yaw:yaw+1,tone,wet});
    if(kind)out.push({wet,kind,x,z,size:kind==='caper'?1.9*grown*size:grown,yaw,tone});
  }
  return out;
}

export function createCivicGrowth({root,soil,heightAt,walkableHeightAt=heightAt,collisionWorld,contacts}){
  const group=new Group(),pose=new Object3D(),tint=new Color(),toCamera=new Matrix4(),point=new Vector3();
  group.name='civic-summer-growth';
  root.add(group);
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.94});
  material.name='Athens street grass';
  material.userData.groundFlora=material.userData.meadowWind=true;
  const meshes={};
  for(const [kind,[shape,count]] of Object.entries(species)){
    const mesh=meshes[kind]=new InstancedMesh(shape(),material,count);
    mesh.name='civic-'+kind;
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
    if(underRoof(p.x,p.z))return false;
    const [, ,foot]=species[p.kind],radius=foot*p.size,y=soil(p.x,p.z),ground=heightAt(p.x,p.z);
    // Refuse stairs, paving and anything built above the bare soil.
    const floor=walkableHeightAt(p.x,p.z,'wheel');
    if(!(y>0&&(Math.abs(floor-y)<.035||Math.abs(ground-y)<.18&&Math.abs(ground-floor)<.035)))return false;
    const a=soil(p.x+.15,p.z)-soil(p.x-.15,p.z),b=soil(p.x,p.z+.15)-soil(p.x,p.z-.15);
    if(!(Math.hypot(a,b)<.2))return false;
    const hit=collisionWorld?.resolveCapsule(p.x,p.z,y,radius,.4);
    if(hit?.hitCount&&!/^(traffic|resident):/.test(hit.hitTag??''))return false;
    p.y=y-.008;
    return true;
  }
  const spot={x:Infinity,z:Infinity,yaw:Infinity};
  let dirty=true,job=null;
  function update(camera){
    const x=camera.position.x-root.position.x,y=camera.position.y-root.position.y,z=camera.position.z-root.position.z;
    const near=Object.values(civicCharts).some(c=>x>c.x-REACH&&z>c.z-REACH&&x<c.x+c.w+REACH&&z<c.z+c.d+REACH);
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
    const start=performance.now();
    while((job||queue.length)&&performance.now()-start<2){
      if(!job){
        const [,i,j]=queue.pop(),key=i+','+j;
        if(tiles.has(key))continue;
        job={key,list:planCivicTile(i,j),next:0,plants:[]};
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
    }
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
        const d=Math.hypot(p.x-x,p.z-z),kind=p.kind==='straw'&&d>17?'strawFar':p.kind;
        const [,limit,,reach]=species[kind];
        if(d>reach||used[kind]>=limit)continue;
        point.set(p.x+root.position.x,p.y+root.position.y,p.z+root.position.z).applyMatrix4(toCamera);
        if(d>3&&(point.z>1||Math.abs(point.x)>-point.z*side+1.2))continue;
        // Shrink into the soil over the last quarter, so none pops.
        const fade=kind==='straw'?1:Math.min(1,(reach-d)/(reach*.25)),mesh=meshes[kind],k=used[kind]++;
        pose.position.set(p.x,p.y,p.z);
        pose.rotation.y=p.yaw;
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
