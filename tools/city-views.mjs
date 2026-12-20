// Shared by the walk review, the original 100-shot photographer and the city review.
import {marketArrival,jarVisit,copyistStand} from '../src/living/market-arrival.js';
import {porchVisit,oliveGateVisit} from '../src/arch/erechtheion-plan.js';
export const cameras = {
  jar: jarVisit,
  hydria: jarVisit,
  conversation: marketArrival(),
  goat: [216.85,60.73,.015,-.54],
  tree: [209.64,57.84,-1.967,.17],
  shade: [214.45,57.87,-2.5,-.38],
  kids: [219.22,60.27,1.37,-.26],
  porch: porchVisit,
  bazaar: [-347,-451.6,.94,.005],
  trader: [-355.8,-466.4,.73,-.067],
  lane: [217.9,63.84,-.365,.016],
  flowers: [-357.68,-471.07,.17,-.335],
  fountain: [220.53,57.92,-.50,-.15],
  opening: marketArrival(),
  street: [218.5,62.5,-.48,.005],
  portrait: [copyistStand.x-.70,copyistStand.z+.53,-.926,-.102],
  damon: [copyistStand.x-1.08,copyistStand.z+.8,-.933,-.14],
  myrto: [220.38,56.92,-.95,-.15],
  theatre: [94.55,104.45,.328,.015],
  gateway: oliveGateVisit,
  olive: [-42.9,-64.2,-1.7428,.1408],
  parthenon: [-78,-16,-1.79,.16],
  approach: [-78,-16,-1.79,.28],
  paving: [-78,-16,-1.79,-.567],
  flock: [-76.13,-16.8,-1.86,-.136],
  takeoff: [-73.9,-16.32,-1.55,-.082],
  agora: [-335,-435,.94,.01],
  thaleia: [-357.45,-470.2,.101,-.079],
  uphill: [216.36,57.81,-.025,.06],
  house: [224,43.3,-1.7,.03],
};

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
    name: 'Odeion of Pericles — pyramidal roof from the upper slope',
    posXZ: [113.28, 65.95], dy: 5.55, targetXZ: [168.03, 115.19], tdy: 9.60, fov: 48, hour: 16.2,
  },
  {
    id: 2, batch: 1, district: 'South Slope',
    name: 'Odeion of Pericles — stair and south porch',
    posXZ: [163.90, 205.02], dy: 15.19, targetXZ: [182.94, 149.14], tdy: 15.83, fov: 50, hour: 16.4,
  },
  {
    id: 3, batch: 1, district: 'South Slope',
    name: 'Odeion of Pericles — west through the south porch',
    posXZ: [197.94, 147.64], dy: 14.46, targetXZ: [189.01, 147.99], tdy: 15.37, fov: 48, hour: 16.2,
  },
  {
    id: 4, batch: 1, district: 'South Slope',
    name: 'Theatre of Dionysus — Timber Koilon & Orchestra',
    // Look down over the rear of the stage to the floor of the orchestra.
    posXZ: [122, 153], dy: 50, targetXZ: [95, 106], tdy: 3, fov: 43, hour: 16.2,
  },
  {
    id: 5, batch: 1, district: 'South Slope',
    name: 'Sanctuary of Dionysus — temple and processional approach',
    posXZ: [135, 180], dy: 5.7, targetXZ: [107, 167], tdy: 4.2, fov: 49, hour: 16.4,
  },
  {
    id: 6, batch: 1, district: 'South Slope',
    name: 'Peripatos approach to the western terrace',
    posXZ: [-57.5375, 81.3336], dy: 1.71, targetXZ: [-45.3973, 77.8151], tdy: 2.82, fov: 51, hour: 15.2,
  },
  {
    id: 7, batch: 1, district: 'South Slope',
    name: 'Ionic porch and room thresholds',
    posXZ: [-58.7867, 77.2775], dy: 2.13, targetXZ: [-46.0668, 76.9312], tdy: 2, fov: 49, hour: 14.2,
  },
  {
    id: 8, batch: 1, district: 'South Slope',
    name: 'Healing precinct, offering table and water court',
    posXZ: [-32.4096, 78.9691], dy: 1.68, targetXZ: [-30.2791, 73.26], tdy: .76, fov: 47, hour: 9.7,
  },
  {
    id: 9, batch: 1, district: 'South Slope',
    name: 'Room II on the western terrace',
    posXZ: [-48.2306, 74.4242], dy: 2.07, targetXZ: [-51.3057, 70.5045], tdy: 1.26, fov: 61, hour: 13.0,
  },
  {
    id: 10, batch: 1, district: 'Acropolis',
    name: 'Parthenon — East Sunrise Facade & Pediment',
    posXZ: [58.06, -15.37], dy: 2.1, targetXZ: [-7.24, -.37], tdy: 20.6, fov: 45, hour: 9.6,
  },
  {
    id: 11, batch: 1, district: 'Acropolis',
    name: 'Parthenon — West Facade from Sacred Way',
    posXZ: [-72.54, 14.63], dy: 2.6, targetXZ: [-7.24, -.37], tdy: 21.0, fov: 50, hour: 16.4,
  },
  {
    id: 12, batch: 1, district: 'Acropolis',
    name: 'Parthenon — North Peristyle Colonnade & Frieze',
    posXZ: [-18, -38], dy: 3.2, targetXZ: [-5, -6], tdy: 10.8, fov: 48, hour: 15.8,
  },
  {
    id: 13, batch: 1, district: 'Acropolis',
    name: 'Parthenon — South Peristyle & Chalkotheke Side',
    posXZ: [-22, 36], dy: 3.8, targetXZ: [-6, 6], tdy: 8.0, fov: 48, hour: 16.3,
  },
  {
    id: 14, batch: 1, district: 'Acropolis',
    name: 'Parthenon — East Pronaos Interior Portico Close-Up',
    posXZ: [31.45, -9.26], dy: 2.25, targetXZ: [-7.24, -.37], tdy: 8, fov: 51, hour: 9.5,
  },
  {
    id: 15, batch: 1, district: 'Acropolis',
    name: 'Erechtheion — Caryatid South Porch Close-Up',
    posXZ: [-29, -46.44], dy: 3.80, targetXZ: [-27.07, -55.59], tdy: 5.76, fov: 35, hour: 16.2,
  },
  {
    id: 16, batch: 1, district: 'Acropolis',
    name: 'Erechtheion — North Porch & West Engaged Ionic',
    posXZ: [-45, -81.31], dy: 10.83, targetXZ: [-31.52, -69.22], tdy: 5.65, fov: 46, hour: 16.4,
  },
  {
    id: 17, batch: 1, district: 'Acropolis',
    name: 'Propylaea — Outer West Gateway & Panathenaic Ramp',
    posXZ: [-186, -14], dy: 4.0, targetXZ: [-144, -24], tdy: 7.5, fov: 46, hour: 16.3,
  },
  {
    id: 18, batch: 1, district: 'Acropolis',
    name: 'Temple of Athena Nike and southwest parapet, elevated view',
    posXZ: [-180.128, 12.367], dy: 13.86, targetXZ: [-172.194, 2.604], tdy: 5.56, fov: 45, hour: 16.1,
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
    posXZ: [-425, -533.6], dy: 1.68, targetXZ: [-383, -527], tdy: 3.65, fov: 45, hour: 16.0,
  },
  {
    id: 22, batch: 2, district: 'Agora',
    name: 'Panathenaic Way — Central Agora Processional Avenue',
    posXZ: [-336, -473], dy: 1.68, targetXZ: [-329, -437], tdy: 2.7, fov: 48, hour: 16.2,
  },
  {
    id: 23, batch: 2, district: 'Agora',
    name: 'Panathenaic Way — South Agora Ascent to Acropolis',
    posXZ: [-268, -342], dy: 2.6, targetXZ: [-212, -230], tdy: 10.0, fov: 48, hour: 16.2,
  },
  {
    id: 24, batch: 2, district: 'Agora',
    name: 'Stoa of Zeus Eleutherios — Winged Colonnade',
    posXZ: [-381.736, -470.463], dy: 1.672, targetXZ: [-393.890, -483.957], tdy: 2.725, fov: 52, hour: 9.8,
  },
  {
    id: 25, batch: 2, district: 'Agora',
    name: 'Royal Stoa (Stoa Basileios) — Oath Stone and North Porch',
    posXZ: [-371.637, -502.897], dy: 1.671, targetXZ: [-377.518, -515.034], tdy: 2.183, fov: 48, hour: 9.8,
  },
  {
    id: 26, batch: 2, district: 'Agora',
    name: 'Agora Krene Fountain House — Basin & Water Jets',
    posXZ: [-357, -482], dy: 2.2, targetXZ: [-368.5, -488.5], tdy: 2.5, fov: 44, hour: 9.8,
  },
  {
    id: 27, batch: 2, district: 'Agora',
    name: 'Agora Hero Flower & Garland Stall Close-Up',
    posXZ: [-356.48, -474.75], dy: 1.64, targetXZ: [-357.74, -473.26], tdy: 1.36, fov: 54, hour: 9.8,
  },
  {
    id: 28, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — NW Pottery & Textile Kyklos',
    posXZ: [-354, -457.5], dy: 1.68, targetXZ: [-367, -458.4], tdy: 2.14, fov: 48, hour: 9.9,
  },
  {
    id: 29, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — Central Plethousa Canopies',
    posXZ: [-329, -395.4], dy: 1.68, targetXZ: [-332.5, -401.2], tdy: 1.5, fov: 47, hour: 16.0,
  },
  {
    id: 30, batch: 2, district: 'Agora',
    name: 'Agora Market Stalls — SW Simon Shoemaker Corner',
    posXZ: [-408, -330], dy: 2.4, targetXZ: [-434, -335], tdy: 3.5, fov: 48, hour: 10.0,
  },
  {
    id: 31, batch: 2, district: 'Agora',
    name: 'Altar of the Twelve Gods & Sacred Peribolos',
    posXZ: [-335.8, -469], dy: 2.18, targetXZ: [-348.6, -468.09], tdy: 1.34, fov: 45, hour: 8.6,
  },
  {
    id: 32, batch: 2, district: 'Agora',
    name: 'The council houses from the south square',
    posXZ: [-410, -387], dy: 1.67, targetXZ: [-418.7, -401], tdy: 3.532, fov: 54, hour: 13.5,
  },
  {
    id: 33, batch: 2, district: 'Agora',
    name: 'Tholos, east doors and circular steps',
    posXZ: [-401, -370.5], dy: 1.67, targetXZ: [-408.8514, -374.2153], tdy: 4.37, fov: 51, hour: 8.6,
  },
  {
    id: 34, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — East Facade & Slope Foundation',
    posXZ: [-436, -456], dy: 4.8, targetXZ: [-464, -455], tdy: 6.2, fov: 46, hour: 9.8,
  },
  {
    id: 35, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — South Flank & Retaining Podium',
    // Above the east eaves, looking between the tall cypresses.
    posXZ: [-458, -424], dy: 10.2, targetXZ: [-464, -455], tdy: 5.25, fov: 48, hour: 16.2,
  },
  {
    id: 36, batch: 2, district: 'Kolonos Agoraios',
    name: 'Hephaisteion — West Rear Facade & North Slope',
    // Sight the west pediment through the gap in the two cypresses.
    posXZ: [-496, -463], dy: 11, targetXZ: [-479, -458.5], tdy: 5.95, fov: 50, hour: 16.3,
  },
  {
    id: 37, batch: 2, district: 'Agora',
    name: 'Agora — market stalls below the Hephaisteion',
    posXZ: [-330, -408], dy: 3.6, targetXZ: [-355, -408], tdy: 3.5, fov: 46, hour: 10.0,
  },
  {
    id: 38, batch: 2, district: 'Agora',
    name: 'South Stoa I, service stands and double colonnade',
    posXZ: [-267.8286, -283.3558], dy: 4.2222, targetXZ: [-297.282, -289.7198], tdy: 7.2025, fov: 51, hour: 6.8,
  },
  {
    id: 39, batch: 2, district: 'Agora',
    name: 'The Mint (Argyrokopeion) & Southeast Fountain House',
    posXZ: [-252, -299], dy: 10.2, targetXZ: [-237, -271], tdy: 4, fov: 47, hour: 16.1,
  },
  {
    id: 40, batch: 2, district: 'Agora',
    name: 'South Stoa I, dining room V',
    posXZ: [-290.5149, -284.4178], dy: 6.4338, targetXZ: [-291.8158, -281.9536], tdy: 5.2639, fov: 59, hour: 10.2,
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
    posXZ: [-599.70, -808.61], dy: 12.06, targetXZ: [-582.3, -812.8], tdy: 10.35, fov: 54, hour: 16.2,
  },
  {
    id: 43, batch: 3, district: 'Themistoclean Wall',
    name: 'Themistoclean Wall Exterior — Steep West Pnyx Slope',
    posXZ: [-951, -86], dy: 1.9, targetXZ: [-917, -70], tdy: 5.75, fov: 49, hour: 16.2,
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
    name: 'On the Dromos towards the Academy',
    posXZ: [-743, -852], dy: 2.18, targetXZ: [-795, -902], tdy: 2.78, fov: 45, hour: 9.25,
  },
  {
    id: 53, batch: 3, district: 'Kerameikos',
    name: 'Approach along the Eridanos',
    posXZ: [-746.94, -759.69], dy: 2.22, targetXZ: [-718.52, -750.31], tdy: 2.65, fov: 48, hour: 16.2,
  },
  {
    id: 54, batch: 3, district: 'Kerameikos',
    name: 'Eridanos bend — view along the bank',
    posXZ: [-691.67, -717.63], dy: 2.16, targetXZ: [-708.42, -740.62], tdy: 1.62, fov: 48, hour: 10.3,
  },
  {
    id: 55, batch: 3, district: 'Kerameikos',
    name: 'Sacred Gate — entering the city on the south bank',
    posXZ: [-725.5, -732.22], dy: 1.75, targetXZ: [-691.7, -706.5], tdy: 2.6, fov: 52, hour: 16.2,
  },
  {
    id: 56, batch: 3, district: 'Themistoclean Wall',
    name: 'Peiraic Gate and the outer road to Piraeus',
    posXZ: [-996, -310], dy: 5.5, targetXZ: [-945, -355], tdy: 7.5, fov: 48, hour: 16.3,
  },
  {
    id: 57, batch: 3, district: 'Themistoclean Wall',
    name: 'Acharnian Gate — Northern Wall & Road Approach',
    posXZ: [-136, -912], dy: 4.5, targetXZ: [-155, -865], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 58, batch: 3, district: 'Kerameikos',
    name: 'Potters’ quarter — drying yard',
    posXZ: [-649, -816], dy: 1.84, targetXZ: [-643, -823], tdy: 1.61, fov: 54, hour: 16.2,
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
    posXZ: [2, 331], dy: 10, targetXZ: [-45, 225], tdy: 6, fov: 50, hour: 16.2,
  },
  {
    id: 65, batch: 4, district: 'Koile',
    name: 'Koile Valley Road — Rock-Cut Hillside Houses',
    posXZ: [-565, 120], dy: 8.4, targetXZ: [-525, -20], tdy: 5.5, fov: 50, hour: 16.2,
  },
  {
    id: 66, batch: 4, district: 'Koile',
    name: 'Koile Gate Approach & SW Sloped Terraces',
    posXZ: [-703.09, 234.19], dy: 1.78, targetXZ: [-705.92, 240.35], tdy: 2.06, fov: 50, hour: 16.2,
  },
  {
    id: 67, batch: 4, district: 'Kydathenaion',
    name: 'Kydathenaion Residential Street — Oikiai & Roofs',
    posXZ: [240, -340], dy: 2.8, targetXZ: [365, -280], tdy: 4.5, fov: 50, hour: 16.2,
  },
  {
    id: 68, batch: 4, district: 'Kydathenaion',
    name: 'Kydathenaion — roofscape and foothills',
    // Look between the cypresses, with the near eaves below the horizon.
    posXZ: [251, 40], dy: 11.5, targetXZ: [285, 55], tdy: 7, fov: 50, hour: 16.2,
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
    posXZ: [-635, -12], dy: 1.68, targetXZ: [-632.1, -23.5], tdy: 0.65, fov: 44, hour: 16.2,
  },
  {
    id: 72, batch: 4, district: 'Pnyx',
    name: 'Pnyx ridge and hillside',
    posXZ: [-561, -314], dy: 4.5, targetXZ: [-540, -310], tdy: 8.0, fov: 48, hour: 16.2,
  },
  {
    id: 73, batch: 4, district: 'Areopagus',
    name: 'Areopagus Rocky Summit Looking East to Acropolis',
    posXZ: [-310, -108], dy: 3.2, targetXZ: [-175, -30], tdy: 12.0, fov: 48, hour: 16.2,
  },
  {
    id: 74, batch: 4, district: 'Areopagus',
    name: 'From the Areopagus slope toward the Agora',
    // Clear the dense olives west of the ridge and preserve the skyline.
    posXZ: [-160, -151], dy: 4.1, targetXZ: [-305, -365], tdy: 12, fov: 48, hour: 16.2,
  },
  {
    id: 75, batch: 4, district: 'Kydathenaion',
    name: 'Street of the Tripods — Choregic Avenue North',
    // Leave the old view axis aimed up the avenue. The original eye at
    // [228,38] sat inside the south corner of the enterable House of Nikias.
    posXZ: [224.45, 38], dy: 2.6, targetXZ: [243, -75], tdy: 4.5, fov: 48, hour: 16.2,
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
    name: 'Unfinished Olympieion — abandoned foundations',
    posXZ: [520, 259], dy: 14.5, targetXZ: [549, 240], tdy: 4.2, fov: 46, hour: 16.4,
  },
  {
    id: 82, batch: 5, district: 'Ilissos',
    name: 'Unfinished Olympieion — west across the southern foundations',
    posXZ: [617.18, 258.12], dy: 3.31, targetXZ: [603.19, 254.58], tdy: 1.73, fov: 43, hour: 15.5,
  },
  {
    id: 83, batch: 5, district: 'Ilissos',
    name: 'Ilissos — downstream across the floodplain',
    posXZ: [583, 469], dy: 1.69, targetXZ: [574.4, 471.65], tdy: .37, fov: 42, hour: 16.2,
  },
  {
    id: 84, batch: 5, district: 'Ilissos',
    name: 'Ilissos — approach to the Agrai crossing',
    posXZ: [617, 439], dy: 1.9, targetXZ: [646, 437], tdy: 2.5, fov: 49, hour: 16.2,
  },
  {
    id: 85, batch: 5, district: 'Agrai / Ilissos',
    name: 'Ilissos valley and the Ionic temple',
    posXZ: [712, 412], dy: 4.2, targetXZ: [768, 436], tdy: 5.5, fov: 48, hour: 16.3,
  },
  {
    id: 86, batch: 5, district: 'Ilissos',
    name: 'Ilissos River — Mossy Stone Embankments & Stream',
    posXZ: [524, 478], dy: 3.25, targetXZ: [541, 474], tdy: .57, fov: 48, hour: 16.2,
  },
  {
    id: 87, batch: 5, district: 'Agrai / Ilissos',
    name: 'Ilissos temple — Ionic porch above the steps',
    posXZ: [786, 436.5], dy: 1.66, targetXZ: [770.82, 435.5], tdy: 5.12, fov: 47, hour: 7.5,
  },
  {
    id: 88, batch: 5, district: 'Ardettos / Stadion',
    name: 'Ardettos Slope Vista — Olympieion & Acropolis',
    posXZ: [845, 495], dy: 14.0, targetXZ: [420, 160], tdy: 20.0, fov: 48, hour: 16.5,
  },
  {
    id: 89, batch: 5, district: 'Lyceum Suburb',
    name: 'Diochares Gate from the Lyceum road',
    posXZ: [731, -150], dy: 1.71, targetXZ: [700, -144], tdy: 7.7, fov: 47, hour: 8.35,
  },
  {
    id: 90, batch: 5, district: 'Lyceum Suburb',
    name: 'Lyceum Suburban Olive Groves Looking to City Wall',
    posXZ: [819, -156.2], dy: 2.25, targetXZ: [700, -145], tdy: 6.8, fov: 41, hour: 9.4,
  },
  {
    id: 91, batch: 5, district: 'Mouseion Hill',
    name: 'Acropolis from the shoulder of Mouseion Hill',
    posXZ: [-465, 389], dy: 1.68, targetXZ: [-359, 296], tdy: 15.0, fov: 21.5, hour: 16.4,
  },
  {
    id: 92, batch: 5, district: 'Long Walls',
    name: 'Shelters beside the Piraeus road between the Long Walls',
    posXZ: [-1245, 211], dy: 2.2, targetXZ: [-1262, 216], tdy: 1.9, fov: 48, hour: 9.4,
  },
  {
    id: 93, batch: 5, district: 'Phaleron Approach',
    name: 'Itonian Gate on the southern road',
    posXZ: [146, 668], dy: 5.0, targetXZ: [125, 615], tdy: 7.5, fov: 46, hour: 16.2,
  },
  {
    id: 94, batch: 5, district: 'Kerameikos',
    name: 'Eridanos Stream Crossing & Mossy Embankments',
    posXZ: [-482.9, -570.5], dy: 3.0, targetXZ: [-502, -588], tdy: 2.5, fov: 48, hour: 16.2,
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
    name: 'Sanctuary of Dionysus — festival offerings',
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
