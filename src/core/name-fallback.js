// FALLBACK. Judges an object or a material by its name, because its maker has
// not said what it is. Nothing may be added here: declare the role
// (src/core/roles.js) or the finish (src/materials/finish.js) where the thing
// is made, then delete the pattern that used to catch it. The test
// render-roles.test.mjs lets this file and its catch only shrink.

const stockade=/^(?:athens-streetfront-awning|athens-wooden-handbarrows|athens-handbarrows-iron-strapping|athens-supply-cart-|agora-cart-timber-rests)/;
const furniture=/^(?:athens-wicker-baskets-|polyhaven-(?:wooden-(?:tables|crates|stools|buckets)|diphros-stools|attic-(?:clay-pots|(?:red|black)-figure-vases)|terracotta-cooking-pots)|agora:(?:storage-pithoi-|timber-drying-racks)|r46:district-(?:stall-frames|stone-troughs|produce-baskets|roadside-herms)|r38:(?:market-produce-baskets|tripods-burlap-sacks|dyed-cloth-bolts-))/;
const standing=/^(?:neighborhoods:arch\d+-(?:roof|wall|wood|socle):|attica-.*-(?:bark|foliage)-|neighborhoods:(?:kerameikos-[^:]+|entry-stairs-(?:contour|\d+step)):|(?:Hephaisteion|TempleOfAthenaNike|IlissosTemple):columns$|propylaea:ionic-aisles$|[^:]+:(?:exterior|interior)-columns$|votive-columns:gilded-tripods|tripodes:choregic-bronze-tripods|agora-black-glazed-skyphoi|acropolis:photogrammetry-|(?:propylaea:outer-order|erechtheion:west-ionic-columns|Asclepieion:ionic|acropolis:honorific-ionic-cols|acropolis-ded:bronze-delphic-tripods|ApolloDelphinios:(?:columns|porchColumns)|civic:washing-basins(?::c\d+_\d+)?)$)/;
const placed=/^(?:Street:corner-herms|propylaea:wing-porticoes|acropolis:(?:honorific-(?:doric-cols|pedestals)|gilt-urns|marble-kraters|urn-pedestals|votive-(?:round-drums|basin-bronze|basin-patina)|statue-\w+\|\w+)|acropolis-ded:(?:offering-table-vessels|decree-stelae|stepped-base-offerings))$/;
const still=/^animals:(?:dog_standing|dog_resting|cat_resting|chicken_stand|chicken_peck|pigeon_pecking|pigeon_perched|donkey_standing|donkey_laden|horse_standing|goat_standing|goat_grazing|sheep_grazing|sheep_alert|ox_draft)(?::part\d+)?(?::c\d+_\d+)?$/;
const always=/^(?:tripods-(?:prize-|choregic-|bronze-brazier|marble-street-benches|overhead-)|athens-street-amphorae|r38:street-agora-amphorae|r46:district-(?:racked-)?amphora|athens-decree-stelai|acropolis:(?:votive-|honorific-|statue-)|acropolis-ded:(?:stepped-base-offerings|offering-table-vessels))/;
const unmirrored=/^neighborhoods:terrace-margins:|^civic-|^attica-(?:hero-3d-grass|wildflower|lavender|fern|grass-cards|maquis-cards)|^r47-citywide-dry-straw|^demosion_sema-verge-oats|^athens-loose-pebbles/;
const distant={'Parthenon:columns':'parthenon','Hephaisteion:columns':'hephaisteion','Stoa of Zeus Eleutherios (Socrates Haunt):exterior-columns':'zeus',
  'acropolis:photogrammetry-coast_land_rocks_02-talus':'talus'};
const looks={
  'tripods-prize-stone':'prize','tripods-prize-moulding':'prize','road-piraeus_highway':'fieldTrack','road-peiraic_road':'fieldTrack',
  'theatre:orchestra':'orchestra','theatre:skene-earth':'orchestra','Market:goat':'goat','Orpheus Painter:hydria':'hydria',
  'Tripods:market-garden':'garden','Tripods:votive-cuttings':'cuttings',  'stone-street:bed':'bed','stone-street:squares':'squares','GreatAltar:flames':'greatFire','Hephaisteion:altar-flame':'altarFire',
  'GreatAltar:smoke':'greatSmoke','Parthenon:wick':'templeWick',
};

export function roleFromName(mesh){
  const name=mesh.name||'',parent=mesh.parent?.name||'',r={};
  let m;
  // The ground.
  if(m=/^terrain-(core|macro)-/.exec(name)){
    r.ground=m[1];
    if(/^terrain-(?:core-2400m|macro-30km)-\d+$/.test(name))r.runs='terrain';
  }else if(name==='acropolis-south-cliff-terraced-sculpt'||name==='acropolis:rock-cut-way'||name==='kerameikos-outer-meadow-patch'||
    name.startsWith('acropolis-rim-cliff-')||name.startsWith('acropolis-rim-blocks-'))r.ground='outcrop';
  else if(name==='pnyx:earth')r.ground='terrace';
  if(!mesh.isInstancedMesh&&(parent==='agora-perimeter-paving'||name==='agora-limestone-paths-and-runnels'||
    name==='road-panathenaic_way'||parent==='road-panathenaic_way'||parent==='athens-road-moss-verges'))r.contact='agora';

  // Houses.
  if(m=/^neighborhoods:arch\d+-(roof|wall|wood|shutters|socle):/.exec(name))r.part=m[1];
  else if(name.startsWith('neighborhoods:stepped-terraces:'))r.part='terrace';
  else if(name.includes('-socle:'))r.part='socle';

  // Living things.
  if(name.startsWith('animals:'))r.moves='animal';
  else if(name.startsWith('athens-fauna:reactive-pigeons-'))r.moves='doves';
  else if(parent.startsWith('athens-traffic:ox-cart-'))r.moves='cart';

  // Shadow.
  const street=stockade.test(name)||furniture.test(name);
  if(r.part==='roof'||r.part==='wall'||always.test(name))r.shadow='always';
  else if(street)r.shadow='street';

  // Copies.
  if(mesh.isInstancedMesh){
    if(placed.test(name)||still.test(name))r.cull='placed';
    else if(/^athens-streetfront-awning-stock-(?:potter|produce|baker)(?::c\d+_\d+)?$/.test(name))r.cull='stock';
    else if(/^athens-streetfront-awning(?:-frames|s)(?::c\d+_\d+)?$/.test(name))r.cull='counter';
    else if(/^(?:athens-roadside-shop-baskets(?::c\d+_\d+)?|street-edge-(?:stone-01|limestone-boulder|sand-rocks-01|coast-rocks-01):t\d+_\d+)$/.test(name))r.cull='roadside';
    else if(/^acropolis:brazier-(?:pads|piers|tripods|bowls|coals)(?:-theatre)?$/.test(name))r.cull='brazier';
    else if(/^Parthenon:(?:eastLower|eastUpper|westIonic)$/.test(name))r.cull='chamber';
    else if(/^Parthenon:(?:columns|porchColumns)$/.test(name))r.cull='shaft';
    else if(street||/^polyhaven-(?:bronze-oinochoai|brass-vases-)/.test(name))r.cull='furniture';
    else if(/^acropolis:(?:panathenaic-flagstones|flagstones-(?:left|right))$/.test(name))r.cull='paving';
    else if(standing.test(name))r.cull='standing';
    if(distant[name])r.distant=distant[name];
  }else{
    // Long single meshes.
    if(/^neighborhoods:recess-merged:q\d_\d$/.test(name))r.runs='recess';
    else if(!name&&parent==='athens-road-moss-verges'){r.runs='verge';r.sparse=true}
    else if(/^Tripods:(?:painted-offerings|offerings|fruit-vendor)$/.test(name))r.runs='fittings';
    else if(name.startsWith('enterable-shell-precinct:'))r.runs='precinct';
    else if(/^(?:Parthenon:(?:tiles|gold|roof)|monuments-zone:[\w-]+:slab-m\d+|athens-steep-road-stairs-mesh|peripatos-(?:analemmata-walls|stone-stair-flights))$/.test(name))r.runs='strip';
    if(/^(?:Parthenon:(?:dressed|gold|roof)|monuments-zone:acropolis-[\w-]+:(?:slab-)?m\d+)$/.test(name))r.sparse=true;
    if(/^monuments-zone:acropolis-[\w-]+:m\d+$/.test(name))r.sector=55;
    else if(/^monuments-zone:theatre-south-slope:m\d+$/.test(name))r.sector=64;
    else if(name==='Parthenon:dressed')r.sector=20;
    else if(/^themistoclean-city-wall:batched-/.test(name))r.sector=320;
    else if(/^long-wall-(?:north|south|phaleric):batched-/.test(name))r.sector=840;
    else if(/^tripods-choregic-(?:bronze|gilt|marble|trim)$/.test(name))r.sector=50;
    else if(!name&&/^athens-(?:stone-road-curbs|stream-embankments)$/.test(parent))r.sector=384;
    if(name==='Parthenon:dressed'||name==='Parthenon:roof')r.occluder='temple';
    else if(name==='Parthenon:timber')r.occluder='solid';
    else if(name==='themistoclean-city-wall:batched-shadow'&&mesh.material?.name?.includes('wall-mudbrick'))r.occluder='cityWall';
    if(/^(?:Agora:garland-stall|Tripods:(?:market-garden|votive-cuttings))$/.test(name))r.thin=125;
    else if(name==='Tripods:reeds')r.thin=250;
  }

  // Water, and what is left out of its mirror. Whole groups are named here too.
  if(name==='Parthenon:still-water')r.water='basin';
  else if(name==='saronic-gulf-sea')r.water='sea';
  else if(name==='agora-great-drain')r.water='drain';
  else if(/^stream-(?:eridanos(?:-east|-west)?|ilissos)$/.test(name))r.water='river';
  if(unmirrored.test(name))r.mirrored=false;

  // Finishes that belong to one object.
  if(looks[name])r.look=looks[name];
  else if(/^(?:athens-terracotta-pithoi|athens-street-amphorae|agora:transport-amphorae)(?::|$)/.test(name))r.look='streetJar';
  else if(/^athens-streetfront-awnings(?::|$)/.test(name))r.look='vendorShade';
  else if(/^athens-streetfront-awning-frames(?::|$)/.test(name))r.look='vendorFrame';
  else if(/^acropolis:brazier-(?:tripods|bowls)(?:-theatre)?$/.test(name))r.look='bowl';
  else if(name.startsWith('street-oven-smoke'))r.look='ovenSmoke';
  else if(name.startsWith('peripatos:smoke'))r.look='altarSmoke';
  else if(/^r33:lamp-wick-\d+-[01]$/.test(name))r.look='lampWick';
  else if(parent==='long-walls-refugee-shelters'&&mesh.isInstancedMesh)r.look='camp';
  else if(/^(?:streamed-interior:|enterable-shell-)/.test(parent)&&!mesh.material?.name&&mesh.material?.emissive?.getHex?.())r.look='roomFire';
  return r;
}

// ---------------------------------------------------------------- materials

const stoneColors={
  pentelic:0xdfd3bc, parian:0xe7decb, polished:0xdfd4bf, weathered:0xcbbba0,
  eleusinian:0x454442, hymettian:0x949a9e, poros:0xcab596, ashlarwall:0xc6b18e,
  mossyashlar:0xb6a484, limestone:0xb09b7c, ruined:0xc0ae94, mossy:0xb0a38c,
  interior:0x968570, terracotta:0xb06a4b, mudbrick:0xd4c3a7, spallingplaster:0xd8cab2,
  plasterbrick:0xdacbb2, terracottafloor:0xb26444, flagstone:0xb4a48c, timber:0x7b5435,
  egyptian_blue:0x1f4e84, cinnabar_red:0x9e3226, ochre_gold:0xd49a38,
};
const has=(mesh,key,size)=>mesh.geometry?.attributes?.[key]?.itemSize===size;
const hanging=name=>name==='athens-climbing-grapevines-mat'||name==='athens-hedera-ivy';

function kindFromName(source,mesh,context){
  const name=(source.name||'').toLowerCase();
  const label=(mesh.name||'').toLowerCase();
  if(name==='athens-aerial-hearth-kiln-smoke-tsl'&&has(mesh,'color',3)&&has(mesh,'uv',2))return 'plume';
  if(source.isMeshBasicMaterial){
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
  if(hanging(name)||/-fol-|foliage|vine-tsl|grape-leaf|hedera|grass|riparian-reeds/.test(name)||has(mesh,'aCanopy',3))return 'leaf';
  if(source.map)return 'mapped';
  if(name.includes('pallas')&&has(mesh,'finish',2))return 'ivory';
  if(/^poly:|egyptian_blue|cinnabar_red|ochre_gold/.test(name))return 'pigment';
  if(/bronze|patina|forged-iron|athena-promachos-owl/.test(name))return 'bronze';
  if(/gold(?!en-sunlit)|gilt/.test(name))return 'gold';
  if(/rubbed stone|polished/.test(name))return 'polished';
  if(/pentelic|parian|marble|hymettian|eleusinian|weathered|stone:interior/.test(name)&&
      !/timber|flagstone|canvas/.test(name))return 'marble';
  if(/timber|barrel|wicker/.test(name))return 'wood';
  if(name==='themistoclean-gate-ashlar-pbr'||name==='themistoclean-wall-socle-pbr')return 'wallStone';
  if(/pottery|terracottafloor/.test(name)||label==='tripods:painted-offerings')return 'pottery';
  if(/terracotta/.test(name))return 'roof';
  if(/fresco|plaster|mudbrick|limewash/.test(name))return 'plaster';
  if(/fieldstone|wall-socle|mossy|ashlarwall/.test(name))return 'rubble';
  if(/flagstone|paving|kerb|mosaic/.test(name))return 'paving';
  if(name==='v6-sanctuary-dionysus-multi-zone-plaza'||name==='athens-agora-beaten-earth-plaza-r36'||
    name==='athens-beaten-earth-gravel-plaza'||name==='athens-road-packed-earth'||name==='athens-road-verge-earth-shoulder')return 'street';
  if(/earth|loam|riverbank|meadow/.test(name))return 'earth';
  if(name.startsWith('athens-road-'))return 'road';
  if(/linen|canopy|textile|canvas|awning|woven|banner|burlap/.test(name))return 'cloth';
  if(/stone:|ashlar|poros|karst|pebble/.test(name))return 'stone';
  if(/embers|glowing-coals/.test(name))return 'ember';
  if(/street-weathering/.test(name))return 'decal';
  if(/soaring-mediterranean-birds/.test(name))return 'bird';
  if(!source.isNodeMaterial)return 'plain';
  // Unnamed monument parts in older batches.
  if(/:gold|:gilt/.test(label))return 'gold';
  if(/:bronze|:patina/.test(label))return 'bronze';
  if(/:timber|wooden/.test(label))return 'wood';
  if(/:marble|:columns|:dressed|:relief-/.test(label))return 'marble';
  if(!name&&!source.vertexColors&&/monuments-zone:/.test(context)&&has(mesh,'aux',4))return 'stone';
  return 'plain';
}

function colorFromName(name,kind){
  if(name==='themistoclean-gate-ashlar-pbr')return 0xc3b294;
  if(name==='themistoclean-wall-terracotta-pbr')return 0xb9805c;
  if(name==='themistoclean-wall-mudbrick-pbr')return 0xd6c8ad;
  if(name.startsWith('stone:'))return stoneColors[name.slice(6)];
  if(/^(raw-mudbrick|beaten-earth|sooty-limewash):[a-f0-9]{1,6}$/.test(name))
    return parseInt(name.split(':')[1],16);
  if(kind==='pigment'){
    // The same mineral colours as getWeatheredPolychromy. The surface
    // shader adds the chalky wear after conversion.
    switch(name){
      case 'poly:weathered-egyptian-blue':return 0x2c5b96;
      case 'poly:weathered-pediment-blue':return 0x25508a;
      case 'poly:weathered-madder-red':return 0x9b3a2a;
      case 'poly:weathered-attic-ochre':return 0xb68b4a;
      case 'poly:stoa-egyptian-blue':return 0x214b84;
      case 'poly:stoa-madder-red':return 0x8a2c20;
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
}

const variants={
  'olympieion:earth':'precinctFill','stone:street-limestone':'streetStone','athens-lime-plaster-pbr':'lime','athens-fieldstone-socle-pbr':'fieldstone',
  'athens-road-verge-earth-shoulder':'shoulder','v6-sanctuary-dionysus-multi-zone-plaza':'festivalCourt',
  'athens-road-packed-earth':'track','athens-agora-beaten-earth-plaza-r36':'gravel','athens-beaten-earth-gravel-plaza':'gravel',
  'Acropolis • worn court paving':'court','Chambers · rubbed stone':'chamber','pottery:market-pithoi':'storageJar','pottery:fired-clay':'fired',
  'monumental-coursed-ashlar-pbr':'ashlar','athens-climbing-grapevines-mat':'hanging','athens-hedera-ivy':'hanging',
  'athens-weathered-timber-pbr':'house','monument:altar-embers-tsl':'altarCoals','brazier-tsl-flames':'braziers',
  'refugee-campfire-flame-tsl':'campFire','monument:brazier-flame-tsl':'altarFire',
  'athens-aerial-hearth-kiln-smoke-tsl':'chimneySmoke','athens-thymiaterion-incense-smoke-tsl':'incense','Parthenon:oil-lamp':'lampFire',
  'themistoclean-wall-timber-pbr':'campTimber','themistoclean-wall-socle-pbr':'campStone',
};
function wearFromName(name){
  if(name==='themistoclean-wall-socle-pbr')return 'socle';
  if(name==='themistoclean-wall-mudbrick-pbr')return 'mudbrick';
  if(name==='themistoclean-gate-ashlar-pbr')return 'gate';
  if(name==='themistoclean-wall-terracotta-pbr')return 'terracotta';
  if(name.includes('verge-earth'))return 'verge';
  if(name.includes('wet-riverbank'))return 'riverbank';
  if(name.includes('worn court'))return 'court';
  if(name.includes('vineyard-loam'))return 'loam';
  if(name==='athena-promachos-bronze-gilt')return 'gilt';
  if(name.includes('forged-iron'))return 'iron';
}
function waterFromName(name){
  if(name==='athens-aegean-sea-optical-tsl')return 'sea';
  if(name.includes('-river-water-drain-'))return 'drain';
  if(name.startsWith('athens-river-water-'))return 'river';
  if(name.startsWith('athens-basin-water-'))return 'pool';
  if(name.startsWith('athens-calm-trough-'))return name.includes('78634a_')?'clay':'trough';
  if(name.startsWith('athens-fountain-jet-'))return 'jet';
  if(name.startsWith('athens-fountain-splash-'))return 'splash';
}

export function finishFromName(source,mesh={},context=''){
  const name=source.name||'',lower=name.toLowerCase(),kind=kindFromName(source,mesh,context),f={kind};
  const color=colorFromName(lower,kind),wear=wearFromName(name),water=waterFromName(name);
  if(color!==undefined)f.color=color;
  if(variants[name])f.variant=variants[name];
  if(name==='sanctuary-brazier-flame')f.vanes={planes:2,corners:72,rise:1,lift:-.052};
  const room=/^(classical-fresco|raw-mudbrick|sooty-limewash):([a-f0-9]{1,6})$/.exec(name);
  if(room){
    f.variant={'classical-fresco':'fresco','raw-mudbrick':'rawBrick','sooty-limewash':'limewash'}[room[1]];
    const dado=parseInt(room[2],16);
    if(dado)f.dado=dado;
  }
  if(wear)f.wear=wear;
  if(water)f.water=water;
  if(/^stone:(?:poros|limestone)$/.test(name))f.coursed=true;
  if(/^(?:sculpt-|athena-promachos-|smk-)/.test(name))f.sculpted=true;
  if(/^(?:stone:|sculpt-|metal:|poly:|attic-karst-scan:)/.test(lower))f.tinted=true;
  if(kind==='leaf'){
    if(/olive|cypress/.test(name))f.dense=true;
    if(/olive|silver/.test(name))f.silver=true;
    if(/grape-leaf/.test(name))f.vine=true;
  }
  return f;
}
