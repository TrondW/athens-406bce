// Living Golden Age Athens (Summer 406 BCE) — Main WebGPU Entry Point
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AthensWebGPUEngine } from './core/webgpu_engine.js';
import { loadAthensTerrain, heightAt } from './world/athens_heightfield.js';
import { buildAtticaTerrainGroup } from './world/athens_terrain_mesh.js';
import { buildAthens406BCEMonuments } from './world/athens_monuments.js';
import { buildAcropolisLookDev, waitForAcropolisAssets } from './world/athens_acropolis_detail.js';
import { waitForMuseumScans } from './world/athens_sculptures.js';
import { waitForFloraModels } from './world/athens_flora.js';
import { buildAthensFortifications } from './city/themistoclean_wall.js';
import { buildAthensRoadsAndWaterworks } from './city/athens_roads.js';
import { buildAthensNeighborhoods } from './city/athens_neighborhoods.js';
import { buildAthensLivingProps, waitForPropModels } from './city/athens_living_props.js';
import { queryNearestRoad } from './city/athens_master_plan.js';
import { buildAthensCrowds, waitForCitizenScans } from './living/crowds.js';
import { buildAthensLivingTraffic } from './living/living_traffic.js';
import { buildAthensMicroScatterAndDecals } from './world/athens_micro_scatter.js';
import { StreetWalkerController } from './core/walker_controller.js';
import { AthensAudioEngine } from './core/athens_audio.js';
import { bakeCityGIProbeVolume } from './core/gi_probes.js';
import { AthensWeatherAndNightSystem, WEATHER_UNIFORMS } from './core/weather_system.js';
import { AthensMapOverlay } from './ui/athens_map_overlay.js';
import { AthensInteriorStreamer } from './streaming/interior_streamer.js';
import { AthensCityStreamer } from './streaming/city_streamer.js';
import { CAMERA_BOOKMARKS } from './data/monuments_406bce.js';
import { POLYCHROMY_LEVEL } from './materials/marble.js';
import { loadAllPbrSets } from './materials/pbr_textures.js';
import { enuToWGS84 } from './geo/enu.js';

const P = new URLSearchParams(location.search);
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
const mapBtn = document.getElementById('map-toggle');
const audioBtn = document.getElementById('audio-toggle');
const helpBtn = document.getElementById('help-toggle');
const helpDrawerEl = document.getElementById('help-drawer');
const walkFastTravelBar = document.getElementById('walk-fast-travel');
const bookmarkBar = document.getElementById('bookmarks');
const reticleEl = document.getElementById('walk-reticle');
const contextPillEl = document.getElementById('context-pill');
const walkHintEl = document.getElementById('walk-hint');

// 9 Curated First-Person Street-Walk Fast-Travel Drops (eye-level ENU + verified heading toward each landmark)
const WALK_FAST_TRAVEL = [
  { id: 'tripods',      label: 'Tripods',      title: 'Street of the Tripods & Enterable Houses', x:  220.5, z:   52.0, yaw: -0.08, pitch: -0.02 },
  { id: 'parthenon',    label: 'Parthenon',    title: 'Acropolis Summit — Parthenon West Front',  x:  -78.0, z:  -16.0, yaw: -1.79, pitch:  0.05 },
  { id: 'propylaea',    label: 'Propylaea',    title: 'Panathenaic Ramp & Propylaea Gateway',     x: -188.0, z:  -30.0, yaw: -1.71, pitch:  0.08 },
  { id: 'agora',        label: 'Agora',        title: 'Classical Agora Open Square & Stoas',      x: -335.0, z: -435.0, yaw:  0.94, pitch:  0.01 },
  { id: 'hephaisteion', label: 'Hephaisteion', title: 'Kolonos Agoraios — Temple of Hephaestus',  x: -430.0, z: -450.0, yaw:  1.41, pitch:  0.06 },
  { id: 'theatre',      label: 'Theatre',      title: '5th-c. Theatre of Dionysus & South Slope', x:  100.0, z:  146.0, yaw:  0.17, pitch:  0.05 },
  { id: 'pnyx',         label: 'Pnyx',         title: 'Pnyx Phase I Democratic Assembly',         x: -632.0, z:    4.0, yaw: -1.38, pitch:  0.03 },
  { id: 'kerameikos',   label: 'Kerameikos',   title: 'Dipylon Gate & Kerameikos Tombs',          x: -664.0, z: -762.0, yaw:  0.64, pitch:  0.02 },
  { id: 'rotunda',      label: 'Rotunda',      title: 'Ilissos Agra Bronze Rotunda Plaza',        x:  314.0, z:  265.0, yaw: -1.57, pitch:  0.06 },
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
    setLoading(12, 'Initializing WebGPU & streaming Attica DEM + PBR textures…');
    // Kick off async PBR texture downloads immediately so 2K/4K JPEGs decode in parallel with WebGPU init & geometry builds!
    const pbrPromise = loadAllPbrSets();
    const engine = new AthensWebGPUEngine({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    await Promise.all([engine.init(), loadAthensTerrain()]);
    bakeCityGIProbeVolume();
    _mark('engineAndTerrainInit');

    setLoading(36, 'Building 30×30 km Attica terrain, 5,285 houses & 2,401 citizens…');
    engine.addWorld(buildAtticaTerrainGroup());
    _mark('buildTerrain');
    const monumentsGroup = buildAthens406BCEMonuments();
    engine.addWorld(monumentsGroup);
    _mark('buildMonuments');
    const acropolisGroup = buildAcropolisLookDev();
    engine.addWorld(acropolisGroup);
    _mark('buildAcropolis');
    engine.addWorld(buildAthensFortifications());
    const roadsGroup = buildAthensRoadsAndWaterworks();
    engine.addWorld(roadsGroup);
    _mark('buildWallsAndRoads');
    const { group: cityGroup, houseCount } = buildAthensNeighborhoods();
    engine.addWorld(cityGroup);
    _mark('buildNeighborhoods');
    const livingPropsGroup = buildAthensLivingProps();
    engine.addWorld(livingPropsGroup);
    _mark('buildLivingProps');
    const { group: crowdGroup, citizenCount, walkableHeightAt } = buildAthensCrowds(engine, {
      roads: roadsGroup,
      acropolis: acropolisGroup,
      livingProps: livingPropsGroup,
      monuments: monumentsGroup,
      neighborhoods: cityGroup,
    });
    engine.addWorld(crowdGroup);
    const livingTraffic = buildAthensLivingTraffic(engine, walkableHeightAt);
    engine.addWorld(livingTraffic.group);
    const microScatter = buildAthensMicroScatterAndDecals(engine, walkableHeightAt);
    engine.addWorld(microScatter.group);
    _mark('buildCrowds');
    engine.cityStats = { houseCount, citizenCount };
    engine.groundAudit = cityGroup.userData?.groundAudit || null;
    engine.monumentGroundAudit = monumentsGroup.userData?.monumentGroundAudit || null;

    // 100% Procedural WebAudio Mediterranean Soundscape (auto-starts on first gesture, M toggles mute)
    const audio = new AthensAudioEngine();

    // Scalable Predictive Interior Streamer (LRU-cached enterable Classical Attic houses & workshops!)
    const interiorStreamer = new AthensInteriorStreamer(engine.worldRoot, { maxCached: 8 });
    interiorStreamer.onDoorEvent(({ action, source }) => {
      audio.playDoorSound(action === 'open', source);
    });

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
      if (Math.hypot(wx - 340, wz - 265) < 22) return 'stone';
      const road = queryNearestRoad(wx, wz);
      if (road && road.clearance <= 1.2) return 'stone';
      return 'dirt';
    };

    // Grounded Street-Level First-Person Walker Controller (`G` Walk, `Click` FPS Look, `Space` Hop, `C` Crouch, `E` Door)
    const walker = new StreetWalkerController(engine, controls, {
      getWalkableY: walkableHeightAt,
      getInteriorFloorY: (wx, wz) => interiorStreamer.getInteriorFloorY(wx, wz),
      getNearestDoor: (pos, maxDist) => interiorStreamer.getNearestDoorInfo(pos, maxDist),
      getSurfaceType,
    });

    walker.onFootstep((surfaceType, isSprinting, isLanding) => {
      audio.playFootstep(surfaceType, isSprinting, isLanding);
    });

    let hudVisible = true;
    let helpOpen = false;
    let activeFastTravelId = null;
    let lastContextKey = '';

    const syncFastTravelButtons = () => {
      if (!walkFastTravelBar) return;
      walkFastTravelBar.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('active', walker.active && btn.dataset.ft === activeFastTravelId);
      });
    };

    const syncWalkOverlays = () => {
      const showWalk = hudVisible && walker.active;
      if (bookmarkBar) {
        // Keep viewport clean & open in Walk Mode (1-9 keys still switch to Orbit bookmarks anytime!)
        bookmarkBar.style.display = (hudVisible && !walker.active) ? '' : 'none';
      }
      if (reticleEl) {
        reticleEl.classList.toggle('visible', showWalk);
        if (!showWalk) reticleEl.classList.remove('focused');
      }
      if (walkHintEl) {
        walkHintEl.classList.toggle('visible', showWalk && !walker.pointerLocked);
      }
      if (!showWalk && contextPillEl) {
        contextPillEl.classList.remove('visible', 'door');
      }
    };

    walker.onModeChange((isWalk) => {
      if (walkBtn) {
        walkBtn.textContent = isWalk ? 'Mode: Street Walk (G: Exit)' : 'Mode: Orbit / Lookout (G: Walk)';
        walkBtn.classList.toggle('active', isWalk);
      }
      if (!isWalk) activeFastTravelId = null;
      syncFastTravelButtons();
      syncWalkOverlays();
    });

    walker.onPointerLockChange(() => {
      syncWalkOverlays();
    });

    walker.onInteract((wPos) => {
      interiorStreamer.toggleNearestDoor(wPos);
    });

    if (walkBtn) {
      walkBtn.addEventListener('click', () => {
        walker.toggle();
        walkBtn.blur();
      });
    }

    // Interactive 406 BCE Classical Athens Map Overlay (`N` key / Map button — click anywhere to walk!)
    const mapOverlay = new AthensMapOverlay({
      onFastTravel: (wx, wz, yaw) => {
        walker.enterAt(wx, wz, yaw, -0.02);
        syncFastTravelButtons();
      },
    });
    if (mapBtn) {
      mapBtn.addEventListener('click', () => {
        const open = mapOverlay.toggle();
        mapBtn.classList.toggle('active', open);
        if (open) mapOverlay.render(walker.worldPos, walker.lookDir);
        mapBtn.blur();
      });
    }

    // Audio mute toggle button (`M`)
    const syncAudioBtn = () => {
      if (!audioBtn) return;
      const muted = audio.isMuted;
      audioBtn.textContent = muted ? 'Sound: Muted (M)' : 'Sound: On (M)';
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
      if (helpDrawerEl) helpDrawerEl.classList.toggle('open', hudVisible && helpOpen);
      if (helpBtn) helpBtn.classList.toggle('active', helpOpen);
    };
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        setHelpOpen(!helpOpen);
        helpBtn.blur();
      });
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
      if (timeSlider) timeSlider.value = String(wrapped.toFixed(1));
      if (timeLabel) timeLabel.textContent = formatHour(wrapped);
      syncLightingPresetHighlight(wrapped);
    };

    const syncWeatherBtn = (mode, preset) => {
      if (!weatherBtn) return;
      const shortLbl = mode === 'rain' ? 'Rain' : (mode === 'mist' ? 'Mist' : 'Clear');
      weatherBtn.textContent = `Weather: ${shortLbl} (R)`;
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
      if (polyBtn) polyBtn.textContent = polyOn ? 'Polychromy: 406 BCE Painted' : 'Polychromy: Bare Marble';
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

    // Keyboard navigation (WASD + Q/E fly in Orbit, 1-9 bookmarks, [ ] solar time, P polychromy, M mute, H help)
    const keys = new Set();
    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'Escape' && mapOverlay.isOpen) {
        mapOverlay.setOpen(false);
        if (mapBtn) mapBtn.classList.remove('active');
        return;
      }
      if (e.key === 'Escape' && helpOpen) {
        setHelpOpen(false);
        return;
      }
      if (e.key >= '1' && e.key <= '9') {
        applyBookmark(Number(e.key));
      } else if ((e.key === 'v' || e.key === 'V') && !e.repeat && walker.active) {
        walker.toggleThirdPerson();
      } else if ((e.key === 'n' || e.key === 'N') && !e.repeat) {
        const open = mapOverlay.toggle();
        if (mapBtn) mapBtn.classList.toggle('active', open);
        if (open) mapOverlay.render(walker.worldPos, walker.lookDir);
      } else if ((e.key === 'p' || e.key === 'P') && !e.repeat) {
        setPolychromy(!polyOn);
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
        weather.cycleWeather();
      } else if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
        audio.toggleMute();
      } else if ((e.key === 'h' || e.key === 'H') && !e.repeat) {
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
    window.__ATHENS = engine;
    window.__WALKER = walker;
    window.__STREAMER = cityStreamer;
    window.__INTERIORS = interiorStreamer;
    window.__AUDIO = audio;
    window.__WEATHER = weather;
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
      engine.renderFrame(0, controls);
      engine.renderFrame(0, controls);
    };
    window.__openInterior = (id) => {
      const entry = interiorStreamer.openAndStreamBuilding(id);
      engine.renderFrame(0, controls);
      return entry ? { id: entry.spec.id, name: entry.spec.name, x: entry.spec.x, y: entry.floorY, z: entry.spec.z, rotY: entry.spec.rotY } : null;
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
    if (startInWalk) {
      activeFastTravelId = 'tripods';
      walker.enterAt(220.5, 52.0, -0.08, -0.02);
      syncFastTravelButtons();
      // Pre-warm the 2 flanking Tripods interiors in parallel with museum/flora asset loads!
      interiorStreamer.prewarmNearest(walker.worldPos, 2, true);
    }

    const yieldPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    setLoading(62, 'Streaming museum scans, photogrammetry flora & PBR textures…');
    await yieldPaint();

    // Ensure all async PBR textures, Public Domain museum scans, Poly Haven photogrammetry cliffs, citizens & props finish before ready
    await Promise.all([
      pbrPromise,
      waitForMuseumScans(),
      waitForAcropolisAssets(),
      waitForCitizenScans(),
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
    livingTraffic.update(engine.time, 0.016, walker.worldPos, walker.active);
    microScatter.update(walker.worldPos, walker.active);

    setLoading(84, 'Compiling WebGPU shaders for Athens (first frame)…');
    await yieldPaint();

    // Optional full 360° 4-quadrant precompile only when explicitly requested via `?precompile=1`
    const runFullPrecompile = P.get('precompile') === '1' && typeof engine.precompileShaders === 'function';
    if (runFullPrecompile) {
      await engine.precompileShaders();
    }
    _mark('precompileShaders');

    // Single clean spawn-pose warmup render + GPU flush
    engine.renderFrame(0, controls);
    const dev = engine.renderer?.backend?.device;
    if (dev?.queue?.onSubmittedWorkDone) await dev.queue.onSubmittedWorkDone();
    _mark('firstFrameDone');
    setLoading(100, 'Ready — welcome to Golden Age Athens (406 BCE)');
    console.log('[athens] boot timings (ms):', JSON.stringify(_bt));
    loadingEl.style.display = 'none';
    window.__READY = true;

    // Zero-stutter idle pre-warm queue: warm remaining Street-of-the-Tripods interiors strictly when idle (>= 1.2s)!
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
        kbd.textContent = 'E';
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

    let fpsSmooth = 60;
    const loop = () => {
      requestAnimationFrame(loop);
      if (loopPaused) {
        prevNow = performance.now();
        return;
      }
      const now = performance.now();
      const dt = Math.min((now - prevNow) / 1000, 0.1);
      prevNow = now;
      if (dt > 0) fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;

      if (walker.active) {
        walker.update(dt);
      } else {
        if (keys.size > 0) {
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
          // Prevent dipping below real ground surface
          const [wx, wz] = engine.floatingOrigin.localToWorldXZ(engine.camera.position.x, engine.camera.position.z);
          const minH = heightAt(wx, wz) + 2.0;
          if (engine.camera.position.y < minH) engine.camera.position.y = minH;
        }
        controls.update();
        walker.update(dt);
      }

      cityStreamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, dt);
      livingTraffic.update(engine.time, dt, walker.worldPos, walker.active);
      microScatter.update(walker.worldPos, walker.active);
      engine.renderFrame(dt, controls);

      const iStats = interiorStreamer.stats;
      const cStats = cityStreamer.stats;

      // Update spatial procedural soundscape (~10 Hz internal throttle) + live 406 BCE map marker if open
      audio.update(walker.worldPos, walker.lookDir, {
        insideInterior: Boolean(iStats.insideBuilding),
        solarHour: engine.dateSpec?.localSolarHour ?? 12.0,
        altitudeAboveGround: cStats.altitudeAboveGround,
        rainIntensity: WEATHER_UNIFORMS.rainIntensity.value,
      });
      if (mapOverlay.isOpen) {
        mapOverlay.render(walker.worldPos, walker.lookDir);
      }

      // Update diegetic Walk Mode reticle & look-at context pill (~12 Hz)
      if (hudVisible && walker.active && now - lastContextUpdateMs >= 80) {
        lastContextUpdateMs = now;
        renderContextPill(walker.getLookTarget());
      }

      if (hudEl && hudVisible) {
        const [wx, wz] = engine.floatingOrigin.localToWorldXZ(engine.camera.position.x, engine.camera.position.z);
        const { lat, lon } = enuToWGS84(wx, wz);
        const sun = engine.skyState?.sun;
        const modeTag = walker.active
          ? (walker.isCrouching ? 'STREET CROUCH' : 'STREET WALK')
          : (cStats.tierMode === 'street' ? 'STREET CAM' : 'LOOKOUT');
        const nearDoor = interiorStreamer.getNearestDoorInfo(walker.worldPos, 7.0);
        const doorHint = iStats.insideBuilding
          ? `  |  Inside: ${iStats.insideBuilding}`
          : (nearDoor ? `  |  [E] ${nearDoor.isOpen ? 'Close' : 'Enter'}: ${nearDoor.shortName}` : '');
        hudEl.textContent =
          `ATHENS · SUMMER 406 BCE (Ol. 93.3)  [${engine.backendName}]  ${fpsSmooth.toFixed(0)} FPS  |  ${modeTag}  |  Interiors: ${iStats.mountedCount}/${iStats.cachedCount} cached\n` +
          `View: ${walker.active ? 'First-Person Street Exploration' : activeBookmark.name}${doorHint}\n` +
          `ENU: (${wx.toFixed(0)}E, ${engine.camera.position.y.toFixed(0)}m, ${(-wz).toFixed(0)}N)  Chunk [${cStats.chunkKey}]  WGS84: ${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E\n` +
          `Sun 406 BCE: az ${sun?.azimuthDeg.toFixed(1)}°  alt ${sun?.altitudeDeg.toFixed(1)}°  |  Keys: G Walk · E Door · C Crouch · Space Hop · [ ] Sun · M Sound · H Help`;
      }
    };
    loop();
  } catch (err) {
    console.error('[athens] boot failed:', err);
    setLoading(100, `Boot error: ${err?.message || err}`);
  }
}

boot();
