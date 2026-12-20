// Independent modern map layer. No fetched records or cached feature
// geometry are imported by the game, historical export, or source tree.
import {ATHENS_ORIGIN,wgs84ToENU} from '../src/geo/enu.js';

const credit={
  scope:'Modern only. No ancient date, identification or footprint is implied.',
  attribution:'© OpenStreetMap contributors',
  copyright:'https://www.openstreetmap.org/copyright',
  license:'ODbL 1.0',
  licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/',
};
const local=([lon,lat])=>{
  const [x,,z]=wgs84ToENU(lat,lon);
  return [x,z];
};
function requireValue(ok,message){
  if(!ok)throw Error(message);
}
const same=(a,b,tolerance=0)=>Array.isArray(a)&&a.length===2&&a.every((x,i)=>
  Number.isFinite(x)&&Math.abs(x-b[i])<=tolerance);
const mean=points=>[0,1].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length);

// Overpass "out body; >; out skel" may repeat a tagged element as a
// skeleton. Keep the tags and require the two geometries to agree.
function indexElements(elements){
  const index=new Map();
  for(const el of elements){
    if(el.type!=='node'&&el.type!=='way')continue;
    const id=el.type+'/'+el.id,prev=index.get(id);
    if(prev){
      const agree=el.type==='node'?prev.lat===el.lat&&prev.lon===el.lon:
        prev.nodes.length===el.nodes.length&&prev.nodes.every((n,i)=>n===el.nodes[i]);
      requireValue(agree,id+' has conflicting raw geometries');
      if(prev.tags)continue;
    }
    index.set(id,el);
  }
  return index;
}

/** Project a parsed Overpass response and audit the named ENU subset.
 * point and geometry use [east, south] metres. wgs84 and coordinates
 * use [longitude, latitude] degrees. Both arrays keep raw vertex order.
 * The way anchor is a vertex mean and can lie outside a concave ring.
 * For a verified snapshot use loadModernRuins() from Node instead.
 */
export function modernRuins(original,summary){
  requireValue(summary.origin_lat===ATHENS_ORIGIN.lat&&summary.origin_lon===ATHENS_ORIGIN.lon,
    'Modern map origin differs from the Athens origin');
  requireValue(summary.count===summary.features.length,'Modern summary count differs from its feature list');
  const elements=indexElements(original.elements),seen=new Set();
  const coordinate=nodeID=>{
    const node=elements.get(nodeID);
    requireValue(node&&Number.isFinite(node.lon)&&Math.abs(node.lon)<=180&&Number.isFinite(node.lat)&&
      Math.abs(node.lat)<=90,'Missing or invalid '+nodeID);
    return [node.lon,node.lat];
  };
  const date=original.osm3s?.timestamp_osm_base;
  const result=summary.features.map(item=>{
    const id=item.osm_id,el=elements.get(id);
    requireValue(el&&!seen.has(id),'Missing or duplicate modern ID '+id);
    seen.add(id);
    const tags=el.tags??{},name=tags['name:en']||tags.int_name||tags.name;
    const historic=tags.historic??tags.ruins??tags.building??'';
    requireValue(name&&name===item.name&&(tags.name??'')===item.name_local&&historic===item.historic,
      id+' summary tags disagree with Overpass');
    const node=el.type==='node';
    requireValue(node||el.nodes?.length>=2,id+' has an incomplete way');
    const coordinates=node?[coordinate(id)]:el.nodes.map(n=>coordinate('node/'+n));
    const closed=!node&&el.nodes.length>=4&&el.nodes[0]===el.nodes.at(-1);
    const shape=node?'point':closed&&tags.area!=='no'?'polygon':'line';
    const geometry=coordinates.map(local);
    const wgs84=mean(closed?coordinates.slice(0,-1):coordinates);
    const point=local(wgs84);
    // The pipeline rounds position summaries to 7 decimal degrees and
    // metre pairs to centimetres. Never reconstruct WGS84 from that cache.
    requireValue(same([item.lon,item.lat],wgs84,5.0001e-8)&&same(item.enu_xz,point,.005001),
      id+' anchor disagrees with the local summary');
    requireValue(node?item.polygon_enu===null:
      item.polygon_enu?.length===geometry.length&&geometry.every((p,i)=>same(item.polygon_enu[i],p,.005001)),
      id+' geometry disagrees with the local summary');
    return {id,name,nativeName:tags['name:el']||tags.name||null,localName:tags.name??null,
      historic,source:'https://www.openstreetmap.org/'+id,osmType:el.type,
      anchor:node?'mapped node':'vertex mean, closing duplicate omitted',
      wgs84,point,shape,coordinates,geometry,snapshot:date,...credit};
  });
  for(const [id,{tags}] of elements)if(tags?.['name:en']||tags?.int_name||tags?.name)
    requireValue(seen.has(id),'Named modern element missing from summary '+id);
  return result;
}

// GeoJSON exterior rings are counterclockwise in longitude/latitude.
// Use east/south offsets for the winding test to avoid cancellation on
// small fragments. Reverse only the output copy, never a source way.
function feature(r){
  let type='Point',coordinates=r.coordinates[0];
  if(r.shape==='line'){
    type='LineString';coordinates=r.coordinates;
  }else if(r.shape==='polygon'){
    const g=r.geometry;
    let twice=0;
    for(let i=1;i<g.length;i++)twice+=g[i-1][0]*g[i][1]-g[i][0]*g[i-1][1];
    requireValue(twice!==0,r.id+' degenerate ring');
    type='Polygon';coordinates=[twice>0?r.coordinates.toReversed():r.coordinates];
  }
  return {type:'Feature',id:r.id,geometry:{type,coordinates},properties:{
    osm_id:r.id,osm_type:r.osmType,name:r.name,native_name:r.nativeName,local_name:r.localName,
    historic_tag:r.historic,source:r.source,anchor:r.anchor,anchor_lon:r.wgs84[0],anchor_lat:r.wgs84[1],
    x_east_m:r.point[0],z_south_m:r.point[1],snapshot:r.snapshot,...credit,
  }};
}
export function modernGeoJSON(records){
  return {type:'FeatureCollection',name:'Modern only · OpenStreetMap comparison',...credit,
    features:records.map(feature)};
}

// Only an explicit typed source ID can yield a match. No proximity,
// translated label or period inference enters the modern layer.
export function compareRuins(records,registry){
  const byID=new Map(records.map(r=>[r.id,r]));
  const matches=[];
  for(const [sceneID,m] of Object.entries(registry)){
    const id=m.source?.match(/\b(?:way|node)\/\d+\b/)?.[0],r=byID.get(id);
    if(!r)continue;
    const offset=Math.hypot(m.enu[0]-r.point[0],m.enu[1]-r.point[1]);
    matches.push({id,sceneID,scenePoint:m.enu,offset_m:+offset.toFixed(3),
      agreesAtCentimetres:same(m.enu,r.point,.005001)});
  }
  return matches;
}

// The parsed-data interface is useful without filesystem access. The CLI
// always checks both input files against their recorded SHA-256 digests.
const root=new URL('../',import.meta.url);
export async function loadModernRuins(){
  const {readFile}=await import('node:fs/promises');
  const {createHash}=await import('node:crypto');
  const manifest=JSON.parse(await readFile(new URL('data/history/terrain.json',root),'utf8'));
  async function locked(id){
    const item=manifest.assets.find(a=>a.id===id);
    requireValue(item,'Missing asset lock for '+id);
    const bytes=await readFile(new URL(item.path,root));
    requireValue(bytes.length===item.bytes&&createHash('sha256').update(bytes).digest('hex')===item.sha256,
      'Snapshot does not match terrain.json for '+item.path);
    const data=JSON.parse(bytes.toString('utf8'));
    if(id==='osm-ruins')requireValue(data.osm3s.timestamp_osm_base===item.timestamp,'Unexpected OSM timestamp');
    else requireValue(data.count===item.count,'Unexpected modern map count');
    return data;
  }
  return modernRuins(await locked('osm-ruins'),await locked('osm-enu'));
}

async function run(args){
  const usage='Usage: node tools/ruin-comparison.mjs [inspect node/ID|way/ID]';
  if(args.length===1&&args[0]==='--help'){console.log(usage);return}
  if(args.length)requireValue(args.length===2&&args[0]==='inspect'&&/^(?:node|way)\/[1-9]\d*$/.test(args[1]),usage);
  const records=await loadModernRuins();
  const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js');
  const matches=compareRuins(records,MONUMENTS_406BCE);
  if(args.length){
    const r=records.find(r=>r.id===args[1]);
    requireValue(r,'No named node or way with exact ID '+args[1]+' in this snapshot');
    console.log(JSON.stringify({...r,registryMatches:matches.filter(m=>m.id===r.id)},null,2));
    return;
  }
  const {mkdir,writeFile}=await import('node:fs/promises');
  const dir=new URL('out/reconstruction/',root);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('current-ruins.geojson',dir),JSON.stringify(modernGeoJSON(records),null,2)+'\n');
  console.log(records.length+' modern references in out/reconstruction/current-ruins.geojson');
  console.log(credit.attribution+' · '+credit.license+' · '+credit.copyright);
  console.log(matches.length+' registry IDs match, '+matches.filter(m=>m.agreesAtCentimetres).length+
    ' scene centres agree with both rounded axes.');
  for(const m of matches)if(!m.agreesAtCentimetres)
    console.log(m.id,m.sceneID,m.offset_m+' m between anchors');
}
if(typeof process!=='undefined'&&process.argv?.[1]&&
    (await import('node:url')).pathToFileURL(process.argv[1]).href===import.meta.url){
  try{await run(process.argv.slice(2))}
  catch(e){console.error(e.message);process.exitCode=1}
}
