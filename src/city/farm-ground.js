// Ground outside the wall that has an owner before any farmhouse is set out: places of the story
// (its people, their matters, the race and errands), every road and footpath, and the precincts.
// A farm gives way to them, never the other way round.
import {storyGround} from '../data/story-ground.js';
import {lostSites} from './lost-sites.js';
import {phaleronApproach} from './phaleron-approach.js';
import {sacredWayExtension,surveyRoads} from './survey-fortifications.js';
import {distToPolylineWithTangent} from './athens_master_plan.js';

/** From the middle of a farmhouse to the farthest corner of its walled yard. */
export const FARM_REACH=19;
const sites=lostSites.filter(s=>s.at).map(({id,at:[x,z],size:[w,d]})=>({id,x,z,r:Math.hypot(w,d)/2}));
/** What a farmhouse at this place would stand on or shut in, or null. Without `ways` only people and precincts
 * count: a farm track may join a footpath or cross it. */
export function farmGroundTaken(x,z,reach=FARM_REACH,ways=true){
  const p=storyGround.find(([a,b])=>Math.hypot(a-x,b-z)<reach+3);if(p)return 'story '+p;
  const s=sites.find(s=>Math.hypot(s.x-x,s.z-z)<s.r+reach);if(s)return s.id;
  if(!ways)return null;
  // The surveyed lines are drawn in the comparison view only: there the house itself must stand clear.
  const near=(r,far)=>distToPolylineWithTangent(x,z,r.pts,false).dist<far+(r.width??3)/2,
    r=[phaleronApproach,sacredWayExtension].find(r=>near(r,reach))??surveyRoads.find(r=>near(r,Math.min(reach,13)));return r?r.id:null;
}
