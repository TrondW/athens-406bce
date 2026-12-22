// Indirect light for the Agora and Kolonos Agoraios at 2 m between probes and
// 1 m on the ground. The city field that covers the rest has 22 m and 8 m.
// Uses the same tracer, sun, sky and reflectances as bake-irradiance.mjs. It is
// a separate exporter so the receipts of the older fields stay valid.
//
//   node pipeline/bake-agora-light.mjs [--draft] [--check-inputs]
//
// Tree crowns, market stalls and people are not in the bake.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Color,Matrix4,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {MONUMENTS_406BCE as monuments} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {computeAthensSkyState} from '../src/geo/ephemeris.js';
import {buildNorthBlock} from '../src/city/areopagus-block.js';
import {buildQuarters} from '../src/city/agora-quarters.js';
import {buildTriangle} from '../src/city/agora-triangle.js';
import {buildSimon} from '../src/city/agora-simon.js';
import {buildHillSites} from '../src/city/hill-sites.js';
import {buildIndustrial} from '../src/city/industrial-houses.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {hephaisteionLevel,buildHephaisteion} from '../src/arch/hephaisteion.js';
import {getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {courtProfiles} from '../src/arch/civic-courts.js';
import {buildCivicHall,buildTwelveGodsAltar,buildPorosBuilding,buildRoyalStoa,buildZeusStoa,buildPaintedStoa,
  buildSouthStoa,buildCouncilHall,buildAgoraTholos} from '../src/world/athens_monuments.js';
import {offlineMonument,visitMonument} from './monument-models.mjs';
import {encodeRegion} from '../src/core/irradiance-data.js';
import {bridgeProbeGaps} from './probe-gaps.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const draft=process.argv.includes('--draft'),spp=draft?16:768,bounces=5;
const id='agora-bounce',dir='out/cinema',store=draft?dir:'src/data/irradiance';
mkdirSync(dir,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const implementation=Object.fromEntries(['pipeline/radiance/baker.cpp','pipeline/bake-agora-light.mjs',
  'pipeline/probe-gaps.mjs','src/core/irradiance-data.js'].map(file=>[file,hash(readFileSync(file))]));

const get=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync('.'+url));
  await loadAthensTerrain();
}finally{globalThis.fetch=get}

// Metres east and south. West of the Hephaisteion to the Panathenaic Way,
// and from north of the Painted Stoa to the south edge of the square.
const [ox,oz,W,D]=[-496,-570,220,280];
const [w,h,nx,ny,nz,dy]=[220,280,111,9,141,1.8];
const dx=W/(nx-1),dz=D/(nz-1),margin=45;
const within=(x,z,m=margin)=>x>=ox-m&&x<=ox+W+m&&z>=oz-m&&z<=oz+D+m;

const earth=[.38,.29,.21],marble=[.71,.64,.52],timber=[.23,.125,.07],gold=[.75,.45,.12];
const chunks=[];let chunk=new Float32Array(15*16384),n=0,count=0;
const a=new Vector3(),b=new Vector3(),c=new Vector3(),e1=new Vector3(),e2=new Vector3();
function triangle(A,B,C,color){
  if(![A,B,C].some(p=>within(p.x,p.z)))return;
  if(e1.subVectors(B,A).cross(e2.subVectors(C,A)).lengthSq()<1e-14)return;
  if(n===chunk.length){chunks.push(chunk);chunk=new Float32Array(n);n=0}
  A.toArray(chunk,n);B.toArray(chunk,n+3);C.toArray(chunk,n+6);chunk.set(color,n+9);n+=15;count++;
}
function mesh(g,m,color){
  const p=g.attributes.position,index=g.index?.array,size=index?.length??p.count;
  for(let i=0;i<size;i+=3){
    a.fromBufferAttribute(p,index?index[i]:i).applyMatrix4(m);
    b.fromBufferAttribute(p,index?index[i+1]:i+1).applyMatrix4(m);
    c.fromBufferAttribute(p,index?index[i+2]:i+2).applyMatrix4(m);
    triangle(a,b,c,color);
  }
}

// Ground.
const step=1.5,pt=(x,z)=>new Vector3(x,heightAt(x,z)-.055,z);
for(let x=ox-margin;x<ox+W+margin;x+=step)for(let z=oz-margin;z<oz+D+margin;z+=step){
  const q=pt(x,z),r=pt(x+step,z),s=pt(x+step,z+step),t=pt(x,z+step);
  triangle(q,s,r,earth);triangle(q,t,s,earth);
}
// Houses with their real walls, eaves and awnings.
const {placements,archetypes}=buildAthensNeighborhoods({layoutOnly:true});
for(const [i,list] of placements.entries())for(const q of list){
  if(!within(q.x,q.z))continue;
  const m=new Matrix4().makeRotationY(q.rotY).scale(e1.set(q.scaleX,q.scaleY,q.scaleZ)).setPosition(q.x,q.y,q.z);
  for(const key of ['wall','roof','socle','wood','cloth']){
    const g=archetypes[i][key];
    if(g)mesh(g,m,new Color(q[key+'Hex']??0xb8a384).multiplyScalar(.78).toArray());
  }
}
// Excavated houses and workshops around the square.
for(const build of [buildNorthBlock,buildIndustrial,buildQuarters,buildTriangle,buildSimon,buildHillSites]){
  const block=build(heightAt);
  block.updateMatrixWorld(true);
  block.traverse(child=>{
    if(!child.isMesh||child.material.name.includes('grass'))return;
    const {geometry:g,material:mat}=child,colors=g.attributes.color,tint=mat.color.clone();
    if(colors&&mat.vertexColors){
      const mean=new Color(0,0,0),sample=new Color();
      for(let i=0;i<colors.count;i++)mean.add(sample.fromBufferAttribute(colors,i));
      tint.multiply(mean.multiplyScalar(1/colors.count));
    }
    mesh(g,child.matrixWorld,tint.multiplyScalar(.78).toArray());
  });
}
// Public buildings, with open colonnades and doorways.
const sites={
  altar_twelve_gods:buildTwelveGodsAltar,royal_stoa:buildRoyalStoa,stoa_zeus:buildZeusStoa,
  stoa_poikile:buildPaintedStoa,south_stoa_i:buildSouthStoa,tholos:buildAgoraTholos,state_prison:buildPorosBuilding,
  old_bouleuterion_metroon:()=>buildCouncilHall(monuments.old_bouleuterion_metroon),
  new_bouleuterion:()=>buildCouncilHall(monuments.new_bouleuterion),
  hephaisteion:()=>{
    const {enu:[x,z],bearingDeg}=monuments.hephaisteion;
    return buildHephaisteion({figure:getSculptedFigureGeometry}).finalize({
      position:[x,hephaisteionLevel(heightAt),z],rotY:bearingToRotY(bearingDeg),ao:false});
  },
};
for(const [key,profile] of Object.entries(courtProfiles))sites[key]=()=>buildCivicHall({...monuments[key],...profile});
const included=[];
for(const [key,build] of Object.entries(sites)){
  if(!monuments[key]?.enu||!within(...monuments[key].enu))continue;
  included.push(key);
  visitMonument(offlineMonument(build),(label,g,m,finish,tint)=>{
    const name=finish+' '+label;
    mesh(g,m,tint!=null?new Color(tint).toArray():/altar-ash/.test(label)?[.18,.156,.119]:
      /gold|gilt/i.test(finish)?gold:/bronze/i.test(finish)?[.13,.086,.046]:
      /timber|cedar|boards|rafters|doorways/i.test(name)?timber:
      /terracotta|cinnabar|tile/i.test(name)?[.42,.155,.068]:/poros|plasterBrick/.test(name)?[.55,.438,.322]:marble);
  });
}
chunks.push(chunk.subarray(0,n));
console.log('Buildings',included.join(', '));

// Probes buried in masonry or under a terrace receive nothing at all. Give
// them the mean of their lit neighbours, up to three cells deep, so that
// filtering near a wall or a floor does not pull in black. Enclosed rooms
// keep their own low light because they are not exactly zero.
function fillBuried(rgb){
  const lit=new Uint8Array(nx*ny*nz);
  for(let i=0;i<lit.length;i++)lit[i]=rgb[12*i]+rgb[12*i+1]+rgb[12*i+2]>1e-4?1:0;
  let filled=0;
  for(let round=0;round<3;round++){
    const ready=lit.slice(),sum=new Float64Array(12);
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const here=x+nx*(y+ny*z);
      if(ready[here])continue;
      sum.fill(0);let count=0;
      for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
        const u=x+i,v=y+j,t=z+k;
        if(u<0||v<0||t<0||u>=nx||v>=ny||t>=nz)continue;
        const at=u+nx*(v+ny*t);
        if(!ready[at])continue;
        const weight=1/(i*i+j*j+k*k);
        for(let c=0;c<12;c++)sum[c]+=weight*rgb[12*at+c];
        count+=weight;
      }
      if(!count)continue;
      for(let c=0;c<12;c++)rgb[12*here+c]=sum[c]/count;
      lit[here]=1;filled++;
    }
  }
  return filled;
}

const texels=new Float32Array(w*h*6),elevations=new Float32Array(nx*nz);
for(let z=0;z<h;z++)for(let x=0;x<w;x++){
  const X=ox+(x+.5)*W/w,Z=oz+(z+.5)*D/h;
  texels.set([X,heightAt(X,Z)+.049,Z,0,1,0],6*(x+z*w));
}
for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)elevations[x+nx*z]=heightAt(ox+x*dx,oz+z*dz);
const sun=computeAthensSkyState({localSolarHour:15.25}).sun.dir;
const bytes=Buffer.concat([new Uint32Array([0x31495441,count,w,h,nx,ny,nz,2]),
  new Float32Array([ox,.56,oz,dx,dy,dz,...sun,4.1,3.72,3.13,.28,.359,.48,0]),...chunks,texels,elevations]
  .map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)));
const receipt=store+'/'+id+'.json',path=store+'/'+id+'.bin';
const provenance={id,spp,bounces,triangles:count,texels:w*h,probes:nx*ny*nz,input:hash(bytes),implementation};
if(process.argv.includes('--check-inputs')){
  const now={...provenance,asset:hash(readFileSync(path))};
  if(JSON.stringify(now)!==JSON.stringify(JSON.parse(readFileSync(receipt,'utf8'))))
    throw Error('Agora light data or exporter changed. Run node pipeline/bake-agora-light.mjs.');
  console.log('Verified '+id+' '+now.input);
}else{
  const tracer=dir+'/agora-baker',input=dir+'/'+id+'.ati',output=dir+'/'+id+'.ato';
  execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3','pipeline/radiance/baker.cpp','-o',tracer],{stdio:'inherit'});
  writeFileSync(input,bytes);
  console.log(count,'triangles',w*h,'texels',nx*ny*nz,'probes');
  execFileSync(tracer,[input,output,String(spp),String(bounces),process.env.ATHENS_THREADS||'8'],{stdio:'inherit'});
  const raw=readFileSync(output);
  const coefficients=new Float32Array(raw.buffer,raw.byteOffset+96+12*w*h,12*nx*ny*nz);
  console.log('Bridged isolated unlit probes',bridgeProbeGaps(coefficients,elevations,nx,ny,nz,dy));
  console.log('Filled buried probes',fillBuried(coefficients));
  const asset=encodeRegion(raw,texels,elevations,spp,bounces);
  writeFileSync(path+'.tmp',asset);renameSync(path+'.tmp',path);
  writeFileSync(receipt+'.tmp',JSON.stringify({...provenance,asset:hash(asset)},null,2)+'\n');
  renameSync(receipt+'.tmp',receipt);
}
