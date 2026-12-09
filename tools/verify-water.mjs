#!/usr/bin/env node
/**
 * Dedicated 12-Shot Water Photorealism Verification Suite (Athens 406 BCE WebGPU)
 *
 * Captures 12 curated 1:1 macro & vista shots covering EVERY water body in Athens:
 *   W01..W02: Eridanos River (Panathenaic Way stone arch bridge + Kerameikos mossy bank)
 *   W03..W06: Public Fountains & Reflecting Pools (Agora Krene, Enneakrounos Nymphaeum,
 *             Dionysus Reflecting Court, SE Fountain House 9-spout draw basin)
 *   W07..W09: Ilissos River (Phaedrus plane-tree bank), Ilissos Aqueduct channel, Great Drain
 *   W10..W12: Saronic Gulf / Phaleron Bay shoreline, Acropolis sea vista, V7 panoramic Aegean Sea
 *
 * Usage: node tools/verify-water.mjs --tag baseline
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
const OUT_DIR = path.join(ROOT, 'out', 'water', TAG);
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
    id: 'W01',
    file: 'w01_eridanos_bridge_macro.png',
    title: 'W01 · Eridanos River & Panathenaic Stone Arch Bridge Macro',
    pos: [-443.5, null, -553.5], posH: 1.9,
    target: [-430.5, null, -552.0], targetH: 0.45,
    fov: 48, hour: 15.8,
  },
  {
    id: 'W02',
    file: 'w02_eridanos_kerameikos_bank.png',
    title: 'W02 · Eridanos Stream Bank, Pebbles & Reeds (Kerameikos)',
    pos: [-676.0, null, -660.0], posH: 2.4,
    target: [-696.0, null, -673.0], targetH: 0.20,
    fov: 48, hour: 15.6,
  },
  {
    id: 'W03',
    file: 'w03_agora_krene_fountain.png',
    title: 'W03 · Agora Public Krene Fountain House (Spouts, Jets & Basin)',
    pos: [-365.4, null, -484.4], posH: 2.1,
    target: [-368.5, null, -488.5], targetH: 1.15,
    fov: 44, hour: 14.8,
  },
  {
    id: 'W04',
    file: 'w04_agora_enneakrounos_nymphaeum.png',
    title: 'W04 · Agora Enneakrounos Nymphaeum Reflecting Pools & 9 Spouts',
    pos: [-343.0, null, -403.5], posH: 3.4,
    target: [-355.0, null, -408.5], targetH: 0.85,
    fov: 48, hour: 15.4,
  },
  {
    id: 'W05',
    file: 'w05_dionysus_reflecting_court.png',
    title: 'W05 · Sanctuary of Dionysus Reflecting Pool & Spouts',
    pos: [74.6, null, 156.8], posH: 3.1,
    target: [63.2, null, 161.2], targetH: 0.85,
    fov: 50, hour: 15.4,
  },
  {
    id: 'W06',
    file: 'w06_se_fountain_house_basin.png',
    title: 'W06 · SE Fountain House (Enneakrounos) 9-Spout Basin Macro',
    pos: [-253.4, null, -277.6], posH: 2.05,
    target: [-257.6, null, -274.2], targetH: 0.95,
    fov: 54, hour: 11.4,
  },
  {
    id: 'W07',
    file: 'w07_ilissos_river_phaedrus.png',
    title: 'W07 · Ilissos River & Phaedrus Plane-Tree Bank Macro',
    pos: [666.0, null, 415.5], posH: 2.4,
    target: [686.0, null, 423.0], targetH: 0.25,
    fov: 48, hour: 16.0,
  },
  {
    id: 'W08',
    file: 'w08_ilissos_aqueduct_channel.png',
    title: 'W08 · Ilissos Grand Aqueduct Elevated Water Channel',
    aqueduct: { x0: 245, z0: -110, x1: 485, z1: 115, deckLift: 18.0, tPos: 0.38, tTgt: 0.72 },
    fov: 46, hour: 16.2,
  },
  {
    id: 'W09',
    file: 'w09_agora_great_drain_trough.png',
    title: 'W09 · Agora Great Drain Masonry Channel Macro',
    pos: [-401.5, null, -352.0], posH: 2.1,
    target: [-400.5, null, -388.0], targetH: 0.20,
    fov: 48, hour: 15.2,
  },
  {
    id: 'W10',
    file: 'w10_phaleron_bay_shoreline.png',
    title: 'W10 · Saronic Gulf & Phaleron Bay Shoreline / Salamis Coast',
    pos: [-3250.0, 48.0, 3450.0],
    target: [-4520.0, 0.0, 4680.0],
    fov: 46, hour: 16.4,
  },
  {
    id: 'W11',
    file: 'w11_acropolis_aegean_sea_vista.png',
    title: 'W11 · Acropolis Lookout Toward Saronic Gulf & Salamis Island',
    pos: [-160.0, 210.0, -40.0],
    target: [-6500.0, -25.0, -4800.0],
    fov: 46, hour: 16.4,
  },
  {
    id: 'W12',
    file: 'w12_v7_panoramic_aegean_horizon.png',
    title: 'W12 · Wide Panoramic Aegean Sea, Salamis & Coastal Bathymetry',
    bookmark: 7,
    hour: 16.4,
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
    const page = await browser.newPage();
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
        } else if (shot.aqueduct) {
          if (shot.hour != null && typeof window.__setHour === 'function') window.__setHour(shot.hour);
          const aq = shot.aqueduct;
          const dx = aq.x1 - aq.x0, dz = aq.z1 - aq.z0;
          let hMax = -1e9;
          for (let k = 0; k <= 24; k++) {
            const t = k / 24;
            hMax = Math.max(hMax, window.__heightAt(aq.x0 + dx * t, aq.z0 + dz * t));
          }
          const deckY = hMax + aq.deckLift;
          const len = Math.hypot(dx, dz);
          const sideX = -dz / len, sideZ = dx / len;
          const px = aq.x0 + dx * aq.tPos + sideX * 3.8;
          const pz = aq.z0 + dz * aq.tPos + sideZ * 3.8;
          const tx = aq.x0 + dx * aq.tTgt;
          const tz = aq.z0 + dz * aq.tTgt;
          window.__setCamera([px, deckY + 4.8, pz], [tx, deckY + 0.9, tz], shot.fov || 46);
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
      console.log(`[water ${String(i + 1).padStart(2, ' ')}/${SHOTS.length}] ${s.id} -> ${s.file}`);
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
out_grid = os.path.join(out_dir, f"{tag}_water_grid.jpg")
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
    console.log(`[water] DONE (${durationSec}s) | Err=${consoleErrors.length}/${pageErrors.length}/${httpErrors.length} | UVWarn=${uvWarnings} -> ${repPath}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
