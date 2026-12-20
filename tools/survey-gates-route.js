// Walk the geographic study at its own controls. The earlier western gate
// route including Z2 is for the inhabited scene only. Water routes test
// open beds and must not be used as evidence of a street or ford.
import {surveyGateFrames,surveyRoads} from '../src/city/survey-fortifications.js';
import {SACRED_REACH,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {waterSegments} from '../src/geo/attic-waters.js';

export function channelProbes(study=false){
  const reaches=waterSegments();
  const sites=[
    ['Eastern inlet',...study?[520.833,-673.611]:[441.084,-647.028]],
    ['North Eridanos',-2473.133,964.767],['North Kephisos',-3591.689,1428.075],
    ['South Eridanos',-2636.517,1230.517],['South Kephisos',-3676.945,1661.461],
    ['Phaleric Ilissos',-1235.613,1782.890],
  ];
  return sites.map(([name,x,z])=>{
    const s=reaches.find(b=>distToPolylineWithTangent(x,z,[[b.x,b.z],[b.u,b.v]]).dist<.002);
    return [name,[-9,9].map(k=>[x+k*s.dx/s.length,z+k*s.dz/s.length])];
  });
}
export function studyRoutes(short=false){
  const paired=surveyGateFrames.find(g=>g.id==='dipylon');
  const lane=sign=>[-6,0,10,23,28].map(v=>paired.point(sign*(v===28?1:3.4),v));
  const sacred=surveyRoads.find(r=>r.id==='sacred_way');
  const routes=[
    ['Thriasian −',lane(-1)],['Thriasian +',lane(1)],
    ['Sacred Way',sacred.pts.slice(short?4:0,short?7:8).reverse()],
    ['Western outlet',SACRED_REACH.slice(4,8).reverse()],
    channelProbes(true)[0],
  ];
  if(!short)for(const g of surveyGateFrames){
    if(g===paired||g.id==='sacred')continue;
    routes.push([g.name,[-12,0,14].map(v=>g.point(0,v))]);
  }
  return routes;
}
