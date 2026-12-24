#!/usr/bin/env node
/**
 * Dedicated 12-Shot Architectural Surfaces, Walls & Ground Anti-Tiling Verification Suite (Athens 406 BCE WebGPU)
 *
 * Captures 12 merciless 1:1 macro & architectural shots covering EVERY building, wall, road, stair & ground surface:
 *   S01..S04: Monumental Marble Walls, Paving & Stairs (Erechtheion, Parthenon, Propylaea Ramp, Hephaisteion Stairs)
 *   S05..S07: Residential Plaster, Stone Socles, Cobblestones & Roofs (Kydathenaion, Tripods, Melite/Koile)
 *   S08..S10: Fortification Walls, Retaining Walls & Embankments (Themistoclean Wall/Dipylon, Acropolis Terrace, Theatre)
 *   S11..S12: Large Plazas & Open Terrain Ground (Ilissos Rotunda Cobble Plaza, Agora Beaten-Earth & Stoas)
 *
 * Usage: node tools/verify-surfaces.mjs --tag s01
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

const TAG = getArg('--tag', 's01');
const WIDTH = Number(getArg('--w', 1280));
const HEIGHT = Number(getArg('--h', 800));
const OUT_DIR = path.join(ROOT, 'out', 'surfaces', TAG);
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
    id: 'S01',
    file: 's01_erechtheion_marble_paving.png',
    title: 'S01 · Erechtheion Ashlar Marble Wall, Caryatids & Flagstone Paving',
    pos: [-24, 152.8, -46.8],
    target: [-23, 154.0, -61.0],
    fov: 44, hour: 16.2,
  },
  {
    id: 'S02',
    file: 's02_parthenon_ashlar_steps.png',
    title: 'S02 · Parthenon Stylobate, Cheek Wall, Columns & Acropolis Paving',
    pos: [-66, 152.2, -14.0],
    target: [-12, 158.5, -2.0],
    fov: 48, hour: 16.3,
  },
  {
    id: 'S03',
    file: 's03_propylaea_ramp_stripes.png',
    title: 'S03 · Propylaea Sacred Ramp & Approach Steps (Anti-Corduroy Check)',
    pos: [-208, 130.5, -10.0],
    target: [-168, 136.0, -18.0],
    fov: 50, hour: 16.4,
  },
  {
    id: 'S04',
    file: 's04_hephaisteion_stairs_plinth.png',
    title: 'S04 · Hephaisteion Grand Staircase & Retaining Podium Masonry',
    pos: [-436, null, -451], posH: 1.65,
    target: [-456, null, -454], targetH: 2.20,
    fov: 50, hour: 10.6,
  },
  {
    id: 'S05',
    file: 's05_kydathenaion_cobbles_walls.png',
    title: 'S05 · Kydathenaion Cobblestones, Rubble Wall & Residential Plaster',
    pos: [154, null, -220], posH: 1.80,
    target: [122, null, -242], targetH: 1.80,
    fov: 52, hour: 16.0,
  },
  {
    id: 'S06',
    file: 's06_tripods_plaster_plinths.png',
    title: 'S06 · Street of the Tripods Houses, Ashlar Plinths & Terracotta Roofs',
    pos: [223.8, null, 12.0], posH: 1.75,
    target: [213.8, null, 4.5], targetH: 2.05,
    fov: 54, hour: 15.8,
  },
  {
    id: 'S07',
    file: 's07_melite_hillside_foundations.png',
    title: 'S07 · Melite Steep Hillside Houses, Stone Socles & Street Ground',
    pos: [-534, null, -120], posH: 1.90,
    target: [-565, null, -92], targetH: 2.20,
    fov: 52, hour: 15.8,
  },
  {
    id: 'S08',
    file: 's08_themistoclean_wall_aqueduct.png',
    title: 'S08 · Themistoclean City Wall, Dipylon Towers, Aqueduct & Ground (V9)',
    bookmark: 9,
    hour: 16.0,
  },
  {
    id: 'S09',
    file: 's09_acropolis_retaining_wall_cliff.png',
    title: 'S09 · Acropolis South-Slope Terrace Retaining Walls & Karst Cliffs',
    pos: [-101.8, null, 90.2], posH: 2.6,
    target: [-118.0, null, 84.0], targetH: 3.6,
    fov: 56, hour: 15.6,
  },
  {
    id: 'S10',
    file: 's10_theatre_embankment_bastion.png',
    title: 'S10 · Theatre of Dionysus Bastion, Embankment & Orchestra Ground',
    pos: [92.0, null, 106.0], posH: 2.6,
    target: [38.0, null, 110.0], targetH: 5.2,
    fov: 56, hour: 16.0,
  },
  {
    id: 'S11',
    file: 's11_ilissos_rotunda_plaza_ground.png',
    title: 'S11 · Ilissos Rotunda Cobble Plaza & Open Meadow Ground',
    pos: [322, null, 246], posH: 1.75,
    target: [340, null, 265], targetH: 2.20,
    fov: 50, hour: 16.4,
  },
  {
    id: 'S12',
    file: 's12_agora_earth_stoa_walls.png',
    title: 'S12 · Agora Beaten-Earth Plaza, Tholos, Stoa Masonry & Retaining Wall',
    pos: [-386, null, -388], posH: 1.85,
    target: [-418, null, -378], targetH: 1.80,
    fov: 52, hour: 11.4,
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
          window.__setCamera([shot.pos[0], py, shot.pos[2]], [shot.target[0], ty, shot.target[2]], shot.fov || 50);
        }
        for (let f = 0; f < 10; f++) {
          await new Promise((r) => requestAnimationFrame(r));
        }
      }, s);
      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath });
      console.log(`[surfaces ${String(i + 1).padStart(2, ' ')}/${SHOTS.length}] ${s.id} -> ${s.file}`);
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
out_grid = os.path.join(out_dir, f"{tag}_surfaces_grid.jpg")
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
    console.log(`[surfaces] DONE (${durationSec}s) | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length} | UVWarn=${uvWarnings} -> ${repPath}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
