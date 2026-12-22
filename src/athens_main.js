import {buildPhaleronApproach} from './city/phaleron-approach.js';
import {buildSurveyFortifications,buildSacredWayExtension,reserveSurveyCorridors} from './city/survey-fortifications.js';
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
import {createCivicGrowth} from './world/civic-growth.js';
import {buildStoneStreets} from './city/stone-streets.js';
import {buildPublicPlaces} from './city/public-places.js';
import {createSmallKit} from './world/small-kit.js';
import {plantingClearance} from './world/house-clearance.js';
import { loadAthensTerrain, heightAt, SEA_LEVEL } from './world/athens_heightfield.js';
import { buildAtticaTerrainGroup } from './world/athens_terrain_mesh.js';
import { buildAthens406BCEMonuments } from './world/athens_monuments.js';
import { buildAcropolisLookDev, waitForAcropolisAssets } from './world/athens_acropolis_detail.js';
import { waitForMuseumScans } from './world/athens_sculptures.js';
import { waitForFloraModels } from './world/athens_flora.js';
import { shadeBoulderSoil,shadeGroveSoil } from './world/street-flora.js';
import { buildIlissosShore } from './world/ilissos-shore.js';
import { buildAthensFortifications } from './city/themistoclean_wall.js';
import { buildAthensRoadsAndWaterworks } from './city/athens_roads.js';
import { buildAthensNeighborhoods } from './city/athens_neighborhoods.js';
import { buildAthensLivingProps, waitForPropModels } from './city/athens_living_props.js';
import { queryNearestRoad } from './city/athens_master_plan.js';
import { buildAthensCrowds, waitForCitizenScans } from './living/crowds.js';
import { cityPopulation } from './living/population.js';
import { buildAthensMicroScatterAndDecals } from './world/athens_micro_scatter.js';
import { StreetWalkerController } from './core/walker_controller.js';
import { AthensCollisionWorld } from './core/collision_world.js';
import { AthensAudioEngine } from './core/athens_audio.js';
import { bakeCityGIProbeVolume } from './core/gi_probes.js';
import { AthensWeatherAndNightSystem, WEATHER_UNIFORMS } from './core/weather_system.js';
import { AthensMapOverlay } from './ui/athens_map_overlay.js';
import { AthensInteriorStreamer } from './streaming/interior_streamer.js';
import { AthensCityStreamer } from './streaming/city_streamer.js';
import { CAMERA_BOOKMARKS } from './data/monuments_406bce.js';
import { POLYCHROMY_LEVEL } from './materials/marble.js';
import { preloadCitySurfaces } from './materials/pbr_textures.js';
import { glSurfaceSets } from './materials/gl-finish.js';
import { enuToWGS84 } from './geo/enu.js';

const P = new URLSearchParams(location.search);
if (P.get('review')?.startsWith('city-')) performance.setResourceTimingBufferSize?.(2048);
// The character build remains available without changing the city or the save.
const surveyMode=P.get('survey')==='1';
const population = surveyMode?{people:false,animals:false}:cityPopulation(P);
const { people, animals } = population;
document.body.classList.toggle('architecture',!people);
const loadingEl = document.getElementById('loading');
const loadingTextEl = document.getElementById('loading-text');
const loadingBarEl = document.getElementById('loading-bar');
const setLoading = (pct, msg) => {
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
    const Engine=useGPU?(await import('./core/webgpu_engine.js')).AthensWebGPUEngine:
      (await import('./core/gl-engine.js')).AthensGLEngine;
    const engine = new Engine({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    await Promise.all([engine.init(), loadAthensTerrain()]);
    if(P.get('review')?.startsWith('city-')){
      // Device validation failures can invalidate entire frames without
      // throwing a page exception. Capture even those from the first draw.
      const errors=window.__REVIEW_GPU_ERRORS=new Set();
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
    const terrainGroup=buildAtticaTerrainGroup();
    engine.addWorld(terrainGroup,{outsideTemple:true});
    const soil=terrainSurface(terrainGroup.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position,heightAt);
    _mark('buildTerrain');
    const monumentsGroup = buildAthens406BCEMonuments(await templeLight,await metopes,await pallas,soil,await templeSky,
      {waterBasin:P.get('naos')==='water',reserveSurveyCorridors:surveyMode?reserveSurveyCorridors:undefined});
    engine.addWorld(monumentsGroup);
    const updateTemple=chamberVisibility(monumentsGroup);
    let insideTemple=false;
    engine.onUpdate(()=>{
      const camera=engine.camera.position, origin=engine.worldRoot.position;
      const lens=engine.renderer.domElement.height*engine.camera.projectionMatrix.elements[5]*.5;
      insideTemple=updateTemple(camera.x-origin.x,camera.y-origin.y,camera.z-origin.z,lens);
    });
    _mark('buildMonuments');
    const acropolisGroup = buildAcropolisLookDev();
    engine.addWorld(acropolisGroup,{outsideTemple:true});
    _mark('buildAcropolis');
    if(!surveyMode)engine.addWorld(buildAthensFortifications(soil),{outsideTemple:true});
    const roadsGroup = surveyMode?buildSurveyFortifications((x,z)=>atticaGround(x,z,soil)):buildAthensRoadsAndWaterworks(await frontLight);
    if(!surveyMode)roadsGroup.add(buildSacredWayExtension(soil,roadsGroup.getObjectByName('road-sacred_way')));
    if(!surveyMode&&P.get('phaleron')==='1'){
      roadsGroup.add(buildPhaleronApproach(soil,roadsGroup.getObjectByName('road-itonian_road')));
    }
    engine.addWorld(roadsGroup,{outsideTemple:true});
    _mark('buildWallsAndRoads');
    const { group: cityGroup, houseCount } = surveyMode?{group:new THREE.Group(),houseCount:0}:buildAthensNeighborhoods();
    if(!useGPU){
      shadeGroveSoil();
      shadeBoulderSoil(terrainGroup.getObjectByName('attica-grounded-limestone-boulders'));
    }
    engine.addWorld(buildIlissosShore(soil),{outsideTemple:true});
    engine.addWorld(cityGroup,{outsideTemple:true});
    if(!surveyMode){
      const paving=engine.addWorld(buildStoneStreets(soil),{outsideTemple:true});
      const places=engine.addWorld(buildPublicPlaces(soil),{outsideTemple:true});
      engine.onUpdate(()=>{
        const x=engine.camera.position.x-engine.worldRoot.position.x,z=engine.camera.position.z-engine.worldRoot.position.z;
        paving.userData.update(x,z);places.userData.update(x,z);
      });
    }
    _mark('buildNeighborhoods');
    const livingPropsGroup = surveyMode?new THREE.Group():buildAthensLivingProps(roadsGroup, population);
    engine.addWorld(livingPropsGroup,{outsideTemple:true});
    _mark('buildLivingProps');
    const { group: crowdGroup, citizenCount, walkableHeightAt, residents, stepResidents, prepareCrowdView } = buildAthensCrowds(engine, {
      roads: roadsGroup,
      acropolis: acropolisGroup,
      livingProps: livingPropsGroup,
      monuments: monumentsGroup,
      neighborhoods: cityGroup,
    }, population);
    if(people)engine.addWorld(crowdGroup);
    let livingTraffic;
    if (animals) {
      const [{ buildAthensLivingTraffic }, dove] = await Promise.all([
        import('./living/living_traffic.js'), fetch('/src/data/rock-dove.bin'),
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

    // Scalable Predictive Interior Streamer (LRU-cached enterable Classical Attic houses & workshops!)
    const interiorStreamer = new AthensInteriorStreamer(engine.worldRoot, { enabled:!surveyMode, maxCached: 8, people, frontLight:await frontLight });
    engine.setRooms?.(interiorStreamer.entries);
    interiorStreamer.onDoorEvent(({ action, source }) => {
      audio.playDoorSound(action === 'open', source);
    });

    // Citywide Spatial-Hashed 2.5D Solid Collision & 3rd-Person Spring-Arm Raycast Engine
    const collisionWorld = new AthensCollisionWorld();
    if(surveyMode)roadsGroup.userData.populateCollision(collisionWorld);
    else {
      collisionWorld.populateNeighborhoodHouses(cityGroup.userData?.houseColliders, interiorStreamer.entries);
      collisionWorld.populateNeighborhoodHouses(cityGroup.userData?.siteBases);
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
    const marketFloor = window.__REVIEW_GPU_ERRORS ? (x,z,support)=>{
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
    console.log(`[collisions] indexed ${collisionWorld.staticCount} solid colliders (+${livingTraffic?.cartCount ?? 0} dynamic ox-carts) across Athens`);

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
      window.__CIVIC_GROWTH=growth;
    }
    // Dynamic Mediterranean Weather (Clear / Golden Mist / Rain & Wet Puddles) + Zero-Extra-Shader Night Brazier Lights
    const weather = new AthensWeatherAndNightSystem(engine, interiorStreamer);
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
    const getSurfaceType = (wx, wz) => {
      if (interiorStreamer.getInteriorFloorY(wx, wz) !== null) return 'interior';
      // Acropolis marble summit & paved rotunda plaza
      if (wx > -185 && wx < 95 && wz > -105 && wz < 55 && heightAt(wx, wz) > 132) return 'stone';
      if (fantasy && Math.hypot(wx - 340, wz - 265) < 22) return 'stone';
      const road = queryNearestRoad(wx, wz);
      if (road && road.clearance <= 1.2) return 'stone';
      return 'dirt';
    };

    // Interactive 406 BCE Classical Athens Map Overlay (`N` / `Tab` — click or Arrows/D-Pad + Enter/A!)
    let walkerRef = null, story = null;
    let helpOpen = false;
    let syncHudNow = () => {};
    const mapOverlay = new AthensMapOverlay({
      onFastTravel: (wx, wz, yaw) => {
        if (walkerRef) walkerRef.enterAt(wx, wz, yaw, -0.02);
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
      getWalkableY: walkableHeightAt,
      getInteriorFloorY: (wx, wz) => interiorStreamer.getInteriorFloorY(wx, wz),
      getNearestDoor: (pos, maxDist) => interiorStreamer.getNearestDoorInfo(pos, maxDist),
      getSurfaceType,
      collisionWorld,
      isModalOpen: () => mapOverlay.isOpen || story?.open || helpOpen,
    });
    walkerRef = walker;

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
      if (!story?.talk()) interiorStreamer.toggleNearestDoor(wPos, lDir);
      syncHudNow();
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

    walker.onGamepadAction((act) => {
      if (story.open) return story.gamepad(act);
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
    window.addEventListener('resize', () => engine.resize(window.innerWidth, window.innerHeight));

    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const move = new THREE.Vector3();
    let prevNow = performance.now();
    let loopPaused = false;

    // Expose deterministic hooks for headless WebGPU visual verification, street walking & interior streaming
    engine.getHour = () => engine.dateSpec?.localSolarHour ?? 12.0;
    window.__ATHENS = engine;
    window.__getHour = engine.getHour;
    window.__WALKER = walker;
    window.__SONG = story;
    window.__COLLISIONS = collisionWorld;
    window.__STREAMER = cityStreamer;
    window.__INTERIORS = interiorStreamer;
    window.__AUDIO = audio;
    window.__WEATHER = weather;
    window.__MAP = mapOverlay;
    window.__setWeather = (mode) => {
      const p = weather.setWeather(mode, { instant: true });
      weather.update(engine.time, 0);
      engine.renderFrame(0, controls);
      return p;
    };
    window.__heightAt = heightAt;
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
    window.__setHudVisible = (on) => {
      hudVisible = Boolean(on);
      story.hud.hidden = !on;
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
        setSolarTime(eastDoor?9:(summit||people?15.25:17.75));
      }
      if (atSpot) {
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
      interiorStreamer.prepareStreetArrival(walker.worldPos);
    }

    const yieldPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    setLoading(62, summit ? 'Opening the Parthenon…' : 'Opening the market…');
    await yieldPaint();

    // Ensure all async PBR textures, Public Domain museum scans, Poly Haven photogrammetry cliffs, citizens & props finish before ready
    await Promise.all([
      pbrPromise,
      festival.ready,
      waitForMuseumScans(),
      waitForAcropolisAssets(),
      people ? waitForCitizenScans() : null,
      waitForPropModels(),
      waitForFloraModels(),
      walker.active ? interiorStreamer.waitForAssets() : Promise.resolve(),
    ]);
    _mark('waitAllAssets');

    // If launching in Street Walk near Tripods, flush loaded GLBs into flanking interiors BEFORE first frame!
    if (walker.active) {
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
      await engine.precompileShaders(prepareCrowdView);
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
    const dev = engine.renderer?.backend?.device;
    if (dev?.queue?.onSubmittedWorkDone) await dev.queue.onSubmittedWorkDone();
    _mark('firstFrameDone');
    setLoading(100, summit ? 'Parthenon' : 'Street of the Tripods');
    console.log('[athens] boot timings (ms):', JSON.stringify(_bt));
    loadingEl.style.display = 'none';
    window.__READY = true;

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
        title.textContent = target.name;
        const meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = `· ${target.completed} · ${target.district}`;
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
    const loop = () => {
      requestAnimationFrame(loop);
      if (loopPaused) {
        prevNow = performance.now();
        return;
      }
      const now = performance.now();
      const elapsed = now - prevNow;
      const dt = Math.min(elapsed / 1000, 0.1);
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

      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, dt);
      story.update(dt, hudVisible && !mapOverlay.isOpen && !helpOpen);
      if(people)stepResidents(engine.time, dt, walker.worldPos, Boolean(story.playback || story.lesson), story.actor);
      livingTraffic?.update(engine.time, dt, walker.worldPos, walker.active);
      microScatter?.update(walker.worldPos, walker.active);
      engine.renderFrame(dt, controls);

      const iStats = interiorStreamer.stats;
      const cStats = cityStreamer.stats;

      // Update spatial procedural soundscape (~10 Hz internal throttle) + live 406 BCE map marker if open
      audio.update(walker.worldPos, walker.lookDir, {
        insideInterior: insideTemple || Boolean(iStats.insideBuilding),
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
    };
    syncHudNow = () => {
      if (!hudVisible) return;
      if (walker.active) {
        renderContextPill(story.open || story.near || mapOverlay.isOpen || helpOpen ? null : walker.getLookTarget());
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
    setLoading(100, `Boot error: ${err?.message || err}`);
  }
}

boot();
