/**
 * Generates docs/LostPlaces.html from data/manifests/lost_places_406bce.json.
 * No outside packages. Positions come from the city plan.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityPlan } from '../src/city/city-plan.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'data/manifests/lost_places_406bce.json');
const OUT = path.join(ROOT, 'docs/LostPlaces.html');

const data = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
// Where a place stands is decided in src/city/lost-sites.js. Copy it here.
const stands = new Map(cityPlan().sites.map(s => [s.id, s]));
for (const item of data.items) {
  const s = stands.get(item.id);
  if (s && item.suggestedCoords) Object.assign(item.suggestedCoords, { x: +s.x.toFixed(1), z: +s.z.toFixed(1) });
}
const text = JSON.stringify(data, null, 2) + '\n';
if (text !== fs.readFileSync(MANIFEST, 'utf8')) fs.writeFileSync(MANIFEST, text);
const payload = JSON.stringify(data).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Athens 406 BCE — Lost &amp; Unlocated Places</title>
<style>
  :root{--bg:#151310;--card:#1f1c17;--line:#352f25;--ink:#efe8da;--muted:#a89c87;--gold:#c89d54;--sage:#7d9b76;--terra:#b56b45;--radius:12px}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.48}
  header{padding:28px 32px 20px;border-bottom:1px solid var(--line);background:linear-gradient(180deg,#211d17,#151310)}
  h1{margin:0 0 6px;font-size:26px;font-weight:650}
  .sub{color:var(--muted);font-size:14px;max-width:820px}
  .stats{display:flex;gap:12px;flex-wrap:wrap;margin-top:14px}
  .stat{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:13px;color:var(--muted)}
  .stat b{color:var(--ink)}
  .controls{display:flex;gap:10px;flex-wrap:wrap;padding:16px 32px;border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(21,19,16,.94);backdrop-filter:blur(8px);z-index:10}
  input,select{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 12px;font-size:13px}
  input{min-width:240px;flex:1}
  main{padding:24px 32px 64px;display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:18px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:18px;display:flex;flex-direction:column;gap:9px;transition:border-color .15s}
  .card:hover{border-color:var(--gold)}
  .top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
  .title{font-size:16.5px;font-weight:650}
  .greek{font-size:13px;color:var(--gold);margin-top:2px}
  .badge{font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;background:#2a241b;border:1px solid var(--line);text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
  .badge.built{background:#233120;border-color:#4b6b46;color:#b8e0b0}
  .meta{font-size:12.5px;color:var(--muted)}
  .desc{font-size:13.5px;color:#dfd6c5}
  .sources{font-size:12px;color:var(--muted);background:#181511;border:1px solid #2b251d;border-radius:8px;padding:9px 11px}
  .sources b{color:var(--ink)}
  .sources ul{margin:4px 0 0;padding-left:18px}
  .tags{display:flex;gap:5px;flex-wrap:wrap}
  .tag{font-size:11px;padding:2px 7px;border-radius:6px;background:#28231c;color:#c9bca5;border:1px solid #3a3227}
  .actions{display:flex;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid var(--line);font-size:12px}
  .actions button{color:var(--gold);background:none;border:1px solid var(--line);border-radius:7px;padding:5px 10px;cursor:pointer;font:inherit}
  .actions button:hover{border-color:var(--gold);background:#29241c}
</style>
</head>
<body>
<header>
  <h1>Athens 406 BCE — Lost &amp; Unlocated Places</h1>
  <div class="sub">
    Ancient Athenian sanctuaries, courts, stoas, shrines, and civic halls attested in primary texts (&le; 406 BCE) that have no securely identified surviving ruins.
    Every placement and reconstruction plan is explicitly <b>conjectural</b> (D02 / D13) and linked to the 126-item Living Museum Artifact Library (D18).
  </div>
  <div class="stats" id="stats"></div>
</header>
<div class="controls">
  <input id="q" type="search" placeholder="Search name, Greek name, source, district…">
  <select id="type"><option value="">All types</option></select>
  <select id="tier"><option value="">All tiers</option><option value="attested-unlocated">Attested Unlocated</option><option value="hypothesized-conjectural">Hypothesized / Conjectural</option></select>
  <select id="wave"><option value="">All waves</option><option value="1">Wave 1 — Agora Heart</option><option value="2">Wave 2 — Old Civic Quarter</option><option value="3">Wave 3 — Courts &amp; Demes</option><option value="4">Wave 4 — Suburbs &amp; Piraeus</option></select>
  <select id="status"><option value="">All statuses</option><option value="unlocated">Unlocated</option><option value="disputed">Disputed</option><option value="vanished">Vanished</option><option value="hypothesized">Hypothesized</option></select>
  <select id="kit"><option value="">All entries</option><option value="built">3D Kit Ready</option><option value="plan">Plan Only</option></select>
</div>
<main id="grid"></main>
<script>
const DATA = ${payload};
const items = DATA.items || [];
const uniq = arr => [...new Set(arr)].sort();
const fill = (id, vals) => {
  const el = document.getElementById(id);
  for (const v of vals) { const o = document.createElement('option'); o.value = v; o.textContent = v; el.appendChild(o); }
};
fill('type', uniq(items.map(i => i.type)));
const builtCount = items.filter(i => i.reconstructionPlan?.builder).length;
document.getElementById('stats').innerHTML = [
  ['Total Sites', items.length],
  ['Attested Unlocated', items.filter(i => i.tier === 'attested-unlocated').length],
  ['Hypothesized', items.filter(i => i.tier === 'hypothesized-conjectural').length],
  ['3D Kit Ready', builtCount],
  ['Waves', '1–4'],
].map(([k, v]) => \`<span class="stat">\${k}: <b>\${v}</b></span>\`).join('');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const ty = document.getElementById('type').value;
  const ti = document.getElementById('tier').value;
  const wa = document.getElementById('wave').value;
  const st = document.getElementById('status').value;
  const ki = document.getElementById('kit').value;
  const list = items.filter(i => {
    if (ty && i.type !== ty) return false;
    if (ti && i.tier !== ti) return false;
    if (wa && String(i.wave) !== wa) return false;
    if (st && i.status !== st) return false;
    if (ki === 'built' && !i.reconstructionPlan?.builder) return false;
    if (ki === 'plan' && i.reconstructionPlan?.builder) return false;
    if (q) {
      const hay = [i.id, i.name, i.greekName, i.approxDistrict, i.knownDetails, ...(i.ancientSources || [])].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  document.getElementById('grid').innerHTML = list.map(i => \`
    <article class="card">
      <div class="top">
        <div>
          <div class="title">\${esc(i.name)}</div>
          <div class="greek">\${esc(i.greekName)}</div>
        </div>
        <span class="badge \${i.reconstructionPlan?.builder ? 'built' : ''}">\${i.reconstructionPlan?.builder ? '3D Kit' : esc(i.status)}</span>
      </div>
      <div class="meta"><b>District:</b> \${esc(i.approxDistrict)}<br><b>Date:</b> \${esc(i.dateAttested)}</div>
      <div class="desc">\${esc(i.knownDetails)}</div>
      <div class="sources"><b>Primary texts:</b><ul>\${(i.ancientSources || []).map(s => \`<li>\${esc(s)}</li>\`).join('')}</ul></div>
      <div class="tags">
        <span class="tag">Wave \${esc(i.wave || '?')}</span>
        <span class="tag">\${esc(i.tier === 'hypothesized-conjectural' ? 'Hypothesized' : 'Attested')}</span>
        <span class="tag">\${esc(i.type)}</span>
        <span class="tag">\${esc(i.reconstructionPlan?.footprintM?.join(' × ') || '?')} m</span>
        \${(i.reconstructionPlan?.artifactIds || []).map(a => \`<span class="tag">D18: \${esc(a)}</span>\`).join('')}
      </div>
      <div class="actions">
        <button onclick='navigator.clipboard.writeText(\${JSON.stringify(JSON.stringify(i))});this.textContent="Copied!"'>Copy JSON spec</button>
        \${i.reconstructionPlan?.builder ? \`<span class="meta" style="align-self:center">Builder: <code>\${esc(i.reconstructionPlan.builder)}()</code></span>\` : ''}
      </div>
    </article>\`).join('');
}
for (const id of ['q','type','tier','wave','status','kit']) {
  document.getElementById(id).addEventListener('input', render);
  document.getElementById(id).addEventListener('change', render);
}
render();
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html, 'utf8');
console.log(`Wrote ${path.relative(ROOT, OUT)} (${data.items.length} lost places, ${builtCountStr(data.items)} with 3D builders)`);
function builtCountStr(arr) { return arr.filter(x => x.reconstructionPlan?.builder).length; }
