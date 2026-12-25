// Downstream centre lines, not excavated bank polygons. Coordinates are
// metres east and south of the Parthenon. See docs/ATTIC_WATERS.md.
import {wgs84ToENU} from './enu.js';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {ATTIC_RIVER_MOUTHS} from './attic-coast.js';

const cite=(title,url)=>({title,url});
const strabo=cite('Strabo, Geography 9.1.24','https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/9A*.html#24');
const plato=cite('Plato, Phaedrus 229a–230c','https://topostext.org/work/94#229a');
const coast=cite('Goiran et al. 2011, Piraeus, the ancient island of Athens, fig. 5D','https://doi.org/10.1130/G31818.1');
const survey=cite('Copernicus DEM GLO-30, modern terrain prior','https://doi.org/10.5270/ESA-c5d3d65');
const bridge=cite('Ephorate of Antiquities of West Attica, Ancient bridge and riverbed at Eleonas',
  'https://www.efada.gr/en-us/Archaeological-Sites-Monuments/Eleusis/Archaeological-Site-of-Eleusis/ancient-bridge-over-the-kifissos-river-part-of-ancient-iera-odos-eleonas-metro-station-municipality-of-egaleo');
const eleonas=cite('ToposText, Eleonas excavation','https://topostext.org/place/380237XEle');
const eridanos=cite('Shear 1997, The Athenian Agora, Excavations of 1989–1993, pp. 514–518',
  'https://www.ascsa.edu.gr/uploads/media/hesperia/148466.pdf#page=21');
const hydria=cite('Hydria, Eridanos riverbed exposures',
  'https://hydriaproject.info/en/case-studies/the-river-eridanos-of-ancient-athens/present-status');
const confluence=cite('Hydria, The river Eridanos of ancient Athens',
  'https://hydriaproject.info/en/case-studies/the-river-eridanos-of-ancient-athens/waterworks');
const ilissos=cite('Hydria, Tracking the Ilissos river in Athens',
  'https://hydriaproject.info/en/case-studies/tracking-ilissos-river-in-athens/waterworks');
const northern=cite('Religious Greece, Papagou landmark',
  'https://www.religiousgreece.gr/el/axiotheata/iera-moni-agioy-ioannoy-theologoy-papagoy');
const southern=cite('Religious Greece, Kaisariani spring and valley',
  'https://www.religiousgreece.gr/en/attractions/monastery-issodion-theotokou-kaisarianis-monastery-kaisariani');
const springs=cite('Water supply of Athens in antiquity, fig. 16.6',
  'https://kh.aquaenergyexpo.com/wp-content/uploads/2023/01/Evolution-of-Water-Supply-Throughout-the-Millennia.pdf#page=439');
const kallirrhoe=cite('Hellenic Parliament, Strolling through the Athens of Travelers, p. 321',
  'https://www.hellenicparliament.gr/UserFiles/8c3e9046-78fb-48f4-bd82-bbba28ca1ef5/Strolling_Through_the_Athens_of_Travelers_1.pdf#page=321');

function local(lat,lon){
  const [x,,z]=wgs84ToENU(lat,lon);
  return [Math.round(x),Math.round(z)];
}
const point=(id,name,[x,z],certainty,evidence,...sources)=>({id,name,x,z,certainty,evidence,sources});
const kephisosBridge=local(37.98790,23.69400);
const papagou=local(37.985637,23.801936);
const kaisariani=local(37.960924,23.797932);
const {ilissos:ili,eridanos:eri}=ANCIENT_STREAMS;
const foothill=[1280,-990],tavros=[-2780,2070],fork=[1850,-375];

export const ATTIC_SPRINGS=[
  point('klepsydra','Klepsydra',[-165.4,-61.5],'high',
    'Draw basin of the spring house built about 460 BCE below the Propylaia. Placed by fitting the excavator’s site plan (fig. 36) to six known points, which agree within about four metres.',
    cite('Parsons 1943, Klepsydra and the Paved Court of the Pythion',
      'https://www.ascsa.edu.gr/uploads/media/hesperia/146770.pdf'),
    cite('ToposText, Klepsydra','https://topostext.org/place/380237WKle')),
  point('asklepieion-spring','Asklepieion spring',[-30.54,72.33],'medium',
    'South-slope water source. The marker follows the basin in the reconstructed sanctuary. The basin shape is conjectural.',
    springs,cite('ToposText, Asklepieion precinct','https://topostext.org/place/380237SAsk')),
  point('kallirrhoe','Kallirrhoe',local(37.967249,23.732812),'medium',
    'Ilissos bank near the surviving Agia Fotini reach. The church coordinates locate the area opposite the spring. This marker does not locate all nine spouts.',
    kallirrhoe,ilissos,cite('Religious Greece, surviving Ilissos bank','https://religiousgreece.gr/en/attractions/church-agia-fotini')),
  point('lykabettos-water','Lykabettos headwaters',foothill,'low',
    'A source zone on the southern slope. Ancient references to a spring near the Lykeion may concern a different tributary.',
    confluence,eridanos,springs),
  point('hymettos-spring','Hymettos spring',kaisariani,'medium',
    'Kaisariani valley source zone. The modern spring is a geographic reference for one feeder. Its ancient fittings are unknown.',
    ilissos,southern),
];

function reach(id,river,name,width,pts,regime,certainty,evidence,sources,core=false){
  return {id,river,name,width,pts,regime,certainty,evidence,sources,core};
}
// The intervening bends are modelling vertices. They follow lows of the
// conditioned DEM within a corridor between geographically fixed points.
const upperKephisos=reach('kephisos-upper','kephisos','Kephisos through the plain',16,[
  [5350,-14880],[4746,-14297],[4541,-14033],[4512,-13887],[4336,-13711],
  [4336,-13594],[4043,-13301],[4014,-13125],[3516,-12686],[3076,-12188],
  [3076,-12100],[2812,-11895],[2256,-11279],[2256,-11162],[2168,-11074],
  [2168,-10986],[1846,-10547],[1787,-10342],[1800,-10000],[1787,-9814],
  [1729,-9756],[1406,-9346],[1348,-9199],[967,-8848],[908,-8203],
  [703,-7998],[703,-7734],[557,-7500],[557,-7412],[205,-7148],[210,-7000],
  [146,-6797],[-791,-5801],[-879,-5420],[-1289,-5010],[-1406,-4805],[-1740,-4500],
  [-1846,-4248],[-1846,-3984],[-2080,-3604],[-2197,-3105],[-2314,-2959],
  [-2314,-2871],[-2461,-2725],[-2461,-2607],[-2607,-2461],[-2637,-2139],kephisosBridge,
],'intermittent','low',
'Northern basin edge to the excavated Eleonas reach. The upstream endpoint clips the model extent and does not represent a source.',[strabo,bridge,eleonas,survey]);
const lowerKephisos=reach('kephisos-lower','kephisos','Kephisos to the Phaleric plain',18,[
  kephisosBridge,[-2930,-1523],[-3076,-1230],[-3076,-762],[-3135,-674],[-3180,-350],
  [-3252,-293],[-3281,0],[-3440,282],[-3510,612],[-3560,1055],[-3560,1310],
  [-3633,1582],[-3779,1846],[-3750,1963],[-3838,2227],[-3779,2285],
  [-3721,2812],[-3604,2959],[-3662,3252],[-3574,3340],ATTIC_RIVER_MOUTHS.kephisos,
],'summer-dry','low',
'The river passed through the Long Walls to the Phaleric Gulf. The precise flood channels and summer extent are uncertain.',[strabo,coast,bridge,survey]);

const upperIlissos=reach('ilissos-upper','ilissos','Ilissos from northern Hymettos',8,[
  papagou,[6328,-1582],[6152,-1523],[5977,-1582],[5742,-1787],[5537,-1875],
  [5156,-1904],[4746,-1992],[4688,-2080],[4180,-2140],[4072,-1992],[3896,-1904],
  [3398,-1289],[2900,-1030],[2725,-908],[2373,-879],fork,[1729,-381],[1553,-264],[1465,-117],ili.pts[0],
],'intermittent','low',
'Northern tributary from the slopes near Papagou. The modern landmark anchors a valley, not an ancient structure.',[ilissos,northern,survey]);
const southernBranch=reach('kaisariani-branch','ilissos','Hymettos tributary',5.4,[
  kaisariani,[6152,1084],[6035,1084],[5801,850],[5713,850],[5508,674],
  [4980,674],[4834,527],[4482,527],[4450,490],[3516,410],[2950,-115],[2490,-117],[2227,-381],fork,
],'intermittent','low',
'The southern headwater descends the Kaisariani valley. The meeting with the northern branch is approximate.',[ilissos,southern,springs,survey]);
const coreIlissos=reach('ilissos-city','ilissos','Ilissos by Agrai',ili.width,ili.pts,'core','medium',
'Plato describes shallow flowing water by Agrai. The city path follows the reconstructed crossings and court of the Olympieion.',[plato,ilissos,kallirrhoe],true);
const lowerIlissos=reach('ilissos-lower','ilissos','Ilissos beyond the southern hills',10,[
  ili.pts.at(-1),[-680,1280],[-716,1430],[-824,1540],[-951,1640],[-1110,1730],
  [-1300,1810],[-1450,1860],[-1730,1900],[-1960,1905],[-2130,1950],
  [-2260,1990],[-2450,2010],tavros,[-2840,2300],[-2783,2490],[-2860,2690],
  [-2900,3047],[-2959,3410],[-3060,3720],ATTIC_RIVER_MOUTHS.ilissos,
],'summer-dry','low',
'Valley from the southern city to the delta. The two lower channels could have joined before entering the Gulf. The plotted outlet marks a possible delta course.',[strabo,coast,ilissos,survey]);

const upperEridanos=reach('eridanos-upper','eridanos','Southern flank of Lykabettos',3.2,[
  foothill,[1235,-948],eri.pts[0],
],'intermittent','low','Possible headwater above the modelled urban course.',[confluence,springs]);
const coreEridanos=reach('eridanos-city','eridanos','Eridanos across the Agora',eri.width,eri.pts,'core','medium',
'Known at scattered exposures and at the Sacred Gate. Excavation north of the Agora indicates covered, widened channels around the late fifth century.',[eridanos,hydria],true);
const lowerEridanos=reach('eridanos-lower','eridanos','Eridanos beyond Kerameikos',5,[
  eri.pts.at(-1),[-1265,-977],[-1380,-915],[-1570,-710],[-1740,-505],[-1860,-214],
  [-1950,40],[-2080,234],[-2256,527],[-2256,674],[-2461,879],[-2490,1084],
  [-2666,1260],[-2695,1465],[-2785,1620],[-2825,1845],tavros,
],'intermittent','low',
'The stream continued west and then south to the Ilissos. The route and confluence outside the excavated cemetery remain conjectural.',[confluence,hydria,survey]);

function river(id,name,width,reaches,controls,branches=[]){
  const pts=reaches.flatMap(({pts},i)=>i?pts.slice(1):pts);
  return {id,name,width,pts,controls,reaches:[...reaches,...branches],branches};
}
const joining=point('tavros-confluence','Possible Eridanos confluence',tavros,'low',
  'Hydria identifies the receiving river. The selected junction in the western plain is a terrain-based hypothesis.',confluence,survey);
export const ATTIC_RIVERS={
  kephisos:river('kephisos','Kephisos',16,[upperKephisos,lowerKephisos],[
    point('eleonas-crossing','Kephisos at the Sacred Way',kephisosBridge,'high',
      'The metro excavation documented a riverbed, road and bridge supports. The coordinates locate the excavation. The re-erected piers were moved.',bridge,eleonas),
    point('kephisos-outlet','Kephisos delta',ATTIC_RIVER_MOUTHS.kephisos,'low',
      'A modelled outlet in the wet alluvial plain. Ancient testimony specifies the gulf.',strabo,coast),
  ]),
  ilissos:river('ilissos','Ilissos',ili.width,[upperIlissos,coreIlissos,lowerIlissos],[
    point('hymettos-north','Northern Hymettos drainage',papagou,'medium',
      'Upper valley near the later monastery of St John the Theologian. The head of the ancient bed is uncertain.',northern,ilissos),
    point('hymettos-fork','Possible headwater junction',fork,'low',
      'The junction is interpolated in the modern Ilisia valley.',springs,ilissos),
    point('agrai-stream','Ilissos near Agrai',local(37.968,23.734),'medium',
      'Ancient accounts describe a crossing to Agrai. The point locates the reach rather than an excavated ford.',
      plato,cite('ToposText, Ilissos','https://topostext.org/place/380237WIli')),
    point('ilissos-outlet','Ilissos delta',ATTIC_RIVER_MOUTHS.ilissos,'low',
      'Possible seasonal channel in a shifting alluvial plain, potentially connected to the Kephisos before the coast.',coast,ilissos,strabo),
  ],[southernBranch]),
  eridanos:river('eridanos','Eridanos',eri.width,[upperEridanos,coreEridanos,lowerEridanos],[
    point('eridanos-monastiraki','Eridanos in the city',[-68,-523],'medium',
      'The urban channel can be traced through exposures near Monastiraki. The visible Roman works postdate this reconstruction.',hydria,eridanos),
    point('eridanos-stoa','Eridanos by the Painted Stoa',[-350,-540],'medium',
      'The excavation identified two channels and later pavement. The 406 phase remains uncertain.',eridanos),
    point('eridanos-gate','Eridanos in Kerameikos',local(37.97840,23.71820),'medium',
      'Gazetteer locator on the cemetery reach, near the Sacred Gate.',eridanos,cite('ToposText, Eridanos','https://topostext.org/place/380237WEri')),
    joining,
  ]),
};
export const ATTIC_WATER_REACHES=Object.values(ATTIC_RIVERS).flatMap(r=>r.reaches);

// Precompute segment lengths and station offsets for the terrain profile.
export function waterSegments(reaches=ATTIC_WATER_REACHES){
  const segments=[];
  for(const reach of reaches){
    let start=0;
    for(let i=1;i<reach.pts.length;i++){
      const [x,z]=reach.pts[i-1],[u,v]=reach.pts[i],dx=u-x,dz=v-z;
      const length=Math.hypot(dx,dz);
      if(length)segments.push({reach,x,z,u,v,dx, dz,length,start});
      start+=length;
    }
  }
  return segments;
}

const segments=waterSegments();
/** Metres from the water's edge of the nearest river; below 0 in its bed. */
export function fromBank(x,z){
  let best=Infinity;
  for(const s of segments){
    const half=s.reach.width/2,r=best+half;
    if(x<Math.min(s.x,s.u)-r||x>Math.max(s.x,s.u)+r||z<Math.min(s.z,s.v)-r||z>Math.max(s.z,s.v)+r)continue;
    const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.length*s.length)));
    best=Math.min(best,Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)-half);
  }
  return best;
}
export function waterDistance(x,z,riverId){
  let best=Infinity;
  for(const s of segments){
    if(riverId&&s.reach.river!==riverId)continue;
    if((x<s.x&&x<s.u&&(Math.min(s.x,s.u)-x)**2>=best)||
       (x>s.x&&x>s.u&&(x-Math.max(s.x,s.u))**2>=best))continue;
    const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.length*s.length)));
    best=Math.min(best,(x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2);
  }
  return Math.sqrt(best);
}
