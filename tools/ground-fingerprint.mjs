// The height that carries a sandal, a wheel and a market post, all over the
// city, to prove that a change of the ground code leaves people where they are.
//   node tools/ground-fingerprint.mjs out.json
//   node tools/ground-fingerprint.mjs a.json b.json
import {readFileSync,writeFileSync} from 'node:fs';
const [a,b]=process.argv.slice(2);
if(b&&!b.startsWith('--')){
  const [p,q]=[a,b].map(f=>JSON.parse(readFileSync(f)));
  let n=0,worst=0;const rows=[];
  p.heights.forEach((r,i)=>r.slice(2).forEach((y,k)=>{
    const d=Math.abs(y-q.heights[i][k+2]);
    if(d>.0005){n++;worst=Math.max(worst,d);rows.push([d,...r.slice(0,2),['sandal','wheel','stall'][k],y,q.heights[i][k+2]])}
  }));
  const s=new Set(p.surfaces),t=new Set(q.surfaces);
  console.log('surfaces',s.size,'->',t.size,'lost',[...s].filter(x=>!t.has(x)).slice(0,20),'new',[...t].filter(x=>!s.has(x)).slice(0,20));
  console.log(n?`${n} heights differ, worst ${worst.toFixed(3)} m`:`all ${p.heights.length*3} heights agree`);
  for(const r of rows.sort((x,y)=>y[0]-x[0]).slice(0,12))console.log('  ',r.map(v=>typeof v==='number'?+v.toFixed(3):v).join('  '));
  process.exit(n?1:0);
}
const say=console.log;console.log=()=>{};
const {Texture,TextureLoader}=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const read=url=>readFileSync(new URL('..'+url,import.meta.url));
const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
TextureLoader.prototype.load=()=>new Texture();
GLTFLoader.prototype.loadAsync=async url=>{const f=read(url);return loader.parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'')};
GLTFLoader.prototype.load=function(url,ok,progress,fail){this.loadAsync(url).then(ok,fail)};
const {loadDoorwayHerm}=await import('../src/streaming/doorway-herm.js');
const fetched=globalThis.fetch;
globalThis.fetch=async url=>new Response(read(url));await loadDoorwayHerm();globalThis.fetch=fetched;
const {prepareWorld}=await import('./city-geometry.mjs');const {world}=await prepareWorld();
const {offlineMonument}=await import('../pipeline/monument-models.mjs');
const {buildAthensRoadsAndWaterworks}=await import('../src/city/athens_roads.js');
const {buildAthensLivingProps}=await import('../src/city/athens_living_props.js');
const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
const {buildAthens406BCEMonuments}=await import('../src/world/athens_monuments.js');
const {buildAcropolisLookDev}=await import('../src/world/athens_acropolis_detail.js');
const {buildAthensCrowds}=await import('../src/living/crowds.js');
const population={people:false,animals:false};
const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
const monuments=offlineMonument(()=>buildAthens406BCEMonuments());
const acropolis=offlineMonument(()=>buildAcropolisLookDev());
const livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
const {group:neighborhoods}=offlineMonument(()=>buildAthensNeighborhoods());
const {walkableHeightAt,ground,group}=buildAthensCrowds(null,{roads,monuments,acropolis,livingProps,neighborhoods},population);
const surfaces=ground.meshes.map(({mesh,reach,box})=>mesh.name+'|'+(mesh.parent?.name??'')+'|'+reach+'|'+Math.round(box.min.x-.25));
const heights=[],probe=(x,z)=>heights.push([x,z,walkableHeightAt(x,z),walkableHeightAt(x,z,'wheel'),walkableHeightAt(x,z,'stall')]);
for(let x=-900;x<=700;x+=7.3)for(let z=-950;z<=750;z+=7.3)probe(x,z);        // the city
for(let x=-190;x<=90;x+=1.7)for(let z=-95;z<=95;z+=1.7)probe(x,z);            // the Acropolis
for(let x=-480;x<=-230;x+=1.7)for(let z=-560;z<=-270;z+=1.7)probe(x,z);       // the Agora
for(let x=-7500;x<=-6300;x+=16)for(let z=2700;z<=4300;z+=16)probe(x,z);       // the port
writeFileSync(a,JSON.stringify({heights,surfaces}));
console.log=say;say(heights.length,'points',surfaces?.length,'surfaces');

// With --who old.json: which drawn thing gave the height that is missing now?
const old=process.argv.indexOf('--who');
if(old>0){
  const {Ground}=await import('../src/world/ground.js');
  const before=JSON.parse(readFileSync(process.argv[old+1])).heights;
  const gone=before.filter((r,i)=>r[3]-heights[i][3]>.0005);
  const each=[],count={};
  for(const root of [roads,monuments,acropolis,livingProps])root.traverse(o=>{
    if(!o.isMesh||o.userData.walkable!==undefined)return;
    const g=new Ground({terrain:()=>-1e3});
    if(!g.addMesh(o,{reach:1e4}))return;
    const path=[];for(let q=o;q&&path.length<4;q=q.parent)path.push(q.name||q.type);
    each.push([path.join(' < '),g,g.meshes[0].box]);
  });
  for(const r of gone){
    const hit=each.find(([,g,b])=>r[0]>=b.min.x&&r[0]<=b.max.x&&r[1]>=b.min.z&&r[1]<=b.max.z&&Math.abs(g.point(r[0],r[1])-r[3])<.002);
    const k=hit?.[0]??'?';(count[k]??=[0,0,r])[0]++;count[k][1]=Math.max(count[k][1],r[3]-ground.support(r[0],r[1],'wheel'));
  }
  // Where a height is gone, does something solid still stop the walker?
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  for(const r of gone)if(r[3]-ground.support(r[0],r[1],'wheel')>.45){
    const y=ground.support(r[0],r[1]),p=world.resolveCapsule(r[0],r[1],y);
    if(Math.hypot(p.x-r[0],p.z-r[1])<.01)say('OPEN',r.slice(0,4).map(v=>+v.toFixed(2)).join(' '),each.find(([,g,b])=>r[0]>=b.min.x&&r[0]<=b.max.x&&r[1]>=b.min.z&&r[1]<=b.max.z&&Math.abs(g.point(r[0],r[1])-r[3])<.002)?.[0]);
  }
  for(const [k,[n,h,r]] of Object.entries(count).sort((a,b)=>b[1][0]-a[1][0]))say(n,h.toFixed(2)+' m',k,r.slice(0,2).map(v=>+v.toFixed(1)).join(','));
}

// With --down: declared meshes whose faces point down at places listed as x,z pairs
const down=process.argv.indexOf('--down');
if(down>0)for(const at of process.argv.slice(down+1)){
  const {Raycaster,Vector3,DoubleSide}=await import('three');
  const [x,z]=at.split(',').map(Number),ray=new Raycaster(new Vector3(x,400,z),new Vector3(0,-1,0));
  for(const {mesh,box} of ground.meshes){
    if(x<box.min.x||x>box.max.x||z<box.min.z||z>box.max.z)continue;
    const m=mesh.material;mesh.material={side:DoubleSide};
    const h=ray.intersectObject(mesh,false);mesh.material=m;
    if(h.length)say(at,mesh.name||'(unnamed)','<',mesh.parent?.name,mesh.material.name,'earth',ground.drawn(x,z).toFixed(2),h.slice(0,6).map(q=>q.point.y.toFixed(2)+(q.face.normal.y>0?'^':'v')).join(' '));
  }
}
