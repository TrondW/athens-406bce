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
import { buildAthensCrowds, waitForCitizenScans } from './living/crowds.js';
import { CAMERA_BOOKMARKS } from './data/monuments_406bce.js';
import { POLYCHROMY_LEVEL } from './materials/marble.js';
import { loadAllPbrSets } from './materials/pbr_textures.js';
import { enuToWGS84 } from './geo/enu.js';

const P = new URLSearchParams(location.search);
const loadingEl = document.getElementById('loading');
const hudEl = document.getElementById('hud');
const timeSlider = document.getElementById('solar-hour');
const timeLabel = document.getElementById('solar-label');
const polyBtn = document.getElementById('poly-toggle');
const bookmarkBar = document.getElementById('bookmarks');

function formatHour(h) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

async function boot() {
  try {
    loadingEl.textContent = 'Initializing WebGPU & loading real Attica Copernicus DEM…';
    const engine = new AthensWebGPUEngine({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    await engine.init();
    await Promise.all([loadAthensTerrain(), loadAllPbrSets()]);

    loadingEl.textContent = 'Building 30×30 km Attica terrain, Themistoclean Wall, neighborhoods & living citizens…';
    engine.addWorld(buildAtticaTerrainGroup());
    const monumentsGroup = buildAthens406BCEMonuments();
    engine.addWorld(monumentsGroup);
    const acropolisGroup = buildAcropolisLookDev();
    engine.addWorld(acropolisGroup);
    engine.addWorld(buildAthensFortifications());
    const roadsGroup = buildAthensRoadsAndWaterworks();
    engine.addWorld(roadsGroup);
    const { group: cityGroup, houseCount } = buildAthensNeighborhoods();
    engine.addWorld(cityGroup);
    const livingPropsGroup = buildAthensLivingProps();
    engine.addWorld(livingPropsGroup);
    const { group: crowdGroup, citizenCount } = buildAthensCrowds(engine, {
      roads: roadsGroup,
      acropolis: acropolisGroup,
      livingProps: livingPropsGroup,
      monuments: monumentsGroup,
    });
    engine.addWorld(crowdGroup);
    engine.cityStats = { houseCount, citizenCount };

    const controls = new OrbitControls(engine.camera, engine.renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 12000;
    controls.minDistance = 2.0;

    let activeBookmark = CAMERA_BOOKMARKS[0];
    const applyBookmark = (id) => {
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
        engine.setSolarHour(bm.solarHour);
        if (timeSlider) timeSlider.value = String(bm.solarHour);
        if (timeLabel) timeLabel.textContent = formatHour(bm.solarHour);
      }
      document.querySelectorAll('#bookmarks button').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.id) === bm.id);
      });
    };

    // Populate camera bookmark buttons
    if (bookmarkBar) {
      for (const bm of CAMERA_BOOKMARKS) {
        const btn = document.createElement('button');
        btn.dataset.id = String(bm.id);
        btn.textContent = `${bm.id}. ${bm.name.split('(')[0].trim()}`;
        btn.title = bm.name;
        btn.addEventListener('click', () => applyBookmark(bm.id));
        bookmarkBar.appendChild(btn);
      }
    }

    // Time-of-day slider (Summer 406 BCE)
    if (timeSlider) {
      timeSlider.addEventListener('input', () => {
        const h = Number(timeSlider.value);
        engine.setSolarHour(h);
        if (timeLabel) timeLabel.textContent = formatHour(h);
      });
    }

    // Authentic 2023 Verri/Brinkmann Polychromy toggle
    let polyOn = true;
    const setPolychromy = (on) => {
      polyOn = !!on;
      POLYCHROMY_LEVEL.value = polyOn ? 1.0 : 0.0;
      if (polyBtn) polyBtn.textContent = polyOn ? 'Polychromy: 406 BCE Painted' : 'Polychromy: Bare Marble';
    };
    if (polyBtn) polyBtn.addEventListener('click', () => setPolychromy(!polyOn));
    setPolychromy(P.get('polychromy') !== '0');

    // Apply initial bookmark or URL params
    applyBookmark(P.get('view') || P.get('shot') || 1);
    if (P.get('hour')) {
      const h = Number(P.get('hour'));
      engine.setSolarHour(h);
      if (timeSlider) timeSlider.value = String(h);
      if (timeLabel) timeLabel.textContent = formatHour(h);
    }

    // Keyboard navigation (WASD + Q/E fly, 1-9 bookmarks, P polychromy)
    const keys = new Set();
    window.addEventListener('keydown', (e) => {
      if (e.key >= '1' && e.key <= '9') applyBookmark(Number(e.key));
      else if (e.key === 'p' || e.key === 'P') setPolychromy(!polyOn);
      else keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    window.addEventListener('resize', () => engine.resize(window.innerWidth, window.innerHeight));

    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const move = new THREE.Vector3();
    let prevNow = performance.now();

    // Expose deterministic hooks for headless WebGPU visual verification
    window.__ATHENS = engine;
    window.__setBookmark = (id) => { applyBookmark(id); engine.renderFrame(0, controls); };
    window.__setHour = (h) => { engine.setSolarHour(h); engine.renderFrame(0, controls); };
    window.__setPolychromy = (on) => { setPolychromy(on); engine.renderFrame(0, controls); };

    // Ensure all async Public Domain museum scans, Poly Haven photogrammetry cliffs, citizens & props finish before ready
    await Promise.all([
      waitForMuseumScans(),
      waitForAcropolisAssets(),
      waitForCitizenScans(),
      waitForPropModels(),
      waitForFloraModels(),
    ]);

    // Warm up 2 frames before signaling ready
    engine.renderFrame(0, controls);
    engine.renderFrame(0, controls);
    loadingEl.style.display = 'none';
    window.__READY = true;

    let fpsSmooth = 60;
    const loop = () => {
      requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min((now - prevNow) / 1000, 0.1);
      prevNow = now;
      if (dt > 0) fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;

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
      engine.renderFrame(dt, controls);

      if (hudEl) {
        const [wx, wz] = engine.floatingOrigin.localToWorldXZ(engine.camera.position.x, engine.camera.position.z);
        const { lat, lon } = enuToWGS84(wx, wz);
        const sun = engine.skyState?.sun;
        hudEl.textContent =
          `ATHENS · SUMMER 406 BCE (Ol. 93.3)  [${engine.backendName}]  ${fpsSmooth.toFixed(0)} FPS  |  ${houseCount} Oikiai · ${citizenCount} Citizens\n` +
          `View: ${activeBookmark.name}\n` +
          `ENU: (${wx.toFixed(0)}E, ${engine.camera.position.y.toFixed(0)}m, ${(-wz).toFixed(0)}N)  WGS84: ${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E\n` +
          `Sun 406 BCE: az ${sun?.azimuthDeg.toFixed(1)}°  alt ${sun?.altitudeDeg.toFixed(1)}°  |  Keys: 1-9 Views · WASD/QE Fly · P Polychromy`;
      }
    };
    loop();
  } catch (err) {
    console.error('[athens] boot failed:', err);
    loadingEl.textContent = `Boot error: ${err?.message || err}`;
  }
}

boot();
