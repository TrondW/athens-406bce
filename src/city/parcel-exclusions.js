// V6 Round 2 Canonical Synchronized Monument & Aqueduct Footprint Exclusions
// Keeps houses, contour terraces, suburban farmsteads & Kerameikos tombs cleanly clear of all V6 monuments!
const V6_MONUMENT_EXCLUSIONS = [
  { x: -165, z: -155, r: 24 }, // Areopagus Golden Rotunda
  { x: -540, z: -310, r: 24 }, // Pnyx / Hill of the Nymphs Golden Tholos
  { x: 285,  z: 55,   r: 24 }, // Kydathenaion Golden Rotunda
  { x: -652, z: -708, r: 24 }, // Kerameikos Sacred Rotunda (raised V9 terrace)
  { x: 340,  z: 265,  r: 26 }, // Ilissos Golden Rotunda
  { x: 315,  z: 238,  r: 22 }, // Ilissos Rotunda & Aqueduct camera sightline clearing (Shot 12)
  { x: -639, z: -7,   r: 64 }, // Pnyx Assembly (V5) democratic auditorium & sightline protection
  { x: -596, z: -844, r: 34 }, // Academy Peristyle Gymnasium (18m NW of wall)
  { x: -355, z: -408, r: 22 }, // Agora SW Nymphaeum
  { x: -255.8, z: -275.2, r: 15.0 }, // SE Fountain House (Enneakrounos — zero kiln/stair clipping!)
  { x: -512.0, z: -135.0, r: 12.5 }, // Melite hillside street intersection & Shot 06 sightline clearing
  { x: 66,   z: 160,  r: 20 }, // Sanctuary of Dionysus Reflecting Court
  { x: 92.1, z: 100.8, r: 44 }, // Carved Theatre of Dionysus hillside bowl (zero procedural house clipping!)
  // Path-C Hero Enterable Street of the Tripods Houses & Workshops (zero procedural overlap!)
  { x: 232.0, z: 42.5,  r: 9.8 }, // House of Nikias
  { x: 235.5, z: 22.0,  r: 9.2 }, // Pottery Studio of Euphronios
  { x: 238.5, z: 0.5,   r: 9.0 }, // Bakery of Kriton
  { x: 211.5, z: 26.0,  r: 9.4 }, // Household of Lysistrata
  { x: 214.0, z: 4.5,   r: 9.2 }, // Tripods Kapeleion Tavern
  { x: 241.0, z: -22.0, r: 9.2 }, // Attic Olive-Oil Press
  { x: 217.5, z: -18.5, r: 9.2 }, // Marble Sculptor Atelier
  { x: 229.0, z: 62.5,  r: 9.8 }, // Choragos House South
];

const V6_AQUEDUCT_CORRIDORS = [
  { ax: 245,  az: -110, bx: 485,  bz: 115,  halfW: 11 }, // Ilissos East Valley Aqueduct
  { ax: -910, az: -835, bx: -690, bz: -655, halfW: 11 }, // Eridanos / Outer Kerameikos Aqueduct
];

function distToSegment2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function isV6MonumentExcluded(x, z, pad = 0) {
  for (const m of V6_MONUMENT_EXCLUSIONS) {
    if (Math.hypot(x - m.x, z - m.z) < m.r + pad) return true;
  }
  for (const c of V6_AQUEDUCT_CORRIDORS) {
    if (distToSegment2D(x, z, c.ax, c.az, c.bx, c.bz) < c.halfW + pad) return true;
  }
  return false;
}
