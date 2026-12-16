// The city, Acropolis and market are nested fields in the same ENU frame.
// Renderable model geometry is used in the detailed fields. The coarse field
// uses the same placements with simplified roofs and monument envelopes.
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {MeshBasicMaterial} from 'three/webgpu';
import {BoxGeometry,Matrix4,Vector3,Color} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {MONUMENTS_406BCE as monuments} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {computeAthensSkyState} from '../src/geo/ephemeris.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {zeusSection,zeusRoof,zeusBase} from '../src/arch/zeus-roof.js';
import {southStoaPlan,southStoaBase} from '../src/arch/south-stoa.js';
import {hephaisteionLevel,hephaisteionPlan} from '../src/arch/hephaisteion.js';
import {asclepieionPlan} from '../src/arch/asclepieion.js';
import {ilissosPlan} from '../src/arch/ilissos.js';
import {buildDionysosSkene} from '../src/arch/dionysos-skene.js';
import {buildDionysosAuditorium} from '../src/arch/dionysos-auditorium.js';
import {buildPnyx} from '../src/arch/pnyx.js';
import {buildUnfinishedOlympieion,buildPropylaea,buildErechtheion,buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {maidenGeometry,offlineMonument,visitMonument} from './monument-models.mjs';
import {barrowPose} from '../src/city/barrow.js';
import {buildParthenon,parthenonFloor,approaches,parthenon as p,chamberLamps} from '../src/arch/parthenon.js';
import {parthenonBands,reliefFigures} from './parthenon-bands.mjs';
import {readCast,castPosition,templeCast} from '../src/arch/parthenon-cast.js';
import {summitPoint} from '../src/world/parthenon-axis.js';
import {readReeds} from '../src/living/reeds.js';
import {buildFestival} from '../src/living/festival.js';
import {encodeRegion} from '../src/core/irradiance-data.js';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const draft=process.argv.includes('--draft'), spp=draft?8:768, bounces=5;
const dir='out/cinema', store=draft?dir:'src/data/irradiance';
mkdirSync(dir,{recursive:true});mkdirSync(store,{recursive:true});
const tracer=dir+'/baker';
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3','pipeline/radiance/baker.cpp','-o',tracer],{stdio:'inherit'});
const get=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync('.'+url));
  await loadAthensTerrain();
}finally{globalThis.fetch=get}
const {placements,archetypes}=buildAthensNeighborhoods({layoutOnly:true});
console.log('House placements',placements.reduce((n,l)=>n+l.length,0));
const ground=(x,z)=>heightAt(...summitPoint(x,z));
const base=Math.max(ground(0,0)+1.55,...[-.5,0,.5].flatMap(x=>[-.5,0,.5].map(z=>ground(x*(p.W+4),z*(p.L+4))+.45)));
const profile=approaches(base,heightAt), temple=monuments.parthenon;
const sun=computeAthensSkyState({localSolarHour:15.25}).sun.dir;
const regions=[
  // centre X, centre Z, width/depth (m), receiving texels, volume resolution and step Y
  ['summit',...temple.enu,108,66,216,132,73,9,45,1.55],
  // From the olive press to the south approach, at 50 cm per texel.
  ['tripods',225,27,72,138,144,276,55,8,105,1.5],
  ['city',-70,-140,1960,1760,245,220,90,5,81,4.4],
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
  const step=city?8:1.5, pad=city?40:21;
  for(let x=ox-pad;x<ox+W+pad;x+=step)for(let z=oz-pad;z<oz+D+pad;z+=step){
    const pt=(u,v)=>new Vector3(u,heightAt(u,v)-.055,v);
    const q=pt(x,z),r=pt(x+step,z),s=pt(x+step,z+step),t=pt(x,z+step);
    triangle(q,s,r,earth);triangle(q,t,s,earth);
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
    if(!t.enu||!within(...t.enu)||['dionysus_sanctuary','aiakeion'].includes(key)||(!city&&key==='parthenon'))continue;
    const [x,z]=t.enu, width=t.W||2*t.radius, depth=t.L||t.D||2*t.radius;
    if(key==='pnyx_phase_1'){
      const base=pose(x,heightAt(x,z),z,bearingToRotY(t.bearingDeg));
      const colors={earth,limestone:marble,rock:[.37,.34,.28],clay:[.37,.148,.072]};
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
        if(!part.empty)mesh(part.geometry(),base,name==='earth'?earth:name==='stone'||name==='base'?marble:timber);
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
      visitMonument(hall,(label,g,m,finish)=>{
        const name=label+' '+finish;
        const color=/sacred-olive/.test(name)?[.088,.12,.049]:/bronze/.test(name)?[.13,.086,.046]:
          /cedar|timber/.test(name)?timber:/blue/.test(name)?[.028,.072,.158]:/gold|gilt/.test(name)?gold:marble;
        mesh(g,m,color);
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
    if(key==='stoa_zeus'){
      const p=zeusSection(t),roof=zeusRoof(p);
      const base=pose(x,zeusBase(t,p,heightAt),z,bearingToRotY(t.bearingDeg));
      const solid=(u,v,w,d,h,b=0)=>mesh(box,base.clone().multiply(pose(u,b+h/2,v,0,w,h,d)),marble);
      for(const part of ['stone','timber','pan'])
        mesh(roof[part],base,part==='timber'?timber:part==='pan'?[.42,.17,.078]:marble);
      solid(0,0,p.W,p.D,3.5,p.floor-3.5);
      solid(0,-p.D/2+.32,p.W,.65,p.doric,p.step);
      for(const s of [-1,1]){
        solid(s*(p.W/2-.32),0,.65,p.D,p.doric,p.step);
        solid(s*p.span,(p.D+p.depth)/2,p.width,p.depth,3.5,p.floor-3.5);
        solid(s*(p.W/2-.31),p.D/2+(p.depth-2.90)/2,.62,p.depth-2.20,p.doric,p.step);
      }
      for(const [u,v] of p.order.columns)solid(u,v,.786,.786,p.doric,p.step);
      for(const u of p.order.inner.xs)solid(u,0,.686,.686,p.ionic,p.floor);
      continue;
    }
    if(key==='south_stoa_i'){
      const p=southStoaPlan(t),y=southStoaBase(t,heightAt)+p.floor;
      const base=pose(x,y,z,bearingToRotY(t.bearingDeg));
      const solid=(u,v,w,d,h,b=0)=>mesh(box,base.clone().multiply(pose(u,b+h/2,v,0,w,h,d)),marble);
      for(const w of p.walls)solid(w.x,w.z,w.width,w.depth,p.wallH);
      for(const door of p.doors)solid(door.x,door.z,door.across?door.t:door.span,
        door.across?door.span:door.t,p.wallH-p.doorH,p.doorH);
      for(const [u,v] of p.columns)solid(u,v,p.exterior.diameter,p.exterior.diameter,p.exterior.height);
      for(const u of p.inner.xs)solid(u,p.inner.z,p.inner.diameter,p.inner.diameter,p.inner.height);
      solid(0,0,p.W,p.D,.73,p.wallH);
      solid(0,0,p.W,p.D,3.5,-3.5);
      continue;
    }
    if(key==='asclepieion'){
      const hall=asclepieionPlan(), [sx,sz]=hall.enu;
      const base=pose(sx,t.westPorch.terrace+hall.lift,sz,bearingToRotY(t.bearingDeg));
      const solid=(x,z,w,d,h,y=0)=>mesh(box,base.clone().multiply(pose(x,y+h/2,z,0,w,h,d)),marble);
      for(const w of hall.walls)solid(w.x,w.z,w.width,w.depth,hall.wallH);
      for(const col of hall.columns)solid(col.x,col.z,hall.diameter,hall.diameter,hall.colH);
      for(const ob of [hall.altar,hall.spring,hall.trapeza,...hall.enclosure])solid(ob.x,ob.z,ob.width,ob.depth,ob.height);
      solid(0,0,hall.W,hall.D,.65,hall.wallH);
      continue;
    }
    if(key==='hephaisteion'){
      const p=hephaisteionPlan('open'),base=pose(x,hephaisteionLevel(heightAt),z,bearingToRotY(t.bearingDeg));
      const solid=(x,z,w,d,h,y=0)=>mesh(box,base.clone().multiply(pose(x,y+h/2,z,0,w,h,d)),marble);
      solid(0,0,p.W,p.L,1.08,-1.08);
      solid(0,0,p.W,p.L,2.35,p.colH);
      for(const wall of p.walls)solid(wall.x,wall.z,wall.width,wall.depth,p.colH);
      for(const [u,v] of p.positions)solid(u,v,p.D,p.D,p.colH);
      for(const u of p.pxs)for(const v of [p.zPorchF,p.zPorchB])solid(u,v,p.pD,p.pD,p.colH);
      solid(0,p.dais.z,p.dais.width,p.dais.depth,p.dais.height,p.floorY);
      continue;
    }
    if(key==='artemis_agrotera'){
      const p=ilissosPlan(t),base=pose(x,heightAt(x,z)+1,z,bearingToRotY(t.bearingDeg));
      const solid=(x,z,w,d,h,y=0)=>mesh(box,base.clone().multiply(pose(x,y+h/2,z,0,w,h,d)),marble);
      solid(0,(p.z0+p.z1)/2,p.cw,p.z1-p.z0,t.colH);
      solid(0,0,t.W,t.L,t.entablature,t.colH);
      for(const side of [-1,1]){
        solid(side*(p.cw-p.t)/2,p.z1+p.frontAntae/2,p.t,p.frontAntae,t.colH);
        for(const u of p.xs)solid(u,p.zP*side,t.D,t.D,t.colH);
      }
      continue;
    }
    const H=t.colH||t.H||5;
    mesh(box,pose(x,heightAt(x,z)+H*.5,z,bearingToRotY(t.bearingDeg||0),width*.86,H+2,depth*.86),marble);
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
  writeFileSync(input,Buffer.concat(arrays.map(v=>Buffer.from(v.buffer,0,v.byteLength))));
  console.log(id,count,'triangles',w*h,'texels',elevations.length*ny,'probes');
  execFileSync(tracer,[input,output,String(spp),String(bounces),process.env.ATHENS_THREADS||'8'],{stdio:'inherit'});
  const asset=encodeRegion(readFileSync(output),texels,elevations,spp,bounces);
  const path=store+'/'+id+'.bin';writeFileSync(path+'.tmp',asset);renameSync(path+'.tmp',path);
}
