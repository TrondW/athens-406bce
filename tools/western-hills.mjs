// Reproduce a district-scale registration without distributing a raster.
// Measurements on the full page normalized to a 1007 × 1418 pixel frame,
// origin upper left. Lalonde, Hesperia 75 (2006), p. 84 fig. 1, by A. Hooton.
// https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=2
import {pathToFileURL} from 'node:url';
import {similarity} from './map-registration.mjs';
import {wgs84ToENU} from '../src/geo/enu.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadTrace} from '../src/city/athens_master_plan.js';

const gazetteer='https://topostext.org/place/380237';
export function local(lat,lon){
  const [x,,z]=wgs84ToENU(lat,lon);
  return [x,z];
}
const targets=[
  ['Dipylon',[461,541],'FDip',37.9786,23.719],
  ['Hephaisteion',[537,644],'SHep',37.9756,23.7214],
  ['Olympieion',[893,843],'SOly',37.9694,23.7337],
  ['Parthenon',[688,789],null,37.9715,23.7267],
  ['Pnyx',[472,784],'BPny',37.9715,23.7193],
  ['Zeus precinct',[477,720],'SZeu',37.97355,23.71939],
  ['Later gate XIV',[501,836],'GDiG',37.9699,23.7202],
  ['Sacred Gate',[448,557],'FSac',37.97806,23.71856],
].map(([site,pixel,code,lat,lon],i)=>({
  site,pixel,url:code?gazetteer+code:null,target:local(lat,lon),heldOut:i>=4,
}));
const fit=similarity(targets.filter(t=>!t.heldOut));
export const project=fit.project;
export const lowerRoad=[
  local(37.9699,23.7202),local(37.9698,23.7189),
  ...[[438,856],[418,861],[398,864],[379,872],[360,882]].map(project),
];
export const upperRoad=[[501,836],[474,855],[446,882],[419,906],[395,919]].map(project);

export function compareWest(){
  const {project,...parameters}=fit;
  const road=roadTrace(ANCIENT_ROADS.find(r=>r.id==='koile_road'));
  const checks=targets.map(t=>{
    const [x,z]=project(t.pixel),dx=x-t.target[0],dz=z-t.target[1];
    return {...t,dx,dz,error:Math.hypot(dx,dz)};
  });
  const rms=rows=>Math.sqrt(rows.reduce((s,t)=>s+t.error**2,0)/rows.length);
  return {
    parameters,barMPerPx:400/(390-261),checks,
    fitRms:rms(checks.filter(t=>!t.heldOut)),heldOutRms:rms(checks.filter(t=>t.heldOut)),
    lowerRoad,upperRoad,
    koileDepartures:lowerRoad.slice(0,2).map(([x,z])=>distToPolylineWithTangent(x,z,road).dist),
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify({...compareWest(),kollytos:compareKollytos()},null,2));
}

// P.-A. Kreuz, 2023, fig. 3, p. 39. The composite excavation drawing
// is read on the 1169 by 1588 full page (top left). A single dated
// landmark, scale check from the known hall length, and a road bearing
// suffice for search areas. This cannot resolve parcel corners.
export function compareKollytos(){
  const hall=local(37.9715,23.7213),amynos=local(37.97134,23.72158);
  const metres=19/131,bearing=Math.atan2(28,27);
  function convert([x,y]){
    const u=(x-623)*metres,v=(y-449)*metres;
    return [hall[0]+Math.cos(bearing)*u+Math.sin(bearing)*v,
      hall[1]-Math.sin(bearing)*u+Math.cos(bearing)*v];
  }
  const readings={t:[621,315],aristodemos:[477,626],fountain:[480,722],
    greek:[907,931],parrot:[442,890],amyneion:[634,739]};
  const areas=Object.fromEntries(Object.entries(readings).map(([k,p])=>[k,convert(p)]));
  return {metres,bearing,readings,areas,amynos,
    checkDistance:Math.hypot(...areas.amyneion.map((v,i)=>v-amynos[i]))};
}
