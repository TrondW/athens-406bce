// Shared by the walk review, the original 100-shot photographer and the city review.
import {marketArrival,jarVisit,copyistStand} from '../src/living/market-arrival.js';
export const cameras = {
  jar: jarVisit,
  hydria: jarVisit,
  conversation: marketArrival(),
  goat: [217.06,60.39,.161,-.607],
  tree: [215.42,59.44,-1.03,-.648],
  shade: [216.12,58.04,-2.54,-.56],
  kids: [218.11,58.01,2.57,-.57],
  porch: [-74.4,-34.9,-2.32,.32],
  bazaar: [-342,-456,.87,.04],
  trader: [-353,-467,.67,.03],
  lane: [217.9,63.84,-.365,.016],
  flowers: [-357.68,-471.07,.17,-.335],
  fountain: [221.15,57.79,-.34,-.15],
  opening: marketArrival(),
  street: [218.5,62.5,-.48,.005],
  portrait: [copyistStand.x-.70,copyistStand.z+.53,-.926,-.102],
  damon: [copyistStand.x-1.08,copyistStand.z+.8,-.933,-.14],
  myrto: [220.52,56.99,-1.007,-.15],
  theatre: [94.55,104.45,.328,.015],
  gateway: [-49.5,-63.41,-1.67,.36],
  olive: [-42.9,-64.2,-1.85,.23],
  parthenon: [-78,-16,-1.79,.05],
  approach: [-78,-16,-1.79,.28],
  paving: [-78,-16,-1.79,-.567],
  flock: [-76.13,-16.8,-1.86,-.136],
  takeoff: [-73.9,-16.32,-1.55,-.082],
  agora: [-335,-435,.94,.01],
  thaleia: [-357.45,-470.2,.614,-.08],
  uphill: [216.5,58,.32,.035],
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
    posXZ: [229, 117], dy: 9.2, targetXZ: [178, 121], tdy: 8, fov: 51, hour: 9.8,
  },
  {
    id: 4, batch: 1, district: 'South Slope',
    name: 'Theatre of Dionysus — Timber Koilon & Orchestra',
    posXZ: [126, 162], dy: 12.0, targetXZ: [92, 102], tdy: 4.0, fov: 48, hour: 16.2,
  },
  {
    id: 5, batch: 1, district: 'South Slope',
    name: 'Sanctuary of Dionysus — Temple & Reflecting Court',
    posXZ: [120, 186], dy: 5.7, targetXZ: [106, 167], tdy: 3.6, fov: 52, hour: 16.4,
  },
  {
    id: 6, batch: 1, district: 'South Slope',
    name: 'Acropolis South Cliff Rockface — Above Theatre',
    posXZ: [104, 135], dy: 14, targetXZ: [48, 48], tdy: 1, fov: 55, hour: 16.2,
  },
  {
    id: 7, batch: 1, district: 'South Slope',
    name: 'Acropolis South Cliff & Kimonian Wall — Center-West',
    posXZ: [-6, 124], dy: 15, targetXZ: [-28, 38], tdy: 3, fov: 53, hour: 16.3,
  },
  {
    id: 8, batch: 1, district: 'South Slope',
    name: 'Peripatos South Slope Sacred Walkway',
    posXZ: [135, 173], dy: 3.1, targetXZ: [63, 184], tdy: 3.8, fov: 51, hour: 16.2,
  },
  {
    id: 9, batch: 1, district: 'South Slope',
    name: 'Sanctuary of Asclepius (Asklepieion) Terrace',
    posXZ: [-39, 109], dy: 8.6, targetXZ: [-29, 79], tdy: 5, fov: 47, hour: 16.2,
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
    posXZ: [-30.3, -44], dy: 3.0, targetXZ: [-26.4, -56], tdy: 4.7, fov: 43, hour: 16.2,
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
    posXZ: [-203, 23], dy: 10, targetXZ: [-167, 1.5], tdy: 5.4, fov: 47, hour: 16.4,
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
    posXZ: [-329, -416], dy: 3.4, targetXZ: [-348, -384], tdy: 2.8, fov: 48, hour: 16.0,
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
    posXZ: [-383, -414], dy: 3.2, targetXZ: [-418, -410], tdy: 5.5, fov: 48, hour: 9.8,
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
    posXZ: [-500, -468], dy: 12, targetXZ: [-465, -455], tdy: 6, fov: 46, hour: 16.3,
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
    posXZ: [-252, -299], dy: 10.2, targetXZ: [-237, -271], tdy: 4, fov: 47, hour: 16.1,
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
    posXZ: [-598, -791], dy: 9.3, targetXZ: [-580, -818], tdy: 6, fov: 46, hour: 16.0,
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
    posXZ: [2, 331], dy: 10, targetXZ: [-45, 225], tdy: 6, fov: 50, hour: 16.2,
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
    posXZ: [248, 52], dy: 10, targetXZ: [285, 55], tdy: 7, fov: 50, hour: 16.2,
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
