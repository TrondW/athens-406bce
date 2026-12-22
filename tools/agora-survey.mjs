// Refresh the local scene crosswalk after moving a control. Never infer
// a new historical position from the collision-avoidance adjustments.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {similarity,registrationReport} from './map-registration.mjs';
import {MONUMENTS_406BCE as M} from '../src/data/monuments_406bce.js';
import {ANCIENT_ROADS,roadTrace} from '../src/city/athens_master_plan.js';
import {districtStreets} from '../src/city/district-streets.js';
import {northHouses,housePoint} from '../src/city/areopagus-block.js';
import {industrialPlans,industrialPoint as ip} from '../src/city/industrial-houses.js';
import {pipeEnds,quarterPlans,quarterPoint,plotPoints,quarterApproaches as approaches} from '../src/city/agora-layout.js';

const file=new URL('../data/survey/agora.json',import.meta.url);
const catalogue=JSON.parse(readFileSync(new URL('../data/archaeology/agora.json',import.meta.url))).finds;
const article=(number,title,locator,page)=>({title,locator,url:'https://www.ascsa.edu.gr/uploads/media/hesperia/'+number+'.pdf#page='+page});
const maps=[
  article('147938','Shear, Hesperia 53 (1984), Agora excavations 1980–82','Figs. 1–2, excavation plan and restoration circa 400 BCE',2),
  article('148235','Gadbery, Hesperia 61 (1992), Sanctuary of the Twelve Gods','Fig. 1, end of the fifth century BCE',2)
];
const terrace=article('147527','Shear, Hesperia 40 (1971), excavations of 1970','p. 266, location of the overlying house in relation to the Panathenaic Way',26);
const western=article('147527','Shear, Hesperia 40 (1971), excavations of 1970','pp. 265–266, pl. 52a D. Earliest levels under the Augustan colonnade',25);
const eastMap=article('147506','Shear, Hesperia 44 (1975), excavations of 1973–74','Figs. 1, 4–5. Stoa east of the square and Classical shops below it',2);
const north='src/city/areopagus-block.js',industrial='src/city/industrial-houses.js';
const quarter='src/city/agora-quarters.js',street='src/city/district-streets.js',monument='src/world/athens_monuments.js';
const site=id=>quarterPlans.find(p=>p.id==='agora-'+id);
const local=(id,x,z)=>quarterPoint(site(id),x,z);
const rect=([x,z,u,v],fn)=>[[x,z],[u,z],[u,v],[x,v]].map(p=>fn(...p));
const point=p=>[p];
const shape=g=>g.length===1?'point':g.length===2?'line':'polygon';
const road=id=>roadTrace([...districtStreets,...ANCIENT_ROADS].find(r=>r.id===id));
const [early,later]=registrationReport();
const project=({a,b,tx,tz},x,z)=>[a*x-b*z+tx,b*x+a*z+tz];
const circa=(x,z)=>project(early.transform,x,z);
const monumentBounds=id=>{
  const {enu:origin,bearingDeg,W,L}=M[id];
  return rect([-W/2,-L/2,W/2,L/2],(u,v)=>quarterPoint({origin,rotY:-bearingDeg*Math.PI/180},u,v));
};
const rounded=p=>p.map(x=>+x.toFixed(2));

// Two independent readings of the complete excavation plan. The Roman
// outlines are registration controls only, never restored fabric.
export function controls(){
  const ids=['hephaisteion','tholos','altar_twelve_gods','royal_stoa','se_fountain_house'];
  return [[maps[0],[[176,462],[304,665],[464,416],[382,305],[720,926]],[177,972]],
    [eastMap,[[97,485],[211,647],[345,438],[270,343],[554,866]],[107,913]]].map(([source,pixels,prison])=>{
    const pairs=ids.map((id,i)=>({id,pixel:pixels[i],target:M[id].enu}));
    const fit=similarity(pairs);
    const residual=({pixel,target})=>Math.hypot(...fit.project(pixel).map((n,i)=>n-target[i]));
    const rms=Math.sqrt(pairs.reduce((s,p)=>s+residual(p)**2,0)/pairs.length);
    return {source,pixels,ids,fit,rms,prisonError:residual({pixel:prison,target:M.state_prison.enu})};
  });
}
export function agoraSurvey(){
  const out=new Map();
  const approachesFile='src/city/agora-layout.js';
  const add=(id,geometry,uncertainty,locate,plan,extra={})=>{
    const data={id:'agora-'+id,precision:'fitted',uncertainty,locate,plan,...extra};
    if(geometry){
      data.geometry=geometry.map(rounded);
      data.shape??=shape(geometry);
    }
    if(out.has(data.id))throw Error('Duplicate '+id);
    out.set(data.id,data);
  };
  const hold=(id,pt,metres,locate,plan,date,decision='unresolved',sources=[])=>add(id,pt&&[pt],metres,locate,plan,
    {date,decision,precision:'area',...(sources.length?{sources}:{})});
  const route=(id,g,m,l,p,file,sources=maps)=>add(id,g,m,l,p,{shape:'line',sources,...(file?{buildFile:file}:{})});
  const bay=(id,m,l,p,sources=maps,extra={})=>add(id,plotPoints(site(id)),m,l,p,{sources,buildFile:quarter,...extra});
  const base='Thompson plates 16–17, rectified to the South Stoa I rear bearing. The stoa is a held-out check on both Agora plans.';
  add('north-block',rect([0,0,22,23],housePoint),12,base,'The built units cover 22 × 23 m. Keep the less certain southern strip outside the four roofs.',{sources:maps,buildFile:north});
  const notes={
    nw:'West entry and offset court follow the published restoration. Modern cuts compromised the northern rooms.',
    ne:'The lobby screens the eastern entrance. Keep one western porch support and no continuous colonnade.',
    sw:'Retain the unsplit enclosure. Five jar beds, grills and loomweights are separate contexts, with no permanent loom inferred.',
    se:'Retain the eastern entrance above the lane pit. Grouped room depths and missing porch are inferred.',
  };
  for(const p of northHouses)add(p.id.slice(6),rect(p.rect,housePoint),12,base,notes[p.id.slice(-2)],{sources:maps,buildFile:north});
  hold('north-annexes',housePoint(11,26),13,'South of the common spine in plate 17.','Keep the stepped rock strip distinct from four counted households.','Neither attachment to an adjacent roof nor independent occupation in 406 is established by the restoration.');
  hold('north-pit-court',housePoint(16.7,5.9),12,'Search in the northeast court. Its centre here represents the search area.','Retain the 0.82 × 1.30 m cavity as a buried context.','A late fifth-century fill may precede or follow summer 406. It cannot date an exposed opening.');
  hold('north-pit-lane',housePoint(23.5,18),12,'East lane immediately south of the southeast entrance.','No hole in the walk surface. Test the 1.10 × 1.70 m cut against the threshold survey.','Exclude an open pit in 406. M 17:7 at Φ 54/ΛΓ dates to ca. 450–425 BCE with no recorded reuse after dumping. This deposit-specific chronology outweighs Thompson’s late-fifth grouping. Exact sealing year, surface and function unknown. Keep the 1.70 m interior separate from the approximate 2 m pit length.','excluded',[
    {title:'Agora Excavations, M 17:7',locator:'Φ 54/ΛΓ, fill chronology and disuse',url:'https://www.agathe.gr/id/agora/deposit/m%2017%3A7'},
    {title:'Agora Excavations, Φ-7',locator:'pp. 1253–54, east slab and Φ 793',url:'https://www.agathe.gr/id/agora/notebookpage/%CE%A6-7-32?size=full'},
    {title:'Agora Excavations, P 25896',locator:'Φ 793, deposit M 17:7',url:'https://www.agathe.gr/id/agora/object/p%2025896'},
    article('148365','M. L. Lawall, Hesperia 69 (2000)','p. 26, no. 8, fig. 3, P 25896',24)
  ]);
  route('east-lane',road('areopagus_east'),13,base,'Three metre passage terminating on South Road. Omit the late corridor through the stoa.',street);
  route('west-lane',road('areopagus_west'),13,base,'Use the transverse descent beside the restored west pair. Continuation to the southern link is inferred.',street);
  route('south-road',road('south_road'),12,'Rear edge of South Stoa I, constrained by the Aiakeion and southeast fountain house.','Treat six metres as an average. Excavated cross sections vary. No raised walk along the entire road.',street);
  const high='Shear 1971 p. 266 places the later house about 50 m west of the rising Way. Register the group there against the modeled ascent. Shear 1973 figs. 4–5 set relative order only.';
  bay('ne-east',32,high,'12.60 × 12.10 m envelope. Keep the northern road free. Four court wings and room openings are hypotheses. Exclude the late extension.',[terrace,...maps]);
  bay('ne-west',32,high,'Three eastern rooms with an off-centre door in the 4.30 × 2.70 m room. Retain the southeast court well. Omit the earliest hearth and late tank.',[terrace,...maps]);
  add('ne-centre',point([-266,-209]),33,high,'Reserve the terrace between east and west houses for separate early lots. The combined mosaic house cannot supply their walls.',{precision:'area',sources:[terrace]});
  hold('ne-west-tank',local('ne-west',7.7,10.5),33,high,'Locate within the southeast room only after the late terrace cutting.','Ceramics date the quarrying broadly to the end of the century. The new tank need not exist in 406.','unresolved',[terrace]);
  hold('ne-alley',[-257,-208],34,high,'Test the earlier gutter about seven metres west of the later alley. Omit the later through route.',"The first fifth-century houses G and J frame a probable north–south alley about 2.20 m wide with a curved western gutter. Compatible as a local trace in 406 BCE. No early road metal, exact use date, endpoints or Upper South Road connection established. Exclude the fourth-century move 7 m east, 2.50 m passage and 0.55 m poros drain. Q20 and Q21 conflict. Retain 34 m uncertainty.",'compatible',[terrace,
    {"title": "Agora Excavations, Section Ω, 1971", "locator": "p. 22 · House J and floor lots Ω 511 and 517", "url": "https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-25"},
    {"title": "Agora Excavations, Section Ω, 1971", "locator": "p. 23 · Two alley phases and gutters", "url": "https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26"},
    {"title": "Agora Excavations, Section Ω, 1971", "locator": "p. 24 · Fifth-century association and fourth-century realignment", "url": "https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27"}
  ]);
  const valley='Young fig. 7 and first-period dimensions. Local axes follow fitted C and D, with the large Poros Building and the Marble Workers bend as external checks. No independent trench grid.';
  bay('industrial-a',28,valley,'Resolve the reported 1.50 m offset to the east jamb. Restore 1.25 m clear opening, 3.90 m east room and low rubble wall on the original line. Depth assumed.');
  bay('industrial-b',26,valley,'Two speculative wings and an open yard represent the retained property. Preserve over 21.50 m beside the old lane. A clearance strip replaces exact sharing with C. Terrain levels differ from the section.');
  for(const p of industrialPlans)add(p.id.slice(6),p.outline.map(q=>ip(...q)),22,valley,
    p.name==='C'?'Irregular five-point envelope, twelve numbered spaces, inner court and separate north shop door. Room 8 and eastern bend are restored.':'Keep the six-space plan with short entry from the square, southern court and separate southeastern outlet.',{buildFile:industrial,sources:maps});
  route('industrial-c-drain',[ip(12.18,7.18),ip(16.32,7.18)],23,valley,'Lower inverted tile run under room 6. A separate high course lies near its north wall. No later street drain or reconstructed outfall.',industrial);
  bay('industrial-e',26,valley,'The 5.50 × 7.80 m enclosure faces the gap north of D. Its single entrance is conjectural. Preserve the common boundary with F.');
  bay('industrial-f',27,valley,'Model one three-sided, plastered trough in a small open enclosure. Its shape is idealized. Omit the later individual vats.');
  bay('industrial-k',26,valley,'Preserve four spaces and northeast well. The east screen and precise partition offsets are restored. Use a 1.50 m opening in the north and no NW to SW connection.');
  add('industrial-k-well',point(local('industrial-k',5.38,1.42)),26,'Northeast space of K, opposite the north part of C. Relative well offset inferred.','Curved ceramic lining symbolizes the shaft at the surface. No assumed water depth or lifting rig.',{buildFile:quarter});
  bay('industrial-l',27,valley,'Retain 7.60 m along the lane and an inferred short return. The far wall and front door are hypotheses. Do not extrapolate the four footings into a balcony.');
  hold('industrial-g',[-501,-243],35,'West of the main street across from the workshop band.','Investigate the surviving 10.10 m foundation line before enclosing a workshop.','Early polygonal blocks may be residual. The working floor belongs to a later installation.');
  hold('industrial-h',[-459,-312],32,'South curb of Piraeus Street west of the crossing.','Maintain the curb and investigate floor scraps beneath later occupation.','Marble dust in a floor close to fourth-century grade is insufficient to put a sculptor here in 406.');
  hold('industrial-j',ip(25,-10),31,'North of K and south of the Poros Building.','The short walls and south door may survive in an annex. Avoid counting an independent dwelling.','Young p. 237 links the pit fill to mid-century construction of the larger building. Independent domestic use likely ended before 406.','excluded');
  hold('industrial-m',ip(25,42),34,'East of the early cutting facing A.','Keep the 7.70 m west frontage as a search constraint. The later tank carries no early shop plan.','Pottery in wall backing can date construction but cannot establish continued use in 406.');
  hold('industrial-no',[-430,-204],38,'Uphill from the little roadside plots, west of Areopagus Street.','Look below the later N and O houses for isolated footings. No complete Classical boundary.','Well closure late in the century is insufficient to phase the reused west wall or count houses.');
  add('poros',monumentBounds('state_prison'),22,'Registry centre, OSM way 145662930. Approximate bearings. The published plan leaves a large residual on this building.','37.56 × 16.50 m control envelope. Follow the separate modeled corridor, tapered yard and poros masonry. Its public purpose is disputed.',{buildFile:monument,sources:maps});
  hold('poros-annex',[-468,-270],24,'Project the Poros Building axis to the northeast annex.','Do not force the four-room restoration or count a separate workshop.','The north wall belongs to fifth-century operations. The working surface could be later than 406.');
  bay('corner-house',27,'Northwest quadrant of the fitted Piraeus crossing. Young pl. 58b fixes street side but no full plot.','Only the east wall has a phase tie. The entire short bay and its opening illustrate one possible closure. Keep the later south extension and stairs absent.');
  route('piraeus',[...road('peiraic_street'),...approaches[7].pts.slice(1)],28,
    'Run from the walking scene gate to the Marble Workers crossing. Continue by lighter wear to the inferred endpoint at (−403, −291.6). The built drain at this crossing dates from the early fourth century.',
    'Keep the approach level at the crossing. Leave a break before South Road. Young pp. 150–151 and 163–164 places the 8.60 m bridge in the early fourth century. No earlier crossing is reconstructed. The inferred access to the Mikion door turns south on the western side of the plot.',
    'src/city/peiraic-street.js');
  const marble=road('street_of_marble_workers');
  route('marble-workers',marble.slice(0,marble.findIndex(p=>p[0]===-555)+1),24,'Between western entry, Poros Building and C/D. End this comparison where the course ascends west.','Narrow under the western approach and retain the southern bend. The model road beyond the comparison segment is conjectural.','src/city/athens_master_plan.js');
  add('industrial-square',rect([8,-19.11,18.23,-11.11],ip),26,valley,'An 8 m gap between E and D reconciles 7.60 and 8.20 m observations. The reserved area is crossed by a worn path with no defined curb.',{sources:maps,buildFile:approachesFile});
  route('industrial-lane',approaches[0].pts,28,valley,'Between C and K/L, narrowing toward A. Stop at the northern door. Wear indicates part of the free width.','src/city/agora-layout.js');
  route('early-cut',[ip(19.3,-20),ip(20.05,2),ip(18.2,17),ip(20.8,39),ip(21.2,45)],32,valley,'Search alignment for the older cutting beside A. No claim that all reaches were cut alike, covered or flowing.',null);
  hold('east-stair-alley',ip(29,17),36,'Opposite the north end of B on the uphill side.','Check the transverse drain and rock-cut steps separately. No fixed surface width.','Earlier than Hellenistic construction is too broad to establish 406.');
  hold('nymphs-alley',[-543,-102],42,'Uphill from the western fork toward the unfinished chamber tomb.','Retain the possible side passage without projecting it to a named destination.','Wear is undated and Roman patching complicates the fifth or fourth-century retaining wall.');
  hold('melite-line',null,65,'No reliable registration between the Nymphs hill and the western flank of Kolonos Agoraios.','Recover the isolated stretch before joining either end.','The Roman through-routing cannot be assigned to the fifth century.');
  const cornerFit='Shear 1969 fig. 1, opposite the sanctuary. Fit the 19.75 m corner line to the modeled road fork. The scene shifts this junction southeast of the published restoration.';
  bay('mikion',28,cornerFit,'Preserve the acute plot and south projection of room 4, 8 m southeast run and 0.55 m socle. Omit the 8–10 subdivisions, conglomerate orthostates and later cisterns.');
  hold('mikion-six',local('mikion',5,-.8),28,cornerFit,'Study the possible independent frontage beside 5 and 7. Do not insert a link through the party wall.','Remodeling postdates material of the 420s. Separation and completion by 406 remain uncertain.');
  hold('mikion-alley',local('mikion',19.75,0),30,cornerFit,'Investigate the passage at the acute northeast angle.','Later drain alignment cannot independently date the lane.');
  add('triangle',[[-397,-281.5],[-388.4,-280.4],[-388.7,-278.02]],24,'Opposite the marble house at the modeled fork. Align two arms with the south frontage.','Open polyline, approximately 8.67 m and 2.40 m. Preserve the northeast corner. Do not close the lost southern apex.',{shape:'line',sources:maps});
  route('sw-entry',marble.slice(0,4),21,'Western approach at the Tholos and Simon sector projected toward the crossing.','Use the earlier cobbled reach and marble-chip renewal. The later arch does not constrain the fifth-century approach.','src/city/athens_master_plan.js');
  add('sw-base',point(circa(338,705)),22,'Use the western entrance near the Tholos on the 400 BCE restoration as a search zone.','Carry a 9.80 × 2.25 m test footprint only after tying the packing cut to the early cobbles.',{precision:'area',sources:maps});
  route('areopagus-route',road('areopagus_road'),23,'Link from South Road around the modeled west shoulder, with substantial extrapolation under modern streets.','Keep the four metre constriction open and avoid projecting the steepest local gradient along the entire street.',street);
  add('simon-shop',monumentBounds('simon_shoemaker'),25,'North tip of the wedge below the Tholos yard, fitted to Agora XIV, pl. 5, with its terrace behind boundary stone I 5510. Use the horos and pottery association, without identifying the occupant.','The 5.40 × 5.30 m yard, north shed and south room follow Agora XIV, pp. 173–174. Room depths, doors and roofs are restored. The southern limit remains unexcavated.',{buildFile:'src/city/agora-simon.js',sources:maps});
  add('simon-well',point(M.simon_shoemaker.enu),25,'The point identifies the modeled property only. Match the later shaft to the 1933 yard plan.','The water clock supplies a depositional context. Do not place two working mouths or identify the water user.',{precision:'area'});
  const camp=article('25068038','Camp, Hesperia 76 (2007), excavations of 2002–2007','pp. 657–660. Trapezoid on the slope, function debated',31);
  bay('strategeion',25,'Below the Tholos on the west side of the approach. Fit the eastern range to the modeled route.',
    '27 × 20 m trapezoid with poros outer walls and three eastern rubble partitions on wider bearings. Wing depths, central court, eastern doorways and elevation inferred. Eastward drains omitted pending room phasing.',[camp,...maps]);
  for(const [id,x,z,control,plan] of [
    ['gamma-court',307,732,'Between the Strategeion and the shoe finds, on the western shoulder of the entrance.','Reserve a common court with several buildings as a search hypothesis. Do not assign all three to 406.'],
    ['delta-gravel',350,724,'Open ground east of the workshop sector, south of Gamma.','Keep the gravel zone free of infill. Exclude fourth-century piping.'],
  ])add(id,point(circa(x,z)),24,control+' Approximate reading on Shear 1984 fig. 2.',plan,{precision:'area',sources:maps});
  const paint='Use the west end and rear line of the fitted Stoa Poikile. The modeled Eridanos is covered here. Check brook and stoa registration together.';
  route('poikile-street',approaches[18].pts,24,paint,'Short gravel wear line west of the annex. River crossing unresolved.',approachesFile);
  route('poikile-alley',approaches[19].pts,21,paint,'Keep the narrow rear passage clear, with an inferred 1.16 m wear line inside it.',approachesFile);
  add('poikile-rubble',plotPoints(site('poikile-rubble')),23,paint,'Truncated wall and return. Lengths and upper fabric are illustrative. No house count.',{shape:'line',buildFile:quarter,sources:maps});
  hold('poikile-commercial',[-391,-550],24,paint,'Leave the wall line unresolved north of the west end.','A fourth-century earliest floor in one room cannot date the entire row. Separate northern sections require a phase join.');
  route('poikile-water',pipeEnds,23,paint,'Twenty buried ceramic sections, nominally 0.25 m in diameter and 0.65 m long. Collars, bands, service covers and crossing slabs fitted. Approximate 0.50 m fall to the street, burial depth assumed. No later branch.',quarter);
  const cross='Shear 1973 fig. 3 below the NE Complex, registered via later basilica in Shear 1975 fig. 1. The street width and corner shifts remain uncertain.';
  route('ne-crossing',approaches[12].pts,25,cross,'West and east shopfronts face south. The approach from the north stops at the modeled north edge.','src/city/agora-layout.js',[eastMap,...maps]);
  bay('ne-east-shops',25,cross,'Retain a 23.55 m frontage and one 3.30 × 3.40 m clear shop. Double row, north limit and other doors are inferred. Omit Hellenistic metalworking.',[eastMap,...maps]);
  bay('ne-west-shops',25,cross,'Sample three independent rooms across the west corner. Widths in the 3.50–4 m range. Door positions and total count inferred. No metalworking in this phase.',[western,eastMap],
    {decision:'compatible',date:'Shear 1971 pp. 265–266 describes a post-Persian range persisting to the Sullan destruction. The later industrial floor cannot be transferred to 406.'});
  const marbleRoad='Under the eastern part of the later Roman stoa. Read the location from Shear 1975 fig. 1 and use figs. 4–5 to separate phases. Northern wall probes give a frontage, not a surveyed road axis.';
  route('east-shop-street',approaches[16].pts,30,marbleRoad,'Project the frontage toward the square as a wear line. Omit the later marble surface.','src/city/agora-layout.js',[eastMap]);
  bay('east-first-shops',28,marbleRoad,'Use an estimated 17.25 m range with median wall and north access. Keep the east wall forward of the shortened late phase. Room-to-room divisions uncertain.',[eastMap]);
  hold('east-second-shops',[-232,-405],30,marbleRoad,'Reserve the western extension until the shortening and replacement sequence is registered.','Pottery around the century boundary cannot establish a finished adjoining building by summer 406.');
  add('east-well',point(local('east-first-shops',1.1,3.35)),29,marbleRoad,'Seek U 13:1 near the later Room 6. The point represents a room search zone. Omit the collapse deposit and shaft from the surface.',{precision:'area',sources:[eastMap]});
  for(const f of catalogue)if(f.fit==='excluded'&&!out.has(f.id))add(f.id.slice(6),null,0,'No separate 406 registration. This is an out-of-period comparator.',f.limits,{precision:'area'});
  return catalogue.map(({id})=>{
    const p=out.get(id);
    if(!p)throw Error('Missing '+id);
    return p;
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const records=agoraSurvey();
  writeFileSync(file,JSON.stringify(records,null,2)+'\n');
  console.log(records.length,'entries,',records.filter(p=>p.buildFile).length,'with modeled features');
  console.log('Held-out South Stoa I',...[early,later].map(p=>p.residuals.at(-1).errorM.toFixed(1)));
  for(const {source,rms,fit,prisonError} of controls())console.log(source.title,fit.mPerPixel,rms,prisonError);
}
