#!/usr/bin/env node
// Citywide Ground-Connection, Plinth-Cutout & Ergonomic-Stair Audit Suite for Golden Age Athens (406 BCE).
// Captures 12 targeted eye-level closeups of building doorways, plinths, hillside terraces, residential
// stairs, enterable thresholds, monument/stoa/rotunda podium steps & road stairs into out/ground_audit/rN/,
// PLUS runs a live programmatic geometry & walkability audit of enterable doors, monuments & walkable surfaces!
//
// Usage:
//   node tools/audit-ground-stairs.mjs --round 50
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

const ROUND = Number(getArg('--round', 50));
const WIDTH = Number(getArg('--w', 1440));
const HEIGHT = Number(getArg('--h', 810));
const OUT_DIR = path.join(ROOT, 'out', 'ground_audit', `r${ROUND}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

const AUDIT_SHOTS = [
  {
    id: 1,
    file: 'g01_tripods_nikias_threshold.png',
    label: 'G01 · Tripods Enterable Thresholds (Nikias & Street)',
    kind: 'terrainCamera',
    posXZ: [223.8, 48.2],
    dy: 1.55,
    targetXZ: [232.0, 42.5],
    tdy: 1.10,
    fov: 50,
    hour: 15.8,
  },
  {
    id: 2,
    file: 'g02_tripods_workshops_steps.png',
    label: 'G02 · Tripods West-Side Enterable Parallel Stairs',
    kind: 'terrainCamera',
    posXZ: [223.8, 12.0],
    dy: 1.75,
    targetXZ: [213.8, 4.5],
    tdy: 2.05,
    fov: 54,
    hour: 15.8,
  },
  {
    id: 3,
    file: 'g03_melite_steep_stairs_1.png',
    label: 'G03 · Melite Steep Hillside Houses, Plinths & Stairs',
    kind: 'terrainCamera',
    posXZ: [-534, -120],
    dy: 1.9,
    targetXZ: [-565, -92],
    tdy: 2.2,
    fov: 52,
    hour: 15.8,
  },
  {
    id: 4,
    file: 'g04_koile_pnyx_hillside_doors.png',
    label: 'G04 · Koile / Pnyx Slope Doors, Terraces & Risers',
    kind: 'terrainCamera',
    posXZ: [-552, 68],
    dy: 1.9,
    targetXZ: [-588, 92],
    tdy: 2.4,
    fov: 52,
    hour: 15.8,
  },
  {
    id: 5,
    file: 'g05_kydathenaion_doors_plinths.png',
    label: 'G05 · Kydathenaion Street-Level Doors & Plinth Cutouts',
    kind: 'terrainCamera',
    posXZ: [154, -220],
    dy: 1.65,
    targetXZ: [122, -242],
    tdy: 1.60,
    fov: 50,
    hour: 16.0,
  },
  {
    id: 6,
    file: 'g06_south_slope_houses_stairs.png',
    label: 'G06 · South Slope / Peripatos Hillside Stairs & Foundations',
    kind: 'terrainCamera',
    posXZ: [152, 188],
    dy: 2.0,
    targetXZ: [126, 212],
    tdy: 2.2,
    fov: 52,
    hour: 16.0,
  },
  {
    id: 7,
    file: 'g07_agora_stoas_steps.png',
    label: 'G07 · Agora Stoa of Zeus & Royal Stoa Steps/Podium',
    kind: 'terrainCamera',
    posXZ: [-372, -482],
    dy: 1.75,
    targetXZ: [-399, -484],
    tdy: 1.40,
    fov: 50,
    hour: 11.4,
  },
  {
    id: 8,
    file: 'g08_agora_tholos_bouleuterion.png',
    label: 'G08 · Agora Tholos, Bouleuterion & South Stoa I Podiums',
    kind: 'terrainCamera',
    posXZ: [-386, -388],
    dy: 1.85,
    targetXZ: [-418, -378],
    tdy: 1.80,
    fov: 52,
    hour: 11.4,
  },
  {
    id: 9,
    file: 'g09_hephaisteion_stairs_base.png',
    label: 'G09 · Hephaisteion Stair Foot & Retaining Plinth Contact',
    kind: 'terrainCamera',
    posXZ: [-436, -451],
    dy: 1.65,
    targetXZ: [-456, -454],
    tdy: 2.20,
    fov: 50,
    hour: 10.6,
  },
  {
    id: 10,
    file: 'g10_propylaea_ramp_base.png',
    label: 'G10 · Propylaea Sacred Ramp Base & First Risers',
    kind: 'worldCamera',
    pos: [-208, 130.5, -10.0],
    target: [-168, 136.0, -18.0],
    fov: 50,
    hour: 16.4,
  },
  {
    id: 11,
    file: 'g11_ilissos_rotunda_steps.png',
    label: 'G11 · Ilissos Bronze Rotunda Podium & Plaza Steps',
    kind: 'terrainCamera',
    posXZ: [322, 246],
    dy: 1.75,
    targetXZ: [340, 265],
    tdy: 2.20,
    fov: 50,
    hour: 16.4,
  },
  {
    id: 12,
    file: 'g12_kerameikos_houses_dipylon.png',
    label: 'G12 · Kerameikos Houses, Tombs & Dipylon Gate Grounding',
    kind: 'terrainCamera',
    posXZ: [-645, -752],
    dy: 1.85,
    targetXZ: [-678, -781],
    tdy: 2.20,
    fov: 52,
    hour: 16.1,
  },
];

function buildGrid(manifest, roundNum, summary) {
  const py = `
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

manifest = json.loads(sys.argv[1])
out_dir = sys.argv[2]
round_num = int(sys.argv[3])
summary = sys.argv[4]

def load_font(sz):
    for p in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc']:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()

ft = load_font(20)
fs = load_font(14)
cols, rows, tw, th = 3, 4, 800, 450
canvas = Image.new('RGB', (cols * tw, rows * th), (14, 16, 20))
draw = ImageDraw.Draw(canvas)
for i, e in enumerate(manifest):
    r, c = i // cols, i % cols
    x0, y0 = c * tw, r * th
    im = Image.open(e['path']).convert('RGB').resize((tw, th), Image.Resampling.LANCZOS)
    canvas.paste(im, (x0, y0))
    bh = 46
    bar = Image.new('RGB', (tw, bh), (12, 14, 18))
    canvas.paste(Image.blend(canvas.crop((x0, y0 + th - bh, x0 + tw, y0 + th)), bar, 0.78), (x0, y0 + th - bh))
    draw.rectangle([x0, y0, x0 + tw - 1, y0 + th - 1], outline=(58, 66, 78), width=1)
    draw.text((x0 + 10, y0 + th - bh + 4), e['label'], fill=(255, 244, 214), font=ft)
    meta = f"Ground Audit R{round_num} | {summary}" if i == 0 else e.get('meta', '')
    draw.text((x0 + 10, y0 + th - bh + 26), meta[:92], fill=(185, 204, 224), font=fs)

grid_path = os.path.join(out_dir, f"r{round_num}_ground_grid.jpg")
canvas.save(grid_path, 'JPEG', quality=92, optimize=True)
print(f"[ground-audit] saved {grid_path}")
`;
  execFileSync('python3', ['-c', py, JSON.stringify(manifest), OUT_DIR, String(ROUND), summary], { stdio: 'inherit' });
}

async function main() {
  const t0 = Date.now();
  const server = await startServer(0, ROOT);
  const url = `http://127.0.0.1:${server.port}/?view=1`;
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

  const consoleErrors = [];
  const pageErrors = [];
  const manifest = [];
  let auditStats = {};

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => pageErrors.push(e.stack || String(e)));

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });

    // Programmatic mathematical audit of residential buildings, enterable doors, and monuments!
    auditStats = await page.evaluate(() => {
      const hAt = window.__heightAt;
      const walker = window.__WALKER;
      const interiors = window.__INTERIORS;
      const out = {
        enterableDoors: [],
        neighborhoodAudit: window.__ATHENS?.groundAudit || null,
        monumentAudit: window.__ATHENS?.monumentGroundAudit || null,
      };
      if (interiors?.entries) {
        for (const e of interiors.entries) {
          const s = e.spec;
          const cosR = Math.cos(s.rotY), sinR = Math.sin(s.rotY);
          const toW = (lx, lz) => [s.x + lx * cosR + lz * sinR, s.z - lx * sinR + lz * cosR];
          const [dx1, dz1] = toW(0, s.d * 0.5 + 0.55);
          const [dx2, dz2] = toW(0, s.d * 0.5 + 1.45);
          const [dx3, dz3] = toW(0, s.d * 0.5 + 2.40);
          const g1 = walker?._groundYAt ? walker._groundYAt(dx1, dz1) : hAt(dx1, dz1);
          const g2 = walker?._groundYAt ? walker._groundYAt(dx2, dz2) : hAt(dx2, dz2);
          const g3 = walker?._groundYAt ? walker._groundYAt(dx3, dz3) : hAt(dx3, dz3);
          out.enterableDoors.push({
            id: s.id,
            floorY: Number(e.floorY.toFixed(3)),
            street055mY: Number(g1.toFixed(3)),
            street145mY: Number(g2.toFixed(3)),
            street240mY: Number(g3.toFixed(3)),
            dropAtDoor: Number((e.floorY - g1).toFixed(3)),
            dropAt145m: Number((e.floorY - g2).toFixed(3)),
          });
        }
      }
      return out;
    });

    await page.evaluate(() => {
      if (window.__setHudVisible) window.__setHudVisible(false);
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') el.style.display = 'none';
      }
    });

    for (const s of AUDIT_SHOTS) {
      let meta = '';
      if (s.kind === 'terrainCamera') {
        const info = await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          const hPos = window.__heightAt(shot.posXZ[0], shot.posXZ[1]);
          const hTgt = window.__heightAt(shot.targetXZ[0], shot.targetXZ[1]);
          const pos = [shot.posXZ[0], Number((hPos + shot.dy).toFixed(2)), shot.posXZ[1]];
          const target = [shot.targetXZ[0], Number((hTgt + shot.tdy).toFixed(2)), shot.targetXZ[1]];
          window.__setCamera(pos, target, shot.fov);
          return { pos };
        }, s);
        meta = `ENU (${info.pos[0].toFixed(0)}, ${info.pos[1].toFixed(1)}m, ${info.pos[2].toFixed(0)}) @ ${s.hour}h`;
      } else {
        await page.evaluate((shot) => {
          if (shot.hour != null && window.__setHour) window.__setHour(shot.hour);
          window.__setCamera(shot.pos, shot.target, shot.fov);
        }, s);
        meta = `ENU (${s.pos[0].toFixed(0)}, ${s.pos[1].toFixed(1)}m, ${s.pos[2].toFixed(0)}) @ ${s.hour}h`;
      }
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
      await new Promise((r) => setTimeout(r, 260));
      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath });
      manifest.push({ id: s.id, file: s.file, path: outPath, label: s.label, meta });
      console.log(`[ground ${String(s.id).padStart(2, '0')}/12] ${s.file}`);
    }
  } finally {
    await browser.close();
    await server.close();
  }

  const summary = `Err=${consoleErrors.length}/${pageErrors.length} | Enterable=${auditStats.enterableDoors?.length || 0}`;
  buildGrid(manifest, ROUND, summary);
  const reportPath = path.join(OUT_DIR, `r${ROUND}_ground_report.json`);
  fs.writeFileSync(reportPath, JSON.stringify({ round: ROUND, durationSec: Number(((Date.now() - t0) / 1000).toFixed(1)), errors: { console: consoleErrors, page: pageErrors }, auditStats, shots: manifest }, null, 2));
  console.log(`[ground-audit] DONE in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${reportPath}`);
  console.log('[ground-audit] Enterable doors:', JSON.stringify(auditStats.enterableDoors, null, 2));
  if (auditStats.neighborhoodAudit) console.log('[ground-audit] Neighborhood audit:', JSON.stringify(auditStats.neighborhoodAudit));
  if (auditStats.monumentAudit) console.log('[ground-audit] Monument audit:', JSON.stringify(auditStats.monumentAudit));
}

main().catch((e) => { console.error(e); process.exit(1); });
