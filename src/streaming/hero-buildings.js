import {heightAt} from '../world/athens_heightfield.js';

// Shared footprints for the walk-in buildings and the street fittings beside them.
export const HERO_ENTERABLE_BUILDINGS = [
  {
    id: 'house-of-nikias',
    name: 'House of Nikias — Courtyard Oikia & Andron',
    archetype: 'andron_courtyard',
    x: 232.0, z: 42.5, rotY: -1.42, // Door faces west onto Street of the Tripods
    w: 11.4, d: 10.6, h: 4.5,
    stuccoTint: 0xddd0ba,
  },
  {
    id: 'pottery-of-euphronios',
    name: 'Red-Figure Pottery Workshop',
    archetype: 'pottery_workshop',
    x: 235.5, z: 22.0, rotY: -1.42,
    w: 10.2, d: 9.4, h: 4.2,
    stuccoTint: 0xd6c4aa,
  },
  {
    id: 'bakery-of-kriton',
    name: 'Bakery & Stone Mill of Kriton',
    archetype: 'bakery',
    x: 238.5, z: 0.5, rotY: -1.40,
    w: 9.8, d: 9.0, h: 4.1,
    stuccoTint: 0xd3bca0,
  },
  {
    id: 'weavers-house',
    name: 'Household of Lysistrata — Courtyard & Loom',
    archetype: 'weaver_oikia',
    x: 211.5, z: 26.0, rotY: 1.72, // Door faces east onto Street of the Tripods
    w: 10.4, d: 9.6, h: 4.3,
    stuccoTint: 0xdfd5c4,
  },
  {
    id: 'tripods-kapeleion',
    name: 'Kapeleion Wine Tavern of the Tripods',
    archetype: 'tavern',
    x: 214.0, z: 4.5, rotY: 1.72,
    w: 10.6, d: 9.2, h: 4.2,
    stuccoTint: 0xd2bca0,
  },
  {
    id: 'olive-press-house',
    name: 'Attic Olive Press',
    archetype: 'olive_press',
    x: 241.0, z: -22.0, rotY: -1.38,
    w: 10.2, d: 9.4, h: 4.1,
    stuccoTint: 0xd8c8ae,
  },
  {
    id: 'sculptors-atelier',
    name: 'Marble Sculptor’s Courtyard Atelier',
    archetype: 'sculptor_atelier',
    x: 217.5, z: -18.5, rotY: 1.74,
    w: 10.4, d: 9.4, h: 4.3,
    stuccoTint: 0xdcd1be,
  },
  {
    id: 'choragos-house-south',
    name: 'Choragos House — Sanctuary & Tripods Corner',
    archetype: 'andron_courtyard',
    x: 229.0, z: 62.5, rotY: -1.55,
    w: 11.2, d: 10.4, h: 4.5,
    stuccoTint: 0xdfd3be,
  },
];

// Sample all nine points on the building footprint and the approach
// outside the door. Both facades and external fittings use this level.
export function computeBuildingElevation(spec) {
  const hw = spec.w * 0.50;
  const hd = spec.d * 0.50;
  const cosR = Math.cos(spec.rotY);
  const sinR = Math.sin(spec.rotY);
  const toWorld = (lx, lz) => [
    spec.x + lx * cosR + lz * sinR,
    spec.z - lx * sinR + lz * cosR,
  ];

  const [doorWx, doorWz] = toWorld(0, hd + 0.85);
  const hDoor = heightAt(doorWx, doorWz);
  let maxFootprintH = hDoor;

  for (const fx of [-1, 0, 1]) {
    for (const fz of [-1, 0, 1]) {
      const [wx, wz] = toWorld(fx * hw, fz * hd);
      const h = heightAt(wx, wz);
      if (h > maxFootprintH) maxFootprintH = h;
    }
  }
  const floorY = maxFootprintH + 0.36;
  const doorDrop = Math.max(0.42, floorY - hDoor);
  return { floorY, hDoor, doorDrop };
}
