#!/usr/bin/env node
// Twelve views of the summer 406 BCE model. --comparison selects three
// separate imagined works. --sheet-proof checks labels without starting Chrome.
// node tools/verify-water.mjs --tag gate-round [--comparison] [--sheet-proof]
import {waterReview, assertWaterMode, writeWaterSheet} from './water-views.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = (k, def = null) => {
  const i = args.indexOf(k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const plan=waterReview(args.includes('--comparison'));
const SHOTS=plan.shots;
const proof=args.includes('--sheet-proof');
const TAG = getArg('--tag', 'baseline')+(plan.comparison?'-comparison':'')+(proof?'-sheet-proof':'');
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
if (!proof && !executablePath) throw new Error('No Chrome/Edge binary found');

async function main() {
  if(proof) {
    console.log(writeWaterSheet(plan,OUT_DIR,TAG,true));
    return;
  }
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

    await page.goto(`http://127.0.0.1:${server.port}/${plan.query}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 180000 });
    // Import the same module as the monument builder to catch wrong URLs
    // or a cached mode before a single captioned frame is saved.
    const live=await page.evaluate(async()=>({
      query:location.search, fantasy:(await import('/src/data/period.js')).fantasy
    }));
    assertWaterMode(plan,live);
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

    writeWaterSheet(plan,OUT_DIR,TAG);

    const durationSec = +((Date.now() - t0) / 1000).toFixed(1);
    const report = {
      tag: TAG,
      mode: plan.mode,
      live,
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
