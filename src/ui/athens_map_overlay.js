import {guideTarget} from './research-guide.js';
import {ATTIC_PORTS} from '../geo/attic-coast.js';
import {fortificationGates,fortificationRing} from '../geo/fortification-survey.js';
import {phaleronApproach} from '../city/phaleron-approach.js';
import {surveyRoads,surveyLongWalls,sacredWayExtension} from '../city/survey-fortifications.js';
const phaleronMode=new URLSearchParams(globalThis.location?.search).get('phaleron')==='1';
const studyMode=new URLSearchParams(globalThis.location?.search).get('survey')==='1';
import {zPoint} from '../city/kerameikos-z.js';
import {districtStreets,stoaFrame} from '../city/district-streets.js';
import {residentialPaths} from '../city/residential-paths.js';
import {stillWalked} from '../city/residential-reserves.js';
import {eastBankWalk} from '../city/east-bank-walk.js';
// Use the visible lane, leaving solver endpoints intact for the access audit.
const visiblePaths=eastBankWalk(residentialPaths).filter(stillWalked);
import {riverArrival} from '../world/gateway.js';
import { fantasy } from '../data/period.js';
// Interactive Stylized 406 BCE Classical Athens Map Overlay (`N` key or Map button).
// Draws the interpreted Themistoclean Wall circuit, Long Walls, Eridanos & Ilissos rivers,
// arterial archaeological roads, major monuments & live protagonist position/heading cone.
// Click anywhere on the map to fast-travel straight into First-Person Street Walk mode!
import {
  THEMISTOCLEAN_WALL_RING,
  HISTORIC_GATES,
  LONG_WALLS,
  ANCIENT_ROADS,roadTrace,
  ANCIENT_STREAMS,
} from '../city/athens_master_plan.js';

const MAP_LANDMARKS = [
  { id: 'parthenon',    label: 'Acropolis · Parthenon', x:  -78, z:  -16, yaw: -1.79, kind: 'major' },
  { id: 'agora',        label: 'Classical Agora',       x: -335, z: -435, yaw:  0.94, kind: 'major' },
  { id: 'tripods',      label: 'Street of Tripods',     x:  220, z:   52, yaw: -0.08, kind: 'major' },
  { id: 'theatre',      label: 'Theatre of Dionysus',   x:  100, z:  146, yaw:  0.17, kind: 'major' },
  { id: 'pnyx',         label: 'Pnyx Assembly',         x: -632, z:    4, yaw: -1.38, kind: 'major' },
  { id: 'hephaisteion', label: 'Hephaisteion',          x: -430, z: -450, yaw:  1.41, kind: 'minor', align: 'right' },
  { id: 'kerameikos',   label: 'Dipylon & Kerameikos',  x: -664, z: -762, yaw:  0.64, kind: 'major' },
  { id: 'olympieion',   label: 'Olympieion',            x:  540, z:  242, yaw: -1.57, kind: 'minor' },
  { id: 'rotunda',      label: fantasy ? 'Ilissos Rotunda' : 'Ilissos Valley',       ...(fantasy ? {x:314,z:265,yaw:-1.57} : riverArrival), kind: 'minor', align: 'right' },
  { id: 'melite',       label: 'Melite Hillside',       x: -512, z: -135, yaw:  0.40, kind: 'minor' },
];

// The geographic study omits the neighbourhood meshes. Their excavation
// records and guide pins remain available in the independent research atlas.
if(!fantasy&&!studyMode){
  const [x,z]=stoaFrame(2.5,23);
  const [courtX,courtZ]=zPoint(5.72,2.5);
  MAP_LANDMARKS.push({id:'kerameikos-z',label:'Z2 courtyard',x:courtX,z:courtZ,yaw:-.69,kind:'minor',align:'right'});
  MAP_LANDMARKS.push({id:'industrial-cd',label:'Houses C & D',x:-477,z:-211,yaw:-2.14,kind:'minor',align:'right'});
  MAP_LANDMARKS.push({id:'north-block',label:'Areopagus houses',x,z,yaw:1.39,kind:'minor'});
}

// Map bounds in metres (+X east, +Z south). Fit the whole circuit at one scale
// in both axes, with enough breathing room for the 24 px player cone beyond
// the outermost gates.
const MAP_WIDTH=720, MAP_HEIGHT=540;
function bounds(ring){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs);
  const margin=32;
  const metresPerPixel=Math.max((east-west)/(MAP_WIDTH-2*margin),(south-north)/(MAP_HEIGHT-2*margin));
  const x=(west+east)/2,z=(north+south)/2;
  const dx=MAP_WIDTH*metresPerPixel/2,dz=MAP_HEIGHT*metresPerPixel/2;
  return [x-dx,x+dx,z-dz,z+dz];
}
const [MIN_X,MAX_X,MIN_Z,MAX_Z]=bounds(studyMode?fortificationRing:THEMISTOCLEAN_WALL_RING);

export class AthensMapOverlay {
  constructor({ onFastTravel = null, onClose = null } = {}) {
    this.onFastTravel = onFastTravel;
    this.onClose = onClose;
    this.isOpen = false;
    this.selectedIndex = 2; // Default: Street of Tripods
    this._lastPlayerPos = null;
    this._lastLookDir = null;
    this._el = null;
    this._canvas = null;
    this._ctx = null;
    this._buildDom();
  }

  stepSelection(delta) {
    if(this.inAtlas)return;
    const n = MAP_LANDMARKS.length;
    this.selectedIndex = ((this.selectedIndex + delta) % n + n) % n;
    this.render(this._lastPlayerPos, this._lastLookDir);
    return MAP_LANDMARKS[this.selectedIndex];
  }

  confirmSelection() {
    if(this.inAtlas)return;
    const lm = MAP_LANDMARKS[this.selectedIndex];
    if (!lm) return null;
    this.setOpen(false);
    if (this.onFastTravel) this.onFastTravel(lm.x, lm.z, lm.yaw);
    return lm;
  }

  _buildDom() {
    const wrap = document.createElement('div');
    wrap.id = 'athens-map-modal';
    wrap.style.cssText = [
      'position:fixed;inset:0;z-index:25;display:none;place-items:center;',
      'background:rgba(8,12,18,0.68);backdrop-filter:blur(8px);',
    ].join('');

    const card = document.createElement('div');
    card.style.cssText = [
      'position:relative;width:min(760px,90vw);background:linear-gradient(160deg,#1a1712,#12151d);',
      'border:1px solid rgba(216,169,82,0.48);border-radius:12px;padding:14px 16px;',
      'box-shadow:0 22px 60px rgba(0,0,0,0.65);color:#f2ead8;',
    ].join('');

    const hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;';
    const title = document.createElement('div');
    title.innerHTML = '<strong style="color:#e6bc6a;letter-spacing:0.08em;text-transform:uppercase;font-size:12.5px;">Classical Athens · Summer 406 BCE</strong>' +
      '<span style="margin-left:10px;opacity:0.7;font-size:11px;">Click anywhere · or Arrows / D-Pad + Enter / A to travel</span>';
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'Close (N / Esc)';
    closeBtn.addEventListener('click', () => this.setOpen(false));
    const research=document.createElement('button');
    research.textContent='Research atlas';
    research.onclick=()=>this.showAtlas(!this.inAtlas);
    const switchMode=document.createElement('a');
    const url=new URL(location.href);
    if(studyMode)url.searchParams.delete('survey');else url.searchParams.set('survey','1');
    url.searchParams.delete('spot');
    switchMode.href=url.toString();
    switchMode.textContent=studyMode?'Return to city':'3D wall study';
    switchMode.style.cssText='color:#e6bc6a;font:13px system-ui';
    hdr.style.flexWrap='wrap';hdr.style.gap='8px';
    hdr.append(title,research,switchMode);
    if(!studyMode){
      const footpath=document.createElement('a'),target=new URL(location.href);
      if(phaleronMode)target.searchParams.delete('phaleron');else target.searchParams.set('phaleron','1');
      footpath.href=target.href;
      footpath.textContent=phaleronMode?'Hide hypothetical Phaleron path':'Try hypothetical Phaleron path';
      footpath.style.cssText=switchMode.style.cssText;
      hdr.append(footpath);
    }
    hdr.append(closeBtn);
    card.style.maxHeight='94dvh';card.style.overflow='auto';
    const ports=document.createElement('div');
    ports.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0;font:13px system-ui';
    ports.textContent=studyMode?'Geographic study · inferred connectors':'Harbours';
    for(const [id,{viewpoint:[x,z],center:[u,v]}] of Object.entries(ATTIC_PORTS)){
      const button=document.createElement('button');
      button.textContent=id[0].toUpperCase()+id.slice(1);
      button.onclick=()=>{this.setOpen(false);this.onFastTravel?.(x,z,Math.atan2(x-u,z-v))};
      ports.append(button);
    }
    const reset=document.createElement('button');
    reset.textContent='Clear pin';reset.hidden=true;
    reset.onclick=()=>{this.pin=null;reset.hidden=true;this.pinLabel.hidden=true};
    ports.append(reset);
    const frame=document.createElement('iframe');
    frame.title='Athens historical register and street map';
    frame.style.cssText='width:100%;height:79dvh;border:none;display:none';
    this.pinLabel=document.createElement('button');
    this.pinLabel.hidden=true;
    this.pinLabel.style.cssText='position:fixed;z-index:19;top:12%;left:50%;transform:translateX(-50%);background:#142321e8;color:#ffe4a9;padding:9px 15px;border:1px solid #bda16f;border-radius:6px;font:13px system-ui;max-width:84vw';
    this.pinLabel.onclick=()=>{this.setOpen(true);this.showAtlas(true)};
    document.body.appendChild(this.pinLabel);
    window.addEventListener('message',e=>{
      if(!this.isOpen||!this.inAtlas||e.origin!==location.origin||e.source!==frame.contentWindow)return;
      if(e.data?.type==='athens-close'){this.showAtlas(false);return}
      const pin=guideTarget(e.data,studyMode);
      if(!pin)return;
      this.pin=pin;
      reset.hidden=false;
      this.setOpen(false);
    });
    this.showAtlas=on=>{
      this.inAtlas=on;
      if(on&&!frame.getAttribute('src'))frame.src='/docs/Reconstruction.html'+(this.pin?'#'+this.pin.id:'');
      research.textContent=on?'Travel map':'Research atlas';
      frame.style.display=on?'block':'none';canvas.style.display=on?'none':'block';
      card.style.width=on?'95vw':'min(760px,90vw)';
      if(on)frame.focus();else research.focus();
    };

    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;
    canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:8px;cursor:crosshair;border:1px solid rgba(216,169,82,0.25);';
    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      // The canvas has a symmetric CSS border outside its drawing surface.
      const left=rect.left+canvas.clientLeft,top=rect.top+canvas.clientTop;
      const width=rect.width-2*canvas.clientLeft,height=rect.height-2*canvas.clientTop;
      const nx = (ev.clientX - left) / width;
      const ny = (ev.clientY - top) / height;
      const wx = MIN_X + nx * (MAX_X - MIN_X);
      const wz = MIN_Z + ny * (MAX_Z - MIN_Z);
      // Snap to landmark pin if clicked within 48m
      let target=MAP_LANDMARKS.find(lm=>Math.hypot(lm.x-wx,lm.z-wz)<48);
      // On a phone a single CSS pixel can span both jambs. After the usual
      // landmarks, recognise only a gate's rounded or truncated client pixel.
      if(studyMode&&!target&&Number.isInteger(ev.clientX)&&Number.isInteger(ev.clientY)){
        for(const {point:[x,z]} of fortificationGates){
          const u=left+width*(x-MIN_X)/(MAX_X-MIN_X);
          const v=top+height*(z-MIN_Z)/(MAX_Z-MIN_Z);
          const matches=quantize=>ev.clientX===quantize(u)&&ev.clientY===quantize(v);
          if(matches(Math.round)||matches(Math.floor)){
            target={x,z};
            break;
          }
        }
      }
      target??={x:wx,z:wz};
      this.setOpen(false);
      if (this.onFastTravel) this.onFastTravel(target.x, target.z, target.yaw || 0);
    });

    card.append(hdr,ports,canvas,frame);
    wrap.appendChild(card);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) this.setOpen(false);
    });
    document.body.appendChild(wrap);

    this._el = wrap;
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d');
  }

  setOpen(open) {
    const prev = this.isOpen;
    this.isOpen = Boolean(open);
    if (this._el) this._el.style.display = this.isOpen ? 'grid' : 'none';
    if(!this.isOpen&&this.inAtlas)this.showAtlas(false);
    if (prev && !this.isOpen && this.onClose) this.onClose();
  }

  toggle() {
    this.setOpen(!this.isOpen);
    return this.isOpen;
  }

  updateGuide(pos,dir,visible) {
    if(!this.pin)return;
    this.pinLabel.hidden=!visible||this.isOpen;
    if(this.pinLabel.hidden)return;
    const x=this.pin.x-pos.x,z=this.pin.z-pos.z;
    const distance=Math.hypot(x,z);
    const angle=Math.atan2(dir.x*z-dir.z*x,dir.x*x+dir.z*z);
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(8+Math.round(angle*4/Math.PI))%8];
    const range=distance<1000?Math.round(distance)+' m':(distance/1000).toFixed(2)+' km';
    const line=(distance<4?'●':arrow)+' '+this.pin.name+' · '+range+' · '+this.pin.basis;
    if(this.pinLabel.textContent!==line)this.pinLabel.textContent=line;
  }

  render(playerPos, lookDir) {
    if (!this.isOpen || !this._ctx || this.inAtlas) return;
    this._lastPlayerPos = playerPos;
    this._lastLookDir = lookDir;
    const ctx = this._ctx;
    const W = this._canvas.width;
    const H = this._canvas.height;
    const toX = (wx) => ((wx - MIN_X) / (MAX_X - MIN_X)) * W;
    const toY = (wz) => ((wz - MIN_Z) / (MAX_Z - MIN_Z)) * H;

    // Warm dark-parchment cartographic background
    const bg = ctx.createRadialGradient(W * 0.52, H * 0.54, 40, W * 0.5, H * 0.5, W * 0.65);
    bg.addColorStop(0, '#272219');
    bg.addColorStop(1, '#14171e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle cartographic graticule
    ctx.strokeStyle = 'rgba(216,169,82,0.08)';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(MIN_X/200)*200; gx <= MAX_X; gx += 200) {
      const px = toX(gx);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let gz = Math.ceil(MIN_Z/200)*200; gz <= MAX_Z; gz += 200) {
      const py = toY(gz);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }

    // Eridanos & Ilissos Rivers
    const drawPoly = (pts, stroke, width, closed = false) => {
      if (!pts || pts.length < 2) return;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
      if (closed) ctx.closePath();
      ctx.stroke();
    };
    drawPoly(ANCIENT_STREAMS.eridanos.pts, 'rgba(92,162,216,0.55)', 3.0);
    drawPoly(ANCIENT_STREAMS.ilissos.pts, 'rgba(92,162,216,0.55)', 3.6);

    // Ancient Roads
    if(!fantasy)for(const r of studyMode?[]:visiblePaths){
      if(r.width>=1.35)drawPoly(r.pts,'rgba(204,182,142,0.21)',.74);
    }
    for (const r of studyMode?surveyRoads:fantasy?ANCIENT_ROADS:[...ANCIENT_ROADS,...districtStreets,sacredWayExtension,...(phaleronMode?[phaleronApproach]:[])]) {
      drawPoly(roadTrace(r), r.style === 'ceremonial' ? 'rgba(232,196,120,0.55)' : 'rgba(204,182,142,0.28)', r.style === 'ceremonial' ? 2.6 : 1.4);
    }

    // Themistoclean Wall Circuit & Long Walls
    ctx.fillStyle = 'rgba(182,140,84,0.09)';
    ctx.beginPath();
    const ring=studyMode?fortificationRing:THEMISTOCLEAN_WALL_RING;
    const walls=studyMode?surveyLongWalls:LONG_WALLS;
    ring.forEach(([x, z], idx) => {
      if (idx === 0) ctx.moveTo(toX(x), toY(z));
      else ctx.lineTo(toX(x), toY(z));
    });
    ctx.closePath();
    ctx.fill();
    drawPoly(ring, '#d8a952', 2.4, true);
    drawPoly(walls.north, 'rgba(216,169,82,0.55)', 1.6);
    drawPoly(walls.south, 'rgba(216,169,82,0.55)', 1.6);
    drawPoly(walls.phaleric, 'rgba(216,169,82,0.55)', 1.6);

    // Acropolis plateau highlight
    ctx.fillStyle = 'rgba(244,224,174,0.24)';
    ctx.strokeStyle = 'rgba(244,224,174,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(toX(-40), toY(-18), 46, 24, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gate names, set outside the wall.
    if(!studyMode&&!fantasy){
      ctx.font='500 9.5px system-ui, -apple-system, sans-serif';
      ctx.textBaseline='middle';
      const cx=toX((MIN_X+MAX_X)/2),cy=toY((MIN_Z+MAX_Z)/2);
      for(const gate of Object.values(HISTORIC_GATES)){
        const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx],u=toX(x),v=toY(z),d=Math.hypot(u-cx,v-cy);
        const side=(u-cx)/d;
        ctx.fillStyle='#d8a952';
        ctx.fillRect(u-2.5,v-2.5,5,5);
        ctx.textAlign=side>.35?'left':side<-.35?'right':'center';
        ctx.fillStyle='rgba(230,205,160,.8)';
        ctx.fillText(gate.name.replace(/ *\(.*\)/,''),u+side*9,v+(v-cy)/d*13);
      }
    }

    // Landmark pins & labels (with glowing golden selection ring for Keyboard / Gamepad navigation!)
    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < MAP_LANDMARKS.length; i++) {
      const lm = MAP_LANDMARKS[i];
      const lx = toX(lm.x);
      const ly = toY(lm.z);
      const isSel = i === this.selectedIndex;
      if (isSel) {
        ctx.strokeStyle = '#ffdf78';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(lx, ly, 9.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = isSel ? '#fff3c4' : (lm.kind === 'major' ? '#ffe09a' : '#ccb486');
      ctx.beginPath();
      ctx.arc(lx, ly, isSel ? 5.0 : (lm.kind === 'major' ? 4.2 : 3.0), 0, Math.PI * 2);
      ctx.fill();
      const isRight = lm.align === 'right';
      ctx.textAlign = isRight ? 'right' : 'left';
      const tx = isRight ? lx - 10 : lx + 10;
      ctx.fillStyle = 'rgba(12,15,20,0.85)';
      ctx.fillText(lm.label, tx + (isRight ? -1 : 1), ly + 1);
      ctx.fillStyle = isSel ? '#ffefba' : (lm.kind === 'major' ? '#f6ebd2' : 'rgba(241,233,218,0.78)');
      ctx.fillText(lm.label, tx, ly);
    }
    ctx.textAlign = 'left';

    // Live protagonist marker & golden heading cone
    if (playerPos) {
      const px = toX(playerPos.x);
      const py = toY(playerPos.z);
      const ang = lookDir ? Math.atan2(lookDir.z, lookDir.x) : -Math.PI * 0.5;
      ctx.fillStyle = 'rgba(255,214,112,0.28)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 24, ang - 0.42, ang + 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffdf78';
      ctx.strokeStyle = '#12151d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Compass rose (N)
    ctx.fillStyle = '#d8a952';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('N ↑', W - 38, 22);
  }
}
