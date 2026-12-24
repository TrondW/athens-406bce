// The one place where a plant's colours and leaf outline are set. Every model
// of a species reads them from here: change a value and each place that grows,
// sells, hangs or cooks with the plant changes with it. Keys match the ids in
// data/history/plant-library.psv, which holds the evidence.
//
// Plain data with no imports, because the ground workers load it too.
// Colours are sRGB hex as on a colour picker. `leaf` runs from deep shade to
// full sun. wallTop stores metres above the roots of the five seeded
// city wall forms before the climber revision.
// An outline is [across, along] in leaf lengths, petiole at 0,0.
export const species={
  vine:{
    // Retained canopy heights by lane span, detailed then distant.
    roofTop:{2.6:[3.43366885,3.5220418],
      3:[3.42809296,3.49485731],
      3.4:[3.42964435,3.45668149],
      3.6:[3.4382813,3.46906829]},
    wallTop:[2.579952,3.231672,2.593175,3.121126,2.637129],
    leaf:[0x3d6230,0x47742f,0x528038,0x5f8a3b,0x6f943f],young:0x9bbf4e,autumn:0xac8038,
    fallen:[0x85632e,0x69512e,0xb59455,0x726134],
    wood:0x523821,cane:0x67492e,shoot:0x819447,
    grape:[0x604563,0x513d56,0x362944,0x60404d,0x433552],bloomed:0x816476,wax:0x7082a2,unripe:0x89934a,stalk:0x766537,
    outline:[[0,0],[-.54,-.08],[-.44,.22],[-.73,.39],[-.31,.55],[0,1],[.34,.53],[.68,.4],[.46,.21],[.52,-.09]],
    // The same blade with rounder shoulders, for single leaves on walls.
    wallOutline:[[0,0],[-.30,-.15],[-.50,-.06],[-.47,.14],[-.72,.30],[-.66,.50],[-.42,.56],[-.26,.82],[0,1],[.28,.80],[.45,.55],[.68,.48],[.70,.28],[.48,.13],[.52,-.08],[.28,-.15]],
  },
  ivy:{
    wallTop:[2.564568,3.190288,2.595628,3.146442,2.607829],
    leaf:[0x224932,0x31502a,0x3c6131,0x4a7138,0x61833d],young:0x98b84f,autumn:0xae7e39,wood:0x59462b,
    outline:[[0,0],[-.26,-.12],[-.46,-.04],[-.42,.14],[-.63,.40],[-.44,.43],[-.27,.50],[-.16,.76],[0,1],[.17,.75],[.28,.51],[.45,.44],[.63,.42],[.43,.15],[.47,-.02],[.27,-.11]],
  },
  olive:{
    leaf:[0x495b3e,0x52613e,0x5c683f,0x697549,0x7a8953],silver:0x9b9f84,
    fruit:[0x93a344,0x859438],cured:0x5c6e32,bark:0x827353,
    // Basketed fruit is conjecturally preserved stock. Keep a muted range
    // separate from the fresh green drupe still on the tree.
    brined:[0x5c6a2f,0x72813c,0x787731,0x414622,0x666631,0x818349],scar:0x61482d,
    // Green and black together, oiled, in a dish.
    table:[0x3f4a1e,0x59612a,0x2d2322,0x4b2d33,0x6d6f35],
  },
  laurel:{leaf:[0x3d4c28,0x46572a,0x55682f,0x6d7c3c]},
  // Cut flowers bound into a garland: cream, red and a little gold.
  'flower-swags':{flower:[0xf1e9da,0xb0473c,0xd9b04a],eye:0xd8a53a},
  mallow:{
    leaf:[0x497c39,0x638c46,0x71964a],stem:0x729047,spent:0xb39958,
    throat:0x932957,petal:[0xe678ab,0xe8a0ce],eye:0xedbd5b,
    outline:[[0,0],[-.42,-.11],[-.59,.21],[-.7,.42],[-.44,.65],[-.32,.87],[-.16,.84],[0,1],[.2,.86],[.37,.88],[.52,.6],[.66,.32],[.54,.11],[.36,-.1]],
  },
  // Conjectural late-summer margins. A few young rushes and sedge
  // blades stay a dull grey-green below the dry flowering stems.
  rush:{
    stem:[0x6b7950,0x75804f,0x83875a,0x62714c],sheath:0x59423d,
    young:0x9caa72,straw:0xb89a5a,fruit:[0x704634,0xb28452,0x492b26],
  },
  loosestrife:{
    leaf:[0x3c703f,0x487637,0x558644,0x6b903a],tip:0xacc065,shoot:0x859d49,
    stem:0x796042,base:0x72473c,spent:0x935e41,bract:0x668136,
    flower:[0xba378d,0xd657ac,0xab338a,0xda4b9b,0xec79b2],
    calyx:0x8f5364,throat:0x932865,pollen:0xffdda1,
  },
  vitex:{
    leaf:[0x4f764c,0x5e8856,0x769565],bark:0x624933,shoot:0x707b4b,
    flower:[0xa481bf,0x9478da,0xb190df],calyx:0x706881,
  },
  sedge:{
    leaf:[0x5d913e,0x859f45,0x4b8249,0x629248],sheath:0x345235,
    straw:0xb89e62,stem:0x819447,fruit:[0x7b523a,0xb79561],
  },
  // Dry summer crowns. These are analogies for mixed low scrub. The
  // pasture instances supply their own seeded variation across a stand.
  scrub:{
    leaf:[0x596341,0x69764b,0x7a8856,0x8e9660,0x9fa571],wood:0x72543c,
    spent:[0xb69862,0xc6aa6d,0xab885d,0xd2b983],
    pasture:[0x69823f,0x55763b,0x84934c,0x567748,0x79884c],straw:0x99934a,
  },
  thyme:{
    leaf:[0x64633f,0x696b4b,0x768052,0x8a8f65,0x959170],
    wood:0x857253,spent:[0x9e8d65,0xb5a47b,0xc7ba90],flower:[0xb67d9c,0xc88fa9],
  },
  sage:{leaf:[0x648247,0x77915a,0x8b9f67],wood:0x82633f,spent:0xab8e52},
  reed:{leaf:[0x3f5a30,0x4b6736,0x57733c,0x688046],cane:[0x687848,0x7b8650,0x8f8a5a],plume:0xa8946c},
  myrtle:{leaf:[0x42541e,0x556522,0x65792c,0x738335,0x80923e]},
  fig:{
    fruit:0x623f58,unripe:0x97a453,bark:0x968a76,shoot:0x8d9250,
    // Mixed late fruit. Green skin can persist at maturity.
    skins:[0x482c3f,0x583352,0x442735,0x6a4153,0x51374c,0x75525b,0x878a39,0x73823c],
    wax:0x836985,neck:0xafb14c,eye:0x44222b,stem:0xb59550,
    leaf:[0x456333,0x537437,0x66853a,0x829844,0x9ba74e],
    outline:[[0,0],[-.19,-.07],[-.39,.03],[-.42,.19],[-.28,.27],[-.55,.38],[-.56,.54],[-.45,.66],[-.18,.53],[-.19,.83],[-.09,.96],[0,1],[.15,.91],[.2,.76],[.16,.51],[.44,.69],[.55,.6],[.54,.4],[.27,.26],[.43,.16],[.39,.04],[.18,-.08]],
  },
  pomegranate:{
    leaf:[0x375b27,0x48732e,0x548334,0x679340,0x81a64b],flower:0xd0421c,
    throat:0xfad079,wood:0x725541,shoot:0x8e673d,unripe:[0xc3aa3a,0xc06a32,0x96a73e,0xd47432],
    envelope:[[2.23477,1.05870],[2.32581,1.00391],[2.18087,1.03904],[2.27063,.97845]],
    rind:[0x912522,0x952117,0xba4222,0x931724],flush:0xefaf53,crown:0x7f3719,basket:0xb64a30,
    // Early fruit with a warm cheek over a yellow or green shoulder.
    harvest:[0xb24120,0x8d2621,0xbb5022,0xac5427,0x9d2b1e],calyx:0xb0672b,
  },
  // Ripe, in kitchens. The fruit on the tree is still green at this season.
  quince:{fruit:[0xc9a63a,0xd2b24a,0xb99a36]},
  // Standing dead grass, and the green that survives in shade or near water.
  grass:{
    dry:[0xc8ac67,0xb9a25a,0xb7a879],dryRoot:0x786038,
    green:[0x769944,0x86ae44,0xadc359],greenRoot:0x405c2b,
    mixed:[0x93924a,0xa4a158,0xbfa561,0x788145,0x989650,0xd3b67b],
  },
  // Flat study tints for split straw and the two-tone market wicker shader.
  packing:{straw:0xb49f66,wicker:0xad864c,cord:0x8f7043},
  verge:{
    straw:[0xbda860,0xb2a65a,0xaaa358,0x9fa257],
    shelter:[0x65883e,0x729348,0x879d4e,0x999f56],
    tended:[0x6d9a41,0x729347,0x91ae52,0x7a9835],
  },
  // Kitchen garden colour is conjectural, in particular the red midribs.
  cabbage:{leaf:[0x50775a,0x5f895c,0x73a150,0x99b757],rib:0x95af72},
  salad:{leaf:[0x699534,0x759f3c,0x578647],rib:0x91b550,flush:0xa1593e},
  leek:{leaf:[0x477962,0x50886b,0x63936a],shaft:0xc6ce8b},
  gourd:{leaf:[0x506e2a,0x5d8934,0x6e973c],stem:0x779144,fruit:0xb9c66c,
    outline:[[0,0],[-.34,-.08],[-.53,.13],[-.49,.32],[-.57,.51],[-.37,.69],[-.22,.74],[0,1],[.25,.76],[.49,.65],[.55,.42],[.46,.3],[.51,.14],[.32,-.06]]},
  onion:{skin:[0xa86a3c,0x9a4a3a,0xc08a52],leaf:[0x5f8a5a,0x73995f,0x8aa765],dry:0xbfa765},
  garlic:{skin:[0xe4dac4,0xdccdb8,0xe9e2d2],dry:0xc3b083},
  // Bay, sage, oregano and thyme hung up by the stalks, from the greenest to the driest.
  'drying-herbs':{leaf:[0x4c6034,0x5f6a45,0x66703f,0x76784a,0x8a7f55],dry:0x9a915c,stem:0x7d6b41},
  lettuce:{leaf:[0x5c8a33,0x79a540,0xa1c25a],rib:0xc3d391},
  beet:{leaf:[0x3b6a2c,0x4a7d33,0x5d8f3e],red:0x8e2440,pale:0xcfd6a0},
  // The bean of comedy, as a cowpea.
  phaselos:{leaf:[0x47742f,0x568537,0x6d9843],stem:0x6f8544,pod:0x7f9d4a,dry:0xb39f63,flower:0xd9bfd8},
  pulses:{straw:[0xb79c5f,0xa58b52,0x8f7947],pod:0xc9ad70},
  'pot-herbs':{leaf:[0x6d9552,0x82a75e],stem:0x93a05a,seed:0xa98a4c},
  mints:{leaf:[0x3f7a3b,0x528c45,0x66a052],stem:0x6d7f45,flower:0xb79fc4},
  cucumber:{leaf:[0x547c33,0x64903c,0x7ba04a],stem:0x7d9348,fruit:[0x86a352,0x9fb665]},
  barley:{ripe:[0xc4aa71,0xc59e62,0xb8a567,0xb5a46e],wild:[0x98924a,0x909456,0x6f8346]},
  // Cut or growing, on a wall, in a jar or in a garland.
  // Reused doorway pots. Heights are the tops of the fifteen existing
  // plantings measured from the foot of each jar, in metres. D20 allows
  // a few late flowers. Their frequency and all pigments are conjectural.
  'door-pots':{
    soil:[0x4e3929,0x79583e],
    tops:[[.53604102,.57044852,.49294236],[.56191677,.63114363,.57782620],
      [.63460857,.56043178,.50588673],[.53846020,.54106653,.64163721],[.54123086,.52329665,.53523093]],
  },
  // Sea squill in flower and fennel gone to straw (waste-ground.js).
  squill:{flower:[0xf1ece2,0xe6dfd6,0xeee4dc],stem:0x8b7a58,bud:0xb9a88c,bulb:0x8a5a3e},
  fennel:{stem:[0xb79a5c,0xa58a50,0xc4a96c],ray:0x9c8148,seed:0x7e653a,leaf:[0x9a8b4e,0x8c8a50]},
  cyclamen:{flower:[0xd98bb0,0xe3a6c2,0xcf7aa4],throat:0x8c2f5c,stem:0x7d4a45,leaf:[0x4c6b45,0x5d7a50]},
  chicory:{stem:0x7c8a52,flower:0x7f9be0,bud:0x64784a,leaf:[0x5f7c3e,0x74883f]},
  'plane-litter':{leaf:[0x9b7440,0x84602f,0xb08a4c,0x6f5230,0xa8934e]},
  basil:{leaf:[0x3e732e,0x629236,0x7aa840,0x92b553],stem:0x789044,flower:[0xeee7d3,0xf2dcdc],calyx:0xa2a653},
  // Only the stock half of the violet and stock register entry.
  violet:{leaf:[0x587749,0x708958,0x8ea274],stem:0x748956,flower:[0xb279cc,0x9055a8,0xd1a2e0],pod:0xada262},
  rose:{
    // Retained canopy heights by lane span, detailed then distant.
    roofTop:{2.6:[3.50501513,3.52886009],
      3:[3.5626452,3.56100988],
      3.4:[3.51094103,3.48754835],
      3.6:[3.54130149,3.4998672]},
    wallTop:[2.718520,3.298335,2.701214,3.324508,2.702477],
    leaf:[0x426531,0x547a38],flower:[0xe2a5b5,0xd98ba3,0xe6d5d2],cut:[0xac5548,0xcd776b,0xbd5957,0xe6ad93],
    stem:0x705b37,eye:0xf1b44b,hip:[0x9c9539,0xc77035,0xc64e30],
  },
  pea:{
    // Retained canopy heights by lane span, detailed then distant.
    roofTop:{2.6:[3.52992249,3.5606544],
      3:[3.51826191,3.48843217],
      3.4:[3.54283524,3.5241158],
      3.6:[3.52853012,3.53482533]},
    wallTop:[2.686551,3.328094,2.622540,3.301276,2.695829],
    leaf:[0x3e633e,0x52764a,0x6e9359,0x819953],young:0x97b959,stem:0x77824b,shoot:0x789846,
    flower:[0xb42470,0xcc3386,0xdd659d,0xe67bab],keel:0xf4b5cf,pod:0x9c9354,
  },
  bindweed:{
    wallTop:[2.722645,3.305602,2.706762,3.332534,2.699531],
    leaf:[0x4e753a,0x638441,0x75964e,0x88a45a],stem:0x7c7848,shoot:0x87994f,
    arrow:[[0,0],[-.33,-.26],[-.29,.09],[-.36,.28],[-.23,.66],[0,1],[.21,.66],[.34,.27],[.27,.09],[.33,-.26]],
    flower:[0xef91bd,0xf4e1d9,0xf0b5c7,0xe6a3b9],fold:0xfff1e6,eye:0xd5be4b,pod:0xcfb987,
  },
  oleander:{
    leaf:[0x315934,0x416736,0x506e38,0x5f803f,0x729444],wood:0x786047,shoot:0x64803c,throat:0xf2c764,
    flower:[[0xd45991,0xe87baa,0xc33470],[0xe6e3da,0xf2e8d7,0xe6bcbc]],
    // Measured height above soil and radius in metres for the four
    // existing plant seeds in public-places. These are model dimensions.
    envelope:[[2.73500,1.06544],[2.59193,1.05584],[2.56953,1.09811],[2.72701,1.09317]],
  },
};

const channel=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4;
// Linear red, green, blue, for models that write vertex colours directly.
export const linear=hex=>[channel(hex>>16),channel(hex>>8&255),channel(hex&255)];
// Middle of a leaf range, for one flat material colour.
export const middle=list=>list[list.length>>1];
