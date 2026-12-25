// Catalogue of every plant, crop and cut stem that the city draws. One entry per
// form, grouped by the ids of data/history/plant-library.psv. For shared
// models change the colours in species.js, scan in scans.js or shape in a
// plantFiles module. An embedded form points into another owner's scene.
// Its function is listed for study while the scene keeps its own placement.
//
// `make` builds one specimen for pipeline/plant-study.html and the tests. It gives
// a geometry, or [geometry, material settings], or a list of either. Forms without
// `make` are placed and drawn in one step, or are scans: see them in the city.
// Run `node tools/plant-library.mjs uses` for the places that use each file.
import {middle,species} from './species.js';
import {scans} from './scans.js';

const cutout={alphaTest:.35},leafy=async()=>({...cutout,map:(await import('../city/vineyard.js')).grapeLeafMap(),color:middle(species.vine.leaf)});
const scan=key=>({form:key,file:'plants/scans.js',scan:scans[key].url});
// Wood and sprays of trees.js, near or as the distant tier draws them.
const grown=(kind,form=kind)=>[false,true].map(far=>({form:form+(far?', distant':''),file:'plants/trees.js',make:async()=>{
  const {growTree}=await import('./trees.js');
  return Promise.all(growTree(kind).map(async(m,i)=>[await aboveGrade(far?m.far:m.geometry),i?{color:0x7d6a52}:{map:m.material.map,alphaTest:.36}]));
}}));
const civic=(form,name=form)=>({form,file:'world/civic-plants.js',make:async()=>(await import('../world/civic-plants.js'))[name]()});
const waste=form=>({form,file:'plants/waste-ground.js',make:async()=>(await import('./waste-ground.js'))[form]()});
const crop=name=>({form:name,file:'world/civic-plants.js',make:async()=>{
  const {builder,crops}=await import('../world/civic-plants.js'),{RNG}=await import('../core/rng.js'),m=builder();
  crops[name](m,new RNG('study/'+name),0,0);return m.finish(name)}});
const sheet=async()=>{const m=(await import('./leaf-blades.js')).bladeMaterial();return {map:m.map,alphaTest:m.alphaTest}};
const bed=kind=>({form:kind+' in a bed',file:'plants/garden-crops.js',make:async()=>{const m=await import('./garden-crops.js');return m.leafyCrops.has(kind)?[m.gardenCrop(kind),await sheet()]:m.gardenCrop(kind)}});
const blossom=(form,kind=form,seed=2,far=false)=>({form,file:'world/blossom.js',make:async()=>(await import('../world/blossom.js')).blossomModel(kind,seed,far)});
const jarStudy=(form,seed,index,far=false)=>({form,file:'world/blossom.js',
  make:async()=>(await import('../world/blossom.js')).doorPlant(seed,index,far)});
const yard=kind=>({form:'yard '+kind,file:'city/yard-herbs.js',make:async()=>(await import('../city/yard-herbs.js')).yardHerb(kind)});
// What houses keep and bind, from table-fruit.js and garlands.js. Pieces of
// sculpt/household.js carry the square root of their colour.
const larder=(form,fn,...args)=>({form,file:'plants/table-fruit.js',make:async()=>{
  const {BufferAttribute}=await import('three'),g=(await import('./table-fruit.js'))[fn](...args).geometry(),t=g.attributes.tint;
  g.setAttribute('color',new BufferAttribute(Float32Array.from({length:t.count*3},(_,i)=>(t.array[(i/3|0)*4+i%3]/255)**2),3));return g;
}});
const painted=(form,file,draw)=>({form,file:`plants/${file}.js`,make:async()=>{
  const {MeshBuilder}=await import('../arch/geom.js'),{paintedGeometry}=await import('../city/household-objects.js'),m=new MeshBuilder();
  draw(await import(`./${file}.js`),m);return paintedGeometry(m);
}});
const basket=kind=>({form:'basket of '+kind,file:'city/market-wares.js',make:async()=>{const m=await import('../city/market-wares.js');return [m.basketFill(kind),{color:m.harvest[kind]}]}});

// Keep these references out of the plant file allowlist. See PLANTS-EMBEDDED.md.
// The study reuses public builders wherever they can be run without a whole scene.
const climb=(kind,shape,far=false)=>({form:shape+(far?', distant':''),file:'plants/climbers.js',make:async()=>{
  const m=await import('./climbers.js');return [m.climberShape(kind,shape)[far?'far':'near'],{map:m.climberMaterial(kind).map,alphaTest:.36}];
}});
const embedded=(form,file,fn,make)=>({form,file,embedded:fn,...(make?{make}:{})});
// The terrain owner draws different sets at the horizon and at the foot of
// walls. One code path per set, with a distinct texture for each kind.
const groundCard=(form,kind,small=false)=>({
  ...embedded(form,'world/athens_flora.js',small?'makeBotanicalCardTexture':'createGroundBotanicalAtlas'),
  kind,
});
const spill=kind=>embedded('tipped basket of '+kind,'city/flower-dressing.js','floorBasket',async()=>{
  const {floorBasket}=await import('../city/flower-dressing.js');
  const {mulberry32}=await import('../core/rng.js');
  const {harvest}=await import('../city/market-wares.js');
  // The first two spills on a level study plane. The city draws the olives
  // before the figs, advancing the same seeded stream between baskets.
  const rnd=mulberry32(406927);
  const draw=figs=>floorBasket({x:0,z:0,ry:0,figs,tipped:true},()=>0,rnd);
  const first=draw(false);
  const {basket,crop}=kind==='fig'?draw(true):first;
  return [[basket,{color:species.packing.wicker,roughness:.90}],
    [crop,{color:harvest[kind],roughness:kind==='fig'?.78:.80}]];
});

// The plate fits its floor to the lowest vertex. Clip the study wood at
// planted grade, interpolating the crossing triangles rather than raising
// the buried roots. The city and the full specimen keep all support wood.
async function aboveGrade(g){
  const {BufferGeometry,Float32BufferAttribute}=await import('three');
  const out=new BufferGeometry(),p=g.attributes.position,ids=g.index.array;
  const columns=Object.entries(g.attributes).map(([key,a])=>({key,a,data:[]}));
  const edges=new Map(),index=[];
  function vertex(i,j=i){
    const key=Math.min(i,j)*p.count+Math.max(i,j);
    if(edges.has(key))return edges.get(key);
    const id=edges.size,t=i===j?0:p.getY(i)/(p.getY(i)-p.getY(j));
    edges.set(key,id);
    for(const {key,a,data} of columns)for(let k=0;k<a.itemSize;k++){
      const x=a.getComponent(i,k),y=a.getComponent(j,k);
      data.push(key==='position'&&k===1&&i!==j?0:x+(y-x)*t);
    }
    return id;
  }
  for(let n=0;n<ids.length;n+=3){
    const face=[];
    for(let k=0;k<3;k++){
      const i=ids[n+k],j=ids[n+(k+1)%3],a=p.getY(i),b=p.getY(j);
      if(a>=0)face.push(vertex(i));
      if(a*b<0)face.push(vertex(i,j));
    }
    for(let k=2;k<face.length;k++)index.push(face[0],face[k-1],face[k]);
  }
  for(const {key,a,data} of columns)out.setAttribute(key,new Float32BufferAttribute(data,a.itemSize));
  out.setIndex(index);
  out.normalizeNormals();
  return out;
}

// Level ground isolates the form from the street's crossfall. Retain the
// live transform, removing the world offset only on the study copy.
async function tripodsOlive(){
  const {streetOlive}=await import('../world/sacred_olive.js');
  const tree=streetOlive(()=>0);
  tree.position.x=tree.position.z=0;
  tree.updateMatrix();
  return aboveGrade(tree.geometry.applyMatrix4(tree.matrix));
}

async function oliveFloor(){
  const {BufferGeometry,Float32BufferAttribute,Color}=await import('three');
  const {oliveBed,streetOlive}=await import('../world/sacred_olive.js');
  const floor=()=>0,tree=streetOlive(floor),points=[],tints=[];
  // The same two triangles and linear colours as batch.blade in festival.
  oliveBed({blade(a,b,c,d,tint){
    const rgb=new Color(tint);
    for(const p of [a,b,c,a,c,d]){
      points.push(p.x-tree.position.x,p.y,p.z-tree.position.z);
      tints.push(rgb.r,rgb.g,rgb.b);
    }
  }},tree,floor);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('color',new Float32BufferAttribute(tints,3));
  g.computeVertexNormals();
  return g;
}

// Grove olives have generated wood and leaf maps. Their scans.js entries
// provide lighting parameters and no longer carry a model URL.
const grove=(form,habit)=>({...scan(form),make:async({includeRoots=false}={})=>{
  const {oliveStand}=await import('../world/olive-stand.js');
  const [wood,leaves]=oliveStand('attica-olives-'+habit,[{oliveStage:'bearing'}],[]);
  return [[includeRoots?wood.geometry:await aboveGrade(wood.geometry),{color:species.olive.bark}],[leaves.geometry,leaves.material]];
}});

async function vergeStudy(){
  const {BufferGeometry,Float32BufferAttribute}=await import('three');
  const {RNG}=await import('../core/rng.js');
  const {waysideHerb}=await import('../world/street-herbs.js');
  const points=[],colors=[];
  waysideHerb(new RNG('study/verge'),.4,(x,y,z)=>[x,y,z],(a,b,c,rgb,gain=1)=>{
    points.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(rgb[0]*gain,rgb[1]*gain,rgb[2]*gain);
  });
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

// Browser specimen. Keep the same centred, grounded bulb template and
// full suspension offsets as the five instances in interior_streamer.
async function onionStudy(){
  const {Box3,Vector3}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {onionBraid}=await import('../streaming/rafter-stock.js');
  const {scene}=await new GLTFLoader().loadAsync('/external_assets/pbr/models/props/yellow_onion.glb');
  const box=new Box3().setFromObject(scene),centre=box.getCenter(new Vector3());
  scene.position.set(-centre.x,-box.min.y,-centre.z);
  scene.updateMatrixWorld(true);
  const {onions,cords}=onionBraid(0);
  const parts=cords.map(g=>[g,{color:species.packing.cord}]);
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const {map,color,normalMap,roughnessMap,roughness}=m.material;
    for(const {x,y,z,ry,scale} of onions){
      const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
      g.scale(scale,scale,scale).rotateY(ry).translate(x,y,z);
      parts.push([g,{map,color,normalMap,roughnessMap,roughness}]);
    }
  });
  return parts;
}

export const library={
  olive:[
    {form:'orchard tree, old and young',file:'plants/old-olives.js',make:async()=>{const {orchardOlive,oliveLooks}=await import('../plants/old-olives.js'),s=orchardOlive('hollow'),l=oliveLooks();return [[s.wood,{color:species.olive.bark}],[s.leaves,l.leaf]]}},
    {form:'grove tree',file:'world/olive-stand.js'},{form:'grove wood',file:'world/grove-olive.js'},{form:'grove spray atlas',file:'world/olive-stand-pixels.js'},
    {form:'potted tree and cut sprigs',file:'streaming/court-olive.js',make:async()=>{const {branches,foliage,earth}=(await import('../streaming/court-olive.js')).courtOlive(0,0,7);return [[branches,{color:species.olive.bark}],[foliage,{color:species.olive.leaf[4]}],[earth,{color:0x4a3a28}]]}},
    {form:'shoot shared by the potted trees',file:'flora/olive.js'},
    {form:'door sprigs, garlands and wreath',file:'streaming/doorway-garlands.js'},
    {form:'herm garland',file:'arch/stone-herm.js',make:async()=>{const m=await import('../arch/stone-herm.js');return m.hermGarland(m.stoneHerms.court)}},
    {form:'bough on the herms of the ways',file:'world/herms.js',make:async()=>(await import('../world/herms.js')).garland('old',false)},
    basket('olive'),larder('dish','olives'),painted('laid on a table','table-fruit',(f,m)=>f.dishOf(m,'olive',0,0,0,19,{R:.074,rise:0})),grove('grove-olive-drooping','searsia'),grove('grove-olive-spreading','island'),
    {form:'Tripods street tree',file:'world/sacred_olive.js',make:tripodsOlive},
    spill('olive'),
    embedded('processional cut shoots','city/procession-dressing.js','festoonBatches'),
    embedded('fallen indoor leaves','streaming/interior_streamer.js','fallenOliveLeaf'),
  ],
  'sacred-olive':[{form:'tree',file:'world/sacred_olive.js',make:async()=>{
    const {sacredOlive}=await import('../world/sacred_olive.js');
    return aboveGrade(sacredOlive(0,0,()=>.4825).geometry.translate(0,-.4825,0));
  }},{form:'leaves and fruit',file:'world/olive-sprays.js'},{form:'limbs',file:'world/olive-form.js'},{form:'bark',file:'world/olive-bark.js'}],
  plane:[...grown('plane-a','broad crown'),...grown('plane-b','spreading crown'),waste('planeLitter')],
  pine:[...grown('stone-pine','umbrella crown'),{form:'distant crown',file:'world/pine-canopy.js'}],
  cypress:[scan('cypress'),{form:'sprays',file:'world/cypress-sprays.js'}],
  poplar:grown('poplar','white poplar'),elm:grown('elm'),willow:grown('willow'),laurel:grown('laurel','many-stemmed bay'),
  almond:grown('almond'),pear:grown('pear','garden pear'),quince:[...grown('quince'),larder('bowl, with pomegranates','fruitBowl')],lentisk:grown('lentisk'),'kermes-oak':[...grown('kermes-oak'),climb('myrtle','cushion')],
  fig:[...grown('fig','many-stemmed tree'),basket('fig'),larder('dish','figs'),painted('laid on a table','table-fruit',(f,m)=>f.dishOf(m,'fig',0,0,0,7,{R:.060,rise:0})),...[false,true].map(far=>({
    form:far?'courtyard study, distant':'courtyard study',file:'world/civic-plants.js',
    make:async()=>(await import('../world/civic-plants.js')).figTree('court fig',far),
  })),spill('fig')],
  vine:[
    {form:'close, leaf by leaf',file:'plants/climbers.js',make:async()=>[(await import('./climbers.js')).closeVine('gobelet'),await sheet()]},
    climb('vine','gobelet'),climb('vine','staked'),climb('vine','cutting'),climb('vine','gobelet',true),climb('vine','wall'),climb('vine','swag'),climb('vine','wall',true),
    {form:'true bunch',file:'plants/grape-bunch.js',make:async()=>{const T=await import('three'),{RNG}=await import('../core/rng.js');return [[(await import('./grape-bunch.js')).grapeBunch(new RNG('library')),{color:0xffffff}]]}},
    {form:'heap and fruit of a bush',file:'plants/grape-bunch.js',make:async()=>[[(await import('./grape-bunch.js')).vineFruit('library'),{color:0xffffff}]]},
    {form:'leaf mask and vineyard stock',file:'city/vineyard.js',make:async()=>{const T=await import('three');return [new T.PlaneGeometry(1,1).translate(0,.5,0),await leafy()]}},
    {form:'trellis',file:'arch/grape-trellis.js',make:async()=>{const {frame,foliage}=(await import('../arch/grape-trellis.js')).grapeTrellis();return [[frame,{color:0x7a5a3a,plain:true}],[foliage,await leafy()]]}},
    embedded('festival arbour with fruit','arch/dionysos-court.js','arborFruit',async()=>{
      const {grapeTrellis}=await import('../arch/grape-trellis.js');
      const {arborFruit}=await import('../arch/dionysos-court.js');
      const {frame,foliage}=grapeTrellis({festival:true});
      return [[frame,{color:0x7a5838,plain:true}],[foliage,{...await leafy(),roughness:.82}],
        [arborFruit(),{roughness:.58}]];
    }),
    {form:'bunches on the trellis',file:'arch/tavern-grapes.js',make:async()=>(await import('../arch/tavern-grapes.js')).tavernGrapes()},
    {form:'cut canes and porch vine',file:'streaming/grapevine.js',make:async()=>{const {branches,foliage,grapes}=(await import('../streaming/grapevine.js')).tavernVine();return [[branches,{color:species.vine.cane}],[foliage,{...await leafy(),color:species.vine.leaf[3]}],[grapes,{color:species.vine.grape[1]}]]}},
    {form:'house arbour',file:'city/house-vines.js',make:async()=>(await import('../city/house-vines.js')).arborVine(3.2,2.4,0,0,0,2.3)},
    blossom('wall vine','vine'),blossom('door wall','vine',1),blossom('distant wall','vine',2,true),blossom('lane arbour','arbour-vine',3),
    blossom('lane roof, 3.6 m','arbour-vine',3.6),blossom('distant roof, 3.6 m','arbour-vine',3.6,true),
    {form:'painted curtain',file:'plants/curtains.js',make:async()=>{const m=await import('./curtains.js');return [m.buildVineCurtainGeo(),{map:m.vineCurtainAtlas(),alphaTest:.4,plain:true}]}},
  ],
  ivy:[
    climb('ivy','wall'),climb('ivy','slim'),
    {form:'house wall',file:'city/house-ivy.js',make:async()=>(await import('../city/house-ivy.js')).wallIvy(481)},blossom('yard wall','ivy'),blossom('door wall','ivy',1),blossom('distant wall','ivy',2,true),
    {form:'prize crown',file:'living/prize-ivy.js',make:async()=>(await import('../living/prize-ivy.js')).prizeIvy({x:0,y:0,z:0,yaw:0})},
    {form:'painted curtain',file:'plants/curtains.js',make:async()=>{const m=await import('./curtains.js');return [m.buildIvyCurtainGeometry(),{map:m.ivyCurtainAtlas(),alphaTest:.42,plain:true}]}},
  ],
  pomegranate:[climb('pomegranate','lean'),...grown('pomegranate','small tree'),blossom('shrub','pomegranate'),blossom('distant study','pomegranate',2,true),basket('pomegranate'),larder('kitchen basket, with quinces','produce'),{form:'fruit pile and stall flowers',file:'living/market-garden.js'}],
  oleander:[climb('oleander','lean'),blossom('pink','oleander',2),blossom('white','oleander',3),blossom('distant study','oleander',2,true)],
  rose:[
    climb('rose','wall'),climb('rose','spill'),climb('rose','swag'),
    blossom('climber','rose'),blossom('door wall','rose',1),blossom('distant wall','rose',2,true),
    blossom('lane roof, 3.6 m','arbour-rose',3.6),blossom('distant roof, 3.6 m','arbour-rose',3.6,true),jarStudy('single, five petals',0,0),
    jarStudy('twelve petals',1,1),jarStudy('many petals',3,0),
  ],
  basil:[jarStudy('flowering',1,0),jarStudy('pinched',0,2),jarStudy('distant study',1,0,true)],
  violet:[jarStudy('hoary stock',2,0),jarStudy('stock, distant study',2,0,true)],
  pea:[
    blossom('climber','pea'),blossom('door wall','pea',1),blossom('distant wall','pea',2,true),
    blossom('lane roof, 3.6 m','arbour-pea',3.6),blossom('distant roof, 3.6 m','arbour-pea',3.6,true),
  ],
  honeysuckle:[climb('honeysuckle','wall'),climb('honeysuckle','spill'),climb('honeysuckle','spill',true)],
  bindweed:[blossom('climber','bindweed'),blossom('door wall','bindweed',1),blossom('distant wall','bindweed',2,true)],
  'door-pots':[blossom('jars','pots'),blossom('rose and basil','pots',1)],
  reed:[{form:'stand of canes',file:'plants/reed.js',make:async()=>(await import('./reed.js')).reedStand(1)}],
  myrtle:[
    climb('myrtle','lean'),
    ...grown('myrtle','rooted shrub'),
    {form:'garlands and cut flowers',file:'living/garland-stall.js',make:async()=>(await import('../living/garland-stall.js')).flowerDisplay(0)},
    embedded('market festoon with mixed fruit','living/market.js','festoon'),
  ],
  loosestrife:[{form:'clump',file:'world/bank-herbs.js',make:async()=>{const m=await import('../world/bank-herbs.js');return [m.loosestrife(),{map:m.spikeMap(),alphaTest:.32}]}}],
  rush:[{form:'clump',file:'world/bank-herbs.js',make:async()=>(await import('../world/bank-herbs.js')).hardRush()}],
  sedge:[
    {form:'clump',file:'world/ilissos-margins.js',make:async()=>(await import('../world/ilissos-margins.js')).ilissosSedge()},
    embedded('shore fans and cut straw','world/ilissos-shore.js','sedge'),
  ],
  vitex:[{form:'shrub',file:'world/vitex.js',make:async()=>{
    const {vitex,vitexSurface}=await import('../world/vitex.js');
    return [vitex('study'),vitexSurface()];
  }}],
  caper:[climb('caper','spill'),{form:'bush',file:'world/field-flowers.js',make:async()=>(await import('../world/field-flowers.js')).caperBush()}],
  wildflowers:[
    {form:'stems',file:'world/field-flowers.js',make:async()=>{
      const {stems,petals}=(await import('../world/field-flowers.js')).fieldFlowers();
      return [[stems],[petals]];
    }},
    groundCard('distant flower sprays','flower'),groundCard('verge flower tufts','wildflowers',true),
  ],
  scrub:[
    {form:'cushion',file:'world/basin-scrub.js',make:async()=>{
      const {scrubShape,scrubSurface}=await import('../world/basin-scrub.js');
      return [scrubShape(),scrubSurface()];
    }},
    scan('maquis'),groundCard('distant maquis','maquis'),
    {form:'pasture layer',file:'world/pasture-scrub.js',make:async()=>{
      const {sprig}=await import('../world/pasture-scrub.js');
      const {scrubSurface}=await import('../world/basin-scrub.js');
      return [sprig(),{color:species.scrub.pasture[0],...scrubSurface()}];
    }},
  ],
  lavender:[scan('lavender'),groundCard('distant lavender-like spikes','lavender')],
  fern:[scan('fern')],
  smilo:[civic('clump','strawClump'),civic('far clump','strawFar'),civic('sward')],
  barley:[civic('wall barley','barley'),{form:'field ears and stubble strips',file:'world/basin-fields.js'},{form:'cut stubble',file:'world/field-stubble.js'},waste('stubblePatch')],
  oats:[{form:'dry',file:'world/street-flora.js',make:async()=>(await import('../world/street-flora.js')).oatTussock(true)},{form:'green',file:'world/street-flora.js',make:async()=>(await import('../world/street-flora.js')).oatTussock(false)},
    yard('grass'),{form:'dry sward round the walker',file:'plants/grass-field.js'},{form:'tufts round the walker',file:'world/athens_micro_scatter.js'}],
  clover:[{form:'mats in damp low turf',file:'plants/grass-field.js'}],
  daisy:[{form:'heads in damp low turf',file:'plants/grass-field.js'}],
  mat:[civic('trampled','trampledMat')],
  mallow:[climb('mallow','spire'),civic('clump','mallow'),yard('mallow')],pellitory:[civic('pellitory')],thistle:[civic('thistle')],mullein:[civic('mullein')],
  'wild-cucumber':[civic('cucumber')],thyme:[civic('cushion')],sage:[yard('sage')],asphodel:[civic('asphodel')],squill:[waste('seaSquill')],cyclamen:[waste('cyclamen')],chicory:[waste('chicory')],fennel:[waste('dryFennel')],
  verge:[
    {form:'rosettes and tufts',file:'world/street-herbs.js',make:vergeStudy},
    {form:'fallen leaves and grass at the street olive',file:'world/sacred_olive.js',make:oliveFloor},
    {form:'seasonal colour',file:'world/garden-season.js'},
    groundCard('small verge weeds','weeds',true),
    embedded('fallen leaves, straw and small tufts','world/ground-dressing-plan.js','sculpt'),
    embedded('Olympieion rosettes and grass','arch/olympieion.js','rosette'),
    embedded('outer verge rosettes','city/wall-margin.js','rosette'),
  ],
  'dry-tufts':[
    groundCard('distant grass','grass'),groundCard('verge grass tufts','grass',true),
    embedded('southern slope tussocks','world/southern-shoulders.js','tussock'),
    embedded('dry meadow tufts','world/summer-meadow.js','tuft'),
  ],
  'cut-wreath':[embedded('South Stoa dining and portico wreaths','arch/south-stoa-supper.js','wreath')],
  'offering-sprig':[embedded('wayside sprig','city/itonian-offering.js','sprig')],
  'flower-swags':[
    painted('dining-room festoon of bay','garlands',(f,m)=>{m.translate(0,.34,0);f.festoon(m,1.5,.17,.26)}),
    painted('altar garland of bay','garlands',(f,m)=>f.garland(m,[-.31,.24,0],[.31,.24,0],{sag:.17,leaves:52,seed:4})),
    embedded('festival garland sprays','living/festival.js','spray'),
    embedded('Dipylon painted leaf swags','city/athens_living_props.js','buildIconicCivicAndSacredLandmarks'),
    embedded('Pandroseion sprays, pots and garlands','living/festival.js','sanctuaryGarden'),
  ],
  'votive-cuttings':[{form:'two sprays at water level',file:'living/market-garden.js',make:async()=>{
    const {votiveCuttings}=await import('../living/market-garden.js');
    return votiveCuttings(()=>0).geometry;
  }}],
  'bank-grass':[{...embedded('pasture scan','city/athens_living_props.js','buildStreetClutter'),
    scan:'/external_assets/pbr/models/props/grass_medium_02.glb'}],
  'potted-scan':[{...embedded('modern scan on hold','streaming/interior_streamer.js','loadGlbTemplate'),
    scan:'/external_assets/pbr/models/props/potted_plant_02.glb'}],
  sheaf:[embedded('roadside sheaves','city/roadside-work.js','sheaf')],
  'market-drops':[embedded('scattered fruit under the counters','city/athens_living_props.js','buildAgoraLushFlowerStallAndPlanters')],
  'packing-straw':[embedded('split market litter','city/flower-dressing.js','brokenReeds',async()=>{
    const {brokenReeds}=await import('../city/flower-dressing.js');
    return [brokenReeds(0,0,()=>0,.8,.7,.15),{color:species.packing.straw,roughness:.96}];
  })],
  cabbage:[crop('cabbage')],leek:[crop('leek')],salad:[crop('salad')],climber:[crop('climber')],gourd:[crop('gourd')],
  'bottle-gourd':[{form:'over a frame',file:'plants/garden-crops.js',make:async()=>(await import('./garden-crops.js')).gourdRoof(1)},{...crop('gourd'),form:'young fruit on a trailing plant'}],
  onion:[{form:'hanging braid',file:'streaming/rafter-stock.js',make:onionStudy},larder('kitchen basket','onions'),larder('kitchen plait','garlicBraid',{kind:'onion',l:.46}),
    painted('laid on a table','table-fruit',(f,m)=>f.paintFruit(m,'onion',0,.026,0)),bed('onion')],
  garlic:[larder('plait','garlicBraid')],
  lettuce:[bed('lettuce')],beet:[bed('beet')],phaselos:[bed('bean')],pulses:[bed('chickpea')],'pot-herbs':[bed('dill')],mints:[bed('mint'),waste('waterMint')],cucumber:[bed('melon')],
  'drying-herbs':[{form:'hanging bundle',file:'streaming/wall-rack.js',make:async()=>{const {stems,leaves,binds}=(await import('../streaming/wall-rack.js')).herbBundle();return [...stems,...leaves,...binds].map(g=>[g,{color:0x7d8a55}])}},larder('kitchen bunch','herbs'),painted('bunches under the beams','table-fruit',(f,m)=>f.paintHerbs(m,0,0,0,{l:.27,pick:0,seed:67}))],
};

// Files that place, batch or shade library plants, or whose names only sound
// botanical: carved leaves, folding doors and so on. A new plant-like name in a
// file that is on neither list fails test/plant-models.test.mjs.
export const placement=[
  'world/athens_flora.js','world/athens_neighborhoods.js','world/riparian-growth.js','world/civic-growth.js','world/city-gardens.js','world/summer-meadow.js','world/grove-understory.js',
  'world/gymnasium-groves.js','world/great-grove.js','world/great-grove-plan.js','world/vintage.js','world/vintage-plan.js','world/tilled-land.js','world/kitchen-gardens.js','world/garden-plan.js','world/pasture-land.js','world/pasture-plan.js','world/lyceum-land.js','city/lyceum-plan.js','world/farm-kit.js','world/basin-groves.js','world/shade-planting.js','world/hill-herbs.js','city/lush-streets.js','world/kerameikos-kit.js','world/olive-stand-access.js','world/olive-stand-worker.js','world/retained-ivy.js','world/tree-roots.js','world/tree-batches.js','world/field-cover.js',
  'world/house-clearance.js','world/ground-dressing-plan.js','city/wall-margin.js','city/choregic-sprays.js','city/flower-dressing.js','city/public-places.js','city/athens_neighborhoods.js',
  'city/athens_living_props.js','streaming/interior_streamer.js','world/athens_sculptures.js','city/procession-dressing.js','city/peripatos-north.js',
  'world/home-yard.js','life/works-art/things.js', // the player's herb bed, and an olive painted on a vase
  'living/market.js','living/olive-gravel.js','living/passing.js','materials/gl-finish-shader.js','props/owl.js','streaming/workshop-craft.js',
];
export const plantFiles=[...new Set(['plants/species.js','plants/tree-forms.js','plants/leaf-atlas.js','plants/leaf-blades.js','plants/grass-field.js','plants/scans.js','plants/library.js',...Object.values(library).flat().filter(f=>!f.embedded).map(f=>f.file)])].sort();
