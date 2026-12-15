import {riverArrival} from '../world/gateway.js';
import { fantasy } from '../data/period.js';
// Interactive Stylized 406 BCE Classical Athens Map Overlay (`N` key or Map button).
// Draws the authentic Themistoclean Wall circuit, Long Walls, Eridanos & Ilissos rivers,
// arterial archaeological roads, major monuments & live protagonist position/heading cone.
// Click anywhere on the map to fast-travel straight into First-Person Street Walk mode!
import {
  THEMISTOCLEAN_WALL_RING,
  LONG_WALLS,
  ANCIENT_ROADS,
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

// Map bounds in ENU meters (+X East, -Z North -> screen Y increases South (+Z)!)
const MIN_X = -1080;
const MAX_X =  820;
const MIN_Z = -960;
const MAX_Z =  720;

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
    const n = MAP_LANDMARKS.length;
    this.selectedIndex = ((this.selectedIndex + delta) % n + n) % n;
    this.render(this._lastPlayerPos, this._lastLookDir);
    return MAP_LANDMARKS[this.selectedIndex];
  }

  confirmSelection() {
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
    hdr.append(title, closeBtn);

    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 540;
    canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:8px;cursor:crosshair;border:1px solid rgba(216,169,82,0.25);';
    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const ny = (ev.clientY - rect.top) / rect.height;
      const wx = MIN_X + nx * (MAX_X - MIN_X);
      const wz = MIN_Z + ny * (MAX_Z - MIN_Z);
      // Snap to landmark pin if clicked within 45m
      let target = { x: wx, z: wz, yaw: 0 };
      for (const lm of MAP_LANDMARKS) {
        if (Math.hypot(lm.x - wx, lm.z - wz) < 48) {
          target = lm;
          break;
        }
      }
      this.setOpen(false);
      if (this.onFastTravel) this.onFastTravel(target.x, target.z, target.yaw || 0);
    });

    card.append(hdr, canvas);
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
    if (prev && !this.isOpen && this.onClose) this.onClose();
  }

  toggle() {
    this.setOpen(!this.isOpen);
    return this.isOpen;
  }

  render(playerPos, lookDir) {
    if (!this.isOpen || !this._ctx) return;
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
    for (let gx = -1000; gx <= 800; gx += 200) {
      const px = toX(gx);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let gz = -800; gz <= 600; gz += 200) {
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
    for (const r of ANCIENT_ROADS) {
      drawPoly(r.pts, r.style === 'ceremonial' ? 'rgba(232,196,120,0.55)' : 'rgba(204,182,142,0.28)', r.style === 'ceremonial' ? 2.6 : 1.4);
    }

    // Themistoclean Wall Circuit & Long Walls
    ctx.fillStyle = 'rgba(182,140,84,0.09)';
    ctx.beginPath();
    THEMISTOCLEAN_WALL_RING.forEach(([x, z], idx) => {
      if (idx === 0) ctx.moveTo(toX(x), toY(z));
      else ctx.lineTo(toX(x), toY(z));
    });
    ctx.closePath();
    ctx.fill();
    drawPoly(THEMISTOCLEAN_WALL_RING, '#d8a952', 2.4, true);
    drawPoly(LONG_WALLS.north, 'rgba(216,169,82,0.55)', 1.6);
    drawPoly(LONG_WALLS.south, 'rgba(216,169,82,0.55)', 1.6);
    drawPoly(LONG_WALLS.phaleric, 'rgba(216,169,82,0.55)', 1.6);

    // Acropolis plateau highlight
    ctx.fillStyle = 'rgba(244,224,174,0.24)';
    ctx.strokeStyle = 'rgba(244,224,174,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(toX(-40), toY(-18), 46, 24, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
