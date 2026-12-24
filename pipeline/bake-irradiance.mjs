// The city, Acropolis and market are nested fields in the same ENU frame.
// Renderable model geometry is used in the detailed fields. The coarse field
// uses the same placements, detailed civic and sanctuary geometry, and
// simplified houses and peripheral monuments.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {MeshBasicMaterial} from 'three/webgpu';
import {BoxGeometry,Matrix4,Vector3,Color} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildSouthCliffGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {MONUMENTS_406BCE as monuments} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {computeAthensSkyState} from '../src/geo/ephemeris.js';
import {buildNorthBlock} from '../src/city/areopagus-block.js';
import {buildQuarters} from '../src/city/agora-quarters.js';
import {buildHillSites} from '../src/city/hill-sites.js';
import {buildIndustrial} from '../src/city/industrial-houses.js';
import {buildZ} from '../src/city/kerameikos-z.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {hephaisteionLevel,buildHephaisteion} from '../src/arch/hephaisteion.js';
import {getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {buildArchaicDionysus} from '../src/arch/dionysos-temple.js';
import {buildDionysosSkene} from '../src/arch/dionysos-skene.js';
import {buildDionysosAuditorium} from '../src/arch/dionysos-auditorium.js';
import {buildPnyx} from '../src/arch/pnyx.js';
import {courtProfiles} from '../src/arch/civic-courts.js';
import {buildMasons} from '../src/world/summit-masons.js';
import {buildCivicHall,buildTwelveGodsAltar,buildIlissosTemple,buildNikeBastion,buildPorosBuilding,buildRoyalStoa,buildZeusStoa,buildPaintedStoa,buildSouthStoa,buildAsclepieion,buildUnfinishedOlympieion,buildCouncilHall,buildAgoraTholos,buildPropylaea,buildErechtheion,buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {maidenGeometry,offlineMonument,visitMonument} from './monument-models.mjs';
import {barrowPose} from '../src/city/barrow.js';
import {buildParthenon,parthenonFloor,approaches,parthenon as p,plan as parthenonPlan,chamberLamps} from '../src/arch/parthenon.js';
import {parthenonCeiling} from '../src/arch/parthenon-ceiling.js';
import {parthenonBands,reliefFigures} from './parthenon-bands.mjs';
import {readCast,castPosition,templeCast} from '../src/arch/parthenon-cast.js';
import {summitPoint} from '../src/world/parthenon-axis.js';
import {readReeds} from '../src/living/reeds.js';
import {buildFestival} from '../src/living/festival.js';
import {encodeRegion} from '../src/core/irradiance-data.js';
import {bridgeProbeGaps,closedRooms,lightClosedRooms,lightSealedGround,lightSolidProbes} from './probe-gaps.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const draft=process.argv.includes('--draft'), spp=draft?8:768, bounces=5;
const dir='out/cinema', store=draft?dir:'src/data/irradiance';
mkdirSync(dir,{recursive:true});mkdirSync(store,{recursive:true});
const tracer=dir+'/baker';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const implementation=Object.fromEntries(['pipeline/radiance/baker.cpp','pipeline/bake-irradiance.mjs',
  'pipeline/probe-gaps.mjs','src/core/irradiance-data.js'].map(file=>[file,hash(readFileSync(file))]));
const checkInputs=process.argv.includes('--check-inputs');
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3','pipeline/radiance/baker.cpp','-o',tracer],{stdio:'inherit'});
const get=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync('.'+url));
  await loadAthensTerrain();
}finally{globalThis.fetch=get}
const {placements,archetypes,siteBases}=buildAthensNeighborhoods({layoutOnly:true});
console.log('House placements',placements.reduce((n,l)=>n+l.length,0));
const ground=(x,z)=>heightAt(...summitPoint(x,z));
const base=Math.max(ground(0,0)+1.55,...[-.5,0,.5].flatMap(x=>[-.5,0,.5].map(z=>ground(x*(p.W+4),z*(p.L+4))+.45)));
const profile=approaches(base,heightAt), temple=monuments.parthenon;
// Use the actual porches and entrances in the tracer. A filled-in bounding
// box shades the whole space below a colonnade or a clerestory.
const civicSites={
  altar_twelve_gods:buildTwelveGodsAltar,
  artemis_agrotera:buildIlissosTemple,
  athena_nike:()=>buildNikeBastion(reliefFigures()),
  hephaisteion:()=>{
    const {enu:[x,z],bearingDeg}=monuments.hephaisteion;
    return buildHephaisteion({figure:getSculptedFigureGeometry}).finalize({
      position:[x,hephaisteionLevel(heightAt),z],rotY:bearingToRotY(bearingDeg),ao:false
    });
  },
  state_prison:buildPorosBuilding,royal_stoa:buildRoyalStoa,stoa_zeus:buildZeusStoa,stoa_poikile:buildPaintedStoa,
  south_stoa_i:buildSouthStoa,asclepieion:buildAsclepieion,tholos:buildAgoraTholos,
  old_bouleuterion_metroon:()=>buildCouncilHall(monuments.old_bouleuterion_metroon),
  new_bouleuterion:()=>buildCouncilHall(monuments.new_bouleuterion)
};
// Leave the open courts open to sky and preserve the stepped foundations.
for(const [id,profile] of Object.entries(courtProfiles))
  civicSites[id]=()=>buildCivicHall({...monuments[id],...profile});
const sun=computeAthensSkyState({localSolarHour:15.25}).sun.dir;
const regions=[
  // centre X, centre Z, width/depth (m), receiving texels, volume resolution and step Y
  ['summit',...temple.enu,108,66,216,132,73,9,45,1.55],
  // From the olive press to the south approach, at 50 cm per texel.
  ['tripods',225,27,72,138,144,276,55,8,105,1.5],
  ['city',-170,-148,2160,1840,270,230,98,5,84,4.4],
];
const selected=process.argv.filter(arg=>arg.startsWith('--region=')).map(arg=>arg.slice(9));
if(selected.some(n=>!regions.some(r=>r[0]===n)))throw Error('Unknown lighting region');
const box=new BoxGeometry();
const earth=[.38,.29,.21],marble=[.71,.64,.52],timber=[.23,.125,.07],gold=[.75,.45,.12],black=[0,0,0];
const vec=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3(),aa=new Vector3(),bb=new Vector3();
const pose=(x,y,z,angle=0,w=1,h=1,d=1)=>new Matrix4().makeRotationY(angle).scale(vec.set(w,h,d)).setPosition(x,y,z);
for(const [id,cx,cz,W,D,w,h,nx,ny,nz,dy] of regions){
  if(selected.length&&!selected.includes(id))continue;
  const city=id==='city', summit=id==='summit', street=id==='tripods';
  const ox=cx-W/2,oz=cz-D/2,dx=W/(nx-1),dz=D/(nz-1);
  const chunks=[];let chunk=new Float32Array(15*16384),n=0,count=0;
  function triangle(A,B,C,color,emission=black){
    if(aa.subVectors(B,A).cross(bb.subVectors(C,A)).lengthSq()<1e-14)return;
    if(n===chunk.length){chunks.push(chunk);chunk=new Float32Array(n);n=0}
    A.toArray(chunk,n);B.toArray(chunk,n+3);C.toArray(chunk,n+6);chunk.set(color,n+9);chunk.set(emission,n+12);n+=15;count++;
  }
  function mesh(g,m,color,emission=black){
    const pos=g.attributes.position, idx=g.index?.array, size=idx?.length??pos.count;
    for(let i=0;i<size;i+=3){
      a.fromBufferAttribute(pos,idx?idx[i]:i).applyMatrix4(m);
      b.fromBufferAttribute(pos,idx?idx[i+1]:i+1).applyMatrix4(m);
      c.fromBufferAttribute(pos,idx?idx[i+2]:i+2).applyMatrix4(m);
      triangle(a,b,c,color,emission);
    }
  }
  const within=(x,z,margin=24)=>Math.abs(x-cx)<=W/2+margin&&Math.abs(z-cz)<=D/2+margin;
  if(city||summit)mesh(buildSouthCliffGeometry(),new Matrix4(),[.397,.341,.275]);
  const step=city?8:1.5, pad=city?40:21;
  for(let x=ox-pad;x<ox+W+pad;x+=step)for(let z=oz-pad;z<oz+D+pad;z+=step){
    const pt=(u,v)=>new Vector3(u,heightAt(u,v)-.055,v);
    const q=pt(x,z),r=pt(x+step,z),s=pt(x+step,z+step),t=pt(x,z+step);
    triangle(q,s,r,earth);triangle(q,t,s,earth);
  }
  // Solid proxies close the courts and erase the light through the Z2
  // entrance. Keep the seven site-specific models in the city bake.
  if(city&&siteBases.length)for(const build of [buildNorthBlock,buildIndustrial,buildZ,buildQuarters,buildHillSites]){
    const block=build(heightAt);
    block.updateMatrixWorld(true);
    block.traverse(child=>{
      if(!child.isMesh||child.material.name.includes('grass'))return;
      const {geometry:g,material:mat}=child;
      const colors=g.attributes.color,reflectance=mat.color.clone();
      if(colors&&mat.vertexColors){
        const average=new Color(0,0,0),sample=new Color();
        for(let i=0;i<colors.count;i++)average.add(sample.fromBufferAttribute(colors,i));
        reflectance.multiply(average.multiplyScalar(1/colors.count));
      }
      mesh(g,child.matrixWorld,reflectance.multiplyScalar(.78).toArray());
    });
  }
  for(const [i,list] of placements.entries()){
    const arch=archetypes[i];
    for(const q of list){
      if(!within(q.x,q.z))continue;
      const m=pose(q.x,q.y,q.z,q.rotY,q.scaleX,q.scaleY,q.scaleZ);
      for(const key of ['wall','roof','socle','wood','cloth']){
        const g=arch[key];if(!g)continue;
        const color=new Color(q[key+'Hex']??0xb8a384).multiplyScalar(.78).toArray();
        if(!city)mesh(g,m,color);
        else if(key==='roof'||key==='wall'){
          if(!g.boundingBox)g.computeBoundingBox();
          const bounds=g.boundingBox,center=bounds.getCenter(new Vector3()),size=bounds.getSize(new Vector3());
          mesh(box,m.clone().multiply(pose(...center.toArray(),0,...size.toArray())),color);
        }
      }
    }
  }
  if(city){
    // Consume the same segmented curtain, tower, court and Long Wall
    // footprints as the walker. Keep the gate openings free of occluders.
    class WallExport extends AthensCollisionWorld{
      addOBB({cx,cz,halfW,halfD,rotY,minY,maxY,tag}){
        if(!within(cx,cz,40))return;
        const top=tag.startsWith('wall:') ? minY+(tag==='wall:long-phaleric'?10:11.2) : maxY;
        mesh(box,pose(cx,(minY+top)/2,cz,rotY,2*halfW,top-minY,2*halfD),earth);
      }
    }
    new WallExport().populateFortificationWalls();
  }
  for(const [key,t] of Object.entries(monuments)){
    if(!t.enu||!within(...t.enu)||(!city&&key==='parthenon'))continue;
    const [x,z]=t.enu, width=t.W||2*t.radius, depth=t.L||t.D||2*t.radius;
    if(key==='dionysus_sanctuary'){
      visitMonument(buildArchaicDionysus(heightAt),(label,g,m)=>{
        const finish=label.split(':').at(-1);
        const colors={bronze:[.13,.086,.046],roof:[.42,.155,.068],limestone:[.58,.53,.42],timber};
        mesh(g,m,colors[finish]??[.55,.438,.322]);
      });
      continue;
    }
    if(key==='pnyx_phase_1'){
      const base=pose(x,heightAt(x,z),z,bearingToRotY(t.bearingDeg));
      const colors={earth,limestone:marble,rock:[.37,.34,.28],clay:[.37,.148,.072],cloth:[.25,.046,.026],linen:[.56,.45,.28]};
      for(const [name,part] of Object.entries(buildPnyx(heightAt).mb)){
        if(!part.empty)mesh(part.geometry(),base,colors[name]??timber);
      }
      continue;
    }
    if(key==='olympieion_unfinished'){
      visitMonument(offlineMonument(buildUnfinishedOlympieion),(label,g,m,finish)=>{
        mesh(g,m,/earth|straw/.test(label+' '+finish)?earth:[.52,.418,.298]);
      });
      continue;
    }
    if(key==='theatre_dionysus'){
      const base=pose(x,heightAt(x,z),z,bearingToRotY(t.bearingDeg));
      for(const [name,part] of Object.entries(buildDionysosAuditorium(heightAt).mb)){
        if(!part.empty)mesh(part.geometry(),base,(name==='orchestra'||name==='earth')?earth:name==='stone'||name==='base'?marble:timber);
      }
      const colors={frame:timber,cedar:timber,plaster:marble,red:[.31,.05,.02],blue:[.04,.08,.14]};
      for(const [name,part] of Object.entries(buildDionysosSkene().mb)){
        if(!part.empty)mesh(part.geometry(),base,colors[name]??earth);
      }
      continue;
    }
    if(key==='propylaea'||key==='erechtheion'){
      const caryatidScan=key==='erechtheion'?await maidenGeometry():null;
      const hall=offlineMonument(caryatidScan?()=>buildErechtheion({caryatidScan}):buildPropylaea);
      visitMonument(hall,(label,g,m,finish,tint)=>{
        const name=label+' '+finish;
        const color=/sacred-olive/.test(name)?[.088,.12,.049]:/bronze/.test(name)?[.13,.086,.046]:
          /cedar|timber/.test(name)?timber:/blue/.test(name)?[.028,.072,.158]:/gold|gilt/.test(name)?gold:marble;
        mesh(g,m,tint==null?color:new Color(tint).toArray());
      });
      continue;
    }
    if(Object.hasOwn(civicSites,key)){
      const hall=offlineMonument(civicSites[key]);
      visitMonument(hall,(label,g,m,finish,tint)=>{
        const name=finish+' '+label;
        if(tint!=null)return mesh(g,m,new Color(tint).toArray());
        if(/altar-ash/.test(label))return mesh(g,m,[.18,.156,.119]);
        if(/gold|gilt/i.test(finish))return mesh(g,m,gold);
        if(/bronze/i.test(finish))return mesh(g,m,[.13,.086,.046]);
        mesh(g,m,/timber|cedar|boards|rafters|doorways/i.test(name)?timber:/terracotta|cinnabar|tile|IlissosTemple:roof/i.test(name)?
          [.42,.155,.068]:/poros|plasterBrick/.test(name)?[.55,.438,.322]:marble);
      });
      continue;
    }
    if(key==='odeion_pericles'){
      visitMonument(offlineMonument(buildOdeionOfPericles),(_,g,m,finish)=>{
        const color=finish==='stone:terracotta'?[.42,.17,.078]:finish==='stone:timber'?timber:
          finish.includes('poros')?earth:marble;
        mesh(g,m,color);
      });
      continue;
    }
    if(!(width>0&&depth>0))continue;
    const H=t.colH||t.H||5;
    mesh(box,pose(x,heightAt(x,z)+H*.5,z,bearingToRotY(t.bearingDeg||0),width*.86,H+2,depth*.86),marble);
  }
  if(city||summit){
    const [stone,supports]=buildMasons(heightAt);
    mesh(stone.geometry,stone.matrix,marble);
    mesh(supports.geometry,supports.matrix,timber);
  }
  if(summit){
    const B=buildParthenon(profile);
    const root=pose(temple.enu[0],base,temple.enu[1],bearingToRotY(temple.bearingDeg));
    for(const [key,mb] of Object.entries(B.mb)){
      if(!mb.empty)mesh(mb.geometry(),root,({gold,bronze:timber,timber,interior:[.53,.46,.37]})[key]||marble);
    }
    for(const part of B.inst.values())for(const m of part.matrices)mesh(part.geometry,root.clone().multiply(m),marble);
    const pigment={madder:[.283,.046,.02],blue:[.021,.073,.162],bronze:[.127,.093,.055],ochre:[.633,.48,.402],gold};
    const figures=reliefFigures();
    parthenonBands(figures).traverse(obj=>{
      if(!obj.isMesh)return;
      const frame=root.clone().multiply(obj.matrixWorld);
      const color=pigment[obj.material.name]??marble;
      if(!obj.isInstancedMesh)return mesh(obj.geometry,frame,color);
      const m=new Matrix4();
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,m);
        mesh(obj.geometry,frame.clone().multiply(m),color);
      }
    });
    // Porch architraves, frieze course and marble ceiling, in their simpler form. Painted mouldings return less.
    parthenonCeiling(parthenonPlan,marble,(at,...forms)=>forms.at(-1)[0]).traverse(obj=>{
      if(obj.isMesh)mesh(obj.geometry,root,obj.name.endsWith(':stone')?marble:[.42,.34,.28]);
    });
    const cast=templeCast(readCast(readFileSync('src/data/parthenon-cast.bin')),figures);
    const matrix=root.clone().multiply(pose(...castPosition)), ivory=[.81,.709,.535];
    const {position,finish}=cast.attributes, stone=[.135,.128,.094];
    const indices=cast.index.array;
    for(let i=0;i<indices.length;i+=3){
      const j=indices[i],k=indices[i+1],l=indices[i+2];
      a.fromBufferAttribute(position,j).applyMatrix4(matrix);
      b.fromBufferAttribute(position,k).applyMatrix4(matrix);
      c.fromBufferAttribute(position,l).applyMatrix4(matrix);
      triangle(a,b,c,finish.getY(j)===0?stone:finish.getX(j)+finish.getX(k)+finish.getX(l)>1.5?ivory:gold);
    }
    for(const pos of chamberLamps)mesh(box,root.clone().multiply(pose(...pos,0,.16,.24,.16)),black,[34,13,3]);
  }
  if(street){
    // Use the same fitted stairs, courtyards, window reveals and eaves as
    // the walk. Moving doors, projected dirt, alpha cards and occupants
    // must never cast permanent shadows into the light field.
    const palette={
      limestone:[.55,.46,.34],marbleTrim:marble,palePoros:[.63,.54,.41],
      limewash:[.73,.65,.52],terracottaRoof:[.42,.17,.078],terracottaPot:[.39,.15,.069],
      bronze:[.24,.15,.057],darkTimber:[.13,.078,.04],cedar:timber,sootTimber:timber,
      awningCloth:[.51,.32,.19],flagstone:[.47,.41,.34],beatenEarthBakery:earth,
      beatenEarthPottery:earth,beatenEarthTavern:earth,wroughtIron:[.075,.068,.06],
    };
    const mats=new Proxy({},{get:(o,name)=>o[name]??=new MeshBasicMaterial({name})});
    for(const spec of HERO_ENTERABLE_BUILDINGS){
      if(!within(spec.x,spec.z,-Math.hypot(spec.w,spec.d)*.5))throw Error('House outside light field '+spec.id);
      const {group}=buildEnterableShell(spec,mats,{geometryOnly:true});
      group.updateMatrixWorld(true);
      for(const child of group.children){
        if(!child.isMesh||child.isInstancedMesh)continue;
        const rgb=palette[child.material.name];
        if(rgb)mesh(child.geometry,child.matrixWorld,rgb);
      }
    }
    const roads=buildAthensRoadsAndWaterworks(null,{tripodsSurfaceOnly:true});
    const support=tripodsGround(roads,buildAtticaCoreGeometry().attributes.position);
    const bed=barrowPose({x:222,z:58,ry:.30},support);
    mesh(box,bed.clone().multiply(pose(0,.65,0,0,.94,.38,1.44)),timber);
    for(const side of [-1,1])
      mesh(box,bed.clone().multiply(pose(.56*side,.37,0,0,.075,.74,.54)),timber);
    const market=buildFestival(heightAt,{addCylinder(){}},readReeds(readFileSync('src/data/market_reeds.bin')),support);
    await market.ready;market.group.updateMatrixWorld(true);
    for(const group of market.group.children.filter(t=>t.name.startsWith('Tripods:')))group.traverse(obj=>{
      if(!obj.isMesh||!obj.visible||obj.material.transparent)return;
      const rgb=obj.material.color?.clone().multiplyScalar(.55).toArray()||timber;
      if(obj.isInstancedMesh)for(let i=0;i<obj.count;i++){
        const m=new Matrix4();obj.getMatrixAt(i,m);mesh(obj.geometry,obj.matrixWorld.clone().multiply(m),rgb);
      }else mesh(obj.geometry,obj.matrixWorld,rgb);
    });
  }
  chunks.push(chunk.subarray(0,n));
  const texels=new Float32Array(w*h*6), elevations=new Float32Array(nx*nz);
  const floor=(x,z)=>summit?parthenonFloor(profile,x,z)??heightAt(x,z):heightAt(x,z);
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    const X=ox+(x+.5)*W/w, Z=oz+(z+.5)*D/h;
    texels.set([X,floor(X,Z)+.049,Z,0,1,0],6*(x+z*w));
  }
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)elevations[x+nx*z]=floor(ox+x*dx,oz+z*dz);
  const input=dir+'/'+id+'.ati',output=dir+'/'+id+'.ato';
  const arrays=[new Uint32Array([0x31495441,count,w,h,nx,ny,nz,2]),
    new Float32Array([ox,.56,oz,dx,dy,dz,...sun,4.1,3.72,3.13,.28,.359,.48,0]),...chunks,texels,elevations];
  // Fingerprint the complete triangle stream, albedos, receiver positions,
  // grid and illumination. This catches a changed scene even with identical counts.
  const bytes=Buffer.concat(arrays.map(v=>Buffer.from(v.buffer,0,v.byteLength)));
  const receipt=store+'/'+id+'.json';
  const provenance={id,spp,bounces,triangles:count,texels:w*h,probes:nx*ny*nz,input:hash(bytes),implementation};
  if(checkInputs){
    const signature={...provenance,asset:hash(readFileSync(store+'/'+id+'.bin'))};
    const {gaps,...recorded}=JSON.parse(readFileSync(receipt,'utf8'));
    if(JSON.stringify(signature)!==JSON.stringify(recorded))
      throw Error('Irradiance data or exporter changed for '+id+'. Rebuild the affected region.');
    console.log('Verified '+id+' '+signature.input);
    continue;
  }
  console.log(id,'input SHA-256',provenance.input);
  writeFileSync(input,bytes);
  console.log(id,count,'triangles',w*h,'texels',elevations.length*ny,'probes');
  execFileSync(tracer,[input,output,String(spp),String(bounces),process.env.ATHENS_THREADS||'8',...city?['--rooms','12']:summit?['--rooms','2']:[]],{stdio:'inherit'});
  const raw=readFileSync(output);
  let gaps;
  if(summit){
    const solid=closedRooms(readFileSync(output+'.rooms'));
    gaps={solidProbes:solid.reduce((n,v)=>n+v,0),
      litSolids:lightSolidProbes(new Float32Array(raw.buffer,raw.byteOffset+96+12*w*h,12*nx*ny*nz),nx,ny,nz,solid)};
    console.log('Probes inside columns and beams, lit from around them',gaps);
  }
  if(city){
    console.log('Lit ground texels sealed inside houses',lightSealedGround(new Float32Array(raw.buffer,raw.byteOffset+96,3*w*h),w,h));
    const coefficients=new Float32Array(raw.buffer,raw.byteOffset+96+12*w*h,12*nx*ny*nz);
    const rooms=closedRooms(readFileSync(output+'.rooms'));
    const grid=[coefficients,elevations,nx,ny,nz,dy,rooms];
    gaps={roomProbes:rooms.reduce((n,v)=>n+v,0),litRooms:lightClosedRooms(...grid),bridgedProbes:bridgeProbeGaps(...grid)};
    console.log('City probes inside closed rooms, and gaps bridged',gaps);
  }
  const asset=encodeRegion(raw,texels,elevations,spp,bounces);
  const path=store+'/'+id+'.bin';writeFileSync(path+'.tmp',asset);renameSync(path+'.tmp',path);
  writeFileSync(receipt+'.tmp',JSON.stringify({...provenance,asset:hash(asset),gaps},null,2)+'\n');
  renameSync(receipt+'.tmp',receipt);
}
