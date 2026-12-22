import {monumentReferences} from './monument-references.mjs';
import {easternDetails} from './eastern-studies.mjs';
import {locations} from './city-scenes.mjs';
import {sceneHistory} from './city-history.mjs';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/hero-buildings.js';
// Compile the public, source-bearing register. This is also the single input
// to both the research map and the GIS export. Never geocode a vacant field.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {ATHENS_ORIGIN,wgs84ToENU,enuToWGS84} from '../src/geo/enu.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {fortificationControls,fortificationAlternates,fortificationRing,fortificationSources} from '../src/geo/fortification-survey.js';
import {phaleronApproach} from '../src/city/phaleron-approach.js';
import {surveyRoads,surveyLongWalls,sacredWayExtension} from '../src/city/survey-fortifications.js';
import {wallTies} from '../src/geo/port-roads.js';
import {ATTIC_PORTS,ATTIC_SHORES,PORT_GATES,ATTIC_COAST_CONTROLS,coastDistance} from '../src/geo/attic-coast.js';
import {PORT_FEATURES} from '../src/world/port-model.js';
import {ATTIC_RIVERS,ATTIC_WATER_REACHES,ATTIC_SPRINGS} from '../src/geo/attic-waters.js';
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,LONG_WALLS,ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {current} from './reconstruct.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(root+'data/history/'+f+'.json','utf8'));
const input=read('principles');
const ties=read('monument-ties');
const controls=read('control-lock');
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pos=({lat,lon})=>{const [x,,z]=wgs84ToENU(lat,lon);return [x,z]};
const coords=([x,z])=>{const {lat,lon}=enuToWGS84(x,z);return [+lon.toFixed(8),+lat.toFixed(8)]};
const named=url=>new URL(url).hostname.replace('www.','')+' · '+url.split('/').pop();
const topo='https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17';
const portSource='https://en.unipress.dk/udgivelser/t/the-ancient-harbours-of-the-piraeus-volume-iii-1-2/';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const civic={
  pnyx_phase_1:'An assembly space for citizens. Use the first orientation, before the reversal of the auditorium.',
  stoa_poikile:'A sheltered place for encounters and conversation. The later philosophical school cannot be placed here in 406.',
  tholos:'A dining and duty station for the presiding councillors. Protect the link to the council buildings.',
  new_bouleuterion:'Council business near the older council building. Keep the civic approach open.',
  se_fountain_house:'Water collection at the south side of the square. Protect standing and carrying space.',
  simon_shoemaker:'Workshop evidence near the boundary. The personal identification and association with Socrates are tentative.',
  mint:'The proposed start date spans the target year. No minting activity can be assumed here in summer 406.',
  state_prison:'The excavated plan is more secure than its identification as a prison.',
  olympieion_unfinished:'An unfinished sanctuary in this period. The imperial temple is excluded.',
  erechtheion:'The construction chronology reaches 406. The state of every detail in summer cannot be established.',
};
function monumentSources(id,m,tie){
  const osm=m.source?.match(/(way|node)\/\d+/)?.[0];
  const refs=monumentReferences[id];
  assert(refs?.urls.length&&refs.evidence,id+' needs phase evidence');
  return [tie?.url,osm&&'https://www.openstreetmap.org/'+osm,...refs.urls].filter(Boolean);
}
function anchor(pts,shape){
  if(!pts?.length)return;
  if(shape==='polygon')return [0,1].map(axis=>pts.reduce((sum,p)=>sum+p[axis],0)/pts.length);
  if(shape!=='line')return pts[0];
  let half=pts.slice(1).reduce((sum,p,i)=>sum+d(p,pts[i]),0)/2;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],len=d(a,b);
    if(len>0&&half<=len)return a.map((v,k)=>v+(b[k]-v)*half/len);
    half-=len;
  }
  return pts.at(-1);
}
export function register(board=current()){
  const sites=[],sources=new Map(board.sources.map(s=>[s.id,s]));
  const urls=new Map([...sources.values()].map(s=>[s.url,s.id]));
  function cite(r){
    if(typeof r==='string')r={url:r,title:named(r)};
    assert.match(r.url,/^https?:\/\//);
    if(!urls.has(r.url)){
      const id='reference-'+(sources.size+1);
      sources.set(id,{...r,id});urls.set(r.url,id);
    }
    return urls.get(r.url);
  }
  function add(f,field){
    const {geometry,shape,uncertainty,precision,scene,locate,plan,date,buildFile}=field;
    const studies=surveyRoads.filter(r=>r.finds?.includes(f.id)).map(r=>'approach-'+r.id);
    if(studies.length)f.studyLinks=studies;
    const point=anchor(geometry,shape);
    const offset=point&&scene?+d(point,scene).toFixed(2):undefined;
    const marker=point?{point,wgs84:coords(point),shape,geometry,precision,uncertainty,scene,offset}:undefined;
    sites.push({...f,marker,locate,plan,assessment:date,buildFile,
      sources:[...new Set([...(f.sources??[]),...(field.sources??[]).map(cite)])]});
  }
  for(const f of board.finds){
    const detail=easternDetails[f.id];
    add({...f},{...f.survey,sources:[...(f.survey?.sources??[]),...(detail?.sources??[])]});
  }
  function ref({id,name,area,kind='control',point,geometry,uncertainty,precision='fitted',scene,
      period='Geographic reference',fit='reference',evidence,locator,limits,urls,shape}){
    assert(geometry||point,id);
    add({id,name,area,kind,period,fit,evidence,locator:locator??'See the linked record and its phase notes.',
      limits:limits??'A fitted location only. Neither the exact outline nor all the visible fabric is dated by this point.',
      location:area,reference:true},
      {shape:shape??(geometry?'line':'point'),geometry:geometry??[point],scene,precision,uncertainty,sources:urls});
  }
  for(const [id,m] of Object.entries(MONUMENTS_406BCE)){
    const tie=ties.find(t=>t.id===id),point=tie?pos(tie):m.enu;
    const review=monumentReferences[id];
    ref({id:'monument-'+id,name:review.name??m.name,area:m.district,kind:'monument',point,period:review.period??m.completed,
      precision:tie?'gazetteer':'model',scene:m.enu,urls:monumentSources(id,m,tie),locator:m.source,
      evidence:review.evidence,
      limits:[review.limits,civic[id],tie?'The published point and scene centre may refer to different parts of the complex. Their separation is a registration check.':'The pin locates the scene model. An independent survey tie has yet to be registered.'].filter(Boolean).join(' ')});
  }
  for(const c of [...fortificationControls,...fortificationAlternates]){
    const g=HISTORIC_GATES.find(g=>g.id===c.id);
    ref({id:'circuit-'+c.id,name:c.name,area:'City circuit',kind:c.kind==='gate'?'gate':'wall',point:c.point,
      period:c.period??'Themistoklean circuit study',scene:g&&THEMISTOCLEAN_WALL_RING[g.idx],
      precision:c.lat?'gazetteer':c.confidence==='low'?'area':'fitted',uncertainty:c.uncertainty,
      locator:c.locator,urls:c.sources??[c.url],evidence:c.note??'Position read from the circuit plan at '+c.locator+'.',
      limits:fortificationAlternates.includes(c)?'Alternative or later identification. Omitted from the geographic study. '+(g?'The walking scene still includes a gate under this name.':'No comparable gate in the walking scene.'):
      'Confidence in the proposed location is '+c.confidence+'. Widths are model clearances. The survey trace and walking circuit differ.'});
  }
  ref({id:'circuit-trace',name:'Themistoklean circuit',area:'City circuit',kind:'wall',
    geometry:[...fortificationRing,fortificationRing[0]],urls:[fortificationSources.plan,fortificationSources.phase],
    evidence:'The fitted line joins excavation sectors with inferred bends. Interpolation is strongest away from the western hills.'});
  for(const t of wallTies)ref({...t,kind:'wall',area:'Long Walls',urls:[t.url],precision:'gazetteer',
    evidence:'Published locality on the southern curtain. It constrains the route to the Piraeus gates.'});
  for(const [id,k] of Object.entries(LONG_WALLS)){
    ref({id:'long-'+id,name:cap(id)+' Long Wall',kind:'wall',area:'Long Walls',
      geometry:surveyLongWalls[id],precision:id==='phaleric'?'area':'fitted',
      urls:[topo,...wallTies.map(t=>t.url),ATTIC_COAST_CONTROLS.cityGate.source],
      evidence:id==='phaleric'?'The earlier course to Phaleron is conjectural. Its state in 406 remains uncertain.':
        'The southern line uses three control points. A nominal 183 m offset gives the northern line near Tavros. The in-town junction differs in the walking model.'});
  }
  for(const [id,c] of Object.entries(ATTIC_COAST_CONTROLS))ref({id:'coast-'+id.toLowerCase(),name:c.note,
    point:c.point,area:'Attic shore',precision:'gazetteer',evidence:c.note+'. This reference constrains the coastline, with no assumption of a fifth-century structure at a modern landmark.',urls:[c.source]});
  for(const [id,c] of Object.entries(ATTIC_PORTS))ref({id:'harbour-'+id,name:cap(id),kind:'harbour',area:'Attic shore',
    point:c.center,precision:'area',urls:[ATTIC_COAST_CONTROLS[id].source,portSource],scene:c.viewpoint,
    evidence:'The marker is over water. The walking point is on land. '+(id==='phaleron'?'Open roadstead, with a mobile delta margin.':'Mouth and shoreline fitted without the modern breakwaters.')});
  for(const p of PORT_FEATURES)ref({id:'port-'+p.id,name:p.label,area:cap(p.port),kind:p.kind,geometry:p.pts,urls:[p.source],
    precision:'model',evidence:'Representative '+p.kind+(p.kind==='street'?' linking the gates, harbour districts and quays.':['gate','curtain'].includes(p.kind)?' at the northern land defences.':' along a reconstructed shore.')+' Exact placement and quantities are interpretive.'});
  for(const s of [...Object.values(ATTIC_SPRINGS),...Object.values(ATTIC_RIVERS).flatMap(r=>r.controls)]){
    const id='water-'+s.id,control=controls.find(c=>c.id===id);
    const point=control?pos(control):[s.x,s.z];
    ref({id,name:s.name,kind:'water',area:'Attic waters',point,urls:s.sources,
      scene:control?[s.x,s.z]:undefined,precision:control?'gazetteer':s.certainty==='low'?'area':'fitted',evidence:s.evidence,
      limits:'The reference describes a locality or a reach. Bed, pool and channel outlines are inferred. See the hydrology comparison for distances to the rendered surfaces.'});
  }
  for(const r of ATTIC_WATER_REACHES)ref({id:'reach-'+r.id,name:r.name,kind:'water',area:cap(r.river),
    geometry:r.pts,precision:r.certainty==='low'?'area':'fitted',urls:r.sources,evidence:r.evidence,
    limits:'Modeled regime · '+r.regime+'. Beds may have migrated. Width and flow are illustrative.'});
  ref({id:'road-eleonas-approach',name:sacredWayExtension.name,area:'Outer Kerameikos',kind:'street',
    geometry:sacredWayExtension.pts,precision:'fitted',urls:sacredWayExtension.sources,
    evidence:'The road and river meet near the excavated Eleonas crossing. The last visible approach stops before the channel.',
    limits:'The western course is interpolated. Bridge fragments have been moved. Neither their current location nor the exact intervening bends can establish a fifth-century bridge plan.'});
  ref({id:'road-phaleron-approach',name:phaleronApproach.name,area:'Phaleron',kind:'street',
    geometry:phaleronApproach.pts,precision:'area',urls:phaleronApproach.sources,locator:'Plato, Symposium 172a–b. Compare roads-f011.',
    evidence:'The literary tradition permits travel on foot between Phaleron and Athens. This trial follows the lowlands from the south side of the Ilissos.',
    limits:'Optional hypothesis only. Neither the bends nor the arrival point at the roadstead have been excavated. The wall study shows a different approach.'});
  for(const r of surveyRoads){
    const records=r.finds?.map(id=>board.finds.find(f=>f.id===id)).filter(Boolean)??[];
    ref({id:'approach-'+r.id,name:r.name,kind:'street',area:'Circuit study',geometry:r.pts,
      evidence:'Reconstructed course for the geographical study. Compare '+(records.map(f=>f.name).join(', ')||'the circuit plan')+'.',
      locator:r.finds?.join(', ')||'Theocharaki, circuit plan',precision:r.confidence==='low'?'area':'fitted',
      urls:[topo,...records.flatMap(f=>f.sources.map(id=>sources.get(id).url))]});
  }
  for(const area of locations){
    const {findings}=sceneHistory(area);
    if(!findings.length)continue;
    const entry=HERO_ENTERABLE_BUILDINGS.find(h=>h.id===area.id);
    const view=area.views.find(v=>v.walk??v.posXZ);
    const point=entry?[entry.x,entry.z]:(view.walk??view.posXZ).slice(0,2);
    ref({id:'study-'+area.id,name:area.title,area:'Scene studies',kind:'study',point,
      precision:'model',locator:'docs/scene-reviews/'+area.id+'.json',period:input.epoch,
      evidence:findings.map(t=>t.subject+' · '+t.evidence+' ['+t.status+'] '+t.model).join(' '),urls:findings.flatMap(t=>t.sources),
      limits:entry?'An invented household at a modeled address. Names do not identify ancient occupants.':'This marks a review viewpoint. The cited finds may be elsewhere.'});
    sites.at(-1).findings=findings;
  }
  const exclusions=JSON.parse(fs.readFileSync(root+'data/manifests/anachronisms_406bce.json','utf8'));
  const terrain=read('terrain');
  const controlPoints=[...controls,...ties.map(t=>({...t,id:'monument-'+t.id}))];
  const data={...input,exclusions,terrain,controlPoints,sites,sources:[...sources.values()],coasts:ATTIC_SHORES};
  validate(data);
  return data;
}

export function validate(data){
  const ids=new Set(),refs=new Set(data.sources.map(r=>r.id));
  assert.equal(refs.size,data.sources.length,'repeated source ID');
  const byId=new Map(data.sites.map(s=>[s.id,s]));
  const citations=new Map(data.sources.map(r=>[r.id,r.url]));
  for(const r of [...data.sources,...data.rules]){
    assert(r.title||r.text,r.id+' empty source');
    assert(['http:','https:'].includes(new URL(r.url).protocol),r.id+' invalid URL');
  }
  const {lat,lon,elev}=data.crs;
  assert.deepEqual(ATHENS_ORIGIN,{lat,lon,elev});
  assert.equal(data.epoch,'Summer 406 BCE');
  for(const f of data.sites){
    assert(!ids.has(f.id)&&f.name&&f.period&&f.evidence&&f.limits&&f.locator,f.id+' incomplete or repeated');
    ids.add(f.id);
    assert(f.sources.length&&f.sources.every(r=>refs.has(r)),f.id+' missing reference');
    assert.equal(f.reference===true,f.fit==='reference',f.id+' invalid reference layer');
    if(!f.reference){
      assert(['compatible','uncertain','excluded'].includes(f.fit),f.id+' invalid phase');
      if(f.fit!=='compatible')assert(!f.buildFile&&!f.survey?.buildFile,f.id+' incompatible phase requested');
      if(f.survey?.decision)assert.equal(f.survey.decision,f.fit==='uncertain'?'unresolved':f.fit,f.id+' phase disagrees with assessment');
      if(f.survey?.geometry)assert.deepEqual(f.survey.geometry,f.marker?.geometry,f.id+' survey geometry drift');
      if(f.buildFile)assert(fs.existsSync(root+f.buildFile),f.id+' missing construction file');
    }
    for(const id of f.studyLinks??[])assert(byId.has(id),f.id+' missing related street '+id);
    const m=f.marker;
    if(!m)continue;
    assert(m.geometry.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<20000)),f.id);
    assert(m.geometry.length>=({point:1,line:2,polygon:3}[m.shape]),f.id+' geometry');
    assert(['gazetteer','area','fitted','model','measured'].includes(m.precision),f.id+' basis '+m.precision);
    if(m.precision==='measured'){
      const survey=f.survey?.measurementSource;
      assert(survey&&f.sources.includes(survey.source)&&survey.locator&&survey.crs&&survey.transform&&
        Number.isFinite(survey.residualM)&&survey.residualM>=0,f.id+' needs survey metadata');
    }
    if(m.shape==='point')assert.equal(m.geometry.length,1,f.id+' point count');
    assert(d(m.point,anchor(m.geometry,m.shape))<.001,f.id+' disconnected pin');
    if(m.scene)assert.equal(m.offset,+d(m.point,m.scene).toFixed(2),f.id+' stale offset');
    if(m.uncertainty!=null)assert(Number.isFinite(m.uncertainty)&&m.uncertainty>=0,f.id+' search radius');
    assert(d(pos({lat:m.wgs84[1],lon:m.wgs84[0]}),m.point)<.002,f.id+' axis error');
  }
  const locked=[...controls,...ties.map(t=>({...t,id:'monument-'+t.id}))];
  assert.deepEqual(data.controlPoints,locked,'independent control list changed');
  for(const t of locked){
    const f=byId.get(t.id);
    assert(f?.marker?.precision==='gazetteer'&&d(pos(t),f.marker.point)<.001,t.id+' lost its published location');
    // The Klepsydra follows the excavator's plan. Its gazetteer point is 26 m off, on the cave of Pan.
    if(t.id.startsWith('water-'))assert(f.marker.offset<=(t.id==='water-klepsydra'?28:.71),t.id+' control rounding exceeded');
    assert(f.sources.some(s=>citations.get(s)===t.url),t.id+' lost its coordinate source');
  }
  for(const f of data.sites)if(f.marker?.precision==='gazetteer')
    assert(locked.some(t=>t.id===f.id),f.id+' missing independent control');
  assert.equal(data.exclusions.target_year,data.epoch);
  assert.equal(data.terrain.epoch,data.epoch);
  for(const item of data.exclusions.excluded_monuments){
    assert(item.name&&item.actual_date&&item.what_stood_in_406bce&&item.sources?.length,'undocumented exclusion');
    for(const s of item.sources)assert(s.title&&s.locator&&new URL(s.url).protocol==='https:',item.name+' exclusion source');
  }
  const shrine=MONUMENTS_406BCE.dionysus_sanctuary;
  assert.deepEqual([shrine.W,shrine.L,shrine.bearingDeg],[8,13.5,90],'restore the Archaic Dionysus shrine');
  assert.deepEqual(data.terrain.reference.origin,ATHENS_ORIGIN);
  assert.equal(data.terrain.reference.ingestedLidar,data.terrain.scans.some(s=>s.ingested&&/lidar/i.test(s.method)));
  // Explicit aliases avoid suppressing e.g. the Phase I Pnyx and unfinished Olympieion.
  const forbidden=['stoa-of-attalos','middle-stoa','south-stoa-ii','odeon-of-agrippa','transplanted-temple-of-ares',
    'lycurgan-stone-theatre','pnyx-phase-ii','pnyx-phase-2','pnyx-phase-3','completed-temple-of-olympian-zeus',
    'tower-of-the-winds','roman-agora','gate-of-athena-archegetis','library-of-hadrian','odeon-of-herodes',
    'stoa-of-eumenes','hadrians-arch','hadrians-aqueduct','choragic-monument-of-lysicrates','marble-panathenaic-stadium',
    'philopappos-monument','southwest-fountain-house','4th-c-temple-of-apollo-patroos','hellenistic-metroon',
    'relocated-eponymous-heroes','pompeion','chalkotheke-northern-doric-portico','skeuotheke','beule-gate',
    'pedestal-of-agrippa','temple-of-roma','new-temple-of-dionysus'];
  for(const f of data.sites){
    if(f.fit==='compatible')assert(f.marker,f.id+' needs a location or search area');
    if(f.kind==='monument'||f.buildFile){
      const sceneName=f.kind==='monument'?MONUMENTS_406BCE[f.id.slice('monument-'.length)]?.name:'';

      const label='-'+[f.name,sceneName].join(' ').normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-';
      assert(!forbidden.some(key=>label.includes('-'+key+'-')),f.id+' incompatible monument');
    }
  }
  for(const t of ties){
    const m=data.sites.find(f=>f.id==='monument-'+t.id).marker;
    assert(d(m.point,pos(t))<.001&&d(m.scene,m.point)<=t.maxOffsetM,t.id+' moved beyond registration baseline');
  }
  for(const t of wallTies)assert(LONG_WALLS.south.some(p=>d(pos(t),p)<.001),t.id+' lost');
  for(const [id,v] of Object.entries(ATTIC_PORTS)){
    assert(coastDistance(...v.center)<0&&coastDistance(...v.mouth)<0&&coastDistance(...v.viewpoint)>0,id+' shoreline sign');
  }
  for(const [id,key] of [['piraeus_highway','middle'],['peiraic_road','asty']]){
    assert(d(ANCIENT_ROADS.find(r=>r.id===id).pts.at(-1),PORT_GATES[key])<.001,id+' lost port gate');
  }
}
export function geojson(data){
  const features=[],sources=new Map(data.sources.map(r=>[r.id,r.url]));
  for(const f of data.sites){
    const m=f.marker;
    if(!m)continue;
    const ring=m.geometry.map(coords);
    if(m.shape==='polygon'){
      if(d(ring[0],ring.at(-1))>0)ring.push(ring[0]);
      // Z increases south, so converting a plan can reverse the exterior.
      const [x,y]=ring[0];
      const twiceArea=ring.slice(1).reduce((a,[u,v],i)=>a+(ring[i][0]-x)*(v-y)-(u-x)*(ring[i][1]-y),0);
      assert(Math.abs(twiceArea)>1e-16,f.id+' degenerate polygon');
      if(twiceArea<0)ring.reverse();
    }
    const geometry=m.shape==='polygon'?{type:'Polygon',coordinates:[ring]}:
      m.shape==='line'?{type:'LineString',coordinates:ring}:{type:'Point',coordinates:m.wgs84};
    const {id,name,kind,period,fit,evidence,limits,locator,locate,plan}=f;
    features.push({type:'Feature',id,geometry,properties:{name,kind,period,fit,evidence,limits,locator,locate,plan,
      basis:m.precision,radius_m:m.uncertainty,scene_offset_m:m.offset,
      scene_position:m.scene&&coords(m.scene),assessment:f.assessment,sources:f.sources.map(id=>sources.get(id))}});
  }
  data.coasts.forEach((line,i)=>features.push({type:'Feature',id:'shore-'+i,geometry:{type:'LineString',coordinates:line.map(coords)},
    properties:{name:'Reconstructed shore',basis:'fitted',sources:Object.values(ATTIC_COAST_CONTROLS).map(c=>c.source)}}));
  return {type:'FeatureCollection',features};
}
export function products(data){
  return [['data/history/athens.json',data],['docs/Athens.geojson',geojson(data)]];
}
export function publish(data,write=false){
  for(const [path,file] of products(data)){
    const json=JSON.stringify(file,null,2)+'\n';
    if(write)fs.writeFileSync(root+path,json);
    else assert(fs.existsSync(root+path)&&fs.readFileSync(root+path,'utf8')===json,'Review source changes and regenerate '+path);
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const data=register();
  publish(data,process.argv.includes('--write'));
  const query=process.argv.slice(2).filter(a=>!a.startsWith('--')).join(' ').toLowerCase();
  if(query){
    const site=data.sites.find(f=>f.id===query);
    const matches=item=>JSON.stringify(item).toLowerCase().includes(query);
    const rows=site?[site]:[...data.rules,...data.sites,...data.exclusions.excluded_monuments,
      ...data.terrain.scans,...data.terrain.constraints,...data.terrain.assets].filter(matches);
    const refs=new Map(data.sources.map(s=>[s.id,s]));
    for(const item of rows){
      console.log(JSON.stringify({...item,sources:item.sources?.map(r=>refs.get(r)??r),
        control:data.controlPoints.find(c=>c.id===item.id)},null,2));
    }
    if(!rows.length){console.error('No registered evidence for '+query);process.exitCode=1}
  }
  console.log(data.sites.length+' records, '+data.sites.filter(s=>s.marker).length+' geolocated, '+data.sources.length+' source entries');
}
