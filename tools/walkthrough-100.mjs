#!/usr/bin/env node
// Systematic 100-View Street & Temple Walkthrough Photographer for Golden Age Athens (406 BCE).
// Captures 100 distinct camera views at 1280x720 in 5 streaming batches of 20 shots into out/walkthrough_100/,
// updates manifest.json, and generates crisp labeled 4x5 contact sheets (batch_1_grid.jpg..batch_5_grid.jpg).
//
// Usage:
//   node tools/walkthrough-100.mjs --batch 1
//   node tools/walkthrough-100.mjs --batch 1,2,3
//   node tools/walkthrough-100.mjs --batch all
//   node tools/walkthrough-100.mjs --shots 1,2,6,41,42 [--grid-name r2_grid.jpg] [--file-prefix r2_shot]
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

const OUT_DIR = path.resolve(getArg('--out-dir', path.join(ROOT, 'out', 'walkthrough_100')));
fs.mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = Number(getArg('--w', 1280));
const HEIGHT = Number(getArg('--h', 720));
const FILE_PREFIX = getArg('--file-prefix', 'shot');
const GRID_NAME_OVERRIDE = getArg('--grid-name', null);
const GRID_PREFIX = getArg('--grid-prefix', null);
const SPLIT_GRIDS = Number(getArg('--split-grids', 0));
const MEASURE_HERO_FPS = args.includes('--measure-hero-fps');
const SETTLE_MS = Number(getArg('--settle-ms', 260));

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge binary found');

/**
 * 100 Grounded ENU Camera Shots across 406 BCE Athens (5 batches x 20 shots).
 * Each shot specifies:
 *   - posXZ: [x, z] in Local Acropolis ENU meters (+X East, -Z North)
 *   - dy: camera height above local terrain heightAt(posXZ) in meters (eye-level 1.8..4.5m or close architectural 5..16m)
 *   - targetXZ: [tx, tz] in ENU meters
 *   - tdy: look-at height above local terrain heightAt(targetXZ) in meters
 *   - fov: vertical field of view in degrees
 *   - hour: solar hour (Summer 406 BCE) chosen for crisp raking sunlight on the primary facade
 */
export const SHOTS = [
  // =========================================================================
  // BATCH 1 (001–020): Acropolis & South Slope
  // =========================================================================
  {
    id: 1, batch: 1, district: 'South Slope',
    name: 'Odeion of Pericles — Uphill NW Slope Inspection',
    posXZ: [132, 64], dy: 6.5, targetXZ: [178, 118], tdy: 4.0, fov: 46, hour: 16.2,
  },
  {
    id: 2, batch: 1, district: 'South Slope',
    name: 'Odeion of Pericles — Downhill SW Portico & Podium',
    posXZ: [135, 182], dy: 4.5, targetXZ: [178, 124], tdy: 8.0, fov: 46, hour: 16.4,
  },
  {
    id: 3, batch: 1, district: 'South Slope',
    name: 'Odeion of Pericles — East Street of Tripods Side',
    posXZ: [236, 108], dy: 5.0, targetXZ: [178, 121], tdy: 7.0, fov: 46, hour: 9.8,
  },
  {
    id: 4, batch: 1, district: 'South Slope',
    name: 'Theatre of Dionysus — Timber Koilon & Orchestra',
    posXZ: [126, 162], dy: 12.0, targetXZ: [92, 102], tdy: 4.0, fov: 48, hour: 16.2,
  },
  {
    id: 5, batch: 1, district: 'South Slope',
    name: 'Sanctuary of Dionysus — Temple & Reflecting Court',
    posXZ: [92, 200], dy: 3.4, targetXZ: [88, 162], tdy: 4.5, fov: 48, hour: 16.4,
  },
  {
    id: 6, batch: 1, district: 'South Slope',
    name: 'Acropolis South Cliff Rockface — Above Theatre',
    posXZ: [88, 115], dy: 8.0, targetXZ: [48, 48], tdy: 12.0, fov: 45, hour: 16.2,
  },
  {
    id: 7, batch: 1, district: 'South Slope',
    name: 'Acropolis South Cliff & Kimonian Wall — Center-West',
    posXZ: [-18, 102], dy: 6.0, targetXZ: [-28, 38], tdy: 14.0, fov: 46, hour: 16.3,
  },
  {
    id: 8, batch: 1, district: 'South Slope',
    name: 'Peripatos South Slope Sacred Walkway',
    posXZ: [142, 178], dy: 2.5, targetXZ: [55, 188], tdy: 4.0, fov: 48, hour: 16.2,
  },
  {
    id: 9, batch: 1, district: 'South Slope',
    name: 'Sanctuary of Asclepius (Asklepieion) Terrace',
    posXZ: [-22, 112], dy: 4.2, targetXZ: [-31, 71], tdy: 5.0, fov: 46, hour: 16.2,
  },
  {
    id: 10, batch: 1, district: 'Acropolis',
    name: 'Parthenon — East Sunrise Facade & Pediment',
    posXZ: [54, -15], dy: 3.2, targetXZ: [-4, -1], tdy: 8.5, fov: 46, hour: 9.6,
  },
  {
    id: 11, batch: 1, district: 'Acropolis',
    name: 'Parthenon — West Facade from Sacred Way',
    posXZ: [-68, 13], dy: 3.5, targetXZ: [-12, 0], tdy: 8.5, fov: 46, hour: 16.4,
  },
  {
    id: 12, batch: 1, district: 'Acropolis',
    name: 'Parthenon — North Peristyle Colonnade & Frieze',
    posXZ: [-18, -38], dy: 3.2, targetXZ: [-5, -6], tdy: 7.5, fov: 48, hour: 15.8,
  },
  {
    id: 13, batch: 1, district: 'Acropolis',
    name: 'Parthenon — South Peristyle & Chalkotheke Side',
    posXZ: [-22, 36], dy: 3.8, targetXZ: [-6, 6], tdy: 8.0, fov: 48, hour: 16.3,
  },
  {
    id: 14, batch: 1, district: 'Acropolis',
    name: 'Parthenon — East Pronaos Interior Portico Close-Up',
    posXZ: [32, -10], dy: 2.8, targetXZ: [10, -4], tdy: 6.0, fov: 50, hour: 9.5,
  },
  {
    id: 15, batch: 1, district: 'Acropolis',
    name: 'Erechtheion — Caryatid South Porch Close-Up',
    posXZ: [-24, -44], dy: 2.4, targetXZ: [-23, -62], tdy: 4.5, fov: 44, hour: 16.2,
  },
  {
    id: 16, batch: 1, district: 'Acropolis',
    name: 'Erechtheion — North Porch & West Engaged Ionic',
    posXZ: [-54, -76], dy: 3.0, targetXZ: [-24, -65], tdy: 5.5, fov: 46, hour: 16.4,
  },
  {
    id: 17, batch: 1, district: 'Acropolis',
    name: 'Propylaea — Outer West Gateway & Panathenaic Ramp',
    posXZ: [-186, -14], dy: 4.0, targetXZ: [-144, -24], tdy: 7.5, fov: 46, hour: 16.3,
  },
  {
    id: 18, batch: 1, district: 'Acropolis',
    name: 'Temple of Athena Nike & SW Bastion Parapet',
    posXZ: [-192, 24], dy: 4.5, targetXZ: [-167, 1.5], tdy: 5.5, fov: 44, hour: 16.4,
  },
  {
    id: 19, batch: 1, district: 'Acropolis',
    name: 'Athena Promachos Colossal Bronze Statue',
    posXZ: [-120, -24], dy: 2.8, targetXZ: [-92, -32], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 20, batch: 1, district: 'Acropolis',
    name: 'Panathenaic Summit Steps & Acropolis Sacred Way',
    posXZ: [-126, -36], dy: 2.4, targetXZ: [-40, -18], tdy: 8.5, fov: 48, hour: 16.4,
  },

  // =========================================================================
  // BATCH 2 (021–040): Classical Agora & Kolonos Agoraios
  // =========================================================================
  {
    id: 21, batch: 2, district: 'Agora',
    name: 'Panathenaic Way — NW Agora Entry Walk',
    posXZ: [-432, -536], dy: 2.4, targetXZ: [-368, -482], tdy: 3.5, fov: 48, hour: 16.0,
  },
  {
    id: 22, batch: 2, district: 'Agora',
    name: 'Panathenaic Way — Central Agora Processional Avenue',
    posXZ: [-352, -460], dy: 2.6, targetXZ: [-285, -370], tdy: 8.0, fov: 48, hour: 16.2,
  },
  {
    id: 23, batch: 2, district: 'Agora',
    name: 'Panathenaic Way — South Agora Ascent to Acropolis',
    posXZ: [-268, -342], dy: 2.6, targetXZ: [-212, -230], tdy: 10.0, fov: 48, hour: 16.2,
  },
  {
    id: 24, batch: 2, district: 'Agora',
    name: 'Stoa of Zeus Eleutherios — Winged Colonnade',
    posXZ: [-362, -486], dy: 2.6, targetXZ: [-400, -482], tdy: 5.0, fov: 46, hour: 9.8,
  },
  {
    id: 25, batch: 2, district: 'Agora',
    name: 'Royal Stoa (Stoa Basileios) & Herms Forecourt',
    posXZ: [-352, -492], dy: 3.0, targetXZ: [-383, -509], tdy: 4.5, fov: 46, hour: 9.8,
  },
  {
    id: 26, batch: 2, district: 'Agora',
    name: 'Agora Krene Fountain House — Basin & Water Jets',
    posXZ: [-357, -482], dy: 2.2, targetXZ: [-368.5, -488.5], tdy: 2.5, fov: 44, hour: 9.8,
  },
  {
    id: 27, batch: 2, district: 'Agora',
    name: 'Agora Hero Flower & Garland Stall Close-Up',
    posXZ: [-356, -475], dy: 2.0, targetXZ: [-366.2, -477.2], tdy: 2.2, fov: 44, hour: 9.8,
  },
  {
    id: 28, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — NW Pottery & Textile Kyklos',
    posXZ: [-356, -456], dy: 2.3, targetXZ: [-374, -459], tdy: 2.5, fov: 48, hour: 9.9,
  },
  {
    id: 29, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — Central Plethousa Canopies',
    posXZ: [-322, -412], dy: 3.2, targetXZ: [-348, -384], tdy: 2.8, fov: 48, hour: 16.0,
  },
  {
    id: 30, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — SW Simon Shoemaker Corner',
    posXZ: [-408, -330], dy: 2.4, targetXZ: [-434, -335], tdy: 3.5, fov: 48, hour: 10.0,
  },
  {
    id: 31, batch: 2, district: 'Agora',
    name: 'Altar of the Twelve Gods & Sacred Peribolos',
    posXZ: [-340, -478], dy: 2.8, targetXZ: [-348.6, -468.1], tdy: 2.4, fov: 45, hour: 16.0,
  },
  {
    id: 32, batch: 2, district: 'Agora',
    name: 'Old & New Bouleuterion (Council of 500)',
    posXZ: [-380, -410], dy: 3.2, targetXZ: [-418, -410], tdy: 5.5, fov: 48, hour: 9.8,
  },
  {
    id: 33, batch: 2, district: 'Agora',
    name: 'Agora Tholos (Skias) Circular Prytaneis Hall',
    posXZ: [-390, -372], dy: 2.8, targetXZ: [-418.3, -374.3], tdy: 5.5, fov: 46, hour: 9.8,
  },
  {
    id: 34, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — East Facade & Slope Foundation',
    posXZ: [-436, -456], dy: 4.8, targetXZ: [-464, -455], tdy: 6.2, fov: 46, hour: 9.8,
  },
  {
    id: 35, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — South Flank & Retaining Podium',
    posXZ: [-466, -424], dy: 4.5, targetXZ: [-464, -455], tdy: 6.0, fov: 46, hour: 16.2,
  },
  {
    id: 36, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — West Rear Facade & North Slope',
    posXZ: [-504, -466], dy: 3.5, targetXZ: [-465, -455], tdy: 6.0, fov: 46, hour: 16.3,
  },
  {
    id: 37, batch: 2, district: 'Agora',
    name: 'Agora Nymphaeum Reflecting Pool & Guardian Lions',
    posXZ: [-330, -408], dy: 3.6, targetXZ: [-355, -408], tdy: 3.5, fov: 46, hour: 10.0,
  },
  {
    id: 38, batch: 2, district: 'Agora',
    name: 'South Stoa I — 15-Room Civic Dining Colonnade',
    posXZ: [-312, -318], dy: 3.0, targetXZ: [-296, -286], tdy: 4.5, fov: 48, hour: 16.0,
  },
  {
    id: 39, batch: 2, district: 'Agora',
    name: 'The Mint (Argyrokopeion) & Enneakrounos Fountain',
    posXZ: [-258, -304], dy: 3.2, targetXZ: [-248, -273], tdy: 3.8, fov: 48, hour: 16.1,
  },
  {
    id: 40, batch: 2, district: 'Agora',
    name: 'Monument of the Eponymous Heroes & Decree Boards',
    posXZ: [-366, -442], dy: 2.3, targetXZ: [-382, -442], tdy: 2.6, fov: 44, hour: 9.9,
  },

  // =========================================================================
  // BATCH 3 (041–060): Themistoclean City Wall, Gates & Kerameikos
  // =========================================================================
  {
    id: 41, batch: 3, district: 'Themistoclean Wall',
    name: 'Themistoclean Wall Exterior — NW Kerameikos Slope',
    posXZ: [-622, -836], dy: 3.5, targetXZ: [-598, -812], tdy: 5.5, fov: 46, hour: 16.2,
  },
  {
    id: 42, batch: 3, district: 'Themistoclean Wall',
    name: 'Themistoclean Wall Interior — Patrol Walk & Merlons',
    posXZ: [-600, -786], dy: 3.8, targetXZ: [-580, -818], tdy: 6.0, fov: 46, hour: 16.0,
  },
  {
    id: 43, batch: 3, district: 'Themistoclean Wall',
    name: 'Themistoclean Wall Exterior — Steep West Pnyx Slope',
    posXZ: [-958, -40], dy: 5.0, targetXZ: [-915, -55], tdy: 7.0, fov: 46, hour: 16.4,
  },
  {
    id: 44, batch: 3, district: 'Themistoclean Wall',
    name: 'Themistoclean Wall Exterior — South Mouseion Slope',
    posXZ: [-560, 635], dy: 5.5, targetXZ: [-545, 592], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 45, batch: 3, district: 'Kerameikos',
    name: 'Dipylon Gate — Exterior Double-Tower Approach',
    posXZ: [-718, -822], dy: 4.2, targetXZ: [-678, -781], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 46, batch: 3, district: 'Kerameikos',
    name: 'Dipylon Gate — Interior Courtyard & Panathenaic Exit',
    posXZ: [-644, -744], dy: 3.5, targetXZ: [-678, -781], tdy: 7.5, fov: 48, hour: 10.0,
  },
  {
    id: 47, batch: 3, district: 'Kerameikos',
    name: 'Sacred Gate — Exterior Eridanos & Eleusis Approach',
    posXZ: [-768, -758], dy: 4.0, targetXZ: [-725, -732], tdy: 7.0, fov: 46, hour: 16.3,
  },
  {
    id: 48, batch: 3, district: 'Kerameikos',
    name: 'Sacred Gate — Interior View & Inner Kerameikos',
    posXZ: [-692, -708], dy: 3.5, targetXZ: [-725, -732], tdy: 6.5, fov: 46, hour: 10.0,
  },
  {
    id: 49, batch: 3, district: 'Kerameikos',
    name: 'Demosion Sema Avenue & Street of the Tombs',
    posXZ: [-778, -884], dy: 3.2, targetXZ: [-715, -818], tdy: 4.5, fov: 48, hour: 16.2,
  },
  {
    id: 50, batch: 3, district: 'Kerameikos',
    name: 'Kerameikos Pottery Kiln Compound & Drying Racks',
    posXZ: [-666, -834], dy: 3.2, targetXZ: [-642, -822], tdy: 2.8, fov: 46, hour: 16.2,
  },
  {
    id: 51, batch: 3, district: 'Kerameikos',
    name: 'Kerameikos Terraced Vineyards & Dry-Stone Walls',
    posXZ: [-682, -860], dy: 4.5, targetXZ: [-628, -866], tdy: 3.5, fov: 48, hour: 16.1,
  },
  {
    id: 52, batch: 3, district: 'Kerameikos',
    name: 'Eridanos Aqueduct — Multi-Arch Elevation',
    posXZ: [-836, -692], dy: 5.5, targetXZ: [-792, -742], tdy: 14.0, fov: 48, hour: 16.2,
  },
  {
    id: 53, batch: 3, district: 'Kerameikos',
    name: 'Eridanos Aqueduct — Looking Along Arches & Piers',
    posXZ: [-738, -718], dy: 4.5, targetXZ: [-825, -768], tdy: 12.5, fov: 48, hour: 16.2,
  },
  {
    id: 54, batch: 3, district: 'Kerameikos',
    name: 'Academy Peristyle Gymnasium — Courtyard Overview',
    posXZ: [-626, -876], dy: 8.5, targetXZ: [-596, -844], tdy: 5.0, fov: 48, hour: 16.2,
  },
  {
    id: 55, batch: 3, district: 'Kerameikos',
    name: 'Academy Peristyle Gymnasium — Colonnade Entrance',
    posXZ: [-622, -862], dy: 3.0, targetXZ: [-596, -844], tdy: 4.5, fov: 46, hour: 16.2,
  },
  {
    id: 56, batch: 3, district: 'Themistoclean Wall',
    name: 'Peiraic Gate (Piraeus Gate) & Long Walls Junction',
    posXZ: [-996, -310], dy: 5.5, targetXZ: [-945, -355], tdy: 7.5, fov: 48, hour: 16.3,
  },
  {
    id: 57, batch: 3, district: 'Themistoclean Wall',
    name: 'Acharnian Gate — Northern Wall & Road Approach',
    posXZ: [-136, -912], dy: 4.5, targetXZ: [-155, -865], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 58, batch: 3, district: 'Kerameikos',
    name: 'Kerameikos Heroon Rotunda — Golden Dome Terrace',
    posXZ: [-682, -724], dy: 5.5, targetXZ: [-652, -708], tdy: 11.0, fov: 46, hour: 16.2,
  },
  {
    id: 59, batch: 3, district: 'Kerameikos',
    name: 'Sacred Way (to Eleusis) — Outer Kerameikos Walk',
    posXZ: [-855, -789], dy: 3.0, targetXZ: [-745, -740], tdy: 6.0, fov: 48, hour: 16.2,
  },
  {
    id: 60, batch: 3, district: 'Kerameikos',
    name: 'Inner Kerameikos Potteries & Road to Dipylon',
    posXZ: [-560, -655], dy: 3.2, targetXZ: [-645, -745], tdy: 6.0, fov: 48, hour: 16.2,
  },

  // =========================================================================
  // BATCH 4 (061–080): Residential Neighborhoods & Hillsides
  // =========================================================================
  {
    id: 61, batch: 4, district: 'Melite',
    name: 'Melite Hillside Terrace Street — Looking SE',
    posXZ: [-660, -295], dy: 2.6, targetXZ: [-595, -175], tdy: 5.0, fov: 50, hour: 16.2,
  },
  {
    id: 62, batch: 4, district: 'Industrial District',
    name: 'Street of the Marble Workers — Melite Workshops',
    posXZ: [-495, -170], dy: 2.5, targetXZ: [-462, -245], tdy: 3.5, fov: 50, hour: 16.2,
  },
  {
    id: 63, batch: 4, district: 'Kollytos',
    name: 'Kollytos Terraced Residential Lane — Looking East',
    posXZ: [-215, 318], dy: 2.8, targetXZ: [-105, 338], tdy: 4.0, fov: 50, hour: 16.2,
  },
  {
    id: 64, batch: 4, district: 'Kollytos',
    name: 'Kollytos Valley & Itonian Road Houses',
    posXZ: [10, 335], dy: 3.0, targetXZ: [-45, 225], tdy: 8.0, fov: 50, hour: 16.2,
  },
  {
    id: 65, batch: 4, district: 'Koile',
    name: 'Koile Valley Road — Rock-Cut Hillside Houses',
    posXZ: [-565, 120], dy: 2.8, targetXZ: [-525, -20], tdy: 5.5, fov: 50, hour: 16.2,
  },
  {
    id: 66, batch: 4, district: 'Koile',
    name: 'Koile Gate Approach & SW Sloped Terraces',
    posXZ: [-695, 230], dy: 3.0, targetXZ: [-825, 305], tdy: 6.5, fov: 50, hour: 16.2,
  },
  {
    id: 67, batch: 4, district: 'Kydathenaion',
    name: 'Kydathenaion Residential Street — Oikiai & Roofs',
    posXZ: [240, -340], dy: 2.8, targetXZ: [365, -280], tdy: 4.5, fov: 50, hour: 16.2,
  },
  {
    id: 68, batch: 4, district: 'Kydathenaion',
    name: 'Kydathenaion Golden Rotunda & Neighborhood',
    posXZ: [246, 56], dy: 3.8, targetXZ: [285, 55], tdy: 9.0, fov: 48, hour: 16.2,
  },
  {
    id: 69, batch: 4, district: 'Skambonidai',
    name: 'Skambonidai Collector Street — Northern Deme',
    posXZ: [-210, -595], dy: 2.6, targetXZ: [-60, -580], tdy: 4.0, fov: 50, hour: 16.2,
  },
  {
    id: 70, batch: 4, district: 'Skambonidai',
    name: 'Skambonidai & Acharnian Road Crossroads',
    posXZ: [-265, -665], dy: 2.8, targetXZ: [-318, -575], tdy: 4.0, fov: 50, hour: 16.2,
  },
  {
    id: 71, batch: 4, district: 'Pnyx',
    name: 'Pnyx Phase I Democratic Assembly Bema',
    posXZ: [-645, 22], dy: 4.5, targetXZ: [-635, -18], tdy: 3.5, fov: 48, hour: 16.2,
  },
  {
    id: 72, batch: 4, district: 'Pnyx',
    name: 'Pnyx Crest Golden Tholos Rotunda & Ridge',
    posXZ: [-561, -314], dy: 4.5, targetXZ: [-540, -310], tdy: 8.0, fov: 48, hour: 16.2,
  },
  {
    id: 73, batch: 4, district: 'Areopagus',
    name: 'Areopagus Rocky Summit Looking East to Acropolis',
    posXZ: [-310, -108], dy: 3.2, targetXZ: [-175, -30], tdy: 12.0, fov: 48, hour: 16.2,
  },
  {
    id: 74, batch: 4, district: 'Areopagus',
    name: 'Areopagus Golden Rotunda & Sloped Terrace',
    posXZ: [-202, -144], dy: 4.8, targetXZ: [-165, -155], tdy: 9.0, fov: 48, hour: 16.2,
  },
  {
    id: 75, batch: 4, district: 'Kydathenaion',
    name: 'Street of the Tripods — Choregic Avenue North',
    posXZ: [228, 38], dy: 2.6, targetXZ: [243, -75], tdy: 4.5, fov: 48, hour: 16.2,
  },
  {
    id: 76, batch: 4, district: 'Kydathenaion',
    name: 'Street of the Tripods — East Acropolis Bend',
    posXZ: [242, -95], dy: 2.8, targetXZ: [178, -195], tdy: 4.5, fov: 48, hour: 16.2,
  },
  {
    id: 77, batch: 4, district: 'Areopagus Flank',
    name: 'Hillside Retaining Walls & Contour Stairs — NW Flank',
    posXZ: [-215, -225], dy: 6.0, targetXZ: [-130, -165], tdy: 10.0, fov: 48, hour: 16.2,
  },
  {
    id: 78, batch: 4, district: 'Melite',
    name: 'Hillside Retaining Walls & Terraced Roofs — Melite',
    posXZ: [-555, -105], dy: 6.5, targetXZ: [-440, -190], tdy: 4.5, fov: 48, hour: 16.2,
  },
  {
    id: 79, batch: 4, district: 'Kydathenaion',
    name: 'Courtyard Houses (Oikiai) Close-Up — Balconies',
    posXZ: [468, -125], dy: 4.2, targetXZ: [425, -150], tdy: 3.5, fov: 46, hour: 16.2,
  },
  {
    id: 80, batch: 4, district: 'Industrial District',
    name: 'Artisan Workshops, Bakery & Tavern Corner (SW Agora)',
    posXZ: [-445, -315], dy: 2.6, targetXZ: [-468, -265], tdy: 4.0, fov: 48, hour: 16.2,
  },

  // =========================================================================
  // BATCH 5 (081–100): East/South Sanctuaries, Rivers & Citizen Close-Ups
  // =========================================================================
  {
    id: 81, batch: 5, district: 'Ilissos',
    name: 'Unfinished Olympieion — Colossal Platform & Drums',
    posXZ: [538, 276], dy: 5.5, targetXZ: [579, 242], tdy: 7.0, fov: 48, hour: 16.4,
  },
  {
    id: 82, batch: 5, district: 'Ilissos',
    name: 'Olympieion Precinct & Temple of Apollo Delphinios',
    posXZ: [512, 344], dy: 4.5, targetXZ: [558, 315], tdy: 5.5, fov: 48, hour: 16.3,
  },
  {
    id: 83, batch: 5, district: 'Ilissos',
    name: 'Ilissos East Valley Aqueduct — Multi-Arch Sweep',
    posXZ: [332, -16], dy: 6.5, targetXZ: [415, 50], tdy: 12.0, fov: 48, hour: 16.2,
  },
  {
    id: 84, batch: 5, district: 'Ilissos',
    name: 'Ilissos Aqueduct — Pier Foundations & Arches Close-Up',
    posXZ: [415, 78], dy: 4.0, targetXZ: [445, 76], tdy: 12.5, fov: 46, hour: 16.2,
  },
  {
    id: 85, batch: 5, district: 'Agrai / Ilissos',
    name: 'Ilissos Valley & Temple of Artemis Agrotera',
    posXZ: [712, 412], dy: 4.2, targetXZ: [768, 436], tdy: 5.5, fov: 48, hour: 16.3,
  },
  {
    id: 86, batch: 5, district: 'Ilissos',
    name: 'Ilissos River — Mossy Stone Embankments & Stream',
    posXZ: [518, 476], dy: 3.5, targetXZ: [580, 456], tdy: 3.0, fov: 48, hour: 16.2,
  },
  {
    id: 87, batch: 5, district: 'Ilissos',
    name: 'Ilissos Agra Golden Rotunda — Hillside Sanctuary',
    posXZ: [322, 276], dy: 4.5, targetXZ: [340, 265], tdy: 8.5, fov: 48, hour: 16.2,
  },
  {
    id: 88, batch: 5, district: 'Ardettos / Stadion',
    name: 'Ardettos Slope Vista — Olympieion & Acropolis',
    posXZ: [845, 495], dy: 14.0, targetXZ: [420, 160], tdy: 20.0, fov: 48, hour: 16.5,
  },
  {
    id: 89, batch: 5, district: 'Lyceum Suburb',
    name: 'Diochares Gate & Eastern Road to the Lyceum',
    posXZ: [755, -148], dy: 4.5, targetXZ: [700, -145], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 90, batch: 5, district: 'Lyceum Suburb',
    name: 'Lyceum Suburban Olive Groves Looking to City Wall',
    posXZ: [940, -162], dy: 5.5, targetXZ: [700, -145], tdy: 12.0, fov: 48, hour: 16.4,
  },
  {
    id: 91, batch: 5, district: 'Mouseion Hill',
    name: 'Philopappos / Mouseion Hill Looking Back at Acropolis',
    posXZ: [-595, 465], dy: 6.0, targetXZ: [-40, -5], tdy: 24.0, fov: 46, hour: 16.4,
  },
  {
    id: 92, batch: 5, district: 'Long Walls',
    name: 'Long Walls Corridor & Piraeus Highway Approach',
    posXZ: [-1140, -110], dy: 16.0, targetXZ: [-1520, 260], tdy: 8.0, fov: 50, hour: 16.3,
  },
  {
    id: 93, batch: 5, district: 'Phaleron Approach',
    name: 'Itonian Gate & Southern Phaleron Wall Approach',
    posXZ: [146, 668], dy: 5.0, targetXZ: [125, 615], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 94, batch: 5, district: 'Kerameikos',
    name: 'Eridanos Stream Crossing & Mossy Embankments',
    posXZ: [-585, -608], dy: 3.0, targetXZ: [-645, -645], tdy: 2.5, fov: 48, hour: 16.2,
  },
  {
    id: 95, batch: 5, district: 'Agora',
    name: 'Citizen Street Close-Up 1 — Agora Socrates & Stoa',
    posXZ: [-362, -478], dy: 1.9, targetXZ: [-385, -482], tdy: 1.8, fov: 46, hour: 9.8,
  },
  {
    id: 96, batch: 5, district: 'Acropolis',
    name: 'Citizen Street Close-Up 2 — Acropolis Worshippers',
    posXZ: [-78, -22], dy: 1.9, targetXZ: [-48, -16], tdy: 2.2, fov: 46, hour: 16.3,
  },
  {
    id: 97, batch: 5, district: 'South Slope',
    name: 'Citizen Street Close-Up 3 — Dionysus Festival Crowd',
    posXZ: [96, 148], dy: 1.9, targetXZ: [118, 152], tdy: 2.2, fov: 46, hour: 16.2,
  },
  {
    id: 98, batch: 5, district: 'Kerameikos',
    name: 'Citizen Street Close-Up 4 — Dipylon Travellers & Shops',
    posXZ: [-702, -798], dy: 1.9, targetXZ: [-682, -778], tdy: 2.4, fov: 46, hour: 16.2,
  },
  {
    id: 99, batch: 5, district: 'Melite',
    name: 'Citizen Street Close-Up 5 — Melite Street & Workshops',
    posXZ: [-432, -346], dy: 1.9, targetXZ: [-416, -365], tdy: 2.1, fov: 46, hour: 16.0,
  },
  {
    id: 100, batch: 5, district: 'Kydathenaion',
    name: 'Citizen Street Close-Up 6 — Tripods Street Life',
    posXZ: [216, 64], dy: 1.9, targetXZ: [228, 32], tdy: 2.2, fov: 46, hour: 16.2,
  },
];

function selectShots() {
  const shotsArg = getArg('--shots');
  if (shotsArg) {
    const ids = new Set(shotsArg.split(',').map((s) => Number(s.trim())).filter(Boolean));
    return SHOTS.filter((s) => ids.has(s.id));
  }
  const batchArg = getArg('--batch', '1');
  if (batchArg === 'all') return SHOTS;
  const batches = new Set(batchArg.split(',').map((s) => Number(s.trim())).filter(Boolean));
  return SHOTS.filter((s) => batches.has(s.batch));
}

function buildContactSheet(entries, gridPath, title) {
  const pyScript = `
import json, sys
from PIL import Image, ImageDraw, ImageFont

entries = json.loads(sys.argv[1])
grid_path = sys.argv[2]
title = sys.argv[3]

cols = 4
rows = max(1, (len(entries) + cols - 1) // cols)
tile_w, tile_h = 600, 336
if len(entries) == 20:
    rows = 5
W = cols * tile_w
H = rows * tile_h

canvas = Image.new('RGB', (W, H), (18, 20, 24))
draw = ImageDraw.Draw(canvas)

def load_font(sz):
    for p in [
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
        '/System/Library/Fonts/SFNS.ttf',
    ]:
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()

font_title = load_font(17)
font_sub = load_font(13)

for idx, e in enumerate(entries):
    r = idx // cols
    c = idx % cols
    x0 = c * tile_w
    y0 = r * tile_h
    try:
        im = Image.open(e['file']).convert('RGB').resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(im, (x0, y0))
    except Exception as ex:
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], fill=(60, 20, 20))
        draw.text((x0 + 12, y0 + 12), f"ERR: {ex}", fill=(255, 180, 180), font=font_title)

    # Crisp dark label bar at bottom of tile
    bar_h = 44
    overlay = Image.new('RGBA', (tile_w, bar_h), (12, 14, 18, 208))
    canvas.paste(overlay.convert('RGB'), (x0, y0 + tile_h - bar_h))
    # Subtle 1px border around tile
    draw.rectangle([x0, y0, x0 + tile_w - 1, y0 + tile_h - 1], outline=(55, 62, 74), width=1)

    sid = f"#{e['id']:03d}"
    label = f"{sid}  {e['name']}"
    if len(label) > 52:
        label = label[:49] + '...'
    px, py, pz = e['pos']
    sub = f"{e['district']}  |  ENU ({px:.0f}, {py:.0f}m, {pz:.0f})  FOV {e['fov']}"
    draw.text((x0 + 8, y0 + tile_h - bar_h + 4), label, fill=(255, 244, 214), font=font_title)
    draw.text((x0 + 8, y0 + tile_h - bar_h + 24), sub, fill=(182, 198, 218), font=font_sub)

canvas.save(grid_path, 'JPEG', quality=91, optimize=True)
print(f"[grid] saved {grid_path} ({W}x{H}, {len(entries)} tiles)")
`;
  execFileSync('python3', ['-c', pyScript, JSON.stringify(entries), gridPath, title], {
    stdio: 'inherit',
  });
}

function loadManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return Array.isArray(parsed) ? parsed : (parsed.shots || []);
  } catch {
    return [];
  }
}

function saveManifest(manifestPath, newEntries) {
  const existing = loadManifest(manifestPath);
  const byId = new Map();
  for (const e of existing) byId.set(e.id, e);
  for (const e of newEntries) byId.set(e.id, e);
  const sorted = [...byId.values()].sort((a, b) => a.id - b.id);
  fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  console.log(`[walkthrough] updated ${manifestPath} (${sorted.length} total entries)`);
}

async function main() {
  const selected = selectShots();
  if (!selected.length) {
    console.error('[walkthrough] No shots matched selection.');
    process.exit(1);
  }

  const t0 = Date.now();
  const server = await startServer(0, ROOT);
  const url = `http://127.0.0.1:${server.port}/?view=1`;
  console.log(`[walkthrough] serving ${url} — capturing ${selected.length} shot(s) at ${WIDTH}x${HEIGHT}`);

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

  let errorCount = 0;
  let httpErrorCount = 0;
  const captured = [];
  const heroFps = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('console', (msg) => {
      const type = msg.type();
      if (type === 'error') {
        errorCount++;
        console.error(`[browser:error] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errorCount++;
      console.error(`[browser:pageerror] ${err.stack || err}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        httpErrorCount++;
        console.error(`[http:${res.status()}] ${res.url()}`);
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__READY === true, { timeout: 90000 });
    await page.evaluate(() => {
      if (window.__setHudVisible) window.__setHudVisible(false);
      for (const id of ['hud', 'controls', 'view-bar', 'loading']) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      }
      for (const el of document.body.children) {
        if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') {
          el.style.display = 'none';
        }
      }
    });

    const info = await page.evaluate(() => ({
      backend: window.__ATHENS?.backendName,
      houses: window.__ATHENS?.cityStats?.houseCount,
      citizens: window.__ATHENS?.cityStats?.citizenCount,
    }));
    console.log(`[walkthrough] ready in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, info);

    for (const s of selected) {
      const resolved = await page.evaluate((shot) => {
        const hPos = window.__heightAt(shot.posXZ[0], shot.posXZ[1]);
        const hTgt = window.__heightAt(shot.targetXZ[0], shot.targetXZ[1]);
        const pos = [shot.posXZ[0], Number((hPos + shot.dy).toFixed(2)), shot.posXZ[1]];
        const target = [shot.targetXZ[0], Number((hTgt + shot.tdy).toFixed(2)), shot.targetXZ[1]];
        if (shot.hour != null && window.__setHour) {
          window.__setHour(shot.hour);
        }
        window.__setCamera(pos, target, shot.fov);
        return { pos, target, hPos: Number(hPos.toFixed(2)), hTgt: Number(hTgt.toFixed(2)) };
      }, s);

      // Let WebGPU CSM shadow cascades & rAF settle cleanly
      await new Promise((r) => setTimeout(r, SETTLE_MS));

      const idStr = String(s.id).padStart(3, '0');
      const outFile = path.join(OUT_DIR, `${FILE_PREFIX}_${idStr}.png`);
      await page.screenshot({ path: outFile });

      const entry = {
        id: s.id,
        batch: s.batch,
        name: s.name,
        district: s.district,
        pos: resolved.pos,
        target: resolved.target,
        fov: s.fov,
        hour: s.hour,
        terrainY: resolved.hPos,
        file: outFile,
      };
      captured.push(entry);
      console.log(`[walkthrough] #${idStr} (B${s.batch}) ${s.name} -> pos=${JSON.stringify(resolved.pos)}`);
    }

    if (MEASURE_HERO_FPS) {
      await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
      await page.evaluate(() => {
        if (window.__ATHENS?.resize) window.__ATHENS.resize(1440, 810);
        for (const id of ['hud', 'controls']) {
          const el = document.getElementById(id);
          if (el) el.style.display = '';
        }
        if (window.__setHudVisible) window.__setHudVisible(true);
      });
      for (const vid of [1, 2, 3, 4, 6, 7, 9]) {
        await page.evaluate((id) => window.__setBookmark(id), vid);
        await new Promise((r) => setTimeout(r, 450));
        const stats = await page.evaluate(() => new Promise((resolve) => {
          let frames = 0;
          const start = performance.now();
          const tick = () => {
            frames++;
            const elapsed = performance.now() - start;
            if (elapsed >= 1000) {
              const hudText = document.getElementById('hud')?.textContent || '';
              const m = hudText.match(/(\d+)\s*FPS/);
              resolve({
                rafFps: Number(((frames * 1000) / elapsed).toFixed(1)),
                frames,
                elapsedMs: Math.round(elapsed),
                hudFps: m ? Number(m[1]) : null,
                calls: window.__ATHENS?.renderer?.info?.render?.calls ?? null,
                triangles: window.__ATHENS?.renderer?.info?.render?.triangles ?? null,
              });
            } else {
              requestAnimationFrame(tick);
            }
          };
          requestAnimationFrame(tick);
        }));
        heroFps.push({ view: vid, fps: stats.rafFps, ...stats });
        console.log(`[hero-fps] V${vid}: rAF=${stats.rafFps} FPS (HUD=${stats.hudFps ?? '?'} FPS, calls=${stats.calls}, tris=${stats.triangles})`);
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  // Only merge into canonical manifest.json when capturing canonical shot_NNN.png files
  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  if (FILE_PREFIX === 'shot') {
    saveManifest(manifestPath, captured);
  } else {
    const r2Manifest = path.join(OUT_DIR, `${FILE_PREFIX}_manifest.json`);
    fs.writeFileSync(r2Manifest, JSON.stringify(captured, null, 2) + '\n', 'utf8');
    console.log(`[walkthrough] wrote ${r2Manifest}`);
  }

  // Generate contact sheets per batch (or split chunks / custom grid for --shots)
  if (SPLIT_GRIDS > 0) {
    const gPref = GRID_PREFIX || 'r2_grid';
    for (let i = 0, gIdx = 1; i < captured.length; i += SPLIT_GRIDS, gIdx++) {
      const chunk = captured.slice(i, i + SPLIT_GRIDS);
      buildContactSheet(chunk, path.join(OUT_DIR, `${gPref}_${gIdx}.jpg`), `${gPref} ${gIdx}`);
    }
  } else if (GRID_NAME_OVERRIDE) {
    buildContactSheet(captured, path.join(OUT_DIR, GRID_NAME_OVERRIDE), GRID_NAME_OVERRIDE);
  } else if (getArg('--shots')) {
    buildContactSheet(captured, path.join(OUT_DIR, `${FILE_PREFIX}_grid.jpg`), `${FILE_PREFIX} re-shoots`);
  } else {
    const byBatch = new Map();
    for (const e of captured) {
      if (!byBatch.has(e.batch)) byBatch.set(e.batch, []);
      byBatch.get(e.batch).push(e);
    }
    for (const [b, list] of byBatch.entries()) {
      const gridName = FILE_PREFIX === 'shot' ? `batch_${b}_grid.jpg` : `${FILE_PREFIX}_batch_${b}_grid.jpg`;
      buildContactSheet(list, path.join(OUT_DIR, gridName), `Batch ${b}`);
    }
  }

  if (heroFps.length) {
    console.log('[hero-fps] SUMMARY:', heroFps.map((h) => `V${h.view}=${h.fps}fps`).join(', '));
  }
  console.log(`[walkthrough] finished ${captured.length} shot(s) in ${((Date.now() - t0) / 1000).toFixed(1)}s with ${errorCount} browser error(s), ${httpErrorCount} HTTP 4xx/5xx error(s).`);
  if (errorCount > 0 || httpErrorCount > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[walkthrough] fatal error:', err);
  process.exit(1);
});
