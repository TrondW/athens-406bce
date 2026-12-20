// node pipeline/cart-study.mjs [--scene=market|copyist|grove|tripods|<district>] [--draft] [--check]
// Export a people-free street route using runtime batch transforms.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildIlissosShore} from '../src/world/ilissos-shore.js';
import {buildAtticaBasinGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {upperDedications,votiveColumns} from '../src/city/choregic-sites.js';
import {buildStreetOfTheTripodsChoregicMonuments,buildTallVotiveColumns} from '../src/world/athens_sculptures.js';
import {addMeliteFrontages} from '../src/city/melite-frontages.js';
import {offlineMonument} from './monument-models.mjs';
import {buildAthensNeighborhoods,buildKerameikosTombs} from '../src/city/athens_neighborhoods.js';
import {buildAthensLivingProps,waitForPropModels} from '../src/city/athens_living_props.js';
import {buildFestival} from '../src/living/festival.js';
import {tripodsAnimals} from '../src/living/tripods-animals.js';
import {readReeds} from '../src/living/reeds.js';
import {stillCamera} from '../tools/market-camera.js';
import {hydriaView} from '../src/living/market-arrival.js';
import {hydriaGeometry,createMarketGoats} from '../src/living/market.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {brushwork} from '../src/living/offerings.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell,waitForInteriorAssets} from '../src/streaming/interior_streamer.js';
import {reviewRoute} from '../tools/city-scenes.mjs';
import {reliefFigures} from './parthenon-bands.mjs';
import {chamberLamps} from '../src/arch/parthenon.js';
import {readCast} from '../src/arch/parthenon-cast.js';
import {districtViews,districtFinish,districtDetails} from './district-views.mjs';
import {buildAthens406BCEMonuments} from '../src/world/athens_monuments.js';
import {buildAcropolisLookDev,waitForAcropolisAssets} from '../src/world/athens_acropolis_detail.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {streetVegetation} from './street-vegetation.mjs';
import {studyDirectory} from './study-directory.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const {fetch,document,Image,self,createImageBitmap}=globalThis;
const {load}=GLTFLoader.prototype;
const sceneId=process.argv.find(s=>s.startsWith('--scene='))?.slice(8)||
  (process.argv.includes('--market')?'market':'copyist');
const district=Object.hasOwn(districtViews,sceneId);
if(!district&&!['market','copyist','grove','tripods'].includes(sceneId))throw Error('Unknown street study '+sceneId);
const views=reviewRoute(new URLSearchParams({scene:sceneId,people:'0'})).route[0].views
  .filter(v=>!district||Object.hasOwn(districtViews[sceneId],v.id));
const textureLoad=T.TextureLoader.prototype.load;
const streetAnimals=tripodsAnimals(()=>0);
const extraScans=new Set([
  ...Object.keys(streetAnimals).map(id=>'/external_assets/pbr/models/animals/'+id+'.glb'),
  ...['wooden_stool_01','folding_wooden_stool','wooden_crate_01','wooden_bucket_01',
    'planter_pot_clay','brass_vase_02','brass_vase_04'].map(id=>'/external_assets/pbr/models/props/'+id+'.glb'),
]);
// The node version samples the packed roughness texture inside a graph.
// Save the original texture association before the materials are adapted.
const roughnessMaps=new WeakMap();
let roads,terrain,props,shells,monuments,walls,shore,acropolis,tombs;
// Strip browser canvas draws and omit distant district loads. Imported prop
// transforms, instancing and override colours still come from the living city.
try{
  globalThis.fetch=async path=>{
    if(path.startsWith('blob:nodedata:'))return fetch(path);
    if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path)&&
      !['/src/data/doorway-herm.bin','/external_assets/pbr/models/props/manifest.json'].includes(path))
      throw Error('Unexpected asset '+path);
    return new Response(readFileSync(join(root,path)));
  };
  await loadAthensTerrain();
  const ctx=new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(t,k)=>t[k]??(()=>ctx)});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Image=class {};
  globalThis.self={URL};
  globalThis.createImageBitmap=async blob=>({bytes:Buffer.from(await blob.arrayBuffer())});
  const loadErrors=[];
  GLTFLoader.prototype.load=function(url,ready,progress,fail){
    const street=!district&&extraScans.has(url);
    if(!street&&!/^\/external_assets\/scans\/(athena_promachos|sophocles_theatre|apollo_lykeios)\.glb$/.test(url)&&
       !/^\/external_assets\/pbr\/models\/props\/(ceramic_vase_02|ceramic_pot|wine_barrel_01)\.glb$/.test(url)&&
       !/^\/external_assets\/pbr\/models\/(coastal_cliff|rock_face|boulder|coast_land_rocks)_\d{2}\.glb$/.test(url))
      return ready({scene:new T.Group()});
    const data=readFileSync(join(root,url));
    this.parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'',file=>{
      if(street)file.scene.traverse(({material:m})=>{
        if(m?.map&&m.roughnessMap)roughnessMaps.set(m.map,m.roughnessMap);
      });
      ready(file);
    },e=>{loadErrors.push(e);fail(e)});
  };
  const city=new T.Group();
  terrain=buildAtticaCoreGeometry();
  const core=new T.Mesh(terrain);
  core.name='terrain-core-2400m-0';
  roads=buildAthensRoadsAndWaterworks();
  city.add(core,roads);
  props=buildAthensLivingProps(roads);
  const mats=new Proxy({},{get:(t,name)=>t[name]??=new T.MeshBasicMaterial({name})});
  shells=HERO_ENTERABLE_BUILDINGS.map(spec=>buildEnterableShell(spec,mats).group);
  await Promise.all([waitForPropModels(),waitForInteriorAssets()]);
  if(loadErrors.length)throw loadErrors[0];
  if(district){
    T.TextureLoader.prototype.load=()=>new T.Texture();
    const soil=terrainSurface(terrain.attributes.position,heightAt);
    if(sceneId==='ilissos'||sceneId==='olympieion')shore=buildIlissosShore(soil);
    monuments=sceneId==='parthenon'?
      buildAthens406BCEMonuments(null,reliefFigures(),readCast(readFileSync(join(root,'src/data/parthenon-cast.bin'))),soil):
      buildAthens406BCEMonuments(null,null,null,soil);
    if(['dipylon','kerameikos','academy','walls'].includes(sceneId))tombs=buildKerameikosTombs();
    if(sceneId==='parthenon'||sceneId==='roads'){
      acropolis=buildAcropolisLookDev();
      await waitForAcropolisAssets();
      if(loadErrors.length)throw loadErrors[0];
      city.add(acropolis);
    }
    walls=buildAthensFortifications();
    city.add(monuments,walls);
  }
  city.add(props);
  city.updateMatrixWorld(true);
}finally{
  T.TextureLoader.prototype.load=textureLoad;
  GLTFLoader.prototype.load=load;
  Object.assign(globalThis,{fetch,document,Image,self,createImageBitmap});
}
const ground=tripodsGround(roads,terrain.attributes.position);
const reeds=readReeds(readFileSync(join(root,'src/data/market_reeds.bin')));
const {walkableHeightAt:floor}=buildAthensCrowds(null,{roads,monuments,acropolis,livingProps:props},{people:false});
const festival=buildFestival(floor,{addCylinder(){}},reeds,ground);
await festival.ready;
festival.group.updateMatrixWorld(true);

const [cx,cz]=district?(views[0].walk??views[0].posXZ):[222,58];
const center=new T.Vector3(cx,district?heightAt(cx,cz):ground(cx,cz),cz);
const local=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
// Each lens needs its own crop. Mouseion, the Long Walls and the Itonian
// Gate are over a kilometre apart. A single hull would include most of town.
const sector=([x,z],span=183)=>new T.Box3(new T.Vector3(x-span,-40,z-span),new T.Vector3(x+span,255,z+span));
const crops=district?views.map(v=>sector(v.walk??v.posXZ)):
  [new T.Box3(new T.Vector3(82,-30,-148),new T.Vector3(410,225,260))];
if(sceneId==='roads'){
  crops.push(sector([-90,-17],202));
  const [x,z]=views.find(v=>v.id==='v091').posXZ;
  for(const t of [.33,.67])crops.push(sector([x*(1-t)-80*t,z*(1-t)],172));
  crops.push(sector(views.find(v=>v.id==='v092').targetXZ));
}
const bounds={
  containsPoint:p=>crops.some(b=>b.containsPoint(p)),
  intersectsBox:b=>crops.some(c=>c.intersectsBox(b)),
  containsBox:b=>crops.some(c=>c.containsBox(b)),
};
const localCrops=crops.map(b=>b.clone().translate(center.clone().negate()));
const origin=new T.Vector3(221.995,festival.group.getObjectByName('Tripods:wood').position.y,59.99);

const shots=views.map(v=>{
  let eye,aim,focus,vfov=v.fov??56;
  if(v.id==='study'||v.id==='hydria'){
    const view=v.id==='study'?stillCamera:hydriaView(1,16/9,true);
    eye=new T.Vector3(...view.eye).add(origin);
    aim=new T.Vector3(...view.target).add(origin);
    vfov=view.vfov??360/Math.PI*Math.atan(view.sensor*9/(32*view.lens));
    focus=view.focus??eye.distanceTo(aim)-.10;
  }else if(v.walk){
    const [x,z,yaw,pitch]=v.walk;
    eye=new T.Vector3(x,floor(x,z)+1.68,z);
    aim=eye.clone().add(new T.Vector3(-Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)));
  }else{
    const at=([x,z],dy)=>new T.Vector3(x,heightAt(x,z)+dy,z);
    eye=at(v.posXZ,v.dy);aim=at(v.targetXZ,v.tdy);
  }
  const sun=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour:v.hour}).sun;
  return {id:v.id,subject:v.subject??v.id,hour:v.hour,sun:sun.dir,eye:eye.sub(center).toArray(),aim:aim.sub(center).toArray(),vfov,focus};
});
if(districtDetails[sceneId]){
  const {site,lenses}=districtDetails[sceneId];
  const group=monuments.children.find(m=>m.name.toLowerCase().includes(site.toLowerCase()));
  if(!group)throw Error('No matching site '+site+' in '+monuments.children.map(m=>m.name).join(', '));
  const position=xyz=>new T.Vector3(...xyz).applyMatrix4(group.matrixWorld).sub(center).toArray();
  for(const [id,eye,aim,vfov,hour] of lenses){
    const sun=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour:hour}).sun.dir;
    shots.push({id,subject:districtViews[sceneId][id],hour,vfov,sun,eye:position(eye),aim:position(aim)});
  }
}
if(district)for(const id of Object.keys(districtViews[sceneId])){
  if(!shots.some(v=>v.id===id))throw Error('Missing camera '+id);
}
function templeLighting(){
  const temple=monuments.getObjectByName('Parthenon:east-Athena').parent;
  const xyz=p=>new T.Vector3(...p).applyMatrix4(temple.matrixWorld).applyMatrix4(local).toArray();
  // Same portal spill and reflected court light as the isolated naos study.
  return {lamps:chamberLamps.map(p=>[xyz(p),p[2]>0?36:40]),panels:[
    [xyz([-.7,6.7,23.9]),xyz([0,5,0]),340,[.58,.77,1],3.15,5.7],
    [xyz([-5.18,6.35,3.8]),xyz([0,6,0]),74,[1,.82,.623],1.5,3.95],
  ]};
}
const temp=mkdtempSync(join(tmpdir(),'athens-cart-'));
const scans={},scanNames=new Map();
function scanFinish({material:m}){
  if(scanNames.has(m))return scanNames.get(m);
  const id='scan-'+scanNames.size;
  scanNames.set(m,id);
  const info=scans[id]={roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale?.x??1};
  for(const [channel,tex] of [['base',m.map],['normal',m.normalMap],['packed',m.roughnessMap??roughnessMaps.get(m.map)]]){
    if(!tex)continue;
    const bytes=tex.image?.bytes;
    if(!bytes?.length)throw Error('Missing '+channel+' texture for '+m.name);
    const ext=bytes[0]===0xff?'jpg':bytes[0]===0x89?'png':null;
    if(!ext)throw Error('Unexpected texture format for '+m.name);
    info[channel]=id+'-'+channel+'.'+ext;
    writeFileSync(join(temp,info[channel]),bytes);
  }
  return id;
}
const parts=[];
const packed=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
function emit(g,pose,material,label,clip=false){
  const box=g.boundingBox??(g.computeBoundingBox(),g.boundingBox);
  if(!bounds.intersectsBox(box.clone().applyMatrix4(pose)))return;
  g=g.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(local,pose));
  if(!g.attributes.normal)g.computeVertexNormals();
  const {position,normal,color,uv,earth,slip}=g.attributes;
  let index=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:position.count},(_,i)=>i);
  if(pose.determinant()<0){
    for(let i=0;i<index.length;i+=3){const a=index[i];index[i]=index[i+1];index[i+1]=a}
  }
  if(clip&&material!=='cultFigure'&&!bounds.containsBox(box.clone().applyMatrix4(pose))){
    // The city-wide meshes remain welded. Compact only complete triangles
    // that intersect the study area, keeping the original vertex normals.
    const area={containsPoint:p=>localCrops.some(b=>b.containsPoint(p))};
    const ids=[],packedIds=new Map(),faces=[],point=new T.Vector3();
    for(let i=0;i<index.length;i+=3){
      if(![0,1,2].some(k=>area.containsPoint(point.fromBufferAttribute(position,index[i+k]))))continue;
      for(let k=0;k<3;k++){
        const id=index[i+k];
        if(!packedIds.has(id)){packedIds.set(id,ids.length);ids.push(id)}
        faces.push(packedIds.get(id));
      }
    }
    if(!faces.length)return;
    const compact=attr=>{
      const a=new Float32Array(3*ids.length);
      ids.forEach((id,i)=>point.fromBufferAttribute(attr,id).toArray(a,i*3));
      return a;
    };
    const part={label,material,vertices:ids.length,faces:faces.length/3};
    const buffers=[compact(position),compact(normal),Uint32Array.from(faces)];
    if(material==='roadShoulder'){
      // The verge is one city-wide batch. Preserve the across-road
      // fade through clipping, including both sides of narrow stairs.
      const coords=new Float32Array(2*ids.length);
      ids.forEach((id,i)=>coords.set([uv.getX(id),uv.getY(id)],2*i));
      part.uv=true;
      buffers.push(coords);
    }
    writePart(part,buffers);
    return;
  }
  const blocks=[position.array,normal.array,index];
  const part={label,material,vertices:position.count,faces:index.length/3};
  if(scans[material]||['pigment','trestle','garden','olive','goat','vineLeaf','charcoal'].includes(material)){
    part.paint=true;
    if(color.itemSize===3&&color.array instanceof Float32Array&&!color.normalized)blocks.push(color.array);
    else {
      const rgb=new Float32Array(color.count*3);
      for(let j=0;j<color.count;j++)rgb.set([color.getX(j),color.getY(j),color.getZ(j)],3*j);
      blocks.push(rgb);
    }
  }
  if(material==='cultFigure'){
    part.finish=true;blocks.push(g.attributes.finish.array);
  }
  if(material==='garden'){
    part.tissue=true;
    blocks.push(g.attributes.tissue.array);
  }
  if(material==='goat'){
    part.coat=true;
    blocks.push(g.attributes.coatRoughness.array);
  }
  if(material==='charcoal'){
    // The hearth uses a two-texel emissive ramp. Convert U to its
    // linear sample weight at each vertex, retaining the cool ash caps.
    part.heat=true;
    blocks.push(Float32Array.from({length:position.count},(_,i)=>Math.max(0,Math.min(1,2*uv.getX(i)-.5))));
  }
  if(material==='offering'){
    part.paint=part.uv=part.slip=true;
    blocks.push(earth.array,uv.array,slip.array);
  }
  if(scans[material]){
    // glTF starts at the top row. Blender's image UV origin is the bottom.
    if(!uv||uv.itemSize!==2)throw Error('Missing scan UVs on '+label);
    part.uv=true;
    const coords=new Float32Array(position.count*2);
    for(let i=0;i<position.count;i++){coords[2*i]=uv.getX(i);coords[2*i+1]=1-uv.getY(i)}
    blocks.push(coords);
  }else if(material.startsWith('tree-')||material==='roadShoulder'||material==='vineLeaf'||material==='hydria'||material==='trestle'||material==='olive'||(material==='atticRedFigure'&&uv)){
    part.uv=true;blocks.push(uv.array);
  }
  writePart(part,blocks);
}
function writePart(entry,blocks){
  if(!Number.isInteger(entry.faces)||blocks.some(b=>b.BYTES_PER_ELEMENT!==4||!b.every(Number.isFinite)))
    throw Error('Invalid mesh '+entry.label);
  writeFileSync(join(temp,parts.length+'.bin'),Buffer.concat(blocks.map(packed)));
  parts.push(entry);
}
// Thousands of leaves and grapes share the same topology. Bake instance
// transforms into a single coloured mesh per organ for Cycles.
function vineMask(material){
  const {width,height,data}=material.map.image;
  writeFileSync(join(temp,'vine.rgba'),data);
  writeFileSync(join(temp,'vine.json'),JSON.stringify([width,height,material.alphaTest]));
}
function vineyard(m){
  if(m.name==='Kerameikos:vine-roots')return;
  const leaf=m.name==='Kerameikos:vine-leaves';
  const {position,normal,uv}=m.geometry.attributes,n=position.count;
  const g=new T.BufferGeometry(),matrix=new T.Matrix4(),basis=new T.Matrix3();
  const v=new T.Vector3(),tint=new T.Color(),N=m.count*n;
  const points=new Float32Array(3*N),normals=new Float32Array(3*N),colors=new Float32Array(3*N);
  const tex=leaf?new Float32Array(2*N):null;
  const indices=m.geometry.index?.array??Array.from({length:n},(_,i)=>i);
  const faces=new Uint32Array(m.count*indices.length);
  for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix);
    basis.getNormalMatrix(matrix);
    m.getColorAt(i,tint);
    for(let j=0;j<n;j++){
      const k=3*(i*n+j);
      v.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(points,k);
      v.fromBufferAttribute(normal,j).applyNormalMatrix(basis).toArray(normals,k);
      tint.toArray(colors,k);
    }
    if(leaf)tex.set(uv.array,2*i*n);
    for(let j=0;j<indices.length;j++)faces[i*indices.length+j]=indices[j]+i*n;
  }
  g.setIndex(new T.BufferAttribute(faces,1));
  g.setAttribute('position',new T.BufferAttribute(points,3));
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  if(leaf){
    g.setAttribute('uv',new T.BufferAttribute(tex,2));
    vineMask(m.material);
  }
  emit(g,m.matrixWorld,leaf?'vineLeaf':'pigment',m.name);
}
// Preserve vertex colours when folding the live instance or coat tint
// into the exported geometry. Only use this on a private mesh copy.
function tintGeometry(g,tint){
  if(!g.attributes.color){
    const base=new Float32Array(3*g.attributes.position.count).fill(1);
    g.setAttribute('color',new T.BufferAttribute(base,3));
  }
  const c=g.attributes.color;
  for(let j=0;j<c.count;j++)c.setXYZ(j,c.getX(j)*tint.r,c.getY(j)*tint.g,c.getZ(j)*tint.b);
}
function collect(group,finish,clip=false){
  group.updateMatrixWorld(true);
  group.traverseVisible(m=>{
    if(!m.isMesh)return;
    if(m.isInstancedMesh&&m.parent?.name==='Kerameikos:vineyards'){
      if(sceneId==='kerameikos')vineyard(m);
      return;
    }
    const material=finish(m);
    if(!material)return;
    if(material==='vineLeaf')vineMask(m.material);
    if(m.isInstancedMesh){
      const mat=new T.Matrix4();
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,mat);
        mat.premultiply(m.matrixWorld);
        const p=new T.Vector3().setFromMatrixPosition(mat);
        if(group!==monuments&&m.parent?.name!=='long-walls-refugee-shelters'&&!shots.some(s=>Math.hypot(p.x-center.x-s.eye[0],p.z-center.z-s.eye[2])<42))continue;
        let g=m.geometry;
        if(scans[material]||material==='vineLeaf'||(m.instanceColor&&material==='pigment')){
          g=g.clone();
          const tint=new T.Color();
          if(m.instanceColor)m.getColorAt(i,tint);
          if(scans[material]||material==='vineLeaf')tint.multiply(m.material.color);
          tintGeometry(g,tint);
        }
        emit(g,mat,material,m.name);
      }
    }else emit(m.geometry,m.matrixWorld,material,m.name,clip);
  });
}
try{
  emit(terrain,new T.Matrix4(),'earth','Attica terrain',!district);
  if(district){
    emit(buildAtticaBasinGeometry(),new T.Matrix4(),'hillside','Attica basin');
    // The flat Aegean spans the entire view even when the near district is above the shore.
    const water=new T.PlaneGeometry(64000,64000).rotateX(-Math.PI/2);
    emit(water,new T.Matrix4(),'sea','Phaleron');
  }
  if(district||sceneId==='grove'||sceneId==='tripods')await streetVegetation({emit,shots,center,root,temp,terrain,bounds});
  const {archetypes,placements,terraces,stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
  if(sceneId==='melite'){
    const facades=new T.Group();
    offlineMonument(()=>addMeliteFrontages(facades,archetypes,placements));
    collect(facades,districtFinish);
  }
  const pose=q=>new T.Matrix4().makeRotationY(q.rotY).scale(new T.Vector3(q.scaleX,q.scaleY,q.scaleZ))
    .setPosition(q.x,q.y,q.z);
  for(const [i,batch] of placements.entries()){
    const arch=archetypes[i];
    for(const q of batch){
      if(!bounds.containsPoint(new T.Vector3(q.x,q.y,q.z)))continue;
      const transform=pose(q);
      for(const [key,name] of Object.entries({wall:'limewash',roof:'terracottaRoof',wood:'cedar',
        cloth:'linenSack',socle:'limestone',recess:'darkRecess'})){
        if(arch[key])emit(arch[key],transform,name,'Houses · '+key);
      }
    }
  }
  for(const tier of [terraces,...stairTiers]){
    const geometry=tier.geometry();
    for(const q of tier.placements)if(bounds.containsPoint(new T.Vector3(q.x,q.y,q.z)))
      emit(geometry,pose(q),'limestone','Threshold masonry');
  }
  collect(roads,m=>{
    if(/^tripods-(prize|choregic)/.test(m.name)){
      if(/gilding|gilt/.test(m.name))return 'gold';
      if(/bronze|wreath/.test(m.name))return 'bronze';
      return 'marbleTrim';
    }
    if(/tripods-(weathered-curb|loose-curb|stone-gutter)/.test(m.name)||m.material.name==='athens-road-kerb-pbr')return 'limestone';
    if(m.material.name==='athens-road-verge-earth-shoulder')return 'roadShoulder';
    if(/athens-road|athens-beaten-earth/.test(m.material.name))return 'road';
    if(district)return districtFinish(m);
  },true);
  // These two rows live in the Acropolis detail layer even on roads
  // outside the summit. A street-only study used to omit both of them.
  if(!acropolis){
    const close=({x,z})=>shots.some(s=>Math.hypot(x-center.x-s.eye[0],z-center.z-s.eye[2])<42);
    if(upperDedications.some(close)){
      const upper=offlineMonument(buildStreetOfTheTripodsChoregicMonuments);
      collect(upper,m=>{
        if(m.name.endsWith('plaques')){
          tintGeometry(m.geometry,new T.Color(0xd6c8ae));
          return 'pigment';
        }
        if(m.name.endsWith('bronze-tripods'))return 'bronze';
        return m.name.endsWith('-base')?'palePoros':'marbleTrim';
      });
    }
    if(votiveColumns.some(close)){
      const votives=offlineMonument(buildTallVotiveColumns);
      collect(votives,m=>m.name.endsWith('marble-shafts')?'marbleTrim':'bronze');
    }
  }
  const cartFinishes=[
    [/^peripatos:(?:pedestals|shrines)$/,'marbleTrim'],
    [/^peripatos:bronzes$/,'bronze'],
    [/^peripatos:coals$/,'charcoal'],
    [/^(?:peripatos:water-jars|agora:painted-attic-pithoi)\b/,'offering'],
    [/^peripatos:benches$/,'palePoros'],
    [/^(?:peripatos:|dionysos:arbor-)timber\b/,'cedar'],
    [/^(?:peripatos:|dionysos:arbor-)leaves\b/,'vineLeaf'],
    [/^(?:peripatos:|dionysos:arbor-)fruit\b/,'pigment'],
    [/gate-stable-stone/,'palePoros'],
    [/gate-stable-timber/,'cedar'],
    [/gate-stable-roof/,'terracottaRoof'],
    [/gate-stable-water/,'wellWater'],
    [/gate-stable-iron/,'wroughtIron'],
    [/gate-stable-feed/,'pigment'],
    [/street-(?:oven|trough)-stone/,'palePoros'],
    [/street-oven-dome/,'pigment'],
    [/street-bakery-timber/,'cedar'],
    [/street-bakery-bread/,'pigment'],
    [/street-oven-coals/,'charcoal'],
    [/street-trough-water/,'wellWater'],
    [/athens-roadside-shop-baskets/,'hempRope'],
    [/street-basket-crop/,'pigment'],
    [/athens-streetfront-awning-frames/,'cedar'],
    [/athens-streetfront-awning/,'pigment'],
    [/wooden-handbarrows|awning-timber|lamp-bracket/,'cedar'],
    [/handbarrows-iron/,'wroughtIron'],
    [/supply-cart-iron/,'wroughtIron'],
    [/supply-cart-(?:timber|planks)|agora-cart-timber-rests/,'cedar'],
    [/supply-cart-sacks/,'linenSack'],
    [/attic-.*figure-vases/,'atticRedFigure'],
    [/wine-barrels/,'darkTimber'],[/storage-pithoi/,'pigment'],
    [/street-amphorae|cooking-pots|agora-amphorae|broken-amphora/,'terracottaPot'],
    [/wicker-baskets|produce-baskets|clustered-street-straw|hemp-lines/,'hempRope'],
    [/lamp-bronze|braziers/,'bronze'],
    [/marble-street-benches|marble-horoi|herm/i,'marbleTrim'],
    [/tripods-overhead-garland-ropes/,'hempRope'],
    [/tripods-overhead-garland-rings/,'bronze'],
    [/tripods-overhead-banners/,'pigment'],
    [/sunsail|awning-cloth/,'linenSack'],
    [/tripods-delivery/,'pigment'],
    [/produce-mounds-0/,'pigmentRed'],[/produce-mounds-1/,'pigmentOchre'],
    [/laundry-cloth/,'pigment'],
  ];
  collect(props,m=>{
    if(!district&&m.isInstancedMesh&&/^(?:animal-(?:pbr|eye):|polyhaven-(?:wooden-(?:crates|buckets|stools)|diphros-stools|attic-clay-pots|bronze-oinochoai|brass-vases))/.test(m.material.name))
      return scanFinish(m);
    // The roadside herm shafts are an unnamed batch, separate from their heads.
    if(!m.name&&m.material.name==='stone:pentelic')return 'marbleTrim';
    return cartFinishes.find(([re])=>re.test(m.name))?.[1]??(district?districtFinish(m):null);
  },true);
  const solid=new Set(['limestone','palePoros','limewash','marbleTrim','flagstone','cedar','darkTimber',
    'sootTimber','terracottaRoof','terracottaPot','bronze','wroughtIron','vineStem','hempRope','strawDetritus',
    'crimsonCloth','woolThrow','saffronCloth','awningCloth']);
  for(const group of shells)collect(group,m=>{
    if(m.material.name==='marble:doorway-herm')return 'marbleTrim';
    if(m.material.name==='stone:mudbrick')return 'limewash';
    if(solid.has(m.material.name))return m.material.name;
  });
  collect(festival.group,m=>{
    if(district)return m.name.startsWith('Agora:')&&m.geometry.attributes.color?'pigment':null;
    if(!m.name.startsWith('Tripods:'))return;
    if(m.name==='Tripods:street-olive')return 'olive';
    if(m.name==='Tripods:wood')return 'trestle';
    if(m.name==='Tripods:market-garden')return 'garden';
    if(m.name==='Tripods:painted-offerings')return 'offering';
    return m.geometry.attributes.color?'pigment':'cedar';
  });
  if(district){
    collect(monuments,districtFinish,true);
    if(acropolis)collect(acropolis,districtFinish,true);
    if(tombs)collect(tombs,districtFinish,true);
    collect(walls,districtFinish,true);
    if(shore)collect(shore,m=>m.material.name==='ilissos-timber'?'cedar':'pigment');
  }
  const bytes=readFileSync(join(root,'external_assets/market/kid.glb'));
  const file=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const goatGeo=file.scene.getObjectByProperty('isMesh',true).geometry;
  for(const goat of createMarketGoats(goatGeo,floor,ground)){
    if(!bounds.containsPoint(goat.position))continue;
    goat.userData.poseAt(1);
    goat.updateMatrixWorld(true);
    const pose=goat.geometry.clone(),point=new T.Vector3();
    tintGeometry(pose,goat.material.color);
    const vertices=pose.attributes.position;
    for(let i=0;i<vertices.count;i++){
      goat.getVertexPosition(i,point);
      vertices.setXYZ(i,point.x,point.y,point.z);
    }
    pose.morphAttributes={};
    pose.computeBoundingBox();
    pose.computeVertexNormals();
    emit(pose,goat.matrixWorld,'goat',goat.name);
  }
  const jar=new T.Matrix4().makeRotationY(-1.01).setPosition(origin);
  emit(hydriaGeometry(),jar,'hydria','Orpheus Painter');
  const motif=brushwork().image;
  writeFileSync(join(temp,'motif.bin'),motif.data);
  if(sceneId==='garlands'&&(!parts.some(p=>p.label==='Agora:garland-stall')||!parts.some(p=>p.material==='goat')))
    throw Error('Missing Agora stall or goat');
  if(!district&&parts.filter(p=>p.material==='goat').length!==2)throw Error('Expected both street goats');
  if(!district&&!parts.some(p=>p.material==='roadShoulder'&&p.uv))
    throw Error('Missing gravel verge or feathering coordinates');
  const required=['Tripods:street-olive','athens-wooden-handbarrows','athens-handbarrows-iron-strapping','tripods-prize-stone',
    'tripodes:choregic-bronze-tripods','tripodes:choregic-plaques','street-oven-dome','street-oven-coals',
    'street-bakery-timber','street-bakery-bread',
    'tripods-overhead-banners-linen','tripods-overhead-garland-ropes','tripods-overhead-garland-rings',
    'r33:laundry-hemp-lines','r33:laundry-cloth','r39:tripods-alley-sunsail-cloth','r38:tripods-delivery',
    'athens-wicker-baskets-tall','agora:storage-pithoi-sealed','polyhaven-attic-red-figure-vases','polyhaven-terracotta-cooking-pots',
    'Doorway:herm-head','Street:herm-heads','road-street_of_tripods','Tripods:market-garden','Tripods:painted-offerings','Tripods:wood'];
  // Only the northern approach comes within the 42 m detail crop of the
  // parked wagons. The other street views are centred on the handbarrow.
  if(sceneId==='tripods')required.push('athens-supply-cart-timber','athens-supply-cart-iron',
    'athens-supply-cart-planks','athens-supply-cart-sacks','agora-cart-timber-rests');
  if(!district)for(const key of required){
    if(!parts.some(p=>p.label.startsWith(key)))throw Error('Missing street component '+key);
  }
  if(!district)for(const [species,animals] of Object.entries(streetAnimals)){
    const bodies=parts.filter(p=>p.label.split(':')[1]===species&&!p.label.includes(':part'));
    if(bodies.length!==animals.length||bodies.some(p=>!p.uv||!p.paint||!scans[p.material]?.base))
      throw Error('Incomplete street animal '+species);
  }
  if(!district&&!parts.some(p=>p.material==='limewash'&&!p.label))throw Error('Missing shell plaster');
  writeFileSync(join(temp,'street.json'),JSON.stringify({sceneId,shots,parts,scans,temple:sceneId==='parthenon'?templeLighting():null,center:center.toArray(),motif:[motif.width,motif.height]}));
  console.log(parts.length,'parts',parts.reduce((n,p)=>n+p.faces,0),'triangles',shots.length,'shots');
  if(!process.argv.includes('--check')){
    const draft=process.argv.includes('--draft');
    const folder=studyDirectory(join(root,'out/city-loop'),(sceneId==='copyist'?'cart':sceneId)+(draft?'-draft':''));
    const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
    execFileSync(blender,['-b','-t','8','--factory-startup','--disable-autoexec','--python-exit-code','1',
      '--python',join(root,'pipeline/cart_study.py'),'--',temp,folder,...(draft?['--draft']:[])],{stdio:'inherit'});
  }
}finally{rmSync(temp,{recursive:true,force:true})}
