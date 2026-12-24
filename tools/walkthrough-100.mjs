#!/usr/bin/env node
// Systematic 100-View Street & Temple Walkthrough Photographer for Golden Age Athens (406 BCE).
// Captures 100 distinct camera views at 1280x720 in 5 streaming batches of 20 shots into out/walkthrough_100/,
// updates manifest.json, and generates crisp labeled 4x5 contact sheets (batch_1_grid.jpg..batch_5_grid.jpg).
//
// Usage:
//   node tools/walkthrough-100.mjs --batch 1
//   node tools/walkthrough-100.mjs --batch 1,2,3
//   node tools/walkthrough-100.mjs --batch all
//   node tools/walkthrough-100.mjs --shots 1,2,6,41,42 [--grid-name r2_grid.jpg] [--file-prefix r2_shot]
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

const OUT_DIR = path.resolve(getArg('--out-dir', path.join(ROOT, 'out', 'walkthrough_100')));
fs.mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = Number(getArg('--w', 1280));
const HEIGHT = Number(getArg('--h', 720));
const FILE_PREFIX = getArg('--file-prefix', 'shot');
const GRID_NAME_OVERRIDE = getArg('--grid-name', null);
const GRID_PREFIX = getArg('--grid-prefix', null);
const SPLIT_GRIDS = Number(getArg('--split-grids', 0));
const MEASURE_HERO_FPS = args.includes('--measure-hero-fps');
const SETTLE_MS = Number(getArg('--settle-ms', 260));

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

import { SHOTS } from './city-views.mjs';
export { SHOTS };

function selectShots() {
  const shotsArg = getArg('--shots');
  if (shotsArg) {
    const ids = new Set(shotsArg.split(',').map((s) => Number(s.trim())).filter(Boolean));
    return SHOTS.filter((s) => ids.has(s.id));
  }
  const batchArg = getArg('--batch', '1');
  if (batchArg === 'all') return SHOTS;
  const batches = new Set(batchArg.split(',').map((s) => Number(s.trim())).filter(Boolean));
  return SHOTS.filter((s) => batches.has(s.batch));
}

function buildContactSheet(entries, gridPath, title) {
  const pyScript = `
import json, sys
from PIL import Image, ImageDraw, ImageFont

entries = json.loads(sys.argv[1])
grid_path = sys.argv[2]
title = sys.argv[3]

cols = 4
rows = max(1, (len(entries) + cols - 1) // cols)
tile_w, tile_h = 600, 336
if len(entries) == 20:
    rows = 5
W = cols * tile_w
H = rows * tile_h

canvas = Image.new('RGB', (W, H), (18, 20, 24))
draw = ImageDraw.Draw(canvas)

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

font_title = load_font(17)
font_sub = load_font(13)

for idx, e in enumerate(entries):
    r = idx // cols
    c = idx % cols
    x0 = c * tile_w
    y0 = r * tile_h
    try:
        im = Image.open(e['file']).convert('RGB').resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(im, (x0, y0))
    except Exception as ex:
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], fill=(60, 20, 20))
        draw.text((x0 + 12, y0 + 12), f"ERR: {ex}", fill=(255, 180, 180), font=font_title)

    # Crisp dark label bar at bottom of tile
    bar_h = 44
    overlay = Image.new('RGBA', (tile_w, bar_h), (12, 14, 18, 208))
    canvas.paste(overlay.convert('RGB'), (x0, y0 + tile_h - bar_h))
    # Subtle 1px border around tile
    draw.rectangle([x0, y0, x0 + tile_w - 1, y0 + tile_h - 1], outline=(55, 62, 74), width=1)

    sid = f"#{e['id']:03d}"
    label = f"{sid}  {e['name']}"
    if len(label) > 52:
        label = label[:49] + '...'
    px, py, pz = e['pos']
    sub = f"{e['district']}  |  ENU ({px:.0f}, {py:.0f}m, {pz:.0f})  FOV {e['fov']}"
    draw.text((x0 + 8, y0 + tile_h - bar_h + 4), label, fill=(255, 244, 214), font=font_title)
    draw.text((x0 + 8, y0 + tile_h - bar_h + 24), sub, fill=(182, 198, 218), font=font_sub)

canvas.save(grid_path, 'JPEG', quality=91, optimize=True)
print(f"[grid] saved {grid_path} ({W}x{H}, {len(entries)} tiles)")
`;
  execFileSync('python3', ['-c', pyScript, JSON.stringify(entries), gridPath, title], {
    stdio: 'inherit',
  });
}

function loadManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return Array.isArray(parsed) ? parsed : (parsed.shots || []);
  } catch {
    return [];
  }
}

function saveManifest(manifestPath, newEntries) {
  const existing = loadManifest(manifestPath);
  const byId = new Map();
  for (const e of existing) byId.set(e.id, e);
  for (const e of newEntries) byId.set(e.id, e);
  const sorted = [...byId.values()].sort((a, b) => a.id - b.id);
  fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  console.log(`[walkthrough] updated ${manifestPath} (${sorted.length} total entries)`);
}

async function main() {
  const selected = selectShots();
  if (!selected.length) {
    console.error('[walkthrough] No shots matched selection.');
    process.exit(1);
  }

  const t0 = Date.now();
  const server = await startServer(0, ROOT);
  const url = `http://127.0.0.1:${server.port}/?view=1`;
  console.log(`[walkthrough] serving ${url} — capturing ${selected.length} shot(s) at ${WIDTH}x${HEIGHT}`);

  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--enable-unsafe-webgpu',
      '--use-angle=metal',
      '--enable-features=Vulkan,WebGPU',
      '--ignore-gpu-blocklist',
      `--window-size=${WIDTH},${HEIGHT}`,
    ],
  });

  let errorCount = 0;
  let httpErrorCount = 0;
  const captured = [];
  const heroFps = [];

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('console', (msg) => {
      const type = msg.type();
      if (type === 'error') {
        errorCount++;
        console.error(`[browser:error] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errorCount++;
      console.error(`[browser:pageerror] ${err.stack || err}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        httpErrorCount++;
        console.error(`[http:${res.status()}] ${res.url()}`);
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 90000 });
    await page.evaluate(() => {
      if (window.__setHudVisible) window.__setHudVisible(false);
      for (const id of ['hud', 'controls', 'view-bar', 'loading']) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      }
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') {
          el.style.display = 'none';
        }
      }
    });

    const info = await page.evaluate(() => ({
      backend: window.__ATHENS?.backendName,
      houses: window.__ATHENS?.cityStats?.houseCount,
      citizens: window.__ATHENS?.cityStats?.citizenCount,
    }));
    console.log(`[walkthrough] ready in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, info);

    for (const s of selected) {
      const resolved = await page.evaluate((shot) => {
        const hPos = window.__heightAt(shot.posXZ[0], shot.posXZ[1]);
        const hTgt = window.__heightAt(shot.targetXZ[0], shot.targetXZ[1]);
        const pos = [shot.posXZ[0], Number((hPos + shot.dy).toFixed(2)), shot.posXZ[1]];
        const target = [shot.targetXZ[0], Number((hTgt + shot.tdy).toFixed(2)), shot.targetXZ[1]];
        if (shot.hour != null && window.__setHour) {
          window.__setHour(shot.hour);
        }
        window.__setCamera(pos, target, shot.fov);
        return { pos, target, hPos: Number(hPos.toFixed(2)), hTgt: Number(hTgt.toFixed(2)) };
      }, s);

      // Let WebGPU CSM shadow cascades & rAF settle cleanly
      await new Promise((r) => setTimeout(r, SETTLE_MS));

      const idStr = String(s.id).padStart(3, '0');
      const outFile = path.join(OUT_DIR, `${FILE_PREFIX}_${idStr}.png`);
      await page.screenshot({ path: outFile });

      const entry = {
        id: s.id,
        batch: s.batch,
        name: s.name,
        district: s.district,
        pos: resolved.pos,
        target: resolved.target,
        fov: s.fov,
        hour: s.hour,
        terrainY: resolved.hPos,
        file: outFile,
      };
      captured.push(entry);
      console.log(`[walkthrough] #${idStr} (B${s.batch}) ${s.name} -> pos=${JSON.stringify(resolved.pos)}`);
    }

    if (MEASURE_HERO_FPS) {
      await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
      await page.evaluate(() => {
        if (window.__ATHENS?.resize) window.__ATHENS.resize(1440, 810);
        for (const id of ['hud', 'controls']) {
          const el = document.getElementById(id);
          if (el) el.style.display = '';
        }
        if (window.__setHudVisible) window.__setHudVisible(true);
      });
      for (const vid of [1, 2, 3, 4, 6, 7, 9]) {
        await page.evaluate((id) => window.__setBookmark(id), vid);
        await new Promise((r) => setTimeout(r, 450));
        const stats = await page.evaluate(() => new Promise((resolve) => {
          let frames = 0;
          const start = performance.now();
          const tick = () => {
            frames++;
            const elapsed = performance.now() - start;
            if (elapsed >= 1000) {
              const hudText = document.getElementById('hud')?.textContent || '';
              const m = hudText.match(/(\d+)\s*FPS/);
              resolve({
                rafFps: Number(((frames * 1000) / elapsed).toFixed(1)),
                frames,
                elapsedMs: Math.round(elapsed),
                hudFps: m ? Number(m[1]) : null,
                calls: window.__ATHENS?.renderer?.info?.render?.calls ?? null,
                triangles: window.__ATHENS?.renderer?.info?.render?.triangles ?? null,
              });
            } else {
              requestAnimationFrame(tick);
            }
          };
          requestAnimationFrame(tick);
        }));
        heroFps.push({ view: vid, fps: stats.rafFps, ...stats });
        console.log(`[hero-fps] V${vid}: rAF=${stats.rafFps} FPS (HUD=${stats.hudFps ?? '?'} FPS, calls=${stats.calls}, tris=${stats.triangles})`);
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  // Only merge into canonical manifest.json when capturing canonical shot_NNN.png files
  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  if (FILE_PREFIX === 'shot') {
    saveManifest(manifestPath, captured);
  } else {
    const r2Manifest = path.join(OUT_DIR, `${FILE_PREFIX}_manifest.json`);
    fs.writeFileSync(r2Manifest, JSON.stringify(captured, null, 2) + '\n', 'utf8');
    console.log(`[walkthrough] wrote ${r2Manifest}`);
  }

  // Generate contact sheets per batch (or split chunks / custom grid for --shots)
  if (SPLIT_GRIDS > 0) {
    const gPref = GRID_PREFIX || 'r2_grid';
    for (let i = 0, gIdx = 1; i < captured.length; i += SPLIT_GRIDS, gIdx++) {
      const chunk = captured.slice(i, i + SPLIT_GRIDS);
      buildContactSheet(chunk, path.join(OUT_DIR, `${gPref}_${gIdx}.jpg`), `${gPref} ${gIdx}`);
    }
  } else if (GRID_NAME_OVERRIDE) {
    buildContactSheet(captured, path.join(OUT_DIR, GRID_NAME_OVERRIDE), GRID_NAME_OVERRIDE);
  } else if (getArg('--shots')) {
    buildContactSheet(captured, path.join(OUT_DIR, `${FILE_PREFIX}_grid.jpg`), `${FILE_PREFIX} re-shoots`);
  } else {
    const byBatch = new Map();
    for (const e of captured) {
      if (!byBatch.has(e.batch)) byBatch.set(e.batch, []);
      byBatch.get(e.batch).push(e);
    }
    for (const [b, list] of byBatch.entries()) {
      const gridName = FILE_PREFIX === 'shot' ? `batch_${b}_grid.jpg` : `${FILE_PREFIX}_batch_${b}_grid.jpg`;
      buildContactSheet(list, path.join(OUT_DIR, gridName), `Batch ${b}`);
    }
  }

  if (heroFps.length) {
    console.log('[hero-fps] SUMMARY:', heroFps.map((h) => `V${h.view}=${h.fps}fps`).join(', '));
  }
  console.log(`[walkthrough] finished ${captured.length} shot(s) in ${((Date.now() - t0) / 1000).toFixed(1)}s with ${errorCount} browser error(s), ${httpErrorCount} HTTP 4xx/5xx error(s).`);
  if (errorCount > 0 || httpErrorCount > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[walkthrough] fatal error:', err);
  process.exit(1);
});
