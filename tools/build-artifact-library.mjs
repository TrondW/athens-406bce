/**
 * Generates docs/ArtifactLibrary.html from data/manifests/artifacts_catalog.json.
 * Zero external dependencies, 100% MIT-safe (references local external_assets
 * photos when downloaded, falling back gracefully to public-domain museum URLs).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = path.join(ROOT, 'data/manifests/artifacts_catalog.json');
const OUT = path.join(ROOT, 'docs/ArtifactLibrary.html');

const data = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
const payload = JSON.stringify(data).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Athens 406 BCE — Living Museum Artifact Library</title>
<style>
  :root{--bg:#151310;--card:#1f1c17;--line:#352f25;--ink:#efe8da;--muted:#a89c87;--gold:#c89d54;--sage:#7d9b76;--terra:#b56b45;--radius:12px}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.45}
  header{padding:28px 32px 20px;border-bottom:1px solid var(--line);background:linear-gradient(180deg,#211d17,#151310)}
  h1{margin:0 0 6px;font-size:26px;font-weight:650;letter-spacing:-0.01em}
  .sub{color:var(--muted);font-size:14px;max-width:780px}
  .stats{display:flex;gap:14px;flex-wrap:wrap;margin-top:14px}
  .stat{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:13px;color:var(--muted)}
  .stat b{color:var(--ink)}
  .controls{display:flex;gap:10px;flex-wrap:wrap;padding:16px 32px;border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(21,19,16,.94);backdrop-filter:blur(8px);z-index:10}
  input,select{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 12px;font-size:13px}
  input{min-width:240px;flex:1}
  main{padding:24px 32px 64px;display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:18px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s}
  .card:hover{border-color:var(--gold)}
  .thumb{aspect-ratio:4/3;background:#0e0c09;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}
  .thumb img{width:100%;height:100%;object-fit:contain}
  .badge{position:absolute;top:10px;left:10px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;background:rgba(21,19,16,.84);border:1px solid var(--line);text-transform:uppercase;letter-spacing:.04em}
  .badge.glb{left:auto;right:10px;background:#233120;border-color:#4b6b46;color:#b8e0b0}
  .body{padding:14px;display:flex;flex-direction:column;gap:7px;flex:1}
  .title{font-size:14.5px;font-weight:600;line-height:1.3}
  .meta{font-size:12px;color:var(--muted)}
  .tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:2px}
  .tag{font-size:11px;padding:2px 7px;border-radius:6px;background:#28231c;color:#c9bca5;border:1px solid #3a3227}
  .tag.cat{color:#e6c27a;border-color:#5a492b}
  .actions{display:flex;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid var(--line);font-size:12px}
  .actions a,.actions button{color:var(--gold);background:none;border:1px solid var(--line);border-radius:7px;padding:5px 10px;cursor:pointer;text-decoration:none;font:inherit}
  .actions a:hover,.actions button:hover{border-color:var(--gold);background:#29241c}
  .empty{grid-column:1/-1;text-align:center;color:var(--muted);padding:48px 0}
</style>
</head>
<body>
<header>
  <h1>Athens 406 BCE — Living Museum Artifact Library</h1>
  <div class="sub">
    Verified Public Domain / CC0 ancient Greek artifacts dated &le; 406 BCE for populating streets, sanctuaries, workshops, and interiors.
    Every entry preserves its museum accession number, record permalink, physical dimensions, and headless Blender Photo-to-3D spec.
  </div>
  <div class="stats" id="stats"></div>
</header>
<div class="controls">
  <input id="q" type="search" placeholder="Search title, accession, medium, district…">
  <select id="size"><option value="">All sizes</option><option value="small">Small (&lt; 28 cm)</option><option value="medium">Medium (28–65 cm)</option><option value="large">Large (&ge; 65 cm)</option></select>
  <select id="museum"><option value="">All museums</option></select>
  <select id="category"><option value="">All categories</option></select>
  <select id="district"><option value="">All districts</option></select>
  <select id="model"><option value="">All items</option><option value="glb">3D GLB Built</option><option value="photo">Photo Ready</option></select>
</div>
<main id="grid"></main>
<script>
const CATALOG = ${payload};
const items = CATALOG.items || [];
const uniq = (arr) => [...new Set(arr)].sort();

const fill = (id, vals) => {
  const el = document.getElementById(id);
  for (const v of vals) { const o = document.createElement('option'); o.value = v; o.textContent = v; el.appendChild(o); }
};
fill('museum', uniq(items.map(i => i.museumShort)));
fill('category', uniq(items.map(i => i.category)));
fill('district', uniq(items.flatMap(i => i.districtTags || [])));

const glbCount = items.filter(i => i.modelPath).length;
document.getElementById('stats').innerHTML = [
  ['Total', items.length],
  ['Small', CATALOG.counts?.bySize?.small || 0],
  ['Medium', CATALOG.counts?.bySize?.medium || 0],
  ['Large', CATALOG.counts?.bySize?.large || 0],
  ['3D GLBs Built', glbCount],
  ['Cutoff', '406 BCE'],
].map(([k, v]) => \`<span class="stat">\${k}: <b>\${v}</b></span>\`).join('');

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const sz = document.getElementById('size').value;
  const mu = document.getElementById('museum').value;
  const ca = document.getElementById('category').value;
  const di = document.getElementById('district').value;
  const mo = document.getElementById('model').value;
  const list = items.filter(i => {
    if (sz && i.sizeClass !== sz) return false;
    if (mu && i.museumShort !== mu) return false;
    if (ca && i.category !== ca) return false;
    if (di && !(i.districtTags || []).includes(di)) return false;
    if (mo === 'glb' && !i.modelPath) return false;
    if (mo === 'photo' && i.modelPath) return false;
    if (q) {
      const hay = [i.id, i.title, i.museum, i.accession, i.medium, i.category, i.dateDisplay, ...(i.districtTags || [])].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const grid = document.getElementById('grid');
  if (!list.length) { grid.innerHTML = '<div class="empty">No matching artifacts.</div>'; return; }
  grid.innerHTML = list.map(i => \`
    <article class="card">
      <div class="thumb">
        <span class="badge">\${esc(i.sizeClass)}</span>
        \${i.modelPath ? '<span class="badge glb">3D GLB</span>' : ''}
        <img loading="lazy" src="../\${esc(i.localPhoto)}" onerror="this.onerror=null;this.src='\${esc(i.imageUrl)}'" alt="\${esc(i.title)}">
      </div>
      <div class="body">
        <div class="title">\${esc(i.title)}</div>
        <div class="meta">\${esc(i.museumShort)} &middot; \${esc(i.accession)} &middot; \${esc(i.dateDisplay)}</div>
        <div class="meta">\${esc(i.medium)} &middot; \${esc(Math.round((i.photoTo3d?.heightM || 0)*100))} cm h</div>
        <div class="tags">
          <span class="tag cat">\${esc(i.category)}</span>
          \${(i.districtTags || []).slice(0, 3).map(d => \`<span class="tag">\${esc(d)}</span>\`).join('')}
        </div>
        <div class="actions">
          <a href="\${esc(i.record)}" target="_blank" rel="noopener">Museum record</a>
          <button onclick='navigator.clipboard.writeText(\${JSON.stringify(JSON.stringify({id:i.id,modelPath:i.modelPath,photoTo3d:i.photoTo3d,record:i.record}))});this.textContent="Copied!"'>Copy spec</button>
        </div>
      </div>
    </article>\`).join('');
}
for (const id of ['q','size','museum','category','district','model']) {
  document.getElementById(id).addEventListener('input', render);
  document.getElementById(id).addEventListener('change', render);
}
render();
</script>
</body>
</html>
`;

fs.writeFileSync(OUT, html, 'utf8');
console.log(`Wrote ${path.relative(ROOT, OUT)} (${data.items.length} artifacts, ${glbCountStr(data.items)} with 3D GLBs)`);
function glbCountStr(arr) { return arr.filter(x => x.modelPath).length; }
