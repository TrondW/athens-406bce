#!/usr/bin/env node
/**
 * Dedicated 12-Shot Botanical & Trees Photorealism Verification Suite (Athens 406 BCE WebGPU)
 *
 * Captures 12 curated 1:1 macro & vista shots covering EVERY tree species, shrub, and grove in Athens:
 *   T01..T04: Species Macros — Ancient Olive, Italian Cypress, Umbrella Stone Pine, Phaedrus Plane Tree
 *   T05..T09: Urban & Sanctuary Contexts — Mixed Grove (10), Eridanos/Panathenaic Canopy, Kerameikos, Agora, Kydathenaion
 *   T10..T12: Parkland & Mid/Far LOD — Ilissos Parkland, Acropolis South Slope Groves, V6 Panoramic Canopy
 *
 * Usage: node tools/verify-trees.mjs --tag baseline
 */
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

const TAG = getArg('--tag', 'baseline');
const WIDTH = Number(getArg('--w', 1280));
const HEIGHT = Number(getArg('--h', 800));
const OUT_DIR = path.join(ROOT, 'out', 'trees', TAG);
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

const SHOTS = [
  {
    id: 'T01',
    file: 't01_olive_macro.png',
    title: 'T01 · Ancient Attic Olive Macro (Gnarled Trunk, Limbs & Silvery Crown)',
    pos: [-103.5, null, 116.5], posH: 2.0,
    target: [-112.0, null, 112.0], targetH: 2.7,
    fov: 47, hour: 16.0,
  },
  {
    id: 'T02',
    file: 't02_cypress_macro.png',
    title: 'T02 · Italian Cypress Macro (Columnar Flame Silhouette & Scale Fronds)',
    pos: [-114.0, null, 122.4], posH: 2.0,
    target: [-126.0, null, 114.0], targetH: 6.2,
    fov: 55, hour: 15.6,
  },
  {
    id: 'T03',
    file: 't03_stone_pine_macro.png',
    title: 'T03 · Greek Umbrella Stone Pine Macro (Plated Bark & Needle Crown)',
    pos: [-101.8, null, 90.2], posH: 2.6,
    target: [-118.0, null, 84.0], targetH: 6.4,
    fov: 56, hour: 15.6,
  },
  {
    id: 'T04',
    file: 't04_phaedrus_plane_macro.png',
    title: 'T04 · Oriental Plane Tree Macro (Exfoliating Bark & Lobed Canopy)',
    pos: [681.5, null, 427.5], posH: 2.5,
    target: [668.0, null, 415.0], targetH: 5.8,
    fov: 56, hour: 16.0,
  },
  {
    id: 'T05',
    file: 't05_sanctuary_mixed_grove.png',
    title: 'T05 · Open Sanctuary Mixed Grove (Olives, Pines, Plane, Cypress & Shrubs)',
    pos: [-89.5, null, 121.0], posH: 2.4,
    target: [-126.0, null, 94.0], targetH: 6.2,
    fov: 56, hour: 16.2,
  },
  {
    id: 'T06',
    file: 't06_panathenaic_eridanos_canopy.png',
    title: 'T06 · Panathenaic Way & Eridanos Bridge Shade Canopy',
    pos: [-452.0, null, -556.0], posH: 2.2,
    target: [-430.0, null, -536.0], targetH: 4.4,
    fov: 50, hour: 15.8,
  },
  {
    id: 'T07',
    file: 't07_kerameikos_cypresses.png',
    title: 'T07 · Kerameikos Sacred Way Cypresses & Ancient Olives',
    pos: [-746.5, null, -827.5], posH: 2.2,
    target: [-696.0, null, -782.0], targetH: 7.8,
    fov: 58, hour: 16.1,
  },
  {
    id: 'T08',
    file: 't08_agora_plane_shade.png',
    title: 'T08 · Classical Agora Shade Plane Trees & Market Framing',
    pos: [-325.0, null, -420.0], posH: 2.2,
    target: [-288.0, null, -386.0], targetH: 4.5,
    fov: 52, hour: 11.4,
  },
  {
    id: 'T09',
    file: 't09_kydathenaion_courtyard_trees.png',
    title: 'T09 · Kydathenaion Residential Courtyard Olives, Cypresses & Pines',
    pos: [154.0, null, -220.0], posH: 2.2,
    target: [115.0, null, -252.0], targetH: 5.0,
    fov: 54, hour: 16.0,
  },
  {
    id: 'T10',
    file: 't10_ilissos_parkland_groves.png',
    title: 'T10 · Ilissos Valley & Rotunda Parkland Groves',
    pos: [305.0, null, 226.0], posH: 3.0,
    target: [345.0, null, 268.0], targetH: 4.6,
    fov: 50, hour: 16.4,
  },
  {
    id: 'T11',
    file: 't11_south_slope_hillside_groves.png',
    title: 'T11 · Acropolis South Slope Hillside Cypress & Olive Groves',
    pos: [92.0, null, 106.0], posH: 2.6,
    target: [38.0, null, 110.0], targetH: 7.2,
    fov: 56, hour: 16.0,
  },
  {
    id: 'T12',
    file: 't12_panoramic_canopy_v6.png',
    title: 'T12 · South Slope & Citywide Mid-to-Far Tree Canopy Harmony (V6)',
    bookmark: 6,
    hour: 16.0,
  },
];

async function main() {
  const t0 = Date.now();
  const server = await startServer(0);
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--use-gl=angle',
      '--use-angle=metal',
      '--ignore-gpu-blocklist',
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
    page.on('console', (msg) => {
      const txt = msg.text();
      if (txt.includes('uv') && txt.toLowerCase().includes('warn')) uvWarnings++;
      if (msg.type() === 'error') {
        consoleErrors.push(txt);
        console.error('[console.error]', txt);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
      console.error('[pageerror]', String(err));
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        httpErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(`http://127.0.0.1:${server.port}/?view=1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 180000 });
    await page.evaluate(() => {
      if (typeof window.__setHudVisible === 'function') window.__setHudVisible(false);
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') el.style.display = 'none';
      }
    });

    const results = [];
    for (let i = 0; i < SHOTS.length; i++) {
      const s = SHOTS[i];
      await page.evaluate(async (shot) => {
        if (shot.bookmark != null && typeof window.__setBookmark === 'function') {
          window.__setBookmark(shot.bookmark);
          if (shot.hour != null && typeof window.__setHour === 'function') window.__setHour(shot.hour);
        } else {
          if (shot.hour != null && typeof window.__setHour === 'function') window.__setHour(shot.hour);
          const groundY = (wx, wz) => {
            const w = window.__WALKER;
            if (w && typeof w._groundYAt === 'function') return w._groundYAt(wx, wz);
            return window.__heightAt(wx, wz);
          };
          const py = shot.pos[1] != null ? shot.pos[1] : (groundY(shot.pos[0], shot.pos[2]) + (shot.posH || 2.0));
          const ty = shot.target[1] != null ? shot.target[1] : (groundY(shot.target[0], shot.target[2]) + (shot.targetH || 0.4));
          window.__setCamera([shot.pos[0], py, shot.pos[2]], [shot.target[0], ty, shot.target[2]], shot.fov || 48);
        }
        for (let f = 0; f < 10; f++) {
          await new Promise((r) => requestAnimationFrame(r));
        }
      }, s);
      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath });
      console.log(`[trees ${String(i + 1).padStart(2, ' ')}/${SHOTS.length}] ${s.id} -> ${s.file}`);
      results.push({ id: s.id, file: s.file, title: s.title });
    }

    const pyScript = `
import os
from PIL import Image, ImageDraw
out_dir = ${JSON.stringify(OUT_DIR)}
tag = ${JSON.stringify(TAG)}
shots = ${JSON.stringify(SHOTS.map((s) => ({ file: s.file, title: s.title })))}
tw, th = 640, 400
bar = 26
grid = Image.new("RGB", (tw * 3, (th + bar) * 4), (16, 18, 22))
draw = ImageDraw.Draw(grid)
for idx, s in enumerate(shots):
    im = Image.open(os.path.join(out_dir, s["file"])).resize((tw, th), Image.Resampling.LANCZOS)
    cx = (idx % 3) * tw
    cy = (idx // 3) * (th + bar)
    grid.paste(im, (cx, cy))
    draw.rectangle([cx, cy + th, cx + tw, cy + th + bar], fill=(18, 22, 28))
    draw.text((cx + 8, cy + th + 6), s["title"], fill=(235, 240, 246))
out_grid = os.path.join(out_dir, f"{tag}_trees_grid.jpg")
grid.save(out_grid, quality=92)
print("saved", out_grid)
`;
    execFileSync('python3', ['-c', pyScript], { stdio: 'inherit' });

    const durationSec = +((Date.now() - t0) / 1000).toFixed(1);
    const report = {
      tag: TAG,
      durationSec,
      console: consoleErrors,
      page: pageErrors,
      http: httpErrors,
      uvWarnings,
      total: consoleErrors.length + pageErrors.length + httpErrors.length,
      shots: results,
    };
    const repPath = path.join(OUT_DIR, `${TAG}_report.json`);
    fs.writeFileSync(repPath, JSON.stringify(report, null, 2));
    console.log(`[trees] DONE (${durationSec}s) | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length} | UVWarn=${uvWarnings} -> ${repPath}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
