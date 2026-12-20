import {ilissosDimensions} from '../arch/ilissos.js';
// The roofed Chalkotheke is disputed. La Follette's 1986 re-examination
// places construction in the fourth century. Keep Stevens's earlier dating
// as an explicit comparison, including its collisions, labels and planting.
const earlyHall = new URLSearchParams(globalThis.location?.search).get('chalkotheke') === 'early';

// Summer 406 BCE Vertical Slice 1 Monument Registry (Acropolis, Slopes, Classical Agora, Civic Hills)
// Coordinates in Local Acropolis ENU meters (+X East, -Z North), verified against OpenStreetMap Overpass
// ruin polygons, ASCSA Athenian Agora plans, YSMA Acropolis Restoration Service drawings, and Travlos.

export const MONUMENTS_406BCE = {
  // ---- ACROPOLIS SUMMIT ----
  parthenon: {
    name: 'Parthenon',
    district: 'Acropolis',
    completed: '438 / 432 BCE',
    enu: [-7.24, -0.37],
    bearingDeg: 77.06, // Faces ENE (Panathenaic sunrise axis)
    W: 30.86,
    L: 69.51,
    colH: 10.43,
    source: 'OSM way/910010406 + YSMA',
  },
  erechtheion: {
    name: 'Erechtheion',
    district: 'Acropolis',
    completed: '406 BCE (newly complete!)',
    enu: [-22.77, -65.40],
    bearingDeg: 85.79,
    W: 11.5,
    L: 20.5,
    colH: 6.58,
    source: 'OSM way/910010334 + YSMA',
  },
  propylaea: {
    name: 'Propylaea (Mnesikles)',
    district: 'Acropolis',
    completed: '432 BCE',
    enu: [-144.0, -24.0],
    bearingDeg: 258.0, // Outer gateway faces WSW down Panathenaic ramp
    W: 24.0,
    L: 22.0,
    colH: 8.81,
    source: 'YSMA / Travlos Acropolis W cliff axis',
  },
  athena_nike: {
    name: 'Temple of Athena Nike & Parapet',
    district: 'Acropolis',
    completed: '424 BCE (Parapet ~410 BCE)',
    enu: [-167.0, 1.5],
    bearingDeg: 78.0,
    W: 5.44,
    L: 8.27,
    colH: 4.06,
    source: 'YSMA SW Bastion',
  },
  athena_promachos: {
    name: 'Colossal Bronze Athena Promachos (Pheidias)',
    district: 'Acropolis',
    completed: 'c. 456 BCE',
    enu: [-92.0, -32.0],
    bearingDeg: 256.0, // Faces incoming visitors from Propylaea toward Piraeus/Sounion
    height: 9.0,
    source: 'Hurwit / Travlos',
  },
  brauroneion: {
    name: 'Sanctuary of Artemis Brauronia',
    district: 'Acropolis',
    completed: 'c. 440–430 BCE (proposed)',
    enu: [-106.0, 8.0],
    bearingDeg: 350.0,
    W: 39.4,
    D: 6.9,
    // Projection is from the north wall line. Width is reconstructed.
    rooms: { width: 7.4, projection: 10.1, engaged: [-1.68, 1.68] },
    source: 'Perseus aa_75, Coulton / Stevens / Travlos',
  },
  ...(earlyHall ? { chalkotheke: {
    name: 'Chalkotheke (earlier dating hypothesis)',
    district: 'Acropolis',
    completed: 'c. 450 BCE',
    enu: [-65.0, 22.0],
    bearingDeg: 78.0,
    W: 16.0,
    L: 43.0,
    source: 'Stevens, earlier reconstruction (Perseus aa_38)',
  }} : {}),
  arrephorion: {
    name: 'Arrephorion',
    district: 'Acropolis',
    completed: 'Late 5th c. BCE',
    enu: [-69.33, -76.76],
    bearingDeg: 170.0,
    W: 12.2,
    L: 12.2,
    source: 'OSM way/144928418',
  },
  zeus_polieus: {
    name: 'Sanctuary of Zeus Polieus',
    district: 'Acropolis',
    completed: 'Archaic / 5th c. BCE',
    enu: [46.47, -39.93],
    bearingDeg: 84.0,
    W: 18.0,
    L: 24.0,
    source: 'OSM way/144928412',
  },
  great_altar_athena: {
    name: 'Great Altar of Athena Polias',
    district: 'Acropolis',
    completed: 'Archaic / Classical',
    enu: [12.0, -56.0],
    bearingDeg: 85.0,
    W: 6.0,
    L: 10.0,
    source: 'Hurwit / Travlos',
  },

  // ---- ACROPOLIS SLOPES ----
  theatre_dionysus: {
    name: '5th-c. Periclean Theatre of Dionysus (Timber Ikria)',
    district: 'South Slope',
    completed: '5th c. BCE (pre-Lycurgan)',
    enu: [92.11, 100.79],
    bearingDeg: 168.0, // Opens S/SSE downslope
    source: 'OSM way/10973697 + Papastamati-von Moock',
  },
  dionysus_sanctuary: {
    name: 'Sanctuary of Dionysus Eleuthereus and Archaic temple',
    district: 'South Slope',
    completed: 'Late Archaic temple, built by 480 BCE',
    // Provisional centre, 6 m north of the former later-temple anchor.
    // The published separation need not be a centre-to-centre measure.
    enu: [107.02, 160.77],
    bearingDeg: 90,
    W: 8,
    L: 13.5,
    source: 'Greek Ministry of Culture, Parthenon Alive, Sanctuary of Dionysus Eleuthereus, Archaic Temple. Fitted to vicinity of OSM way/144928408.',
  },
  odeion_pericles: {
    name: 'Odeion of Pericles (Pyramidal Hypostyle Hall)',
    district: 'SE Slope',
    completed: 'c. 435 BCE',
    enu: [178.06, 121.12],
    bearingDeg: 160.0,
    W: 62.4,
    L: 68.6,
    source: 'OSM way/144928421 + Travlos',
  },
  asclepieion: {
    name: 'Sanctuary of Asclepius (420 BCE Early Phase)',
    district: 'South Slope',
    completed: '420/419 BCE',
    enu: [-31.46, 71.28],
    // The surveyed point is the sanctuary, not the centre of the west hall.
    // The porch position, spacing and elevation are interpretive.
    westPorch: { enu: [-46.97478, 74.27794], terrace: 109.42, columns: 10, colH: 4.05 },
    bearingDeg: 182.0,
    W: 26.0,
    D: 9.445, // Four 5.925 m square rooms behind the porch.
    source: 'OSM way/144928406',
  },

  // ---- CLASSICAL AGORA (OPEN 406 BCE SQUARE — NO STOA OF ATTALOS / MIDDLE STOA / AGRIPPA) ----
  hephaisteion: {
    name: 'Hephaisteion (Temple of Hephaestus & Athena Ergane)',
    district: 'Agora (Kolonos)',
    // Miles and Lynch, Hesperia 93 (2024), pp. 191–250. The chronology of
    // the building remains disputed. This date belongs to the bronze pair.
    completed: 'Fifth century BCE, cult images installed about 416/415 BCE',
    enu: [-464.66, -455.53],
    bearingDeg: 100.62, // Faces East overlooking Agora
    W: 13.75,
    L: 31.77,
    colH: 5.71,
    source: 'OSM way/27917370 + ASCSA',
  },
  royal_stoa: {
    stoaPlan: 'royal',
    name: 'Royal Stoa (Stoa Basileios — Site of Euthyphro)',
    district: 'Agora (NW)',
    completed: 'c. 500 / mid-5th c. BCE',
    // The map polygon centre put the south wall across the north wing
    // of Zeus. Fit the two surveyed plans 3.20 m farther up this axis.
    enu: [-382.17, -512.33],
    bearingDeg: 112.0, // Opens ESE onto Panathenaic Way
    W: 17.72,
    D: 7.18,
    source: 'OSM way/145662887 + ASCSA, local registration adjusted 3.20 m',
  },
  stoa_zeus: {
    stoaPlan: 'zeus',
    name: 'Stoa of Zeus Eleutherios (Socrates Haunt)',
    district: 'Agora (W)',
    completed: 'c. 420 BCE',
    enu: [-399.74, -482.29],
    bearingDeg: 101.5, // Opens East onto Agora square
    W: 43.56,
    D: 10.73,
    source: 'OSM way/145662912 + ASCSA',
  },
  stoa_poikile: {
    stoaPlan: 'painted',
    name: 'Stoa Poikile (Painted Stoa)',
    district: 'Agora (N)',
    completed: 'c. 460 BCE',
    enu: [-358.77, -545.47],
    bearingDeg: 185.0, // Opens South onto Agora square
    W: 40.0,
    D: 12.5,
    source: 'OSM node/8262155401 + ASCSA',
  },
  old_bouleuterion_metroon: {
    council: 'archives',
    name: 'Old Bouleuterion / Metroon (State Archives)',
    district: 'Agora (W)',
    completed: 'c. 500 BCE',
    enu: [-413.31, -413.84],
    bearingDeg: 189.8, // Doorways face the square south of the two halls.
    H: 6.4,
    W: 23.3,
    L: 23.8,
    source: 'OSM way/145662909 + ASCSA',
  },
  new_bouleuterion: {
    council: 'chamber',
    name: 'New Bouleuterion (Council of 500)',
    district: 'Agora (W)',
    completed: 'c. 412 BCE',
    // Place the eastern passage west of the old foundations. The
    // centroid of the mapped remains put the two buildings in conflict.
    enu: [-436.28, -409.70],
    bearingDeg: 189.7,
    H: 7.2,
    W: 17.5,
    L: 22.5,
    source: 'OSM way/145662894 + ASCSA',
  },
  tholos: {
    name: 'Tholos / Skias (Prytaneis Dining Hall)',
    district: 'Agora (SW)',
    completed: 'c. 465 BCE',
    enu: [-418.31, -374.30],
    bearingDeg: 95.0,
    radius: 9.15, // 18.3m exterior diameter
    // North service wing. Its position is attested, its regular outline is
    // schematic. Local +Z faces the square and local +X points north.
    kitchen: { x: 10.94, z: -.62, width: 4.9, depth: 5.62 },
    source: 'OSM way/145662892 + ASCSA',
  },
  altar_twelve_gods: {
    name: 'Altar of the Twelve Gods (Zero Milestone of Attica)',
    district: 'Agora (NW)',
    completed: '522 BCE',
    enu: [-348.60, -468.09],
    bearingDeg: 72.6,
    // Local +Z is the eastward entrance axis. The long side faces west.
    W: 9.85,
    L: 9.35,
    source: 'OSM way/145662889 + Gadbery, Hesperia 61 (1992), p. 459, fig. 11',
  },
  aiakeion: {
    name: 'Aiakeion (Walled Open Enclosure)',
    district: 'Agora (SW)',
    completed: 'c. 500 BCE',
    enu: [-378.45, -304.83],
    bearingDeg: 356.4,
    W: 31.0,
    L: 26.5,
    source: 'OSM way/145662891 + ASCSA',
  },
  south_stoa_i: {
    name: 'South Stoa I (15-Room Civic Dining Stoa)',
    district: 'Agora (S)',
    completed: 'c. 420 BCE',
    // Extend west from the midpoint of the surviving east return on
    // way/383426709. The fragment centroid overlapped the fountain.
    enu: [-306.35, -290.18],
    bearingDeg: 10.5, // Parallel to the mapped rear wall, facing the square
    W: 80.47,
    D: 14.89,
    stoaPlan: 'south',
    source: 'OSM way/383426709 + ASCSA',
  },
  se_fountain_house: {
    // The identification with Enneakrounos and the restoration of nine
    // spouts are disputed. The historical register uses the site name.
    name: 'Southeast Fountain House',
    district: 'Agora (SE)',
    completed: 'c. 520 BCE',
    enu: [-255.84, -275.25],
    bearingDeg: 13.6,
    W: 18.2,
    D: 6.8,
    source: 'OSM way/145662890 + ASCSA',
  },
  mint: {
    name: 'The Mint (Argyrokopeion)',
    district: 'Agora (SE)',
    completed: 'c. 406-400 BCE',
    enu: [-237.59, -271.09],
    bearingDeg: 3.7,
    W: 16.6,
    L: 13.6,
    source: 'OSM way/145662899 + ASCSA',
  },
  state_prison: {
    name: 'Poros Building (possible State Prison)',
    district: 'SW of Agora (Industrial Dist.)',
    completed: 'c. 450 BCE',
    enu: [-477.02, -247.17],
    bearingDeg: 5.3,
    W: 16.50,
    L: 37.56,
    source: 'OSM way/145662930 centre, Crosby, Hesperia 20 (1951) p. 170 n. 53. Bearing inferred.',
  },
  simon_shoemaker: {
    name: 'House & Shop of Simon the Shoemaker',
    district: 'SW Agora Boundary',
    completed: '5th c. BCE',
    enu: [-436.0, -335.0],
    bearingDeg: 45.0,
    W: 8.5,
    L: 10.0,
    source: 'ASCSA SW Agora Horos excavation',
  },

  // ---- CIVIC HILLS & ILISSOS ----
  pnyx_phase_1: {
    name: 'The Pnyx — Phase I (North-Facing Democratic Assembly)',
    district: 'Pnyx Hill',
    completed: 'c. 500-404 BCE',
    enu: [-639.45, -7.24],
    bearingDeg: 24.0, // Citizens face NNE downhill toward Agora & Acropolis!
    source: 'OSM way/317915132 + Kourouniotes & Thompson',
  },
  olympieion_unfinished: {
    name: 'Unfinished Peisistratid Olympieion Platform & Drums',
    district: 'SE / Ilissos',
    completed: 'Abandoned 510 BCE (unfinished in 406 BCE)',
    enu: [579.21, 241.83],
    bearingDeg: 90.11,
    W: 41.0,
    L: 108.0,
    // Estimated remains in the idle precinct. Coordinates are local to the platform.
    courses: {offset:9.8,halfLength:41.4,width:1.24},
    drums: [[-16,-44,1.15],[-10.6,-44,.82],[-5.3,-44,1.07],
      [10.6,-44,.91],[-16,-32,.72],[16,-38,1.12],[16,17,.84],[16,32,.67],[-16,32,.88]],
    source: 'OSM way/63765671 + Travlos',
  },
  apollo_delphinios: {
    name: 'Sanctuary & Temple of Apollo Delphinios',
    district: 'Ilissos',
    completed: 'c. 450 BCE',
    enu: [552.32, 325.13],
    bearingDeg: 100.82,
    W: 15.0,
    L: 33.0,
    colH: 6.2,
    source: 'OSM way/146815833 + Travlos',
  },
  artemis_agrotera: {
    name: 'Ilissos temple, traditionally linked to Artemis Agrotera',
    district: 'Agrai (S Bank of Ilissos)',
    completed: 'Later fifth century BCE, exact date disputed',
    enu: [767.68, 436.04],
    bearingDeg: 65.6,
    ...ilissosDimensions,
    source: 'Dinsmoor, table of Greek temples, Ilissus. Shear, Kallikrates, pp. 389–392.',
  },
};

export const CAMERA_BOOKMARKS = [
  {
    id: 1,
    name: 'Acropolis West Approach (Panathenaic Vista)',
    pos: [-228, 152, 54],
    target: [-38, 159, -12],
    fov: 42,
    solarHour: 16.5,
  },
  {
    id: 2,
    name: 'Parthenon & Erechtheion Summit Precinct',
    pos: [-114, 150.5, -42],
    target: [-16, 161.5, -10],
    fov: 44,
    solarHour: 16.6,
  },
  {
    id: 3,
    name: 'Classical Agora from Hephaisteion (406 BCE Open Square)',
    pos: [-442, 78, -468],
    target: [-290, 68, -365],
    fov: 44,
    solarHour: 16.0,
  },
  {
    id: 4,
    name: 'Socrates at the Royal Stoa & Stoa of Zeus',
    pos: [-348, 58.8, -478],
    target: [-404, 62.5, -478],
    fov: 44,
    solarHour: 11.55,
  },
  {
    id: 5,
    name: 'Pnyx Phase I Orator View (Looking NNE to Agora & Acropolis)',
    pos: [-645, 118, 18],
    target: [-140, 130, -90],
    fov: 46,
    solarHour: 8.0,
  },
  {
    id: 6,
    name: '5th-c. Timber Theatre of Dionysus & Odeion of Pericles',
    pos: [118, 136, 224],
    target: [106, 108, 102],
    fov: 44,
    solarHour: 16.6,
  },
  {
    id: 7,
    name: 'Aerial Golden Age Athens (Acropolis and inland city)',
    pos: [520, 480, 620],
    target: [-180, 95, -180],
    fov: 48,
    solarHour: 16.7,
  },
  {
    id: 8,
    name: 'Unfinished Olympieion & Ilissos Valley (Phaedrus)',
    pos: [740, 128, 390],
    target: [420, 110, 160],
    fov: 46,
    solarHour: 17.0,
  },
  {
    id: 9,
    name: 'Dipylon Gate, Themistoclean Wall & Kerameikos Tombs',
    pos: [-785, 86, -895],
    target: [-565, 62, -665],
    fov: 44,
    solarHour: 16.1,
  },
  {
    id: 10, name: 'Piraeus (Kantharos · eastern emporion)',
    pos: [-7472, 68, 3108], target: [-7288, 4, 3032], fov: 47, solarHour: 16.3,
  },
  {
    id: 11, name: 'Zea (Eastern shipsheds and slipways)',
    pos: [-6794, 30, 3897], target: [-6662, 3, 3815], fov: 39, solarHour: 16.2,
  },
  {
    id: 12, name: 'Mounichia (Naval harbour and moles)',
    pos: [-5540, 133, 4080], target: [-5825, 3, 3790], fov: 50, solarHour: 9.0,
  },
  {
    id: 13, name: 'Phaleron (Delta beach and open roadstead)',
    pos: [-2825, 14, 4377], target: [-2920, 1, 4340], fov: 49, solarHour: 9.6,
  },
];
