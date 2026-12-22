import {layCourses,coursedStone} from './wall-courses.js';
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

// The node graph stores many of its colors in uniforms, leaving the normal
// material.color white. Preserve explicit colors, vertex paint, maps and
// per-instance palettes before falling back to these sRGB pigments.
const stoneColors = {
  pentelic:0xdfd3bc, parian:0xe7decb, polished:0xdfd4bf, weathered:0xcbbba0,
  eleusinian:0x454442, hymettian:0x949a9e, poros:0xcab596, ashlarwall:0xc6b18e,
  mossyashlar:0xb6a484, limestone:0xb09b7c, ruined:0xc0ae94, mossy:0xb0a38c,
  interior:0x968570, terracotta:0xb06a4b, mudbrick:0xd4c3a7, spallingplaster:0xd8cab2,
  plasterbrick:0xdacbb2, terracottafloor:0xb26444, flagstone:0xb4a48c, timber:0x7b5435,
  egyptian_blue:0x1f4e84, cinnabar_red:0x9e3226, ochre_gold:0xd49a38,
};

// Color plate, repeats/m, contrast, surface height (m), water retention,
// dry color, dry roughness, optional local detail from the shared PBR cache.
const profiles = {
  marble:   ['marble', .39, .86, .00062, .49, 0xded3bd,.45],
  polished: ['marble', .46, .69, .00036, .26, 0xbfb29b,.31],
  pigment:  ['marble', .79, .63, .00061, .39, 0x526b80,.71],
  stone:    ['stone',  .42, .89, .0027,  .73, 0xc1b39c,.78],
  rubble:   ['stone',  .64, .60, .0038,  .83, 0xc1ae90,.86,'old_stone_wall_02'],
  wallStone:['stone',  .44, .70, .0031,  .77, 0xbca98b,.86],
  paving:   ['stone',  .53, .94, .0018,  .77, 0xa99981,.68],
  roof:     ['plaster',.77, .36, .0039,  .63, 0xad6240,.78,'clay_roof_tiles_03'],
  plaster:  ['plaster',.53, .93, .0014,  .72, 0xdecfb3,.87],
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

// Include the ground, scanned shingle and olive wood sampled independently
// of the finish table. Standard furniture uses the same timber and gravel.
export const glSurfaceSets = [...new Set([
  'marble_cliff_01','gravel_floor','bark_brown_02',
  ...Object.values(profiles).map(profile=>profile[7]).filter(Boolean),
])];

const has = (mesh,key,size)=>mesh.geometry?.attributes?.[key]?.itemSize===size;

const hangingFoliage=name=>name==='athens-climbing-grapevines-mat'||name==='athens-hedera-ivy';

export function classifyFinish(source,mesh={},context='') {
  if(source.userData?.citizen)return 'citizen';
  const name=(source.name||'').toLowerCase();
  const label=(mesh.name||'').toLowerCase();
  if(name==='athens-aerial-hearth-kiln-smoke-tsl'&&has(mesh,'color',3)&&has(mesh,'uv',2))return 'plume';
  if(source.isMeshBasicMaterial) {
    const key=name||label;
    if(key.includes('warm-recess'))return 'recess';
    if(key.includes('rain-streak'))return 'rain';
    if(key.includes('oil-lamp'))return 'wick';
    if(key.includes('flame'))return 'flame';
    if(key.includes('dust-mote'))return 'dust';
    if(/smoke|incense/.test(key))return 'smoke';
    if(source.opacityNode&&!source.map)return source.polygonOffset?'shadow':'smoke';
    return 'basic';
  }
  if(/-bark-|photogram-bark/.test(name))return 'bark';
  if(source.userData?.olive)return 'olive';
  if(source.userData?.festivalWind&&has(mesh,'uv',2))return 'festival';
  if(source.userData?.groundFlora||hangingFoliage(name))return 'leaf';
  if(/-fol-|foliage|vine-tsl|grape-leaf|hedera|grass|riparian-reeds/.test(name)||has(mesh,'aCanopy',3))return 'leaf';
  // On the stall the photograph is the slip mask, and the plant UVs are
  // per-vertex wind phase and travel. Neither applies to generic props.
  if(label==='orpheus painter:hydria'&&source.map&&has(mesh,'uv',2))return 'hydria';
  if(label==='tripods:market-garden'&&has(mesh,'uv',2)&&has(mesh,'tissue',1)&&has(mesh,'blade',2))return 'garden';
  if(label==='tripods:votive-cuttings'&&has(mesh,'uv',2))return 'cuttings';
  if(label==='market:goat'&&has(mesh,'coatRoughness',1))return 'goat';
  if(source.map)return 'mapped';
  if(name.includes('pallas')&&has(mesh,'finish',2))return 'ivory';
  if(/^poly:|egyptian_blue|cinnabar_red|ochre_gold/.test(name))return 'pigment';
  if(/bronze|patina|forged-iron|athena-promachos-owl/.test(name))return 'bronze';
  if(/gold(?!en-sunlit)|gilt/.test(name))return 'gold';
  if(/rubbed stone|polished/.test(name))return 'polished';
  if(/pentelic|parian|marble|hymettian|eleusinian|weathered|stone:interior/.test(name) &&
      !/timber|flagstone|canvas/.test(name))return 'marble';
  if(/timber|barrel|wicker/.test(name))return 'wood';
  if(name==='themistoclean-gate-ashlar-pbr'||name==='themistoclean-wall-socle-pbr')return 'wallStone';
  if(/pottery|terracottafloor/.test(name)||label==='tripods:painted-offerings')return 'pottery';
  if(/terracotta/.test(name))return 'roof';
  if(/fresco|plaster|mudbrick|limewash/.test(name))return 'plaster';
  if(/fieldstone|wall-socle|mossy|ashlarwall/.test(name))return 'rubble';
  if(/flagstone|paving|kerb|mosaic/.test(name))return 'paving';
  if(name==='v6-sanctuary-dionysus-multi-zone-plaza')return 'street';
  if(name==='athens-agora-beaten-earth-plaza-r36'||name==='athens-beaten-earth-gravel-plaza')return 'street';
  if(name==='athens-road-packed-earth'||name==='athens-road-verge-earth-shoulder')return 'street';
  if(/earth|loam|riverbank|meadow/.test(name))return 'earth';
  if(name.startsWith('athens-road-'))return 'road';
  if(/linen|canopy|textile|canvas|awning|woven|banner|burlap/.test(name))return 'cloth';
  if(/stone:|ashlar|poros|karst|pebble/.test(name))return 'stone';
  if(/embers|glowing-coals/.test(name))return 'ember';
  if(/street-weathering/.test(name))return 'decal';
  if(/soaring-mediterranean-birds/.test(name))return 'bird';
  if(!source.isNodeMaterial)return 'plain';
  // Fallbacks for unnamed monument parts in older batches.
  if(/:gold|:gilt/.test(label))return 'gold';
  if(/:bronze|:patina/.test(label))return 'bronze';
  if(/:timber|wooden/.test(label))return 'wood';
  if(/:marble|:columns|:dressed|:relief-/.test(label))return 'marble';
  if(!name&&!source.vertexColors&&/monuments-zone:/.test(context)&&has(mesh,'aux',4))return 'stone';
  return 'plain';
}

function baseHex(name,kind,fallback) {
  if(name==='themistoclean-gate-ashlar-pbr')return 0xc3b294;
  if(name==='themistoclean-wall-mudbrick-pbr')return 0xb89f7d;
  if(name.startsWith('stone:'))return stoneColors[name.slice(6)]??fallback;
  if(/^(raw-mudbrick|beaten-earth|sooty-limewash):[a-f0-9]{1,6}$/.test(name))
    return parseInt(name.split(':')[1],16);
  if(kind==='pigment'){
    // Start from the same mineral colours as getWeatheredPolychromy.
    // The surface shader adds the chalky wear after conversion.
    switch(name){
      case 'poly:weathered-egyptian-blue':return 0x345573;
      case 'poly:weathered-pediment-blue':return 0x26415c;
      case 'poly:weathered-madder-red':return 0x8b4236;
      case 'poly:weathered-attic-ochre':return 0xb68b4a;
      case 'poly:stoa-egyptian-blue':return 0x162f4e;
      case 'poly:stoa-madder-red':return 0x6a221a;
    }
    // Match whole pigment names. “Weathered” also ends in “red”.
    if(/(?:^|[:_-])(?:cinnabar|madder|red)(?:$|[:_-])/.test(name))return 0x9e4837;
    if(/ochre|gold/.test(name))return 0xb58a46;
    if(/egg-and-dart/.test(name))return 0xba9465;
    if(/anthemion/.test(name))return 0x757d7b;
  }
  if(name.includes('patina'))return 0x556051;
  if(name.includes('iron'))return 0x403935;
  if(name.includes('meadow'))return 0x858050;
  if(/loam|riverbank/.test(name))return 0x68533e;
  if(name.includes('banner'))return 0x395a7e;
  if(name.includes('black'))return 0x443530;
  return fallback;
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

function feature(source,mesh,kind) {
  if(kind==='plume'||kind==='smoke')return hearthSmokeFinish(source,mesh)||(kind==='plume'?'plume':'');
  if(kind==='wick'||kind==='plain'||(kind==='mapped'&&source.emissiveMap)||
     (kind==='basic'&&mesh.name.startsWith('r33:lamp-wick-'))){
    const fire=wickFinish(source,mesh);
    if(fire)return fire;
  }
  if(kind==='basic'&&!source.name&&mesh.isInstancedMesh&&
     mesh.parent?.name==='long-walls-refugee-shelters'&&source.color.getHex()===0xff5a14)return 'campCoals';
  if(kind==='flame'&&has(mesh,'uv',2)&&has(mesh,'normal',3))return brazierFinish(source,mesh);
  if(kind==='marble'&&has(mesh,'frontLight',2)&&/^tripods-prize-(stone|moulding)$/.test(mesh.name))return 'prize';
  if(profiles[kind]&&has(mesh,'frontLight',2))return 'facade';
  // The flat fill and the little banks against the drums share the
  // gravel photograph. Their UVs differ where the bank enters the fill.
  if(kind==='mapped'&&source.name==='olympieion:earth')return 'precinctFill';
  if(kind==='plaster'&&source.name==='athens-lime-plaster-pbr'&&mesh.isInstancedMesh&&
    has(mesh,'hew',4)&&has(mesh,'uv1',2)&&/^neighborhoods:arch\d+-wall:/.test(mesh.name))return 'houseReturn';
  if(kind==='rubble'&&mesh.isInstancedMesh&&/^neighborhoods:stepped-terraces:/.test(mesh.name))return 'retaining';
  if(kind==='rubble'&&mesh.isInstancedMesh&&has(mesh,'cheekChart',3))return 'cheek';
  if(kind==='rubble'&&mesh.isInstancedMesh&&has(mesh,'hew',4)&&
    source.name==='athens-fieldstone-socle-pbr'&&mesh.name.startsWith('neighborhoods:'))return 'fieldstone';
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
  if(source.name==='athens-road-verge-earth-shoulder')return 'shoulder';
  if(kind==='paving'&&has(mesh,'channel',1))return 'kerb';
  if((kind==='marble'||kind==='stone'||kind==='paving')&&has(mesh,'stepProfile',4))return 'tread';
  if(source.name==='v6-sanctuary-dionysus-multi-zone-plaza')return 'festivalCourt';
  if(kind==='street'&&source.name!=='athens-road-packed-earth')return source.transparent?'promenade':'gravel';
  if(kind==='street'){
    if(mesh.name==='road-piraeus_highway'||mesh.name==='road-peiraic_road')return 'fieldTrack';
    if(has(mesh,'marbleFines',1))return 'workshop';
    return has(mesh,'bedrock',2)?'bedrock':'track';
  }
  if(kind==='cloth'&&has(mesh,'selvage',2))return 'potterShade';
  if(kind==='cloth'&&mesh.isInstancedMesh&&has(mesh,'uv',2)&&
    /^athens-streetfront-awnings(?::|$)/.test(mesh.name))return 'vendorShade';
  if(kind==='wood'&&mesh.isInstancedMesh&&/^athens-streetfront-awning-frames(?::|$)/.test(mesh.name))return 'vendorFrame';
  if(kind==='ivory')return 'finish';
  if(source.name==='Acropolis • worn court paving')return has(mesh,'slab',3)?'courtCut':'court';
  if(source.name==='Chambers · rubbed stone'&&has(mesh,'aux',4))return 'chamber';
  if(kind==='marble'&&mesh.isInstancedMesh&&has(mesh,'aux',4)&&
    /^Parthenon:(columns|porchColumns)$/.test(mesh.name))return 'shaft';
  if(kind==='leaf'&&hangingFoliage(source.name))return 'hangingLeaf';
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
  if(kind==='pottery'&&source.name==='pottery:market-pithoi'&&mesh.isInstancedMesh)return 'storageJar';
  if(kind==='pottery'&&source.name==='pottery:fired-clay'&&!source.vertexColors&&mesh.isInstancedMesh&&
    /^(?:athens-terracotta-pithoi|athens-street-amphorae|agora:transport-amphorae)(?::|$)/.test(mesh.name))return 'streetJar';
  if(source.name==='monumental-coursed-ashlar-pbr')return has(mesh,'archCoord',4)?'ashlar':'course';
  if(!source.vertexColors&&/^(sculpt-|athena-promachos-|smk-)/.test(source.name)&&has(mesh,'color',3))
    return 'sculpture';
  if(kind==='stone'&&has(mesh,'bond',4))return has(mesh,'aux',4)?'bondAux':'bond';
  return has(mesh,'aux',4)?'aux':'';
}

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

function makeMaterial(source,kind,painted,instanced) {
  const out=source.isMeshBasicMaterial?new T.MeshBasicMaterial():new T.MeshStandardMaterial();
  for(const prop of sharedProperties)if(prop in out&&source[prop]!==undefined)out[prop]=source[prop];
  for(const prop of ['color','emissive','normalScale','blendColor'])
    if(out[prop]&&source[prop])out[prop].copy(source[prop]);
  out.vertexColors=painted;
  out.userData.glFinish=kind;
  if(source.isMeshBasicMaterial)return out;
  const profile=profiles[kind];
  const name=source.name.toLowerCase();
  out.metalness=source.metalness || (kind==='gold'?.84:kind==='bronze'?.72:0);
  out.roughness=source.userData?.stoneRough??((source.roughnessNode||source.roughness==null||source.roughness===1)
    ? (profile?.[6]??source.roughness??.85):source.roughness);
  if(kind==='ember'){out.color.setHex(0x1f1916);out.roughness=.92;out.emissive.setRGB(.68,.13,.01);}
  if(!source.map&&out.color.getHex()===0xffffff&&source.isNodeMaterial) {
    if(kind==='bird')out.color.setHex(0x625951);
    if(kind==='leaf'&&!painted&&!instanced)out.color.setHex(0x748048);
    // Parthenon color attributes hold a transfer factor, not the marble color.
    if(profile&&(!instanced||/^(stone:|sculpt-|metal:|poly:|attic-karst-scan:)/.test(name)||kind==='rubble'))
      out.color.setHex(source.userData?.stoneTint??baseHex(name,kind,profile[5]));
    // The court builder supplies relative quarry variation in instanceColor.
    // Start with the same warm linear reflectance as the dressed stone in courtStone.
    if(name==='acropolis • worn court paving')out.color.setRGB(.395,.34,.264);
  }
  return out;
}

export function createGLFinishes({
  textures={}, wetness={value:0}, origin={value:new T.Vector3()}, clock={value:0},
  night={value:0}, polychromy={value:1}, roomContacts=null,
  pbr=typeof Image==='undefined'?null:getPbrSet,
}={}) {
  const cache=new Map(),windDepth=new Map();
  let footfall,field;
  const shared={afWet:wetness, afOrigin:origin, afTime:clock, afNight:night, afPaint:polychromy};
  function convert(source,mesh,context=''){
    if(!source||!mesh?.isMesh||source.isShaderMaterial||source.userData?.glFinish)return source;
    // Both halves of the playing floor use the same packed-earth shader
    // and theatre-local chart, including the 35 mm lip between them.
    const orchestra=mesh.name==='theatre:orchestra'||mesh.name==='theatre:skene-earth';
    const kind=orchestra?'street':classifyFinish(source,mesh,context);
    if(kind==='stone'&&coursedStone.test(source.name))layCourses(mesh);
    const painted=Boolean(mesh.geometry.attributes.color && (source.vertexColors ||
      kind==='polished'||mesh.name==='Market:goat'||kind==='olive'));
    const instanced=!!mesh.instanceColor;
    const houseTimber=pbr&&textures.plaster&&kind==='wood'&&source.name==='athens-weathered-timber-pbr'&&
      mesh.isInstancedMesh&&/^neighborhoods:arch\d+-(wood|shutters):/.test(mesh.name)&&chartHouseTimber(mesh.geometry);
    const grill=kind==='ember'&&source.name==='monument:altar-embers-tsl'&&altarFuel(mesh);
    const data=orchestra?'orchestra':houseTimber?'houseTimber':grill?'altarCoals':feature(source,mesh,kind);
    const receiver=fireReceiver(source,mesh,kind);
    if(!mesh.customDepthMaterial&&(data==='vendorShade'||['festival','garden','cuttings','olive'].includes(kind))){
      const profile=data==='vendorShade'?data:kind==='cuttings'?'garden':kind;
      if(!windDepth.has(profile)){
        const depth=new T.MeshDepthMaterial();
        installWindDepth(depth,profile,clock);
        windDepth.set(profile,depth);
      }
      mesh.customDepthMaterial=windDepth.get(profile);
    }
    // A board's grain chart is independent of its vertex tint, contact
    // data and exposure to rain. Outdoor decks keep their original aux.
    const cutBoards=data==='houseTimber'||(kind==='wood'&&has(mesh,'uv',2)&&
      (data==='roomFrame'||mesh.userData?.cutBoards===true));
    const wall=source.name==='athens-lime-plaster-pbr'&&has(mesh,'uv1',2);
    const room=data==='roomFrame'?mesh.userData.rainFrame:mesh.userData?.roomFinish;
    // Mounts may reuse an existing material with a newly built floor.
    const floor=mesh.userData?.roomContact?floorContact(roomContacts,mesh):marketContact(roomContacts,mesh);
    const wardrobe=kind==='citizen'?Object.keys(mesh.geometry.attributes).sort().join(','):'';
    const key=[kind,painted,instanced,data,wall,room,floor?.uuid,wardrobe,cutBoards,receiver].join('/');
    if(!cache.has(source))cache.set(source,new Map());
    const variants=cache.get(source);
    if(variants.has(key)){
      const cached=variants.get(key);
      if(kind==='citizen')installCitizenMotion(cached,mesh,clock);
      return cached;
    }
    const target=data==='atticWick'?new T.MeshBasicMaterial():makeMaterial(source,kind,painted,instanced);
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
      source.name==='Acropolis • worn court paving'?nodeTexture(source.aoNode,'Acropolis · monument contact'):
      data==='slip'?nodeTexture(source.colorNode):null;
    const probe=data==='finish'?nodeTexture(source.emissiveNode,probeName):null;
    const surfaceUniforms=kind==='street'&&plate&&data!=='shoulder'
      ? {...shared,afFootfall:{value:textures.footfall??(footfall??=streetImpressions())}}:shared;
    installFinish(target,{kind,data,profile,plate,base,atlas,shared:surfaceUniforms,probe,room,cutBoards});
    if(receiver)installFirelight(target,shared,receiver);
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
  return {convert,dispose};
}
