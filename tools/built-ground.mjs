// The streets, monuments, houses, public places and the port, built in Node as
// the page builds them, and what of it a foot could stand on. No plan is asked.
// tools/bake-solids.mjs and test/solid-ground.test.mjs hold it against the outlines.
import {readFileSync} from 'node:fs';
import {Group,Matrix4,Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {kindOf} from './solid-scan.js';
import {TILE,solidAt,surveyed} from '../src/world/solid-ground.js';
const read=u=>readFileSync(new URL('..'+u,import.meta.url));

// With TELL=1 it says what is done.
const progress=()=>{const t=Date.now();return new Proxy({},{set(o,k,v){o[k]=v;if(process.env.TELL)process.stderr.write(k+' '+Math.round((Date.now()-t)/1000)+' s, '+Math.round(process.memoryUsage().rss/1e6)+' MB\n');return true}})};
/** {parts:{name:Object3D}, root, soil(x,z), visit(x,z)} */
export async function buildGround(){
  const was=globalThis.fetch,load=TextureLoader.prototype.load,loadAsync=GLTFLoader.prototype.loadAsync,loadModel=GLTFLoader.prototype.load,log=console.log,warn=console.warn;
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  TextureLoader.prototype.load=()=>new Texture();
  GLTFLoader.prototype.loadAsync=async url=>{const b=read(url);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
  GLTFLoader.prototype.load=function(url,ok,progress,fail){this.loadAsync(url).then(ok,fail)};
  console.log=console.warn=()=>{};globalThis.fetch=async url=>new Response(read(url));
  try{
    const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
    const {atticaGround}=await import('../src/world/attica-ground.js');
    const ground=(x,z)=>atticaGround(x,z,heightAt),whole=steps=>{let r;do r=steps.next();while(!r.done);return r.value},make=async(at,run)=>{const m=await import('../src/'+at);return offlineMonument(()=>run(m))};
    const parts=progress(),world=null,population={people:false,animals:false},steps=(at,name,...how)=>make(at,m=>whole(m[name](...how)));
    parts.terrain=await steps('world/athens_terrain_mesh.js','terrainSteps');
    parts.monuments=await make('world/athens_monuments.js',m=>m.buildAthens406BCEMonuments());
    parts.summit=await steps('world/athens_acropolis_detail.js','summitSteps');
    parts.walls=await steps('city/themistoclean_wall.js','wallSteps',heightAt);
    parts.roads=await make('city/athens_roads.js',m=>m.buildAthensRoadsAndWaterworks());
    parts.way=await make('city/survey-fortifications.js',m=>m.buildSacredWayExtension(heightAt,parts.roads.getObjectByName('road-sacred_way')));
    const town=await make('city/athens_neighborhoods.js',m=>m.buildAthensNeighborhoods());parts.houses=town.group;
    parts.paving=await make('city/stone-streets.js',m=>m.buildStoneStreets(heightAt));
    parts.things=await make('city/athens_living_props.js',m=>m.buildAthensLivingProps(parts.roads,population));
    parts.places=await make('city/public-places.js',m=>m.buildPublicPlaces(ground));
    parts.outworks=await make('city/outworks.js',m=>m.buildOutworks({ground,courses:parts.walls.getObjectByName('themistoclean-city-wall').userData.courses,limestone:parts.walls.userData.limestone,world:null}));
    parts.quays=await make('world/port-model.js',m=>m.buildPortModel(ground));
    parts.port=await make('world/port-town-model.js',m=>whole(m.portTownSteps(town.group,atticaGround)));
    for(const [name,at,grow] of [['grove','world/great-grove.js','growGreatGrove'],['vintage','world/vintage.js','growVintage'],['pasture','world/pasture-land.js','growPasture'],
      ['gardens','world/kitchen-gardens.js','growKitchenGardens'],['fruit','world/fruit-garden.js','growFruitGarden'],['wayside','world/wayside-land.js','growWayside'],['lyceum','world/lyceum-land.js','growLyceum']]){
      const got=parts[name]=new Group(),engine={addWorld(g){got.add(g);return g},onUpdate(){},worldRoot:got,camera:{position:got.position}};
      await make(at,m=>{const r=m[grow]({engine,ground,soil:ground,collisionWorld:world});return r?.next?whole(r):r});
    }
    const root=new Group();root.name='city in Node';root.add(...Object.values(parts).filter(Boolean));root.updateMatrixWorld(true);
    /** Be at a place: what is only drawn near the walker is built round it. */
    const visit=(x,z)=>offlineMonument(()=>{
      parts.paving.userData.update(x,z,1e3,Infinity);parts.places.userData.update(x,z,true);parts.outworks.userData.update(x,z,true);
      if(x<-5000)for(let n=0,was=-1;n<200;n++){parts.port.userData.update({x,y:20,z},{x:0,y:0,z:0},0);let m=0;parts.port.traverse(()=>m++);if(m===was)break;was=m}
      root.updateMatrixWorld(true);
    });
    return {parts,root,soil:ground,visit};
  }finally{globalThis.fetch=was;TextureLoader.prototype.load=load;GLTFLoader.prototype.loadAsync=loadAsync;GLTFLoader.prototype.load=loadModel;console.log=log;console.warn=warn}
}

/** Calls each(x,y,z,squareMetres,name) for points on the upper faces of everything solid, `most` copies of a mesh at the utmost. */
export function treads(root,each,{least=.04,most=900}={}){
  root.updateMatrixWorld(true);const m=new Matrix4(),copy=new Matrix4();
  root.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry?.attributes.position||kindOf(o)!=='solid')return;
    let p=o;while(p&&!p.name)p=p.parent;const name=(p?.name??'')+' ['+([o.material].flat()[0].name??'')+']';
    const g=o.geometry,q=g.attributes.position,ix=g.index,count=ix?ix.count:q.count,faces=[];
    // Which faces look up, for a copy that stands upright.
    const v=k=>{const i=ix?ix.getX(k):k;return [q.getX(i),q.getY(i),q.getZ(i)]};
    for(let k=0;k+2<count;k+=3){
      const a=v(k),b=v(k+1),c=v(k+2),ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,l=Math.hypot(nx,ny,nz);
      if(ny>.8*l&&l>0)faces.push([a,b,c,ny/2]);
    }
    if(!faces.length)return;
    const n=o.isInstancedMesh?o.count:1,step=Math.max(1,Math.floor(n/most));
    for(let i=0;i<n;i+=step){
      m.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,copy);m.multiply(copy)}
      const e=m.elements,size=Math.abs(e[0]*e[10]-e[2]*e[8]);if(!(size>0)||e[5]<=0)continue;
      for(const [a,b,c,s] of faces){
        if(s*size<least)continue;
        const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;
        each(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14],s*size,name);
      }
    }
  });
}

/** Square metres in each square of the city that look out of the soil here but lie in no outline: {'i,j':[m2,x,z,name]}.
 *  Most of it is stone with earth heaped over, which only the finished page shows. What is new since the bake adds to it. */
export function unknown({parts,soil}){
  const out={};
  for(const root of Object.values(parts))treads(root,(x,y,z,a,name)=>{
    if(!surveyed(x,z)||solidAt(x,z))return;const h=y-soil(x,z);if(!(h>.015&&h<.55))return;
    const k=Math.floor(x/TILE)+','+Math.floor(z/TILE),o=out[k]??=[0,0,0,'',0];o[0]+=a;if(a>o[4]){o[1]=x;o[2]=z;o[3]=name;o[4]=a}
  });
  return out;
}
