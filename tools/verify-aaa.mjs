#!/usr/bin/env node
// Ruthless 12-Shot AAA Photorealism Verification & Photography Suite for Golden Age Athens (406 BCE).
// Captures 12 critical street, walk-in interior, monument & lookout shots at 1440x810 into
// out/aaa_rounds/rN/, measures steady-state HUD & rAF FPS, verifies 0 console/page/HTTP errors,
// builds a crisp 3x4 labeled contact sheet (rN_grid.jpg, 2400x1800), and extracts 1:1 close-up crops.
//
// Usage:
//   node tools/verify-aaa.mjs --round 1
//   node tools/verify-aaa.mjs --round 2 --w 1440 --h 810 --settle-ms 450
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = (k, def = null) => {
  const i = args.indexOf(k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const ROUND = Number(getArg('--round', 1));
const WIDTH = Number(getArg('--w', 1440));
const HEIGHT = Number(getArg('--h', 810));
const SETTLE_MS = Number(getArg('--settle-ms', 480));
const OUT_DIR = path.join(ROOT, 'out', 'aaa_rounds', `r${ROUND}`);
const CROP_DIR = path.join(OUT_DIR, 'crops');
fs.mkdirSync(CROP_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

const SHOTS = [
  {
    id: 1,
    file: '01_tripods_street_eye.png',
    label: '01 · Street of the Tripods (Eye-Level)',
    kind: 'terrainCamera',
    posXZ: [217, 65],
    dy: 2.1,
    targetXZ: [226, 38],
    tdy: 3.1,
    fov: 50,
    hour: 16.1,
  },
  {
    id: 2,
    file: '02_nikias_doorway_walk.png',
    label: '02 · House of Nikias Doorway (Walk Mode)',
    kind: 'walkDoorway',
    interiorId: 'house-of-nikias',
    // R11 (opus-critic): ~12° oblique 3/4 approach (orbit about a doorway pivot 4 m ahead) instead of dead-on CAD elevation
    x: 223.41,
    z: 44.6,
    yaw: -1.21,
    pitch: -0.02,
    hour: 15.8,
  },
  {
    id: 3,
    file: '03_nikias_courtyard_andron.png',
    label: '03 · House of Nikias Courtyard & Andron',
    kind: 'interiorLocal',
    interiorId: 'house-of-nikias',
    localPos: [0.45, 1.70, 3.85],
    localTarget: [-0.15, 1.22, -3.65],
    fov: 58,
    hour: 14.8,
  },
  {
    id: 4,
    file: '04_euphronios_pottery_interior.png',
    label: '04 · Red-Figure Pottery Studio of Euphronios',
    kind: 'interiorLocal',
    interiorId: 'pottery-of-euphronios',
    localPos: [-0.35, 1.68, 3.45],
    localTarget: [0.35, 1.20, -3.25],
    fov: 58,
    hour: 15.6,
  },
  {
    id: 5,
    file: '05_kriton_bakery_interior.png',
    label: '05 · Bakery & Stone Mill of Kriton',
    kind: 'interiorLocal',
    interiorId: 'bakery-of-kriton',
    localPos: [0.20, 1.68, 3.25],
    localTarget: [-0.10, 1.18, -3.05],
    fov: 58,
    hour: 15.6,
  },
  {
    id: 6,
    file: '06_tavern_kapeleion_interior.png',
    label: '06 · Kapeleion Wine Tavern of the Tripods',
    kind: 'interiorLocal',
    interiorId: 'tripods-kapeleion',
    localPos: [0.25, 1.68, 3.35],
    localTarget: [-0.10, 1.18, -3.15],
    fov: 58,
    hour: 10.2,
  },
  {
    id: 7,
    file: '07_south_slope_theatre_v6.png',
    label: '07 · V6 South Slope & Carved Theatre',
    kind: 'bookmark',
    bookmark: 6,
  },
  {
    id: 8,
    file: '08_theatre_eye_level.png',
    label: '08 · Theatre of Dionysus Orchestra (Eye-Level)',
    kind: 'terrainCamera',
    posXZ: [92, 106],
    dy: 2.0,
    targetXZ: [92, 82],
    tdy: 5.5,
    fov: 52,
    hour: 16.0,
  },
  {
    id: 9,
    file: '09_erechtheion_caryatids.png',
    label: '09 · Erechtheion Caryatid South Porch',
    kind: 'worldCamera',
    pos: [-24, 152.8, -46.8],
    target: [-23, 154.0, -61],
    fov: 42,
    hour: 16.2,
  },
  {
    id: 10,
    file: '10_parthenon_lookout_v2.png',
    label: '10 · V2 Parthenon & Acropolis Summit',
    kind: 'bookmark',
    bookmark: 2,
  },
  {
    id: 11,
    file: '11_agora_stoa_v4.png',
    label: '11 · V4 Classical Agora & Stoas',
    kind: 'bookmark',
    bookmark: 4,
  },
  {
    id: 12,
    file: '12_dipylon_wall_v9.png',
    label: '12 · V9 Dipylon Gate, Wall & Aqueduct',
    kind: 'bookmark',
    bookmark: 9,
  },
];

function buildGridAndCrops(manifest, roundNum, fpsSummary) {
  const pyScript = `
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

manifest = json.loads(sys.argv[1])
out_dir = sys.argv[2]
crop_dir = sys.argv[3]
round_num = int(sys.argv[4])
fps_summary = sys.argv[5]

def load_font(sz):
    for p in [
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
        '/System/Library/Fonts/SFNS.ttf',
    ]:
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()

font_title = load_font(20)
font_sub = load_font(14)

# 1. Crisp 3x4 labeled contact sheet (exact 2400x1800: 3 cols x 4 rows of 800x450 16:9 tiles!)
cols, rows = 3, 4
tile_w, tile_h = 800, 450
W, H = cols * tile_w, rows * tile_h
canvas = Image.new('RGB', (W, H), (14, 16, 20))
draw = ImageDraw.Draw(canvas)

for idx, e in enumerate(manifest):
    r = idx // cols
    c = idx % cols
    x0 = c * tile_w
    y0 = r * tile_h
    try:
        im = Image.open(e['path']).convert('RGB').resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(im, (x0, y0))
    except Exception as ex:
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], fill=(60, 18, 18))
        draw.text((x0 + 16, y0 + 16), f"ERR: {ex}", fill=(255, 190, 190), font=font_title)

    # Dark translucent-look label strip at bottom of tile
    bar_h = 46
    bar = Image.new('RGB', (tile_w, bar_h), (12, 14, 18))
    tile_crop = canvas.crop((x0, y0 + tile_h - bar_h, x0 + tile_w, y0 + tile_h))
    blended = Image.blend(tile_crop, bar, 0.78)
    canvas.paste(blended, (x0, y0 + tile_h - bar_h))
    draw.rectangle([x0, y0, x0 + tile_w - 1, y0 + tile_h - 1], outline=(58, 66, 78), width=1)

    draw.text((x0 + 10, y0 + tile_h - bar_h + 4), e['label'], fill=(255, 244, 214), font=font_title)
    meta = e.get('meta', '')
    if idx == 0 and fps_summary:
        meta = f"R{round_num}  |  {fps_summary}"
    draw.text((x0 + 10, y0 + tile_h - bar_h + 26), meta[:92], fill=(185, 204, 224), font=font_sub)

grid_path = os.path.join(out_dir, f"r{round_num}_grid.jpg")
canvas.save(grid_path, 'JPEG', quality=93, optimize=True)
print(f"[grid] saved {grid_path} ({W}x{H})")

# 2. 1:1 close-up crops (exact native pixels from 1440x810 renders!) of the toughest AAA quality areas
by_id = {e['id']: e['path'] for e in manifest}
crop_specs = [
    # (shot_id, output_name, (left_frac, top_frac, width_px, height_px))
    (1, 'crop_01_choregic_monument.png',  (0.28, 0.08, 620, 560)),
    (1, 'crop_02_street_edge_cart.png',   (0.00, 0.42, 720, 468)),
    (2, 'crop_03_house_facade_eaves.png', (0.14, 0.04, 760, 620)),
    (3, 'crop_04_nikias_mosaic_andron.png', (0.12, 0.24, 960, 560)),
    (4, 'crop_05_pottery_studio_vases.png', (0.10, 0.20, 960, 560)),
    (5, 'crop_06_kriton_bakery_oven.png',   (0.14, 0.20, 920, 560)),
    (6, 'crop_07_tavern_kapeleion.png',     (0.12, 0.22, 940, 560)),
    (9, 'crop_08_erechtheion_caryatids.png', (0.18, 0.16, 760, 520)),
    # Opus critic additions (R4+): repetition / CAD-flatness hot spots
    (8, 'crop_09_theatre_seating_closeup.png', (0.30, 0.58, 760, 340)),
    (8, 'crop_10_theatre_cliff_strata.png',    (0.00, 0.00, 760, 420)),
    (1, 'crop_11_tripods_plaster_wall.png',    (0.72, 0.14, 400, 600)),
    (1, 'crop_12_tripods_cobbles.png',         (0.27, 0.72, 720, 226)),
    (3, 'crop_13_nikias_floor_dado.png',       (0.20, 0.48, 900, 420)),
    (4, 'crop_14_pottery_floor_walls.png',     (0.00, 0.48, 960, 420)),
    (5, 'crop_15_bakery_floor_oven_base.png',  (0.20, 0.55, 900, 365)),
    (6, 'crop_16_tavern_floor_counter.png',    (0.20, 0.50, 900, 405)),
    (7, 'crop_17_south_slope_cliff.png',       (0.00, 0.00, 900, 420)),
    (12, 'crop_18_dipylon_roofs.png',          (0.30, 0.38, 760, 300)),
]

for sid, cname, (lf, tf, cw, ch) in crop_specs:
    src = by_id.get(sid)
    if not src or not os.path.exists(src):
        continue
    im = Image.open(src).convert('RGB')
    iw, ih = im.size
    x0 = max(0, min(iw - cw, int(iw * lf)))
    y0 = max(0, min(ih - ch, int(ih * tf)))
    x1 = min(iw, x0 + cw)
    y1 = min(ih, y0 + ch)
    crop = im.crop((x0, y0, x1, y1))
    dst = os.path.join(crop_dir, cname)
    crop.save(dst, 'PNG')
    print(f"[crop] saved {dst} ({x1-x0}x{y1-y0} @ 1:1)")
`;
  execFileSync('python3', ['-c', pyScript, JSON.stringify(manifest), OUT_DIR, CROP_DIR, String(ROUND), fpsSummary], {
    stdio: 'inherit',
  });
}

async function waitForAssetsAndFrames(page, getInFlight, extraMs = SETTLE_MS) {
  // Wait for any interior GLB readiness hook if present
  await page.evaluate(async () => {
    const fns = [
      window.__waitForInteriorAssets,
      window.__INTERIORS?.waitForInteriorAssets?.bind(window.__INTERIORS),
      window.__INTERIORS?.waitForAssets?.bind(window.__INTERIORS),
    ].filter((f) => typeof f === 'function');
    for (const fn of fns) {
      try {
        await fn();
      } catch (e) {
        console.error('[verify-aaa] interior asset wait failed:', e);
      }
    }
    if (window.__INTERIORS?.readyPromise) {
      try { await window.__INTERIORS.readyPromise; } catch {}
    }
  });

  // Wait for any in-flight /external_assets/ network fetches (e.g. dynamic GLB loads)
  const deadline = Date.now() + 20000;
  while (getInFlight() > 0 && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 80));
  }

  // Let WebGPU pipelines, CSM shadow cascades, and rAF settle cleanly
  await page.evaluate(() => new Promise((resolve) => {
    let n = 0;
    const step = () => {
      n++;
      if (n >= 5) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }));
  await new Promise((r) => setTimeout(r, extraMs));
}

async function measureSteadyFps(page, label) {
  await new Promise((r) => setTimeout(r, 350));
  const stats = await page.evaluate(async () => {
    const engine = window.__ATHENS;
    const renderer = engine?.renderer;
    const device = renderer?.backend?.device;

    // 1. True Metal-3 GPU throughput benchmark (bypasses headless Chrome 1Hz background rAF throttle!)
    //    Runs 3 warm-up frames + 12 timed frames waiting on real GPU queue completion.
    let gpuMsPerFrame = null;
    let gpuFps = null;
    let callsPerFrame = null;
    if (engine && renderer) {
      for (let i = 0; i < 3; i++) {
        engine.renderFrame(0.016);
      }
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();

      const callsBefore = renderer.info?.render?.calls ?? 0;
      const N = 12;
      const t0 = performance.now();
      for (let i = 0; i < N; i++) {
        engine.renderFrame(0.016);
      }
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      const elapsedGpu = performance.now() - t0;
      const callsAfter = renderer.info?.render?.calls ?? 0;
      gpuMsPerFrame = Number((elapsedGpu / N).toFixed(2));
      gpuFps = Number((1000 / Math.max(0.1, gpuMsPerFrame)).toFixed(1));
      callsPerFrame = Math.round((callsAfter - callsBefore) / N);
    }

    const hudText = document.getElementById('hud')?.textContent || '';
    const m = hudText.match(/(\d+)\s*FPS/);
    return {
      gpuFps,
      gpuMsPerFrame,
      hudFps: m ? Number(m[1]) : null,
      callsPerFrame,
      calls: renderer?.info?.render?.calls ?? null,
      triangles: renderer?.info?.render?.triangles ?? null,
    };
  });
  console.log(`[fps] ${label}: GPU=${stats.gpuFps ?? '?'} FPS (${stats.gpuMsPerFrame ?? '?'}ms/f, ~${stats.callsPerFrame ?? '?'} calls/f, tris=${stats.triangles ? (stats.triangles / 1e6).toFixed(2) + 'M' : '?'})`);
  return { label, ...stats };
}

async function main() {
  const t0 = Date.now();
  const server = await startServer(0, ROOT);
  const url = `http://127.0.0.1:${server.port}/?view=1`;
  console.log(`[verify-aaa] Round ${ROUND} | serving ${url} at ${WIDTH}x${HEIGHT}`);

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--enable-unsafe-webgpu',
      '--use-angle=metal',
      '--enable-features=Vulkan,WebGPU',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      `--window-size=${WIDTH},${HEIGHT}`,
    ],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  let inFlightAssets = 0;
  const manifest = [];
  const fpsResults = [];
  let engineInfo = {};

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });

    const VERBOSE = process.env.VERIFY_VERBOSE === '1';
    const pendingAssets = new Set();
    page.on('console', (msg) => {
      if (VERBOSE && msg.type() !== 'error') console.log(`[browser:${msg.type()}] ${msg.text().slice(0, 300)}`);
      if (msg.type() === 'error') {
        const text = msg.text();
        consoleErrors.push(text);
        console.error(`[browser:error] ${text}`);
        // Diagnostic: print stacks of any Error objects passed to console.error.
        for (const arg of msg.args()) {
          arg.evaluate((e) => (e instanceof Error ? e.stack : null)).then((st) => {
            if (st) console.error(`[browser:error:stack] ${st}`);
          }).catch(() => {});
        }
      }
    });
    page.on('pageerror', (err) => {
      const text = err.stack || String(err);
      pageErrors.push(text);
      console.error(`[browser:pageerror] ${text}`);
    });
    page.on('request', (req) => {
      if (req.url().includes('/external_assets/')) { inFlightAssets++; pendingAssets.add(req.url()); }
    });
    page.on('requestfinished', (req) => {
      if (req.url().includes('/external_assets/')) { inFlightAssets = Math.max(0, inFlightAssets - 1); pendingAssets.delete(req.url()); }
    });
    page.on('requestfailed', (req) => {
      if (req.url().includes('/external_assets/')) inFlightAssets = Math.max(0, inFlightAssets - 1);
      const text = `FAILED ${req.url()} (${req.failure()?.errorText || 'unknown'})`;
      httpErrors.push(text);
      console.error(`[http:failed] ${text}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        const text = `HTTP ${res.status()} ${res.url()}`;
        httpErrors.push(text);
        console.error(`[http:${res.status()}] ${res.url()}`);
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    try {
      await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });
    } catch (e) {
      console.error(`[verify-aaa] __READY timeout; pending external assets (${pendingAssets.size}): ${[...pendingAssets].slice(0, 20).join(', ')}`);
      throw e;
    }
    await waitForAssetsAndFrames(page, () => inFlightAssets, 350);

    engineInfo = await page.evaluate(async () => {
      let adapterDesc = 'unknown';
      try {
        const ad = window.__ATHENS?.renderer?.backend?.device?.adapterInfo || window.__ATHENS?.renderer?.backend?.adapter?.info;
        if (ad) adapterDesc = `${ad.vendor || ''} ${ad.architecture || ''} ${ad.device || ''} ${ad.description || ''}`.trim();
      } catch {}
      return {
        backend: window.__ATHENS?.backendName ?? 'unknown',
        adapter: adapterDesc,
        houses: window.__ATHENS?.cityStats?.houseCount ?? null,
        citizens: window.__ATHENS?.cityStats?.citizenCount ?? null,
        enterable: window.__INTERIORS?.stats?.totalEnterable ?? null,
      };
    });
    console.log(`[verify-aaa] ready in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, engineInfo);

    // Hide HUD/controls for clean 3D pixel captures
    await page.evaluate(() => {
      if (window.__setHudVisible) window.__setHudVisible(false);
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') {
          el.style.display = 'none';
        }
      }
    });

    for (const s of SHOTS) {
      let meta = '';
      if (s.kind === 'bookmark') {
        await page.evaluate((bm) => {
          window.__setBookmark(bm);
        }, s.bookmark);
        await waitForAssetsAndFrames(page, () => inFlightAssets);
        meta = `Bookmark V${s.bookmark}`;
      } else if (s.kind === 'terrainCamera') {
        const info = await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          const hPos = window.__heightAt(shot.posXZ[0], shot.posXZ[1]);
          const hTgt = window.__heightAt(shot.targetXZ[0], shot.targetXZ[1]);
          const pos = [shot.posXZ[0], Number((hPos + shot.dy).toFixed(2)), shot.posXZ[1]];
          const target = [shot.targetXZ[0], Number((hTgt + shot.tdy).toFixed(2)), shot.targetXZ[1]];
          window.__setCamera(pos, target, shot.fov);
          return { pos, target };
        }, s);
        await waitForAssetsAndFrames(page, () => inFlightAssets);
        meta = `ENU (${info.pos[0].toFixed(0)}, ${info.pos[1].toFixed(1)}m, ${info.pos[2].toFixed(0)}) FOV ${s.fov} @ ${s.hour}h`;
      } else if (s.kind === 'worldCamera') {
        await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          window.__setCamera(shot.pos, shot.target, shot.fov);
        }, s);
        await waitForAssetsAndFrames(page, () => inFlightAssets);
        meta = `ENU (${s.pos[0].toFixed(0)}, ${s.pos[1].toFixed(1)}m, ${s.pos[2].toFixed(0)}) FOV ${s.fov} @ ${s.hour}h`;
      } else if (s.kind === 'walkDoorway') {
        await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          window.__openInterior(shot.interiorId);
          window.__enterWalk(shot.x, shot.z, shot.yaw, shot.pitch);
        }, s);
        await waitForAssetsAndFrames(page, () => inFlightAssets, SETTLE_MS + 180);
        meta = `Walk (${s.x}, ${s.z}) yaw=${s.yaw} -> ${s.interiorId}`;
      } else if (s.kind === 'interiorLocal') {
        const info = await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          const opened = window.__openInterior(shot.interiorId);
          if (!opened) throw new Error(`Interior not found: ${shot.interiorId}`);
          const entry = window.__INTERIORS?.entries?.find((e) => e.spec.id === shot.interiorId);
          const w = entry?.spec?.w ?? 10.2;
          const d = entry?.spec?.d ?? 9.4;
          const rotY = opened.rotY;
          const cosR = Math.cos(rotY);
          const sinR = Math.sin(rotY);
          // Clamp local Z cleanly inside doorway so camera is never inside wall even if dimensions change
          const lp = [shot.localPos[0], shot.localPos[1], Math.min(shot.localPos[2], d * 0.5 - 1.05)];
          const lt = [shot.localTarget[0], shot.localTarget[1], Math.max(shot.localTarget[2], -d * 0.5 + 1.0)];
          const toWorld = ([lx, ly, lz]) => [
            opened.x + lx * cosR + lz * sinR,
            opened.y + ly,
            opened.z - lx * sinR + lz * cosR,
          ];
          const pos = toWorld(lp);
          const target = toWorld(lt);
          window.__setCamera(pos, target, shot.fov);
          // Re-run streamer tick so hearth PointLight binds to THIS room immediately
          if (window.__WALKER && window.__STREAMER && window.__ATHENS) {
            window.__WALKER.update(0.016);
            window.__STREAMER.update(window.__WALKER.worldPos, window.__WALKER.velocity, window.__WALKER.lookDir, window.__ATHENS.time, 0.016);
          }
          return { pos, target, floorY: opened.y, w, d };
        }, s);
        await waitForAssetsAndFrames(page, () => inFlightAssets, SETTLE_MS + 220);
        meta = `${s.interiorId} | floorY=${info.floorY.toFixed(1)}m FOV ${s.fov}`;
      }

      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath });
      manifest.push({ id: s.id, file: s.file, path: outPath, label: s.label, meta });
      console.log(`[shot ${String(s.id).padStart(2, '0')}/12] saved ${s.file} (${meta})`);
    }

    // Re-enable HUD and measure steady-state HUD & rAF FPS across key street, interior, and lookout views!
    await page.evaluate(() => {
      for (const id of ['hud', 'controls']) {
        const el = document.getElementById(id);
        if (el) el.style.display = '';
      }
      if (window.__setHudVisible) window.__setHudVisible(true);
    });

    // 1. Street of Tripods walk mode
    await page.evaluate(() => {
      window.__setHour(16.1);
      window.__openInterior('house-of-nikias');
      window.__enterWalk(223.2, 43.8, -1.42, -0.02);
    });
    fpsResults.push(await measureSteadyFps(page, 'Street_Tripods'));

    // 2. Inside House of Nikias
    await page.evaluate(() => {
      const opened = window.__openInterior('house-of-nikias');
      const cosR = Math.cos(opened.rotY), sinR = Math.sin(opened.rotY);
      const toW = ([lx, ly, lz]) => [opened.x + lx * cosR + lz * sinR, opened.y + ly, opened.z - lx * sinR + lz * cosR];
      window.__setCamera(toW([0.45, 1.70, 3.85]), toW([-0.15, 1.22, -3.65]), 58);
    });
    fpsResults.push(await measureSteadyFps(page, 'Interior_Nikias'));

    // 3..6 Canonical Lookouts V6, V2, V4, V9
    for (const [vid, name] of [[6, 'V6_SouthSlope'], [2, 'V2_Parthenon'], [4, 'V4_Agora'], [9, 'V9_Dipylon']]) {
      await page.evaluate((id) => window.__setBookmark(id), vid);
      fpsResults.push(await measureSteadyFps(page, name));
    }
  } finally {
    await browser.close();
    await server.close();
  }

  const gpuList = fpsResults.map((r) => r.gpuFps).filter((v) => v != null);
  const minGpuFps = gpuList.length ? Math.min(...gpuList) : null;
  const avgGpuFps = gpuList.length ? Number((gpuList.reduce((a, b) => a + b, 0) / gpuList.length).toFixed(1)) : null;
  const fpsSummary = `GPU FPS min=${minGpuFps ?? '?'} avg=${avgGpuFps ?? '?'} | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length}`;

  buildGridAndCrops(manifest, ROUND, fpsSummary);

  const report = {
    round: ROUND,
    timestamp: new Date().toISOString(),
    durationSec: Number(((Date.now() - t0) / 1000).toFixed(1)),
    viewport: { width: WIDTH, height: HEIGHT },
    engineInfo,
    errors: {
      console: consoleErrors,
      page: pageErrors,
      http: httpErrors,
      total: consoleErrors.length + pageErrors.length + httpErrors.length,
    },
    fps: {
      minGpuFps,
      avgGpuFps,
      samples: fpsResults,
    },
    shots: manifest,
    grid: path.join(OUT_DIR, `r${ROUND}_grid.jpg`),
    cropsDir: CROP_DIR,
  };

  const reportPath = path.join(OUT_DIR, `r${ROUND}_report.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`[verify-aaa] wrote ${reportPath}`);
  console.log(`[verify-aaa] Round ${ROUND} SUMMARY: ${fpsSummary} | duration=${report.durationSec}s`);

  if (report.errors.total > 0) {
    console.error(`[verify-aaa] FAIL: ${report.errors.total} error(s) detected!`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[verify-aaa] fatal error:', err);
  process.exit(1);
});
