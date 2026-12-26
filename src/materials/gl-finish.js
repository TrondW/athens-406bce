import {steadyImage} from '../core/steady-files.js';
import {at as addressOf} from '../core/address.js';
import {indoorWares} from './indoor-wares.js';
import {layCourses} from './wall-courses.js';
import {finishOf} from './finish.js';
import {roleOf} from '../core/roles.js';
import {leafy,partBefore} from '../game/hero-fade.js';
import {installYear,yearShade} from './year-finish.js';
import {hangFruit,sheds} from '../plants/year.js';
import {streetImpressions} from './street-impressions.js';
// WebGL 2 material bridge. The node graphs remain intact for the WebGPU
// renderer. Use the same meshes, painted colors and precomputed contact
// fields, even after the district builder has merged unlike objects.
import * as T from 'three';
import {getPbrSet} from './pbr_textures.js';
import {probeName} from '../arch/naos-probe.js';
import {floorContact,marketContact} from '../core/gl-room-contact.js';
import {installCitizenFinish} from '../living/gl-citizen-finish.js';
import {installCitizenMotion} from '../living/gl-citizen-motion.js';
import {installFinish,installWindDepth} from './gl-finish-shader.js';
import {chartHouseTimber} from './gl-house-timber.js';
import {brazierFinish,fireReceiver,installBrazier,installCampCoals,installFirelight} from './gl-brazier.js';
import {hearthVolume} from './gl-hearth-volume.js';
import {altarFuel,installAltarCoals} from './gl-altar-coals.js';
import {hearthSmokeFinish,installHearthSmoke} from './gl-hearth-smoke.js';
import {wickFinish,installWickFire} from './gl-wick-fire.js';

// Color plate, repeats/m, contrast, surface height (m), water retention,
// dry color, dry roughness, optional local detail from the shared PBR cache.
const profiles = {
  marble:   ['marble', .39, .86, .00062, .49, 0xded3bd,.45],
  polished: ['marble', .46, .69, .00036, .26, 0xbfb29b,.31],
  pigment:  ['marble', .79, .63, .00061, .39, 0x526b80,.71],
  stone:    ['poros',  .42, .94, .0026,  .73, 0xc1b39c,.80],
  rubble:   ['stone',  .64, .60, .0038,  .83, 0xc1ae90,.86,'old_stone_wall_02'],
  wallStone:['poros',  .44, 1.0, .0027,  .77, 0xbca98b,.86],
  paving:   ['slab',   .53, .94, .0021,  .77, 0xa99981,.68],
  roof:     ['plaster',.77, .36, .0039,  .63, 0xad6240,.78,'clay_roof_tiles_03'],
  plaster:  ['lime',   .53, .93, .0042,  .72, 0xdecfb3,.87],
  earth:    ['earth',  .44, .88, .0038,  .98, 0xb19876,.94],
  road:     ['earth',  .37, .68, .0044,  .93, 0xac9779,.80,'cobblestone_floor_03'],
  street:   ['earth',  .58, .38, .0021,  .80, 0xb19876,.91,'stony_dirt_path'],
  wood:     ['plaster',.96, .41, .0016,  .61, 0x84603f,.74,'rough_wood'],
  bronze:   ['stone',  1.6, .32, .00048, .22, 0x765533,.43],
  gold:     ['marble', 2.4, .19, .00019, .17, 0xdfab53,.34],
  ivory:    ['marble', 2.1, .15, .00014, .12, 0xffffff,.35],
  cloth:    ['plaster',3.2, .36, .00054, .65, 0xd8c7a9,.92],
  pottery:  ['plaster',1.5, .48, .00032, .37, 0xb36542,.58],
};

// Dressed stone and trowelled plaster have plates of their own, drawn by
// pipeline/surface_plates.py. The photographs of rough rock and of straw render
// stay with rubble, clay, cloth and timber, whose drawing was fitted to them,
// and stand in until the new ones have loaded.
const STAND_IN={poros:'stone',slab:'stone',lime:'plaster'};
function dressedPlates(textures,coming){
  if(typeof Image==='undefined'||!textures.stone)return Object.fromEntries(Object.entries(STAND_IN).map(([k,v])=>[k,textures[k]??textures[v]]));
  return Object.fromEntries(Object.entries(STAND_IN).map(([name,first])=>{
    const t=textures[first].clone(),image=new Image();image.crossOrigin='anonymous';
    t.name='Athens · '+name;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
    // If it does not come, the stand-in stays. Its picture may have come after it was copied.
    coming.push(steadyImage(image,addressOf(new URL('../data/finishes/'+name+'.webp',import.meta.url).href)).then(()=>{t.dispose();t.source=new T.Source(image);t.needsUpdate=true},()=>{t.needsUpdate=true}));
    return [name,t];
  }));
}

// Include the ground, scanned shingle and olive wood sampled independently
// of the finish table. Standard furniture uses the same timber and gravel.
export const glSurfaceSets = [...new Set([
  'marble_cliff_01','gravel_floor','bark_brown_02',
  ...Object.values(profiles).map(profile=>profile[7]).filter(Boolean),
])];

const has = (mesh,key,size)=>mesh.geometry?.attributes?.[key]?.itemSize===size;

// The declared kind, unless the builder's own flags or the object say more.
export function classifyFinish(source,mesh={},context='',{kind}=finishOf(source,mesh,context),look=roleOf(mesh).look) {
  if(source.userData?.citizen)return 'citizen';
  if(kind==='plume'||source.isMeshBasicMaterial||kind==='bark')return kind;
  if(source.userData?.olive)return 'olive';
  if(source.userData?.festivalWind&&has(mesh,'uv',2))return 'festival';
  if(source.userData?.groundFlora||kind==='leaf')return 'leaf';
  // On the stall the photograph is the slip mask, and the plant UVs are
  // per-vertex wind phase and travel. Neither applies to generic props.
  if(look==='hydria'&&source.map&&has(mesh,'uv',2))return 'hydria';
  if(look==='garden'&&has(mesh,'uv',2)&&has(mesh,'tissue',1)&&has(mesh,'blade',2))return 'garden';
  if(look==='cuttings'&&has(mesh,'uv',2))return 'cuttings';
  if(look==='goat'&&has(mesh,'coatRoughness',1))return 'goat';
  return kind;
}

// Keep the TSL builder's exact visibility fields and slip motifs. Never
// fetch an atlas twice or change the source texture's UV channel.
function nodeTexture(root,name) {
  if(!root)return null;
  const seen=new Set([root]);
  for(const n of seen){
    if(n.isTextureNode&&n.value&&(!name||n.value.name===name))return n.value;
    if(n.getChildren)for(const child of n.getChildren())seen.add(child);
  }
  return null;
}

function feature(source,mesh,kind,finish,{look,part,cull}) {
  const {variant}=finish;
  if(kind==='plume'||kind==='smoke')return hearthSmokeFinish(source,mesh,variant,look)||(kind==='plume'?'plume':'');
  if(kind==='wick'||kind==='plain'||(kind==='mapped'&&source.emissiveMap)||
     (kind==='basic'&&look==='lampWick')){
    const fire=wickFinish(source,mesh,variant,look);
    if(fire)return fire;
  }
  if(kind==='basic'&&!source.name&&look==='camp'&&source.color.getHex()===0xff5a14)return 'campCoals';
  if(kind==='flame'&&has(mesh,'uv',2)&&has(mesh,'normal',3))return brazierFinish(source,mesh,finish,look);
  if(kind==='marble'&&has(mesh,'frontLight',2)&&look==='prize')return 'prize';
  if(profiles[kind]&&has(mesh,'frontLight',2))return 'facade';
  // The flat fill and the little banks against the drums share the
  // gravel photograph. Their UVs differ where the bank enters the fill.
  if(kind==='mapped'&&variant==='precinctFill')return 'precinctFill';
  if(kind==='plaster'&&variant==='lime'&&mesh.isInstancedMesh&&
    has(mesh,'hew',4)&&has(mesh,'uv1',2)&&part==='wall')return 'houseReturn';
  if(kind==='rubble'&&mesh.isInstancedMesh&&part==='terrace')return 'retaining';
  if(kind==='rubble'&&mesh.isInstancedMesh&&has(mesh,'cheekChart',3))return 'cheek';
  if(kind==='rubble'&&mesh.isInstancedMesh&&has(mesh,'hew',4)&&
    variant==='fieldstone')return 'fieldstone';
  if(kind==='roof'&&mesh.isInstancedMesh&&has(mesh,'clayPanel',3))return 'clayPanel';
  if(profiles[kind]&&mesh.userData?.rainFrame)return 'roomFrame';
  if(profiles[kind]&&has(mesh,'roomRain',2))return 'roomRain';
  if(kind==='goat')return 'goat';
  if(kind==='festival'&&source.userData?.garlandGrain)return 'garlandWood';
  if(mesh.userData?.roomFinish){
    if(kind==='plaster')return 'roomWall';
    if(kind==='paving')return 'roomMosaic';
  }
  if(has(mesh,'wallProfile',4)&&(kind==='wallStone'||kind==='plaster'))return 'fort';
  if(variant==='shoulder')return 'shoulder';
  if(kind==='paving'&&has(mesh,'channel',1))return 'kerb';
  if((kind==='marble'||kind==='stone'||kind==='paving')&&has(mesh,'stepProfile',4))return 'tread';
  if(variant==='festivalCourt')return 'festivalCourt';
  if(kind==='street'&&variant!=='track')return source.transparent?'promenade':'gravel';
  if(kind==='street'){
    if(look==='fieldTrack')return 'fieldTrack';
    if(has(mesh,'marbleFines',1))return 'workshop';
    return has(mesh,'bedrock',2)?'bedrock':'track';
  }
  if(kind==='cloth'&&has(mesh,'selvage',2))return 'potterShade';
  if(kind==='cloth'&&mesh.isInstancedMesh&&has(mesh,'uv',2)&&
    look==='vendorShade')return 'vendorShade';
  if(kind==='wood'&&mesh.isInstancedMesh&&look==='vendorFrame')return 'vendorFrame';
  if(kind==='ivory')return 'finish';
  if(variant==='court')return has(mesh,'slab',3)?'courtCut':'court';
  if(variant==='chamber'&&has(mesh,'aux',4))return 'chamber';
  if(kind==='marble'&&mesh.isInstancedMesh&&has(mesh,'aux',4)&&
    cull==='shaft')return 'shaft';
  if(kind==='leaf'&&variant==='hanging')return 'hangingLeaf';
  if(kind==='leaf'&&source.userData?.groundFlora)
    return mesh.isInstancedMesh&&source.userData.barley?'barley':
      mesh.isInstancedMesh&&source.userData.meadowWind?'stubble':'groundFlora';
  if(kind==='leaf'&&has(mesh,'aCanopy',3))return 'aCanopy';
  if(has(mesh,'transfer',4)){
    if(kind==='garden'&&has(mesh,'dawnShade',4)&&has(mesh,'duskShade',4))
      return has(mesh,'reverseTransfer',4)?'gardenBoth':'gardenSun';
    if(kind==='plain'||kind==='mapped'||kind==='hydria'||kind==='garden')return 'transfer';
  }
  if(!profiles[kind])return '';
  if(kind==='pottery'&&has(mesh,'earth',3)&&has(mesh,'slip',3))return 'slip';
  if(kind==='pottery'&&variant==='storageJar'&&mesh.isInstancedMesh)return 'storageJar';
  if(kind==='pottery'&&variant==='fired'&&!source.vertexColors&&mesh.isInstancedMesh&&
    look==='streetJar')return 'streetJar';
  if(variant==='ashlar')return has(mesh,'archCoord',4)?'ashlar':'course';
  if(!source.vertexColors&&finish.sculpted&&has(mesh,'color',3))
    return 'sculpture';
  if(kind==='stone'&&has(mesh,'bond',4))return has(mesh,'aux',4)?'bondAux':'bond';
  if(kind==='marble'&&has(mesh,'stones',4))return 'stones';
  return has(mesh,'aux',4)?'aux':'';
}

// Only wood that would otherwise be drawn plainly takes the joiner's chart.
const charted=(data,joinery)=>joinery&&(data===''||data==='aux')?data?'joineryAux':'joinery':data;

const sharedProperties=[
  'name','visible','side','shadowSide','flatShading','transparent','opacity',
  'depthWrite','depthFunc','depthTest','colorWrite','alphaHash','alphaTest','alphaToCoverage',
  'polygonOffset','polygonOffsetUnits','polygonOffsetFactor','premultipliedAlpha','forceSinglePass',
  'clipShadows','clipIntersection','clippingPlanes','blending','blendSrc','blendDst','blendEquation',
  'blendSrcAlpha','blendDstAlpha','blendEquationAlpha','fog','toneMapped','dithering','wireframe',
  'map','alphaMap','normalMap','normalMapType','bumpMap','bumpScale','roughnessMap','metalnessMap',
  'aoMap','aoMapIntensity','lightMap','lightMapIntensity','emissiveMap','emissiveIntensity','envMap',
  'envMapIntensity','displacementMap','displacementScale','displacementBias',
];

function makeMaterial(source,kind,painted,instanced,finish) {
  const out=source.isMeshBasicMaterial?new T.MeshBasicMaterial():new T.MeshStandardMaterial();
  for(const prop of sharedProperties)if(prop in out&&source[prop]!==undefined)out[prop]=source[prop];
  for(const prop of ['color','emissive','normalScale','blendColor'])
    if(out[prop]&&source[prop])out[prop].copy(source[prop]);
  out.vertexColors=painted;
  out.userData.glFinish=kind;
  if(source.userData?.finish)out.userData.finish=source.userData.finish;
  if(source.isMeshBasicMaterial)return out;
  const profile=profiles[kind];
  out.metalness=source.metalness || (kind==='gold'?.84:kind==='bronze'?.72:0);
  out.roughness=source.userData?.stoneRough??((source.roughnessNode||source.roughness==null||source.roughness===1)
    ? (profile?.[6]??source.roughness??.85):source.roughness);
  if(kind==='ember'){out.color.setHex(0x1f1916);out.roughness=.92;out.emissive.setRGB(.68,.13,.01);}
  if(!source.map&&out.color.getHex()===0xffffff&&source.isNodeMaterial) {
    if(kind==='bird')out.color.setHex(0x625951);
    if(kind==='leaf'&&!painted&&!instanced)out.color.setHex(0x748048);
    // Parthenon color attributes hold a transfer factor, not the marble color.
    if(profile&&(!instanced||finish.tinted||kind==='rubble'))
      out.color.setHex(source.userData?.stoneTint??finish.color??profile[5]);
    // The court builder supplies relative quarry variation in instanceColor.
    // Start with the same warm linear reflectance as the dressed stone in courtStone.
    if(finish.variant==='court')out.color.setRGB(.395,.34,.264);
  }
  return out;
}

export function createGLFinishes({
  textures={}, wetness={value:0}, origin={value:new T.Vector3()}, clock={value:0},
  night={value:0}, polychromy={value:1}, roomContacts=null,
  pbr=typeof Image==='undefined'?null:getPbrSet, reaches=()=>true,
}={}) {
  const cache=new Map(),windDepth=new Map();
  const coming=[];
  textures={...textures,...dressedPlates(textures,coming)};
  let footfall,field;
  const shared={afWet:wetness, afOrigin:origin, afTime:clock, afNight:night, afPaint:polychromy};
  function convert(source,mesh,context=''){
    if(!source||!mesh?.isMesh||source.isShaderMaterial||source.userData?.glFinish)return source;
    // Both halves of the playing floor use the same packed-earth shader
    // and theatre-local chart, including the 35 mm lip between them.
    const role=roleOf(mesh),finish=finishOf(source,mesh,context),{variant}=finish;
    const orchestra=role.look==='orchestra';
    const kind=orchestra?'street':classifyFinish(source,mesh,context,finish,role.look);
    if(kind==='stone'&&finish.coursed)layCourses(mesh);
    const painted=Boolean(mesh.geometry.attributes.color && (source.vertexColors ||
      kind==='polished'||role.look==='goat'||kind==='olive'));
    const instanced=!!mesh.instanceColor;
    const houseTimber=pbr&&textures.plaster&&kind==='wood'&&variant==='house'&&
      mesh.isInstancedMesh&&(role.part==='wood'||role.part==='shutters')&&chartHouseTimber(mesh.geometry);
    // Doors, beams and furniture built one by one get the same chart: the grain
    // follows each board, and its edges know that they are edges.
    const joinery=!houseTimber&&pbr&&textures.plaster&&kind==='wood'&&!mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&!mesh.isBatchedMesh&&
      !mesh.userData?.cutBoards&&mesh.geometry.attributes.position?.count<9e4&&!mesh.morphTargetInfluences&&chartHouseTimber(mesh.geometry);
    const grill=kind==='ember'&&variant==='altarCoals'&&altarFuel(mesh);
    const data=orchestra?'orchestra':houseTimber?'houseTimber':grill?'altarCoals':charted(feature(source,mesh,kind,finish,role),joinery);
    const receiver=fireReceiver(source,mesh,kind,variant,role.look);
    if(!mesh.customDepthMaterial&&(data==='vendorShade'||data==='potterShade'||['festival','garden','cuttings','olive'].includes(kind))){
      const profile=data==='vendorShade'||data==='potterShade'?data:kind==='cuttings'?'garden':kind;
      // One for single stalls, one for the instanced rows, as with the finishes.
      const slot=data==='potterShade'&&!mesh.isInstancedMesh?profile+'/single':profile;
      if(!windDepth.has(slot)){
        const depth=new T.MeshDepthMaterial();
        installWindDepth(depth,profile,clock);
        windDepth.set(slot,depth);
      }
      mesh.customDepthMaterial=windDepth.get(slot);
    }
    // What stands bare in winter casts a bare shadow.
    const species=source.userData?.species;
    if(species&&!mesh.customDepthMaterial&&sheds(species)&&(source.map||painted))mesh.customDepthMaterial=yearShade(source,species);
    // A board's grain chart is independent of its vertex tint, contact
    // data and exposure to rain. Outdoor decks keep their original aux.
    const cutBoards=data==='houseTimber'||data==='joinery'||data==='joineryAux'||(kind==='wood'&&has(mesh,'uv',2)&&
      (data==='roomFrame'||mesh.userData?.cutBoards===true));
    const wall=variant==='lime'&&has(mesh,'uv1',2);
    const room=data==='roomFrame'?mesh.userData.rainFrame:mesh.userData?.roomFinish;
    // Mounts may reuse an existing material with a newly built floor.
    const floor=mesh.userData?.roomContact?floorContact(roomContacts,mesh):marketContact(roomContacts,mesh);
    const wardrobe=kind==='citizen'?Object.keys(mesh.geometry.attributes).sort().join(','):'';
    // `true` for plants, whose leaves draw in one by one; 'cloth' for a sheet that thins as a whole.
    if(source.userData?.partsBefore===true||kind==='leaf'&&!source.userData?.groundFlora)leafy(mesh);
    const lit=kind==='citizen'||reaches(mesh);
    // three.js looks the program up anew each time a material passes from a
    // single mesh to an instanced one, several times a frame. Each has its own.
    const key=[kind,painted,instanced,!!mesh.isInstancedMesh,data,wall,room,floor?.uuid,wardrobe,cutBoards,receiver,lit].join('/');
    if(!cache.has(source))cache.set(source,Object.assign(new Map(),{example:{mesh,context}}));
    const variants=cache.get(source);
    if(variants.has(key)){
      const cached=variants.get(key);
      if(kind==='citizen')installCitizenMotion(cached,mesh,clock);
      return cached;
    }
    const target=data==='atticWick'?new T.MeshBasicMaterial():makeMaterial(source,kind,painted,instanced,finish);
    target.userData.litRoom=lit;
    // Resolve the exposed verge over the actual lit field. Keep writing
    // the depth of the raised road for contacts, fog and later overlays.
    if(data==='fieldTrack'&&textures.earth){
      target.transparent=true;
      target.depthWrite=true;
    }
    const fire=data==='hearthFire'||data==='potFire'||data==='altarFire';
    if(fire||data==='campCoals'||data.startsWith('hearthSmoke')||
       data==='atticWick'||data==='templeWick'||data==='bronzeWick'||data==='bankedCoals'){
      if(fire)installBrazier(target,clock,origin,field??=hearthVolume(),data);
      else if(data==='campCoals')installCampCoals(target,clock);
      else if(data.startsWith('hearthSmoke'))installHearthSmoke(target,data,shared);
      else installWickFire(target,data,shared);
      variants.set(key,target);
      return target;
    }
    if(kind==='citizen'){
      installCitizenFinish(target,source,mesh,night);
      installCitizenMotion(target,mesh,clock);
      variants.set(key,target);
      return target;
    }
    if(grill){
      installAltarCoals(target,clock,grill);
      variants.set(key,target);
      return target;
    }
    if(kind==='ember'){
      target.onBeforeCompile=shader=>{
        shader.uniforms.afTime=clock;
        shader.uniforms.afOrigin=origin;
        shader.vertexShader=shader.vertexShader
          .replace('#include <common>','#include <common>\nuniform vec3 afOrigin;\nvarying vec3 vCoalPos;')
          .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cWp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncWp=instanceMatrix*cWp;\n#endif\nvCoalPos=(modelMatrix*cWp).xyz+afOrigin;');
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <common>','#include <common>\nuniform float afTime;\nvarying vec3 vCoalPos;\nfloat cHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat cNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(cHash(i),cHash(i+vec3(1,0,0)),f.x),mix(cHash(i+vec3(0,1,0)),cHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(cHash(i+vec3(0,0,1)),cHash(i+vec3(1,0,1)),f.x),mix(cHash(i+vec3(0,1,1)),cHash(i+vec3(1,1,1)),f.x),f.y),f.z);}')
          .replace('#include <color_fragment>','#include <color_fragment>\nfloat cA=cNoise(vCoalPos*14.),cB=cNoise(vCoalPos*31.);float cVal=cA*.6+cB*.4;float cAsh=smoothstep(.58,.86,cB);diffuseColor.rgb=mix(vec3(.028,.023,.020),vec3(.13,.11,.095),cAsh*.75);')
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat cPulse=.5+.5*sin(afTime*2.8+vCoalPos.x*3.7+vCoalPos.z*2.9);float cHot=1.-smoothstep(.26,.54,cVal);float cCore=1.-smoothstep(.16,.36,cVal);totalEmissiveRadiance=mix(vec3(.65,.09,.005),vec3(1.55,.42,.03),cCore)*cHot*(.75+.45*cPulse);');
      };
      target.customProgramCacheKey=()=>'athens-gl-charcoal-ember-v1';
      variants.set(key,target);
      return target;
    }
    if(floor&&target.isMeshStandardMaterial){
      target.aoMap=floor;
      target.aoMapIntensity=.81;
    }
    const profile=profiles[kind];
    const plate=profile&&textures[profile[0]];
    const base=kind==='olive'?pbr?.('bark_brown_02'):data==='garlandWood'?pbr?.('rough_wood'):
      plate&&profile[7]&&pbr?pbr(profile[7]):null;
    if(kind==='olive'&&base?.normalMap){
      target.normalMap=base.normalMap;
      target.normalScale.setScalar(.57);
    }
    const atlas=wall?nodeTexture(source.aoNode,'house-wall-visibility'):
      variant==='court'?nodeTexture(source.aoNode,'Acropolis · monument contact'):
      data==='slip'?nodeTexture(source.colorNode):null;
    const probe=data==='finish'?nodeTexture(source.emissiveNode,probeName):null;
    const surfaceUniforms=kind==='street'&&plate&&data!=='shoulder'
      ? {...shared,afFootfall:{value:textures.footfall??(footfall??=streetImpressions())}}:shared;
    installFinish(target,{kind,data,finish,profile,plate,base,atlas,shared:surfaceUniforms,probe,room,cutBoards});
    if(species||kind==='leaf')installYear(target,species??'none',{painted});
    if(receiver)installFirelight(target,shared,receiver);
    // Vines, crowns and awnings part before the hero and his camera.
    if(target.isMeshStandardMaterial&&(source.userData?.partsBefore||kind==='cloth'||kind==='olive'||kind==='leaf'&&!source.userData?.groundFlora))partBefore(target,kind!=='cloth'&&source.userData?.partsBefore!=='cloth');
    if(source.userData?.indoor)indoorWares(target,source.userData.indoor);
    source.userData?.late?.push(target);
    if(source.userData?.fruit)hangFruit(target,source.userData.fruit);
    variants.set(key,target);
    return target;
  }
  function dispose(){
    field?.dispose();
    field=undefined;
    footfall?.dispose();
    footfall=undefined;
    for(const variants of cache.values())for(const target of variants.values())target.dispose();
    for(const depth of windDepth.values())depth.dispose();
    if(roomContacts)for(const {texture} of roomContacts.values())texture.dispose();
    windDepth.clear();
    cache.clear();
  }
  // For tools/render-roles.js: each source with the first mesh that wore it.
  const sources=()=>[...cache].map(([source,{example}])=>({source,...example}));
  return {convert,sources,dispose,ready:Promise.all(coming)};
}
