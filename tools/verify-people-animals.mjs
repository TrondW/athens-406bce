#!/usr/bin/env node
// Dedicated 24-Shot People & Animals Macro Verification Suite for Golden Age Athens (406 BCE).
// Captures 12 close-up 1:1 portrait/body/crowd shots of Athenian citizens (`P01..P12`) AND
// 12 close-up macro shots of every Mediterranean animal species (`A01..A12`) into
// `out/people_animals/<tag>/`, builds two crisp 3x4 contact sheets (`<tag>_people_grid.jpg`
// and `<tag>_animals_grid.jpg`), and writes a structured JSON report for the People & Animals Critic.
//
// Usage:
//   node tools/verify-people-animals.mjs --tag baseline_r57
import {copyistStand} from '../src/living/market-arrival.js';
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

const TAG = getArg('--tag', 'r58');
const WIDTH = Number(getArg('--w', 1280));
const HEIGHT = Number(getArg('--h', 800));
const SETTLE_MS = Number(getArg('--settle-ms', 320));
const OUT_DIR = path.join(ROOT, 'out', 'people_animals', TAG);
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

// 12 People Macro Shots (`P01..P12`): face/eyes/skin/hair/cloth/sandals/poses across Hero, Mid, Hoplite, Crowd & Seated!
// Using exact verified world coordinates from `src/living/crowds.js` heroPlacements & district clusters!
const PEOPLE_SHOTS = [
  {
    id: 'P01',
    file: 'p01_hero_male_face_macro.png',
    label: 'P01 · Hero Orator Portrait Macro (Face/Eyes/Beard/Skin)',
    kind: 'heroSubject',
    subjectXZ: [copyistStand.x,copyistStand.z],
    subjectYaw: copyistStand.yaw,
    camDist: 1.85,
    camSide: 0.32,
    camH: 1.50,
    targetH: 1.44,
    fov: 36,
    hour: 15.8,
  },
  {
    id: 'P02',
    file: 'p02_hero_woman_hebe_macro.png',
    label: 'P02 · Hero Woman (Hebe) Portrait & Bronze Vessel Macro',
    kind: 'heroSubject',
    // Hero woman Hebe (hi=4) at (221.85, 56.15) yaw=0.72
    subjectXZ: [221.85, 56.15],
    subjectYaw: 0.72,
    camDist: 2.05,
    camSide: -0.35,
    camH: 1.40,
    targetH: 1.24,
    fov: 38,
    hour: 15.8,
  },
  {
    id: 'P03',
    file: 'p03_nikias_doorway_woman_macro.png',
    label: 'P03 · Tripods Doorway Woman Close-Up (Skin/Chiton/Drape)',
    kind: 'heroSubject',
    // Tripods doorway woman shifted 45cm clear of marble bench step (`P03`!)
    subjectXZ: [225.00, 40.85],
    subjectYaw: -0.18,
    camDist: 2.15,
    camSide: 0.45,
    camH: 1.42,
    targetH: 1.22,
    fov: 38,
    hour: 15.8,
  },
  {
    id: 'P04',
    file: 'p04_tripods_trio_fullbody.png',
    label: 'P04 · Lysikrates Conversing Trio Full-Body (Elder/Man/Woman)',
    kind: 'terrainCamera',
    // Trio at (216.35, 54.45), (217.35, 53.75), (215.15, 53.65)
    posXZ: [216.9, 57.6],
    dy: 1.48,
    targetXZ: [216.1, 53.9],
    tdy: 1.08,
    fov: 44,
    hour: 15.9,
  },
  {
    id: 'P05',
    file: 'p05_philosopher_portrait.png',
    label: 'P05 · Elder Philosopher Close-Up (Face/Scroll/Himation)',
    kind: 'heroSubject',
    // Hero philosopher (hi=2) at (223.75, 56.10) yaw=-2.05
    subjectXZ: [223.75, 56.10],
    subjectYaw: -2.05,
    camDist: 2.0,
    camSide: 0.35,
    camH: 1.40,
    targetH: 1.24,
    fov: 38,
    hour: 15.8,
  },
  {
    id: 'P06',
    file: 'p06_parthenon_summit_elder.png',
    label: 'P06 · Acropolis Summit Citizens Close-Up (Parthenon Front)',
    kind: 'heroSubject',
    // Hero Acropolis scholar at (-88.4, -36.5) yaw=0.72 bathed in bright golden sun (clear of finial & background citizen!)
    subjectXZ: [-88.4, -36.5],
    subjectYaw: 0.72,
    camDist: 2.22,
    camSide: -0.08,
    camH: 1.48,
    targetH: 1.28,
    fov: 38,
    hour: 15.1,
  },
  {
    id: 'P07',
    file: 'p07_agora_hoplite_stoas.png',
    label: 'P07 · Agora Hoplite Guard Macro (Stoa of Zeus)',
    kind: 'heroSubject',
    // Armed Hoplite Guard in front of Stoa of Zeus steps at (-380.8, -474.0) yaw=1.57 (clears far-left torso sliver!)
    subjectXZ: [-380.8, -474.0],
    subjectYaw: 1.57,
    camDist: 2.72,
    camSide: 0.14,
    camH: 1.38,
    targetH: 1.08,
    fov: 41,
    hour: 11.4,
  },
  {
    id: 'P08',
    file: 'p08_agora_market_vendors.png',
    label: 'P08 · Agora Market Shoppers & Hero Citizens Close-Up',
    kind: 'heroSubject',
    // Clean unobstructed 3/4-front Agora market stall + conversing citizens (strictly IN FRONT of foreground male shoulder!)
    subjectXZ: [-362.8, -477.7],
    subjectYaw: 0.52,
    camDist: 1.90,
    camSide: -0.70,
    camH: 1.42,
    targetH: 1.18,
    fov: 46,
    hour: 15.6,
  },
  {
    id: 'P09',
    file: 'p09_panathenaic_walkers.png',
    label: 'P09 · Panathenaic Way Walking Citizens Mid-Stride',
    kind: 'terrainCamera',
    // Clean unobstructed Panathenaic Way cobblestones strictly CLEAR of the bay horse & bottom-right foreground prop!
    posXZ: [-438.6, -541.2],
    dy: 1.44,
    targetXZ: [-439.8, -545.2],
    tdy: 1.02,
    fov: 44,
    hour: 13.8,
  },
  {
    id: 'P10',
    file: 'p10_theatre_seated_frontrow.png',
    label: 'P10 · Theatre of Dionysus Front-Row Seated Spectators',
    kind: 'terrainCamera',
    posXZ: [95.0, 102.5],
    dy: 1.75,
    targetXZ: [95.0, 95.5],
    tdy: 1.85,
    fov: 40,
    hour: 15.8,
  },
  {
    id: 'P11',
    file: 'p11_pnyx_citizens_orators.png',
    label: 'P11 · Pnyx Assembly Citizens & Orators Close-Up',
    kind: 'terrainCamera',
    posXZ: [-641.6, -23.6],
    dy: 1.92,
    targetXZ: [-632.0, -14.0],
    tdy: 1.15,
    fov: 44,
    hour: 10.2,
  },
  {
    id: 'P12',
    file: 'p12_nikias_interior_woman.png',
    label: 'P12 · House of Nikias Courtyard Woman by Loom (Interior)',
    kind: 'interiorLocal',
    interiorId: 'house-of-nikias',
    localPos: [-0.22, 1.40, -0.28],
    localTarget: [-1.1, 1.08, -2.2],
    fov: 42,
    hour: 15.0,
  },
];

// 12 Animal Macro Shots (`A01..A12`): tight 1.0–2.8m closeups of EVERY animal species in Athens!
const ANIMAL_SHOTS = [
  {
    id: 'A01',
    file: 'a01_dog_standing_macro.png',
    label: 'A01 · Laconian Hound Standing Macro (Tripods)',
    kind: 'animalMacro',
    // dog_standing at (216.9, 57.7) yaw=0.65
    subjectXZ: [216.9, 57.7],
    camOff: [1.35, 0.72, 1.15],
    targetH: 0.44,
    fov: 38,
    hour: 15.9,
  },
  {
    id: 'A02',
    file: 'a02_dog_resting_macro.png',
    label: 'A02 · Laconian Hound Resting Macro (Tripods)',
    kind: 'animalMacro',
    // dog_resting (sleek golden-russet Laconian sighthound in calm sphinx resting pose) at (215.45, 56.45)
    subjectXZ: [215.45, 56.45],
    camOff: [1.22, 0.48, 0.78],
    targetH: 0.22,
    fov: 38,
    hour: 15.9,
  },
  {
    id: 'A03',
    file: 'a03_chickens_macro.png',
    label: 'A03 · Mediterranean Chickens & Roosters Macro',
    kind: 'animalMacro',
    // Clean uncropped Mediterranean chickens & rooster cluster at (216.1, 58.2)
    subjectXZ: [216.12, 58.20],
    camOff: [1.38, 0.58, 1.18],
    targetH: 0.22,
    fov: 40,
    hour: 15.9,
  },
  {
    id: 'A04',
    file: 'a04_cat_resting_macro.png',
    label: 'A04 · Sunbathing Mediterranean Street Cat Macro',
    kind: 'animalMacro',
    // Sunbathing curled ginger tabby cat on 100% open sunlit Tripods cobbles at (220.55, 59.45) — ZERO cart shadow line!
    subjectXZ: [220.55, 59.45],
    camOff: [-0.46, 0.28, 0.46],
    targetH: 0.10,
    fov: 32,
    hour: 15.9,
  },
  {
    id: 'A05',
    file: 'a05_pigeons_macro.png',
    label: 'A05 · Rock Doves / City Pigeons Macro',
    kind: 'animalMacro',
    // pigeon cluster at (218.2, 56.5)
    subjectXZ: [218.25, 56.45],
    camOff: [-0.82, 0.40, 0.88],
    targetH: 0.12,
    fov: 34,
    hour: 15.9,
  },
  {
    id: 'A06',
    file: 'a06_donkey_laden_macro.png',
    label: 'A06 · Laden Attic Pack Donkey w/ Panniers Macro',
    kind: 'animalMacro',
    // donkey_laden at (-442.2, -547.2) at hour=14.6 (crisp directional sunlit cast shadow across cobbles!)
    subjectXZ: [-442.2, -547.2],
    camOff: [2.25, 1.06, -0.35],
    targetH: 0.72,
    fov: 40,
    hour: 14.6,
  },
  {
    id: 'A07',
    file: 'a07_donkey_standing_macro.png',
    label: 'A07 · Attic Donkey Standing Macro',
    kind: 'animalMacro',
    // Unobstructed sunlit Panathenaic Way cobblestones standing donkey (-430.2, -534.8), framed cleanly (clears left sandal tip!)
    subjectXZ: [-430.2, -534.8],
    camOff: [-1.12, 0.88, 1.80],
    targetH: 0.68,
    fov: 36,
    hour: 14.6,
  },
  {
    id: 'A08',
    file: 'a08_horse_standing_macro.png',
    label: 'A08 · Classical Greek Cavalry Horse Macro',
    kind: 'animalMacro',
    // horse_standing at (-437.5, -541.5) at hour=14.6 for crisp sunlit cast shadow across cobbles!
    subjectXZ: [-437.5, -541.5],
    camOff: [3.10, 1.30, -0.50],
    targetH: 0.94,
    fov: 40,
    hour: 14.6,
  },
  {
    id: 'A09',
    file: 'a09_ox_draft_macro.png',
    label: 'A09 · Yoked Attic Draft Ox Macro',
    kind: 'animalMacro',
    // ox_draft pair framed cleanly onto open Dipylon road dirt clear of stone stele, donkey & left market table (`A09`!)
    subjectXZ: [-704.5, -794.9],
    camOff: [2.78, 1.38, 1.72],
    targetH: 0.98,
    fov: 38,
    hour: 13.6,
  },
  {
    id: 'A10',
    file: 'a10_goats_ilissos_macro.png',
    label: 'A10 · Mediterranean Standing & Grazing Goats Macro',
    kind: 'animalMacro',
    // Frame BOTH the standing horned billy goat AND the grazing white goat cleanly on sunlit Ilissos meadow!
    subjectXZ: [315.2, 249.0],
    camOff: [-2.25, 1.18, -1.75],
    targetH: 0.62,
    fov: 42,
    hour: 16.1,
  },
  {
    id: 'A11',
    file: 'a11_sheep_herd_macro.png',
    label: 'A11 · Woolly Attic Grazing Sheep Macro',
    kind: 'animalMacro',
    // Tightened flock spacing + balanced camera so ALL sheep are 100% uncropped on BOTH left & right edges!
    subjectXZ: [312.5, 248.7],
    camOff: [-2.35, 1.08, -2.05],
    targetH: 0.54,
    fov: 42,
    hour: 16.1,
  },
  {
    id: 'A12',
    file: 'a12_tripods_people_animals_mix.png',
    label: 'A12 · Living Street Ensemble (People + Dog + Chickens + Pigeons)',
    kind: 'terrainCamera',
    posXZ: [217.4, 62.2],
    dy: 1.65,
    targetXZ: [217.0, 55.8],
    tdy: 0.85,
    fov: 46,
    hour: 15.9,
  },
];

function buildContactSheet(shots, outPath, titlePrefix) {
  const py = `
from PIL import Image, ImageDraw, ImageFont
import os, json

shots = json.loads(${JSON.stringify(JSON.stringify(shots))})
out_dir = ${JSON.stringify(OUT_DIR)}
out_path = ${JSON.stringify(outPath)}
cols, rows = 3, 4
tw, th = 800, 500
grid = Image.new('RGB', (cols * tw, rows * th), (14, 16, 20))
draw = ImageDraw.Draw(grid)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 18)
except Exception:
    font = ImageFont.load_default()

for idx, s in enumerate(shots):
    p = os.path.join(out_dir, s['file'])
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGB').resize((tw, th), Image.Resampling.LANCZOS)
    c, r = idx % cols, idx // cols
    x0, y0 = c * tw, r * th
    grid.paste(im, (x0, y0))
    draw.rectangle([x0, y0 + th - 32, x0 + tw, y0 + th], fill=(12, 14, 18))
    draw.text((x0 + 10, y0 + th - 25), s['label'], fill=(245, 236, 214), font=font)

grid.save(out_path, 'JPEG', quality=92)
print('saved', out_path)
`;
  execFileSync('python3', ['-c', py], { stdio: 'inherit' });
}

async function main() {
  const t0 = Date.now();
  const server = await startServer(0, ROOT);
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
  let uvWarnings = 0;

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('console', (m) => {
      const txt = m.text();
      if (m.type() === 'error') {
        consoleErrors.push(txt);
        console.error('[console.error]', txt);
      }
      if (txt.includes('attribute "uv" not found')) uvWarnings++;
    });
    page.on('pageerror', (e) => {
      pageErrors.push(e.message);
      console.error('[pageerror]', e.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) httpErrors.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(`http://127.0.0.1:${server.port}/?view=1&people=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });
    await page.evaluate(() => {
      if (typeof window.__setHudVisible === 'function') window.__setHudVisible(false);
    });

    // Discover actual world coordinates of loaded animal species (for findSpecies)
    const speciesCoords = await page.evaluate(() => {
      const e = window.__ATHENS;
      const out = {};
      const ox = e.worldRoot.position.x, oy = e.worldRoot.position.y, oz = e.worldRoot.position.z;
      const mat = new e.camera.matrixWorld.constructor();
      e.worldRoot.traverse((o) => {
        if (o.isInstancedMesh && o.name && o.name.startsWith('animals:') && o.count > 0) {
          const sp = o.name.split(':')[1];
          if (!out[sp]) {
            o.getMatrixAt(0, mat);
            const x = mat.elements[12] - ox;
            const y = mat.elements[13] - oy;
            const z = mat.elements[14] - oz;
            out[sp] = [x, y, z];
          }
        }
      });
      return out;
    });

    const captureShot = async (shot, idx, total) => {
      await page.evaluate(async (s, spCoords) => {
        const e = window.__ATHENS;
        const dev = e.renderer?.backend?.device;
        if (s.hour != null) window.__setHour(s.hour);

        // Compute exact surface Y using walkableHeightAt if exposed or heightAt
        const groundY = (wx, wz) => {
          const w = window.__WALKER;
          if (w && typeof w._groundYAt === 'function') return w._groundYAt(wx, wz);
          return window.__heightAt(wx, wz);
        };

        if (s.kind === 'heroSubject') {
          const [sx, sz] = s.subjectXZ;
          const sy = groundY(sx, sz);
          // Facing direction in Three.js for rotation.y = yaw: forward is (+sin(yaw), +cos(yaw))
          const fx = Math.sin(s.subjectYaw), fz = Math.cos(s.subjectYaw);
          const rx = Math.cos(s.subjectYaw), rz = -Math.sin(s.subjectYaw);
          const cx = sx + fx * s.camDist + rx * (s.camSide || 0);
          const cz = sz + fz * s.camDist + rz * (s.camSide || 0);
          window.__setCamera([cx, sy + s.camH, cz], [sx, sy + s.targetH, sz], s.fov);
        } else if (s.kind === 'animalMacro') {
          let sx, sy, sz;
          if (s.findSpecies && spCoords[s.findSpecies]) {
            [sx, sy, sz] = spCoords[s.findSpecies];
          } else {
            [sx, sz] = s.subjectXZ;
            sy = groundY(sx, sz);
          }
          const [ox, oy, oz] = s.camOff;
          window.__setCamera([sx + ox, sy + oy, sz + oz], [sx, sy + s.targetH, sz], s.fov);
        } else if (s.kind === 'terrainCamera') {
          const [px, pz] = s.posXZ;
          const [tx, tz] = s.targetXZ;
          const py = groundY(px, pz) + s.dy;
          const ty = groundY(tx, tz) + s.tdy;
          window.__setCamera([px, py, pz], [tx, ty, tz], s.fov);
        } else if (s.kind === 'worldCamera') {
          window.__setCamera(s.pos, s.target, s.fov);
        } else if (s.kind === 'interiorLocal') {
          const b = window.__openInterior(s.interiorId);
          const cR = Math.cos(b.rotY), sR = Math.sin(b.rotY);
          const toW = (lx, ly, lz) => [b.x + lx * cR + lz * sR, b.y + ly, b.z - lx * sR + lz * cR];
          window.__setCamera(toW(...s.localPos), toW(...s.localTarget), s.fov);
        }

        // Render 3 frames so Hero-LOD promotion & shadows settle cleanly
        for (let i = 0; i < 3; i++) e.renderFrame(0.016);
        if (dev?.queue?.onSubmittedWorkDone) await dev.queue.onSubmittedWorkDone();
      }, shot, speciesCoords);

      await new Promise((r) => setTimeout(r, SETTLE_MS));
      const outFile = path.join(OUT_DIR, shot.file);
      await page.screenshot({ path: outFile });
      console.log(`[people-animals ${String(idx + 1).padStart(2)}/${total}] ${shot.id} -> ${shot.file}`);
    };

    const allShots = [...PEOPLE_SHOTS, ...ANIMAL_SHOTS];
    for (let i = 0; i < allShots.length; i++) {
      await captureShot(allShots[i], i, allShots.length);
    }

    const peopleGrid = path.join(OUT_DIR, `${TAG}_people_grid.jpg`);
    const animalsGrid = path.join(OUT_DIR, `${TAG}_animals_grid.jpg`);
    buildContactSheet(PEOPLE_SHOTS, peopleGrid, 'People');
    buildContactSheet(ANIMAL_SHOTS, animalsGrid, 'Animals');

    const report = {
      tag: TAG,
      durationSec: Number(((Date.now() - t0) / 1000).toFixed(1)),
      errors: { console: consoleErrors, page: pageErrors, http: httpErrors, uvWarnings, total: consoleErrors.length + pageErrors.length + httpErrors.length },
      peopleGrid,
      animalsGrid,
      speciesCoords,
      shots: allShots.map((s) => ({ id: s.id, file: s.file, path: path.join(OUT_DIR, s.file), label: s.label })),
    };
    const reportPath = path.join(OUT_DIR, `${TAG}_report.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`[people-animals] DONE (${report.durationSec}s) | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length} | UVWarn=${uvWarnings} -> ${reportPath}`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
