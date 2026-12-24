#!/usr/bin/env node
// Headless Chrome WebGPU visual verification script for Athens 406 BCE.
// Usage: node tools/render-webgpu.mjs [--views 1,2,3,6,7] [--w 1600] [--h 900]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = (k, def) => {
  const i = args.indexOf(k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const OUT_DIR = path.resolve(getArg('--out-dir', path.join(ROOT, 'out')));
fs.mkdirSync(OUT_DIR, { recursive: true });
const prefix = getArg('--prefix', 'athens');
const views = getArg('--views', '1,2,3,6,7').split(',').map(Number).filter(Boolean);
const width = Number(getArg('--w', 1600));
const height = Number(getArg('--h', 900));

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

const server = await startServer(0, ROOT);
const url = `http://127.0.0.1:${server.port}/?view=${views[0]}`;
console.log(`[render] serving ${url}`);

const browser = await puppeteer.launch({
  executablePath,
  headless: 'new',
  args: [
    '--enable-unsafe-webgpu',
    '--use-angle=metal',
    '--enable-features=Vulkan,WebGPU',
    '--ignore-gpu-blocklist',
    `--window-size=${width},${height}`,
  ],
});

let errorCount = 0;
try {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error') errorCount++;
    console.log(`[browser:${type}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errorCount++;
    console.error(`[browser:pageerror] ${err.stack || err}`);
  });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__READY === true, { timeout: 90000 });

  const info = await page.evaluate(() => ({
    backend: window.__ATHENS?.backendName,
    calls: window.__ATHENS?.renderer?.info?.render?.calls,
    triangles: window.__ATHENS?.renderer?.info?.render?.triangles,
  }));
  console.log(`[render] ready:`, info);

  for (const v of views) {
    await page.evaluate((id) => window.__setBookmark(id), v);
    await new Promise((r) => setTimeout(r, 450));
    const outPath = path.join(OUT_DIR, `${prefix}_v${v}.png`);
    await page.screenshot({ path: outPath });
    console.log(`[render] saved ${outPath}`);
  }
} finally {
  await browser.close();
  await server.close();
}

if (errorCount > 0) {
  console.error(`[render] finished with ${errorCount} browser error(s)`);
  process.exit(1);
}
console.log('[render] all views captured cleanly with 0 browser errors.');
