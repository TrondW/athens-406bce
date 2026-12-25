// One hash per part of the built city, to prove that a change of the code
// leaves the city alone, or changes only what it meant to.
//   node tools/city-fingerprint.mjs out.json      write
//   node tools/city-fingerprint.mjs a.json b.json compare two
// It does not see everything: outside a browser some 4,200 of the 10,800 trees are planted, because the house plots are
// not laid out for it. When the order of building changes, compare the line `[flora] … trees` of the page's console too.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const [a,b]=process.argv.slice(2);
if(b){
  const [x,y]=[a,b].map(f=>JSON.parse(readFileSync(f)));
  let changed=0;
  for(const key of new Set([...Object.keys(x),...Object.keys(y)])){
    if(x[key]?.hash===y[key]?.hash)continue;
    changed++;
    const p=new Set(x[key]?.rows??[]),q=new Set(y[key]?.rows??[]);
    const gone=[...p].filter(r=>!q.has(r)),come=[...q].filter(r=>!p.has(r));
    console.log(key,x[key]?.count,'->',y[key]?.count,'gone',gone.length,'new',come.length,...[...gone.slice(0,3),...come.slice(0,3)].map(r=>'\n    '+r.slice(0,160)));
  }
  console.log(changed?changed+' parts differ':'the city is unchanged');
  process.exit(changed?1:0);
}
const quiet=console.log;console.log=()=>{};
const n=v=>typeof v==='number'?+v.toFixed(3):v;
// A geometry stands in the list as its size only; its id is new in every run.
const flat=o=>JSON.stringify(o,(k,v)=>typeof v==='function'||k==='uuid'||['id','own','flight','old'].includes(k)&&typeof v==='object'?undefined:v?.metadata?.type==='BufferGeometry'?v.data.attributes.position.array.length:ArrayBuffer.isView(v)?[...v].map(n):n(v));
const out={};
function part(name,list){
  const rows=[...list].map(flat);
  out[name]={count:rows.length,hash:rows.reduce((h,r,i)=>h.update(i?'\n'+r:r),createHash('sha256')).digest('hex').slice(0,16),rows:rows.map(r=>r.length>400?r.slice(0,200)+'… '+createHash('sha256').update(r).digest('hex').slice(0,12):r)};
}
const {prepareWorld}=await import('./city-geometry.mjs');
const {world}=await prepareWorld();
const solid=new Set();for(const cell of world.grid.values())for(const c of cell)solid.add(c);
part('colliders',[...solid].map(({kind,cx,cz,halfW,halfD,radius,minY,maxY,cosR,sinR,tag})=>
  ({kind,cx,cz,halfW,halfD,radius,minY,maxY,cosR,sinR,tag})));
const {prepareNeighborhoodPlan}=await import('../src/city/athens_neighborhoods.js');
const plan=prepareNeighborhoodPlan();
for(const [k,v] of Object.entries(plan))if(Array.isArray(v))part('houses.'+k,v);
const {ANCIENT_ROADS,THEMISTOCLEAN_WALL_RING}=await import('../src/city/athens_master_plan.js');
part('roads',ANCIENT_ROADS);part('wall',THEMISTOCLEAN_WALL_RING);
const {cityPlan}=await import('../src/city/city-plan.js');
for(const [k,v] of Object.entries(cityPlan()))if(Array.isArray(v))part('plan.'+k,v);
const {heightAt}=await import('../src/world/athens_heightfield.js');
const grid=[];for(let x=-2000;x<=2000;x+=40)for(let z=-2000;z<=2000;z+=40)grid.push([x,z,heightAt(x,z)]);
part('terrain',grid);
// Decoding pixels needs a browser; where things are planted does not.
{
  const {Texture,TextureLoader}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  TextureLoader.prototype.load=()=>new Texture();
  GLTFLoader.prototype.loadAsync=async url=>{
    const bytes=readFileSync(new URL('..'+url,import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  };
  GLTFLoader.prototype.load=function(url,ok,progress,fail){this.loadAsync(url).then(ok,fail)};
  const {offlineMonument}=await import('../pipeline/monument-models.mjs');
  const {buildAtticaFlora,waitForFloraModels}=await import('../src/world/athens_flora.js');
  const {buildAtticaCoreGeometry}=await import('../src/world/athens_terrain_mesh.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const flora=offlineMonument(()=>buildAtticaFlora(terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt)));
  await waitForFloraModels();
  part('trees',flora.userData.treeColliders);
  const m=[];
  flora.traverse(o=>{
    if(!o.isInstancedMesh)return;
    const a=o.instanceMatrix.array;
    for(let i=0;i<o.count;i++)m.push([o.name,a[i*16+12],a[i*16+13],a[i*16+14],a[i*16],a[i*16+5]]);
  });
  part('plants',m.sort((p,q)=>p[0]<q[0]?-1:p[0]>q[0]?1:p[1]-q[1]||p[3]-q[3]));
}
console.log=quiet;
writeFileSync(a,JSON.stringify(out));
for(const [k,{count,hash}] of Object.entries(out))console.log(k.padEnd(28),String(count).padStart(7),hash);
