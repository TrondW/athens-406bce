import './core/steady-files.js';
import {bring} from './core/again.js';
import { session, publish } from './core/session.js';
import './core/fast-geometry.js';
import './core/still-matrices.js';
import {buildPhaleronApproach} from './city/phaleron-approach.js';
import {buildSurveyFortifications,buildSacredWayExtension,reserveSurveyCorridors} from './city/survey-fortifications.js';
import {growFarPlain} from './world/far-plain.js';
import {atticaGround} from './world/attica-ground.js';
import {ATTIC_WALK_LIMITS as walkBounds} from './geo/attic-coast.js';
import { loadSanctuaryProbe } from './arch/naos-probe.js';
import { loadCast } from './arch/parthenon-cast.js';
import { chamberVisibility } from './arch/parthenon.js';
import { loadReliefs } from './arch/parthenon-relief.js';
import { loadParthenonLight } from './arch/parthenon-light.js';
import { summitPoint, westBay, westYaw } from './world/parthenon-axis.js';
import {gatewayArrival,riverArrival} from './world/gateway.js';
import { atStand, marketArrival } from './living/market-arrival.js';
import { Song } from './ui/song.js';
import { loadFrontLight } from './streaming/facade-light.js';
import { loadReeds } from './living/reeds.js';
import { buildFestival } from './living/festival.js';
import { fantasy } from './data/period.js';
// Living Golden Age Athens (Summer 406 BCE) — Shared city entry point
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {createGroundDressing,terrainSurface} from './world/ground-dressing.js';
import {building,inSteps,whole} from './core/in-steps.js';
import {portTownSteps} from './world/port-town-model.js';
import {createCivicGrowth} from './world/civic-growth.js';
import {createSummitGifts} from './world/summit-gifts.js';
import {createSoutheast} from './arch/summit-southeast.js';
import {createAgoraGround} from './world/agora-ground.js';
import {createSpillGround} from './world/spill-ground.js';
import {createLooseStones} from './world/loose-stones.js';
import {buildStoneStreets,keepSteps} from './city/stone-streets.js';
import {buildPublicPlaces} from './city/public-places.js';
import {cityPictures} from './city/pictures.js';
import {createAthenaFestival} from './world/athena-festival.js';
import {buildOutworks} from './city/outworks.js';
import {buildHerms} from './world/herms.js';
import {Cast} from './living/cast.js';
import {createSmallKit} from './world/small-kit.js';
import {plantingClearance} from './world/house-clearance.js';
import { loadAthensTerrain, heightAt, SEA_LEVEL } from './world/athens_heightfield.js';
import { terrainSteps } from './world/athens_terrain_mesh.js';
import { monumentSteps } from './world/athens_monuments.js';
import { watchStart, startFailed } from './ui/start-watch.js';
import { summitSteps, waitForAcropolisAssets } from './world/athens_acropolis_detail.js';
import { loadFigures, waitForMuseumScans } from './world/athens_sculptures.js';
import { waitForFloraModels } from './world/athens_flora.js';
import {regrow} from './world/green-ground.js';
import { shadeBoulderSoil,shadeGroveSoil } from './world/street-flora.js';
import { buildIlissosShore } from './world/ilissos-shore.js';
import { wallSteps } from './city/themistoclean_wall.js';
import { roadSteps } from './city/athens_roads.js';
import { neighborhoodSteps, planSteps, solvedLayout } from './city/athens_neighborhoods.js';
import { propSteps, waitForPropModels } from './city/athens_living_props.js';
import { queryNearestRoad } from './city/athens_master_plan.js';
import { buildAthensCrowds, waitForCitizenScans } from './living/crowds.js';
import { cityPopulation } from './living/population.js';
import { light } from './ui/fit.js';
import { packShapes } from './core/pack-shapes.js';
import { buildAthensMicroScatterAndDecals } from './world/athens_micro_scatter.js';
import { StreetWalkerController } from './core/walker_controller.js';
import { AthensCollisionWorld } from './core/collision_world.js';
import { AthensAudioEngine } from './core/athens_audio.js';
import { bakeCityGIProbeVolume } from './core/gi_probes.js';
import { AthensWeatherAndNightSystem, WEATHER_UNIFORMS } from './core/weather_system.js';
import { indoors } from './city/roofed-rooms.js';
import { AthensMapOverlay } from './ui/athens_map_overlay.js';
import { Atlas } from './ui/atlas.js';
import { Experience, titleShot, landing } from './ui/experience.js';
import { isVisit, loadSettings } from './ui/settings.js';
import { coastDistance } from './geo/attic-coast.js';
import { AthensInteriorStreamer } from './streaming/interior_streamer.js';
import { createDetailBudget } from './core/quality.js';
import { evenTime } from './core/even-time.js';
import {steadyBeat} from './core/steady-beat.js';
import {betweenPictures,afterPaint} from './core/between.js';
import { createFrameStreams } from './streaming/frame-streams.js';
import { frameShare } from './core/frame-share.js';
import { readPrograms, writePrograms, packing, unpacking, slowly } from './core/shader-store.js';
import { mountGallery } from './sculpt/gallery.js';
import { mountPaintings } from './world/paintings.js';
import { mountReliefs } from './sculpt/relief-library.js';
import { mountSmall } from './sculpt/small-things.js';
import { createReliefPlaces } from './world/relief-places.js';
import { createPlaceModels } from './city/place-models.js';
import { AthensCityStreamer } from './streaming/city_streamer.js';
import { CAMERA_BOOKMARKS } from './data/monuments_406bce.js';
import { POLYCHROMY_LEVEL } from './materials/marble.js';
import { preloadCitySurfaces } from './materials/pbr_textures.js';
import { glSurfaceSets } from './materials/gl-finish.js';
import { enuToWGS84 } from './geo/enu.js';

publish(window);

const P = new URLSearchParams(location.search);
if (P.get('review')?.startsWith('city-')) performance.setResourceTimingBufferSize?.(2048);
// The character build remains available without changing the city or the save.
const surveyMode=P.get('survey')==='1';
// An ordinary visit starts with the title and an inhabited city. Links with
// a view, spot or study keep their own defaults.
const visiting=isVisit(P);
const population = surveyMode?{people:false,animals:false}:cityPopulation(P,visiting&&loadSettings().people);
// The light version: no animals and carts, half the passers-by, smaller pictures (gl-engine.js).
if(visiting&&light()&&!P.has('animals'))population.animals=false;
const { people, animals } = population;
document.body.classList.toggle('architecture',!people);
const loadingEl = document.getElementById('loading');
const loadingTextEl = document.getElementById('loading-text');
const loadingBarEl = document.getElementById('loading-bar');
const startWatch = watchStart(document.querySelector('.loading-wait') ?? loadingEl);
const setLoading = (pct, msg) => {
  startWatch.moved();
  if (loadingTextEl) loadingTextEl.textContent = msg;
  else if (loadingEl) loadingEl.textContent = msg;
  if (loadingBarEl) loadingBarEl.style.width = `${Math.max(5, Math.min(100, pct))}%`;
};
const hudEl = document.getElementById('hud');
const controlsEl = document.getElementById('controls');
const timeSlider = document.getElementById('solar-hour');
const timeLabel = document.getElementById('solar-label');
const lightingPresetsEl = document.getElementById('lighting-presets');
const weatherBtn = document.getElementById('weather-toggle');
const polyBtn = document.getElementById('poly-toggle');
const walkBtn = document.getElementById('walk-toggle');
const camBtn = document.getElementById('cam-toggle');
const mapBtn = document.getElementById('map-toggle');
const audioBtn = document.getElementById('audio-toggle');
const helpBtn = document.getElementById('help-toggle');
const invertYBtn = document.getElementById('invert-y-toggle');
const helpDrawerEl = document.getElementById('help-drawer');
const walkFastTravelBar = document.getElementById('walk-fast-travel');
const bookmarkBar = document.getElementById('bookmarks');
const reticleEl = document.getElementById('walk-reticle');
const contextPillEl = document.getElementById('context-pill');
const walkHintEl = document.getElementById('walk-hint');

// 9 Curated First-Person Street-Walk Fast-Travel Drops (eye-level ENU + verified heading toward each landmark)
const WALK_FAST_TRAVEL = [
  { id: 'tripods',      label: 'Tripods',      title: 'Street of the Tripods & Enterable Houses', x:  218.5, z:   62.5, yaw: -0.48, pitch: 0.005 },
  { id: 'parthenon',    label: 'Parthenon',    title: 'Acropolis Summit — Parthenon West Front',  x:  -78.0, z:  -16.0, yaw: -2.04, pitch:  0.26 },
  { id: 'propylaea',    label: 'Propylaea',    title: 'Panathenaic Ramp & Propylaea Gateway',     ...gatewayArrival },
  { id: 'agora',        label: 'Agora',        title: 'Classical Agora Open Square & Stoas',      x: -335.0, z: -435.0, yaw:  0.94, pitch:  0.01 },
  { id: 'hephaisteion', label: 'Hephaisteion', title: 'Kolonos Agoraios — Temple of Hephaestus',  x: -430.0, z: -450.0, yaw:  1.41, pitch:  0.06 },
  { id: 'theatre',      label: 'Theatre',      title: '5th-c. Theatre of Dionysus & South Slope', x:  100.0, z:  146.0, yaw:  0.17, pitch:  0.05 },
  { id: 'pnyx',         label: 'Pnyx',         title: 'Pnyx Phase I Democratic Assembly',         x: -632.0, z:    4.0, yaw: -1.38, pitch:  0.03 },
  { id: 'kerameikos',   label: 'Kerameikos',   title: 'Dipylon Gate & Kerameikos Tombs',          x: -664.0, z: -762.0, yaw:  0.64, pitch:  0.02 },
  { id: 'rotunda',      label: fantasy ? 'Rotunda' : 'Ilissos', title: fantasy ? 'Ilissos Agra Bronze Rotunda Plaza' : 'Ilissos Valley',        ...(fantasy ? {x:314,z:265,yaw:-1.57,pitch:.06} : riverArrival) },
];

function formatHour(h) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

async function boot() {
  try {
    let loopPaused = false;
    // Stills and film finish near detail at once. Play spreads it over frames.
    const playing = () => !loopPaused && session.playable;
    const _bt0 = performance.now();
    const _bt = {};
    const _mark = (k) => { _bt[k] = Number((performance.now() - _bt0).toFixed(1)); };
    window.__BOOT_TIMINGS = _bt;
    setLoading(12, 'Tracing the hills of Attica…');
    const useGPU=(P.get('renderer')==='webgpu'||P.get('hdr')==='1')&&!!navigator.gpu;
    const pbrPromise = preloadCitySurfaces(useGPU,glSurfaceSets);
    const reeds = loadReeds();
    const frontLight = loadFrontLight();
    const templeLight = loadParthenonLight();
    const metopes = loadReliefs();
    const pallas = loadCast();
    const templeSky = loadSanctuaryProbe();
    const figures = loadFigures();
    // The people files are not in the repository. Without them the older scans stand in.
    const film=P.get('crowd')==='film';
    const folkAsked=people&&!film&&!surveyMode&&!useGPU&&P.get('crowd')!=='old'?
      fetch('/external_assets/people-web/people.json').then(r=>r.ok?bring(()=>import('./living/folk-city.js')):null).catch(()=>null):null;
    const folkReady=folkAsked?.then(m=>m?.loadTownsfolk());
    folkReady?.catch(()=>{});
    const beastsReady=animals?folkAsked?.then(m=>m&&bring(()=>import('./living/beasts.js')).then(b=>b.loadBeasts())):null;
    beastsReady?.catch(()=>{});
    // Lykos (src/game/hero.js) is fetched with the first files of a visit, so
    // that he stands there when control is given.
    const heroAsked=(visiting&&P.get('hero')!=='0')||P.get('hero')==='1';
    const heroFiles=heroAsked?bring(()=>import('./game/hero.js')).then(m=>m.heroFiles()):null;
    heroFiles?.catch(()=>{});
    // An ordinary visit opens on the title at the Dipylon Gate. What stands far
    // from there may follow while the title is up. Every other link waits for it.
    const staged=visiting&&!useGPU&&P.get('staged')!=='0';
    // With ?later=1 the harbour town and three estates outside the walls, which nobody at the
    // gate can see, are built once the visitor has control, the nearest first. It saves two
    // seconds before the first step and costs some long frames after it, so it is off.
    const postpone=staged&&P.get('later')==='1';
    const rest=[],afterwards=(work,area)=>postpone&&area?rest.push({work,area,done:false}):inTurn(work());
    const inSight=({x,z,r})=>{const at=walkerRef?.worldPos;return !at||Math.hypot(at.x-x,at.z-z)<r+(at.y>100?6000:450)};
    // The files and people that have come meanwhile get their turn.
    // (By message: timers in a row are held back by 4 ms each.)
    const post=new MessageChannel(),turns=[];post.port1.onmessage=()=>turns.shift()?.();
    const breathe=()=>new Promise(done=>{turns.push(done);post.port2.postMessage(0)});
    // The city is built in stretches of some 25 ms. In between the title page
    // draws, and answers the visitor who opens the settings or picks a door.
    const inTurn=steps=>film?whole(()=>steps):building(()=>slowly(steps,25,breathe),breathe);
    const Engine=useGPU?(await bring(()=>import('./core/webgpu_engine.js'))).AthensWebGPUEngine:
      (await bring(()=>import('./core/gl-engine.js'))).AthensGLEngine;
    // What the graphics card translated last time is handed to it now, and it works while the city is built.
    const shadersKept=useGPU||P.get('shaderstore')==='0'?null:readPrograms(window.__SHADERS_VERSION);
    const engine = new Engine({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    let shadersOld = null, cardFree = null;
    const shadersWarm = shadersKept?.then(async (kept) => {
      if (!kept || !engine.programs) return;
      // The second hand is at the same texts (src/core/shader-worker.js). Asked twice at once, the card would do them twice.
      const help = window.__SHADER_HELP, atMost = (p, s) => p && Promise.race([p, new Promise((done) => setTimeout(done, s * 1000))]);
      cardFree = atMost(help?.drawn, 90);
      await atMost(help?.linked, 60);
      shadersOld = await slowly(unpacking(kept.buffer), 8);
      const { draws, gate = draws?.length } = shadersOld.draws ?? {}, first = draws ? draws.slice(0, gate).reduce((n, d) => Math.max(n, d[0] + 1), 0) : Infinity;
      await engine.programs.warm(shadersOld, { first, rest: atMost(help?.far, 150) });
      _mark('shadersHanded');
    }).catch((error) => console.warn('[athens] kept shaders', error));
    // The pictures of ground and walls come while the city is built. Building needs the terrain only.
    await Promise.all([engine.init({ ahead: true }), loadAthensTerrain()]);
    if(P.get('review')?.startsWith('city-')){
      // Device validation failures can invalidate entire frames without
      // throwing a page exception. Capture even those from the first draw.
      const errors=session.auditing=new Set();
      // Three logs WebGL link failures without raising a page error.
      // Include those in survey exports too, even if only one visible
      // material (for example the assembly terrace) failed to render.
      if(engine.renderer.isWebGLRenderer){
        engine.renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
          const logs=[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),
            gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n');
          const message='WebGL program failed to link. '+(logs||'No driver diagnostics.');
          if(errors.size<10)errors.add(message.slice(0,512));
          console.error(message);
        };
      }
      engine.renderer.backend?.device?.addEventListener('uncapturederror',event=>{
        if(errors.size<10)errors.add(event.error.message.slice(0,512));
      });
    }
    bakeCityGIProbeVolume();
    _mark('engineAndTerrainInit');

    setLoading(36, 'Raising the city walls…');
    const terrainGroup=await inTurn(terrainSteps());
    engine.addWorld(terrainGroup,{outsideTemple:true});
    const soil=terrainSurface(terrainGroup.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position,heightAt);
    _mark('buildTerrain');
    if(!film)await breathe();
    await figures;
    if(!surveyMode)await inTurn(planSteps());
    const monumentsGroup = await inTurn(monumentSteps(await templeLight,await metopes,await pallas,soil,await templeSky,
      {waterBasin:P.get('naos')==='water',reserveSurveyCorridors:surveyMode?reserveSurveyCorridors:undefined}));
    engine.addWorld(monumentsGroup);
    const updateTemple=chamberVisibility(monumentsGroup);
    let insideTemple=false;
    engine.onUpdate(()=>{
      const camera=engine.camera.position, origin=engine.worldRoot.position;
      const lens=engine.renderer.domElement.height*engine.camera.projectionMatrix.elements[5]*.5;
      insideTemple=engine.insideTemple=updateTemple(camera.x-origin.x,camera.y-origin.y,camera.z-origin.z,lens);
    });
    _mark('buildMonuments');
    if(!film)await breathe();
    const acropolisGroup = await inTurn(summitSteps());
    engine.addWorld(acropolisGroup,{outsideTemple:true});
    _mark('buildAcropolis');
    if(!film)await breathe();
    const fortifications=surveyMode?null:engine.addWorld(await inTurn(wallSteps(soil)),{outsideTemple:true});
    const roadsGroup = surveyMode?buildSurveyFortifications((x,z)=>atticaGround(x,z,soil)):await inTurn(roadSteps(await frontLight));
    if(!surveyMode)roadsGroup.add(buildSacredWayExtension(soil,roadsGroup.getObjectByName('road-sacred_way')));
    if(!surveyMode&&P.get('phaleron')==='1'){
      roadsGroup.add(buildPhaleronApproach(soil,roadsGroup.getObjectByName('road-phaleron_road')));
    }
    engine.addWorld(roadsGroup,{outsideTemple:true});
    _mark('buildWallsAndRoads');
    if(!film)await breathe();
    const { group: cityGroup, houseCount } = surveyMode?{group:new THREE.Group(),houseCount:0}:await inTurn(neighborhoodSteps());
    if(!useGPU){
      shadeGroveSoil();
      regrow();
      for(const k of ['','-1','-2','-3']){const rocks=terrainGroup.getObjectByName('attica-grounded-limestone-boulders'+k);if(rocks)shadeBoulderSoil(rocks)}
    }
    engine.addWorld(buildIlissosShore(soil),{outsideTemple:true});
    engine.addWorld(cityGroup,{outsideTemple:true});
    // Settled below, once it is known whether the townspeople have come.
    const olderPort={loads:false,animals:false};
    if(!surveyMode&&cityGroup.userData.houseKit){
      await afterwards(function*(){
        const town=engine.addWorld(yield* portTownSteps(cityGroup,atticaGround,olderPort),{outsideTemple:true});
        engine.onUpdate(t=>town.userData.update(engine.camera.position,engine.worldRoot.position,t));
      },{x:-6500,z:3600,r:1500});
    }
    const makers=surveyMode?null:createPlaceModels();
    if(!surveyMode){
      keepSteps(()=>solvedLayout().stairBases);
      const paving=engine.addWorld(buildStoneStreets(soil),{outsideTemple:true});
      const places=engine.addWorld(buildPublicPlaces((x,z)=>atticaGround(x,z,soil)),{outsideTemple:true});
      engine.addWorld(cityPictures((x,z)=>atticaGround(x,z,soil)),{outsideTemple:true});
      engine.onUpdate(()=>{
        const x=engine.camera.position.x-engine.worldRoot.position.x,z=engine.camera.position.z-engine.worldRoot.position.z;
        paving.userData.update(x,z,1,playing()?3:Infinity);places.userData.update(x,z,false,playing()?makers:null,engine.dateSpec?.localSolarHour);
      });
      // Make the next models between frames, before the walker needs them.
      const idle=limit=>{
        const again=()=>window.requestIdleCallback?requestIdleCallback(idle):setTimeout(idle,200);
        if(playing()&&(limit?.timeRemaining()??9)>6){
          const x=engine.camera.position.x-engine.worldRoot.position.x,z=engine.camera.position.z-engine.worldRoot.position.z;
          if(!places.userData.prepare(x,z,makers))return setTimeout(again,1500);
        }
        setTimeout(again,60);
      };
      setTimeout(idle,3000);
    }
    // Close detail that is built near the walker and freed again behind.
    // Stills and film steps finish it at once. Play spreads it over frames.
    const streams=engine.streams=createFrameStreams(),wallStreams=[],detail=createDetailBudget();
    cityGroup.traverse(o=>{
      const s=o.userData.stream;
      if(s){s.reach=engine.farDetail?2.5:1;s.drawable=m=>engine.drawable(m);streams.add(s);wallStreams.push(s)}
    });
    engine.onUpdate(()=>{
      const eye=engine.camera.position,root=engine.worldRoot.position,x=eye.x-root.x,z=eye.z-root.z;
      streams.update(x,z,playing()?3:Infinity);
      streams.show(x,eye.y-root.y,z);
    });
    _mark('buildNeighborhoods');
    if(!film)await breathe();
    const folk=await folkAsked;
    // Animals that move, drawn with the townspeople. The older ones stand in elsewhere.
    if(folk&&animals)population.herds=[];
    const beasts=folk&&population.herds?beastsReady:null;
    olderPort.loads=people&&!folk;olderPort.animals=animals&&!beasts;
    const livingPropsGroup = surveyMode?new THREE.Group():await inTurn(propSteps(roadsGroup, population));
    engine.addWorld(livingPropsGroup,{outsideTemple:true});
    _mark('buildLivingProps');
    if(!film)await breathe();
    const { group: crowdGroup, citizenCount, ground, walkableHeightAt, residents, stepResidents, prepareCrowdView } = buildAthensCrowds(engine, {
      soil,
      roads: roadsGroup,
      acropolis: acropolisGroup,
      livingProps: livingPropsGroup,
      monuments: monumentsGroup,
      neighborhoods: cityGroup,
    }, {...population,film,folk:!!folk});
    if(people)engine.addWorld(crowdGroup);
    if(people)engine.movers?.add(crowdGroup.userData.movers);
    if(film&&people){
      const {loadFilmPeople}=await bring(()=>import('./living/film-people.js'));
      engine.filmPeople=await loadFilmPeople();
      engine.addWorld(engine.filmPeople.group);
      engine.onUpdate((t,dt)=>engine.filmPeople.update(dt,engine.camera,1080));
    }
    let livingTraffic;
    if (animals) {
      const [{ buildAthensLivingTraffic }, dove] = await Promise.all([
        bring(()=>import('./living/living_traffic.js')), fetch('/src/data/rock-dove.bin'),
      ]);
      if (!dove.ok) throw Error('Missing flock asset');
      livingTraffic = buildAthensLivingTraffic(engine, walkableHeightAt, await dove.arrayBuffer());
      engine.addWorld(livingTraffic.group);
    }
    const microScatter = useGPU&&!surveyMode?buildAthensMicroScatterAndDecals(engine, walkableHeightAt):null;
    if(microScatter)engine.addWorld(microScatter.group);
    _mark('buildCrowds');
    engine.cityStats = { houseCount, citizenCount, people, animals };
    engine.groundAudit = cityGroup.userData?.groundAudit || null;
    engine.monumentGroundAudit = monumentsGroup.userData?.monumentGroundAudit || null;

    // 100% Procedural WebAudio Mediterranean Soundscape (auto-starts on first gesture, M toggles mute)
    const audio = new AthensAudioEngine(population);
    audio.ground = heightAt;
    audio.coast = (x, z) => x < -1200 && z > 1500 ? Math.abs(coastDistance(x, z)) : null;

    // Scalable Predictive Interior Streamer (LRU-cached enterable Classical Attic houses & workshops!)
    const interiorStreamer = new AthensInteriorStreamer(engine.worldRoot, { enabled:!surveyMode, maxCached: 8, frontLight:await frontLight });
    engine.setRooms?.(interiorStreamer.entries);
    interiorStreamer.onDoorEvent(({ action, source, entry }) => {
      if(source==='interact'&&action==='open'&&walker.hero?.pushDoor?.(entry)){
        entry.onHandPush=()=>audio.playDoorSound(true,source);
        return;
      }
      audio.playDoorSound(action === 'open', source);
    });

    // Citywide Spatial-Hashed 2.5D Solid Collision & 3rd-Person Spring-Arm Raycast Engine
    const collisionWorld = new AthensCollisionWorld();
    if(surveyMode)roadsGroup.userData.populateCollision(collisionWorld);
    else {
      collisionWorld.populateNeighborhoodHouses(cityGroup.userData?.houseColliders, interiorStreamer.entries);
      collisionWorld.populateNeighborhoodHouses(cityGroup.userData?.siteBases);
      for(const w of cityGroup.userData?.terraceWalls??[])collisionWorld.addOBB({...w,tag:'terrace:retaining-wall'});
      collisionWorld.populateEnterableBuildings(interiorStreamer.entries);
      collisionWorld.populateMonumentsAndProps(population);
      collisionWorld.populateStreetObstacles(crowdGroup.userData?.streetObstacleColliders);
      collisionWorld.populateFortificationWalls();
    }
    for (const r of residents.values()) {
      collisionWorld.addCylinder({ cx: r.x, cz: r.z, radius: .28, minY: r.y, maxY: r.y + r.head, tag: 'resident:' + r.id, blocksCamera: false });
    }
    // The awning, low pot and worktop sit on different elevations.
    // Record the actual support points for the matched Cycles study.
    const marketLevels = new Map();
    const marketFloor = session.auditing ? (x,z,support)=>{
      const y=walkableHeightAt(x,z,support);
      const key=x+','+z;
      if(atStand(x,z)&&(support==='stall'||!marketLevels.has(key)))marketLevels.set(key,[x,z,y]);
      return y;
    } : walkableHeightAt;
    const festival = surveyMode?{group:new THREE.Group(),update(){},ready:Promise.resolve()}:buildFestival(marketFloor, collisionWorld, await reeds, livingPropsGroup.userData.tripodsGround, population);
    if(marketLevels.size)window.__MARKET_LEVELS=[...marketLevels.values()];
    engine.addWorld(festival.group,{outsideTemple:true});
    engine.onUpdate(festival.update);
    monumentsGroup.traverse((o) => {
      if (o.userData?.treeColliders) collisionWorld.populateTreeTrunks(o.userData.treeColliders);
    });
    if (livingTraffic) collisionWorld.addDynamicProvider(() => livingTraffic.getDynamicColliders());
    if (livingTraffic) engine.movers?.add((visit) => {
      for (const c of livingTraffic.getDynamicColliders()) visit(c.tag, c.cx, c.minY + .3, c.cz, 2.3, 2.6);
    });
    console.log(`[collisions] indexed ${collisionWorld.staticCount} solid colliders (+${livingTraffic?.cartCount ?? 0} dynamic ox-carts) across Athens`);

    // Gates, repairs and roadside graves. Placed before the plants, which
    // then grow round them.
    if(fortifications){
      const wall=fortifications.getObjectByName('themistoclean-city-wall');
      const outworks=engine.addWorld(buildOutworks({ground:(x,z)=>atticaGround(x,z,soil),courses:wall.userData.courses,
        limestone:fortifications.userData.limestone,world:collisionWorld,fire:true}),{outsideTemple:true});
      engine.onUpdate(()=>outworks.userData.update(engine.camera.position.x-engine.worldRoot.position.x,
        engine.camera.position.z-engine.worldRoot.position.z,false,engine.skyState?.sun?.altitudeDeg??0,playing()?makers:null));
      window.__OUTWORKS=outworks;
    }
    // After the outworks: the potters and mourners stand at their yards and tombs.
    _mark('buildDressing');
    if(!film)await breathe();
    if(folk)window.__FOLK=await folk.peopleTheCity(engine,{visitor:()=>walkerRef?.active&&walkerRef.thirdPerson?walkerRef.hero?.presence??walkerRef.worldPos:null,wish:()=>walkerRef?.active?walkerRef.wish:null,crowd:crowdGroup.userData.folk,residents,collision:collisionWorld,ground:Object.assign((x,z,by)=>walkableHeightAt(x,z,by),{sole:(x,z)=>walkableHeightAt(x,z,'sole')}),folk:folkReady,beasts,placed:population.herds,drivers:livingTraffic?.drivers});

    _mark('townsfolk');
    const dressing=!surveyMode&&!useGPU&&P.get('debris')!=='0'?createGroundDressing({root:engine.worldRoot,vacant:plantingClearance(),
      heightAt,walkableHeightAt,collisionWorld,entries:interiorStreamer.entries,seed:406,
      contacts:engine.terrain.userData.grassContacts}):null;
    if(dressing){
      engine.onUpdate(()=>dressing.update(engine.camera.position.x-engine.worldRoot.position.x,
        engine.camera.position.z-engine.worldRoot.position.z));
      window.addEventListener('pagehide',event=>{if(!event.persisted)dressing.dispose()});
      const core=engine.worldRoot.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position;
      const soil=terrainSurface(core,heightAt);
      if(P.get('kit')!=='0')window.__SMALL_KIT=createSmallKit({root:engine.worldRoot,soil,walkableHeightAt,collisionWorld});
      const growth=createCivicGrowth({root:engine.worldRoot,soil,heightAt,walkableHeightAt,
        collisionWorld,contacts:engine.terrain.userData.grassContacts});
      engine.onUpdate(()=>growth.update(engine.camera));
      if(P.get('stones')!=='0'){
        const stones=createLooseStones({root:engine.worldRoot,textures:engine.textures,origin:engine.origin,soil,heightAt,walkableHeightAt,collisionWorld});
        engine.onUpdate(()=>stones.update(engine.camera,engine._dayFactor));
      }
      if(P.get('herms')!=='0'){
        const herms=window.__HERMS=buildHerms({root:engine.worldRoot,ground:(x,z)=>{const y=atticaGround(x,z,soil);return Number.isFinite(y)?y:heightAt(x,z)}});
        engine.onUpdate(()=>herms.update(engine.camera.position.x-engine.worldRoot.position.x,engine.camera.position.z-engine.worldRoot.position.z));
      }
      if(P.get('gifts')!=='0'){
        const gifts=createSummitGifts({root:engine.worldRoot,ground:heightAt,collisionWorld});
        engine.onUpdate(()=>gifts.update(engine.camera));
        const southeast=createSoutheast({root:engine.worldRoot,ground:heightAt,step:walkableHeightAt});engine.onUpdate(()=>southeast.update(engine.camera));
        const festival=createAthenaFestival({root:engine.worldRoot,ground:soil,collisionWorld});
        engine.onUpdate(t=>festival.update(t,engine.camera));window.__FESTIVAL=festival;
        if(P.get('reliefs')!=='0'){
          const slabs=window.__RELIEFS=createReliefPlaces({root:engine.worldRoot,// The carved cliff has no grid and gives no height (terrainSurface).
            ground:(x,z)=>{const y=atticaGround(x,z,soil);return Number.isFinite(y)?y:heightAt(x,z)},collisionWorld});
          engine.onUpdate(()=>slabs.update(engine.camera));
        }
        const square=createAgoraGround({root:engine.worldRoot,ground:soil,collisionWorld});
        engine.onUpdate(()=>square.update(engine.camera));
        const spill=createSpillGround({root:engine.worldRoot,ground:soil,floor:walkableHeightAt});
        engine.onUpdate(()=>spill.update(engine.camera));
      }
      window.__CIVIC_GROWTH=growth;
      if(P.get('sward')!=='0'){
        const {growSward}=await bring(()=>import('./plants/sward.js'));
        const {growLushStreets}=await bring(()=>import('./city/lush-streets.js'));
        window.__LUSH=growLushStreets({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld});
        await breathe();
        const {growCourtGreen}=await bring(()=>import('./city/court-green.js'));
        window.__COURTS=growCourtGreen({engine,ground:walkableHeightAt});
        await breathe();
        const {growGrandGardens}=await bring(()=>import('./city/grand-garden.js'));
        window.__GRAND_GARDENS=growGrandGardens({engine,ground:heightAt,soil:(x,z)=>atticaGround(x,z,soil),collisionWorld});
        await breathe();
        // Ladders and old olives he may climb.
        const climb=part=>bring(()=>import('./game/hero-places.js')).then(m=>m.placesIn(part,(x,z)=>atticaGround(x,z,soil))).catch(e=>console.warn('[hero] places to climb',e));
        const {growGreatGrove}=await bring(()=>import('./world/great-grove.js'));
        climb(window.__GROVE=growGreatGrove({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld}));
        await breathe();
        const {growVintage}=await bring(()=>import('./world/vintage.js'));
        await afterwards(function*(){climb(window.__VINTAGE=yield* growVintage({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld}))},{x:-1110,z:-20,r:620}); // with the vines inside the wall
        const {growPasture}=await bring(()=>import('./world/pasture-land.js')),{growKitchenGardens}=await bring(()=>import('./world/kitchen-gardens.js'));
        await afterwards(function*(){window.__PASTURE=yield* growPasture({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})},{x:670,z:-90,r:150});
        window.__GARDENS=growKitchenGardens({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld});
        await breathe();
        const {growFruitGarden}=await bring(()=>import('./world/fruit-garden.js')),{growWayside}=await bring(()=>import('./world/wayside-land.js'));
        await afterwards(function*(){climb(window.__FRUIT=yield* growFruitGarden({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld}))});
        await afterwards(function*(){window.__WAYSIDE=yield* growWayside({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})});
        const {growFarmsteads}=await bring(()=>import('./world/farmsteads.js'));
        await afterwards(function*(){window.__FARMS=yield* growFarmsteads({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})});
        const {growInnerFields}=await bring(()=>import('./world/inner-fields.js'));
        await afterwards(function*(){window.__INNER=yield* growInnerFields({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})});
        const {growOlympieionYard}=await bring(()=>import('./world/olympieion-yard.js'));
        await afterwards(function*(){yield* growOlympieionYard({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})});
        const {growLyceum,treadLyceum}=await bring(()=>import('./world/lyceum-land.js'));treadLyceum();
        await afterwards(function*(){window.__LYCEUM=yield* growLyceum({engine,ground:(x,z)=>atticaGround(x,z,soil),collisionWorld})},{x:1473,z:-258,r:200});
        window.__SWARD=growSward({engine,soil,heightAt,walkableHeightAt,collisionWorld,vacant:plantingClearance()});
        window.__PLAIN=growFarPlain({engine,ground:(x,z)=>atticaGround(x,z,soil),heightAt});
      }
      // The hero's house next to Myrto's. The story (life/home) says how far it stands; without it, it is finished.
      const house=await bring(()=>import('./world/home-plot.js'));
      await afterwards(function*(){
        yield* house.homeSteps({engine,collision:collisionWorld,ground:(x,z)=>atticaGround(x,z,soil),hour:()=>engine.dateSpec?.localSolarHour??12});
      });
    }
    _mark('plants');
    if(!film)await breathe();
    // Goods, gear and wear on the house walls near the walker.
    if (!surveyMode && !useGPU && P.get('crowd') !== 'film' && P.get('fronts') !== '0') {
      const { createLiveFronts } = await bring(()=>import('./world/live-fronts.js'));
      const { loadDoorwayHerm } = await bring(()=>import('./streaming/doorway-herm.js'));
      const hermHead = (await loadDoorwayHerm().catch(() => null))?.geometry;
      const { greenWalls } = await bring(()=>import('./city/lush-streets.js'));
      const fronts = window.__FRONTS = createLiveFronts({ hermHead, covered: greenWalls(window.__LUSH?.sites ?? []), houses: cityGroup.userData?.houseColliders, doors: cityGroup.userData?.streetDoors, root: engine.worldRoot, heightAt, walkableHeightAt, collisionWorld });
      fronts.finishSurvey();
      const { isLeafy } = await bring(()=>import('./game/hero-fade.js'));
      engine.coldStore?.open(o => fronts.reads(o) || isLeafy(o));
      engine.onUpdate(() => fronts.update(engine.camera.position.x - engine.worldRoot.position.x,
        engine.camera.position.z - engine.worldRoot.position.z, engine._nightFactor ?? 0));
      // Jars he can knock over, as soon as he is there to do it.
      const jars = () => bring(()=>import('./world/jars/jars.js')).then(({ createJars }) => { window.__JARS = createJars({ engine, walker: globalThis.__WALKER, fronts }); }).catch(e => console.warn('[jars]', e));
      if (globalThis.game?.hero?.ready) jars(); else globalThis.addEventListener('athens:hero', jars, { once: true });
    }
    _mark('fronts');
    // Dynamic Mediterranean Weather (Clear / Golden Mist / Rain & Wet Puddles) + Zero-Extra-Shader Night Brazier Lights
    const weather = new AthensWeatherAndNightSystem(engine, interiorStreamer, indoors);
    engine.onUpdate((t, dt) => weather.update(t, dt));

    // Scalable Visibility-Driven City Streamer (64m spatial grid + Street vs Lookout LOD coordination)
    const cityStreamer = new AthensCityStreamer(engine, {
      livingPropsGroup,
      cityGroup,
      interiorStreamer,
    });

    const controls = new OrbitControls(engine.camera, engine.renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 12000;
    controls.minDistance = 2.0;

    // Surface classifier for authentic footsteps (interior wood/mosaic vs stone cobble/marble vs earth)
    const getSurfaceType = (wx, wz, feet = walkerRef?.active ? walkerRef._feetY : Infinity) => {
      if (interiorStreamer.getInteriorFloorY(wx, wz) !== null) return 'interior';
      // Floors, steps and decks say themselves what they are made of.
      const built = ground.underfoot(wx, wz, feet);
      if (built) return built;
      // Acropolis marble summit & paved rotunda plaza
      if (wx > -185 && wx < 95 && wz > -105 && wz < 55 && heightAt(wx, wz) > 132) return 'stone';
      if (fantasy && Math.hypot(wx - 340, wz - 265) < 22) return 'stone';
      const road = queryNearestRoad(wx, wz);
      if (road && road.clearance <= 1.2) return 'stone';
      return 'dirt';
    };

    // Interactive 406 BCE Classical Athens Map Overlay (`N` / `Tab` — click or Arrows/D-Pad + Enter/A!)
    let walkerRef = null, story = null, visit = null;
    let helpOpen = false;
    let syncHudNow = () => {};
    const mapOverlay = new (surveyMode || fantasy ? AthensMapOverlay : Atlas)({
      houses: cityGroup.userData?.houseColliders,
      onFastTravel: (wx, wz, yaw, pitch = -0.02) => {
        if (visit) visit.travel([wx, wz, yaw, pitch]);
        else if (walkerRef) walkerRef.enterAt(wx, wz, yaw, pitch);
        syncFastTravelButtons();
        syncWalkOverlays();
        syncHudNow();
      },
      onClose: () => {
        if (mapBtn) mapBtn.classList.remove('active');
        syncWalkOverlays();
      },
    });

    // Grounded Street-Level First/Third-Person Walker Controller (Keyboard-First + Mouse + Gamepad + Solid Collisions!)
    const walker = new StreetWalkerController(engine, controls, {
      showAvatar: people,
      seaLevel: SEA_LEVEL,
      getWalkableY: (x, z, feet) => ground.support(x, z, 'sandal', feet),
      getInteriorFloorY: (wx, wz) => interiorStreamer.getInteriorFloorY(wx, wz),
      getNearestDoor: (pos, maxDist) => interiorStreamer.getNearestDoorInfo(pos, maxDist),
      getSurfaceType,
      collisionWorld,
      isModalOpen: () => mapOverlay.isOpen || story?.open || helpOpen || visit?.modal,
    });
    walkerRef = walker;
    // The named people of the story. Nothing loads until one of them is placed.
    window.__CAST=new Cast({ground:(x,z)=>walker._groundYAt(x,z),sea:()=>walker.seaLevel,player:()=>walker.worldPos,facing:()=>walker.yaw,free:(x,z,r)=>{const y=walker._groundYAt(x,z);return Math.abs(y-walker._feetY)<.6&&!collisionWorld.resolveCapsule(x,z,y,r,1.5).hitCount},warm:list=>engine.linkMeshes(list)});

    audio.surfaceAt = getSurfaceType;
    audio.world = { collision: collisionWorld, monuments: monumentsGroup, traffic: livingTraffic, folk: () => window.__FOLK,
      // Carts carry their fires away; rooms light theirs when someone comes.
      rooms: () => interiorStreamer.entries, fires: { root: engine.worldRoot, skip: livingTraffic ? [livingTraffic.group] : [] } };
    walker.onFootstep((surfaceType, isSprinting, isLanding) => {
      audio.playFootstep(surfaceType, isSprinting, isLanding);
    });

    let hudVisible = true;
    let activeFastTravelId = null;
    let lastContextKey = '';

    const syncFastTravelButtons = () => {
      if (!walkFastTravelBar) return;
      walkFastTravelBar.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('active', walker.active && btn.dataset.ft === activeFastTravelId);
      });
    };

    const syncWalkHintText = () => {
      if (!walkHintEl) return;
      if (walker.activeInputDevice === 'gamepad') {
        walkHintEl.textContent = 'Gamepad · L-Stick Move · R-Stick Look · A Jump · B Crouch · X Interact · Y Cam · Start Map';
      } else if (walker.pointerLocked) {
        walkHintEl.textContent = 'Mouse Look · Esc Unlock · WASD Move · Wheel Zoom · E Interact · V Cam · N Map';
      } else {
        walkHintEl.textContent = 'WASD Move · Arrows Look · Click/Drag Mouse · Wheel Zoom · E Interact · V Cam · N Map · H Help';
      }
    };

    const syncWalkOverlays = () => {
      const showWalk = hudVisible && walker.active;
      if (bookmarkBar) {
        bookmarkBar.style.display = (hudVisible && !walker.active) ? '' : 'none';
      }
      if (reticleEl) {
        reticleEl.classList.toggle('visible', showWalk && !mapOverlay.isOpen);
        if (!showWalk) reticleEl.classList.remove('focused');
      }
      if (walkHintEl) {
        syncWalkHintText();
        walkHintEl.classList.toggle('visible', showWalk && !mapOverlay.isOpen);
      }
      if (contextPillEl) {
        contextPillEl.classList.toggle('tps', walker.thirdPerson);
      }
      if (camBtn) {
        camBtn.textContent = walker.thirdPerson ? '3rd-Cam (V)' : '1st-Cam (V)';
        camBtn.classList.toggle('active', walker.active && walker.thirdPerson);
      }
      if (!showWalk && contextPillEl) {
        contextPillEl.classList.remove('visible', 'door');
      }
    };

    walker.onModeChange((isWalk) => {
      if (walkBtn) {
        walkBtn.textContent = isWalk ? 'Walk (G)' : 'Orbit (G)';
        walkBtn.classList.toggle('active', isWalk);
      }
      if (!isWalk) activeFastTravelId = null;
      syncFastTravelButtons();
      syncWalkOverlays();
      syncHudNow();
    });

    walker.onPointerLockChange(() => { syncWalkOverlays(); });
    walker.onCameraModeChange(() => { syncWalkOverlays(); syncHudNow(); });
    walker.onInputDeviceChange(() => { syncWalkOverlays(); syncHudNow(); });

    walker.onInteract((wPos, lDir) => {
      const done = visit?.interact() || story?.talk() || !!interiorStreamer.toggleNearestDoor(wPos, lDir);
      if (done) syncHudNow();
      return !!done;
    });

    if (walkBtn) {
      walkBtn.addEventListener('click', () => {
        walker.toggle();
        walkBtn.blur();
      });
    }
    if (camBtn) {
      camBtn.addEventListener('click', () => {
        if (!walker.active) walker.enterFromCurrentCamera();
        walker.toggleThirdPerson();
        camBtn.blur();
      });
    }

    const setMapOpen = (open) => {
      const next = Boolean(open);
      if (next) walker.suspendInput();
      mapOverlay.setOpen(next);
      if (mapBtn) mapBtn.classList.toggle('active', next);
      if (next) mapOverlay.render(walker.worldPos, walker.lookDir);
      syncWalkOverlays();
    };
    if (mapBtn) {
      mapBtn.addEventListener('click', () => {
        setMapOpen(!mapOverlay.isOpen);
        mapBtn.blur();
      });
    }

    // Audio mute toggle button (`M`)
    const syncAudioBtn = () => {
      if (!audioBtn) return;
      const muted = audio.isMuted;
      audioBtn.textContent = muted ? 'Muted (M)' : 'Sound (M)';
      audioBtn.classList.toggle('muted', muted);
      audioBtn.classList.toggle('active', !muted);
    };
    audio.onMuteChange(syncAudioBtn);
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        audio.toggleMute();
        audioBtn.blur();
      });
      syncAudioBtn();
    }

    // Controls help drawer toggle (`H`)
    const setHelpOpen = (open) => {
      helpOpen = Boolean(open);
      if (helpOpen) walker.suspendInput();
      if (helpDrawerEl) helpDrawerEl.classList.toggle('open', hudVisible && helpOpen);
      if (helpBtn) helpBtn.classList.toggle('active', helpOpen);
    };
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        setHelpOpen(!helpOpen);
        helpBtn.blur();
      });
    }
    const syncInvertYBtn = () => {
      if (!invertYBtn) return;
      invertYBtn.textContent = walker.invertY ? 'Invert Y: On (I)' : 'Invert Y: Off (I)';
      invertYBtn.classList.toggle('active', walker.invertY);
    };
    if (invertYBtn) {
      invertYBtn.addEventListener('click', () => {
        walker.toggleInvertY();
        syncInvertYBtn();
        invertYBtn.blur();
      });
      syncInvertYBtn();
    }

    // Populate Walk Fast-Travel bar (9 compact one-click Street-Walk drops)
    if (walkFastTravelBar) {
      for (const ft of WALK_FAST_TRAVEL) {
        const btn = document.createElement('button');
        btn.dataset.ft = ft.id;
        btn.textContent = ft.label;
        btn.title = `Walk: ${ft.title}`;
        btn.addEventListener('click', () => {
          activeFastTravelId = ft.id;
          walker.enterAt(ft.x, ft.z, ft.yaw, ft.pitch);
          syncFastTravelButtons();
          btn.blur();
        });
        walkFastTravelBar.appendChild(btn);
      }
    }

    // Unified solar-time setter (syncs slider, readout & quick lighting presets)
    const syncLightingPresetHighlight = (h) => {
      if (!lightingPresetsEl) return;
      lightingPresetsEl.querySelectorAll('button').forEach((btn) => {
        const presetH = Number(btn.dataset.hour);
        btn.classList.toggle('active', Math.abs(presetH - h) < 0.25);
      });
    };

    const setSolarTime = (h) => {
      const wrapped = ((Number(h) % 24) + 24) % 24;
      engine.setSolarHour(wrapped);
      if (timeSlider) timeSlider.value = wrapped.toFixed(2);
      if (timeLabel) timeLabel.textContent = formatHour(wrapped);
      syncLightingPresetHighlight(wrapped);
    };

    const syncWeatherBtn = (mode, preset) => {
      if (!weatherBtn) return;
      const shortLbl = mode === 'rain' ? 'Rain' : (mode === 'mist' ? 'Mist' : 'Clear');
      weatherBtn.textContent = `${shortLbl} (R)`;
      weatherBtn.classList.toggle('active', mode !== 'clear');
      weatherBtn.title = `Weather: ${preset?.label || shortLbl} (Press R to cycle)`;
    };
    weather.onChange(syncWeatherBtn);
    if (weatherBtn) {
      weatherBtn.addEventListener('click', () => {
        weather.cycleWeather();
        weatherBtn.blur();
      });
      syncWeatherBtn('clear', { label: 'Clear Aegean' });
    }
    if (P.get('weather')) {
      weather.setWeather(P.get('weather'), { instant: true });
    }

    if (lightingPresetsEl) {
      lightingPresetsEl.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          setSolarTime(Number(btn.dataset.hour));
          btn.blur();
        });
      });
    }

    let activeBookmark = CAMERA_BOOKMARKS[0];
    const applyBookmark = (id) => {
      if (walker.active) walker.exitToOrbit();
      const bm = CAMERA_BOOKMARKS.find((b) => b.id === Number(id)) || CAMERA_BOOKMARKS[0];
      activeBookmark = bm;
      const [lx, lz] = engine.floatingOrigin.worldToLocalXZ(bm.pos[0], bm.pos[2]);
      const [tx, tz] = engine.floatingOrigin.worldToLocalXZ(bm.target[0], bm.target[2]);
      engine.camera.fov = bm.fov;
      engine.camera.updateProjectionMatrix();
      engine.camera.position.set(lx, bm.pos[1], lz);
      controls.target.set(tx, bm.target[1], tz);
      controls.update();
      if (bm.solarHour != null) {
        setSolarTime(bm.solarHour);
      }
      document.querySelectorAll('#bookmarks button').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.id) === bm.id);
      });
    };

    // Populate camera bookmark buttons (Orbit 1–9)
    if (bookmarkBar) {
      for (const bm of CAMERA_BOOKMARKS) {
        const btn = document.createElement('button');
        btn.dataset.id = String(bm.id);
        btn.textContent = `${bm.id}. ${bm.name.split('(')[0].trim()}`;
        btn.title = bm.name;
        btn.addEventListener('click', () => {
          applyBookmark(bm.id);
          btn.blur();
        });
        bookmarkBar.appendChild(btn);
      }
    }

    // Time-of-day slider (Summer 406 BCE)
    if (timeSlider) {
      timeSlider.addEventListener('input', () => {
        setSolarTime(Number(timeSlider.value));
      });
    }

    // Authentic 2023 Verri/Brinkmann Polychromy toggle
    let polyOn = true;
    const setPolychromy = (on) => {
      polyOn = !!on;
      POLYCHROMY_LEVEL.value = polyOn ? 1.0 : 0.0;
      if (polyBtn) polyBtn.textContent = polyOn ? 'Painted (P)' : 'Marble (P)';
    };
    if (polyBtn) {
      polyBtn.addEventListener('click', () => {
        setPolychromy(!polyOn);
        polyBtn.blur();
      });
    }
    setPolychromy(P.get('polychromy') !== '0');

    // Apply initial bookmark or URL params
    applyBookmark(P.get('view') || P.get('shot') || 1);
    if (P.get('hour')) {
      setSolarTime(Number(P.get('hour')));
    }

    story = new Song({
      engine, walker, residents, audio, collision: collisionWorld, festival, storyEnabled: people,
      travel: (x,z,yaw,pitch) => {
        activeFastTravelId = null;
        walker.enterAt(x,z,yaw,pitch);
        syncFastTravelButtons();
        syncHudNow();
      },
    });
    const toggleTools = () => {
      document.body.classList.toggle('tools');
      walker.releasePointerLock();
    };
    document.getElementById('tools').onclick = toggleTools;
    document.getElementById('guide').onclick = () => setHelpOpen(true);
    document.getElementById('atlas').onclick = () => setMapOpen(true);
    document.getElementById('hide-help').onclick = () => setHelpOpen(false);
    if (!surveyMode) {
      visit = new Experience({ engine, walker, audio, story, map: mapOverlay, weather, collision: collisionWorld, visit: visiting,
        setTime: setSolarTime, getHour: () => engine.dateSpec?.localSolarHour ?? 12, loadingEl });
      mapOverlay.xp = visit;
      mapOverlay.open = () => setMapOpen(true);
      if (visiting && story.stage === 0) story.tracking = false;
      document.body.classList.add('visiting');
    }

    walker.onGamepadAction((act, way) => {
      if (story.open) return story.gamepad(act);
      if (visit?.pad(act, way)) return;
      if (act === 'map') setMapOpen(!mapOverlay.isOpen);
      else if (act === 'map_next') mapOverlay.stepSelection(1);
      else if (act === 'map_prev') mapOverlay.stepSelection(-1);
      else if (act === 'map_confirm') mapOverlay.confirmSelection();
      else if (act === 'close_modal') {
        if (mapOverlay.isOpen) setMapOpen(false);
        else if (helpOpen) setHelpOpen(false);
      } else if (act === 'weather') weather.cycleWeather();
      else if (act === 'time_back') setSolarTime((engine.dateSpec?.localSolarHour ?? 12.0) - 0.5);
      else if (act === 'time_fwd') setSolarTime((engine.dateSpec?.localSolarHour ?? 12.0) + 0.5);
    });

    // Keyboard navigation (guarded against Cmd/Ctrl browser shortcuts!)
    const keys = new Set();
    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
      if (story.open) return story.key(e);
      if (visit?.key(e)) { keys.clear(); return; }
      if (!mapOverlay.isOpen && !helpOpen && !e.repeat) {
        if (e.code === 'KeyJ') { keys.clear(); story.journal(); return; }
        if (e.code === 'F2') { e.preventDefault(); window.__setHudVisible(!hudVisible); return; }
        if (e.code === 'F3') { e.preventDefault(); toggleTools(); return; }
        if (e.code === 'Escape') document.body.classList.remove('tools');
      }
      if (e.code === 'Escape' && mapOverlay.isOpen) {
        setMapOpen(false);
        return;
      }
      if (e.code === 'Escape' && !story.note.hidden) story.note.hidden = true;
      if (e.code === 'Escape' && helpOpen) {
        setHelpOpen(false);
        return;
      }
      // Keyboard-Only 406 BCE Map navigation & fast-travel (zero mouse required!)
      if (mapOverlay.isOpen) {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown' || e.code === 'KeyD' || e.code === 'KeyS') {
          e.preventDefault();
          mapOverlay.stepSelection(1);
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW') {
          e.preventDefault();
          mapOverlay.stepSelection(-1);
          return;
        }
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          mapOverlay.confirmSelection();
          return;
        }
      }
      if (e.code === 'Tab' && !e.repeat) {
        e.preventDefault();
        setMapOpen(!mapOverlay.isOpen);
        return;
      }
      if (e.key >= '1' && e.key <= '9' && !mapOverlay.isOpen) {
        // Overview cameras belong to the studio. A visitor's stray key must
        // not lift them out of the street.
        if (visiting && walker.active && !document.body.classList.contains('tools')) return;
        applyBookmark(Number(e.key));
      } else if (e.code === 'KeyV' && !e.repeat && !mapOverlay.isOpen) {
        if (!walker.active) walker.enterFromCurrentCamera();
        walker.toggleThirdPerson();
      } else if (e.code === 'KeyI' && !e.repeat && !mapOverlay.isOpen) {
        walker.toggleInvertY();
        syncInvertYBtn();
      } else if (e.code === 'KeyN' && !e.repeat) {
        setMapOpen(!mapOverlay.isOpen);
      } else if (e.code === 'KeyP' && !e.repeat) {
        setPolychromy(!polyOn);
      } else if (e.code === 'KeyR' && !e.repeat) {
        weather.cycleWeather();
      } else if (e.code === 'KeyM' && !e.repeat) {
        audio.toggleMute();
      } else if (e.code === 'KeyH' && !e.repeat) {
        setHelpOpen(!helpOpen);
      } else if (e.key === '[') {
        setSolarTime((engine.dateSpec?.localSolarHour ?? 12.0) - 0.25);
      } else if (e.key === ']') {
        setSolarTime((engine.dateSpec?.localSolarHour ?? 12.0) + 0.25);
      } else {
        keys.add(e.code);
      }
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    window.addEventListener('blur', () => keys.clear());
    window.addEventListener('resize', () => { engine.resize(window.innerWidth, window.innerHeight); visit?.resized(); });

    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const move = new THREE.Vector3();
    let prevNow = performance.now();

    // Expose deterministic hooks for headless WebGPU visual verification, street walking & interior streaming
    engine.getHour = () => engine.dateSpec?.localSolarHour ?? 12.0;
    window.__ATHENS = engine;
    window.__SHARE = frameShare;
    window.__getHour = engine.getHour;
    session.walker = walker;
    window.__SONG = story;
    window.__COLLISIONS = collisionWorld;
    window.__STREAMER = cityStreamer;
    session.interiors = interiorStreamer;
    window.__AUDIO = audio;
    audio.prepare();
    window.__WEATHER = weather;
    window.__MAP = mapOverlay;
    window.__VISIT = visit;
    window.__setWeather = (mode) => {
      const p = weather.setWeather(mode, { instant: true });
      weather.update(engine.time, 0);
      engine.renderFrame(0, controls);
      return p;
    };
    // The ground as drawn and walked on, not the plan it was cut from: on steep plots the two lie up to three metres apart.
    window.__heightAt = (x,z)=>atticaGround(x,z);
    window.__footAt = walkableHeightAt;
    window.__setLoopPaused = (v) => { loopPaused = Boolean(v); };
    window.__setBookmark = (id) => {
      if (walker.active) walker.exitToOrbit();
      applyBookmark(id);
      walker.update(0.016);
      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
      engine.renderFrame(0, controls);
    };
    window.__enterWalk = (x, z, yaw = 0, pitch = -0.02) => {
      walker.enterAt(x, z, yaw, pitch);
      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
      syncHudNow();
      engine.renderFrame(0, controls);
      engine.renderFrame(0, controls);
    };
    window.__syncHud = () => syncHudNow();
    window.__openInterior = (id) => {
      const entry = interiorStreamer.openAndStreamBuilding(id);
      engine.renderFrame(0, controls);
      return entry ? { id: entry.spec.id, name: entry.spec.name, x: entry.spec.x, y: entry.floorY, z: entry.spec.z, rotY: entry.spec.rotY,
        depth: entry.spec.d, landingDepth: entry.stairPlan.landingDepth } : null;
    };
    window.__setCamera = (pos, target, fov = 50) => {
      if (walker.active) walker.exitToOrbit();
      const [lx, lz] = engine.floatingOrigin.worldToLocalXZ(pos[0], pos[2]);
      const [tx, tz] = engine.floatingOrigin.worldToLocalXZ(target[0], target[2]);
      engine.camera.fov = fov;
      engine.camera.updateProjectionMatrix();
      engine.camera.position.set(lx, pos[1], lz);
      controls.target.set(tx, target[1], tz);
      const prevMinD = controls.minDistance;
      controls.minDistance = 0.12;
      controls.update();
      controls.minDistance = prevMinD;
      walker.update(0.016);
      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
      engine.renderFrame(0, controls);
      engine.renderFrame(0, controls);
    };
    // One fixed step for tools/film.mjs. The page loop must be paused.
    // Same order as the loop below, with the camera set by the shot.
    // A shot with a `ride` or a `walk` has Lykos in it: he moves as in the game.
    let filmed = null;
    window.__filmLykos = async (shot) => {
      filmed?.done(); filmed = null;
      if (shot) filmed = await (await bring(()=>import('./game/film-lykos.js'))).filmLykos({ walker, engine }, shot);
      return filmed;
    };
    window.__filmStep = (dt, pos, target, fov = 40, roll = 0) => {
      if (filmed) filmed.step(dt);
      else if (walker.active) walker.exitToOrbit();
      const { camera } = engine;
      const [lx, lz] = engine.floatingOrigin.worldToLocalXZ(pos[0], pos[2]);
      const [tx, tz] = engine.floatingOrigin.worldToLocalXZ(target[0], target[2]);
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.position.set(lx, pos[1], lz);
      controls.target.set(tx, target[1], tz);
      camera.lookAt(controls.target);
      if (roll) camera.rotateZ(roll);
      camera.updateMatrixWorld();
      if (!filmed) walker.update(Math.max(dt, 1e-4));
      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, dt);
      if (people) stepResidents(engine.time, dt, walker.worldPos, false, null);
      livingTraffic?.update(engine.time, dt, walker.worldPos, walker.active);
      microScatter?.update(walker.worldPos, walker.active);
      engine._shadowsDirty = true;
      engine.renderFrame(dt, controls);
    };
    // Before a shot: cast the detailed people along the camera's path,
    // given as [x, z, forward x, forward z] in city coordinates.
    // The first call also plants the film's extra trees, scrub and litter.
    let filmFronts = null, filmPlants = null;
    if (film) window.__walkableHeightAt = walkableHeightAt;
    window.__castFilm = async (path, id = '') => {
      if (film && P.get('growth') !== '0') {
        if (!filmPlants) {
          const { filmGrowth } = await bring(()=>import('./world/film-growth.js'));
          filmPlants = filmGrowth({ root: engine.worldRoot, heightAt, walkableHeightAt, collisionWorld });
          engine.worldRoot.add(filmPlants);
        }
        filmPlants.userData.dress(path, id);
        if (P.get('fronts') !== '0') {
          if (!filmFronts) {
            const { houseFronts } = await bring(()=>import('./world/house-fronts.js'));
            const { filmDetail } = await bring(()=>import('./world/film-detail.js'));
            filmDetail(engine.worldRoot, heightAt);
            filmFronts = houseFronts({ root: engine.worldRoot, heightAt, walkableHeightAt });
            engine.worldRoot.add(filmFronts);
          }
          // Distant houses are drawn as plain blocks. Move there before reading walls.
          const [x, z, dx, dz] = path[0], y = walkableHeightAt(x, z) + 1.7;
          for (let i = 0; i < 12; i++) {
            window.__filmStep(1 / 60, [x, y, z], [x + 9 * (dx ?? 0), y, z + 9 * (dz ?? 1)], 50, 0);
            await new Promise((done) => setTimeout(done, 45));
          }
          const s = filmFronts.userData.dress(path, id, crowdGroup.userData.agents ?? []);
          console.log('[film] fronts ' + id + ' ' + JSON.stringify({ ...s, spots: undefined }));
        }
      }
      return engine.filmPeople?.cast(crowdGroup.userData.agents, path);
    };
    window.__setHudVisible = (on) => {
      hudVisible = Boolean(on);
      story.hud.hidden = !on;
      visit?.setVisible(hudVisible);
      document.body.classList.toggle('no-hud', !on);
      lastContextKey = '';
      if (hudEl) hudEl.style.display = hudVisible ? '' : 'none';
      if (controlsEl) controlsEl.style.display = hudVisible ? '' : 'none';
      if (walkFastTravelBar) walkFastTravelBar.style.display = hudVisible ? '' : 'none';
      if (lightingPresetsEl) lightingPresetsEl.style.display = hudVisible ? '' : 'none';
      if (helpDrawerEl) {
        helpDrawerEl.style.display = hudVisible ? '' : 'none';
        helpDrawerEl.classList.toggle('open', hudVisible && helpOpen);
      }
      if (reticleEl) reticleEl.style.display = hudVisible ? '' : 'none';
      if (contextPillEl) contextPillEl.style.display = hudVisible ? '' : 'none';
      if (walkHintEl) walkHintEl.style.display = hudVisible ? '' : 'none';
      syncWalkOverlays();
    };
    window.__setHour = (h) => { setSolarTime(h); engine.renderFrame(0, controls); };
    window.__setPolychromy = (on) => { setPolychromy(on); engine.renderFrame(0, controls); };

    // Default to eye-level Street Walk on Street of the Tripods when opening `/` interactively
    // (unless `?view=` or `?walk=0` is explicitly requested by verification suites or Orbit links!)
    const startInWalk = P.get('walk') === '1' || (!P.has('view') && P.get('walk') !== '0');
    // A street atlas link supplies a horizontal position and aim only.
    // Use the ordinary walker to resolve its ground, eye and collisions.
    const spot=P.get('spot')?.split(',').map(v=>v.trim()?Number(v):NaN);
    const atSpot=spot?.length===4 && spot.every(Number.isFinite) &&
      spot[0]>=walkBounds.west && spot[0]<=walkBounds.east &&
      spot[1]>=walkBounds.north && spot[1]<=walkBounds.south &&
      Math.abs(spot[2])<=4*Math.PI && spot[3]>=-1.25 && spot[3]<=1.18;
    const summit = P.get('start') === 'parthenon';
    const eastDoor = summit && P.get('door') === 'east';
    if (startInWalk) {
      activeFastTravelId = summit ? 'parthenon' : 'tripods';
      if (!P.has('hour') && !P.has('shot') && !P.has('view')) {
        // The late sun reaches below the awning and throws the olive
        // shadow across the wall. Preserve the story and summit hours.
        setSolarTime(visiting?titleShot.hour:eastDoor?9:(summit||people?15.25:17.75));
      }
      if (visiting) {
        activeFastTravelId=null;
        walker.enterAt(...landing);
      } else if (atSpot) {
        activeFastTravelId=null;
        walker.enterAt(...spot);
      } else if(surveyMode){
        activeFastTravelId=null;
        walker.enterAt(-634,-748,.82,.035);
      } else if (eastDoor) walker.enterAt(...summitPoint(0,34),westYaw+Math.PI,.08);
      else if (summit) {
        const { x, z, yaw, pitch } = WALK_FAST_TRAVEL.find(stop => stop.id === 'parthenon');
        walker.enterAt(x, z, yaw, pitch);
      } else walker.enterAt(...marketArrival(engine.camera.aspect));
      syncFastTravelButtons();
      // Schedule room construction alongside the other street assets.
      // No distant interiors are attached to the playable scene here.
      if(!staged)interiorStreamer.prepareStreetArrival(walker.worldPos);
    }

    _mark('controls');
    if (!useGPU) { mountGallery(engine); mountPaintings(engine); if (P.get('reliefs') !== '0') { mountReliefs(engine); mountSmall(engine); } }
    _mark('gallery');
    const yieldPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    setLoading(62, summit ? 'Opening the Parthenon…' : visiting ? 'Opening the gates…' : 'Opening the market…');
    await yieldPaint();
    _mark('firstPaint');

    // Ensure all async PBR textures, Public Domain museum scans, Poly Haven photogrammetry cliffs, citizens & props finish before ready
    const since = performance.now(), waits = window.__BOOT_WAITS = {};
    const timed = (name, p) => Promise.resolve(p).then((v) => { startWatch.moved(); waits[name] = Math.round(performance.now() - since); return v; });
    const later = Promise.all([
      people && staged ? timed('citizens', waitForCitizenScans(!!folk)) : null,
      timed('festival', festival.ready),
      timed('museum', waitForMuseumScans()),
      timed('acropolis', waitForAcropolisAssets()),
      walker.active && !staged ? timed('interiors', interiorStreamer.waitForAssets()) : null,
    ]);
    later.catch(() => {});
    await Promise.all([
      timed('surfaces', pbrPromise),
      timed('pictures', engine.pictures?.then(() => engine.finishes.ready)),
      people && !staged ? timed('citizens', waitForCitizenScans(!!folk)) : null,
      timed('props', waitForPropModels()),
      timed('flora', waitForFloraModels()),
      staged ? null : later,
    ]);
    _mark('waitAllAssets');

    // If launching in Street Walk near Tripods, flush loaded GLBs into flanking interiors BEFORE first frame!
    if (walker.active && !staged) {
      interiorStreamer.prewarmNearest(walker.worldPos, 2, true);
    }
    _mark('prewarmInteriors');

    // Index & apply visibility culling BEFORE first WebGPU frame so we only compile shaders actually
    // visible from the spawn camera (cuts cold boot from ~108s -> ~18-22s on interactive load!).
    walker.update(0.016);
    cityStreamer.reIndex();
    cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
    livingTraffic?.update(engine.time, 0.016, walker.worldPos, walker.active);
    microScatter?.update(walker.worldPos, walker.active);

    setLoading(84, 'Lighting the streets…');
    await yieldPaint();

    // Prepare the first turn as well as the initial view. Compiling a
    // newly visible pipeline mid-turn produced 350–450 ms stalls here.
    // Keep the explicit precompile=0 and async=1 diagnostic paths available.
    const prepareStreet = startInWalk && !P.has('precompile') && P.get('async') !== '1';
    const runFullPrecompile = (prepareStreet || P.get('precompile') === '1') &&
      typeof engine.precompileShaders === 'function';
    if (runFullPrecompile) {
      let stones = null;
      if (staged) {
        engine.water.hold = true;
        // Behind the title, not in the visitor's first steps: the man himself, his
        // horse and the nearest rooms. Their programs are linked with the city's.
        const soon = (what, p) => Promise.race([p, new Promise((r) => setTimeout(r, 8000))]).catch((e) => console.warn('[athens] ' + what, e));
        if (heroFiles) {
          const [man, horse] = await Promise.all([soon('hero', heroFiles), soon('horse', bring(()=>import('./game/horse-body.js')).then((m) => m.horseFiles()))]);
          for (const body of [man, horse]) if (body?.root && !body.root.parent) { body.root.visible = false; engine.worldRoot.add(body.root); }
        }
        stones = engine.worldRoot.getObjectByName('stone streets')?.userData.sample?.();
        const { entries, maxCached } = interiorStreamer;
        for (let i = 0; i < (entries.length <= maxCached ? entries.length : 2); i++) {
          if (!interiorStreamer.prewarmNearest(walker.worldPos, 1, false)) break;
          await yieldPaint();
        }
      }
      if (engine.light || P.get('pack') === '1') window.__PACKED = await inTurn(packShapes(engine.scene));
      weather.warming = true;
      // The stars and the lamps too, or the first dusk stands still for them.
      const stars = engine.atticSky?.stars?.points, starsShown = stars?.visible;
      if (stars) stars.visible = true;
      if (engine.nightLights) engine.nightLights.warming = true;
      const folk = window.__FOLK?.folk;
      if (folk) folk.warming = true;
      await engine.precompileShaders(prepareCrowdView,{picture:!staged,title:null,after:cardFree});
      weather.warming = false;
      if (folk) folk.warming = false;
      if (stars) stars.visible = starsShown;
      if (engine.nightLights) engine.nightLights.warming = false;
      if (stones) { stones.removeFromParent(); stones.geometry.dispose(); }
      // The roof hides the distant valley until the player climbs. Prime
      // those materials and the inner court while the loading screen is up.
      if(summit && walker.active){
        const saved=[walker.worldPos.x,walker.worldPos.z,walker.yaw,walker.pitch];
        const place=(...args)=>{
          walker.enterAt(...args);
          walker.update(.016);
          cityStreamer.update(walker.worldPos,walker.velocity,walker.lookDir,engine.time,.016);
          prepareCrowdView();
          engine.renderFrame(0,controls);
        };
        try{
          // The east walk sees a different set of trees through its shadow
          // cascades even while looking into the temple. Warm both ends.
          for(const z of [30,21,15,10]){
            place(...summitPoint(0,z),westYaw+Math.PI,Math.atan2(2.65,z-.6));
            await yieldPaint();
          }
          for(const [x,z,pitch] of [[westBay,-46,.22],[westBay,-39.5,.17],[westBay,-33,.047],[0,-27.1,.047]]){
            place(...summitPoint(x,z),westYaw,pitch);
            await yieldPaint();
          }
        }finally{
          place(...saved);
        }
      }
    }
    _mark('precompileShaders');

    // Ask WebGPU to compile the visible materials concurrently for the actual
    // HDR target. A canvas compile would miss the render pass format.
    const pass = engine.post?.scenePass;
    if (!runFullPrecompile && engine.post?.enabled && pass?.compileAsync &&
        P.get('async') === '1' && engine.renderer.backend?.isWebGPUBackend) {
      const renderer = engine.renderer;
      const target = renderer.getRenderTarget(), mrt = renderer.getMRT();
      try {
        await pass.compileAsync(renderer);
      } catch (error) {
        console.warn('Falling back to on-demand material compilation', error);
      } finally {
        renderer.setRenderTarget(target);
        renderer.setMRT(mrt);
      }
      _mark('visiblePipelines');
      setLoading(96, 'Opening the city gates…');
      await yieldPaint();
    }
    // Single clean spawn-pose warmup render + GPU flush
    engine.renderFrame(0, controls);
    if (staged && runFullPrecompile) {
      // The card still has seconds of work in hand here. Who gets control before
      // it is done stands still at the first question the page asks the card.
      await engine.warmTextures(40, 2048 * 2048);
      for (const _ of engine.readPrograms());
      await engine.settled();
      _mark('cardReady');
      engine.renderFrame(0, controls);
      await engine.settled();
    }
    const dev = engine.renderer?.backend?.device;
    if (dev?.queue?.onSubmittedWorkDone) await dev.queue.onSubmittedWorkDone();
    _mark('firstFrameDone');
    setLoading(100, summit ? 'Parthenon' : visiting ? 'Dipylon Gate' : 'Street of the Tripods');
    console.log('[athens] boot timings (ms):', JSON.stringify(_bt));
    walker.eyeBody = people && P.get('hero') !== '0' && P.get('body') !== 'off'
      ? (P.get('body') === 'arms' ? 'arms' : 'full') : null;
    const callHero = walker.callHero = () => bring(()=>import('./game/hero.js')).then(m => m.loadHero({ walker, engine }))
      .then(() => { if (P.get('hero') === '1') walker.setThirdPerson(true); })
      .catch((error) => console.error('[athens] hero', error));
    const heroHere = heroAsked ? callHero() : null;
    if (P.get('practice') === '1' && heroHere) heroHere.then(async () => {
      if (walker.hero?.motion) (await import('./game/hero-practice.js')).practice(walker.hero);
    });
    startWatch.end();
    if (visit) visit.start();
    else loadingEl.style.display = 'none';
    // First control. __READY still means that everything is in: pictures, tests
    // and film wait for it. __REST_READY settles at the same time, and also when
    // something failed to load, so that nobody waits for ever.
    session.reach('playable');
    if (!useGPU) bring(()=>import('./core/lost-picture.js')).then(m => m.watchPicture(engine.renderer.domElement, { save: () => visit?.keep() }));
    window.__PLAYABLE_AT = Math.round(performance.now());
    const complete = () => {
      // Every program is linked: the shader texts may go.
      engine.renderer.getContext().sharedShaders?.close();
      session.reach('ready');
      if (engine.programs) {
        // Kept for the next visit: once now, and once more when the first streets have been walked.
        const keep = async () => {
          const { given, late } = engine.programs.stats;
          if (keep.was === given + late || (!late && !keep.was && shadersOld)) return;
          keep.was = given + late;
          await writePrograms(window.__SHADERS_VERSION, await slowly(packing(engine.programs.rows(shadersOld ?? [])), 3));
        };
        setTimeout(keep, 4000); setTimeout(keep, 120000);
        window.__SHADERS = { stats: engine.programs.stats, pack: () => slowly(packing(engine.programs.log ? engine.programs.drawn(engine.programs.log) : engine.programs.rows())) };
      }
      window.__READY_AT = Math.round(performance.now());
      // Pictures that lie on the card need not lie in the page as well.
      if (engine.light || P.get('rest') === '1') { const go = () => slowly(engine.restPictures(), 3); setTimeout(go, 2500); setInterval(go, 45000); }
    };
    if (staged) {
      const dark = () => visit && (visit.cover || (!visit.veil.hidden && !visit.veil.classList.contains('lift')));
      walker.unseen = dark;
      // The stream takes its mirror once the textures are in.
      const mirror = engine.warmTextures(dark() ? 40 : 3).finally(() => { engine.water.hold = false; });
      const nearestFirst = function* () {
        yield () => engine.readPrograms();
        const at = walker.worldPos, far = ({ area: { x, z, r } }) => Math.hypot(at.x - x, at.z - z) - r;
        for (let left; (left = rest.filter((o) => !o.done)).length;) {
          const next = left.reduce((a, b) => far(a) <= far(b) ? a : b);
          yield next.work; next.done = true;
        }
      };
      const outlying = !rest.length ? null : inSteps(nearestFirst(), { ms: () => dark() ? 30 : session.leisure ? 10 : 5,
        slow: (step, ms, work) => ms > 12 && (window.__SLOW_STEPS ??= []).push([step, Math.round(ms), String(work).match(/grow\w+|port\w+/)?.[0]]) });
      outlying?.catch(() => {});
      // Link what the late pieces need before they are first drawn.
      const settle = async () => {
        await engine.linkPrograms({picture:false});
        // Behind the dark nobody sees a long frame.
        await inSteps([() => engine.readPrograms()], { ms: () => dark() ? 40 : 3 });
        await engine.warmTextures(dark() ? 40 : 3);
        cityStreamer.reIndex();
        engine._shadowsDirty = true;
      };
      window.__REST_READY = Promise.all([later, mirror]).then(async () => {
        // One room at a time, so that the title keeps moving.
        const { entries, maxCached } = interiorStreamer;
        for (let i = 0; i < (entries.length <= maxCached ? entries.length : 2); i++) {
          await yieldPaint();
          if (!interiorStreamer.prewarmNearest(walker.worldPos, 1, false)) break;
        }
        await interiorStreamer.waitForAssets();
        await settle();
        const unlinked = async () => { for (const end = performance.now() + 90000; !engine.allLinked && performance.now() < end;) await new Promise((done) => setTimeout(done, 100)); };
        // He stands there when the dark lifts, not some seconds after.
        await Promise.race([heroHere, new Promise((done) => setTimeout(done, 8000))]);
        // Nor do the people beside him begin as the rough figures that are meant for a distance.
        const rough = () => window.__FOLK?.folk?.unready?.((o) => engine.programReady(o)) ?? [];
        for (const end = performance.now() + 20000; rough().length && performance.now() < end;) await new Promise((done) => setTimeout(done, 30));
        window.__ROUGH = rough();
        if (window.__ROUGH.length) console.warn('[athens] near figures without a shader: ' + window.__ROUGH.join(', '));
        window.__NEAR_AT = Math.round(performance.now());
        // The shaders that come later are those the gate does not need (tools/bake-shaders.mjs looks round there).
        session.around = () => !rest.some((o) => inSight(o.area)) && (engine.allLinked || Math.hypot(walker.worldPos.x - landing[0], walker.worldPos.z - landing[1]) < 60);
        if (outlying) {
          await outlying;
          // He walks by now, so only what has joined is linked, a few meshes at a time.
          const joined = [];
          engine.scene.traverse((o) => { if (o.isMesh && o.geometry && o.material && !engine.converted.has(o)) joined.push(o); });
          while (joined.length) await engine.linkMeshes(joined.splice(0, 6));
          cityStreamer.reIndex();
          engine._shadowsDirty = true;
        }
        await unlinked();
        complete();
      }).catch((error) => console.error('[athens] part of the city did not load', error));
    } else {
      complete();
      // A walk without the title page never took the staged way above: its
      // textures would otherwise reach the card at first sight.
      window.__REST_READY = startInWalk ? engine.warmTextures() : Promise.resolve();
    }

    // Retain deferred preparation for orbital starts and smaller caches.
    interiorStreamer.startIdlePrewarm(
      () => walker.worldPos,
      () => walker.velocity.lengthSq() < 0.04 && walker.keys.size === 0
    );

    // Diegetic context-pill updater (throttled to ~12 Hz, mutates DOM only when target changes!)
    let lastContextUpdateMs = 0;
    const renderContextPill = (target) => {
      if (!contextPillEl || !reticleEl) return;
      if (!hudVisible || !walker.active || !target) {
        if (lastContextKey !== '') {
          lastContextKey = '';
          reticleEl.classList.remove('focused');
          contextPillEl.classList.remove('visible', 'door');
        }
        return;
      }
      const distRound = Math.round(target.dist);
      const nextKey = target.kind === 'door'
        ? `door:${target.id}:${target.isOpen ? 1 : 0}`
        : `lm:${target.name}:${distRound}`;
      if (nextKey === lastContextKey) return;
      lastContextKey = nextKey;

      reticleEl.classList.add('focused');
      contextPillEl.textContent = '';

      if (target.kind === 'door') {
        const kbd = document.createElement('kbd');
        kbd.textContent = walker.activeInputDevice === 'gamepad' ? 'X' : 'E';
        const txt = document.createElement('span');
        txt.textContent = target.prompt;
        contextPillEl.appendChild(kbd);
        contextPillEl.appendChild(txt);
        contextPillEl.classList.add('visible', 'door');
      } else {
        const title = document.createElement('strong');
        const place = visit?.labelFor(target);
        title.textContent = place?.name ?? target.name.replace(/ *\(.*\)/, '');
        const meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = place ? '' : `· ${target.completed.replace(/ *\(.*\)/, '')}`;
        const distSpan = document.createElement('span');
        distSpan.className = 'dist';
        distSpan.textContent = `${distRound}m`;
        contextPillEl.appendChild(title);
        contextPillEl.appendChild(meta);
        contextPillEl.appendChild(distSpan);
        contextPillEl.classList.remove('door');
        contextPillEl.classList.add('visible');
      }
    };

    let meanFrameMs = 1000/60;
    const even = evenTime(), asked = new URLSearchParams(location.search), beat = asked.get('beat') === '0' ? null : steadyBeat();
    const between = beat && asked.get('between') !== '0' && engine.post?.enabled && engine.renderer.renderSteps ? betweenPictures({
      begin(stamp, n) { engine.post.hold = frameShare.spares = n > 1; return playSteps(0, stamp); },
      show(share) { engine.post.show(share); },
      later: afterPaint(),
      spare(left) { frameShare.spend(left); },
    }) : null;
    engine.between = between;
    // The browser's own time of the picture, not the moment this code happens to run: that comes now earlier, now later, and he would jerk.
    const loop = (stamp = performance.now()) => {
      requestAnimationFrame(loop);
      if (loopPaused) {
        between?.rest();
        prevNow = stamp;
        return;
      }
      if (between) { engine.post.strain = between.strain; between.refresh(stamp); return; }
      if (beat && !beat.plays(stamp)) return;
      const began = performance.now();
      playFrame(0, stamp);
      beat?.took(performance.now() - began);
    };
    // One frame of play. Tests pass their own length of time.
    const playFrame = window.__playStep = (forced = 0, now = performance.now()) => {
      between?.rest();
      if (engine.post) engine.post.hold = false;
      frameShare.spares = false;
      for (const _ of playSteps(forced, now));
    };
    // The same in pieces, for between.js. Each yield names the piece that comes next.
    function* playSteps(forced, now) {
      const elapsed = forced ? forced * 1000 : Math.max(1, now - prevNow);
      const dt = forced ? Math.min(forced, 0.1) : Math.min(even.step(elapsed / 1000), 0.1);
      prevNow = now;
      // Keep the physics cap independent from the displayed frame rate.
      if (elapsed > 0) meanFrameMs += .1 * (elapsed - meanFrameMs);

      if (walker.active) {
        walker.update(dt);
      } else {
        if (keys.size > 0 && !mapOverlay.isOpen && !story.open) {
          const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 160 : 42) * dt;
          engine.camera.getWorldDirection(fwd);
          right.crossVectors(fwd, engine.camera.up).normalize();
          move.set(0, 0, 0);
          if (keys.has('KeyW')) move.addScaledVector(fwd, speed);
          if (keys.has('KeyS')) move.addScaledVector(fwd, -speed);
          if (keys.has('KeyD')) move.addScaledVector(right, speed);
          if (keys.has('KeyA')) move.addScaledVector(right, -speed);
          if (keys.has('KeyE')) move.y += speed;
          if (keys.has('KeyQ')) move.y -= speed;
          engine.camera.position.add(move);
          controls.target.add(move);
          // Keyboard-only smooth orbit rotation & `-`/`=` zoom in Lookout mode!
          if (keys.has('ArrowLeft') || keys.has('ArrowRight') || keys.has('ArrowUp') || keys.has('ArrowDown')) {
            const offset = engine.camera.position.clone().sub(controls.target);
            const sph = new THREE.Spherical().setFromVector3(offset);
            const rotSpd = 1.35 * dt;
            if (keys.has('ArrowLeft'))  sph.theta += rotSpd;
            if (keys.has('ArrowRight')) sph.theta -= rotSpd;
            if (keys.has('ArrowUp'))    sph.phi = Math.max(0.12, sph.phi - rotSpd * 0.8);
            if (keys.has('ArrowDown'))  sph.phi = Math.min(Math.PI * 0.49, sph.phi + rotSpd * 0.8);
            offset.setFromSpherical(sph);
            engine.camera.position.copy(controls.target).add(offset);
          }
          if (keys.has('Minus') || keys.has('Equal')) {
            const offset = engine.camera.position.clone().sub(controls.target);
            const scale = keys.has('Minus') ? (1 + 1.15 * dt) : (1 - 1.15 * dt);
            offset.multiplyScalar(scale);
            if (offset.length() >= 2.5 && offset.length() <= 10000) {
              engine.camera.position.copy(controls.target).add(offset);
            }
          }
          // Prevent dipping below real ground surface
          const [wx, wz] = engine.floatingOrigin.localToWorldXZ(engine.camera.position.x, engine.camera.position.z);
          const minH = heightAt(wx, wz) + 2.0;
          if (engine.camera.position.y < minH) engine.camera.position.y = minH;
        }
        controls.update();
        walker.update(dt);
      }

      const near = detail.update(elapsed/1000, engine.post?.strained ? 1 : 0);
      if (near !== cityStreamer.detailScale) {
        cityStreamer.detailScale = near;
        for (const s of wallStreams) s.reach = engine.farDetail ? 2.5 : near;
      }
      yield 'streets';
      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, dt);
      story.update(dt, hudVisible && !mapOverlay.isOpen && !helpOpen && !visit?.modal);
      yield 'visit';
      visit?.update(dt);
      yield 'people';
      if(people)stepResidents(engine.time, dt, walker.worldPos, Boolean(story.playback || story.lesson), story.actor);
      livingTraffic?.update(engine.time, dt, walker.worldPos, walker.active);
      microScatter?.update(walker.worldPos, walker.active);
      yield 'world';
      frameShare.open();
      try { yield* engine.frameSteps(dt, controls); } finally { frameShare.close(); }
      yield 'after';
      visit?.afterRender();

      const iStats = interiorStreamer.stats;
      const cStats = cityStreamer.stats;

      // Update spatial procedural soundscape (~10 Hz internal throttle) + live 406 BCE map marker if open
      audio.update(walker.worldPos, walker.lookDir, {
        insideInterior: insideTemple || Boolean(iStats.insideBuilding),
        insideTemple,
        solarHour: engine.dateSpec?.localSolarHour ?? 12.0,
        altitudeAboveGround: cStats.altitudeAboveGround,
        rainIntensity: WEATHER_UNIFORMS.rainIntensity.value,
      });
      mapOverlay.updateGuide(walker.worldPos,walker.lookDir,hudVisible&&walker.active&&!helpOpen);
      if (mapOverlay.isOpen) {
        mapOverlay.render(walker.worldPos, walker.lookDir);
      }

      // Update diegetic Walk Mode reticle & compact HUD (~12 Hz)
      if (hudVisible && now - lastContextUpdateMs >= 80) {
        lastContextUpdateMs = now;
        syncHudNow();
      }
    }
    window.__playPieces = playSteps;
    syncHudNow = () => {
      if (!hudVisible) return;
      if (walker.active) {
        renderContextPill(story.open || story.near || mapOverlay.isOpen || helpOpen || visit?.modal ? null : walker.getLookTarget());
      } else if (contextPillEl) {
        contextPillEl.classList.remove('visible', 'door');
      }
      if (!hudEl) return;
      const iStats = interiorStreamer.stats;
      const cStats = cityStreamer.stats;
      const [wx, wz] = engine.floatingOrigin.localToWorldXZ(engine.camera.position.x, engine.camera.position.z);
      const { lat, lon } = enuToWGS84(wx, wz);
      const sun = engine.skyState?.sun;
      const modeTag = walker.active
        ? (walker.isCrouching ? 'CROUCH' : (walker.thirdPerson ? '3RD-WALK' : '1ST-WALK'))
        : (cStats.tierMode === 'street' ? 'STREET CAM' : 'LOOKOUT');
      const nearDoor = interiorStreamer.getNearestDoorInfo(walker.worldPos, 7.0);
      const doorKey = walker.activeInputDevice === 'gamepad' ? 'X' : 'E';
      const doorHint = iStats.insideBuilding
        ? ` · Inside: ${iStats.insideBuilding.split('—')[0].trim()}`
        : (nearDoor ? ` · [${doorKey}] ${nearDoor.isOpen ? 'Close' : 'Enter'} ${nearDoor.shortName}` : '');
      const inputTag = walker.activeInputDevice === 'gamepad' ? ' [PAD]' : '';
      // Compact <= 415px bottom-left HUD so it NEVER overlaps bottom-right #walk-hint at 1280x720!
      hudEl.textContent =
        `ATHENS 406 BCE [${engine.backendName}] ${(1000/meanFrameMs).toFixed(1)} FPS · ${modeTag}${inputTag}\n` +
        `ENU (${wx.toFixed(0)}E, ${engine.camera.position.y.toFixed(0)}m, ${(-wz).toFixed(0)}N) · ${lat.toFixed(4)}°N ${lon.toFixed(4)}°E\n` +
        `Sun az ${sun?.azimuthDeg.toFixed(0)}° alt ${sun?.altitudeDeg.toFixed(0)}°${doorHint}`;
    };
    syncHudNow();
    loop();
  } catch (err) {
    console.error('[athens] boot failed:', err);
    startWatch.end();
    startFailed(document.querySelector('.loading-wait') ?? loadingEl, loadingTextEl);
  }
}

boot();
