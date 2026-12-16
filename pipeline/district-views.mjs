// Locations that need the surrounding town and terrain in their view.
// IDs are shared with the walk and the historic game capture catalogue.
export const districtViews={
  parthenon:{approach:'West approach',paving:'Court paving',v010:'East front',v011:'West front',v014:'Looking through the colonnade'},
  garlands:{flowers:'Wreaths at the stall',thaleia:'The garland table',trader:'Market shade',v027:'Behind the counter',v029:'Pottery and shade',v030:'Southwestern stalls'},
  procession:{agora:'Panathenaic Way',v021:'Northern entrance',v022:'Crossing the Agora'},
  stoas:{poikile:'Painted Stoa',v024:'Stoa of Zeus',v025:'Royal Stoa',v031:'Altar of the Twelve Gods',hearth:'Inside the altar enclosure'},
  melite:{v062:'Street of the marble workers',v080:'Outside the Poros Building',v099:'Workshop table'},
  kollytos:{v065:'Koile road',v066:'Road to the gate'},
  kydathenaion:{v067:'Kydathenaion',v069:'House stairs',v070:'Street bend'},
  pnyx:{pnyx:'Assembly hill',v071:'The audience slope',bema:'The speaking platform',bench:'Officials’ benches'},
  walls:{v041:'Outside the circuit',v042:'Inside the circuit'},
  dipylon:{v045:'Gate approach',v046:'From the city',outlet:'Water at the inner gate'},
  kerameikos:{v049:'The tomb road',v051:'Beyond the city',v058:'Kiln yard'},
  academy:{v052:'The Academy road',v094:'Crossing the Eridanos',crossing:'From the timber crossing'},
  olympieion:{v081:'The unfinished precinct',v082:'Across the platform',drums:'Unfinished drums'},
  ilissos:{ilissos:'Ilissos valley',v083:'River approach',v084:'The crossing',v087:'The Ionic porch'},
  lyceum:{v089:'The city gate',v090:'Eastern road'},
  roads:{v091:'Mouseion Hill',v092:'Between the Long Walls',v093:'Itonian Gate'},
};

// The on-screen shaders and alpha cards cannot be used in Cycles. Only
// select solids. Exact near-field foliage comes from streetVegetation.
export function districtFinish(mesh){
  const key=mesh.material?.name||'',name=key+' '+mesh.name;
  if(mesh.name==='agora-myrtle-wreaths-and-flowers'&&mesh.geometry?.attributes?.color)return 'pigment';
  if(mesh.name==='eridanos-road-decks')return 'cedar';
  if(mesh.name==='agora-v4-market-straw-chaff')return 'hempRope';
  if(mesh.name==='agora-v4-clay-sherds')return 'terracottaPot';
  if(mesh.name==='agora-v4-spilled-produce'&&mesh.geometry?.attributes?.color)return 'pigment';
  if(/eleusinian/i.test(key))return 'eleusinian';
  if(mesh.name?.startsWith('dipylon-spring-')){
    const spring={stone:'palePoros',outlet:'smoothTerracotta',channel:'hearthPoros',flow:'wellWater',runoff:'wellWater'};
    const finish=spring[mesh.name.slice('dipylon-spring-'.length)];
    if(finish)return finish;
  }
  if(mesh.name?.startsWith('Melite:')){
    const materials={foundation:'limestone',timber:'cedar',iron:'wroughtIron',
      pottery:'terracottaPot',marble:'marbleTrim',straw:'hempRope'};
    const finish=materials[mesh.name.split(':')[1]];
    if(finish)return finish;
  }
  if(mesh.name==='Parthenon:east-Athena')return mesh.geometry?.attributes.finish?'cultFigure':'gold';
  if(mesh.name==='Parthenon:wick')return 'lampFlame';
  if(/^Parthenon:(tiles|roof|interior)$|^parthenon-ped:/.test(mesh.name))return 'marbleTrim';
  if(/smoke|flame|dust-mote|splash|billboard|grass-card|grass-cards|birds|lens|embers|contact-ao-shadows|shadow-card|caustic|wildflower-cards|grape-leaf|maquis-cards|incense|lavender-cards/i.test(name))return;
  if(mesh.material?.transparent&&mesh.material.opacity<.35)return;
  if(/themistoclean-wall-socle|themistoclean-gate-ashlar/.test(key))return 'palePoros';
  if(/themistoclean-wall-mudbrick/.test(key))return 'MudbrickWall';
  if(/Pnyx:(clay|jug|pottery)/i.test(name))return 'terracottaPot';
  if(/Pnyx:earth/i.test(name))return 'earth';
  if(/karst-scan|acropolis-cliff|scree/.test(name))return 'limestone';
  if(/refugee-weathered-canvas/.test(key))return 'linenSack';
  if(/v6-sanctuary-dionysus-multi-zone-plaza/.test(key))return 'beatenEarthTavern';
  if(/water|basin-water|calm-trough|fountain-jet|river-stream/i.test(name))return 'wellWater';
  if(/canop|linen|sack|burlap|sunsail/i.test(name))return 'linenSack';
  if(/textile|cloth|rug|tapestry|ribbon/i.test(name))return 'madderCloth';
  if(/vine|cedar|timber|wood|carpentry|beam|rafter|shutter|cask/i.test(name))return 'cedar';
  if(/wicker|rope|thatch/i.test(name))return 'hempRope';
  if(/altar-ash|charcoal/i.test(name))return 'charredWood';
  if(/bronze|patina/i.test(name))return 'bronze';
  if(/gold|gild|gilt/i.test(name))return 'gold';
  if(/iron/i.test(name))return 'wroughtIron';
  if(/figure-pottery|black-gloss/.test(name))return 'atticBlackGloss';
  if(/pithoi|amphora|vases|pottery|kiln-brick/i.test(name))return 'terracottaPot';
  if(/terracotta|roof|tile|antefix/i.test(name))return 'terracottaRoof';
  if(/grass|leaf|leaves|ivy|hedera|fo[lI]iage|reed/i.test(name))return 'oliveGreen';
  if(/plaster|limewash|mudbrick/i.test(name))return 'limewash';
  if(/dado|madder|cinnabar/i.test(name))return 'dadoRed';
  if(/poly:|blue/i.test(name))return 'egyptianBlue';
  if(/slab|stair|flagstone|kerb|paving|gutter/i.test(name))return 'flagstone';
  if(/pentelic|marble|parian/i.test(key))return 'marbleTrim';
  if(/poros|ashlar/i.test(name))return 'palePoros';
  if(/earth|dust|ground|street|dirt/i.test(name))return 'earth';
  return 'limestone';
}

export const monumentViews={
  theatre:{stage:'From the orchestra',backstage:'Backstage',rig:'Stage rigging',audience:'Audience seating'},
  odeion:{facade:'South facade',porch:'South porch',tiles:'Edge of the roof',door:'Main doors'},
  council:{lobby:'Old council house',portico:'South Stoa I',room:'Dining room V',terrace:'Approach to the terrace'},
  hephaistos:{east:'Eastern steps',porch:'East porch',hall:'Cult chamber'},
  peripatos:{porch:'Ionic portico',room:'Room II',court:'Draw basin'},
  propylaea:{approach:'Western ramp',aisle:'Ionic aisle',north:'Northern hall',
    'nike-west':'Bastion of Athena Nike','nike-north':'Parapet at the approach'},
  erechtheion:{maidens:'Porch of the Maidens',grille:'Western grille',tree:'Sacred olive',north:'North columns',grate:'North pavement opening',light:'Open coffer',gables:'Gable fields and marble cornices'},
};

// Angles in the same local coordinate system as the builders. Heights are
// relative to the local site's actual floor transform, including its tilt.
export const districtDetails={
  pnyx:{site:'Pnyx',lenses:[
    ['bema',[-2,.2,12.2],[0,-1,18],47,14.8],
    ['bench',[5.9,-.12,17.02],[3.35,-.97,19.52],43,15.2],
  ]},
  olympieion:{site:'UnfinishedOlympieion406BCE',lenses:[
    ['drums',[-3.1,2.02,-48.35],[-6.4,1.08,-43.4],47,15.3],
  ]},
};
