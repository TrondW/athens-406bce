// Rebuild the offline sphere viewer after pipeline/naos-panoramas.py.
import {readFileSync,writeFileSync} from 'node:fs';
import {orientation,roomBasis,projectRoom,startTour} from './sanctuary-viewer.mjs';

const folder=new URL('../out/parthenon/',import.meta.url);
const stations=JSON.parse(readFileSync(new URL('nave/stations.json',folder),'utf8'));
if(stations.map(s=>s.key).join(',')!=='nave,relief,return')throw Error('Render all three spheres first');
for(const st of stations){
  const jpg=readFileSync(new URL('nave/'+st.key+'.jpg',folder));
  if(jpg.readUInt16BE(0)!==0xffd8||jpg.readUInt16BE(jpg.length-2)!==0xffd9)throw Error('Incomplete '+st.key);
  st.data='data:image/jpeg;base64,'+jpg.toString('base64');
}
const js=[orientation,roomBasis,projectRoom,startTour].map(f=>f.toString()).join('\n');
const html=`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Inside the Parthenon · Athens</title>
<style>
*{box-sizing:border-box}
body{margin:0;overflow:hidden;background:#171412;color:#fcf4de;font:15px/1.4 system-ui,sans-serif}
canvas{display:block;width:100vw;height:100dvh;touch-action:none;cursor:grab}
canvas:active{cursor:grabbing}
header,footer{position:fixed;pointer-events:none;inset-inline:0;padding:clamp(16px,3vw,44px)}
header{top:0;display:flex;align-items:start;justify-content:space-between;gap:12px;background:linear-gradient(#080704b3,transparent);text-shadow:0 1px 10px #100c08;padding-top:max(22px,env(safe-area-inset-top))}
h1{font:400 clamp(30px,3.2vw,56px)/1.1 Baskerville,"Iowan Old Style",Georgia,serif;margin:6px 0 0;letter-spacing:-.035em}
small{font-size:11px;letter-spacing:.17em;text-transform:uppercase;color:#efd6a2}
#caption{position:absolute;clip-path:inset(100%)}
footer{bottom:0;display:flex;align-items:center;justify-content:space-between;gap:16px;background:linear-gradient(transparent,#0e0906bd);padding-bottom:max(22px,env(safe-area-inset-bottom))}
nav,.lens{pointer-events:auto;display:flex;align-items:center;background:#16130fea;border:1px solid #ede2bb47;border-radius:6px;padding:3px}
button{background:transparent;border:0;color:#fff3d9;font:inherit;padding:0 17px;cursor:pointer;border-radius:4px;min-height:44px}
button:hover{background:#594c39}button:focus-visible{outline:2px solid #f5d498;outline-offset:3px}
button[aria-pressed=true]{background:#ead5a9;color:#211d15}
#closer,#wider{font-size:22px}#reset{padding-inline:10px}
#hint{font-size:13px;text-shadow:0 1px 4px #080603;transition:opacity .3s}
.quiet{opacity:0}
@media(max-width:945px){#hint{display:none}button{padding:0 12px}}
@media(max-width:600px){header{flex-direction:column;gap:4px}header>small{font-size:10px}footer{flex-direction:column-reverse;gap:8px}button{font-size:14px;padding-inline:10px}.lens button{min-height:36px}.lens{align-self:end}}
@media(max-height:460px){header{padding-block:9px 20px}h1{font-size:23px;margin-top:0}footer{padding-block:16px 8px;flex-direction:row}small{font-size:9px}}
@media(prefers-reduced-motion:reduce){#hint{transition:none}}
</style>
<canvas id="room" tabindex="0" aria-label="Panoramic view. Use arrow keys to look around, plus or minus to zoom and 1 to 3 to select a viewpoint."></canvas>
<header><div><small>Athens &nbsp; / &nbsp; 406 BCE</small><h1>Inside the Parthenon</h1></div><small>360° &nbsp; · &nbsp; Blender reconstruction</small></header>
<footer><nav aria-label="Viewpoint"><button>Nave</button><button>Pedestal</button><button>North aisle</button></nav>
<span aria-live="polite" id="caption"></span>
<span id="hint">Opening the east chamber…</span>
<div class="lens"><button id="wider" aria-label="Zoom out">−</button><button id="reset" title="Reset view (Home)">Recenter</button><button id="closer" aria-label="Zoom in">+</button></div></footer>
<script type="module">
${js}
startTour(${JSON.stringify(stations).replaceAll('<','\\u003c')});
</script></html>`;
writeFileSync(new URL('../docs/visual-review/Sanctuary.html',import.meta.url),html);
console.log('Offline sanctuary tour',Buffer.byteLength(html),'bytes');
