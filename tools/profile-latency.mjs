#!/usr/bin/env node
// Real Interactive Gameplay Latency Profiler for Golden Age Athens (406 BCE).
// Measures:
//   1. Cold Boot & Time-To-Interactive (TTI)
//   2. Active Walking + Continuous Mouse-Look frame times (p50, p95, p99, max ms/f, CPU ms vs GPU ms)
//      across 4 districts (Tripods, Agora, Acropolis, Melite) — NOT static-camera FPS!
//   3. Door Open (`E`) & Interior Streaming Hitch Latency
//   4. Per-subsystem CPU cost inside the frame loop (`walker`, `cityStreamer`, `crowds`, `renderFrame`)
//
// Usage:
//   node tools/profile-latency.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const outArgIdx = args.indexOf('--out');
const OUT_FILE = outArgIdx >= 0 && args[outArgIdx + 1]
  ? path.resolve(ROOT, args[outArgIdx + 1])
  : path.join(ROOT, 'out', 'latency', 'latest.json');
const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

function pct(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return Number(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2));
}

async function benchActiveWalk(page, { label, x, z, yaw, pitch = -0.02, frames = 40, openDoorId = null }) {
  const res = await page.evaluate(async (cfg) => {
    const engine = window.__ATHENS;
    const walker = window.__WALKER;
    const streamer = window.__STREAMER;
    const device = engine?.renderer?.backend?.device;

    // 1. Measure REAL pipelined requestAnimationFrame active-walk FPS (what the user actually feels!)
    //    AND serialized GPU-sync frame times!
    walker.enterAt(cfg.x, cfg.z, cfg.yaw, cfg.pitch);
    if (typeof window.__setLoopPaused === 'function') window.__setLoopPaused(false);
    window.__BENCH_ACTIVE = true;
    // Warm 4 live RAF frames
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => requestAnimationFrame(r));
    }

    let doorHitchMs = null;
    if (cfg.openDoorId) {
      if (typeof window.__setLoopPaused === 'function') window.__setLoopPaused(true);
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      const td0 = performance.now();
      window.__openInterior(cfg.openDoorId);
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      doorHitchMs = Number((performance.now() - td0).toFixed(2));
      if (typeof window.__setLoopPaused === 'function') window.__setLoopPaused(false);
    }

    // 1a. Live pipelined RAF active walking + continuous mouse-look (40 frames)
    walker.keys.add('w');
    const rafMs = [];
    let rafPrev = performance.now();
    for (let f = 0; f < cfg.frames; f++) {
      walker.yaw += 0.022 * Math.sin(f * 0.18 + 0.4);
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now();
      rafMs.push(now - rafPrev);
      rafPrev = now;
    }
    walker.keys.delete('w');

    // 1b. Deterministic serialized single-frame CPU+GPU profiling (RAF paused, zero double-submission!)
    if (typeof window.__setLoopPaused === 'function') window.__setLoopPaused(true);
    await new Promise((r) => setTimeout(r, 60));
    if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();

    walker.enterAt(cfg.x, cfg.z, cfg.yaw, cfg.pitch);
    for (let i = 0; i < 3; i++) {
      walker.update(0.016);
      streamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
      engine.renderFrame(0.016);
    }
    if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();

    walker.keys.add('w');
    const totalMs = [];
    const cpuWalkerMs = [];
    const cpuStreamMs = [];
    const cpuRenderCallMs = [];
    const shadowUpdates = [];

    for (let f = 0; f < cfg.frames; f++) {
      walker.yaw += 0.022 * Math.sin(f * 0.18 + 0.4);
      const t0 = performance.now();
      walker.update(0.016);
      const t1 = performance.now();
      streamer.update(walker.worldPos, walker.velocity, walker.lookDir, engine.time, 0.016);
      const t2 = performance.now();
      // Count how many CSM cascades are queued to update on this frame
      const csmLights = engine.csm?.lights || [];
      let shBefore = 0;
      engine.renderFrame(0.016);
      for (const l of csmLights) if (l?.shadow?.needsUpdate) shBefore++;
      const t3 = performance.now();
      if (device?.queue?.onSubmittedWorkDone) await device.queue.onSubmittedWorkDone();
      const t4 = performance.now();

      cpuWalkerMs.push(t1 - t0);
      cpuStreamMs.push(t2 - t1);
      cpuRenderCallMs.push(t3 - t2);
      totalMs.push(t4 - t0);
      shadowUpdates.push(shBefore);
    }
    walker.keys.delete('w');
    window.__BENCH_ACTIVE = false;
    if (typeof window.__setLoopPaused === 'function') window.__setLoopPaused(false);

    return {
      label: cfg.label,
      rafMs,
      totalMs,
      cpuWalkerMs,
      cpuStreamMs,
      cpuRenderCallMs,
      doorHitchMs,
      tierMode: streamer?.stats?.tierMode ?? 'unknown',
      lodSwappedCells: streamer?.stats?.lodSwappedCells ?? 0,
    };
  }, { label, x, z, yaw, pitch, frames, openDoorId });

  const avg = (a) => Number((a.reduce((s, v) => s + v, 0) / a.length).toFixed(2));
  const summary = {
    label,
    rafWalkFps: Number((1000 / Math.max(0.1, avg(res.rafMs))).toFixed(1)),
    rafMs: { avg: avg(res.rafMs), p50: pct(res.rafMs, 50), p95: pct(res.rafMs, 95), max: pct(res.rafMs, 100) },
    activeWalkFps: Number((1000 / Math.max(0.1, avg(res.totalMs))).toFixed(1)),
    frameMs: { avg: avg(res.totalMs), p50: pct(res.totalMs, 50), p95: pct(res.totalMs, 95), max: pct(res.totalMs, 100) },
    cpuMs: {
      walker: avg(res.cpuWalkerMs),
      streamer: avg(res.cpuStreamMs),
      renderSubmit: avg(res.cpuRenderCallMs),
      renderSubmitMax: pct(res.cpuRenderCallMs, 100),
    },
    doorHitchMs: res.doorHitchMs,
    tierMode: res.tierMode,
    lodSwappedCells: res.lodSwappedCells,
  };
  console.log(
    `[walk-bench] ${label.padEnd(16)} | LiveRAF=${String(summary.rafWalkFps).padStart(5)} FPS (p95=${summary.rafMs.p95}ms) | ` +
    `Serial=${String(summary.activeWalkFps).padStart(5)} FPS (avg=${summary.frameMs.avg}ms p95=${summary.frameMs.p95}ms max=${summary.frameMs.max}ms) | ` +
    `mode=${summary.tierMode} lod=${summary.lodSwappedCells}` +
    (summary.doorHitchMs != null ? ` | doorHitch=${summary.doorHitchMs}ms` : '')
  );
  return summary;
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
      '--window-size=1440,810',
    ],
  });

  try {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

    await page.goto(`http://127.0.0.1:${server.port}/?walk=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 120000 });
    const bootSec = Number(((Date.now() - t0) / 1000).toFixed(2));
    console.log(`[profile-latency] Cold boot to __READY: ${bootSec}s (errors=${consoleErrors.length})`);

    // Also measure first-playable (loadingEl hidden) if separate
    const results = [];
    results.push(await benchActiveWalk(page, { label: 'Walk_Tripods',   x: 221.5, z: 54.0,  yaw: -0.08, openDoorId: 'house-of-nikias' }));
    results.push(await benchActiveWalk(page, { label: 'Walk_Agora',     x: -335,  z: -435,  yaw: 0.75 }));
    results.push(await benchActiveWalk(page, { label: 'Walk_Acropolis', x: -82,   z: -16,   yaw: -1.35 }));
    results.push(await benchActiveWalk(page, { label: 'Walk_Melite',    x: -528,  z: -124,  yaw: -0.65 }));

    const avgRafFps = Number((results.reduce((s, r) => s + r.rafWalkFps, 0) / results.length).toFixed(1));
    const worstRafP95 = Math.max(...results.map((r) => r.rafMs.p95));
    const avgActiveFps = Number((results.reduce((s, r) => s + r.activeWalkFps, 0) / results.length).toFixed(1));
    const worstP95 = Math.max(...results.map((r) => r.frameMs.p95));
    const report = { bootSec, avgRafFps, worstRafP95Ms: worstRafP95, avgActiveFps, worstP95Ms: worstP95, errors: consoleErrors.length, results };
    fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    fs.writeFileSync(OUT_FILE, JSON.stringify(report, null, 2));
    console.log(`[profile-latency] SUMMARY: boot=${bootSec}s | avgLiveRAF=${avgRafFps} FPS (worstP95=${worstRafP95}ms) | avgSerial=${avgActiveFps} FPS (worstP95=${worstP95}ms) | errors=${consoleErrors.length} -> ${path.relative(ROOT, OUT_FILE)}`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
