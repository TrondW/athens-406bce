// Read-only comparison. Horizontal scene and gazetteer placements are not
// surveyed corners. Y at a model group origin is not an ancient height.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {ATHENS_ORIGIN,wgs84ToENU,enuToWGS84} from '../src/geo/enu.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {registrationReport} from './map-registration.mjs';
import {compareWest} from './western-hills.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const ties=json('data/history/monument-ties.json');
const controls=json('data/history/control-lock.json');
const inputs=[
  'src/geo/enu.js','src/data/monuments_406bce.js','data/history/terrain.json',
  'data/history/monument-ties.json','data/history/control-lock.json',
  'src/world/athens_heightfield.js','src/world/athens_terrain_mesh.js',
  'src/world/athens_monuments.js','src/world/athens_sculptures.js',
  'src/world/ground-dressing.js','src/arch/asclepieion.js',
  'tools/map-registration.mjs','tools/western-hills.mjs'
];
const rad=Math.PI/180;
export function tangentPoint(lat,lon) {
  function xyz(a,b) {
    a*=rad;b*=rad;
    const e2=.0066943799901413165,n=6378137/Math.sqrt(1-e2*Math.sin(a)**2);
    return [n*Math.cos(a)*Math.cos(b),n*Math.cos(a)*Math.sin(b),n*(1-e2)*Math.sin(a)];
  }
  const a=ATHENS_ORIGIN.lat*rad,b=ATHENS_ORIGIN.lon*rad;
  const o=xyz(ATHENS_ORIGIN.lat,ATHENS_ORIGIN.lon);
  const [x,y,z]=xyz(lat,lon).map((v,i)=>v-o[i]);
  return [-x*Math.sin(b)+y*Math.cos(b),
    Math.sin(a)*(x*Math.cos(b)+y*Math.sin(b))-z*Math.cos(a)];
}
const plan=(lat,lon)=>{const [x,,z]=wgs84ToENU(lat,lon);return [x,z]};
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function compare(t) {
  const reference=plan(t.lat,t.lon), tangent=tangentPoint(t.lat,t.lon);
  const back=enuToWGS84(...reference);
  return {reference,tangent,projectionDifferenceM:d(reference,tangent),
    roundTripDeg:Math.max(Math.abs(back.lat-t.lat),Math.abs(back.lon-t.lon))};
}
export function surveyAudit() {
  const map=Object.fromEntries(ties.map(t=>[t.id,t]));
  const monuments=Object.entries(sites).map(([id,s])=>{
    const t=map[id],r=t?compare(t):null;
    return {id,name:s.name,source:s.source,scene:s.enu,bearing:s.bearingDeg,
      tie:t?{url:t.url,lat:t.lat,lon:t.lon,...r,offsetM:d(r.reference,s.enu),
        driftLimitM:t.maxOffsetM,withinDriftLimit:d(r.reference,s.enu)<=t.maxOffsetM}:null};
  });
  const projectedControls=controls.map(c=>({id:c.id,...compare(c)}));
  const fits=registrationReport().map(({title,url,transform,scaleBarMPerPixel,
    scaleDifferencePct,controlRmsM,heldOutRmsM,largestHeldOut,residuals})=>({
    title,url,transform,scaleBarMPerPixel,scaleDifferencePct,controlRmsM,heldOutRmsM,largestHeldOut,residuals}));
  const west=compareWest();
  return {epoch:'Summer 406 BCE',origin:ATHENS_ORIGIN,
    hashes:Object.fromEntries(inputs.map(p=>[p,createHash('sha256').update(read(p)).digest('hex')])),
    monuments,projectedControls,fits,west:{fitRms:west.fitRms,heldOutRms:west.heldOutRms,
      parameters:west.parameters,barMPerPx:west.barMPerPx,checks:west.checks}};
}

const groupNames={
  parthenon:'Parthenon',erechtheion:'Erechtheion',propylaea:'Propylaea',
  athena_nike:'TempleOfAthenaNike',athena_promachos:'AthenaPromachosSculpted',
  great_altar_athena:'GreatAltarOfAthena',theatre_dionysus:'TheatreOfDionysus5thC',
  dionysus_sanctuary:'ArchaicTempleOfDionysus',odeion_pericles:'OdeionOfPericles',
  hephaisteion:'Hephaisteion',tholos:'AgoraTholos',state_prison:'Poros Building (possible State Prison)',
  pnyx_phase_1:'PnyxPhase1',olympieion_unfinished:'UnfinishedOlympieion406BCE',
  apollo_delphinios:'ApolloDelphinios',artemis_agrotera:'IlissosTemple'
};
export async function builtAudit(report) {
  const {Group,TextureLoader,Texture}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {offlineMonument}=await import('../pipeline/monument-models.mjs');
  const {buildAthens406BCEMonuments}=await import('../src/world/athens_monuments.js');
  const {buildColossalAthenaPromachos}=await import('../src/world/athens_sculptures.js');
  const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');
  const {buildAtticaBasinGeometry,buildAtticaCoreGeometry}=await import('../src/world/athens_terrain_mesh.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const original={fetch:globalThis.fetch,load:TextureLoader.prototype.load,gltf:GLTFLoader.prototype.load};
  try {
    globalThis.fetch=async path=>{
      if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Unexpected terrain input '+path);
      return new Response(read(path.slice(1)));
    };
    await loadAthensTerrain();
    TextureLoader.prototype.load=()=>new Texture();
    GLTFLoader.prototype.load=(url,ready)=>ready({scene:new Group()});
    buildAtticaBasinGeometry();
    const core=buildAtticaCoreGeometry(), soil=terrainSurface(core.attributes.position,heightAt);
    const group=offlineMonument(()=>buildAthens406BCEMonuments(null,null,null,soil));
    group.add(offlineMonument(()=>buildColossalAthenaPromachos()));
    for(const row of report.monuments){
      const name=groupNames[row.id]??row.name;
      const matching=group.children.filter(g=>g.name===name);
      if(matching.length!==1)throw Error('Expected exactly one group for '+row.id+' ('+name+'), found '+matching.length);
      const g=matching[0],point=[g.position.x,g.position.z];
      row.built={name,point,y:g.position.y,sceneDeltaM:d(row.scene,point),
        tieDeltaM:row.tie?d(row.tie.reference,point):null,
        groundY:heightAt(...point),triangleY:soil(...point),
        bearingDeg:((180-g.rotation.y/rad)%360+360)%360};
    }
    return report;
  } finally {
    globalThis.fetch=original.fetch;TextureLoader.prototype.load=original.load;GLTFLoader.prototype.load=original.gltf;
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  // Keep transient builder logs separate from the JSON record.
  const print=console.log;console.log=(...s)=>console.error(...s);
  const report=surveyAudit();
  if(process.argv.includes('--built'))await builtAudit(report);
  print(JSON.stringify(report,null,2));
}
