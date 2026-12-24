#!/usr/bin/env node
// Comprehensive 24-Shot Citywide Photorealism Verification & Photography Suite for Golden Age Athens (406 BCE).
// Captures EVERY district, building type, street, tree/plant, character/animal, statue, surface, water feature,
// interior & monument across Athens into out/citywide_rounds/rN/, builds TWO crisp 3x4 contact sheets
// (rN_grid_a.jpg & rN_grid_b.jpg, 2400x1800 each) + 24 native 1:1 close-up crops, measures real Metal-3 GPU FPS,
// and enforces 0 console/page/HTTP errors.
//
// Usage:
//   node tools/verify-citywide.mjs --round 45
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

const ROUND = Number(getArg('--round', 45));
const WIDTH = Number(getArg('--w', 1440));
const HEIGHT = Number(getArg('--h', 810));
const SETTLE_MS = Number(getArg('--settle-ms', 380));
const OUT_DIR = path.join(ROOT, 'out', 'citywide_rounds', `r${ROUND}`);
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
  // ======================== GRID A: STREETS, NEIGHBORHOODS, INTERIORS, FLORA, ANIMALS & WATER ========================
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
    file: '05_kydathenaion_residential_street.png',
    label: '05 · Kydathenaion Residential Street (Non-Tripods)',
    kind: 'terrainCamera',
    posXZ: [154, -220],
    dy: 2.0,
    targetXZ: [108, -252],
    tdy: 3.0,
    fov: 52,
    hour: 16.0,
  },
  {
    id: 6,
    file: '06_melite_hillside_houses.png',
    label: '06 · Melite Hillside Houses & Terraces',
    kind: 'terrainCamera',
    posXZ: [-512, -135],
    dy: 2.2,
    targetXZ: [-552, -100],
    tdy: 3.8,
    fov: 52,
    hour: 15.8,
  },
  {
    id: 7,
    file: '07_panathenaic_way_eye.png',
    label: '07 · Panathenaic Way (Processional Avenue)',
    kind: 'terrainCamera',
    posXZ: [-455, -558],
    dy: 2.1,
    targetXZ: [-372, -485],
    tdy: 3.2,
    fov: 50,
    hour: 15.9,
  },
  {
    id: 8,
    file: '08_agora_market_eye.png',
    label: '08 · Classical Agora Market & Fountain (Eye-Level)',
    kind: 'terrainCamera',
    posXZ: [-325, -420],
    dy: 2.0,
    targetXZ: [-382, -465],
    tdy: 3.2,
    fov: 52,
    hour: 11.4,
  },
  {
    id: 9,
    file: '09_kerameikos_street_tombs.png',
    label: '09 · Kerameikos Sacred Way & Tombs (Eye-Level)',
    kind: 'terrainCamera',
    posXZ: [-738, -818],
    dy: 2.1,
    targetXZ: [-678, -772],
    tdy: 3.6,
    fov: 52,
    hour: 16.1,
  },
  {
    id: 10,
    file: '10_botanical_grove_closeup.png',
    label: '10 · Mediterranean Olive, Pine & Shrub Grove',
    kind: 'terrainCamera',
    posXZ: [-92, 118],
    dy: 2.1,
    targetXZ: [-128, 92],
    tdy: 3.2,
    fov: 50,
    hour: 16.2,
  },
  {
    id: 11,
    file: '11_living_animals_citizens.png',
    label: '11 · Living Characters, Animals & Carts Closeup',
    kind: 'terrainCamera',
    posXZ: [-295, -398],
    dy: 1.9,
    targetXZ: [-270, -356],
    tdy: 1.8,
    fov: 48,
    hour: 15.6,
  },
  {
    id: 12,
    file: '12_aqueduct_ilissos_rotunda.png',
    label: '12 · Ilissos Aqueduct, Bronze Rotunda & Water',
    kind: 'terrainCamera',
    posXZ: [305, 226],
    dy: 4.5,
    targetXZ: [340, 265],
    tdy: 5.5,
    fov: 50,
    hour: 16.4,
  },

  // ======================== GRID B: MONUMENTS, ACROPOLIS, STATUES, THEATRE & CITYWIDE VISTAS ========================
  {
    id: 13,
    file: '13_parthenon_facade_eye.png',
    label: '13 · Parthenon West/East Facade & Frieze (Eye-Level)',
    kind: 'worldCamera',
    pos: [-66, 152.2, -14.0],
    target: [-12, 158.5, -2.0],
    fov: 48,
    hour: 16.3,
  },
  {
    id: 14,
    file: '14_propylaea_nike_ramp.png',
    label: '14 · Propylaea, Athena Nike & Acropolis Ramp',
    kind: 'worldCamera',
    pos: [-222, 139.0, -8.0],
    target: [-144, 146.5, -21.0],
    fov: 48,
    hour: 16.4,
  },
  {
    id: 15,
    file: '15_erechtheion_caryatids.png',
    label: '15 · Erechtheion Caryatid South Porch',
    kind: 'worldCamera',
    pos: [-24, 152.8, -46.8],
    target: [-23, 154.0, -61],
    fov: 42,
    hour: 16.2,
  },
  {
    id: 16,
    file: '16_parthenon_lookout_v2.png',
    label: '16 · V2 Athena Promachos & Acropolis Summit',
    kind: 'bookmark',
    bookmark: 2,
  },
  {
    id: 17,
    file: '17_hephaisteion_eye.png',
    label: '17 · Hephaisteion Temple (Kolonos Agoraios)',
    kind: 'terrainCamera',
    posXZ: [-430, -448],
    dy: 2.2,
    targetXZ: [-464, -455],
    tdy: 4.5,
    fov: 48,
    hour: 10.4,
  },
  {
    id: 18,
    file: '18_theatre_dionysus_eye.png',
    label: '18 · Theatre of Dionysus Orchestra (Eye-Level)',
    kind: 'terrainCamera',
    posXZ: [92, 106],
    dy: 2.0,
    targetXZ: [92, 82],
    tdy: 5.5,
    fov: 52,
    hour: 16.0,
  },
  {
    id: 19,
    file: '19_south_slope_v6.png',
    label: '19 · V6 South Slope, Carved Theatre & Odeion',
    kind: 'bookmark',
    bookmark: 6,
  },
  {
    id: 20,
    file: '20_agora_stoas_v4.png',
    label: '20 · V4 Classical Agora & Stoas',
    kind: 'bookmark',
    bookmark: 4,
  },
  {
    id: 21,
    file: '21_olympieion_ilissos_v8.png',
    label: '21 · V8 Olympieion & Ilissos Valley',
    kind: 'bookmark',
    bookmark: 8,
  },
  {
    id: 22,
    file: '22_pnyx_assembly_v5.png',
    label: '22 · V5 Pnyx Democratic Assembly & Acropolis Vista',
    kind: 'terrainCamera',
    posXZ: [-654, -34],
    dy: 3.4,
    targetXZ: [-612, -16],
    tdy: 4.0,
    fov: 50,
    hour: 8.4,
  },
  {
    id: 23,
    file: '23_dipylon_wall_v9.png',
    label: '23 · V9 Dipylon Gate, Wall, Rotunda & Aqueduct',
    kind: 'bookmark',
    bookmark: 9,
  },
  {
    id: 24,
    file: '24_citywide_panoramic_v7.png',
    label: '24 · V7 Panoramic Golden Age Athens 406 BCE',
    kind: 'bookmark',
    bookmark: 7,
  },
];

function buildGridsAndCrops(manifest, roundNum, fpsSummary) {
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

def save_grid(entries, out_name, banner_idx=0):
    cols, rows = 3, 4
    tile_w, tile_h = 800, 450
    W, H = cols * tile_w, rows * tile_h
    canvas = Image.new('RGB', (W, H), (14, 16, 20))
    draw = ImageDraw.Draw(canvas)
    for idx, e in enumerate(entries):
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
        bar_h = 46
        bar = Image.new('RGB', (tile_w, bar_h), (12, 14, 18))
        tile_crop = canvas.crop((x0, y0 + tile_h - bar_h, x0 + tile_w, y0 + tile_h))
        blended = Image.blend(tile_crop, bar, 0.78)
        canvas.paste(blended, (x0, y0 + tile_h - bar_h))
        draw.rectangle([x0, y0, x0 + tile_w - 1, y0 + tile_h - 1], outline=(58, 66, 78), width=1)
        draw.text((x0 + 10, y0 + tile_h - bar_h + 4), e['label'], fill=(255, 244, 214), font=font_title)
        meta = e.get('meta', '')
        if idx == banner_idx and fps_summary:
            meta = f"R{round_num}  |  {fps_summary}"
        draw.text((x0 + 10, y0 + tile_h - bar_h + 26), meta[:92], fill=(185, 204, 224), font=font_sub)
    p = os.path.join(out_dir, out_name)
    canvas.save(p, 'JPEG', quality=92, optimize=True)
    print(f"[grid] saved {p} ({W}x{H})")

save_grid(manifest[:12], f"r{round_num}_grid_a.jpg", 0)
save_grid(manifest[12:24], f"r{round_num}_grid_b.jpg", 0)

by_id = {e['id']: e['path'] for e in manifest}
crop_specs = [
    (1,  'crop_01_tripods_characters_cobbles.png', (0.04, 0.42, 760, 440)),
    (5,  'crop_02_kydathenaion_houses_street.png', (0.12, 0.16, 920, 560)),
    (6,  'crop_03_melite_hillside_foundations.png',(0.10, 0.18, 940, 560)),
    (7,  'crop_04_panathenaic_surface_life.png',   (0.14, 0.24, 920, 520)),
    (8,  'crop_05_agora_stalls_citizens.png',      (0.12, 0.26, 940, 520)),
    (9,  'crop_06_kerameikos_tombs_gate.png',      (0.12, 0.18, 920, 560)),
    (10, 'crop_07_botanical_trees_foliage.png',    (0.10, 0.12, 960, 580)),
    (11, 'crop_08_animals_citizens_macro.png',     (0.12, 0.28, 940, 500)),
    (12, 'crop_09_aqueduct_rotunda_water.png',     (0.12, 0.14, 940, 560)),
    (13, 'crop_10_parthenon_entablature_cols.png', (0.14, 0.08, 940, 560)),
    (14, 'crop_11_propylaea_nike_cliffs.png',      (0.14, 0.14, 940, 560)),
    (15, 'crop_12_erechtheion_caryatids.png',      (0.18, 0.16, 760, 520)),
    (16, 'crop_13_athena_promachos_bronze.png',    (0.32, 0.08, 560, 620)),
    (17, 'crop_14_hephaisteion_facade.png',        (0.14, 0.12, 920, 560)),
    (18, 'crop_15_theatre_seating_crowd.png',      (0.16, 0.42, 960, 440)),
    (23, 'crop_16_dipylon_wall_roofs.png',         (0.20, 0.34, 920, 420)),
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
  await page.evaluate(async () => {
    const fns = [
      window.__waitForInteriorAssets,
      window.__INTERIORS?.waitForInteriorAssets?.bind(window.__INTERIORS),
      window.__INTERIORS?.waitForAssets?.bind(window.__INTERIORS),
    ].filter((f) => typeof f === 'function');
    for (const fn of fns) {
      try { await fn(); } catch {}
    }
    if (window.__INTERIORS?.readyPromise) {
      try { await window.__INTERIORS.readyPromise; } catch {}
    }
  });
  const deadline = Date.now() + 20000;
  while (getInFlight() > 0 && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 80));
  }
  await page.evaluate(() => new Promise((resolve) => {
    let n = 0;
    const step = () => { n++; if (n >= 5) resolve(); else requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }));
  await new Promise((r) => setTimeout(r, extraMs));
}

async function measureSteadyFps(page, label) {
  await new Promise((r) => setTimeout(r, 250));
  const stats = await page.evaluate(async () => {
    const engine = window.__ATHENS;
    const renderer = engine?.renderer;
    const device = renderer?.backend?.device;
    let gpuMsPerFrame = null;
    let gpuFps = null;
    let callsPerFrame = null;
    if (engine && renderer) {
      for (let i = 0; i < 3; i++) engine.renderFrame(0.016);
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      const callsBefore = renderer.info?.render?.calls ?? 0;
      const N = 10;
      const t0 = performance.now();
      for (let i = 0; i < N; i++) engine.renderFrame(0.016);
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      const elapsedGpu = performance.now() - t0;
      const callsAfter = renderer.info?.render?.calls ?? 0;
      gpuMsPerFrame = Number((elapsedGpu / N).toFixed(2));
      gpuFps = Number((1000 / Math.max(0.1, gpuMsPerFrame)).toFixed(1));
      callsPerFrame = Math.round((callsAfter - callsBefore) / N);
    }
    return {
      gpuFps,
      gpuMsPerFrame,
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
  console.log(`[verify-citywide] Round ${ROUND} | serving ${url} at ${WIDTH}x${HEIGHT} (24 shots)`);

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
  const uvWarnings = [];
  let inFlightAssets = 0;
  const manifest = [];
  const fpsResults = [];
  let engineInfo = {};

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() === 'warn' && text.includes('uv not found')) {
        uvWarnings.push(text);
      }
      if (msg.type() === 'error') {
        consoleErrors.push(text);
        console.error(`[browser:error] ${text}`);
      }
    });
    page.on('pageerror', (err) => {
      const text = err.stack || String(err);
      pageErrors.push(text);
      console.error(`[browser:pageerror] ${text}`);
    });
    page.on('request', (req) => {
      if (req.url().includes('/external_assets/')) inFlightAssets++;
    });
    page.on('requestfinished', (req) => {
      if (req.url().includes('/external_assets/')) inFlightAssets = Math.max(0, inFlightAssets - 1);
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
    await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });
    await waitForAssetsAndFrames(page, () => inFlightAssets, 350);

    engineInfo = await page.evaluate(() => {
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
    console.log(`[verify-citywide] ready in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, engineInfo);

    await page.evaluate(() => {
      if (window.__setHudVisible) window.__setHudVisible(false);
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') el.style.display = 'none';
      }
    });

    for (const s of SHOTS) {
      let meta = '';
      if (s.kind === 'bookmark') {
        await page.evaluate((bm) => window.__setBookmark(bm), s.bookmark);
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
          const d = entry?.spec?.d ?? 9.4;
          const cosR = Math.cos(opened.rotY), sinR = Math.sin(opened.rotY);
          const lp = [shot.localPos[0], shot.localPos[1], Math.min(shot.localPos[2], d * 0.5 - 1.05)];
          const lt = [shot.localTarget[0], shot.localTarget[1], Math.max(shot.localTarget[2], -d * 0.5 + 1.0)];
          const toW = ([lx, ly, lz]) => [opened.x + lx * cosR + lz * sinR, opened.y + ly, opened.z - lx * sinR + lz * cosR];
          window.__setCamera(toW(lp), toW(lt), shot.fov);
          if (window.__WALKER && window.__STREAMER && window.__ATHENS) {
            window.__WALKER.update(0.016);
            window.__STREAMER.update(window.__WALKER.worldPos, window.__WALKER.velocity, window.__WALKER.lookDir, window.__ATHENS.time, 0.016);
          }
          return { floorY: opened.y };
        }, s);
        await waitForAssetsAndFrames(page, () => inFlightAssets, SETTLE_MS + 200);
        meta = `${s.interiorId} | floorY=${info.floorY.toFixed(1)}m FOV ${s.fov}`;
      }

      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath });
      manifest.push({ id: s.id, file: s.file, path: outPath, label: s.label, meta });
      console.log(`[shot ${String(s.id).padStart(2, '0')}/${SHOTS.length}] saved ${s.file} (${meta})`);
    }

    // Measure GPU FPS across 6 key street, interior, residential, monument & panoramic viewpoints
    await page.evaluate(() => {
      window.__setHour(16.1);
      window.__enterWalk(223.2, 43.8, -1.42, -0.02);
    });
    fpsResults.push(await measureSteadyFps(page, 'Street_Tripods'));

    await page.evaluate(() => {
      const h = window.__heightAt(-325, -420);
      window.__setCamera([-325, h + 2.0, -420], [-382, window.__heightAt(-382, -465) + 3.2, -465], 52);
    });
    fpsResults.push(await measureSteadyFps(page, 'Agora_Street'));

    for (const [vid, name] of [[2, 'V2_Parthenon'], [4, 'V4_Agora'], [6, 'V6_SouthSlope'], [9, 'V9_Dipylon'], [7, 'V7_Citywide']]) {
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
  const fpsSummary = `GPU FPS min=${minGpuFps ?? '?'} avg=${avgGpuFps ?? '?'} | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length} | UVWarn=${uvWarnings.length}`;

  buildGridsAndCrops(manifest, ROUND, fpsSummary);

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
      uvWarnings: uvWarnings.length,
      total: consoleErrors.length + pageErrors.length + httpErrors.length,
    },
    fps: { minGpuFps, avgGpuFps, samples: fpsResults },
    shots: manifest,
    gridA: path.join(OUT_DIR, `r${ROUND}_grid_a.jpg`),
    gridB: path.join(OUT_DIR, `r${ROUND}_grid_b.jpg`),
    cropsDir: CROP_DIR,
  };

  const reportPath = path.join(OUT_DIR, `r${ROUND}_report.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`[verify-citywide] Round ${ROUND} SUMMARY: ${fpsSummary} | duration=${report.durationSec}s`);
  if (report.errors.total > 0) {
    console.error(`[verify-citywide] FAIL: ${report.errors.total} error(s) detected!`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[verify-citywide] fatal error:', err);
  process.exit(1);
});
