// Nearby occlusion left underneath the market fixtures. Do not include
// shoppers, animals, spark particles, the ground itself or translucent goods.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Box3,Group,Matrix4,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {binary,contactLayer,saveContacts} from './contact-map.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const work=mkdtempSync(join(tmpdir(),'athens-market-'));
const dest=join(root,'src/data/irradiance/agora.bin');
const x0=-404,z0=-516,dx=88,dz=96,scale=20,w=dx*scale,h=dz*scale;
const bounds=new Box3(new Vector3(x0-1,0,z0-1),new Vector3(x0+dx+1,130,z0+dz+1));
const props=/^(?:agora:(?:forecourt-altar-plinth|forecourt-altar-bronze|transport-amphorae|storage-pithoi-|burlap-grain-sacks|painted-attic-pithoi)|agora-(?:peg-timber|cart-timber-rests)|shops-\w+-(?:frames|baskets)|athens-(?:wicker-baskets-|street-amphorae|supply-cart-|wooden-handbarrows|terracotta-pithoi|decree-stelai|civic-benches)|v4-agora:florist-burlap-sack|v4-agora:post-(?:amphorae|burlap-sacks|wicker-baskets)|r38:(?:street-agora-amphorae|striped-counter|market-produce-baskets)|r46:district-(?:stall-frames|stone-troughs|roadside-herms|amphora-racks|produce-baskets))/;
const pixels=new Float32Array(w*h*6),tris=[];
const tile=8,active=new Uint8Array(w*h/(tile*tile));
const m=new Matrix4(),box=new Box3(),a=new Vector3(),b=new Vector3(),c=new Vector3();
let count=0;
function include(g,world){
  if(!g.boundingBox)g.computeBoundingBox();
  if(!bounds.intersectsBox(box.copy(g.boundingBox).applyMatrix4(world)))return;
  const p=g.attributes.position,index=g.index,n=index?.count??p.count;
  const v=(out,i)=>out.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(world);
  const t=new Float32Array(5*n);
  let next=0;
  for(let i=0;i<n;i+=3){
    v(a,i);v(b,i+1);v(c,i+2);
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
    if(!bounds.intersectsBox(box))continue;
    a.toArray(t,next);b.toArray(t,next+3);c.toArray(t,next+6);
    count++;next+=15;
    // Mark a superset of all texels within the tracer's 82 cm cutoff.
    const col=x=>Math.floor((x-x0)*scale/tile),row=z=>Math.floor((z-z0)*scale/tile);
    const end=Math.min(w/tile,col(box.max.x+.83)+1),begin=Math.max(0,col(box.min.x-.83));
    if(end<=begin)continue;
    const last=Math.min(h/tile,row(box.max.z+.83)+1);
    for(let j=Math.max(0,row(box.min.z-.83));j<last;j++)active.fill(1,j*w/tile+begin,j*w/tile+end);
  }
  if(next)tris.push(binary(t.subarray(0,next)));
}

try{
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O3','-pthread',join(root,'pipeline/radiance/baker.cpp'),'-o',join(work,'baker')]);
  // Async landmarks requested by the prop builder use the same local assets.
  globalThis.fetch=async url=>new Response(readFileSync(join(root,url)));
  await loadAthensTerrain();
  // These builders bind browser textures as well as building the solids.
  // Only procedural mesh positions are needed for the visibility integral.
  const ctx=new Proxy({}, {get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Image=class {};
  GLTFLoader.prototype.load=(_url,ready)=>ready({scene:new Group()});
  const roads=buildAthensRoadsAndWaterworks();
  const market=buildAthensLivingProps(roads);
  market.updateMatrixWorld(true);
  market.traverse(mesh=>{
    if(!mesh.isMesh||!props.test(mesh.name))return;
    if(mesh.isInstancedMesh){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        include(mesh.geometry,m.premultiply(mesh.matrixWorld));
      }
    }else include(mesh.geometry,mesh.matrixWorld);
  });
  const ground=agoraSurface(roads,tripodsGround(roads));
  let live=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(!active[Math.floor(i/tile)+Math.floor(j/tile)*w/tile])continue;
    const x=x0+(i+.5)/scale,z=z0+(j+.5)/scale,t=6*(i+j*w);
    pixels[t]=x;pixels[t+1]=ground(x,z)+.002;pixels[t+2]=z;pixels[t+4]=1;
    live++;
  }
  console.log(live,'active ground samples',count,'triangles');
  const layer=contactLayer(work,tris,count,pixels,w,h);
  for(let i=0;i<layer.length;i++){
    if(!pixels[i*6+4])layer[i]=255;
    // Keep clamp-to-edge neutral on roads continuing into other districts.
    const x=i%w,z=Math.floor(i/w),edge=Math.min(x,z,w-1-x,h-1-z);
    if(edge<scale)layer[i]=Math.round(255+(layer[i]-255)*edge/scale);
  }
  saveContacts(dest,[{receiver:'agora',x0,z0,dx,dz,w,h}],[layer]);
}finally{rmSync(work,{recursive:true,force:true})}
