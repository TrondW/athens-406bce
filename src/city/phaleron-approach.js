// One possible footpath beyond the walking scene's south gate. Road
// [11] constrains the urban direction only. See docs/HYDROLOGY.md for
// the separate, dashed survey hypothesis and its different crossing.
import {ATTIC_PORTS} from '../geo/attic-coast.js';
import {heightAt} from '../world/athens_heightfield.js';
import {atticaGround} from '../world/attica-ground.js';
import {drapeRoad} from './survey-fortifications.js';

export const phaleronApproach={
  id:'phaleron-approach',name:'Phaleron footpath · hypothetical',width:2,entryWidth:1.55,
  confidence:'low',renderContinuous:true,finds:['roads-f011'],
  sources:[
    'https://topostext.org/work/528#172',
    'https://topostext.org/place/380237FHal',
    'https://kalligeneia-api.aua.gr/server/api/core/bitstreams/c12dd83f-beb7-489f-b760-abbe56ac1aa8/content#page=22',
  ],
  // Begin on the west shoulder after the Ilissos, away from the ramp.
  // Avoid two groves and the field house near (-220,1310). Follow the
  // proposed lowland corridor to an illustrative arrival on dry sand.
  pts:[[152.9,726.5],[145,731],[133,742],[51,878],[-42,1022],[-78,1083],
    [-129,1150],[-166,1215],[-200,1308],[-241,1375],[-580,1920],
    [-1100,2620],[-1620,3230],[-2370,3940],[-2770,4170],[-2847,4263],
    ATTIC_PORTS.phaleron.viewpoint],
};

export function buildPhaleronApproach(soil=heightAt,original){
  const [a,b]=phaleronApproach.pts.at(-1);
  const mesh=drapeRoad(phaleronApproach,(x,z)=>{
    // Lose the last few centimetres of worn ground into the strand.
    const fade=Math.max(0,1-Math.hypot(x-a,z-b)/8);
    return atticaGround(x,z,soil)-.05*fade;
  });
  if(original?.material){
    mesh.material.dispose();
    mesh.material=original.material;
  }
  mesh.name='road-'+phaleronApproach.id;
  Object.assign(mesh.userData,{
    mode:'hypothesis',confidence:'low',sources:phaleronApproach.sources,
    alignment:'Inferred footpath from the southern Ilissos bank to Phaleron. The exact itinerary and beach arrival are unknown.',
  });
  return mesh;
}
