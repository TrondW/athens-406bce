// Geographic comparison layer for summer 406 BCE. X east, Z south, metres.
// See docs/FORTIFICATION_SURVEY.md. No fit to the scene wall, its perimeter,
// the area of the city, or a target number of gates. This is *not* trench GIS.
import { wgs84ToENU } from './enu.js';

export const fortificationSources = {
  plan: 'https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17',
  phase: 'https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=38',
  companion: 'https://doi.org/10.1017/9781108614054.005',
  binder: 'https://dipylon.org/pdfjs/web/Judith_Binder_Monuments.html.pdf#page=173',
  hills: 'https://athenswesternhills.org/en/ancient-remains/',
};
const {plan,phase,companion,binder,hills}=fortificationSources;
const gazetteer=code=>'https://topostext.org/place/380237'+code;

function locate(lat,lon){
  const [x,,z]=wgs84ToENU(lat,lon);
  return [x,z];
}

// ToposText point locations tied to approximate *readings* on the foldout,
// not the authors' digital survey coordinates. Use a single similarity fit.
// The other five localities are withheld from the transform. At each gate
// use its geographic locality directly. Estimate intermediate bends on plan.
export const fortificationRegistration=[
  // ID                  u    v    lat       lon       TT     used in fit
  ['dipylon',           483, 307, 37.97860,23.71900,'FDip', true],
  ['piraeus',           330, 488, 37.97580,23.71600,'FPir', true],
  ['acharnian',         968, 155, 37.98100,23.72870,'FAch', true],
  ['diochares',        1147, 554, 37.97484,23.73225,'FDic', true],
  ['olympieion',       1199, 873, 37.96990,23.73340,'FHip', true],
  ['south',             792,1046, 37.96725,23.72530,'FSou', true],
  ['sacred',            458, 340, 37.97806,23.71856,'FSac', false],
  ['eriai',             564, 273, 37.97920,23.72070,'FHir', false],
  ['northeast',        1094, 239, 37.97980,23.73110,'FNor', false],
  ['itonian',          1103,1016, 37.96760,23.73143,'FIto', false],
  ['phaleric',          974,1083, 37.96663,23.72880,'FHal', false],
].map(([id,u,v,lat,lon,code,fit])=>({
  id,u,v,lat,lon,url:gazetteer(code),fit,point:locate(lat,lon)
}));

function calibrate(controls){
  const fit=controls.filter(c=>c.fit);
  const mean=f=>fit.reduce((sum,c)=>sum+f(c),0)/fit.length;
  const u0=mean(c=>c.u),v0=mean(c=>c.v),x0=mean(c=>c.point[0]),z0=mean(c=>c.point[1]);
  let dot=0,cross=0,ss=0;
  for(const c of fit){
    const u=c.u-u0,v=c.v-v0,x=c.point[0]-x0,z=c.point[1]-z0;
    dot+=u*x+v*z;
    cross+=u*z-v*x;
    ss+=u*u+v*v;
  }
  const a=dot/ss,b=cross/ss;
  const project=(u,v)=>[x0+a*(u-u0)-b*(v-v0),z0+b*(u-u0)+a*(v-v0)];
  const checks=controls.map(({id,u,v,fit,point})=>{
    const [x,z]=project(u,v);
    return {id,fit,dx:x-point[0],dz:z-point[1],error:Math.hypot(x-point[0],z-point[1])};
  });
  return {a,b,u0,v0,x0,z0,project,checks};
}
export const fortificationFit=calibrate(fortificationRegistration);
const {project}=fortificationFit;

// Uncertainty is a working search radius in metres, not a probability or
// a maximum error. Confidence refers to a gate/corridor here in 406,
// independently of the certainty of the name or of a particular jamb.
// Width is a provisional road cut for comparison geometry, never a find.
const ordered=[];
function gate(id,name,width,major,type,confidence,uncertainty,period,locator,note,custom){
  const c=custom??fortificationRegistration.find(c=>c.id===id);
  ordered.push({...c,id,name,width,major,type,confidence,uncertainty,period,locator,note,
    kind:'gate',widthBasis:'model clearance',sources:[c.url,plan,companion,...(custom?[binder,hills]:[])]});
}
function bend(u,v,id,name,locator,uncertainty,kind='course'){
  ordered.push({id,u,v,point:project(u,v),name,url:plan,sources:[plan,phase],locator,
    kind,confidence:uncertainty>=50?'low':'medium',uncertainty});
}
const west=(u,v,id,name,uncertainty=120)=>{
  bend(u,v,id,name,'Theocharaki fig. 1 after Travlos, pp. 77, 88. Binder Wal29–31',uncertainty,'conjecture');
  ordered.at(-1).sources.push(binder,hills);
};

// Clockwise from the outer Kerameikos. Th numbers are plot references,
// not dates. Details of route and preserved phases vary within each plot.
gate('dipylon','Thriasian Gate (Dipylon)',12,true,'court with two passages','high',20,
  'Original circuit, rebuilt later','Th1, pp. 106, 108. Companion pp. 59–61',
  'The Academy road continues to the Agora. Allow a courtyard with two passages, four towers and an advanced western outer tower.');
bend(530,286,'th03','Agion Asomaton','Th2–4, figs. 1a, 10',28);
gate('eriai','Leokoriou Gate (Eriai?)',6.5,false,'road gate','medium',30,
  'Earlier arterial road, gate phases uncertain','Th5–6, fig. 1a. Companion p. 60',
  'Dipylou and Leokoriou. Hippades is a competing name. No preserved 406 plan is assumed.');
bend(597,251,'th09','Dipylou','Th8–10, figs. 1a, 10',28);
bend(645,238,'th11','Koumoundourou Square','Th11–14, table 1 and p. 88',40);
bend(699,210,'th15','Sapphous return','Th15–17, pp. 86, 88, fig. 10',35);
bend(734,205,'th18','Theatre Square','Th18–20, table 1',35);
bend(777,172,'th21','Sokratous at Sophokleous','Th21–22, fig. 1',40);
bend(875,151,'th23','Athinas at Sophokleous','Th23–24, table 1',30);
gate('acharnian','Aiolou Gate (Acharnian?)',8.5,true,'road gate','medium',30,
  'Classical route, older entrance inferred','Th25–27, table 1 and p. 107 n. 74',
  'Aiolou at Sophokleous. The Kotzia diagonal approaches from the northwest. Do not date every foundation from reused material.');
bend(1038,198,'th29','Aristeidou','Th28–31, fig. 1',35);
gate('northeast','Dragatsaniou Gate?',5.5,false,'proposed crossing','low',65,
  'Fifth-century function uncertain','Th32–34.1, table 1, pp. 88, 107 n. 74',
  'Approach toward Lycabettus. Remains at Klafthmonos support a curtain. Position, gateway interpretation and date remain open.');
bend(1122,284,'th34','Klafthmonos Square','Th34–35, table 1',35);
bend(1124,339,'th37','Christou Lada','Th36–37, fig. 1',45);
bend(1180,392,'th38','Kolokotroni turn','Th38–39, pp. 86–87, fig. 6',55,'inferred');
bend(1166,445,'th40','K. Servias at Nikis','Th40–41, moat axis, fig. 6',45,'inferred');
bend(1152,506,'th42','Voulis and Petraki','Th42–43, table 1',35);
gate('diochares','Mitropoleos Gate (Diochares?)',8,true,'road gate','medium',30,
  'Earlier curtain, uncertain date of gate form','Th44, figs. 10–11 and p. 116',
  'Mitropoleos 15–17. The name and Lyceum destination are working identifications. The 406 course is distinct from the late extension to Syntagma.');
bend(1144,624,'th48','Nikis Street','Th45–49, table 1',40);
bend(1149,672,'th50','Navarchou Nikodimou junction','Th50, fig. 7',30);
bend(1169,728,'th52','Lamachou turn','Th51–52, road and moat, fig. 7',45,'inferred');
bend(1186,786,'th54','Amalias','Th53–55, fig. 1',40);
gate('olympieion','Olympieion Gate',7,false,'possible court','medium',35,
  'Early gate likely, plan less secure','Th56, p. 108, fig. 10. Companion p. 60',
  'West of the later propylon. Hippades and Aigeus are proposals. The Roman precinct is not the limit of the Classical sanctuary.');
// Sparse evidence south of Th56. Keep the two possible eastern exits
// separate, and do not put a second gate on a Roman point.
// The chord to the next turn intersects the Archaic temple. This local
// detour clears that footprint and is not a newly identified wall segment.
bend(1236,882,'olympieion-clearance','North of the unfinished temple','Th56–57 gap, p. 88. Modelled return outside temple footprint',95,'conjecture');
bend(1241,945,'olympieion-bend','Eastern return by the sanctuary','Th56–57, figs. 1, 10, p. 88',95,'conjecture');
bend(1191,1004,'olympieion-south','South of the sanctuary','Th56–57, figs. 1, 10, p. 88',95,'conjecture');
bend(1126,995,'th57','Athanasiou Diakou','Th57, fig. 1',45);
gate('itonian','Iosif ton Rogon Gate (Itonian?)',6,false,'proposed crossing','low',45,
  'Classical corridor, gate and date debated','Th58–59, table 1, fig. 26, pp. 116–118',
  'Alternative identifications include the road to the baths of Isthmonikos. Keep separate from the coastal road at Phalirou.');
bend(1068,1033,'th64','Vourvachi and Syngrou','Th60–69, figs. 1b, 10, p. 104 n. 63',35);
bend(1020,1060,'th71','Syngrou and Donta','Th70–74, figs. 1, 10',35);
gate('phaleric','Phalirou Gate (Halade?)',8,true,'proposed crossing','medium',45,
  'Early arterial approach, entrance inferred','Th75–76, p. 88. Companion p. 60',
  'Phalirou and Donta. Halade is a proposed identification. A route to Phaleron need not be the line of the Phaleric curtain.');
bend(889,1060,'th79','Misaraliotou at Veikou','Th77–80, figs. 1d, 8, p. 104',30);
bend(835,1050,'th85','Parthenonos','Th81–85, figs. 1d, 10',30);
gate('south','Erechtheiou Gate',6,false,'possible court','medium',30,
  'Fifth-century predecessor likely','Th89–90, figs. 3, 14, pp. 107–108. Companion p. 60',
  'Keep the revised southward line to Th92–93. The 406 gateway plan is uncertain. Later fabric and the suggested Mystai name require separate evidence.');
bend(758,1058,'th92','Propylaiou','Th92, fig. 3',30);
bend(721,1076,'th93','Sophroniskou at Drakou','Th93, fig. 3',35);
bend(681,1091,'th94','Mouson at Drakou','Th94–95, figs. 1, 10',35);
bend(612,1110,'muses-east','Lower slope of the Muses','Th95–96, figs. 1, 10',65,'inferred');
bend(564,1114,'phaleric-junction','Phaleric Wall departure','Muses approach, fig. 1. Binder Wal29 and Companion map 4.2',150,'conjecture');
ordered.at(-1).sources.push(binder,companion);
bend(494,1121,'th96','Southwestern foot of the Muses','Th96, figs. 1, 10, p. 104 n. 63',60);
west(445,1104,'muses-west','West of the Muses');
west(447,1083,'muses-return','Return above the southwestern pass');
gate('melitides','Southwest pass (Melitides?)',5.5,false,'proposed crossing','low',150,
  'Early pass, precise outlet unknown','Binder Wal29. Companion p. 60',
  'Upper pass near Miniak and Arakynthou, possibly leading toward Phaleron. Distinct from the Koile road and from the later cross-wall gate.',
  {lat:37.9665,lon:23.7158,url:gazetteer('FMlG'),point:locate(37.9665,23.7158)});
west(252,1054,'south-junction','Middle (South) Long Wall departure',135);
west(202,1037,'koile-return','Lower pass approach');
gate('koile','West Gate (Koile road)',7,false,'proposed crossing','low',140,
  'Road pre-dates wall, outlet conjectured','Binder Wal30 and II no. 585. Companion p. 60',
  'Koile enters the protected route to Piraeus between the two curtains. The ridge gate on the later diateichisma lies further east.',
  {u:179,v:999,url:binder,point:project(179,999)});
west(116,978,'petralona-west','Western projection at Petralona');
west(142,937,'petralona-return','Petralona west return');
west(136,867,'petralona-slope','Western foot of the hills');
west(163,804,'petralona-rise','Below the Pnyx');
west(137,788,'petralona-shoulder','Western shoulder');
west(203,689,'nymphs-west','Western skirt of the Nymphs');
west(260,598,'north-junction','North Long Wall departure',140);
bend(307,561,'th98','Erysichthonos and Nileos','Th98–100, fig. 1c',50,'inferred');
bend(323,524,'th104','Erysichthonos','Th103–107, figs. 1c, 10, 12',30);
gate('piraeus','Peiraic Gate',10,true,'possible court','medium',30,
  'Fifth-century predecessor possible','Th108, pp. 106–107, fig. 13. Companion p. 60',
  'Irakleidon and Erysichthonos, north of the Long Walls. The excavator favoured a fourth-century court. Earlier foundations remain debated.');
bend(340,452,'th111','Poulopoulou','Th109–113, figs. 1c, 10',30);
bend(365,417,'th114','Erysichthonos north','Th114–115, figs. 1, 9',35);
bend(424,373,'kerameikos-west','Kerameikos western curtain','Th1, fig. 1, section 1a–b',30);
gate('sacred','Sacred Gate',9,true,'court with water passage','high',20,
  'Original circuit, repaired in fifth century','Th1, pp. 106, 108–112',
  'Road to Eleusis and distinct Eridanos outlet. Road gap excludes the stream. Two phases precede the later rebuilds.');

export const fortificationControls=ordered.map((c,idx)=>({...c,idx}));
export const fortificationRing=fortificationControls.map(c=>c.point);
export const fortificationGates=fortificationControls.filter(c=>c.kind==='gate');
export const longWallJunctions=Object.fromEntries(['north','south','phaleric'].map(id=>
  [id,fortificationControls.find(c=>c.id===id+'-junction').point]));

// Alternatives are excluded from the proposed passable network. Distinguish
// possible additional exits from clear anachronisms and a competing wall.
export const fortificationAlternates=[
  {id:'diomeian',name:'Diomeian? (Gate X)',lat:37.96847,lon:23.73369,
    point:locate(37.96847,23.73369),url:gazetteer('FDio'),confidence:'low',uncertainty:100,
    period:'Conflicting attributions, including Late Roman',locator:'ToposText FDio, title and Binder note. Theocharaki p. 88',
    note:'A name may be ancient without identifying its doorway. No second opening southeast of Zeus is drawn here.'},
  {id:'ridge',name:'Gate XIV on the cross-wall',lat:37.9699,lon:23.7202,
    point:locate(37.9699,23.7202),url:gazetteer('GDiG'),confidence:'high',uncertainty:30,
    period:'Early Hellenistic cross-wall',locator:'Theocharaki p. 84 n. 31',
    note:'An interior route control only in 406.'},
  ...[
    ['koumoundourou','Koumoundourou Square','th11','Th11–14'],
    ['sapphous','Sapphous and Menandrou','th15','Th15–17'],
    ['servias','K. Servias proposal','th40','Th38–40'],
    ['lamachou','Nikis and Lamachou','th52','Th50–52'],
    ['mitsaion','Mitsaion axis','th79','Th77–80'],
    ['demian','Demian? Northwest of Nymphs','th98','Th97–100 and Binder Wal31'],
  ].map(([id,name,near,code])=>({
    id,name,point:fortificationControls.find(c=>c.id===near).point,url:plan,confidence:'low',uncertainty:100,
    period:'Unresolved',locator:code+', pp. 86–88',note:'Search vicinity only. Does not establish an opening in 406.'
  })),
];
